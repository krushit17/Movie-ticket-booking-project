const express = require('express');
const crypto = require('crypto');
const Razorpay = require('razorpay');

const Payment = require('../models/Payment');
const Showtime = require('../models/Showtime');
const Movie = require('../models/Movie');
const Ticket = require('../models/Ticket');
const { authMiddleware } = require('../middleware/auth');
const { sendBookingEmail } = require('../services/emailService');
const { sendWhatsAppConfirmation, buildWhatsAppShareUrl } = require('../services/whatsappService');
const { isValidSeatId, calculateOrderTotals, generateBookingCode } = require('../utils/seats');

const router = express.Router();

function getRazorpayConfig() {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (keyId && keySecret) {
        return {
            enabled: true,
            keyId,
            keySecret,
            client: new Razorpay({ key_id: keyId, key_secret: keySecret })
        };
    }
    return { enabled: false, keyId: null, keySecret: null, client: null };
}

// Public: let frontend know whether Razorpay live/test keys or built-in gateway is active
router.get('/config', (req, res) => {
    const cfg = getRazorpayConfig();
    res.json({
        gateway: cfg.enabled ? 'razorpay' : 'demo_gateway',
        keyId: cfg.keyId,
        currency: 'INR'
    });
});

// Authenticated: create payment order with server-computed INR amount & lock checks
router.post('/create-order', authMiddleware, async (req, res, next) => {
    try {
        const { showtimeId, selectedSeats, holderId } = req.body;
        if (!showtimeId || !Array.isArray(selectedSeats) || selectedSeats.length === 0) {
            return res.status(400).json({ error: 'Showtime and at least one seat are required.' });
        }
        if (selectedSeats.length > 6) {
            return res.status(400).json({ error: 'Maximum 6 seats per order.' });
        }

        const normalizedSeats = [...new Set(selectedSeats.map(s => String(s).trim().toUpperCase()))];
        if (normalizedSeats.length !== selectedSeats.length || !normalizedSeats.every(isValidSeatId)) {
            return res.status(400).json({ error: 'Invalid or duplicate seat IDs.' });
        }

        const showtime = await Showtime.findById(showtimeId).lean();
        if (!showtime) return res.status(404).json({ error: 'Showtime not found.' });

        const alreadyBooked = normalizedSeats.some(s => showtime.bookedSeats.includes(s));
        if (alreadyBooked) {
            return res.status(409).json({ error: 'One or more selected seats are already booked.' });
        }

        const seatLockManager = req.app.get('seatLockManager');
        const effectiveHolder = holderId || req.user._id;
        if (seatLockManager) {
            const lockCheck = seatLockManager.verifySeatsAvailableForHolder(showtimeId, normalizedSeats, effectiveHolder);
            if (!lockCheck.ok) {
                return res.status(409).json({ error: lockCheck.reason });
            }
        }

        const totals = calculateOrderTotals(normalizedSeats, showtime.price, showtime.vipMultiplier);
        const amountPaise = Math.round(totals.totalPaid * 100);
        const cfg = getRazorpayConfig();

        let orderId;
        let gateway;
        if (cfg.enabled) {
            const rzpOrder = await cfg.client.orders.create({
                amount: amountPaise,
                currency: 'INR',
                receipt: `rcpt_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`
            });
            orderId = rzpOrder.id;
            gateway = 'razorpay';
        } else {
            orderId = `order_demo_${crypto.randomBytes(6).toString('hex')}`;
            gateway = 'demo_gateway';
        }

        const payment = await Payment.create({
            orderId,
            gateway,
            amount: totals.totalPaid,
            currency: 'INR',
            status: 'created',
            userId: req.user._id,
            showtimeId: showtime._id,
            selectedSeats: normalizedSeats
        });

        return res.status(201).json({
            orderId: payment.orderId,
            gateway,
            keyId: cfg.keyId,
            currency: 'INR',
            amount: totals.totalPaid,
            amountPaise,
            breakdown: totals
        });
    } catch (err) {
        return next(err);
    }
});

