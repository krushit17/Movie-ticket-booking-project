import React from 'react';
import { Crown, Timer } from 'lucide-react';

const ROWS = ['A', 'B', 'C', 'D', 'E', 'F'];
const COLS = [1, 2, 3, 4, 5, 6, 7, 8];
const VIP_ROWS = new Set(['E', 'F']);

export function getSeatTier(seatId) {
    return VIP_ROWS.has(seatId.charAt(0)) ? 'VIP' : 'Standard';
}

export function getSeatPrice(seatId, basePrice, vipMultiplier = 1.35) {
    const raw = getSeatTier(seatId) === 'VIP' ? basePrice * vipMultiplier : basePrice;
    return Math.round(raw * 100) / 100;
}

export default function SeatMap({
    showtime,
    locks = [],
    holderId,
    selectedSeats = [],
    onToggleSeat,
    holdSecondsLeft
}) {
    const bookedSet = new Set(showtime?.bookedSeats || []);
    const lockMap = new Map(locks.map(l => [l.seatId, l]));

    const formatCountdown = (secs) => {
        if (!secs || secs <= 0) return null;
        const m = Math.floor(secs / 60);
        const s = secs % 60;
        return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    };

    const countdownText = formatCountdown(holdSecondsLeft);

    return (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-7">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h3 className="text-base font-bold text-white">Interactive Seat Map</h3>
                    <p className="text-xs text-slate-400">
                        Seats you pick are temporarily held in real time across all connected browsers.
                    </p>
                </div>

                {countdownText && selectedSeats.length > 0 && (
                    <div className="flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                        <Timer className="h-3.5 w-3.5 animate-pulse" />
                        <span>Hold expires in {countdownText}</span>
                    </div>
                )}
            </div>

            {/* Curved Cinema Screen */}
            <div className="mx-auto mb-8 max-w-md">
                <div className="h-2.5 w-full rounded-t-full bg-gradient-to-r from-emerald-500/20 via-emerald-400 to-emerald-500/20 shadow-[0_12px_30px_-2px_rgba(16,185,129,0.55)]" />
                <p className="mt-2 text-center text-[11px] font-bold uppercase tracking-[0.35em] text-slate-500">
                    Screen This Way
                </p>
            </div>

            {/* Seat Matrix */}
            <div className="overflow-x-auto pb-2">
                <div className="mx-auto flex w-fit flex-col gap-2.5">
                    {ROWS.map((row) => {
                        const isVip = VIP_ROWS.has(row);
                        return (
                            <div key={row} className="flex items-center gap-2">
                                <span
                                    className={`flex w-6 items-center justify-center text-xs font-bold ${
                                        isVip ? 'text-amber-400' : 'text-slate-400'
                                    }`}
                                    title={isVip ? 'VIP Recliner Row' : 'Standard Row'}
                                >
                                    {row}
                                </span>

                                <div className="flex items-center gap-1.5 sm:gap-2">
                                    {COLS.map((col) => {
                                        const seatId = `${row}${col}`;
                                        const isBooked = bookedSet.has(seatId);
                                        const lock = lockMap.get(seatId);
                                        const isHeldByOther = Boolean(lock && lock.holderId !== holderId);
                                        const isSelected = selectedSeats.includes(seatId);

                                        let btnStyle =
                                            'border-slate-700 bg-slate-800/90 text-slate-300 hover:border-emerald-400 hover:bg-emerald-500/20 hover:text-white cursor-pointer';

                                        if (isVip && !isBooked && !isHeldByOther && !isSelected) {
                                            btnStyle =
                                                'border-amber-500/40 bg-amber-500/10 text-amber-200 hover:border-amber-400 hover:bg-amber-500/25 cursor-pointer';
                                        }
                                        if (isSelected) {
                                            btnStyle =
                                                'border-emerald-400 bg-emerald-500 text-slate-950 font-extrabold shadow-lg shadow-emerald-500/30 scale-105 cursor-pointer';
                                        } else if (isHeldByOther) {
                                            btnStyle =
                                                'border-amber-500/60 bg-amber-500/25 text-amber-300 animate-pulse cursor-not-allowed';
                                        } else if (isBooked) {
                                            btnStyle =
                                                'border-rose-900/50 bg-rose-950/40 text-rose-500/50 cursor-not-allowed';
                                        }

                                        const price = getSeatPrice(
                                            seatId,
                                            showtime?.price || 15,
                                            showtime?.vipMultiplier || 1.35
                                        );

                                        return (
                                            <React.Fragment key={seatId}>
                                                {col === 5 && <div className="w-4 sm:w-7" aria-hidden="true" />}
                                                <button
                                                    type="button"
                                                    disabled={isBooked || isHeldByOther}
                                                    onClick={() => onToggleSeat(seatId)}
                                                    title={
                                                        isBooked
                                                            ? `${seatId} — Sold`
                                                            : isHeldByOther
                                                                ? `${seatId} — Held by another guest`
                                                                : `${seatId} (${isVip ? 'VIP' : 'Standard'}) — $${price.toFixed(2)}`
                                                    }
                                                    className={`flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-t-lg rounded-b-md border text-xs font-semibold transition-all duration-150 ${btnStyle}`}
                                                >
                                                    {col}
                                                </button>
                                            </React.Fragment>
                                        );
                                    })}
                                </div>

                                <span className="w-6 text-center text-[10px] font-semibold text-amber-400">
                                    {isVip ? <Crown className="mx-auto h-3.5 w-3.5" /> : ''}
                                </span>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Pricing Tiers & Legend */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 border-t border-slate-800/80 pt-5 text-xs text-slate-300">
                <div className="flex items-center gap-2">
                    <span className="h-4 w-4 rounded border border-slate-700 bg-slate-800" />
                    <span>Standard (${Number(showtime?.price || 0).toFixed(2)})</span>
                </div>
                <div className="flex items-center gap-2">
                    <span className="h-4 w-4 rounded border border-amber-500/50 bg-amber-500/15" />
                    <span>
                        VIP Recliner (${getSeatPrice('E1', showtime?.price || 0, showtime?.vipMultiplier || 1.35).toFixed(2)})
                    </span>
                </div>
                <div className="flex items-center gap-2">
                    <span className="h-4 w-4 rounded border border-emerald-400 bg-emerald-500" />
                    <span>Your Selection</span>
                </div>
                <div className="flex items-center gap-2">
                    <span className="h-4 w-4 rounded border border-amber-500/60 bg-amber-500/30 animate-pulse" />
                    <span>Held by Guest</span>
                </div>
                <div className="flex items-center gap-2">
                    <span className="h-4 w-4 rounded border border-rose-900/50 bg-rose-950/50" />
                    <span>Sold</span>
                </div>
            </div>
        </div>
    );
}
