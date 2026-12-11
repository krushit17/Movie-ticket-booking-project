const crypto = require('crypto');

const SEAT_ROWS = ['A', 'B', 'C', 'D', 'E', 'F'];
const SEATS_PER_ROW = 8;
const VIP_ROWS = new Set(['E', 'F']);

function isValidSeatId(seatId) {
    if (typeof seatId !== 'string') return false;
    const match = /^([A-F])([1-8])$/.exec(seatId.trim().toUpperCase());
    return Boolean(match);
}

function getSeatTier(seatId) {
    const row = seatId.charAt(0).toUpperCase();
    return VIP_ROWS.has(row) ? 'VIP' : 'Standard';
}

function getSeatPrice(seatId, basePrice, vipMultiplier = 1.35) {
    const tier = getSeatTier(seatId);
    const raw = tier === 'VIP' ? basePrice * vipMultiplier : basePrice;
    return Math.round(raw * 100) / 100;
}

function generateBookingCode() {
    return 'KZX-' + crypto.randomBytes(3).toString('hex').toUpperCase();
}

module.exports = {
    SEAT_ROWS,
    SEATS_PER_ROW,
    VIP_ROWS,
    isValidSeatId,
    getSeatTier,
    getSeatPrice,
    generateBookingCode
};
