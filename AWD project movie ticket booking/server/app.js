const express = require('express');
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const SeatLockManager = require('./services/seatLockManager');
const authRoutes = require('./routes/auth');
const movieRoutes = require('./routes/movies');
const theatreRoutes = require('./routes/theatres');
const showtimeRoutes = require('./routes/showtimes');
const paymentRoutes = require('./routes/payments');
const ticketRoutes = require('./routes/tickets');
const adminRoutes = require('./routes/admin');

function createApp({ seatLockManager } = {}) {
    const app = express();
    app.set('trust proxy', 1);
    const lockManager = seatLockManager || new SeatLockManager(Number(process.env.SEAT_LOCK_TTL_MS) || 300000);
    app.set('seatLockManager', lockManager);

    app.use(helmet({
        contentSecurityPolicy: false
    }));

    const corsOrigin = process.env.CLIENT_ORIGIN
        ? process.env.CLIENT_ORIGIN.split(',').map(s => s.trim()).filter(Boolean)
        : true;
    app.use(cors({
        origin: corsOrigin,
        credentials: true
    }));

    app.use(express.json({ limit: '1mb' }));
    app.use(express.urlencoded({ extended: true }));

    const authLimiter = rateLimit({
        windowMs: 15 * 60 * 1000,
        max: 100,
        standardHeaders: true,
        legacyHeaders: false
    });

    app.get('/api/health', (req, res) => {
        res.json({ status: 'ok', service: 'kruzx-cinema-api', currency: 'INR' });
    });

    app.use('/api/auth', authLimiter, authRoutes);
    app.use('/api/movies', movieRoutes);
    app.use('/api/theatres', theatreRoutes);
    app.use('/api/showtimes', showtimeRoutes);
    app.use('/api/payments', paymentRoutes);
    app.use('/api/tickets', ticketRoutes);
    app.use('/api/admin', adminRoutes);

    const legacyImagesDir = path.join(__dirname, '..', 'public', 'images');
    if (fs.existsSync(legacyImagesDir)) {
        app.use('/images', express.static(legacyImagesDir));
    }

    const clientDistDir = path.join(__dirname, '..', 'client', 'dist');
    if (fs.existsSync(clientDistDir)) {
        app.use(express.static(clientDistDir));
        app.get(/^(?!\/api\/|\/socket\.io\/).*/, (req, res) => {
            res.sendFile(path.join(clientDistDir, 'index.html'));
        });
    }

    app.use((err, req, res, _next) => {
        if (err.name === 'CastError') {
            return res.status(400).json({ error: 'Invalid resource ID format.' });
        }
        if (err.name === 'ValidationError') {
            return res.status(400).json({ error: err.message });
        }
        console.error('Unhandled error:', err);
        return res.status(err.status || 500).json({
            error: err.message || 'Internal server error.'
        });
    });

    return app;
}

module.exports = { createApp };
