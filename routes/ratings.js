const express = require('express');
const Rating = require('../models/Rating');
const User = require('../models/User');
const { auth } = require('../middleware/auth');
const mongoose = require('mongoose');

const router = express.Router();

// Helper: build a stable fake ObjectId from a movie title string
// so we can store ratings without movies being in MongoDB
function titleToObjectId(title) {
  const crypto = require('crypto');
  const hash = crypto.createHash('md5').update(title).digest('hex').substring(0, 24);
  return new mongoose.Types.ObjectId(hash);
}

/* ================= GET RATINGS FOR MOVIE (by title) ================= */
router.get('/', async (req, res, next) => {
  try {
    const { movieTitle } = req.query;
    if (!movieTitle) return res.json({ ratings: [] });

    const movieId = titleToObjectId(movieTitle);

    const ratings = await Rating.find({ movieId })
      .sort({ createdAt: -1 })
      .limit(20);

    const formatted = ratings.map(r => ({
      _id: r._id,
      userName: r.userName || 'Anonymous',
      rating: r.rating,
      comment: r.review || '',
      createdAt: r.createdAt ? r.createdAt.toISOString().split('T')[0] : 'Just now',
    }));

    res.json({ ratings: formatted });
  } catch (err) {
    next(err);
  }
});

/* ================= GET AVERAGE RATING (by title) ================= */
router.get('/average', async (req, res, next) => {
  try {
    const { movieTitle } = req.query;
    if (!movieTitle) return res.json({ averageRating: 0, totalRatings: 0 });

    const movieId = titleToObjectId(movieTitle);
    const all = await Rating.find({ movieId });

    const avg = all.length > 0
      ? all.reduce((sum, r) => sum + r.rating, 0) / all.length
      : 0;

    res.json({ averageRating: parseFloat(avg.toFixed(2)), totalRatings: all.length });
  } catch (err) {
    next(err);
  }
});

/* ================= GET TOP RATED MOVIES ================= */
router.get('/top-rated', async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit) || 10;

    const topRated = await Rating.aggregate([
      {
        $group: {
          _id: "$movieId",
          averageRating: { $avg: "$rating" },
          totalRatings: { $sum: 1 },
          // We don't have movie details in Rating model, but we have movieId which is title-based
        }
      },
      { $sort: { averageRating: -1, totalRatings: -1 } },
      { $limit: limit }
    ]);

    // Since we don't have a Movie collection that matches title-based ObjectIds easily here,
    // we just return the "movieTitle" if we had it. 
    // Wait, the Rating model has movieTitle? Let me check models/Rating.js
    res.json({ movies: topRated });
  } catch (err) {
    next(err);
  }
});


/* ================= ADD / UPDATE RATING (requires auth) ================= */
router.post('/', auth, async (req, res, next) => {
  try {
    const { movieTitle, rating, comment } = req.body;

    if (!movieTitle) return res.status(400).json({ message: 'movieTitle is required' });
    if (!rating || rating < 1 || rating > 10) return res.status(400).json({ message: 'rating must be between 1 and 10' });

    const movieId = titleToObjectId(movieTitle);
    const userId = req.user.id;
    
    // Attempt to get username from token first, then fallback to DB lookup
    let userName = req.user.username;
    if (!userName) {
      const userDoc = await User.findById(userId);
      userName = userDoc ? userDoc.username : (req.user.email || 'User');
    }

    let existing = await Rating.findOne({ userId, movieId });

    if (existing) {
      existing.rating = rating;
      existing.review = comment || '';
      existing.userName = userName;
      await existing.save();
      return res.json({ success: true, message: 'Rating updated', data: existing });
    }

    const newRating = new Rating({
      userId,
      movieId,
      rating,
      review: comment || '',
      userName,
    });

    await newRating.save();
    res.status(201).json({ success: true, message: 'Rating added', data: newRating });
  } catch (err) {
    next(err);
  }
});

/* ================= GET USER RATING FOR MOVIE ================= */
router.get('/user', auth, async (req, res, next) => {
  try {
    const { movieTitle } = req.query;
    if (!movieTitle) return res.json({ rating: null });

    const movieId = titleToObjectId(movieTitle);
    const userId = req.user.id;

    const rating = await Rating.findOne({ userId, movieId });
    if (!rating) return res.json({ rating: null });

    res.json({
      rating: {
        rating: rating.rating,
        comment: rating.review || '',
      }
    });
  } catch (err) {
    next(err);
  }
});

/* ================= DELETE RATING ================= */
router.delete('/', auth, async (req, res, next) => {
  try {
    const { movieTitle } = req.body;
    if (!movieTitle) return res.status(400).json({ message: 'movieTitle is required' });

    const movieId = titleToObjectId(movieTitle);
    const userId = req.user.id;

    await Rating.findOneAndDelete({ userId, movieId });
    res.json({ success: true, message: 'Rating deleted' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
