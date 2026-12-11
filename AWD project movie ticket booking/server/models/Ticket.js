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
    phone: { type: String, default: '', trim: true },
    movieId: { type: mongoose.Schema.Types.ObjectId, ref: 'Movie', required: true },
    movieTitle: { type: String, required: true },
    moviePoster: { type: String, default: '' },
    theatreId: { type: mongoose.Schema.Types.ObjectId, ref: 'Theatre', required: true },
    theatreName: { type: String, required: true },
    city: { type: String, required: true },
    screenName: { type: String, required: true },
    format: { type: String, default: '2D' },
    language: { type: String, default: 'English' },
    showtimeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Showtime', required: true, index: true },
    showtimeDate: { type: Date, required: true },
    selectedSeats: { type: [String], required: true },
    seatBreakdown: { type: [seatItemSchema], default: [] },
    baseAmount: { type: Number, required: true },
    convenienceFee: { type: Number, default: 0 },
    gstAmount: { type: Number, default: 0 },
    totalPaid: { type: Number, required: true },
    paymentRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment', default: null },
    paymentOrderId: { type: String, default: null },
    paymentGatewayId: { type: String, default: null },
    paymentMethod: { type: String, default: 'upi' },
    status: { type: String, enum: ['confirmed', 'cancelled'], default: 'confirmed' },
    bookingDate: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('Ticket', ticketSchema);
