const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');

const { createApp } = require('../server/app');
const SeatLockManager = require('../server/services/seatLockManager');
const User = require('../server/models/User');
const Movie = require('../server/models/Movie');
const Theatre = require('../server/models/Theatre');
const Showtime = require('../server/models/Showtime');
const Ticket = require('../server/models/Ticket');
const Payment = require('../server/models/Payment');

const TEST_MONGO_URI = process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/kruzx_cinema_test';

let app;
let lockManager;
let dbConnected = false;

test.before(async () => {
    try {
        await mongoose.connect(TEST_MONGO_URI, { serverSelectionTimeoutMS: 3000 });
        dbConnected = true;
        await Promise.all([
            User.deleteMany({}),
            Movie.deleteMany({}),
            Theatre.deleteMany({}),
            Showtime.deleteMany({}),
            Ticket.deleteMany({}),
            Payment.deleteMany({})
        ]);
        lockManager = new SeatLockManager(60000);
        app = createApp({ seatLockManager: lockManager });
    } catch (err) {
        console.warn(`Skipping DB integration tests: ${err.message}`);
    }
});

test.after(async () => {
    if (lockManager) lockManager.stopCleanup();
    if (dbConnected) {
        await mongoose.connection.dropDatabase();
        await mongoose.disconnect();
    }
});

test('API Integration: Multi-theatre, Razorpay INR order/verify, atomic concurrency, lock conflict, and refund cancel', async (t) => {
    if (!dbConnected) {
        t.skip('MongoDB instance not reachable');
        return;
    }

    // 1. Register admin & guest
    const adminRes = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Admin User', email: 'admin@test.local', password: 'Password123' })
        .expect(201);
    assert.equal(adminRes.body.role, 'admin');
    const adminToken = adminRes.body.token;

    const userRes = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Guest User', email: 'guest@test.local', password: 'Password123' })
        .expect(201);
    assert.equal(userRes.body.role, 'user');
    const guestToken = userRes.body.token;

    // 2. Non-admin blocked from admin routes
    await request(app)
        .get('/api/admin/analytics')
        .set('Authorization', `Bearer ${guestToken}`)
        .expect(403);

    // 3. Admin creates Theatre + Movie + Showtime in INR
    const theatreRes = await request(app)
        .post('/api/theatres')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
            name: 'PVR Test IMAX',
            city: 'Ahmedabad',
            area: 'Thaltej'
        })
        .expect(201);

    const movieRes = await request(app)
        .post('/api/movies')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
            title: 'Test Odyssey',
            genre: 'Sci-Fi',
            rating: 'UA 13+',
            price: 300,
            description: 'Integration test film'
        })
        .expect(201);

    const showtimeRes = await request(app)
        .post('/api/showtimes')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
            movieId: movieRes.body._id,
            theatreId: theatreRes.body._id,
            format: 'IMAX',
            startTime: new Date(Date.now() + 86400000).toISOString(),
            price: 400
        })
        .expect(201);

    const showtimeId = showtimeRes.body._id;

    // 4. Concurrent booking race condition test: two simultaneous bookings for seat A1
    const [r1, r2] = await Promise.all([
        request(app)
            .post('/api/tickets')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ showtimeId, selectedSeats: ['A1'], customerName: 'Admin', email: 'admin@test.local' }),
        request(app)
            .post('/api/tickets')
            .set('Authorization', `Bearer ${guestToken}`)
            .send({ showtimeId, selectedSeats: ['A1'], customerName: 'Guest', email: 'guest@test.local' })
    ]);
    assert.deepEqual([r1.status, r2.status].sort(), [201, 409]);

    // 5. Real-time seat lock conflict test
    lockManager.lockSeat(showtimeId, 'E4', 'other-holder', 'sock-other');
    const lockConflict = await request(app)
        .post('/api/payments/create-order')
        .set('Authorization', `Bearer ${guestToken}`)
        .send({
            showtimeId,
            selectedSeats: ['E4'],
            holderId: 'guest-holder'
        })
        .expect(409);
    assert.match(lockConflict.body.error, /held by another/i);

    // 6. Payment Order + Verification + VIP INR calculation + Cancellation Refund
    const orderRes = await request(app)
        .post('/api/payments/create-order')
        .set('Authorization', `Bearer ${guestToken}`)
        .send({
            showtimeId,
            selectedSeats: ['E1']
        })
        .expect(201);

    // VIP seat E1 = 400 * 1.5 = 600 + Convenience Fee 30 + GST (18% of 30 = 5.4) = 635.4
    assert.equal(orderRes.body.amount, 635.4);
    assert.equal(orderRes.body.currency, 'INR');

    const verifyRes = await request(app)
        .post('/api/payments/verify')
        .set('Authorization', `Bearer ${guestToken}`)
        .send({
            orderId: orderRes.body.orderId,
            method: 'upi',
            customerName: 'Guest User',
            email: 'guest@test.local'
        })
        .expect(201);

    assert.equal(verifyRes.body.ticket.totalPaid, 635.4);
    assert.equal(verifyRes.body.payment.status, 'paid');
    assert.match(verifyRes.body.notifications.whatsappShareUrl, /^https:\/\/wa\.me\//);

    // 7. Download PDF M-Ticket and verify PDF signature
    const pdfRes = await request(app)
        .get(`/api/tickets/${verifyRes.body.ticket._id}/pdf`)
        .set('Authorization', `Bearer ${guestToken}`)
        .expect(200);
    assert.match(pdfRes.headers['content-type'], /application\/pdf/);
    assert.equal(pdfRes.body.subarray(0, 4).toString(), '%PDF');

    const cancelRes = await request(app)
        .patch(`/api/tickets/${verifyRes.body.ticket._id}/cancel`)
        .set('Authorization', `Bearer ${guestToken}`)
        .expect(200);
    assert.equal(cancelRes.body.status, 'cancelled');

    const refundedPayment = await Payment.findById(verifyRes.body.payment._id).lean();
    assert.equal(refundedPayment.status, 'refunded');
    assert.ok(refundedPayment.refundId);

    const refreshedShowtime = await request(app).get(`/api/showtimes/${showtimeId}`).expect(200);
    assert.equal(refreshedShowtime.body.bookedSeats.includes('E1'), false);
});
