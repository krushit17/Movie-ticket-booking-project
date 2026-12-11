const bcrypt = require('bcryptjs');
const Movie = require('./models/Movie');
const Theatre = require('./models/Theatre');
const Showtime = require('./models/Showtime');
const Ticket = require('./models/Ticket');
const User = require('./models/User');

function buildUpcomingDate(daysAhead, hour, minute) {
    const d = new Date();
    d.setDate(d.getDate() + daysAhead);
    d.setHours(hour, minute, 0, 0);
    return d;
}

const SEED_THEATRES = [
    {
        name: 'PVR Acropolis IMAX',
        city: 'Ahmedabad',
        area: 'Thaltej',
        address: 'Acropolis Mall, SG Highway, Thaltej, Ahmedabad',
        amenities: ['M-Ticket', 'IMAX Laser', 'Food & Beverage', 'Parking'],
        cancellable: true,
        screens: [
            { name: 'Audi 1 • IMAX Laser', format: 'IMAX', totalSeats: 48 },
            { name: 'Audi 2 • Dolby Atmos', format: '2D', totalSeats: 48 }
        ]
    },
    {
        name: 'INOX Himalaya Mall',
        city: 'Ahmedabad',
        area: 'Drive In Road',
        address: 'Himalaya Mall, Drive In Road, Memnagar, Ahmedabad',
        amenities: ['M-Ticket', 'Dolby 7.1', 'Food & Beverage', 'Wheelchair Access'],
        cancellable: true,
        screens: [
            { name: 'Screen 1 • Classic', format: '2D', totalSeats: 48 },
            { name: 'Screen 2 • RealD 3D', format: '3D', totalSeats: 48 }
        ]
    },
    {
        name: 'Cinepolis Nexus Ahmedabad One',
        city: 'Ahmedabad',
        area: 'Vastrapur',
        address: 'Nexus Ahmedabad One Mall, Vastrapur, Ahmedabad',
        amenities: ['M-Ticket', '4DX Motion', 'VIP Recliners', 'Food & Beverage'],
        cancellable: false,
        screens: [
            { name: 'Screen 1 • 4DX', format: '4DX', totalSeats: 48 },
            { name: 'Screen 2 • VIP Luxe', format: '2D', totalSeats: 48 }
        ]
    },
    {
        name: 'PVR ICON: Phoenix Palladium',
        city: 'Mumbai',
        area: 'Lower Parel',
        address: 'Phoenix Palladium, Senapati Bapat Marg, Lower Parel, Mumbai',
        amenities: ['M-Ticket', 'IMAX Laser', 'Insignia Lounge', 'Valet Parking'],
        cancellable: true,
        screens: [
            { name: 'IMAX Laser', format: 'IMAX', totalSeats: 48 },
            { name: 'Audi 3 • Dolby Atmos', format: '2D', totalSeats: 48 }
        ]
    },
    {
        name: 'INOX Megaplex: Inorbit',
        city: 'Mumbai',
        area: 'Malad West',
        address: 'Inorbit Mall, New Link Road, Malad West, Mumbai',
        amenities: ['M-Ticket', 'Dolby Atmos', 'Food & Beverage', 'Parking'],
        cancellable: true,
        screens: [
            { name: 'Screen 1 • Atmos', format: '2D', totalSeats: 48 },
            { name: 'Screen 2 • RealD 3D', format: '3D', totalSeats: 48 }
        ]
    },
    {
        name: 'Cinepolis Fun Republic',
        city: 'Mumbai',
        area: 'Andheri West',
        address: 'Fun Republic Mall, New Link Road, Andheri West, Mumbai',
        amenities: ['M-Ticket', '4DX', 'Food & Beverage'],
        cancellable: false,
        screens: [
            { name: 'Screen 1 • 4DX', format: '4DX', totalSeats: 48 },
            { name: 'Screen 2 • 2D', format: '2D', totalSeats: 48 }
        ]
    },
    {
        name: 'PVR Director\'s Cut: Ambience',
        city: 'Delhi',
        area: 'Vasant Kunj',
        address: 'Ambience Mall, Nelson Mandela Marg, Vasant Kunj, New Delhi',
        amenities: ['M-Ticket', 'IMAX Laser', 'Gourmet Dining', 'Recliners'],
        cancellable: true,
        screens: [
            { name: 'IMAX Laser', format: 'IMAX', totalSeats: 48 },
            { name: 'Luxe Audi 2', format: '2D', totalSeats: 48 }
        ]
    },
    {
        name: 'INOX Nehru Place',
        city: 'Delhi',
        area: 'Nehru Place',
        address: 'Eros Cinema Building, Nehru Place, New Delhi',
        amenities: ['M-Ticket', 'Dolby Atmos', 'Metro Connected'],
        cancellable: true,
        screens: [
            { name: 'Screen 1 • 2D', format: '2D', totalSeats: 48 },
            { name: 'Screen 2 • 3D', format: '3D', totalSeats: 48 }
        ]
    },
    {
        name: 'PVR IMAX: Forum Rex Walk',
        city: 'Bengaluru',
        area: 'Brigade Road',
        address: 'Forum Rex Walk, Brigade Road, Bengaluru',
        amenities: ['M-Ticket', 'IMAX Laser', 'Dolby Atmos', 'Parking'],
        cancellable: true,
        screens: [
            { name: 'IMAX Laser', format: 'IMAX', totalSeats: 48 },
            { name: 'Audi 2 • 3D', format: '3D', totalSeats: 48 }
        ]
    },
    {
        name: 'INOX Garuda Mall',
        city: 'Bengaluru',
        area: 'MG Road',
        address: 'Garuda Mall, Magrath Road, Ashok Nagar, Bengaluru',
        amenities: ['M-Ticket', 'Dolby 7.1', 'Food & Beverage'],
        cancellable: true,
        screens: [
            { name: 'Screen 1 • 2D', format: '2D', totalSeats: 48 },
            { name: 'Screen 2 • Atmos', format: '2D', totalSeats: 48 }
        ]
    }
];

