const STORAGE_KEY = 'kruzx_auth_user';

export function getStoredUser() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

export function setStoredUser(user) {
    if (user) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    } else {
        localStorage.removeItem(STORAGE_KEY);
    }
}

async function request(path, options = {}) {
    const user = getStoredUser();
    const headers = {
        'Content-Type': 'application/json',
        ...(options.headers || {})
    };

    if (user?.token) {
        headers.Authorization = `Bearer ${user.token}`;
    }

    const res = await fetch(path, {
        ...options,
        headers
    });

    const text = await res.text();
    let data = null;
    try {
        data = text ? JSON.parse(text) : null;
    } catch {
        data = { error: text };
    }

    if (!res.ok) {
        const err = new Error(data?.error || `Request failed (${res.status})`);
        err.status = res.status;
        err.data = data;
        throw err;
    }

    return data;
}

export const api = {
    login: (payload) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
    register: (payload) => request('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),

    getMovies: (params = {}) => {
        const qs = new URLSearchParams();
        if (params.search) qs.set('search', params.search);
        if (params.genre && params.genre !== 'All') qs.set('genre', params.genre);
        if (params.city && params.city !== 'All') qs.set('city', params.city);
        const query = qs.toString();
        return request(`/api/movies${query ? `?${query}` : ''}`);
    },
    getMovieById: (id, city) => {
        const qs = city && city !== 'All' ? `?city=${encodeURIComponent(city)}` : '';
        return request(`/api/movies/${id}${qs}`);
    },
    createMovie: (payload) => request('/api/movies', { method: 'POST', body: JSON.stringify(payload) }),
    updateMovie: (id, payload) => request(`/api/movies/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
    deleteMovie: (id) => request(`/api/movies/${id}`, { method: 'DELETE' }),

    getTheatres: (city) => {
        const qs = city && city !== 'All' ? `?city=${encodeURIComponent(city)}` : '';
        return request(`/api/theatres${qs}`);
    },
    createTheatre: (payload) => request('/api/theatres', { method: 'POST', body: JSON.stringify(payload) }),
    deleteTheatre: (id) => request(`/api/theatres/${id}`, { method: 'DELETE' }),

    getShowtime: (id) => request(`/api/showtimes/${id}`),
    createShowtime: (payload) => request('/api/showtimes', { method: 'POST', body: JSON.stringify(payload) }),
    deleteShowtime: (id) => request(`/api/showtimes/${id}`, { method: 'DELETE' }),

    createPaymentOrder: (payload) => request('/api/payments/create-order', { method: 'POST', body: JSON.stringify(payload) }),
    verifyPayment: (payload) => request('/api/payments/verify', { method: 'POST', body: JSON.stringify(payload) }),

    bookTickets: (payload) => request('/api/tickets', { method: 'POST', body: JSON.stringify(payload) }),
    getMyTickets: () => request('/api/tickets'),
    cancelTicket: (id) => request(`/api/tickets/${id}/cancel`, { method: 'PATCH' }),
    downloadTicketPdf: async (id, bookingCode) => {
        const user = getStoredUser();
        const res = await fetch(`/api/tickets/${id}/pdf`, {
            headers: user?.token ? { Authorization: `Bearer ${user.token}` } : {}
        });
        if (!res.ok) {
            throw new Error('Failed to generate ticket PDF.');
        }
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${bookingCode || 'ticket'}.pdf`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
    },
    getAdminAnalytics: () => request('/api/admin/analytics')
};
