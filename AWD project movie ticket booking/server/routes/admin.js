const express = require('express');
const Movie = require('../models/Movie');
const Theatre = require('../models/Theatre');
const Showtime = require('../models/Showtime');
const Ticket = require('../models/Ticket');
const Payment = require('../models/Payment');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

const router = express.Router();

router.get('/analytics', authMiddleware, adminMiddleware, async (req, res, next) => {
    try {
        const [movies, theatres, showtimes, tickets, payments] = await Promise.all([
            Movie.find().lean(),
            Theatre.find().sort({ city: 1, name: 1 }).lean(),
            Showtime.find().lean(),
            Ticket.find().sort({ bookingDate: -1 }).limit(60).lean(),
            Payment.find().sort({ createdAt: -1 }).limit(60).lean()
        ]);

        const confirmedTickets = tickets.filter(t => t.status === 'confirmed');
        const totalRevenue = confirmedTickets.reduce((sum, t) => sum + (t.totalPaid || 0), 0);
        const totalSeatsSold = showtimes.reduce((sum, s) => sum + s.bookedSeats.length, 0);
        const totalCapacity = showtimes.reduce((sum, s) => sum + s.totalSeats, 0);
        const occupancyRate = totalCapacity > 0 ? Math.round((totalSeatsSold / totalCapacity) * 1000) / 10 : 0;

        // Revenue by movie
        const revenueByMovie = new Map();
        for (const t of confirmedTickets) {
            const key = String(t.movieId);
            const prev = revenueByMovie.get(key) || { movieId: key, title: t.movieTitle, revenue: 0, tickets: 0 };
            prev.revenue += t.totalPaid || 0;
            prev.tickets += t.selectedSeats.length;
            revenueByMovie.set(key, prev);
        }

        // Revenue by city
        const revenueByCity = new Map();
        for (const t of confirmedTickets) {
            const city = t.city || 'Other';
            const prev = revenueByCity.get(city) || { city, revenue: 0, bookings: 0 };
            prev.revenue += t.totalPaid || 0;
            prev.bookings += 1;
            revenueByCity.set(city, prev);
        }

        return res.json({
            summary: {
                totalRevenue: Math.round(totalRevenue * 100) / 100,
                confirmedBookings: confirmedTickets.length,
                totalMovies: movies.length,
                totalTheatres: theatres.length,
                totalShowtimes: showtimes.length,
                totalSeatsSold,
                totalCapacity,
                occupancyRate
            },
            moviePerformance: Array.from(revenueByMovie.values()).sort((a, b) => b.revenue - a.revenue),
            cityPerformance: Array.from(revenueByCity.values()).sort((a, b) => b.revenue - a.revenue),
            theatres,
            recentBookings: tickets.slice(0, 20),
            recentPayments: payments.slice(0, 20)
        });
    } catch (err) {
        return next(err);
    }
});

module.exports = router;
