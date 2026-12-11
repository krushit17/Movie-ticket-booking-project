# Kruzx Cinema — Real-Time Movie Ticket Booking Platform

A full-stack cinema reservation platform built with **React 19, Vite, Tailwind CSS, Node.js, Express, MongoDB, and Socket.IO**.

> App source code lives in [`AWD project movie ticket booking/`](./AWD%20project%20movie%20ticket%20booking/). See the full setup guide and architecture notes in [the project README](./AWD%20project%20movie%20ticket%20booking/README.md).

## Highlights

- **Real-Time Seat Locking (`Socket.IO`)**: Live 5-minute TTL seat holds synced across connected browser tabs with countdown timers and automatic disconnect cleanup.
- **Race-Condition-Free Atomic Booking (`MongoDB`)**: Per-showtime `bookedSeats` updated atomically via `findOneAndUpdate` (`$nin` / `$addToSet`) with rollback protection.
- **Tiered Seating & QR E-Tickets**: Standard & VIP Recliner rows, unique booking codes (`KZX-XXXXXX`), scannable QR code passes, and instant seat release on cancellation.
- **Admin Operations & Analytics Dashboard**: Revenue KPIs, occupancy rates, Movie CRUD, Showtime scheduling (`2D` / `3D` / `IMAX`), and recent reservation logs.
- **Automated Tests**: Unit + Supertest API integration tests covering concurrency, lock conflicts, RBAC, and cancellations.

## Quick Start

```bash
cd "AWD project movie ticket booking"
cp .env.example .env
npm install
npm --prefix client install
npm run dev
```
