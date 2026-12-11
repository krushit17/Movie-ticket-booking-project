import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Film, Ticket, ShieldCheck, LogOut, LogIn, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
    const { user, logout, isAdmin } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();

    const isActive = (path) => location.pathname === path;

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-md">
            <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
                <Link to="/" className="flex items-center gap-2.5 group">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 text-slate-950 shadow-lg shadow-emerald-500/20 transition-transform group-hover:scale-105">
                        <Film className="h-5 w-5" />
                    </div>
                    <div>
                        <span className="text-lg font-extrabold tracking-tight text-white">KRUZX</span>
                        <span className="ml-1.5 text-xs font-semibold uppercase tracking-widest text-emerald-400">Cinema</span>
                    </div>
                </Link>

                <nav className="flex items-center gap-2 sm:gap-3">
                    <Link
                        to="/"
                        className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                            isActive('/')
                                ? 'bg-emerald-500/15 text-emerald-400'
                                : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                        }`}
                    >
                        Now Showing
                    </Link>

                    {user && (
                        <Link
                            to="/tickets"
                            className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                                isActive('/tickets')
                                    ? 'bg-emerald-500/15 text-emerald-400'
                                    : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                            }`}
                        >
                            <Ticket className="h-4 w-4" />
                            <span>My Tickets</span>
                        </Link>
                    )}

                    {isAdmin && (
                        <Link
                            to="/admin"
                            className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                                isActive('/admin')
                                    ? 'bg-emerald-500/15 text-emerald-400'
                                    : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                            }`}
                        >
                            <ShieldCheck className="h-4 w-4" />
                            <span>Admin</span>
                        </Link>
                    )}

                    {user ? (
                        <div className="ml-2 flex items-center gap-2 border-l border-slate-800 pl-3">
                            <div className="hidden items-center gap-1.5 text-xs text-slate-400 md:flex">
                                <User className="h-3.5 w-3.5 text-emerald-400" />
                                <span className="max-w-[140px] truncate font-medium text-slate-200">{user.name || user.email}</span>
                            </div>
                            <button
                                onClick={handleLogout}
                                className="flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-rose-500/50 hover:bg-rose-500/10 hover:text-rose-300 cursor-pointer"
                            >
                                <LogOut className="h-3.5 w-3.5" />
                                <span>Sign Out</span>
                            </button>
                        </div>
                    ) : (
                        <Link
                            to="/login"
                            className="ml-2 flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-sm font-semibold text-slate-950 shadow-md shadow-emerald-500/20 transition hover:bg-emerald-400"
                        >
                            <LogIn className="h-4 w-4" />
                            <span>Sign In</span>
                        </Link>
                    )}
                </nav>
            </div>
        </header>
    );
}
