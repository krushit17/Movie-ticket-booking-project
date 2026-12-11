import React, { createContext, useContext, useState } from 'react';
import { api, getStoredUser, setStoredUser } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(() => getStoredUser());

    const login = async (email, password) => {
        const data = await api.login({ email, password });
        setStoredUser(data);
        setUser(data);
        return data;
    };

    const register = async (name, email, password) => {
        const data = await api.register({ name, email, password });
        setStoredUser(data);
        setUser(data);
        return data;
    };

    const logout = () => {
        setStoredUser(null);
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, login, register, logout, isAdmin: user?.role === 'admin' }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
    return ctx;
}
