import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CityProvider } from './context/CityContext';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import BookPage from './pages/BookPage';
import TicketsPage from './pages/TicketsPage';
import AdminPage from './pages/AdminPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

function ProtectedRoute({ children, adminOnly = false }) {
    const { user, isAdmin } = useAuth();
    if (!user) return <Navigate to="/login" replace />;
    if (adminOnly && !isAdmin) return <Navigate to="/" replace />;
    return children;
}

export default function App() {
    return (
        <AuthProvider>
            <CityProvider>
                <BrowserRouter>
                    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100">
                        <Navbar />
                        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
                            <Routes>
                                <Route path="/" element={<HomePage />} />
                                <Route path="/book/:movieId" element={<BookPage />} />
                                <Route
                                    path="/tickets"
                                    element={
                                        <ProtectedRoute>
                                            <TicketsPage />
                                        </ProtectedRoute>
                                    }
                                />
                                <Route
                                    path="/admin"
                                    element={
                                        <ProtectedRoute adminOnly>
                                            <AdminPage />
                                        </ProtectedRoute>
                                    }
                                />
                                <Route path="/login" element={<LoginPage />} />
                                <Route path="/register" element={<RegisterPage />} />
                                <Route path="*" element={<Navigate to="/" replace />} />
                            </Routes>
                        </main>
                        <footer className="border-t border-slate-900 bg-slate-950 py-6 text-center text-xs text-slate-500">
                            Kruzx Show • Multi-Theatre Booking Engine (MERN + Socket.IO + Razorpay INR)
                        </footer>
                    </div>
                </BrowserRouter>
            </CityProvider>
        </AuthProvider>
    );
}