// Authenticated: verify Razorpay signature (or demo payment) and atomically reserve seats
router.post('/verify', authMiddleware, async (req, res, next) => {
    try {
        const {
            orderId,
            paymentId,
            signature,
            method,
            customerName,
            email,
            phone,
            holderId
        } = req.body;

        if (!orderId) {
            return res.status(400).json({ error: 'orderId is required.' });
        }

        const payment = await Payment.findOne({ orderId });
        if (!payment) return res.status(404).json({ error: 'Payment order not found.' });

        if (payment.userId.toString() !== req.user._id) {
            return res.status(403).json({ error: 'Not authorized to verify this payment order.' });
        }

        if (payment.status === 'paid' && payment.ticketId) {
            const existingTicket = await Ticket.findById(payment.ticketId).lean();
            return res.json({ ticket: existingTicket, payment });
        }

        const cfg = getRazorpayConfig();
        let verifiedPaymentId = paymentId;
        let verifiedSignature = signature || null;

        if (payment.gateway === 'razorpay') {
            if (!paymentId || !signature || !cfg.keySecret) {
                return res.status(400).json({ error: 'Missing Razorpay payment signature.' });
            }
            const expected = crypto
                .createHmac('sha256', cfg.keySecret)
                .update(`${orderId}|${paymentId}`)
                .digest('hex');

            if (expected !== signature) {
                payment.status = 'failed';
                await payment.save();
                return res.status(400).json({ error: 'Payment signature verification failed.' });
            }
        } else {
            verifiedPaymentId = paymentId || `pay_demo_${crypto.randomBytes(6).toString('hex')}`;
            verifiedSignature = crypto
                .createHmac('sha256', process.env.JWT_SECRET || 'demo_gateway_secret')
                .update(`${orderId}|${verifiedPaymentId}`)
                .digest('hex');
        }

        const showtime = await Showtime.findById(payment.showtimeId);
        if (!showtime) return res.status(404).json({ error: 'Showtime not found.' });

        const movie = await Movie.findById(showtime.movieId);
        if (!movie) return res.status(404).json({ error: 'Movie not found.' });

        const seatLockManager = req.app.get('seatLockManager');
        const effectiveHolder = holderId || req.user._id;
        if (seatLockManager) {
            const lockCheck = seatLockManager.verifySeatsAvailableForHolder(
                showtime._id,
                payment.selectedSeats,
                effectiveHolder
            );
            if (!lockCheck.ok) {
                return res.status(409).json({ error: lockCheck.reason });
            }
        }

        // Atomic conditional seat reservation
        const updatedShowtime = await Showtime.findOneAndUpdate(
            {
                _id: showtime._id,
                bookedSeats: { $nin: payment.selectedSeats }
            },
            {
                $addToSet: { bookedSeats: { $each: payment.selectedSeats } }
            },
            { returnDocument: 'after' }
        );

        if (!updatedShowtime) {
            payment.status = 'failed';
            await payment.save();
            return res.status(409).json({
                error: 'Selected seats were booked by another guest before payment completed. Any hold will be refunded.'
            });
        }

        const totals = calculateOrderTotals(payment.selectedSeats, showtime.price, showtime.vipMultiplier);
        const paymentMethod = method || (payment.gateway === 'razorpay' ? 'razorpay' : 'upi');

        let ticket;
        try {
            ticket = await Ticket.create({
                bookingCode: generateBookingCode(),
                userId: req.user._id,
                customerName: (customerName && String(customerName).trim()) || req.user.name || req.user.email,
                email: (email && String(email).trim().toLowerCase()) || req.user.email,
                phone: phone ? String(phone).trim() : '',
                movieId: movie._id,
                movieTitle: movie.title,
                moviePoster: movie.imageUrl,
                theatreId: showtime.theatreId,
                theatreName: showtime.theatreName,
                city: showtime.city,
                screenName: showtime.screenName,
                format: showtime.format,
                language: showtime.language,
                showtimeId: showtime._id,
                showtimeDate: showtime.startTime,
                selectedSeats: payment.selectedSeats,
                seatBreakdown: totals.seatBreakdown,
                baseAmount: totals.baseAmount,
                convenienceFee: totals.convenienceFee,
                gstAmount: totals.gstAmount,
                totalPaid: totals.totalPaid,
                paymentRef: payment._id,
                paymentOrderId: payment.orderId,
                paymentGatewayId: verifiedPaymentId,
                paymentMethod,
                status: 'confirmed',
                bookingDate: new Date()
            });
        } catch (err) {
            await Showtime.findByIdAndUpdate(showtime._id, {
                $pullAll: { bookedSeats: payment.selectedSeats }
            });
            throw err;
        }

        payment.paymentId = verifiedPaymentId;
        payment.signature = verifiedSignature;
        payment.method = paymentMethod;
        payment.status = 'paid';
        payment.ticketId = ticket._id;
        await payment.save();

        let remainingLocks = [];
        if (seatLockManager) {
            remainingLocks = seatLockManager.releaseSeats(showtime._id, payment.selectedSeats);
        }

        const io = req.app.get('io');
        if (io) {
            io.to(`showtime:${showtime._id}`).emit('seats-updated', {
                showtimeId: String(showtime._id),
                bookedSeats: updatedShowtime.bookedSeats,
                locks: remainingLocks
            });
        }

        const [emailResult, whatsappResult] = await Promise.all([
            sendBookingEmail(ticket.email, ticket),
            sendWhatsAppConfirmation(ticket.phone, ticket)
        ]);

        return res.status(201).json({
            ticket,
            payment,
            notifications: {
                email: emailResult,
                whatsapp: whatsappResult,
                whatsappShareUrl: buildWhatsAppShareUrl(ticket, ticket.phone)
            }
        });
    } catch (err) {
        return next(err);
    }
});

module.exports = router;
