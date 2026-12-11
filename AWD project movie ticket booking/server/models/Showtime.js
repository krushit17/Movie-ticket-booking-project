const mongoose = require('mongoose');

const showtimeSchema = new mongoose.Schema({
    movieId: { type: mongoose.Schema.Types.ObjectId, ref: 'Movie', required: true, index: true },
    theatreId: { type: mongoose.Schema.Types.ObjectId, ref: 'Theatre', required: true, index: true },
    theatreName: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true, index: true },
    screenName: { type: String, required: true, trim: true, default: 'Audi 1 • Dolby Atmos' },
    format: { type: String, enum: ['2D', '3D', 'IMAX', '4DX'], default: '2D' },
    language: { type: String, default: 'English', trim: true },
    startTime: { type: Date, required: true },
    price: { type: Number, required: true, min: 50 },
    vipMultiplier: { type: Number, default: 1.5, min: 1 },
    totalSeats: { type: Number, default: 48 },
    bookedSeats: { type: [String], default: [] }
}, { timestamps: true });

showtimeSchema.index({ movieId: 1, city: 1, startTime: 1 });

module.exports = mongoose.model('Showtime', showtimeSchema);
