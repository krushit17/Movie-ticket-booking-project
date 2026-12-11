import React, { useEffect, useState } from 'react';
import {
    BarChart3,
    Film,
    Plus,
    Trash2,
    Edit3,
    CalendarPlus,
    IndianRupee,
    Users,
    Armchair,
    Building2,
    Database,
    CreditCard
} from 'lucide-react';
import { api } from '../services/api';
import { useCity } from '../context/CityContext';

export default function AdminPage() {
    const { refreshCities } = useCity();
    const [activeTab, setActiveTab] = useState('analytics');
    const [analytics, setAnalytics] = useState(null);
    const [movies, setMovies] = useState([]);
    const [theatres, setTheatres] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [newMovie, setNewMovie] = useState({
        title: '',
        genre: 'Action',
        rating: 'UA 13+',
        durationMins: 135,
        language: 'Hindi',
        price: 250,
        description: '',
        imageUrl: ''
    });

    const [newTheatre, setNewTheatre] = useState({
        name: '',
        city: 'Ahmedabad',
        area: '',
        address: '',
        cancellable: true
    });

    const [editingId, setEditingId] = useState(null);
    const [editForm, setEditForm] = useState({});
    const [showtimeDraft, setShowtimeDraft] = useState({});

    const loadAll = async () => {
        setLoading(true);
        try {
            const [analyticsData, moviesData, theatreData] = await Promise.all([
                api.getAdminAnalytics(),
                api.getMovies(),
                api.getTheatres()
            ]);
            setAnalytics(analyticsData);
            setMovies(moviesData);
            setTheatres(theatreData.theatres || []);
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
                rating: 'UA 13+',
                durationMins: 135,
                language: 'Hindi',
                price: 250,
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

    const handleCreateTheatre = async (e) => {
        e.preventDefault();
        try {
            await api.createTheatre(newTheatre);
            setNewTheatre({ name: '', city: 'Ahmedabad', area: '', address: '', cancellable: true });
            refreshCities();
            loadAll();
        } catch (err) {
            alert(err.message);
        }
    };

    const handleDeleteTheatre = async (id) => {
        if (!window.confirm('Delete this theatre and all its scheduled showtimes?')) return;
        try {
            await api.deleteTheatre(id);
            refreshCities();
            loadAll();
        } catch (err) {
            alert(err.message);
        }
    };

    const handleAddShowtime = async (movie) => {
        const draft = showtimeDraft[movie._id] || {};
        const targetTheatreId = draft.theatreId || theatres[0]?._id;
        if (!draft.startTime || !targetTheatreId) {
            alert('Please pick both a theatre and date/time.');
            return;
        }
        try {
            await api.createShowtime({
                movieId: movie._id,
                theatreId: targetTheatreId,
                startTime: draft.startTime,
                format: draft.format || '2D',
                price: draft.price ? Number(draft.price) : movie.price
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
        return <div className="py-20 text-center text-slate-400">Loading MongoDB Admin Operations...</div>;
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
        <div className="space-y-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="flex items-center gap-2 text-2xl font-extrabold text-white">
                        <Database className="h-6 w-6 text-emerald-400" />
                        <span>Cinema Database &amp; Operations</span>
                    </h1>
                    <p className="text-sm text-slate-400">
                        Manage MongoDB collections: Theatres, Movies, Showtimes, Razorpay Payments &amp; Bookings.
                    </p>
                </div>

                {/* Section Tabs */}
                <div className="flex flex-wrap gap-2 rounded-xl border border-slate-800 bg-slate-900 p-1 text-xs font-semibold">
                    {[
                        { id: 'analytics', label: 'Analytics' },
                        { id: 'theatres', label: `Theatres (${theatres.length})` },
                        { id: 'movies', label: `Movies & Shows (${movies.length})` },
                        { id: 'payments', label: 'Payments & Bookings' }
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`rounded-lg px-3 py-2 transition cursor-pointer ${
                                activeTab === tab.id
                                    ? 'bg-emerald-500 text-slate-950 font-bold'
                                    : 'text-slate-300 hover:text-white'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
                        <span>Total Box Office</span>
                        <IndianRupee className="h-4 w-4 text-emerald-400" />
                    </div>
                    <p className="mt-2 text-2xl font-extrabold text-emerald-400">
                        ₹{Number(summary.totalRevenue || 0).toFixed(2)}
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
                        <span>Local Theatres</span>
                        <Building2 className="h-4 w-4 text-amber-400" />
                    </div>
                    <p className="mt-2 text-2xl font-extrabold text-white">
                        {summary.totalTheatres || 0}{' '}
                        <span className="text-xs font-normal text-slate-400">({summary.totalShowtimes || 0} shows)</span>
                    </p>
                </div>
                <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
                        <span>Seat Occupancy</span>
                        <Armchair className="h-4 w-4 text-violet-400" />
                    </div>
                    <p className="mt-2 text-2xl font-extrabold text-white">{summary.occupancyRate || 0}%</p>
                </div>
            </div>

            {activeTab === 'analytics' && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-4">
                        <h2 className="flex items-center gap-2 text-base font-bold text-white">
                            <BarChart3 className="h-4 w-4 text-emerald-400" />
                            <span>Revenue by Movie (₹)</span>
                        </h2>
                        {analytics?.moviePerformance?.length ? (
                            <div className="space-y-3">
                                {analytics.moviePerformance.map((item) => (
                                    <div key={item.movieId} className="space-y-1">
                                        <div className="flex justify-between text-xs">
                                            <span className="font-semibold text-slate-200">{item.title}</span>
                                            <span className="text-emerald-400 font-bold">
                                                ₹{item.revenue.toFixed(2)} ({item.tickets} seats)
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
                            <p className="text-sm text-slate-500">No confirmed ticket revenue yet.</p>
                        )}
                    </div>

                    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-4">
                        <h2 className="flex items-center gap-2 text-base font-bold text-white">
                            <Building2 className="h-4 w-4 text-emerald-400" />
                            <span>Revenue by City (₹)</span>
                        </h2>
                        {analytics?.cityPerformance?.length ? (
                            <div className="space-y-3">
                                {analytics.cityPerformance.map((c) => (
                                    <div
                                        key={c.city}
                                        className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-sm"
                                    >
                                        <div>
                                            <span className="font-bold text-white">{c.city}</span>
                                            <span className="ml-2 text-xs text-slate-400">({c.bookings} bookings)</span>
                                        </div>
                                        <span className="font-extrabold text-emerald-400">₹{c.revenue.toFixed(2)}</span>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-sm text-slate-500">No city revenue recorded yet.</p>
                        )}
                    </div>
                </div>
            )}

            {activeTab === 'theatres' && (
                <div className="space-y-6">
                    <form
                        onSubmit={handleCreateTheatre}
                        className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-4"
                    >
                        <h2 className="flex items-center gap-2 text-base font-bold text-white">
                            <Plus className="h-4 w-4 text-emerald-400" />
                            <span>Add New Local Theatre</span>
                        </h2>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <input
                                type="text"
                                required
                                placeholder="Theatre Name (e.g. PVR Gold)"
                                value={newTheatre.name}
                                onChange={(e) => setNewTheatre({ ...newTheatre, name: e.target.value })}
                                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                            />
                            <input
                                type="text"
                                required
                                placeholder="City (e.g. Ahmedabad, Surat)"
                                value={newTheatre.city}
                                onChange={(e) => setNewTheatre({ ...newTheatre, city: e.target.value })}
                                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                            />
                            <input
                                type="text"
                                required
                                placeholder="Area / Locality (e.g. Sindhu Bhavan)"
                                value={newTheatre.area}
                                onChange={(e) => setNewTheatre({ ...newTheatre, area: e.target.value })}
                                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                            />
                        </div>

                        <div className="flex flex-wrap items-center gap-4">
                            <input
                                type="text"
                                placeholder="Full Address"
                                value={newTheatre.address}
                                onChange={(e) => setNewTheatre({ ...newTheatre, address: e.target.value })}
                                className="flex-1 min-w-[240px] rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                            />
                            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={newTheatre.cancellable}
                                    onChange={(e) => setNewTheatre({ ...newTheatre, cancellable: e.target.checked })}
                                />
                                Ticket Cancellation Allowed
                            </label>
                            <button
                                type="submit"
                                className="rounded-xl bg-emerald-500 px-5 py-2 text-sm font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                            >
                                + Add Theatre
                            </button>
                        </div>
                    </form>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        {theatres.map((t) => (
                            <div
                                key={t._id}
                                className="flex items-start justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-5"
                            >
                                <div className="space-y-1">
                                    <div className="flex items-center gap-2">
                                        <h3 className="text-base font-bold text-white">{t.name}</h3>
                                        <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                                            {t.city}
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-400">{t.area} • {t.address}</p>
                                    <div className="flex flex-wrap gap-1.5 pt-2">
                                        {(t.screens || []).map((s, idx) => (
                                            <span
                                                key={idx}
                                                className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300"
                                            >
                                                {s.name} ({s.format})
                                            </span>
                                        ))}
                                    </div>
                                </div>
                                <button
                                    onClick={() => handleDeleteTheatre(t._id)}
                                    className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                                    title="Delete theatre"
                                >
                                    <Trash2 className="h-4 w-4" />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {activeTab === 'movies' && (
                <div className="space-y-6">
                    <form
                        onSubmit={handleCreateMovie}
                        className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-4"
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
                                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white sm:col-span-2"
                            />
                            <input
                                type="text"
                                required
                                placeholder="Genre (e.g. Sci-Fi)"
                                value={newMovie.genre}
                                onChange={(e) => setNewMovie({ ...newMovie, genre: e.target.value })}
                                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                            <input
                                type="text"
                                required
                                placeholder="Rating (UA 13+)"
                                value={newMovie.rating}
                                onChange={(e) => setNewMovie({ ...newMovie, rating: e.target.value })}
                                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                            />
                            <input
                                type="number"
                                min="50"
                                required
                                placeholder="Base Price (₹)"
                                value={newMovie.price}
                                onChange={(e) => setNewMovie({ ...newMovie, price: e.target.value })}
                                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                            />
                            <input
                                type="number"
                                min="30"
                                placeholder="Duration (min)"
                                value={newMovie.durationMins}
                                onChange={(e) => setNewMovie({ ...newMovie, durationMins: e.target.value })}
                                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                            />
                            <input
                                type="text"
                                placeholder="Language"
                                value={newMovie.language}
                                onChange={(e) => setNewMovie({ ...newMovie, language: e.target.value })}
                                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                            />
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <input
                                type="text"
                                placeholder="Short synopsis"
                                value={newMovie.description}
                                onChange={(e) => setNewMovie({ ...newMovie, description: e.target.value })}
                                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                            />
                            <input
                                type="text"
                                placeholder="Poster URL (optional)"
                                value={newMovie.imageUrl}
                                onChange={(e) => setNewMovie({ ...newMovie, imageUrl: e.target.value })}
                                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                            />
                        </div>

                        <button
                            type="submit"
                            className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                        >
                            + Add Movie
                        </button>
                    </form>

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
                                                <h3 className="flex items-center gap-2 text-base font-bold text-white">
                                                    <Film className="h-4 w-4 text-emerald-400" />
                                                    <span>{movie.title}</span>
                                                </h3>
                                                <p className="text-xs text-slate-400">
                                                    {movie.genre} • {movie.language} • Base ₹{movie.price} • {movie.showtimesCount} shows
                                                </p>
                                            </div>
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() => startEdit(movie)}
                                                    className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 cursor-pointer"
                                                >
                                                    <Edit3 className="h-3.5 w-3.5" /> Edit
                                                </button>
                                                <button
                                                    onClick={() => handleDeleteMovie(movie._id)}
                                                    className="flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 cursor-pointer"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" /> Delete
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    <div className="mt-4 border-t border-slate-800 pt-4 space-y-3">
                                        <div className="flex flex-wrap gap-2">
                                            {(movie.showtimes || []).slice(0, 12).map((st) => (
                                                <span
                                                    key={st._id}
                                                    className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] text-emerald-300"
                                                >
                                                    <span>
                                                        {st.theatreName} ({st.city}) •{' '}
                                                        {new Date(st.startTime).toLocaleString('en-IN', {
                                                            day: '2-digit',
                                                            month: 'short',
                                                            hour: '2-digit',
                                                            minute: '2-digit'
                                                        })}{' '}
                                                        • ₹{st.price}
                                                    </span>
                                                    <button
                                                        onClick={() => handleDeleteShowtime(st._id)}
                                                        className="text-rose-400 hover:text-rose-300 cursor-pointer"
                                                    >
                                                        ✕
                                                    </button>
                                                </span>
                                            ))}
                                            {(movie.showtimes || []).length > 12 && (
                                                <span className="text-xs text-slate-500 self-center">
                                                    +{movie.showtimes.length - 12} more shows
                                                </span>
                                            )}
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2">
                                            <select
                                                value={draft.theatreId || theatres[0]?._id || ''}
                                                onChange={(e) =>
                                                    setShowtimeDraft((prev) => ({
                                                        ...prev,
                                                        [movie._id]: { ...draft, theatreId: e.target.value }
                                                    }))
                                                }
                                                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                                            >
                                                {theatres.map((t) => (
                                                    <option key={t._id} value={t._id}>
                                                        {t.name} ({t.city})
                                                    </option>
                                                ))}
                                            </select>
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
                                                <option value="4DX">4DX</option>
                                            </select>
                                            <input
                                                type="number"
                                                placeholder={`₹${movie.price}`}
                                                value={draft.price || ''}
                                                onChange={(e) =>
                                                    setShowtimeDraft((prev) => ({
                                                        ...prev,
                                                        [movie._id]: { ...draft, price: e.target.value }
                                                    }))
                                                }
                                                className="w-24 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => handleAddShowtime(movie)}
                                                className="flex items-center gap-1 rounded-lg bg-emerald-500/20 px-3 py-1.5 text-xs font-bold text-emerald-300 border border-emerald-500/40 cursor-pointer"
                                            >
                                                <CalendarPlus className="h-3.5 w-3.5" /> Add Show
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {activeTab === 'payments' && (
                <div className="space-y-6">
                    {/* Payments Ledger */}
                    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
                        <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-white">
                            <CreditCard className="h-4 w-4 text-emerald-400" />
                            <span>Payment Transactions (MongoDB)</span>
                        </h2>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead className="border-b border-slate-800 text-slate-400">
                                    <tr>
                                        <th className="py-2.5 pr-4">Order ID</th>
                                        <th className="py-2.5 pr-4">Payment ID</th>
                                        <th className="py-2.5 pr-4">Gateway / Method</th>
                                        <th className="py-2.5 pr-4">Seats</th>
                                        <th className="py-2.5 pr-4">Amount</th>
                                        <th className="py-2.5">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800/70">
                                    {(analytics?.recentPayments || []).map((p) => (
                                        <tr key={p._id} className="text-slate-300">
                                            <td className="py-2.5 pr-4 font-mono text-sky-300">{p.orderId}</td>
                                            <td className="py-2.5 pr-4 font-mono">{p.paymentId || '—'}</td>
                                            <td className="py-2.5 pr-4 uppercase">{p.gateway} ({p.method})</td>
                                            <td className="py-2.5 pr-4 font-mono">{p.selectedSeats.join(', ')}</td>
                                            <td className="py-2.5 pr-4 font-bold">₹{Number(p.amount).toFixed(2)}</td>
                                            <td className="py-2.5">
                                                <span
                                                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                                        p.status === 'paid'
                                                            ? 'bg-emerald-500/15 text-emerald-300'
                                                            : p.status === 'refunded'
                                                                ? 'bg-amber-500/15 text-amber-300'
                                                                : 'bg-rose-500/15 text-rose-400'
                                                    }`}
                                                >
                                                    {p.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                    {(!analytics?.recentPayments || analytics.recentPayments.length === 0) && (
                                        <tr>
                                            <td colSpan="6" className="py-6 text-center text-slate-500">
                                                No payment transactions recorded yet.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Recent Bookings */}
                    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
                        <h2 className="mb-4 text-base font-bold text-white">Recent Bookings</h2>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead className="border-b border-slate-800 text-slate-400">
                                    <tr>
                                        <th className="py-2.5 pr-4">Code</th>
                                        <th className="py-2.5 pr-4">Guest</th>
                                        <th className="py-2.5 pr-4">Movie &amp; Theatre</th>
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
                                            <td className="py-2.5 pr-4">
                                                {b.movieTitle} <span className="text-slate-500">• {b.theatreName} ({b.city})</span>
                                            </td>
                                            <td className="py-2.5 pr-4 font-mono">{b.selectedSeats.join(', ')}</td>
                                            <td className="py-2.5 pr-4 font-bold">₹{Number(b.totalPaid).toFixed(2)}</td>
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
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
