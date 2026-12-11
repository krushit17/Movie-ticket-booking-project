const express = require('express');
const Movie = require('../models/Movie');
const Showtime = require('../models/Showtime');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

const router = express.Router();

// Public: get single showtime with live locks
router.get('/:id', async (req, res, next) => {
    try {
        const showtime = await Showtime.findById(req.params.id).populate('movieId').lean();
        if (!showtime) return res.status(404).json({ error: 'Showtime not found.' });

        const seatLockManager = req.app.get('seatLockManager');
        const locks = seatLockManager ? seatLockManager.getLocks(showtime._id) : [];

        return res.json({
            ...showtime,
            locks
        });
    } catch (err) {
        return next(err);
    }
});

// Admin: add showtime to a movie
router.post('/', authMiddleware, adminMiddleware, async (req, res, next) => {
    try {
        const { movieId, theaterName, format, startTime, price, vipMultiplier } = req.body;
        if (!movieId || !startTime) {
            return res.status(400).json({ error: 'movieId and startTime are required.' });
        }

        const movie = await Movie.findById(movieId);
        if (!movie) return res.status(404).json({ error: 'Movie not found.' });

        const showtime = await Showtime.create({
            movieId: movie._id,
            theaterName: theaterName || 'Screen 1 • Dolby Atmos',
            format: format || '2D',
            startTime: new Date(startTime),
            price: price !== undefined ? Number(price) : movie.price,
            vipMultiplier: vipMultiplier !== undefined ? Number(vipMultiplier) : 1.35,
            totalSeats: 48,
            bookedSeats: []
        });

        return res.status(201).json(showtime);
    } catch (err) {
        return next(err);
    }
});

// Admin: delete showtime
router.delete('/:id', authMiddleware, adminMiddleware, async (req, res, next) => {
    try {
        const showtime = await Showtime.findByIdAndDelete(req.params.id);
        if (!showtime) return res.status(404).json({ error: 'Showtime not found.' });
        return res.json({ message: 'Showtime removed.' });
    } catch (err) {
        return next(err);
    }
});

module.exports = router;
