require('dotenv').config();
const http = require('http');
const mongoose = require('mongoose');
const { Server } = require('socket.io');

const { createApp } = require('./server/app');
const SeatLockManager = require('./server/services/seatLockManager');
const { attachSeatSocket } = require('./server/socket/seatSocket');
const { seedDatabase } = require('./server/seed');

const PORT = Number(process.env.PORT) || 3000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/kruzx_cinema';
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
const SEAT_LOCK_TTL_MS = Number(process.env.SEAT_LOCK_TTL_MS) || 300000;

async function startServer() {
    await mongoose.connect(MONGO_URI);
    console.log(`Connected to MongoDB: ${MONGO_URI}`);
    await seedDatabase();

    const seatLockManager = new SeatLockManager(SEAT_LOCK_TTL_MS);
    const app = createApp({ seatLockManager });
    const httpServer = http.createServer(app);

    const io = new Server(httpServer, {
        cors: {
            origin: [CLIENT_ORIGIN, 'http://localhost:3000', 'http://127.0.0.1:5173'],
            methods: ['GET', 'POST'],
            credentials: true
        }
    });

    app.set('io', io);
    attachSeatSocket(io, seatLockManager);

    httpServer.listen(PORT, () => {
        console.log(`Kruzx Cinema server running at http://localhost:${PORT}`);
    });
}

startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
});
