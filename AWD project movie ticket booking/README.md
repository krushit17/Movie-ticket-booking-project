# Kruzx Cinema — Real-Time Movie Ticket Booking Platform

A full-stack cinema reservation platform built with **React, Vite, Tailwind CSS, Node.js, Express, MongoDB, and Socket.IO**. Designed around real-world concurrency challenges in ticketing systems: live multi-user seat holds with TTL expiration, atomic MongoDB seat reservations to eliminate double-booking race conditions, tiered VIP seating, QR e-tickets, and an Admin Box-Office Analytics dashboard.

---

## Key Engineering Highlights

- **Real-Time Multi-User Seat Locking (`Socket.IO` + `SeatLockManager`)**
  - Selecting a seat broadcasts a temporary 5-minute TTL hold across all clients viewing the same showtime room (`showtime:<id>`).
  - Live countdown timer in the checkout sidebar; automatic hold release on socket disconnect or TTL expiration.
- **Race-Condition-Free Atomic Reservations (`MongoDB`)**
  - Per-showtime seat availability (`Showtime.bookedSeats`) rather than flat movie-level arrays.
  - Bookings execute an atomic `Showtime.findOneAndUpdate({ _id, bookedSeats: { $nin: selectedSeats } }, { $addToSet: ... })` guard—ensuring concurrent requests for the same seat result in one `201 Created` and one `409 Conflict`, with automatic rollback if ticket creation fails.
- **Tiered Seating & Instant QR E-Tickets**
  - Rows `A–D` (Standard) and Rows `E–F` (VIP Recliners with configurable multiplier).
  - Generates unique booking codes (`KZX-XXXXXX`), scannable QR code passes, printable receipts, and atomic ticket cancellation that frees seats in real time.
- **JWT Role-Based Access Control & Admin Operations**
  - Passwords hashed with `bcryptjs`, stateless JWT authentication, rate-limited auth endpoints, and `Helmet` security headers.
  - Admin Dashboard with live box-office KPIs (revenue, occupancy rate, per-movie breakdown), Movie CRUD, Showtime scheduling (`2D` / `3D` / `IMAX`), and recent reservation logs.
- **Automated Unit & API Integration Tests**
  - Built with Node's native test runner (`node --test`) and `supertest`, testing lock TTL/concurrency, RBAC enforcement, simultaneous double-booking prevention, and seat release on cancellation.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite, Tailwind CSS v4, React Router v7, Socket.IO Client, `qrcode.react`, `lucide-react` |
| **Backend** | Node.js, Express 5, Socket.IO, Mongoose 9, JWT, `bcryptjs`, Helmet, Express Rate Limit |
| **Database** | MongoDB |
| **Testing** | `node:test`, `node:assert`, Supertest |

---

## Project Structure

```text
AWD project movie ticket booking/
├── client/                     # React + Vite + Tailwind CSS frontend
│   ├── public/images/          # Movie posters
│   └── src/
│       ├── components/         # Navbar, MovieCard, SeatMap, TicketModal
│       ├── context/            # AuthContext
│       ├── pages/              # HomePage, BookPage, TicketsPage, AdminPage, Login, Register
│       └── services/           # Fetch API wrapper & Socket.IO client
├── server/
│   ├── middleware/             # JWT auth & admin RBAC middleware
│   ├── models/                 # User, Movie, Showtime, Ticket schemas
│   ├── routes/                 # auth, movies, showtimes, tickets, admin
│   ├── services/               # SeatLockManager (TTL holds) & emailService
│   ├── socket/                 # Socket.IO room & lock event handlers
│   ├── utils/                  # Seat tier & pricing helpers
│   ├── app.js                  # Express app factory
│   └── seed.js                 # Idempotent seed for movies, showtimes & demo accounts
├── tests/                      # Unit & API integration tests
├── .env.example                # Environment variable template
└── server.js                   # HTTP + Socket.IO entry point
```

---

## Getting Started

### Prerequisites
- Node.js 20+
- MongoDB running locally on `mongodb://127.0.0.1:27017` (or a MongoDB Atlas URI)

### 1. Configure Environment
```bash
cp .env.example .env
```

### 2. Install Dependencies
```bash
npm install
npm --prefix client install
```

### 3. Run in Development (Backend + Vite HMR)
```bash
npm run dev
```
- Frontend dev server: `http://localhost:5173`
- Backend API & Socket.IO: `http://localhost:3000`

### 4. Production Build & Single-Server Start
```bash
npm run build
npm start
```

### 5. Run Automated Tests
```bash
npm test
```

---

## Demo Accounts (Seeded Automatically)

| Role | Email | Password |
| --- | --- | --- |
| **Guest** | `guest@kruzxcinema.com` | `Guest@123` |
| **Admin** | `admin@kruzxcinema.com` | `Admin@123` |

*(You can also click **Demo Guest** or **Demo Admin** directly on the Sign In page, and open two browser tabs on the same showtime to watch real-time Socket.IO seat holds sync live!)*
