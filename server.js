const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/user');
const movieRoutes = require('./routes/movies');
const ratingRoutes = require('./routes/ratings');
const watchlistRoutes = require('./routes/watchlist');
const reviewRoutes = require('./routes/reviews');
const recommendationRoutes = require('./routes/recommendations');
const { auth, requireAdmin } = require('./middleware/auth');

const app = express();
  
// Middleware
app.use(cors());
app.use(express.json());

// API Routes
app.use('/api/auth', authRoutes); // Authentication routes
app.use('/api/user', userRoutes); // User profile routes
app.use('/api/movies', movieRoutes); // Movie routes
app.use('/api/ratings', ratingRoutes); // Rating routes
app.use('/api/watchlist', watchlistRoutes); // Watchlist routes
app.use('/api/reviews', reviewRoutes); // Review routes
app.use('/api/recommendations', recommendationRoutes); // Recommendation routes

// Sample admin route (admins only)
app.get('/api/admin/dashboard', auth, requireAdmin, (req, res) => {
  res.json({ message: 'Admin dashboard accessed', user: req.user });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: err.message || 'Something went wrong' });
});

// Connect to MongoDB with optimized connection settings
mongoose.connect(process.env.MONGO_URI, {
  maxPoolSize: 10,              // Connection pool size
  minPoolSize: 2,               // Minimum idle connections
  serverSelectionTimeoutMS: 5000,  // Timeout for server selection
  connectTimeoutMS: 10000,       // Connection attempt timeout
  socketTimeoutMS: 45000,        // Socket timeout for operations
  maxIdleTimeMS: 60000,          // Close idle connections after 60s
  retryWrites: true,             // Retry writes on transient errors
  family: 4                       // Use IPv4
})
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB connection error:', err));

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
