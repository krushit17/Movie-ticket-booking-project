const mongoose = require('mongoose');

const screenSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    format: { type: String, enum: ['2D', '3D', 'IMAX', '4DX'], default: '2D' },
    totalSeats: { type: Number, default: 48 }
}, { _id: false });

const theatreSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true, index: true },
    area: { type: String, required: true, trim: true },
    address: { type: String, default: '', trim: true },
    amenities: { type: [String], default: ['M-Ticket', 'Food & Beverage', 'Parking'] },
    cancellable: { type: Boolean, default: true },
    screens: { type: [screenSchema], default: [] }
}, { timestamps: true });

theatreSchema.index({ city: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('Theatre', theatreSchema);
