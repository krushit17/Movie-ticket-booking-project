const Showtime = require('../models/Showtime');
const { isValidSeatId } = require('../utils/seats');

function roomName(showtimeId) {
    return `showtime:${showtimeId}`;
}

function attachSeatSocket(io, seatLockManager) {
    seatLockManager.setOnExpire((showtimeId, locks) => {
        io.to(roomName(showtimeId)).emit('locks-updated', {
            showtimeId: String(showtimeId),
            locks
        });
    });

    io.on('connection', (socket) => {
        socket.on('join-showtime', ({ showtimeId }) => {
            if (!showtimeId) return;
            for (const room of socket.rooms) {
                if (room.startsWith('showtime:')) {
                    socket.leave(room);
                }
            }
            const room = roomName(showtimeId);
            socket.join(room);
            socket.emit('locks-updated', {
                showtimeId: String(showtimeId),
                locks: seatLockManager.getLocks(showtimeId)
            });
        });

        socket.on('leave-showtime', ({ showtimeId }) => {
            if (!showtimeId) return;
            socket.leave(roomName(showtimeId));
        });

        socket.on('lock-seat', async ({ showtimeId, seatId, holderId }) => {
            if (!showtimeId || !seatId || !holderId) return;
            const normalizedSeat = String(seatId).trim().toUpperCase();
            if (!isValidSeatId(normalizedSeat)) {
                socket.emit('lock-error', { seatId: normalizedSeat, message: 'Invalid seat ID.' });
                return;
            }

            try {
                const showtime = await Showtime.findById(showtimeId).select('bookedSeats').lean();
                if (!showtime) {
                    socket.emit('lock-error', { seatId: normalizedSeat, message: 'Showtime not found.' });
                    return;
                }
                if (showtime.bookedSeats.includes(normalizedSeat)) {
                    socket.emit('lock-error', { seatId: normalizedSeat, message: `Seat ${normalizedSeat} is already booked.` });
                    return;
                }

                const result = seatLockManager.lockSeat(showtimeId, normalizedSeat, holderId, socket.id);
                if (!result.ok) {
                    socket.emit('lock-error', { seatId: normalizedSeat, message: result.reason });
                    socket.emit('locks-updated', { showtimeId: String(showtimeId), locks: result.locks });
                    return;
                }

                io.to(roomName(showtimeId)).emit('locks-updated', {
                    showtimeId: String(showtimeId),
                    locks: result.locks
                });
            } catch (err) {
                socket.emit('lock-error', { seatId: normalizedSeat, message: err.message });
            }
        });

        socket.on('unlock-seat', ({ showtimeId, seatId, holderId }) => {
            if (!showtimeId || !seatId || !holderId) return;
            const normalizedSeat = String(seatId).trim().toUpperCase();
            const result = seatLockManager.unlockSeat(showtimeId, normalizedSeat, holderId);
            io.to(roomName(showtimeId)).emit('locks-updated', {
                showtimeId: String(showtimeId),
                locks: result.locks
            });
        });

        socket.on('disconnect', () => {
            const affectedShowtimes = seatLockManager.releaseBySocket(socket.id);
            for (const showtimeId of affectedShowtimes) {
                io.to(roomName(showtimeId)).emit('locks-updated', {
                    showtimeId: String(showtimeId),
                    locks: seatLockManager.getLocks(showtimeId)
                });
            }
        });
    });
}

module.exports = { attachSeatSocket };
