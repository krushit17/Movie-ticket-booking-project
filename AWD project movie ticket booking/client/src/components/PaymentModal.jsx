import React, { useState } from 'react';
import { CreditCard, Smartphone, Landmark, ShieldCheck, X, CheckCircle2 } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

export default function PaymentModal({ order, movieTitle, onConfirm, onCancel, processing }) {
    const [method, setMethod] = useState('upi');
    const [upiId, setUpiId] = useState('krushit@okaxis');
    const [cardNum, setCardNum] = useState('4111 1111 1111 4242');
    const [cardExpiry, setCardExpiry] = useState('08/29');
    const [cardCvv, setCardCvv] = useState('424');
    const [bank, setBank] = useState('HDFC Bank');

    if (!order) return null;

    const handlePay = (e) => {
        e.preventDefault();
        onConfirm({ method });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
                {/* Razorpay-style Header */}
                <div className="flex items-center justify-between bg-gradient-to-r from-sky-600 to-emerald-600 px-5 py-4 text-white">
                    <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider opacity-90">
                            KruzxPay • Test Payment Gateway
                        </p>
                        <h3 className="text-base font-extrabold">{movieTitle}</h3>
                        <p className="font-mono text-[11px] opacity-85">{order.orderId}</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <span className="text-xl font-extrabold">₹{Number(order.amount).toFixed(2)}</span>
                        <button
                            type="button"
                            onClick={onCancel}
                            disabled={processing}
                            className="rounded-lg p-1 hover:bg-white/20 cursor-pointer"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>
                </div>

                {/* Method Tabs */}
                <div className="grid grid-cols-3 border-b border-slate-800 bg-slate-950/60 text-xs font-semibold">
                    <button
                        type="button"
                        onClick={() => setMethod('upi')}
                        className={`flex items-center justify-center gap-1.5 py-3 transition cursor-pointer ${
                            method === 'upi' ? 'border-b-2 border-emerald-400 text-emerald-400 bg-slate-900' : 'text-slate-400 hover:text-white'
                        }`}
                    >
                        <Smartphone className="h-4 w-4" /> UPI / QR
                    </button>
                    <button
                        type="button"
                        onClick={() => setMethod('card')}
                        className={`flex items-center justify-center gap-1.5 py-3 transition cursor-pointer ${
                            method === 'card' ? 'border-b-2 border-emerald-400 text-emerald-400 bg-slate-900' : 'text-slate-400 hover:text-white'
                        }`}
                    >
                        <CreditCard className="h-4 w-4" /> Card
                    </button>
                    <button
                        type="button"
                        onClick={() => setMethod('netbanking')}
                        className={`flex items-center justify-center gap-1.5 py-3 transition cursor-pointer ${
                            method === 'netbanking' ? 'border-b-2 border-emerald-400 text-emerald-400 bg-slate-900' : 'text-slate-400 hover:text-white'
                        }`}
                    >
                        <Landmark className="h-4 w-4" /> NetBanking
                    </button>
                </div>

                <form onSubmit={handlePay} className="p-5 space-y-4">
                    {method === 'upi' && (
                        <div className="space-y-3">
                            <div className="flex items-center gap-4 rounded-xl border border-slate-800 bg-slate-950 p-3">
                                <div className="rounded-lg bg-white p-2">
                                    <QRCodeSVG
                                        value={`upi://pay?pa=kruzxcinema@okaxis&pn=KruzxCinema&am=${order.amount}&cu=INR&tr=${order.orderId}`}
                                        size={84}
                                    />
                                </div>
                                <div className="text-xs space-y-1">
                                    <p className="font-bold text-white">Scan with GPay / PhonePe / Paytm</p>
                                    <p className="text-slate-400">Or enter your UPI ID below to approve instantly in Test Mode.</p>
                                </div>
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold text-slate-300">UPI ID / VPA</label>
                                <input
                                    type="text"
                                    required
                                    value={upiId}
                                    onChange={(e) => setUpiId(e.target.value)}
                                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                                />
                            </div>
                        </div>
                    )}

                    {method === 'card' && (
                        <div className="space-y-3">
                            <div>
                                <label className="mb-1 block text-xs font-semibold text-slate-300">Card Number (Test Visa)</label>
                                <input
                                    type="text"
                                    required
                                    value={cardNum}
                                    onChange={(e) => setCardNum(e.target.value)}
                                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-white focus:border-emerald-500 focus:outline-none"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-slate-300">Expiry</label>
                                    <input
                                        type="text"
                                        required
                                        value={cardExpiry}
                                        onChange={(e) => setCardExpiry(e.target.value)}
                                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-white"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-slate-300">CVV</label>
                                    <input
                                        type="password"
                                        required
                                        maxLength={4}
                                        value={cardCvv}
                                        onChange={(e) => setCardCvv(e.target.value)}
                                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-white"
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    {method === 'netbanking' && (
                        <div>
                            <label className="mb-1.5 block text-xs font-semibold text-slate-300">Select Bank</label>
                            <div className="grid grid-cols-2 gap-2">
                                {['HDFC Bank', 'ICICI Bank', 'State Bank of India', 'Axis Bank'].map((b) => (
                                    <button
                                        key={b}
                                        type="button"
                                        onClick={() => setBank(b)}
                                        className={`rounded-xl border px-3 py-2.5 text-xs font-semibold text-left cursor-pointer ${
                                            bank === b
                                                ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                                                : 'border-slate-800 bg-slate-950 text-slate-300'
                                        }`}
                                    >
                                        {b}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={processing}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
                    >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>{processing ? 'Verifying Payment...' : `Pay ₹${Number(order.amount).toFixed(2)} Now`}</span>
                    </button>

                    <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                        <span>Secured by Razorpay-compatible server-side signature verification</span>
                    </p>
                </form>
            </div>
        </div>
    );
}
