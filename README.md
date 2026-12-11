# Kruzx Show — BookMyShow-Style Movie Ticket Booking Platform

A full-stack multi-city, multi-theatre movie reservation platform built with **React 19, Vite, Tailwind CSS, Node.js, Express, MongoDB, Socket.IO, and Razorpay (INR ₹)**.

> App source code lives in [`AWD project movie ticket booking/`](./AWD%20project%20movie%20ticket%20booking/). See the full setup guide and architecture notes in [the project README](./AWD%20project%20movie%20ticket%20booking/README.md).

## Highlights

- **Multi-City Theatres (Ahmedabad, Mumbai, Delhi, Bengaluru)**: Browse movies by city, compare PVR / INOX / Cinepolis showtimes across dates, formats (`2D`, `3D`, `IMAX`, `4DX`), and screen amenities.
- **Real-Time Seat Locking (`Socket.IO`)**: Live 5-minute TTL seat holds synced across connected browser tabs with countdown timers and automatic disconnect cleanup.
- **Razorpay UPI / Card Payment Gateway (`₹` INR)**: Server-side order creation with INR fare breakdown (Tickets + Convenience Fee + 18% GST), HMAC-SHA256 signature verification, and built-in Test Gateway fallback.
- **Race-Condition-Free Atomic Booking (`MongoDB`)**: Per-showtime `bookedSeats` updated atomically via `findOneAndUpdate` (`$nin` / `$addToSet`) with rollback protection.
- **Admin Database & Operations Manager**: Manage Theatres, Movies, Showtimes, Payments/Refunds, and City/Movie Box-Office Analytics.

## Quick Start

```bash
cd "AWD project movie ticket booking"
cp .env.example .env
npm install
npm --prefix client install
npm run build
npm start
```
