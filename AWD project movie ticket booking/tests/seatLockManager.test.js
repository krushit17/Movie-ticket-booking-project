const test = require('node:test');
const assert = require('node:assert/strict');
const SeatLockManager = require('../server/services/seatLockManager');

test('SeatLockManager: prevents another user from locking an already held seat', () => {
    const manager = new SeatLockManager(60000);
    try {
        const res1 = manager.lockSeat('show1', 'A1', 'userA', 'sockA');
        assert.equal(res1.ok, true);
        assert.equal(res1.locks.length, 1);

        const res2 = manager.lockSeat('show1', 'A1', 'userB', 'sockB');
        assert.equal(res2.ok, false);
        assert.match(res2.reason, /currently held/i);
    } finally {
        manager.stopCleanup();
    }
});

test('SeatLockManager: enforces max 6 seats per holder per showtime', () => {
    const manager = new SeatLockManager(60000);
    try {
        ['A1', 'A2', 'A3', 'A4', 'A5', 'A6'].forEach((seat) => {
            const res = manager.lockSeat('show1', seat, 'userA', 'sockA');
            assert.equal(res.ok, true);
        });

        const seventh = manager.lockSeat('show1', 'A7', 'userA', 'sockA');
        assert.equal(seventh.ok, false);
        assert.match(seventh.reason, /up to 6 seats/i);
    } finally {
        manager.stopCleanup();
    }
});

test('SeatLockManager: expires locks after TTL and invokes callback', async () => {
    const manager = new SeatLockManager(40);
    let expiredCalled = false;
    manager.setOnExpire((showtimeId, locks) => {
        if (showtimeId === 'show1' && locks.length === 0) {
            expiredCalled = true;
        }
    });

    try {
        manager.lockSeat('show1', 'B3', 'userA', 'sockA');
        await new Promise((r) => setTimeout(r, 65));
        manager.pruneAllExpired();

        assert.equal(manager.getLocks('show1').length, 0);
        assert.equal(expiredCalled, true);

        const resB = manager.lockSeat('show1', 'B3', 'userB', 'sockB');
        assert.equal(resB.ok, true);
    } finally {
        manager.stopCleanup();
    }
});

test('SeatLockManager: releases all locks for a disconnected socket', () => {
    const manager = new SeatLockManager(60000);
    try {
        manager.lockSeat('show1', 'C1', 'userA', 'sockA');
        manager.lockSeat('show2', 'D2', 'userA', 'sockA');
        manager.lockSeat('show1', 'C2', 'userB', 'sockB');

        const affected = manager.releaseBySocket('sockA');
        assert.deepEqual(affected.sort(), ['show1', 'show2']);
        assert.deepEqual(
            manager.getLocks('show1').map((l) => l.seatId),
            ['C2']
        );
        assert.equal(manager.getLocks('show2').length, 0);
    } finally {
        manager.stopCleanup();
    }
});
