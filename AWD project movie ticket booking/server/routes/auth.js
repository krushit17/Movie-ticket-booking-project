const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { authMiddleware, getJwtSecret } = require('../middleware/auth');

const router = express.Router();

function signToken(user) {
    return jwt.sign(
        { _id: user._id.toString(), name: user.name, email: user.email, role: user.role },
        getJwtSecret(),
        { expiresIn: '7d' }
    );
}

router.post('/register', async (req, res, next) => {
    try {
        const { name, email, password } = req.body;
        if (!email || !password || password.length < 6) {
            return res.status(400).json({ error: 'Valid email and password (min 6 characters) are required.' });
        }

        const normalizedEmail = String(email).trim().toLowerCase();
        const existing = await User.findOne({ email: normalizedEmail });
        if (existing) {
            return res.status(409).json({ error: 'An account with this email already exists.' });
        }

        const displayName = (name && String(name).trim()) || normalizedEmail.split('@')[0];
        const hashedPassword = await bcrypt.hash(password, 10);
        const userCount = await User.countDocuments();
        const role = userCount === 0 ? 'admin' : 'user';

        const user = await User.create({
            name: displayName,
            email: normalizedEmail,
            password: hashedPassword,
            role
        });

        const token = signToken(user);
        return res.status(201).json({
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            token
        });
    } catch (err) {
        return next(err);
    }
});

router.post('/login', async (req, res, next) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required.' });
        }

        const normalizedEmail = String(email).trim().toLowerCase();
        const user = await User.findOne({ email: normalizedEmail }).select('+password');
        if (!user) {
            return res.status(401).json({ error: 'Invalid email or password.' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ error: 'Invalid email or password.' });
        }

        const token = signToken(user);
        return res.json({
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            token
        });
    } catch (err) {
        return next(err);
    }
});

router.get('/me', authMiddleware, async (req, res, next) => {
    try {
        const user = await User.findById(req.user._id);
        if (!user) return res.status(404).json({ error: 'User not found.' });
        return res.json(user);
    } catch (err) {
        return next(err);
    }
});

module.exports = router;
