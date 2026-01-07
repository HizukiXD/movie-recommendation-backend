const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/auth');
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
app.use('/api/movies', movieRoutes); // Movie routes
app.use('/api/ratings', ratingRoutes); // Rating routes
app.use('/api/watchlist', watchlistRoutes); // Watchlist routes
app.use('/api/reviews', reviewRoutes); // Review routes
app.use('/api/recommendations', recommendationRoutes); // Recommendation routes

// Sample user route (any logged-in user can access)
app.get('/api/user/profile', auth, (req, res) => {
  res.json({ message: 'User profile accessed', user: req.user });
});

// Sample admin route (admins only)
app.get('/api/admin/dashboard', auth, requireAdmin, (req, res) => {
  res.json({ message: 'Admin dashboard accessed', user: req.user });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: err.message || 'Something went wrong' });
});

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error(err));

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