const SEED_MOVIES = [
    {
        title: 'Interstellar',
        genre: 'Sci-Fi',
        rating: 'UA 13+',
        durationMins: 169,
        language: 'English',
        formats: ['IMAX', '2D'],
        price: 280,
        description: 'When Earth becomes uninhabitable, a team of astronauts travels through a wormhole near Saturn to secure humanity\'s survival.',
        imageUrl: '/images/interstellar.png',
        featured: true
    },
    {
        title: 'Inception',
        genre: 'Sci-Fi',
        rating: 'UA 13+',
        durationMins: 148,
        language: 'English',
        formats: ['IMAX', '2D'],
        price: 260,
        description: 'A skilled extractor enters the dreams of targets to steal corporate secrets—until he is offered one impossible job: inception.',
        imageUrl: '/images/inception.jpg',
        featured: true
    },
    {
        title: 'Spider-Man: Brand New Day',
        genre: 'Action',
        rating: 'UA 13+',
        durationMins: 142,
        language: 'English',
        formats: ['IMAX', '3D', '4DX', '2D'],
        price: 290,
        description: 'Peter Parker faces a new era in New York City, balancing life in the shadows with high-stakes threats across the multiverse.',
        imageUrl: '/images/spidermanbrandnewday_poster.jpg',
        featured: true
    },
    {
        title: 'Deadpool & Wolverine',
        genre: 'Comedy',
        rating: 'A',
        durationMins: 128,
        language: 'English',
        formats: ['IMAX', '3D', '2D'],
        price: 300,
        description: 'A listless Wade Wilson teams up with a reluctant Wolverine in an irreverent, high-octane mission to save his universe.',
        imageUrl: '/images/deadpool and wolverine.png',
        featured: false
    },
    {
        title: 'Dhurandar 2: Revenge',
        genre: 'Thriller',
        rating: 'UA 16+',
        durationMins: 154,
        language: 'Hindi',
        formats: ['2D', 'IMAX'],
        price: 240,
        description: 'The explosive sequel where an elite operative races against time to dismantle an international syndicate.',
        imageUrl: '/images/dhurandar2.jpg',
        featured: true
    },
    {
        title: 'Border 2',
        genre: 'Drama',
        rating: 'UA 13+',
        durationMins: 162,
        language: 'Hindi',
        formats: ['2D', 'IMAX'],
        price: 250,
        description: 'An epic tale of courage, brotherhood, and sacrifice on the frontlines, continuing the iconic saga.',
        imageUrl: '/images/border 2.jpg',
        featured: false
    },
    {
        title: 'Kung Fu Panda 4',
        genre: 'Animation',
        rating: 'U',
        durationMins: 94,
        language: 'English',
        formats: ['3D', '2D'],
        price: 220,
        description: 'Po must train a new Dragon Warrior while facing a shape-shifting sorceress who threatens the Valley of Peace.',
        imageUrl: '/images/kung fu panda .jpg',
        featured: false
    }
];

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
            { name: 'Krushit Guest', email: 'guest@kruzxcinema.com', password: guestPassword, role: 'user' }
        ]);
        log('Seeded demo accounts (admin@kruzxcinema.com / guest@kruzxcinema.com)');
    }

    const existingTheatresCount = await Theatre.countDocuments();
    const existingMovies = await Movie.find().lean();
    const hasLegacyDollarData = existingTheatresCount === 0 && existingMovies.some(m => m.price < 50);

    if (hasLegacyDollarData) {
        log('Upgrading legacy USD seed data to multi-city INR (₹) dataset...');
        await Promise.all([
            Movie.deleteMany({}),
            Showtime.deleteMany({}),
            Ticket.deleteMany({})
        ]);
    }

    let theatres = await Theatre.find();
    if (theatres.length === 0) {
        theatres = await Theatre.insertMany(SEED_THEATRES);
        log(`Seeded ${theatres.length} theatres across Ahmedabad, Mumbai, Delhi, and Bengaluru.`);
    }

    let movies = await Movie.find();
    if (movies.length === 0) {
        movies = await Movie.insertMany(SEED_MOVIES);
        log(`Seeded ${movies.length} movies with INR (₹) pricing.`);
    }

    const showtimeCount = await Showtime.countDocuments();
    if (showtimeCount === 0 && movies.length > 0 && theatres.length > 0) {
        const slotHours = [
            { days: 0, hour: 11, min: 15, preBooked: ['C4', 'C5'] },
            { days: 0, hour: 15, min: 30, preBooked: ['B3', 'B4', 'E4', 'E5'] },
            { days: 0, hour: 19, min: 45, preBooked: ['D4', 'D5', 'E3'] },
            { days: 1, hour: 14, min: 0, preBooked: ['C3', 'C4'] },
            { days: 1, hour: 20, min: 30, preBooked: ['D5', 'D6'] },
            { days: 2, hour: 18, min: 15, preBooked: [] }
        ];

        const docs = [];
        for (let mIdx = 0; mIdx < movies.length; mIdx++) {
            const movie = movies[mIdx];
            for (const theatre of theatres) {
                const screen = theatre.screens[mIdx % theatre.screens.length] || {
                    name: 'Audi 1 • 2D',
                    format: '2D',
                    totalSeats: 48
                };
                const formatDelta =
                    screen.format === 'IMAX' ? 140 :
                    screen.format === '4DX' ? 160 :
                    screen.format === '3D' ? 60 : 0;

                // Pick 3-4 slots per theatre per movie across Today / Tomorrow / Day+2
                for (let sIdx = 0; sIdx < slotHours.length; sIdx++) {
                    if ((mIdx + sIdx) % 2 === 1 && sIdx < 3) continue; // vary showtime density realistically across theatres
                    const slot = slotHours[sIdx];
                    docs.push({
                        movieId: movie._id,
                        theatreId: theatre._id,
                        theatreName: theatre.name,
                        city: theatre.city,
                        screenName: screen.name,
                        format: screen.format,
                        language: movie.language,
                        startTime: buildUpcomingDate(slot.days, slot.hour, slot.min),
                        price: movie.price + formatDelta,
                        vipMultiplier: 1.5,
                        totalSeats: screen.totalSeats || 48,
                        bookedSeats: slot.preBooked
                    });
                }
            }
        }

        await Showtime.insertMany(docs);
        log(`Seeded ${docs.length} multi-theatre showtimes across ${theatres.length} cinemas.`);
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
