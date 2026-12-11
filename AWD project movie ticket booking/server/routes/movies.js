const express = require('express');
const Movie = require('../models/Movie');
const Theatre = require('../models/Theatre');
const Showtime = require('../models/Showtime');
const Ticket = require('../models/Ticket');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

const router = express.Router();

// Public: list movies enriched with city-aware showtime & theatre summaries
router.get('/', async (req, res, next) => {
    try {
        const { search, genre, city } = req.query;
        const filter = {};
        if (search) {
            filter.$or = [
                { title: { $regex: String(search), $options: 'i' } },
                { genre: { $regex: String(search), $options: 'i' } },
                { language: { $regex: String(search), $options: 'i' } },
                { description: { $regex: String(search), $options: 'i' } }
            ];
        }
        if (genre && genre !== 'All') {
            filter.genre = { $regex: String(genre), $options: 'i' };
        }

        const movies = await Movie.find(filter).sort({ featured: -1, createdAt: -1 }).lean();
        const showtimeQuery = { movieId: { $in: movies.map(m => m._id) } };
        if (city && city !== 'All') {
            showtimeQuery.city = String(city);
        }

        const showtimes = await Showtime.find(showtimeQuery).sort({ startTime: 1 }).lean();

        const showtimesByMovie = new Map();
        for (const st of showtimes) {
            const key = String(st.movieId);
            if (!showtimesByMovie.has(key)) showtimesByMovie.set(key, []);
            showtimesByMovie.get(key).push(st);
        }

        const enriched = movies.map(m => {
            const list = showtimesByMovie.get(String(m._id)) || [];
            const totalSeats = list.reduce((sum, st) => sum + st.totalSeats, 0);
            const bookedCount = list.reduce((sum, st) => sum + st.bookedSeats.length, 0);
            const theatreIds = new Set(list.map(st => String(st.theatreId)));
            const minPrice = list.length > 0 ? Math.min(...list.map(st => st.price)) : m.price;

            return {
                ...m,
                minPrice,
                theatresCount: theatreIds.size,
                showtimesCount: list.length,
                nextShowtime: list[0] ? list[0].startTime : null,
                availableSeatsTotal: Math.max(0, totalSeats - bookedCount),
                totalSeatsAllShows: totalSeats,
                showtimes: list
            };
        });

        return res.json(enriched);
    } catch (err) {
        return next(err);
    }
});

// Public: single movie with theatre-grouped showtimes (optionally filtered by city)
router.get('/:id', async (req, res, next) => {
    try {
        const { city } = req.query;
        const movie = await Movie.findById(req.params.id).lean();
        if (!movie) return res.status(404).json({ error: 'Movie not found.' });

        const showtimeFilter = { movieId: movie._id };
        if (city && city !== 'All') {
            showtimeFilter.city = String(city);
        }

        const [showtimes, theatres] = await Promise.all([
            Showtime.find(showtimeFilter).sort({ startTime: 1 }).lean(),
            Theatre.find(city && city !== 'All' ? { city: String(city) } : {}).lean()
        ]);

        const theatreMap = new Map(theatres.map(t => [String(t._id), t]));
        const grouped = new Map();

        for (const st of showtimes) {
            const tid = String(st.theatreId);
            if (!grouped.has(tid)) {
                const tInfo = theatreMap.get(tid) || {
                    _id: st.theatreId,
                    name: st.theatreName,
                    city: st.city,
                    area: '',
                    amenities: ['M-Ticket'],
                    cancellable: true
                };
                grouped.set(tid, {
                    theatre: tInfo,
                    showtimes: []
                });
            }
            grouped.get(tid).showtimes.push(st);
        }

        return res.json({
            ...movie,
            showtimes,
            theatreGroups: Array.from(grouped.values())
        });
    } catch (err) {
        return next(err);
    }
});

// Admin: create movie
router.post('/', authMiddleware, adminMiddleware, async (req, res, next) => {
    try {
        const { title, genre, rating, durationMins, language, formats, price, description, imageUrl, featured } = req.body;
        if (!title || !genre || !rating || price === undefined) {
            return res.status(400).json({ error: 'Title, genre, rating, and base price (₹) are required.' });
        }

        const fallbackImage = `https://picsum.photos/seed/${encodeURIComponent(title.replace(/[^a-zA-Z0-9]/g, ''))}/400/600`;
        const movie = await Movie.create({
            title,
            genre,
            rating,
            durationMins: Number(durationMins) || 130,
            language: language || 'Hindi',
            formats: Array.isArray(formats) && formats.length > 0 ? formats : ['2D', 'IMAX'],
            price: Number(price),
            description: description || '',
            imageUrl: imageUrl || fallbackImage,
            featured: Boolean(featured)
        });

        return res.status(201).json(movie);
    } catch (err) {
        return next(err);
    }
});

// Admin: update movie
router.put('/:id', authMiddleware, adminMiddleware, async (req, res, next) => {
    try {
        const allowedFields = ['title', 'genre', 'rating', 'durationMins', 'language', 'formats', 'price', 'description', 'imageUrl', 'featured'];
        const updates = {};
        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        const movie = await Movie.findByIdAndUpdate(req.params.id, updates, { returnDocument: 'after', runValidators: true });
        if (!movie) return res.status(404).json({ error: 'Movie not found.' });
        return res.json(movie);
    } catch (err) {
        return next(err);
    }
});

// Admin: delete movie and cascade delete showtimes & tickets
router.delete('/:id', authMiddleware, adminMiddleware, async (req, res, next) => {
    try {
        const movie = await Movie.findByIdAndDelete(req.params.id);
        if (!movie) return res.status(404).json({ error: 'Movie not found.' });
        await Showtime.deleteMany({ movieId: movie._id });
        await Ticket.deleteMany({ movieId: movie._id });
        return res.json({ message: 'Movie, showtimes, and related tickets deleted.' });
    } catch (err) {
        return next(err);
    }
});

module.exports = router;
