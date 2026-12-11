import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { QrCode, XCircle, Calendar, MapPin, Ticket, Download, MessageCircle, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';
import TicketModal from '../components/TicketModal';

export default function TicketsPage() {
    const [tickets, setTickets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [activeTicket, setActiveTicket] = useState(null);
    const [downloadingId, setDownloadingId] = useState(null);
    const location = useLocation();
    const notifications = location.state?.notifications;

    const loadTickets = () => {
        setLoading(true);
        api.getMyTickets()
            .then((data) => {
                setTickets(data);
                if (location.state?.newTicketId) {
                    const created = data.find((t) => t._id === location.state.newTicketId);
                    if (created) setActiveTicket(created);
                }
            })
            .catch((err) => setError(err.message))
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        loadTickets();
    }, []);

    const handleDownloadPdf = async (t) => {
        setDownloadingId(t._id);
        try {
            await api.downloadTicketPdf(t._id, t.bookingCode);
        } catch (err) {
            alert(err.message);
        } finally {
            setDownloadingId(null);
        }
    };

    const handleCancel = async (ticketId) => {
        if (!window.confirm('Cancel this booking, release seats, and initiate refund?')) return;
        try {
            const updated = await api.cancelTicket(ticketId);
            setTickets((prev) => prev.map((t) => (t._id === ticketId ? { ...t, ...updated } : t)));
        } catch (err) {
            alert(err.message);
        }
    };

    return (
        <div className="mx-auto max-w-4xl space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-extrabold text-white">My M-Tickets</h1>
                    <p className="text-sm text-slate-400">
                        Download your PDF ticket, share confirmation on WhatsApp, or manage refunds.
                    </p>
                </div>
                <Link
                    to="/"
                    className="rounded-xl bg-emerald-500/15 px-4 py-2 text-xs font-bold text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25"
                >
                    Book More Movies
                </Link>
            </div>

            {notifications && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-200">
                    <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                        <span>
                            Booking confirmed!{' '}
                            {notifications.email?.sent
                                ? 'Confirmation email with PDF ticket sent to your Gmail.'
                                : 'Download your PDF M-Ticket or send confirmation to WhatsApp below.'}
                        </span>
                    </div>
                    {notifications.whatsappShareUrl && (
                        <a
                            href={notifications.whatsappShareUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 font-bold text-slate-950 hover:bg-emerald-400"
                        >
                            <MessageCircle className="h-3.5 w-3.5" /> Send to WhatsApp
                        </a>
                    )}
                </div>
            )}

            {error && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
                    {error}
                </div>
            )}

            {loading ? (
                <div className="space-y-4">
                    {[1, 2].map((i) => (
                        <div key={i} className="h-36 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/50" />
                    ))}
                </div>
            ) : tickets.length === 0 ? (
                <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-12 text-center">
                    <Ticket className="mx-auto h-10 w-10 text-slate-500" />
                    <p className="mt-3 text-base font-semibold text-slate-200">No bookings yet</p>
                    <p className="mt-1 text-sm text-slate-400">Pick a movie and theatre to reserve seats.</p>
                    <Link
                        to="/"
                        className="mt-5 inline-block rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400"
                    >
                        Explore Movies
                    </Link>
                </div>
            ) : (
                <div className="space-y-4">
                    {tickets.map((t) => {
                        const isCancelled = t.status === 'cancelled';
                        return (
                            <div
                                key={t._id}
                                className={`flex flex-col justify-between gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center ${isCancelled
                                    ? 'border-slate-800/70 bg-slate-900/40 opacity-75'
                                    : 'border-slate-800 bg-slate-900/80'
                                    }`}
                            >
                                <div className="space-y-2">
                                    <div className="flex flex-wrap items-center gap-2.5">
                                        <span className="font-mono text-xs font-bold text-emerald-400">
                                            {t.bookingCode}
                                        </span>
                                        <span
                                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${isCancelled
                                                ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                                                : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                                                }`}
                                        >
                                            {isCancelled ? 'Cancelled & Refunded' : 'Confirmed'}
                                        </span>
                                        {t.paymentMethod && (
                                            <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-300">
                                                {t.paymentMethod}
                                            </span>
                                        )}
                                    </div>

                                    <h3 className="text-lg font-bold text-white">
                                        {t.movieTitle}{' '}
                                        <span className="text-xs font-normal text-slate-400">
                                            ({t.format} • {t.language})
                                        </span>
                                    </h3>

                                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-400">
                                        <span className="flex items-center gap-1">
                                            <MapPin className="h-3.5 w-3.5 text-emerald-400" />
                                            {t.theatreName} ({t.city}) — {t.screenName}
                                        </span>
                                        <span className="flex items-center gap-1">
                                            <Calendar className="h-3.5 w-3.5 text-emerald-400" />
                                            {new Date(t.showtimeDate).toLocaleString('en-IN')}
                                        </span>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                        <span className="text-xs text-slate-400 mr-1">Seats:</span>
                                        {t.selectedSeats.map((s) => (
                                            <span
                                                key={s}
                                                className="rounded bg-slate-800 px-2 py-0.5 font-mono text-xs font-bold text-emerald-300 border border-slate-700"
                                            >
                                                {s}
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                <div className="flex flex-row items-center justify-between gap-3 border-t border-slate-800 pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                                    <div className="text-right">
                                        <span className="text-xs text-slate-400 block">Total Paid</span>
                                        <span className="text-xl font-extrabold text-emerald-400">
                                            ₹{Number(t.totalPaid).toFixed(2)}
                                        </span>
                                    </div>

                                    {!isCancelled && (
                                        <div className="flex flex-wrap items-center justify-end gap-2">
                                            <button
                                                onClick={() => setActiveTicket(t)}
                                                className="flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                                            >
                                                <QrCode className="h-4 w-4" />
                                                <span>QR</span>
                                            </button>
                                            <button
                                                onClick={() => handleDownloadPdf(t)}
                                                disabled={downloadingId === t._id}
                                                className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-700 disabled:opacity-50 cursor-pointer"
                                            >
                                                <Download className="h-3.5 w-3.5" />
                                                <span>{downloadingId === t._id ? '...' : 'PDF'}</span>
                                            </button>
                                            {t.whatsappShareUrl && (
                                                <a
                                                    href={t.whatsappShareUrl}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="flex items-center gap-1 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
                                                >
                                                    <MessageCircle className="h-3.5 w-3.5" />
                                                    <span>WhatsApp</span>
                                                </a>
                                            )}
                                            <button
                                                onClick={() => handleCancel(t._id)}
                                                className="flex items-center gap-1 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                                            >
                                                <XCircle className="h-3.5 w-3.5" />
                                                <span>Cancel</span>
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            <TicketModal ticket={activeTicket} onClose={() => setActiveTicket(null)} />
        </div>
    );
}
