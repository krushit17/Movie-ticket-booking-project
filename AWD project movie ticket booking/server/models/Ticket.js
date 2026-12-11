const mongoose = require('mongoose');

const seatItemSchema = new mongoose.Schema({
    seatId: { type: String, required: true },
    tier: { type: String, enum: ['Standard', 'VIP'], required: true },
    price: { type: Number, required: true }
}, { _id: false });

const ticketSchema = new mongoose.Schema({
    bookingCode: { type: String, required: true, unique: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    customerName: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    movieId: { type: mongoose.Schema.Types.ObjectId, ref: 'Movie', required: true },
    movieTitle: { type: String, required: true },
    moviePoster: { type: String, default: '' },
    showtimeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Showtime', required: true, index: true },
    showtimeDate: { type: Date, required: true },
    theaterName: { type: String, required: true },
    selectedSeats: { type: [String], required: true },
    seatBreakdown: { type: [seatItemSchema], default: [] },
    totalPaid: { type: Number, required: true },
    status: { type: String, enum: ['confirmed', 'cancelled'], default: 'confirmed' },
    bookingDate: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('Ticket', ticketSchema);
