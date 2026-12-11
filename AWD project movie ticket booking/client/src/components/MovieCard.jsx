import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, Globe, Ticket, Building2 } from 'lucide-react';

export default function MovieCard({ movie }) {
    const hasShowtimes = movie.showtimesCount > 0;
    const seatsLeft = movie.availableSeatsTotal ?? 0;
    const isSoldOut = hasShowtimes && seatsLeft === 0;
    const startingPrice = movie.minPrice ?? movie.price;

    return (
        <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-800/90 bg-slate-900/70 transition-all duration-300 hover:-translate-y-1 hover:border-emerald-500/40 hover:shadow-2xl hover:shadow-emerald-950/40">
            <div className="relative aspect-[2/3] w-full overflow-hidden bg-slate-950">
                <img
                    src={movie.imageUrl}
                    alt={movie.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent" />

                <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                    <span className="rounded-md bg-slate-950/80 px-2 py-0.5 text-xs font-bold text-emerald-400 backdrop-blur-sm border border-emerald-500/30">
                        {movie.rating}
                    </span>
                    <span className="rounded-md bg-slate-950/80 px-2 py-0.5 text-xs font-medium text-slate-200 backdrop-blur-sm border border-slate-700/60">
                        {movie.genre}
                    </span>
                </div>

                {movie.featured && (
                    <span className="absolute right-3 top-3 rounded-full bg-amber-500/90 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-slate-950 shadow">
                        Trending
                    </span>
                )}

                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs text-slate-300">
                    <span className="flex items-center gap-1 rounded-md bg-slate-950/75 px-2 py-1 backdrop-blur-sm">
                        <Clock className="h-3.5 w-3.5 text-emerald-400" />
                        {movie.durationMins || 125}m
                    </span>
                    <span className="flex items-center gap-1 rounded-md bg-slate-950/75 px-2 py-1 backdrop-blur-sm">
                        <Globe className="h-3.5 w-3.5 text-emerald-400" />
                        {movie.language || 'English'}
                    </span>
                </div>
            </div>

            <div className="flex flex-1 flex-col p-5">
                <h3 className="text-lg font-bold text-white line-clamp-1 group-hover:text-emerald-300 transition-colors">
                    {movie.title}
                </h3>
                <p className="mt-1.5 line-clamp-2 text-sm text-slate-400 flex-1">
                    {movie.description}
                </p>

                <div className="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-4">
                    <div>
                        <span className="text-xs text-slate-400 block">Tickets from</span>
                        <span className="text-xl font-extrabold text-emerald-400">
                            ₹{Number(startingPrice).toFixed(0)}
                        </span>
                    </div>

                    <div className="text-right">
                        {hasShowtimes ? (
                            <span
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                                    isSoldOut
                                        ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                                        : 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20'
                                }`}
                            >
                                <Building2 className="h-3 w-3" />
                                {isSoldOut
                                    ? 'Sold Out'
                                    : `${movie.theatresCount} ${movie.theatresCount === 1 ? 'Theatre' : 'Theatres'} • ${movie.showtimesCount} Shows`}
                            </span>
                        ) : (
                            <span className="text-xs text-slate-500">No shows in this city</span>
                        )}
                    </div>
                </div>

                <Link
                    to={`/book/${movie._id}`}
                    className={`mt-4 flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                        isSoldOut || !hasShowtimes
                            ? 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                            : 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400'
                    }`}
                >
                    <Ticket className="h-4 w-4" />
                    <span>{hasShowtimes ? 'Book Tickets' : 'Check Other Cities'}</span>
                </Link>
            </div>
        </article>
    );
}
