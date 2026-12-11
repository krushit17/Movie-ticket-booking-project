const mongoose = require('mongoose');

const movieSchema = new mongoose.Schema({
    title: { type: String, required: true, trim: true },
    genre: { type: String, required: true, trim: true },
    rating: { type: String, required: true, trim: true },
    durationMins: { type: Number, default: 128, min: 30 },
    language: { type: String, default: 'English', trim: true },
    formats: { type: [String], default: ['2D', 'IMAX'] },
    price: { type: Number, required: true, min: 50 },
    description: { type: String, default: '', trim: true },
    imageUrl: { type: String, default: '' },
    featured: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('Movie', movieSchema);
