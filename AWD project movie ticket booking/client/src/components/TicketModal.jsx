import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { X, Download, MapPin, Calendar, Armchair, CreditCard, MessageCircle } from 'lucide-react';
import { api } from '../services/api';

export default function TicketModal({ ticket, onClose }) {
    const [downloading, setDownloading] = useState(false);
    if (!ticket) return null;

    const qrPayload = JSON.stringify({
        code: ticket.bookingCode,
        movie: ticket.movieTitle,
        theatre: ticket.theatreName,
        city: ticket.city,
        seats: ticket.selectedSeats,
        showtime: ticket.showtimeDate
    });

    const handleDownloadPdf = async () => {
        setDownloading(true);
        try {
            await api.downloadTicketPdf(ticket._id, ticket.bookingCode);
        } catch (err) {
            alert(err.message);
        } finally {
            setDownloading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
            <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-900 shadow-2xl">
                <button
                    onClick={onClose}
                    aria-label="Close e-ticket"
                    className="absolute right-3 top-3 rounded-lg p-1.5 text-slate-950/70 hover:bg-black/10 hover:text-slate-950 cursor-pointer"
                >
                    <X className="h-5 w-5" />
                </button>

                <div className="bg-gradient-to-r from-emerald-500 to-teal-500 px-6 py-5 text-slate-950">
                    <p className="text-xs font-bold uppercase tracking-widest opacity-80">Kruzx Show M-Ticket</p>
                    <h3 className="mt-1 text-xl font-extrabold">{ticket.movieTitle}</h3>
                    <p className="mt-0.5 text-xs font-bold opacity-85">
                        {ticket.language} • {ticket.format} | {ticket.bookingCode}
                    </p>
                </div>

                <div className="p-6">
                    <div className="flex flex-col items-center justify-center rounded-xl border border-slate-800 bg-white p-4">
                        <QRCodeSVG value={qrPayload} size={150} level="M" />
                        <span className="mt-2 font-mono text-xs font-bold tracking-wider text-slate-700">
                            {ticket.bookingCode}
                        </span>
                    </div>

                    <div className="mt-5 space-y-2.5 text-sm">
                        <div className="flex items-start gap-2.5 text-slate-300">
                            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                            <span>
                                {ticket.theatreName} ({ticket.city}) — {ticket.screenName}
                            </span>
                        </div>
                        <div className="flex items-start gap-2.5 text-slate-300">
                            <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                            <span>{new Date(ticket.showtimeDate).toLocaleString('en-IN')}</span>
                        </div>
                        <div className="flex items-start gap-2.5 text-slate-300">
                            <Armchair className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                            <div className="flex flex-wrap gap-1.5">
                                {ticket.selectedSeats.map((s) => (
                                    <span
                                        key={s}
                                        className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-xs font-bold text-emerald-300 border border-emerald-500/30"
                                    >
                                        {s}
                                    </span>
                                ))}
                            </div>
                        </div>
                        {ticket.paymentGatewayId && (
                            <div className="flex items-center gap-2.5 text-xs text-slate-400">
                                <CreditCard className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                                <span className="font-mono">
                                    Paid via {String(ticket.paymentMethod || 'UPI').toUpperCase()} • {ticket.paymentGatewayId}
                                </span>
                            </div>
                        )}
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-slate-700 pt-4">
                        <div>
                            <span className="text-xs text-slate-400 block">Total Paid</span>
                            <span className="text-lg font-extrabold text-emerald-400">
                                ₹{Number(ticket.totalPaid).toFixed(2)}
                            </span>
                        </div>

                        <div className="flex items-center gap-2">
                            {ticket.whatsappShareUrl && (
                                <a
                                    href={ticket.whatsappShareUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
                                >
                                    <MessageCircle className="h-4 w-4" />
                                    <span>WhatsApp</span>
                                </a>
                            )}
                            <button
                                onClick={handleDownloadPdf}
                                disabled={downloading}
                                className="flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
                            >
                                <Download className="h-4 w-4" />
                                <span>{downloading ? 'Generating...' : 'Download PDF'}</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
