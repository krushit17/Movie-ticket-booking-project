const crypto = require('crypto');

const SEAT_ROWS = ['A', 'B', 'C', 'D', 'E', 'F'];
const SEATS_PER_ROW = 8;
const VIP_ROWS = new Set(['E', 'F']);
const CONVENIENCE_FEE_PER_SEAT_INR = 30;
const GST_RATE = 0.18;

function isValidSeatId(seatId) {
    if (typeof seatId !== 'string') return false;
    return /^([A-F])([1-8])$/.test(seatId.trim().toUpperCase());
}

function getSeatTier(seatId) {
    const row = seatId.charAt(0).toUpperCase();
    return VIP_ROWS.has(row) ? 'VIP' : 'Standard';
}

function getSeatPrice(seatId, basePrice, vipMultiplier = 1.5) {
    const tier = getSeatTier(seatId);
    const raw = tier === 'VIP' ? basePrice * vipMultiplier : basePrice;
    return Math.round(raw);
}

function calculateOrderTotals(seatIds, basePrice, vipMultiplier = 1.5) {
    const seatBreakdown = seatIds.map((seatId) => ({
        seatId,
        tier: getSeatTier(seatId),
        price: getSeatPrice(seatId, basePrice, vipMultiplier)
    }));
    const baseAmount = seatBreakdown.reduce((sum, s) => sum + s.price, 0);
    const convenienceFee = seatIds.length * CONVENIENCE_FEE_PER_SEAT_INR;
    const gstAmount = Math.round(convenienceFee * GST_RATE * 100) / 100;
    const totalPaid = Math.round((baseAmount + convenienceFee + gstAmount) * 100) / 100;

    return {
        seatBreakdown,
        baseAmount,
        convenienceFee,
        gstAmount,
        totalPaid
    };
}

function generateBookingCode() {
    return 'KZX-' + crypto.randomBytes(3).toString('hex').toUpperCase();
}

module.exports = {
    SEAT_ROWS,
    SEATS_PER_ROW,
    VIP_ROWS,
    CONVENIENCE_FEE_PER_SEAT_INR,
    GST_RATE,
    isValidSeatId,
    getSeatTier,
    getSeatPrice,
    calculateOrderTotals,
    generateBookingCode
};
