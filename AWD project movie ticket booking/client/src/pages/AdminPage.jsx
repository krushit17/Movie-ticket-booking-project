import React, { useEffect, useState } from 'react';
import { BarChart3, Film, Plus, Trash2, Edit3, CalendarPlus, DollarSign, Users, Armchair } from 'lucide-react';
import { api } from '../services/api';

export default function AdminPage() {
    const [analytics, setAnalytics] = useState(null);
    const [movies, setMovies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [newMovie, setNewMovie] = useState({
        title: '',
        genre: 'Action',
        rating: 'PG-13',
        durationMins: 130,
        language: 'English',
        price: 15,
        description: '',
        imageUrl: ''
    });

    const [editingId, setEditingId] = useState(null);
    const [editForm, setEditForm] = useState({});
    const [showtimeDraft, setShowtimeDraft] = useState({});

    const loadAll = async () => {
        setLoading(true);
        try {
            const [analyticsData, moviesData] = await Promise.all([
                api.getAdminAnalytics(),
                api.getMovies()
            ]);
            setAnalytics(analyticsData);
            setMovies(moviesData);
            setError('');
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAll();
    }, []);

    const handleCreateMovie = async (e) => {
        e.preventDefault();
        try {
            await api.createMovie(newMovie);
            setNewMovie({
                title: '',
                genre: 'Action',
                rating: 'PG-13',
                durationMins: 130,
                language: 'English',
                price: 15,
                description: '',
                imageUrl: ''
            });
            loadAll();
        } catch (err) {
            alert(err.message);
        }
    };

    const startEdit = (movie) => {
        setEditingId(movie._id);
        setEditForm({
            title: movie.title,
            genre: movie.genre,
            rating: movie.rating,
            price: movie.price,
            durationMins: movie.durationMins,
            description: movie.description,
            imageUrl: movie.imageUrl
        });
    };

    const handleSaveEdit = async (movieId) => {
        try {
            await api.updateMovie(movieId, editForm);
            setEditingId(null);
            loadAll();
        } catch (err) {
            alert(err.message);
        }
    };

    const handleDeleteMovie = async (movieId) => {
        if (!window.confirm('Delete this movie and all its showtimes/tickets?')) return;
        try {
            await api.deleteMovie(movieId);
            loadAll();
        } catch (err) {
            alert(err.message);
        }
    };

    const handleAddShowtime = async (movie) => {
        const draft = showtimeDraft[movie._id] || {};
        if (!draft.startTime) {
            alert('Select a date and time for the showtime.');
            return;
        }
        try {
            await api.createShowtime({
                movieId: movie._id,
                startTime: draft.startTime,
                theaterName: draft.theaterName || 'Screen 1 • Dolby Atmos',
                format: draft.format || '2D',
                price: movie.price
            });
            setShowtimeDraft((prev) => ({ ...prev, [movie._id]: {} }));
            loadAll();
        } catch (err) {
            alert(err.message);
        }
    };

    const handleDeleteShowtime = async (showtimeId) => {
        try {
            await api.deleteShowtime(showtimeId);
            loadAll();
        } catch (err) {
            alert(err.message);
        }
    };

    if (loading) {
        return <div className="py-20 text-center text-slate-400">Loading admin dashboard...</div>;
    }

    if (error) {
        return (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-6 text-rose-300">
                {error}
            </div>
        );
    }

    const summary = analytics?.summary || {};
    const maxRevenue = Math.max(1, ...(analytics?.moviePerformance || []).map((m) => m.revenue));

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-2xl font-extrabold text-white">Cinema Operations &amp; Analytics</h1>
                <p className="text-sm text-slate-400">Monitor box-office revenue, theater occupancy, movies, and showtimes.</p>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
                        <span>Total Revenue</span>
                        <DollarSign className="h-4 w-4 text-emerald-400" />
                    </div>
                    <p className="mt-2 text-2xl font-extrabold text-emerald-400">
                        ${Number(summary.totalRevenue || 0).toFixed(2)}
                    </p>
                </div>
                <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
                        <span>Confirmed Bookings</span>
                        <Users className="h-4 w-4 text-sky-400" />
                    </div>
                    <p className="mt-2 text-2xl font-extrabold text-white">{summary.confirmedBookings || 0}</p>
                </div>
                <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
                        <span>Seats Sold</span>
                        <Armchair className="h-4 w-4 text-amber-400" />
                    </div>
                    <p className="mt-2 text-2xl font-extrabold text-white">
                        {summary.totalSeatsSold || 0}{' '}
                        <span className="text-sm font-normal text-slate-400">/ {summary.totalCapacity || 0}</span>
                    </p>
                </div>
                <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
                        <span>Occupancy Rate</span>
                        <BarChart3 className="h-4 w-4 text-violet-400" />
                    </div>
                    <p className="mt-2 text-2xl font-extrabold text-white">{summary.occupancyRate || 0}%</p>
                </div>
            </div>

            {/* Movie Performance + Add Movie */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 lg:col-span-5 space-y-4">
                    <h2 className="flex items-center gap-2 text-base font-bold text-white">
                        <BarChart3 className="h-4 w-4 text-emerald-400" />
                        <span>Box Office by Movie</span>
                    </h2>
                    {analytics?.moviePerformance?.length ? (
                        <div className="space-y-3">
                            {analytics.moviePerformance.map((item) => (
                                <div key={item.movieId} className="space-y-1">
                                    <div className="flex justify-between text-xs">
                                        <span className="font-semibold text-slate-200">{item.title}</span>
                                        <span className="text-emerald-400 font-bold">
                                            ${item.revenue.toFixed(2)} ({item.tickets} seats)
                                        </span>
                                    </div>
                                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                                        <div
                                            className="h-full rounded-full bg-emerald-500"
                                            style={{ width: `${Math.round((item.revenue / maxRevenue) * 100)}%` }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-sm text-slate-500">No confirmed ticket revenue recorded yet.</p>
                    )}
                </div>

                <form
                    onSubmit={handleCreateMovie}
                    className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 lg:col-span-7 space-y-4"
                >
                    <h2 className="flex items-center gap-2 text-base font-bold text-white">
                        <Plus className="h-4 w-4 text-emerald-400" />
                        <span>Add New Movie</span>
                    </h2>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <input
                            type="text"
                            required
                            placeholder="Title"
                            value={newMovie.title}
                            onChange={(e) => setNewMovie({ ...newMovie, title: e.target.value })}
                            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none sm:col-span-2"
                        />
                        <input
                            type="text"
                            required
                            placeholder="Genre (e.g. Sci-Fi)"
                            value={newMovie.genre}
                            onChange={(e) => setNewMovie({ ...newMovie, genre: e.target.value })}
                            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <input
                            type="text"
                            required
                            placeholder="Rating (PG-13)"
                            value={newMovie.rating}
                            onChange={(e) => setNewMovie({ ...newMovie, rating: e.target.value })}
                            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                        />
                        <input
                            type="number"
                            step="0.5"
                            min="1"
                            required
                            placeholder="Base Price ($)"
                            value={newMovie.price}
                            onChange={(e) => setNewMovie({ ...newMovie, price: e.target.value })}
                            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                        />
                        <input
                            type="number"
                            min="30"
                            placeholder="Duration (min)"
                            value={newMovie.durationMins}
                            onChange={(e) => setNewMovie({ ...newMovie, durationMins: e.target.value })}
                            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                        />
                        <input
                            type="text"
                            placeholder="Language"
                            value={newMovie.language}
                            onChange={(e) => setNewMovie({ ...newMovie, language: e.target.value })}
                            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                        />
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <input
                            type="text"
                            placeholder="Short description"
                            value={newMovie.description}
                            onChange={(e) => setNewMovie({ ...newMovie, description: e.target.value })}
                            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                        />
                        <input
                            type="text"
                            placeholder="Poster URL (optional)"
                            value={newMovie.imageUrl}
                            onChange={(e) => setNewMovie({ ...newMovie, imageUrl: e.target.value })}
                            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                        />
                    </div>

                    <button
                        type="submit"
                        className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                    >
                        + Add Movie
                    </button>
                </form>
            </div>

            {/* Manage Movies & Showtimes */}
            <div className="space-y-4">
                <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                    <Film className="h-5 w-5 text-emerald-400" />
                    <span>Movies &amp; Showtime Scheduling</span>
                </h2>

                <div className="space-y-4">
                    {movies.map((movie) => {
                        const draft = showtimeDraft[movie._id] || {};
                        return (
                            <div key={movie._id} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
                                {editingId === movie._id ? (
                                    <div className="space-y-3">
                                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                                            <input
                                                type="text"
                                                value={editForm.title}
                                                onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                                                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white sm:col-span-2"
                                            />
                                            <input
                                                type="text"
                                                value={editForm.genre}
                                                onChange={(e) => setEditForm({ ...editForm, genre: e.target.value })}
                                                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                                            />
                                            <input
                                                type="number"
                                                step="0.5"
                                                value={editForm.price}
                                                onChange={(e) => setEditForm({ ...editForm, price: e.target.value })}
                                                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                                            />
                                        </div>
                                        <div className="flex gap-2">
                                            <button
                                                onClick={() => handleSaveEdit(movie._id)}
                                                className="rounded-lg bg-emerald-500 px-4 py-1.5 text-xs font-bold text-slate-950 cursor-pointer"
                                            >
                                                Save
                                            </button>
                                            <button
                                                onClick={() => setEditingId(null)}
                                                className="rounded-lg bg-slate-800 px-4 py-1.5 text-xs font-semibold text-slate-300 cursor-pointer"
                                            >
                                                Cancel
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                                        <div>
                                            <h3 className="text-base font-bold text-white">{movie.title}</h3>
                                            <p className="text-xs text-slate-400">
                                                {movie.genre} • {movie.rating} • ${Number(movie.price).toFixed(2)} •{' '}
                                                {movie.showtimesCount} showtimes
                                            </p>
                                        </div>
                                        <div className="flex gap-2">
                                            <button
                                                onClick={() => startEdit(movie)}
                                                className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 cursor-pointer"
                                            >
                                                <Edit3 className="h-3.5 w-3.5" /> Edit
                                            </button>
                                            <button
                                                onClick={() => handleDeleteMovie(movie._id)}
                                                className="flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                                            >
                                                <Trash2 className="h-3.5 w-3.5" /> Delete
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {/* Showtimes */}
                                <div className="mt-4 border-t border-slate-800 pt-4 space-y-3">
                                    <div className="flex flex-wrap gap-2">
                                        {(movie.showtimes || []).map((st) => (
                                            <span
                                                key={st._id}
                                                className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-300"
                                            >
                                                <span>
                                                    {new Date(st.startTime).toLocaleString([], {
                                                        month: 'short',
                                                        day: 'numeric',
                                                        hour: '2-digit',
                                                        minute: '2-digit'
                                                    })}{' '}
                                                    ({st.format} • {st.bookedSeats.length}/{st.totalSeats})
                                                </span>
                                                <button
                                                    onClick={() => handleDeleteShowtime(st._id)}
                                                    className="text-rose-400 hover:text-rose-300 cursor-pointer"
                                                    title="Remove showtime"
                                                >
                                                    ✕
                                                </button>
                                            </span>
                                        ))}
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        <input
                                            type="datetime-local"
                                            value={draft.startTime || ''}
                                            onChange={(e) =>
                                                setShowtimeDraft((prev) => ({
                                                    ...prev,
                                                    [movie._id]: { ...draft, startTime: e.target.value }
                                                }))
                                            }
                                            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                                        />
                                        <input
                                            type="text"
                                            placeholder="Screen 1 • Dolby Atmos"
                                            value={draft.theaterName || ''}
                                            onChange={(e) =>
                                                setShowtimeDraft((prev) => ({
                                                    ...prev,
                                                    [movie._id]: { ...draft, theaterName: e.target.value }
                                                }))
                                            }
                                            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                                        />
                                        <select
                                            value={draft.format || '2D'}
                                            onChange={(e) =>
                                                setShowtimeDraft((prev) => ({
                                                    ...prev,
                                                    [movie._id]: { ...draft, format: e.target.value }
                                                }))
                                            }
                                            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                                        >
                                            <option value="2D">2D</option>
                                            <option value="3D">3D</option>
                                            <option value="IMAX">IMAX</option>
                                        </select>
                                        <button
                                            type="button"
                                            onClick={() => handleAddShowtime(movie)}
                                            className="flex items-center gap-1 rounded-lg bg-emerald-500/20 px-3 py-1.5 text-xs font-bold text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30 cursor-pointer"
                                        >
                                            <CalendarPlus className="h-3.5 w-3.5" /> Add Showtime
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Recent Bookings */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
                <h2 className="mb-4 text-base font-bold text-white">Recent Reservations</h2>
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-800 text-slate-400">
                            <tr>
                                <th className="py-2.5 pr-4">Code</th>
                                <th className="py-2.5 pr-4">Guest</th>
                                <th className="py-2.5 pr-4">Movie</th>
                                <th className="py-2.5 pr-4">Seats</th>
                                <th className="py-2.5 pr-4">Total</th>
                                <th className="py-2.5">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/70">
                            {(analytics?.recentBookings || []).map((b) => (
                                <tr key={b._id} className="text-slate-300">
                                    <td className="py-2.5 pr-4 font-mono font-bold text-emerald-400">{b.bookingCode}</td>
                                    <td className="py-2.5 pr-4">{b.customerName}</td>
                                    <td className="py-2.5 pr-4">{b.movieTitle}</td>
                                    <td className="py-2.5 pr-4 font-mono">{b.selectedSeats.join(', ')}</td>
                                    <td className="py-2.5 pr-4 font-bold">${Number(b.totalPaid).toFixed(2)}</td>
                                    <td className="py-2.5">
                                        <span
                                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                                b.status === 'cancelled'
                                                    ? 'bg-rose-500/15 text-rose-400'
                                                    : 'bg-emerald-500/15 text-emerald-300'
                                            }`}
                                        >
                                            {b.status}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                            {(!analytics?.recentBookings || analytics.recentBookings.length === 0) && (
                                <tr>
                                    <td colSpan="6" className="py-6 text-center text-slate-500">
                                        No bookings recorded yet.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
