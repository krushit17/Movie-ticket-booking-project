# Kruzx Show — BookMyShow-Style Multi-Theatre Movie Ticket Booking Platform

A full-stack, multi-city movie ticket booking platform built with **React 19, Vite, Tailwind CSS, Node.js, Express, MongoDB, Socket.IO, and Razorpay**. Engineered around real-world ticketing concurrency and payments: city-based theatre discovery, live multi-user seat holds with TTL expiration, atomic MongoDB seat reservations, Indian Rupee (`₹`) tiered pricing with GST breakdown, Razorpay UPI/Card checkout, QR M-Tickets, and an Admin MongoDB Database Manager.

---

## Key Engineering Highlights

- **Multi-City & Multi-Theatre Discovery (BookMyShow Workflow)**
  - Seeded across **Ahmedabad, Mumbai, Delhi, and Bengaluru** (`PVR IMAX`, `INOX`, `Cinepolis`, etc.) with city switching, date tabs, format badges (`2D`, `3D`, `IMAX`, `4DX`), amenities, and cancellation policies.
- **Real-Time Multi-User Seat Locking (`Socket.IO` + `SeatLockManager`)**
  - Selecting a seat broadcasts a 5-minute TTL hold across all clients in the `showtime:<id>` room, with live countdown timers and automatic cleanup on disconnect or expiration.
- **Razorpay Payment Gateway + Built-In Test Checkout (`₹` INR)**
  - Server-side order creation (`POST /api/payments/create-order`) computes exact INR fares (`Base Ticket + ₹30/seat Convenience Fee + 18% GST`).
  - Supports **live/test Razorpay SDK + HMAC-SHA256 signature verification** when `RAZORPAY_KEY_ID` & `RAZORPAY_KEY_SECRET` are configured, plus a **built-in UPI QR / Card / NetBanking Test Gateway** when keys are omitted.
  - All transactions are persisted in MongoDB (`Payment` collection) with automatic refund tracking on cancellation.
- **Race-Condition-Free Atomic Reservations (`MongoDB`)**
  - Conditional atomic `Showtime.findOneAndUpdate({ _id, bookedSeats: { $nin: seats } }, { $addToSet: ... })` guarantees concurrent requests for the same seat yield one `201 Created` and one `409 Conflict`, with automatic rollback on failure.
- **Admin Database & Operations Dashboard**
  - Tabbed MongoDB management UI for **Analytics (Box Office ₹ & City Revenue)**, **Theatres CRUD**, **Movies & Showtimes Scheduling**, and **Payments & Bookings Ledger**.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite, Tailwind CSS v4, React Router v7, Socket.IO Client, `qrcode.react`, `lucide-react` |
| **Backend** | Node.js, Express 5, Socket.IO, Mongoose 9, Razorpay SDK, JWT, `bcryptjs`, Helmet, Rate Limit |
| **Database** | MongoDB (`User`, `Theatre`, `Movie`, `Showtime`, `Payment`, `Ticket`) |
| **Testing** | `node:test`, `node:assert`, Supertest |

---

## Getting Started

### Prerequisites
- Node.js 20+
- MongoDB running locally on `mongodb://127.0.0.1:27017`

### 1. Configure Environment
```bash
cp .env.example .env
```
*(Optional: add `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` from Razorpay Test Mode, or leave blank to use the built-in UPI/Card Test Gateway.)*

### 2. Install & Run in Development
```bash
npm install
npm --prefix client install
npm run dev
```

### 3. Production Build & Start
```bash
npm run build
npm start
```

### 4. Run Automated Tests
```bash
npm test
```

---

## Demo Accounts (Seeded Automatically)

| Role | Email | Password |
| --- | --- | --- |
| **Guest** | `guest@kruzxcinema.com` | `Guest@123` |
| **Admin** | `admin@kruzxcinema.com` | `Admin@123` |
