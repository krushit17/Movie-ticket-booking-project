const express = require('express');
const Theatre = require('../models/Theatre');
const Showtime = require('../models/Showtime');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

const router = express.Router();

// Public: list available cities and theatres
router.get('/', async (req, res, next) => {
    try {
        const { city } = req.query;
        const filter = city && city !== 'All' ? { city: String(city) } : {};
        const [theatres, cities] = await Promise.all([
            Theatre.find(filter).sort({ city: 1, name: 1 }).lean(),
            Theatre.distinct('city')
        ]);
        return res.json({ cities: cities.sort(), theatres });
    } catch (err) {
        return next(err);
    }
});

// Admin: add a new local theatre
router.post('/', authMiddleware, adminMiddleware, async (req, res, next) => {
    try {
        const { name, city, area, address, amenities, cancellable, screens } = req.body;
        if (!name || !city || !area) {
            return res.status(400).json({ error: 'Theatre name, city, and area are required.' });
        }

        const theatre = await Theatre.create({
            name: String(name).trim(),
            city: String(city).trim(),
            area: String(area).trim(),
            address: address ? String(address).trim() : '',
            amenities: Array.isArray(amenities) && amenities.length > 0
                ? amenities
                : ['M-Ticket', 'Dolby Atmos', 'Food & Beverage'],
            cancellable: cancellable !== undefined ? Boolean(cancellable) : true,
            screens: Array.isArray(screens) && screens.length > 0
                ? screens
                : [
                    { name: 'Screen 1 • 2D', format: '2D', totalSeats: 48 },
                    { name: 'Screen 2 • IMAX', format: 'IMAX', totalSeats: 48 }
                ]
        });

        return res.status(201).json(theatre);
    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({ error: 'A theatre with this name already exists in that city.' });
        }
        return next(err);
    }
});

// Admin: update theatre
router.put('/:id', authMiddleware, adminMiddleware, async (req, res, next) => {
    try {
        const allowed = ['name', 'city', 'area', 'address', 'amenities', 'cancellable', 'screens'];
        const updates = {};
        for (const key of allowed) {
            if (req.body[key] !== undefined) updates[key] = req.body[key];
        }
        const theatre = await Theatre.findByIdAndUpdate(req.params.id, updates, {
            returnDocument: 'after',
            runValidators: true
        });
        if (!theatre) return res.status(404).json({ error: 'Theatre not found.' });
        return res.json(theatre);
    } catch (err) {
        return next(err);
    }
});

// Admin: delete theatre and its showtimes
router.delete('/:id', authMiddleware, adminMiddleware, async (req, res, next) => {
    try {
        const theatre = await Theatre.findByIdAndDelete(req.params.id);
        if (!theatre) return res.status(404).json({ error: 'Theatre not found.' });
        await Showtime.deleteMany({ theatreId: theatre._id });
        return res.json({ message: 'Theatre and associated showtimes deleted.' });
    } catch (err) {
        return next(err);
    }
});

module.exports = router;
