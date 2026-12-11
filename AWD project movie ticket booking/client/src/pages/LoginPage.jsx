import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogIn, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const redirectTo = location.state?.from || '/';

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const submitCredentials = async (targetEmail, targetPassword) => {
        setError('');
        setLoading(true);
        try {
            await login(targetEmail, targetPassword);
            navigate(redirectTo, { replace: true });
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        submitCredentials(email, password);
    };

    return (
        <div className="mx-auto mt-8 max-w-md rounded-2xl border border-slate-800 bg-slate-900/80 p-7 shadow-2xl">
            <div className="text-center">
                <h1 className="text-2xl font-extrabold text-white">Welcome Back</h1>
                <p className="mt-1 text-sm text-slate-400">Sign in to manage bookings and reserve seats.</p>
            </div>

            {error && (
                <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-300">Email Address</label>
                    <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                    />
                </div>

                <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-300">Password</label>
                    <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                    />
                </div>

                <button
                    type="submit"
                    disabled={loading}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
                >
                    <LogIn className="h-4 w-4" />
                    <span>{loading ? 'Signing In...' : 'Sign In'}</span>
                </button>
            </form>

            {/* Quick Demo Sign-In */}
            <div className="mt-6 rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-2.5">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Quick Demo Access</span>
                </p>
                <div className="grid grid-cols-2 gap-2">
                    <button
                        type="button"
                        disabled={loading}
                        onClick={() => submitCredentials('guest@kruzxcinema.com', 'Guest@123')}
                        className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-emerald-500/50 cursor-pointer"
                    >
                        Demo Guest
                    </button>
                    <button
                        type="button"
                        disabled={loading}
                        onClick={() => submitCredentials('admin@kruzxcinema.com', 'Admin@123')}
                        className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-emerald-500/50 cursor-pointer"
                    >
                        Demo Admin
                    </button>
                </div>
            </div>

            <p className="mt-5 text-center text-xs text-slate-400">
                New to Kruzx Cinema?{' '}
                <Link to="/register" className="font-semibold text-emerald-400 hover:underline">
                    Create an account
                </Link>
            </p>
        </div>
    );
}
