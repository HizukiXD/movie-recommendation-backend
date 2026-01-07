/**
 * Script to seed sample movies to database
 * Run: node seedMovies.js
 */

require('dotenv').config();
const mongoose = require('mongoose');
const Movie = require('./models/Movie');

const sampleMovies = [
  {
    title: 'Inception',
    genre: ['Sci-Fi', 'Thriller', 'Action'],
    year: 2010,
    rating: 8.8,
    director: 'Christopher Nolan',
    description: 'A skilled thief who steals corporate secrets through dream-sharing technology.',
    posterUrl: 'https://via.placeholder.com/300x450?text=Inception',
    releaseDate: new Date('2010-07-16'),
    runtime: 148,
    cast: ['Leonardo DiCaprio', 'Marion Cotillard', 'Ellen Page'],
    language: 'English',
    country: 'USA',
    imdbId: 'tt1375666'
  },
  {
    title: 'The Dark Knight',
    genre: ['Action', 'Crime', 'Drama'],
    year: 2008,
    rating: 9.0,
    director: 'Christopher Nolan',
    description: 'Batman faces off against the Joker, a criminal mastermind.',
    posterUrl: 'https://via.placeholder.com/300x450?text=Dark+Knight',
    releaseDate: new Date('2008-07-18'),
    runtime: 152,
    cast: ['Christian Bale', 'Heath Ledger', 'Aaron Eckhart'],
    language: 'English',
    country: 'USA',
    imdbId: 'tt0468569'
  },
  {
    title: 'The Shawshank Redemption',
    genre: ['Drama'],
    year: 1994,
    rating: 9.3,
    director: 'Frank Darabont',
    description: 'Two imprisoned men bond over a number of years, finding solace and eventual redemption.',
    posterUrl: 'https://via.placeholder.com/300x450?text=Shawshank',
    releaseDate: new Date('1994-10-14'),
    runtime: 142,
    cast: ['Tim Robbins', 'Morgan Freeman'],
    language: 'English',
    country: 'USA',
    imdbId: 'tt0111161'
  },
  {
    title: 'Pulp Fiction',
    genre: ['Crime', 'Drama'],
    year: 1994,
    rating: 8.9,
    director: 'Quentin Tarantino',
    description: 'The lives of two mob hitmen, a boxer, a gangster and his wife intertwine.',
    posterUrl: 'https://via.placeholder.com/300x450?text=Pulp+Fiction',
    releaseDate: new Date('1994-10-14'),
    runtime: 154,
    cast: ['John Travolta', 'Uma Thurman', 'Samuel L. Jackson'],
    language: 'English',
    country: 'USA',
    imdbId: 'tt0110912'
  },
  {
    title: 'The Matrix',
    genre: ['Sci-Fi', 'Action'],
    year: 1999,
    rating: 8.7,
    director: 'Wachowski',
    description: 'A computer hacker learns about the true nature of reality and his role in the war against its controllers.',
    posterUrl: 'https://via.placeholder.com/300x450?text=The+Matrix',
    releaseDate: new Date('1999-03-31'),
    runtime: 136,
    cast: ['Keanu Reeves', 'Laurence Fishburne', 'Carrie-Anne Moss'],
    language: 'English',
    country: 'USA',
    imdbId: 'tt0133093'
  },
  {
    title: 'Interstellar',
    genre: ['Sci-Fi', 'Drama', 'Adventure'],
    year: 2014,
    rating: 8.6,
    director: 'Christopher Nolan',
    description: 'A team of explorers travel through a wormhole in space in an attempt to ensure humanity\'s survival.',
    posterUrl: 'https://via.placeholder.com/300x450?text=Interstellar',
    releaseDate: new Date('2014-11-07'),
    runtime: 169,
    cast: ['Matthew McConaughey', 'Anne Hathaway', 'Michael Caine'],
    language: 'English',
    country: 'USA',
    imdbId: 'tt0816692'
  },
  {
    title: 'Parasite',
    genre: ['Thriller', 'Drama'],
    year: 2019,
    rating: 8.6,
    director: 'Bong Joon-ho',
    description: 'Greed and class discrimination threaten the newly formed symbiotic relationship.',
    posterUrl: 'https://via.placeholder.com/300x450?text=Parasite',
    releaseDate: new Date('2019-05-30'),
    runtime: 132,
    cast: ['Song Kang-ho', 'Lee Sun-kyun', 'Cho Yeo-jeong'],
    language: 'Korean',
    country: 'South Korea',
    imdbId: 'tt6751668'
  },
  {
    title: 'The Godfather',
    genre: ['Crime', 'Drama'],
    year: 1972,
    rating: 9.2,
    director: 'Francis Ford Coppola',
    description: 'The aging patriarch of an organized crime dynasty transfers control of his clandestine empire.',
    posterUrl: 'https://via.placeholder.com/300x450?text=Godfather',
    releaseDate: new Date('1972-03-24'),
    runtime: 175,
    cast: ['Marlon Brando', 'Al Pacino', 'James Caan'],
    language: 'English',
    country: 'USA',
    imdbId: 'tt0068646'
  },
  {
    title: 'Oppenheimer',
    genre: ['Biography', 'Drama', 'History'],
    year: 2023,
    rating: 8.4,
    director: 'Christopher Nolan',
    description: 'The story of American scientist J. Robert Oppenheimer and his role in the development of the atomic bomb.',
    posterUrl: 'https://via.placeholder.com/300x450?text=Oppenheimer',
    releaseDate: new Date('2023-07-21'),
    runtime: 180,
    cast: ['Cillian Murphy', 'Robert Downey Jr.', 'Emily Blunt'],
    language: 'English',
    country: 'USA',
    imdbId: 'tt9140554'
  },
  {
    title: 'Forrest Gump',
    genre: ['Drama', 'Romance'],
    year: 1994,
    rating: 8.8,
    director: 'Robert Zemeckis',
    description: 'The presidencies of Kennedy and Johnson unfold through the perspective of an Alabama man.',
    posterUrl: 'https://via.placeholder.com/300x450?text=Forrest+Gump',
    releaseDate: new Date('1994-07-06'),
    runtime: 142,
    cast: ['Tom Hanks', 'Sally Field', 'Gary Sinise'],
    language: 'English',
    country: 'USA',
    imdbId: 'tt0109830'
  }
];

async function seedMovies() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });

    console.log('Connected to MongoDB');

    // Clear existing movies
    await Movie.deleteMany({});
    console.log('Cleared existing movies');

    // Insert sample movies
    const movies = await Movie.insertMany(sampleMovies);
    console.log(`Successfully inserted ${movies.length} movies`);

    // Disconnect
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  } catch (err) {
    console.error('Error seeding movies:', err);
    process.exit(1);
  }
}

// Run seeding
seedMovies();
