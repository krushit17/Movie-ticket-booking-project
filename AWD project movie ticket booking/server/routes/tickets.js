const express = require('express');
const crypto = require('crypto');
const Showtime = require('../models/Showtime');
const Movie = require('../models/Movie');
const Ticket = require('../models/Ticket');
const Payment = require('../models/Payment');
const { authMiddleware } = require('../middleware/auth');
const { sendBookingEmail } = require('../services/emailService');
const { generateTicketPdfBuffer } = require('../services/pdfTicketService');
const { sendWhatsAppConfirmation, buildWhatsAppShareUrl } = require('../services/whatsappService');
const { isValidSeatId, calculateOrderTotals, generateBookingCode } = require('../utils/seats');

const router = express.Router();

// Authenticated: direct booking endpoint (useful for API clients & tests)
router.post('/', authMiddleware, async (req, res, next) => {
    try {
        const { showtimeId, selectedSeats, customerName, email, holderId } = req.body;

        if (!showtimeId || !Array.isArray(selectedSeats) || selectedSeats.length === 0) {
            return res.status(400).json({ error: 'Showtime and at least one seat are required.' });
        }
        if (selectedSeats.length > 6) {
            return res.status(400).json({ error: 'Maximum 6 seats per booking.' });
        }

        const normalizedSeats = [...new Set(selectedSeats.map(s => String(s).trim().toUpperCase()))];
        if (normalizedSeats.length !== selectedSeats.length || !normalizedSeats.every(isValidSeatId)) {
            return res.status(400).json({ error: 'Invalid or duplicate seat selection.' });
        }

        const showtime = await Showtime.findById(showtimeId);
        if (!showtime) {
            return res.status(404).json({ error: 'Showtime not found.' });
        }

        const movie = await Movie.findById(showtime.movieId);
        if (!movie) {
            return res.status(404).json({ error: 'Movie not found.' });
        }

        const seatLockManager = req.app.get('seatLockManager');
        const effectiveHolder = holderId || req.user._id;
        if (seatLockManager) {
            const lockCheck = seatLockManager.verifySeatsAvailableForHolder(showtimeId, normalizedSeats, effectiveHolder);
            if (!lockCheck.ok) {
                return res.status(409).json({ error: lockCheck.reason });
            }
        }

        // Atomic conditional update: succeeds ONLY if none of normalizedSeats are already in bookedSeats
        const updatedShowtime = await Showtime.findOneAndUpdate(
            {
                _id: showtimeId,
                bookedSeats: { $nin: normalizedSeats }
            },
            {
                $addToSet: { bookedSeats: { $each: normalizedSeats } }
            },
            { returnDocument: 'after' }
        );

        if (!updatedShowtime) {
            return res.status(409).json({
                error: 'One or more selected seats were just booked by another guest. Please pick different seats.'
            });
        }

        const totals = calculateOrderTotals(normalizedSeats, showtime.price, showtime.vipMultiplier);

        let ticket;
        try {
            ticket = await Ticket.create({
                bookingCode: generateBookingCode(),
                userId: req.user._id,
                customerName: (customerName && String(customerName).trim()) || req.user.name || req.user.email,
                email: (email && String(email).trim().toLowerCase()) || req.user.email,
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
                selectedSeats: normalizedSeats,
                seatBreakdown: totals.seatBreakdown,
                baseAmount: totals.baseAmount,
                convenienceFee: totals.convenienceFee,
                gstAmount: totals.gstAmount,
                totalPaid: totals.totalPaid,
                status: 'confirmed',
                bookingDate: new Date()
            });
        } catch (createErr) {
            await Showtime.findByIdAndUpdate(showtimeId, {
                $pullAll: { bookedSeats: normalizedSeats }
            });
            throw createErr;
        }

        let remainingLocks = [];
        if (seatLockManager) {
            remainingLocks = seatLockManager.releaseSeats(showtimeId, normalizedSeats);
        }

        const io = req.app.get('io');
        if (io) {
            io.to(`showtime:${showtimeId}`).emit('seats-updated', {
                showtimeId: String(showtimeId),
                bookedSeats: updatedShowtime.bookedSeats,
                locks: remainingLocks
            });
        }

        sendBookingEmail(ticket.email, ticket);

        return res.status(201).json(ticket);
    } catch (err) {
        return next(err);
    }
});

// Authenticated: get logged-in user's tickets
router.get('/', authMiddleware, async (req, res, next) => {
    try {
        const query = req.user.role === 'admin' && req.query.all === 'true'
            ? {}
            : { userId: req.user._id };

        const tickets = await Ticket.find(query).sort({ bookingDate: -1 }).lean();
        const enriched = tickets.map((t) => ({
            ...t,
            whatsappShareUrl: buildWhatsAppShareUrl(t, t.phone)
        }));
        return res.json(enriched);
    } catch (err) {
        return next(err);
    }
});

// Authenticated: generate and download PDF M-Ticket with embedded QR code
router.get('/:id/pdf', authMiddleware, async (req, res, next) => {
    try {
        const ticket = await Ticket.findById(req.params.id).lean();
        if (!ticket) return res.status(404).json({ error: 'Ticket not found.' });

        if (ticket.userId.toString() !== req.user._id && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Not authorized to download this ticket.' });
        }

        const pdfBuffer = await generateTicketPdfBuffer(ticket);
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${ticket.bookingCode}.pdf"`);
        return res.send(pdfBuffer);
    } catch (err) {
        return next(err);
    }
});

// Authenticated: cancel booking, release seats atomically, and mark payment refunded
router.patch('/:id/cancel', authMiddleware, async (req, res, next) => {
    try {
        const existing = await Ticket.findById(req.params.id);
        if (!existing) return res.status(404).json({ error: 'Ticket not found.' });

        if (existing.userId.toString() !== req.user._id && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Not authorized to cancel this booking.' });
        }

        const updatedTicket = await Ticket.findOneAndUpdate(
            { _id: req.params.id, status: 'confirmed' },
            { $set: { status: 'cancelled' } },
            { returnDocument: 'after' }
        );

        if (!updatedTicket) {
            return res.status(400).json({ error: 'Ticket is already cancelled.' });
        }

        if (updatedTicket.paymentRef) {
            await Payment.findByIdAndUpdate(updatedTicket.paymentRef, {
                $set: {
                    status: 'refunded',
                    refundId: `rfnd_${crypto.randomBytes(5).toString('hex')}`
                }
            });
        }

        const updatedShowtime = await Showtime.findByIdAndUpdate(
            updatedTicket.showtimeId,
            { $pullAll: { bookedSeats: updatedTicket.selectedSeats } },
            { returnDocument: 'after' }
        );

        const io = req.app.get('io');
        const seatLockManager = req.app.get('seatLockManager');
        if (io && updatedShowtime) {
            io.to(`showtime:${updatedShowtime._id}`).emit('seats-updated', {
                showtimeId: String(updatedShowtime._id),
                bookedSeats: updatedShowtime.bookedSeats,
                locks: seatLockManager ? seatLockManager.getLocks(updatedShowtime._id) : []
            });
        }

        return res.json(updatedTicket);
    } catch (err) {
        return next(err);
    }
});

module.exports = router;
