import React, { useEffect, useState } from 'react';
import { Search, Sparkles, Radio, MapPin } from 'lucide-react';
import { api } from '../services/api';
import { useCity } from '../context/CityContext';
import MovieCard from '../components/MovieCard';

const GENRES = ['All', 'Sci-Fi', 'Action', 'Comedy', 'Thriller', 'Drama', 'Animation'];

export default function HomePage() {
    const { city } = useCity();
    const [movies, setMovies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [search, setSearch] = useState('');
    const [genre, setGenre] = useState('All');

    useEffect(() => {
        let active = true;
        setLoading(true);
        const timer = setTimeout(() => {
            api.getMovies({ search, genre, city })
                .then((data) => {
                    if (active) {
                        setMovies(data);
                        setError('');
                    }
                })
                .catch((err) => {
                    if (active) setError(err.message);
                })
                .finally(() => {
                    if (active) setLoading(false);
                });
        }, 160);

        return () => {
            active = false;
            clearTimeout(timer);
        };
    }, [search, genre, city]);

    return (
        <div className="space-y-8">
            {/* Hero Banner */}
            <section className="relative overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/40 p-6 sm:p-10">
                <div className="relative z-10 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                            <Radio className="h-3.5 w-3.5 animate-pulse" />
                            <span>Live Multi-Theatre Seat Locking</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800/80 px-3 py-1 text-xs font-semibold text-slate-200">
                            <MapPin className="h-3.5 w-3.5 text-emerald-400" />
                            <span>{city === 'All' ? 'All Cities' : city}</span>
                        </span>
                    </div>

                    <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
                        Movies &amp; Theatres in <span className="text-emerald-400">{city === 'All' ? 'India' : city}</span>
                    </h1>
                    <p className="mt-3 text-sm text-slate-300 sm:text-base">
                        Compare showtimes across PVR, INOX &amp; Cinepolis screens, lock seats in real time via Socket.IO,
                        and pay seamlessly in ₹ via Razorpay UPI, Cards &amp; NetBanking.
                    </p>
                </div>

                <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl" />
            </section>

            {/* Search & Genre Filters */}
            <section className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="relative w-full md:max-w-sm">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search movies, languages, genres..."
                        className="w-full rounded-xl border border-slate-800 bg-slate-900/90 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 transition focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {GENRES.map((g) => (
                        <button
                            key={g}
                            onClick={() => setGenre(g)}
                            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                                genre === g
                                    ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                                    : 'border border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700 hover:text-white'
                            }`}
                        >
                            {g}
                        </button>
                    ))}
                </div>
            </section>

            {error && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
                    {error}
                </div>
            )}

            {loading ? (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {[1, 2, 3, 4].map((n) => (
                        <div key={n} className="h-[440px] animate-pulse rounded-2xl border border-slate-800 bg-slate-900/50" />
                    ))}
                </div>
            ) : movies.length === 0 ? (
                <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-12 text-center">
                    <Sparkles className="mx-auto h-8 w-8 text-slate-500" />
                    <p className="mt-3 text-base font-semibold text-slate-300">No movies match your filter</p>
                    <p className="mt-1 text-sm text-slate-500">Try clearing your search or switching cities.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {movies.map((movie) => (
                        <MovieCard key={movie._id} movie={movie} />
                    ))}
                </div>
            )}
        </div>
    );
}
