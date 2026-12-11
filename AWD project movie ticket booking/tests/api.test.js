const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');

const { createApp } = require('../server/app');
const SeatLockManager = require('../server/services/seatLockManager');
const User = require('../server/models/User');
const Movie = require('../server/models/Movie');
const Showtime = require('../server/models/Showtime');
const Ticket = require('../server/models/Ticket');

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
            Showtime.deleteMany({}),
            Ticket.deleteMany({})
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

test('API Integration: Auth RBAC, atomic concurrency booking, lock conflict, and cancellation', async (t) => {
    if (!dbConnected) {
        t.skip('MongoDB instance not reachable');
        return;
    }

    // 1. Register first user (admin) & second user (guest)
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

    // 2. Non-admin cannot access admin analytics
    await request(app)
        .get('/api/admin/analytics')
        .set('Authorization', `Bearer ${guestToken}`)
        .expect(403);

    // 3. Admin creates movie + showtime
    const movieRes = await request(app)
        .post('/api/movies')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
            title: 'Test Odyssey',
            genre: 'Sci-Fi',
            rating: 'PG-13',
            price: 15,
            description: 'Integration test film'
        })
        .expect(201);

    const showtimeRes = await request(app)
        .post('/api/showtimes')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
            movieId: movieRes.body._id,
            theaterName: 'Screen 1 • IMAX',
            format: 'IMAX',
            startTime: new Date(Date.now() + 86400000).toISOString(),
            price: 18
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

    const statuses = [r1.status, r2.status].sort();
    assert.deepEqual(statuses, [201, 409], 'Exactly one concurrent request must succeed and one must fail with 409');

    // 5. Real-time seat lock conflict test
    lockManager.lockSeat(showtimeId, 'E4', 'other-holder', 'sock-other');
    const lockConflict = await request(app)
        .post('/api/tickets')
        .set('Authorization', `Bearer ${guestToken}`)
        .send({
            showtimeId,
            selectedSeats: ['E4'],
            customerName: 'Guest',
            email: 'guest@test.local',
            holderId: 'guest-holder'
        })
        .expect(409);
    assert.match(lockConflict.body.error, /held by another/i);

    // 6. VIP pricing + cancellation releases seat
    const vipBooking = await request(app)
        .post('/api/tickets')
        .set('Authorization', `Bearer ${guestToken}`)
        .send({
            showtimeId,
            selectedSeats: ['E1'],
            customerName: 'Guest',
            email: 'guest@test.local'
        })
        .expect(201);

    // 18 * 1.35 = 24.30
    assert.equal(vipBooking.body.totalPaid, 24.3);

    const cancelRes = await request(app)
        .patch(`/api/tickets/${vipBooking.body._id}/cancel`)
        .set('Authorization', `Bearer ${guestToken}`)
        .expect(200);
    assert.equal(cancelRes.body.status, 'cancelled');

    const refreshedShowtime = await request(app).get(`/api/showtimes/${showtimeId}`).expect(200);
    assert.equal(refreshedShowtime.body.bookedSeats.includes('E1'), false);
});
