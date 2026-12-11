const express = require('express');
const Movie = require('../models/Movie');
const Theatre = require('../models/Theatre');
const Showtime = require('../models/Showtime');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

const router = express.Router();

// Public: get single showtime with live locks and theatre details
router.get('/:id', async (req, res, next) => {
    try {
        const showtime = await Showtime.findById(req.params.id)
            .populate('movieId')
            .populate('theatreId')
            .lean();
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

// Admin: add showtime to a movie + theatre
router.post('/', authMiddleware, adminMiddleware, async (req, res, next) => {
    try {
        const { movieId, theatreId, screenName, format, language, startTime, price, vipMultiplier } = req.body;
        if (!movieId || !theatreId || !startTime) {
            return res.status(400).json({ error: 'movieId, theatreId, and startTime are required.' });
        }

        const [movie, theatre] = await Promise.all([
            Movie.findById(movieId),
            Theatre.findById(theatreId)
        ]);
        if (!movie) return res.status(404).json({ error: 'Movie not found.' });
        if (!theatre) return res.status(404).json({ error: 'Theatre not found.' });

        const showtime = await Showtime.create({
            movieId: movie._id,
            theatreId: theatre._id,
            theatreName: theatre.name,
            city: theatre.city,
            screenName: screenName || theatre.screens?.[0]?.name || 'Screen 1 • Dolby Atmos',
            format: format || '2D',
            language: language || movie.language || 'English',
            startTime: new Date(startTime),
            price: price !== undefined ? Number(price) : movie.price,
            vipMultiplier: vipMultiplier !== undefined ? Number(vipMultiplier) : 1.5,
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
