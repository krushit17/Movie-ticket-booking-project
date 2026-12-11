const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
    orderId: { type: String, required: true, unique: true, index: true },
    paymentId: { type: String, default: null, index: true },
    signature: { type: String, default: null },
    gateway: { type: String, enum: ['razorpay', 'demo_gateway'], required: true },
    method: { type: String, enum: ['upi', 'card', 'netbanking', 'wallet', 'razorpay'], default: 'upi' },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
    status: { type: String, enum: ['created', 'paid', 'failed', 'refunded'], default: 'created' },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    showtimeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Showtime', required: true },
    selectedSeats: { type: [String], required: true },
    ticketId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ticket', default: null },
    refundId: { type: String, default: null }
}, { timestamps: true });

module.exports = mongoose.model('Payment', paymentSchema);
