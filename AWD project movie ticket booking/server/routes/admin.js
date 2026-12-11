const express = require('express');
const Movie = require('../models/Movie');
const Showtime = require('../models/Showtime');
const Ticket = require('../models/Ticket');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

const router = express.Router();

router.get('/analytics', authMiddleware, adminMiddleware, async (req, res, next) => {
    try {
        const [movies, showtimes, tickets] = await Promise.all([
            Movie.find().lean(),
            Showtime.find().lean(),
            Ticket.find().sort({ bookingDate: -1 }).limit(50).lean()
        ]);

        const confirmedTickets = tickets.filter(t => t.status === 'confirmed');
        const totalRevenue = confirmedTickets.reduce((sum, t) => sum + (t.totalPaid || 0), 0);
        const totalSeatsSold = showtimes.reduce((sum, s) => sum + s.bookedSeats.length, 0);
        const totalCapacity = showtimes.reduce((sum, s) => sum + s.totalSeats, 0);
        const occupancyRate = totalCapacity > 0 ? Math.round((totalSeatsSold / totalCapacity) * 1000) / 10 : 0;

        // Per-movie revenue breakdown
        const revenueByMovie = new Map();
        for (const t of confirmedTickets) {
            const key = String(t.movieId);
            const prev = revenueByMovie.get(key) || { movieId: key, title: t.movieTitle, revenue: 0, tickets: 0 };
            prev.revenue += t.totalPaid || 0;
            prev.tickets += t.selectedSeats.length;
            revenueByMovie.set(key, prev);
        }

        return res.json({
            summary: {
                totalRevenue: Math.round(totalRevenue * 100) / 100,
                confirmedBookings: confirmedTickets.length,
                totalMovies: movies.length,
                totalShowtimes: showtimes.length,
                totalSeatsSold,
                totalCapacity,
                occupancyRate
            },
            moviePerformance: Array.from(revenueByMovie.values()).sort((a, b) => b.revenue - a.revenue),
            recentBookings: tickets.slice(0, 15)
        });
    } catch (err) {
        return next(err);
    }
});

module.exports = router;
