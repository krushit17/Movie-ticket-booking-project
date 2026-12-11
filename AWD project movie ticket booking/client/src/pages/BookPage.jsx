import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, Lock, MapPin, ShieldCheck, AlertCircle } from 'lucide-react';
import { api } from '../services/api';
import { getSocket, getTabHolderId } from '../services/socket';
import { useAuth } from '../context/AuthContext';
import SeatMap, { getSeatPrice, getSeatTier } from '../components/SeatMap';

export default function BookPage() {
    const { movieId } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const holderId = useMemo(() => getTabHolderId(), []);

    const [movie, setMovie] = useState(null);
    const [selectedShowtimeId, setSelectedShowtimeId] = useState(null);
    const [activeShowtime, setActiveShowtime] = useState(null);
    const [locks, setLocks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [socketNotice, setSocketNotice] = useState('');
    const [customerName, setCustomerName] = useState(user?.name || '');
    const [email, setEmail] = useState(user?.email || '');
    const [nowMs, setNowMs] = useState(Date.now());

    useEffect(() => {
        if (user) {
            setCustomerName((prev) => prev || user.name || '');
            setEmail((prev) => prev || user.email || '');
        }
    }, [user]);

    // Tick every second for live lock countdown
    useEffect(() => {
        const timer = setInterval(() => setNowMs(Date.now()), 1000);
        return () => clearInterval(timer);
    }, []);

    // Load movie & showtimes
    useEffect(() => {
        let active = true;
        setLoading(true);
        api.getMovieById(movieId)
            .then((data) => {
                if (!active) return;
                setMovie(data);
                if (data.showtimes && data.showtimes.length > 0) {
                    setSelectedShowtimeId(data.showtimes[0]._id);
                }
            })
            .catch((err) => {
                if (active) setError(err.message);
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => { active = false; };
    }, [movieId]);

    // Join showtime room & subscribe to Socket.IO real-time seat updates
    useEffect(() => {
        if (!selectedShowtimeId) return;

        let active = true;
        const socket = getSocket();

        api.getShowtime(selectedShowtimeId)
            .then((st) => {
                if (!active) return;
                setActiveShowtime(st);
                setLocks(st.locks || []);
                socket.emit('join-showtime', { showtimeId: selectedShowtimeId });
            })
            .catch((err) => {
                if (active) setError(err.message);
            });

        const handleLocksUpdated = (payload) => {
            if (payload.showtimeId === selectedShowtimeId) {
                setLocks(payload.locks || []);
            }
        };

        const handleSeatsUpdated = (payload) => {
            if (payload.showtimeId === selectedShowtimeId) {
                setActiveShowtime((prev) => (prev ? { ...prev, bookedSeats: payload.bookedSeats } : prev));
                setLocks(payload.locks || []);
            }
        };

        const handleLockError = (payload) => {
            setSocketNotice(payload?.message || 'Could not hold seat.');
            setTimeout(() => setSocketNotice(''), 4000);
        };

        socket.on('locks-updated', handleLocksUpdated);
        socket.on('seats-updated', handleSeatsUpdated);
        socket.on('lock-error', handleLockError);

        return () => {
            active = false;
            socket.emit('leave-showtime', { showtimeId: selectedShowtimeId });
            socket.off('locks-updated', handleLocksUpdated);
            socket.off('seats-updated', handleSeatsUpdated);
            socket.off('lock-error', handleLockError);
        };
    }, [selectedShowtimeId]);

    const myLocks = useMemo(
        () => locks.filter((l) => l.holderId === holderId && l.expiresAt > nowMs),
        [locks, holderId, nowMs]
    );

    const selectedSeats = useMemo(
        () => myLocks.map((l) => l.seatId).sort(),
        [myLocks]
    );

    const holdSecondsLeft = useMemo(() => {
        if (myLocks.length === 0) return 0;
        const maxExpiry = Math.max(...myLocks.map((l) => l.expiresAt));
        return Math.max(0, Math.ceil((maxExpiry - nowMs) / 1000));
    }, [myLocks, nowMs]);

    const handleToggleSeat = (seatId) => {
        if (!selectedShowtimeId) return;
        setSocketNotice('');
        const socket = getSocket();
        const isCurrentlyMine = selectedSeats.includes(seatId);
        if (isCurrentlyMine) {
            socket.emit('unlock-seat', { showtimeId: selectedShowtimeId, seatId, holderId });
        } else {
            socket.emit('lock-seat', { showtimeId: selectedShowtimeId, seatId, holderId });
        }
    };

    const seatBreakdown = useMemo(() => {
        if (!activeShowtime) return [];
        return selectedSeats.map((seatId) => ({
            seatId,
            tier: getSeatTier(seatId),
            price: getSeatPrice(seatId, activeShowtime.price, activeShowtime.vipMultiplier)
        }));
    }, [selectedSeats, activeShowtime]);

    const totalAmount = useMemo(
        () => seatBreakdown.reduce((sum, item) => sum + item.price, 0),
        [seatBreakdown]
    );

    const handleConfirmBooking = async (e) => {
        e.preventDefault();
        if (!user) {
            navigate('/login', { state: { from: `/book/${movieId}` } });
            return;
        }
        if (selectedSeats.length === 0) {
            setError('Please select at least one seat.');
            return;
        }

        setSubmitting(true);
        setError('');
        try {
            const ticket = await api.bookTickets({
                showtimeId: selectedShowtimeId,
                selectedSeats,
                customerName,
                email,
                holderId
            });
            navigate('/tickets', { state: { newTicketId: ticket._id } });
        } catch (err) {
            setError(err.message);
            // Refresh showtime state on conflict
            const fresh = await api.getShowtime(selectedShowtimeId).catch(() => null);
            if (fresh) {
                setActiveShowtime(fresh);
                setLocks(fresh.locks || []);
            }
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return <div className="py-20 text-center text-slate-400">Loading movie &amp; live seat map...</div>;
    }

    if (!movie) {
        return (
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center">
                <p className="text-rose-400">{error || 'Movie not found.'}</p>
                <Link to="/" className="mt-4 inline-block text-sm text-emerald-400 hover:underline">
                    Back to movies
                </Link>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <Link
                to="/"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-300 transition hover:border-slate-700 hover:text-white"
            >
                <ArrowLeft className="h-4 w-4" />
                <span>Back to Movies</span>
            </Link>

            {/* Movie Header */}
            <div className="flex flex-col gap-5 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:flex-row sm:items-center">
                <img
                    src={movie.imageUrl}
                    alt={movie.title}
                    className="h-36 w-24 shrink-0 rounded-xl object-cover border border-slate-700"
                />
                <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-xs font-bold text-emerald-400 border border-emerald-500/30">
                            {movie.rating}
                        </span>
                        <span className="text-xs text-slate-400">{movie.genre}</span>
                        <span className="text-xs text-slate-500">•</span>
                        <span className="flex items-center gap-1 text-xs text-slate-400">
                            <Clock className="h-3.5 w-3.5" /> {movie.durationMins || 125} mins
                        </span>
                    </div>
                    <h1 className="text-2xl font-extrabold text-white sm:text-3xl">{movie.title}</h1>
                    <p className="max-w-2xl text-sm text-slate-400">{movie.description}</p>
                </div>
            </div>

            {/* Showtime Selector */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
                <h2 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-emerald-400">
                    <Calendar className="h-4 w-4" />
                    <span>1. Select Showtime</span>
                </h2>

                {movie.showtimes?.length > 0 ? (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        {movie.showtimes.map((st) => {
                            const active = st._id === selectedShowtimeId;
                            const seatsLeft = st.totalSeats - (st.bookedSeats?.length || 0);
                            const dt = new Date(st.startTime);
                            return (
                                <button
                                    key={st._id}
                                    type="button"
                                    onClick={() => setSelectedShowtimeId(st._id)}
                                    className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition cursor-pointer ${
                                        active
                                            ? 'border-emerald-500 bg-emerald-500/15 shadow-lg shadow-emerald-500/10'
                                            : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                                    }`}
                                >
                                    <div className="flex w-full items-center justify-between">
                                        <span className="text-xs font-semibold text-slate-400">
                                            {dt.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                                        </span>
                                        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                                            {st.format}
                                        </span>
                                    </div>
                                    <span className="mt-1 text-base font-extrabold text-white">
                                        {dt.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
                                    </span>
                                    <span className="mt-1 flex items-center gap-1 text-[11px] text-slate-400">
                                        <MapPin className="h-3 w-3" /> {st.theaterName}
                                    </span>
                                    <span className="mt-2 text-[11px] font-semibold text-emerald-400">
                                        {seatsLeft} seats left • ${Number(st.price).toFixed(2)}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                ) : (
                    <p className="text-sm text-slate-400">No showtimes scheduled for this movie yet.</p>
                )}
            </div>

            {socketNotice && (
                <div className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
                    <AlertCircle className="h-4 w-4 shrink-0 text-amber-400" />
                    <span>{socketNotice}</span>
                </div>
            )}

            {/* Main Booking Workspace */}
            {activeShowtime && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    <div className="lg:col-span-7 xl:col-span-8">
                        <SeatMap
                            showtime={activeShowtime}
                            locks={locks}
                            holderId={holderId}
                            selectedSeats={selectedSeats}
                            onToggleSeat={handleToggleSeat}
                            holdSecondsLeft={holdSecondsLeft}
                        />
                    </div>

                    <div className="lg:col-span-5 xl:col-span-4">
                        <form
                            onSubmit={handleConfirmBooking}
                            className="sticky top-24 rounded-2xl border border-slate-800 bg-slate-900/80 p-6 space-y-5"
                        >
                            <div>
                                <h3 className="text-lg font-bold text-white">Order Summary</h3>
                                <p className="text-xs text-slate-400">
                                    {activeShowtime.theaterName} • {activeShowtime.format}
                                </p>
                            </div>

                            <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                                {seatBreakdown.length === 0 ? (
                                    <p className="text-sm text-slate-500">Click seats on the map to hold them.</p>
                                ) : (
                                    seatBreakdown.map((item) => (
                                        <div key={item.seatId} className="flex items-center justify-between text-sm">
                                            <div className="flex items-center gap-2">
                                                <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-xs font-bold text-emerald-300">
                                                    {item.seatId}
                                                </span>
                                                <span className="text-xs text-slate-400">{item.tier}</span>
                                            </div>
                                            <span className="font-semibold text-slate-200">${item.price.toFixed(2)}</span>
                                        </div>
                                    ))
                                )}
                                <div className="border-t border-slate-800 pt-3 mt-3 flex items-center justify-between">
                                    <span className="text-sm font-semibold text-slate-300">Total</span>
                                    <span className="text-2xl font-extrabold text-emerald-400">
                                        ${totalAmount.toFixed(2)}
                                    </span>
                                </div>
                            </div>

                            {error && (
                                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
                                    {error}
                                </div>
                            )}

                            {!user ? (
                                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-center space-y-3">
                                    <p className="text-xs text-amber-200">
                                        Sign in to complete your reservation and receive your QR e-ticket.
                                    </p>
                                    <Link
                                        to="/login"
                                        state={{ from: `/book/${movieId}` }}
                                        className="block w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400"
                                    >
                                        Sign In to Checkout
                                    </Link>
                                </div>
                            ) : (
                                <>
                                    <div className="space-y-3">
                                        <div>
                                            <label className="mb-1 block text-xs font-semibold text-slate-300">
                                                Ticket Holder Name
                                            </label>
                                            <input
                                                type="text"
                                                required
                                                value={customerName}
                                                onChange={(e) => setCustomerName(e.target.value)}
                                                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                                            />
                                        </div>
                                        <div>
                                            <label className="mb-1 block text-xs font-semibold text-slate-300">
                                                Confirmation Email
                                            </label>
                                            <input
                                                type="email"
                                                required
                                                value={email}
                                                onChange={(e) => setEmail(e.target.value)}
                                                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                                            />
                                        </div>
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={submitting || selectedSeats.length === 0}
                                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500 cursor-pointer"
                                    >
                                        <Lock className="h-4 w-4" />
                                        <span>
                                            {submitting
                                                ? 'Locking Seats...'
                                                : `Confirm Booking (${selectedSeats.length} ${selectedSeats.length === 1 ? 'Seat' : 'Seats'})`}
                                        </span>
                                    </button>
                                </>
                            )}

                            <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
                                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                                <span>Atomic MongoDB reservation prevents double-booking</span>
                            </p>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
