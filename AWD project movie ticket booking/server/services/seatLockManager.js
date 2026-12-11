const MAX_SEATS_PER_HOLD = 6;

class SeatLockManager {
    constructor(ttlMs = 5 * 60 * 1000) {
        this.ttlMs = ttlMs;
        // Map<showtimeId, Map<seatId, { seatId, holderId, socketId, expiresAt }>>
        this.showtimeLocks = new Map();
        this.onExpireCallback = null;

        this.cleanupTimer = setInterval(() => {
            this.pruneAllExpired();
        }, 10000);
        if (this.cleanupTimer.unref) {
            this.cleanupTimer.unref();
        }
    }

    setOnExpire(cb) {
        this.onExpireCallback = cb;
    }

    _getMap(showtimeId) {
        const key = String(showtimeId);
        if (!this.showtimeLocks.has(key)) {
            this.showtimeLocks.set(key, new Map());
        }
        return this.showtimeLocks.get(key);
    }

    _pruneShowtime(showtimeId) {
        const key = String(showtimeId);
        const map = this.showtimeLocks.get(key);
        if (!map) return false;
        const now = Date.now();
        let changed = false;
        for (const [seatId, lock] of map.entries()) {
            if (lock.expiresAt <= now) {
                map.delete(seatId);
                changed = true;
            }
        }
        if (map.size === 0) {
            this.showtimeLocks.delete(key);
        }
        return changed;
    }

    pruneAllExpired() {
        for (const showtimeId of Array.from(this.showtimeLocks.keys())) {
            const changed = this._pruneShowtime(showtimeId);
            if (changed && this.onExpireCallback) {
                this.onExpireCallback(showtimeId, this.getLocks(showtimeId));
            }
        }
    }

    getLocks(showtimeId) {
        this._pruneShowtime(showtimeId);
        const map = this.showtimeLocks.get(String(showtimeId));
        if (!map) return [];
        return Array.from(map.values()).map(({ seatId, holderId, expiresAt }) => ({
            seatId,
            holderId,
            expiresAt
        }));
    }

    lockSeat(showtimeId, seatId, holderId, socketId = null) {
        const key = String(showtimeId);
        this._pruneShowtime(key);
        const map = this._getMap(key);
        const existing = map.get(seatId);

        if (existing && existing.holderId !== holderId) {
            return {
                ok: false,
                reason: `Seat ${seatId} is currently held by another guest.`,
                locks: this.getLocks(key)
            };
        }

        // Count how many seats this holder already holds in this showtime
        let holderCount = 0;
        for (const lock of map.values()) {
            if (lock.holderId === holderId) holderCount++;
        }
        if (!existing && holderCount >= MAX_SEATS_PER_HOLD) {
            return {
                ok: false,
                reason: `You can hold up to ${MAX_SEATS_PER_HOLD} seats per booking.`,
                locks: this.getLocks(key)
            };
        }

        const now = Date.now();
        const expiresAt = now + this.ttlMs;
        // Refresh all locks held by this holder so the checkout timer stays consistent
        for (const lock of map.values()) {
            if (lock.holderId === holderId) {
                lock.expiresAt = expiresAt;
                if (socketId) lock.socketId = socketId;
            }
        }

        map.set(seatId, {
            seatId,
            holderId,
            socketId,
            expiresAt
        });

        return {
            ok: true,
            locks: this.getLocks(key),
            expiresAt
        };
    }

    unlockSeat(showtimeId, seatId, holderId) {
        const key = String(showtimeId);
        this._pruneShowtime(key);
        const map = this.showtimeLocks.get(key);
        if (!map) return { ok: true, locks: [] };

        const existing = map.get(seatId);
        if (existing && existing.holderId === holderId) {
            map.delete(seatId);
        }
        return { ok: true, locks: this.getLocks(key) };
    }

    releaseSeats(showtimeId, seatIds) {
        const key = String(showtimeId);
        const map = this.showtimeLocks.get(key);
        if (!map) return [];
        for (const seatId of seatIds) {
            map.delete(seatId);
        }
        if (map.size === 0) {
            this.showtimeLocks.delete(key);
        }
        return this.getLocks(key);
    }

    releaseBySocket(socketId) {
        const affectedShowtimes = [];
        for (const [showtimeId, map] of this.showtimeLocks.entries()) {
            let changed = false;
            for (const [seatId, lock] of map.entries()) {
                if (lock.socketId === socketId) {
                    map.delete(seatId);
                    changed = true;
                }
            }
            if (map.size === 0) {
                this.showtimeLocks.delete(showtimeId);
            }
            if (changed) {
                affectedShowtimes.push(showtimeId);
            }
        }
        return affectedShowtimes;
    }

    verifySeatsAvailableForHolder(showtimeId, seatIds, holderId) {
        const key = String(showtimeId);
        this._pruneShowtime(key);
        const map = this.showtimeLocks.get(key);
        if (!map) return { ok: true };

        for (const seatId of seatIds) {
            const lock = map.get(seatId);
            if (lock && lock.holderId !== holderId) {
                return {
                    ok: false,
                    conflictSeat: seatId,
                    reason: `Seat ${seatId} is currently held by another user.`
                };
            }
        }
        return { ok: true };
    }

    clearAll() {
        this.showtimeLocks.clear();
    }

    stopCleanup() {
        clearInterval(this.cleanupTimer);
    }
}

module.exports = SeatLockManager;
