const express = require('express');
const Joi = require('joi');
const Rating = require('../models/Rating');
const Movie = require('../models/Movie');
const { auth } = require('../middleware/auth');

const router = express.Router();

/* ================= VALIDATION ================= */

const ratingSchema = Joi.object({
  movieId: Joi.string().required(),
  rating: Joi.number().min(1).max(10).required(),
  review: Joi.string().max(1000)
});

/* ================= GET USER RATINGS ================= */

router.get('/user', auth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const total = await Rating.countDocuments({ userId });

    const ratings = await Rating.find({ userId })
      .populate('movieId', 'title genre year rating')
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(skip);

    res.json({
      success: true,
      data: ratings,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalRatings: total
      }
    });
  } catch (err) {
    next(err);
  }
});

/* ================= GET MOVIE RATINGS ================= */

router.get('/movie/:movieId', async (req, res, next) => {
  try {
    const { movieId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 5;
    const skip = (page - 1) * limit;

    const total = await Rating.countDocuments({ movieId });

    const ratings = await Rating.find({ movieId })
      .populate('userId', 'username')
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(skip);

    // Calculate average rating
    const allRatings = await Rating.find({ movieId });
    const avgRating = allRatings.length > 0
      ? (allRatings.reduce((sum, r) => sum + r.rating, 0) / allRatings.length).toFixed(1)
      : 0;

    res.json({
      success: true,
      averageRating: avgRating,
      totalRatings: allRatings.length,
      data: ratings,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    next(err);
  }
});

/* ================= ADD/UPDATE RATING ================= */

router.post('/', auth, async (req, res, next) => {
  const { error } = ratingSchema.validate(req.body);
  if (error) return res.status(400).json({ message: error.details[0].message });

  try {
    const { movieId, rating, review } = req.body;
    const userId = req.user.id;

    // Check if movie exists
    const movie = await Movie.findById(movieId);
    if (!movie) {
      return res.status(404).json({ message: 'Movie not found' });
    }

    // Check if rating already exists
    let existingRating = await Rating.findOne({ userId, movieId });

    if (existingRating) {
      // Update existing rating
      existingRating.rating = rating;
      existingRating.review = review || existingRating.review;
      await existingRating.save();

      return res.json({
        success: true,
        message: 'Rating updated successfully',
        data: existingRating
      });
    }

    // Create new rating
    const newRating = new Rating({
      userId,
      movieId,
      rating,
      review
    });

    await newRating.save();

    res.status(201).json({
      success: true,
      message: 'Rating added successfully',
      data: newRating
    });
  } catch (err) {
    next(err);
  }
});

/* ================= DELETE RATING ================= */

router.delete('/:ratingId', auth, async (req, res, next) => {
  try {
    const { ratingId } = req.params;
    const userId = req.user.id;

    const rating = await Rating.findById(ratingId);

    if (!rating) {
      return res.status(404).json({ message: 'Rating not found' });
    }

    if (rating.userId.toString() !== userId) {
      return res.status(403).json({ message: 'You can only delete your own ratings' });
    }

    await Rating.findByIdAndDelete(ratingId);

    res.json({
      success: true,
      message: 'Rating deleted successfully'
    });
  } catch (err) {
    if (err.kind === 'ObjectId') {
      return res.status(400).json({ message: 'Invalid rating ID' });
    }
    next(err);
  }
});

/* ================= GET USER RATING FOR MOVIE ================= */

router.get('/:movieId', auth, async (req, res, next) => {
  try {
    const { movieId } = req.params;
    const userId = req.user.id;

    const rating = await Rating.findOne({ userId, movieId })
      .populate('movieId', 'title');

    if (!rating) {
      return res.status(404).json({ message: 'No rating found for this movie' });
    }

    res.json({
      success: true,
      data: rating
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
