const mongoose = require('mongoose');

const showtimeSchema = new mongoose.Schema({
    movieId: { type: mongoose.Schema.Types.ObjectId, ref: 'Movie', required: true, index: true },
    theaterName: { type: String, required: true, trim: true, default: 'Screen 1 • Dolby Atmos' },
    format: { type: String, enum: ['2D', '3D', 'IMAX'], default: '2D' },
    startTime: { type: Date, required: true },
    price: { type: Number, required: true, min: 1 },
    vipMultiplier: { type: Number, default: 1.35, min: 1 },
    totalSeats: { type: Number, default: 48 },
    bookedSeats: { type: [String], default: [] }
}, { timestamps: true });

showtimeSchema.index({ movieId: 1, startTime: 1 });

module.exports = mongoose.model('Showtime', showtimeSchema);
