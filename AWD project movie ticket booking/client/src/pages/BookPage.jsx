import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
    ArrowLeft,
    Calendar,
    Clock,
    Lock,
    MapPin,
    ShieldCheck,
    AlertCircle,
    Building2,
    CheckCircle2,
    Info
} from 'lucide-react';
import { api } from '../services/api';
import { getSocket, getTabHolderId } from '../services/socket';
import { useAuth } from '../context/AuthContext';
import { useCity } from '../context/CityContext';
import SeatMap, { getSeatPrice, getSeatTier } from '../components/SeatMap';
import PaymentModal from '../components/PaymentModal';

const CONVENIENCE_FEE_PER_SEAT = 30;
const GST_RATE = 0.18;

function dateKey(iso) {
    const d = new Date(iso);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function BookPage() {
    const { movieId } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const { city } = useCity();
    const holderId = useMemo(() => getTabHolderId(), []);

    const [movie, setMovie] = useState(null);
    const [selectedDate, setSelectedDate] = useState('');
    const [selectedShowtimeId, setSelectedShowtimeId] = useState(null);
    const [activeShowtime, setActiveShowtime] = useState(null);
    const [locks, setLocks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [socketNotice, setSocketNotice] = useState('');
    const [customerName, setCustomerName] = useState(user?.name || '');
    const [email, setEmail] = useState(user?.email || '');
    const [phone, setPhone] = useState('');
    const [nowMs, setNowMs] = useState(Date.now());

    // Payment gateway state
    const [pendingOrder, setPendingOrder] = useState(null);
    const [verifyingPayment, setVerifyingPayment] = useState(false);

    useEffect(() => {
        if (user) {
            setCustomerName((prev) => prev || user.name || '');
            setEmail((prev) => prev || user.email || '');
        }
    }, [user]);

    useEffect(() => {
        const timer = setInterval(() => setNowMs(Date.now()), 1000);
        return () => clearInterval(timer);
    }, []);

    // Load movie & theatre-grouped showtimes for selected city
    useEffect(() => {
        let active = true;
        setLoading(true);
        setSelectedShowtimeId(null);
        setActiveShowtime(null);

        api.getMovieById(movieId, city)
            .then((data) => {
                if (!active) return;
                setMovie(data);
                if (data.showtimes && data.showtimes.length > 0) {
                    const firstDate = dateKey(data.showtimes[0].startTime);
                    setSelectedDate(firstDate);
                    setSelectedShowtimeId(data.showtimes[0]._id);
                } else {
                    setSelectedDate('');
                }
            })
            .catch((err) => {
                if (active) setError(err.message);
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => { active = false; };
    }, [movieId, city]);

    // Extract available dates
    const availableDates = useMemo(() => {
        if (!movie?.showtimes) return [];
        const seen = new Map();
        for (const st of movie.showtimes) {
            const key = dateKey(st.startTime);
            if (!seen.has(key)) {
                seen.set(key, new Date(st.startTime));
            }
        }
        return Array.from(seen.entries()).map(([key, date]) => ({ key, date }));
    }, [movie]);

    // Filter theatreGroups by selectedDate
    const visibleTheatreGroups = useMemo(() => {
        if (!movie?.theatreGroups) return [];
        return movie.theatreGroups
            .map((grp) => ({
                theatre: grp.theatre,
                showtimes: grp.showtimes.filter((st) => !selectedDate || dateKey(st.startTime) === selectedDate)
            }))
            .filter((grp) => grp.showtimes.length > 0);
    }, [movie, selectedDate]);

    // Auto-select first showtime when date changes
    useEffect(() => {
        if (visibleTheatreGroups.length > 0) {
            const allVisibleIds = visibleTheatreGroups.flatMap((g) => g.showtimes.map((s) => s._id));
            if (!allVisibleIds.includes(selectedShowtimeId)) {
                setSelectedShowtimeId(allVisibleIds[0]);
            }
        }
    }, [visibleTheatreGroups, selectedShowtimeId]);

    // Join Socket.IO room for active showtime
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

    const baseAmount = useMemo(
        () => seatBreakdown.reduce((sum, item) => sum + item.price, 0),
        [seatBreakdown]
    );
    const convenienceFee = selectedSeats.length * CONVENIENCE_FEE_PER_SEAT;
    const gstAmount = Math.round(convenienceFee * GST_RATE * 100) / 100;
    const totalPayable = Math.round((baseAmount + convenienceFee + gstAmount) * 100) / 100;

    const completeVerification = async (verificationPayload) => {
        setVerifyingPayment(true);
        setError('');
        try {
            const res = await api.verifyPayment({
                ...verificationPayload,
                customerName,
                email,
                phone,
                holderId
            });
            setPendingOrder(null);
            navigate('/tickets', {
                state: {
                    newTicketId: res.ticket._id,
                    notifications: res.notifications
                }
            });
        } catch (err) {
            setError(err.message);
            setPendingOrder(null);
            const fresh = await api.getShowtime(selectedShowtimeId).catch(() => null);
            if (fresh) {
                setActiveShowtime(fresh);
                setLocks(fresh.locks || []);
            }
        } finally {
            setVerifyingPayment(false);
        }
    };

    const handleInitiatePayment = async (e) => {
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
            const order = await api.createPaymentOrder({
                showtimeId: selectedShowtimeId,
                selectedSeats,
                holderId
            });

            if (order.gateway === 'razorpay' && window.Razorpay) {
                const options = {
                    key: order.keyId,
                    amount: order.amountPaise,
                    currency: 'INR',
                    name: 'Kruzx Show',
                    description: `${movie.title} (${selectedSeats.join(', ')})`,
                    order_id: order.orderId,
                    prefill: {
                        name: customerName,
                        email
                    },
                    theme: { color: '#10b981' },
                    handler: (response) => {
                        completeVerification({
                            orderId: order.orderId,
                            paymentId: response.razorpay_payment_id,
                            signature: response.razorpay_signature,
                            method: 'razorpay'
                        });
                    }
                };
                const rzp = new window.Razorpay(options);
                rzp.open();
            } else {
                setPendingOrder(order);
            }
        } catch (err) {
            setError(err.message);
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
        return <div className="py-20 text-center text-slate-400">Loading theatres &amp; live seat map...</div>;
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
                        <span className="text-xs text-slate-300 font-medium">{movie.genre}</span>
                        <span className="text-xs text-slate-500">•</span>
                        <span className="text-xs text-slate-300">{movie.language}</span>
                        <span className="text-xs text-slate-500">•</span>
                        <span className="flex items-center gap-1 text-xs text-slate-400">
                            <Clock className="h-3.5 w-3.5" /> {movie.durationMins || 130} mins
                        </span>
                    </div>
                    <h1 className="text-2xl font-extrabold text-white sm:text-3xl">{movie.title}</h1>
                    <p className="max-w-2xl text-sm text-slate-400">{movie.description}</p>
                </div>
            </div>

            {/* BookMyShow-style Date Tabs & Theatre Matrix */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-emerald-400">
                        <Building2 className="h-4 w-4" />
                        <span>1. Select Theatre &amp; Showtime ({city === 'All' ? 'All Cities' : city})</span>
                    </h2>

                    {availableDates.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                            {availableDates.map(({ key, date }) => {
                                const isActive = key === selectedDate;
                                return (
                                    <button
                                        key={key}
                                        type="button"
                                        onClick={() => setSelectedDate(key)}
                                        className={`rounded-xl border px-3.5 py-2 text-center transition cursor-pointer ${
                                            isActive
                                                ? 'border-emerald-500 bg-emerald-500 text-slate-950 font-extrabold'
                                                : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
                                        }`}
                                    >
                                        <span className="block text-[10px] uppercase">
                                            {date.toLocaleDateString('en-IN', { weekday: 'short' })}
                                        </span>
                                        <span className="text-xs font-bold">
                                            {date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>

                {visibleTheatreGroups.length === 0 ? (
                    <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-6 text-center text-sm text-slate-400">
                        No showtimes found in <strong>{city}</strong>. Switch your city in the top bar to see theatres in other cities.
                    </div>
                ) : (
                    <div className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-950/60">
                        {visibleTheatreGroups.map(({ theatre, showtimes }) => (
                            <div
                                key={theatre._id}
                                className="flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between"
                            >
                                <div className="space-y-1.5 lg:max-w-sm">
                                    <div className="flex items-center gap-2">
                                        <h3 className="text-sm font-bold text-white">{theatre.name}</h3>
                                        {city === 'All' && (
                                            <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                                                {theatre.city}
                                            </span>
                                        )}
                                    </div>
                                    <p className="flex items-center gap-1 text-xs text-slate-400">
                                        <MapPin className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                                        <span>{theatre.area ? `${theatre.area}, ${theatre.city}` : theatre.city}</span>
                                    </p>
                                    <div className="flex flex-wrap items-center gap-2 pt-1">
                                        {(theatre.amenities || []).slice(0, 3).map((a) => (
                                            <span
                                                key={a}
                                                className="rounded-md bg-slate-900 px-2 py-0.5 text-[10px] text-slate-300 border border-slate-800"
                                            >
                                                {a}
                                            </span>
                                        ))}
                                        <span
                                            className={`inline-flex items-center gap-1 text-[10px] font-semibold ${
                                                theatre.cancellable ? 'text-emerald-400' : 'text-amber-400'
                                            }`}
                                        >
                                            {theatre.cancellable ? (
                                                <>
                                                    <CheckCircle2 className="h-3 w-3" /> Cancellation Available
                                                </>
                                            ) : (
                                                <>
                                                    <Info className="h-3 w-3" /> Non-cancellable
                                                </>
                                            )}
                                        </span>
                                    </div>
                                </div>

                                <div className="flex flex-wrap gap-2.5">
                                    {showtimes.map((st) => {
                                        const active = st._id === selectedShowtimeId;
                                        const seatsLeft = st.totalSeats - (st.bookedSeats?.length || 0);
                                        const isLow = seatsLeft > 0 && seatsLeft <= 12;
                                        const dt = new Date(st.startTime);

                                        return (
                                            <button
                                                key={st._id}
                                                type="button"
                                                onClick={() => setSelectedShowtimeId(st._id)}
                                                className={`min-w-[118px] rounded-xl border px-3 py-2 text-left transition cursor-pointer ${
                                                    active
                                                        ? 'border-emerald-400 bg-emerald-500/20 shadow-md shadow-emerald-500/10'
                                                        : 'border-slate-700 bg-slate-900 hover:border-emerald-500/50'
                                                }`}
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <span
                                                        className={`text-xs font-extrabold ${
                                                            seatsLeft === 0
                                                                ? 'text-slate-500'
                                                                : isLow
                                                                    ? 'text-amber-400'
                                                                    : 'text-emerald-400'
                                                        }`}
                                                    >
                                                        {dt.toLocaleTimeString('en-IN', {
                                                            hour: '2-digit',
                                                            minute: '2-digit'
                                                        })}
                                                    </span>
                                                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[9px] font-bold text-slate-200">
                                                        {st.format}
                                                    </span>
                                                </div>
                                                <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400">
                                                    <span>₹{st.price}</span>
                                                    <span>{seatsLeft} left</span>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {socketNotice && (
                <div className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
                    <AlertCircle className="h-4 w-4 shrink-0 text-amber-400" />
                    <span>{socketNotice}</span>
                </div>
            )}

            {/* Seat Map + Order Summary */}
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
                            onSubmit={handleInitiatePayment}
                            className="sticky top-24 rounded-2xl border border-slate-800 bg-slate-900/80 p-6 space-y-5"
                        >
                            <div>
                                <h3 className="text-lg font-bold text-white">Booking Summary</h3>
                                <p className="text-xs text-slate-400">
                                    {activeShowtime.theatreName} ({activeShowtime.city})
                                </p>
                                <p className="text-[11px] text-emerald-400 font-semibold mt-0.5">
                                    {activeShowtime.screenName} • {activeShowtime.format} •{' '}
                                    {new Date(activeShowtime.startTime).toLocaleString('en-IN', {
                                        day: '2-digit',
                                        month: 'short',
                                        hour: '2-digit',
                                        minute: '2-digit'
                                    })}
                                </p>
                            </div>

                            <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                                {seatBreakdown.length === 0 ? (
                                    <p className="text-sm text-slate-500">Pick seats from the map to calculate fare.</p>
                                ) : (
                                    <>
                                        {seatBreakdown.map((item) => (
                                            <div key={item.seatId} className="flex items-center justify-between text-sm">
                                                <div className="flex items-center gap-2">
                                                    <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-xs font-bold text-emerald-300">
                                                        {item.seatId}
                                                    </span>
                                                    <span className="text-xs text-slate-400">{item.tier}</span>
                                                </div>
                                                <span className="font-semibold text-slate-200">₹{item.price}</span>
                                            </div>
                                        ))}

                                        <div className="border-t border-slate-800 pt-2.5 mt-2.5 space-y-1.5 text-xs text-slate-400">
                                            <div className="flex justify-between">
                                                <span>Convenience Fee (₹{CONVENIENCE_FEE_PER_SEAT}/seat)</span>
                                                <span>₹{convenienceFee.toFixed(2)}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span>Integrated GST (18% on fee)</span>
                                                <span>₹{gstAmount.toFixed(2)}</span>
                                            </div>
                                        </div>
                                    </>
                                )}

                                <div className="border-t border-slate-800 pt-3 mt-3 flex items-center justify-between">
                                    <span className="text-sm font-semibold text-slate-200">Amount Payable</span>
                                    <span className="text-2xl font-extrabold text-emerald-400">
                                        ₹{totalPayable.toFixed(2)}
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
                                        Sign in to proceed to Razorpay UPI / Card checkout and receive your M-Ticket.
                                    </p>
                                    <Link
                                        to="/login"
                                        state={{ from: `/book/${movieId}` }}
                                        className="block w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400"
                                    >
                                        Sign In to Pay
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
                                                M-Ticket Email
                                            </label>
                                            <input
                                                type="email"
                                                required
                                                value={email}
                                                onChange={(e) => setEmail(e.target.value)}
                                                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                                            />
                                        </div>
                                        <div>
                                            <label className="mb-1 block text-xs font-semibold text-slate-300">
                                                WhatsApp Number (Optional)
                                            </label>
                                            <input
                                                type="tel"
                                                value={phone}
                                                onChange={(e) => setPhone(e.target.value)}
                                                placeholder="10-digit mobile for WhatsApp"
                                                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-600 focus:border-emerald-500 focus:outline-none"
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
                                                ? 'Creating Order...'
                                                : `Proceed to Pay ₹${totalPayable.toFixed(2)}`}
                                        </span>
                                    </button>
                                </>
                            )}

                            <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
                                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                                <span>Atomic seat reservation + Razorpay UPI/Card verification</span>
                            </p>
                        </form>
                    </div>
                </div>
            )}

            <PaymentModal
                order={pendingOrder}
                movieTitle={movie.title}
                processing={verifyingPayment}
                onCancel={() => setPendingOrder(null)}
                onConfirm={({ method }) =>
                    completeVerification({
                        orderId: pendingOrder.orderId,
                        method
                    })
                }
            />
        </div>
    );
}
