const bcrypt = require('bcryptjs');
const Movie = require('./models/Movie');
const Showtime = require('./models/Showtime');
const User = require('./models/User');

function buildUpcomingDate(daysAhead, hour, minute) {
    const d = new Date();
    d.setDate(d.getDate() + daysAhead);
    d.setHours(hour, minute, 0, 0);
    return d;
}

async function seedDatabase({ silent = false } = {}) {
    const log = (...args) => {
        if (!silent) console.log(...args);
    };

    const userCount = await User.countDocuments();
    if (userCount === 0) {
        const [adminPassword, guestPassword] = await Promise.all([
            bcrypt.hash('Admin@123', 10),
            bcrypt.hash('Guest@123', 10)
        ]);
        await User.insertMany([
            { name: 'Cinema Admin', email: 'admin@kruzxcinema.com', password: adminPassword, role: 'admin' },
            { name: 'Alex Mercer', email: 'guest@kruzxcinema.com', password: guestPassword, role: 'user' }
        ]);
        log('Seeded demo accounts (admin@kruzxcinema.com / guest@kruzxcinema.com)');
    }

    let movies = await Movie.find();
    if (movies.length === 0) {
        movies = await Movie.insertMany([
            {
                title: 'Interstellar',
                genre: 'Sci-Fi',
                rating: 'PG-13',
                durationMins: 169,
                language: 'English',
                price: 16.00,
                description: 'When Earth becomes uninhabitable, a team of astronauts travels through a wormhole near Saturn to secure humanity\'s survival.',
                imageUrl: '/images/interstellar.png',
                featured: true
            },
            {
                title: 'Inception',
                genre: 'Sci-Fi',
                rating: 'PG-13',
                durationMins: 148,
                language: 'English',
                price: 15.00,
                description: 'A skilled extractor enters the dreams of targets to steal corporate secrets—until he is offered one impossible job: inception.',
                imageUrl: '/images/inception.jpg',
                featured: true
            },
            {
                title: 'Spider-Man: Brand New Day',
                genre: 'Action',
                rating: 'PG-13',
                durationMins: 142,
                language: 'English',
                price: 15.50,
                description: 'Peter Parker faces a new era in New York City, balancing life in the shadows with high-stakes threats across the multiverse.',
                imageUrl: '/images/spidermanbrandnewday_poster.jpg',
                featured: true
            },
            {
                title: 'Deadpool & Wolverine',
                genre: 'Comedy',
                rating: 'R',
                durationMins: 128,
                language: 'English',
                price: 17.50,
                description: 'A listless Wade Wilson teams up with a reluctant Wolverine in an irreverent, high-octane mission to save his universe.',
                imageUrl: '/images/deadpool and wolverine.png',
                featured: false
            },
            {
                title: 'Dhurandar 2: Revenge',
                genre: 'Thriller',
                rating: 'R',
                durationMins: 154,
                language: 'Hindi',
                price: 14.50,
                description: 'The explosive sequel where an elite operative races against time to dismantle an international syndicate.',
                imageUrl: '/images/dhurandar2.jpg',
                featured: false
            },
            {
                title: 'Border 2',
                genre: 'Drama',
                rating: 'PG-13',
                durationMins: 162,
                language: 'Hindi',
                price: 14.00,
                description: 'An epic tale of courage, brotherhood, and sacrifice on the frontlines, continuing the iconic saga.',
                imageUrl: '/images/border 2.jpg',
                featured: false
            },
            {
                title: 'Kung Fu Panda 4',
                genre: 'Animation',
                rating: 'PG',
                durationMins: 94,
                language: 'English',
                price: 12.00,
                description: 'Po must train a new Dragon Warrior while facing a shape-shifting sorceress who threatens the Valley of Peace.',
                imageUrl: '/images/kung fu panda .jpg',
                featured: false
            }
        ]);
        log(`Seeded ${movies.length} movies.`);
    }

    const showtimeCount = await Showtime.countDocuments();
    if (showtimeCount === 0 && movies.length > 0) {
        const templates = [
            { days: 0, hour: 14, min: 30, theater: 'Screen 1 • IMAX Laser', format: 'IMAX', priceDelta: 3, preBooked: ['C4', 'C5', 'E4', 'E5'] },
            { days: 0, hour: 19, min: 15, theater: 'Screen 2 • Dolby Atmos', format: '2D', priceDelta: 0, preBooked: ['B3', 'B4', 'D5'] },
            { days: 1, hour: 17, min: 0, theater: 'Screen 3 • Luxe 3D', format: '3D', priceDelta: 2, preBooked: ['D4', 'D5'] },
            { days: 1, hour: 21, min: 30, theater: 'Screen 1 • IMAX Laser', format: 'IMAX', priceDelta: 3, preBooked: [] }
        ];

        const docs = [];
        for (const movie of movies) {
            for (const tpl of templates) {
                docs.push({
                    movieId: movie._id,
                    theaterName: tpl.theater,
                    format: tpl.format,
                    startTime: buildUpcomingDate(tpl.days, tpl.hour, tpl.min),
                    price: Math.round((movie.price + tpl.priceDelta) * 100) / 100,
                    vipMultiplier: 1.35,
                    totalSeats: 48,
                    bookedSeats: tpl.preBooked
                });
            }
        }
        await Showtime.insertMany(docs);
        log(`Seeded ${docs.length} showtimes across ${movies.length} movies.`);
    }
}

module.exports = { seedDatabase };

if (require.main === module) {
    require('dotenv').config();
    const mongoose = require('mongoose');
    const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/kruzx_cinema';
    mongoose.connect(MONGO_URI)
        .then(() => seedDatabase())
        .then(() => mongoose.disconnect())
        .then(() => process.exit(0))
        .catch((err) => {
            console.error('Seed failed:', err);
            process.exit(1);
        });
}
