const express = require('express');
const Joi = require('joi');
const Review = require('../models/Review');
const Movie = require('../models/Movie');
const { auth } = require('../middleware/auth');

const router = express.Router();

/* ================= VALIDATION ================= */

const reviewSchema = Joi.object({
  movieId: Joi.string().required(),
  title: Joi.string().max(200).required(),
  content: Joi.string().min(10).max(5000).required(),
  rating: Joi.number().min(1).max(10).required()
});

/* ================= GET MOVIE REVIEWS ================= */

router.get('/movie/:movieId', async (req, res, next) => {
  try {
    const { movieId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 5;
    const skip = (page - 1) * limit;

    const total = await Review.countDocuments({ movieId });

    const reviews = await Review.find({ movieId })
      .populate('userId', 'username')
      .sort({ helpful: -1, createdAt: -1 })
      .limit(limit)
      .skip(skip);

    res.json({
      success: true,
      data: reviews,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalReviews: total
      }
    });
  } catch (err) {
    next(err);
  }
});

/* ================= GET USER REVIEWS ================= */

router.get('/user/reviews', auth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const total = await Review.countDocuments({ userId });

    const reviews = await Review.find({ userId })
      .populate('movieId', 'title genre year rating')
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(skip);

    res.json({
      success: true,
      data: reviews,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalReviews: total
      }
    });
  } catch (err) {
    next(err);
  }
});

/* ================= CREATE REVIEW ================= */

router.post('/', auth, async (req, res, next) => {
  const { error } = reviewSchema.validate(req.body);
  if (error) return res.status(400).json({ message: error.details[0].message });

  try {
    const { movieId, title, content, rating } = req.body;
    const userId = req.user.id;

    // Check if movie exists
    const movie = await Movie.findById(movieId);
    if (!movie) {
      return res.status(404).json({ message: 'Movie not found' });
    }

    // Check if user already reviewed this movie
    const existingReview = await Review.findOne({ userId, movieId });
    if (existingReview) {
      return res.status(400).json({ message: 'You already reviewed this movie. Update your existing review.' });
    }

    const review = new Review({
      userId,
      movieId,
      title,
      content,
      rating
    });

    await review.save();

    res.status(201).json({
      success: true,
      message: 'Review created successfully',
      data: review
    });
  } catch (err) {
    next(err);
  }
});

/* ================= UPDATE REVIEW ================= */

router.put('/:reviewId', auth, async (req, res, next) => {
  const { error } = reviewSchema.validate(req.body);
  if (error) return res.status(400).json({ message: error.details[0].message });

  try {
    const { reviewId } = req.params;
    const userId = req.user.id;
    const { title, content, rating } = req.body;

    let review = await Review.findById(reviewId);

    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    if (review.userId.toString() !== userId) {
      return res.status(403).json({ message: 'You can only update your own reviews' });
    }

    review.title = title;
    review.content = content;
    review.rating = rating;

    await review.save();

    res.json({
      success: true,
      message: 'Review updated successfully',
      data: review
    });
  } catch (err) {
    if (err.kind === 'ObjectId') {
      return res.status(400).json({ message: 'Invalid review ID' });
    }
    next(err);
  }
});

/* ================= DELETE REVIEW ================= */

router.delete('/:reviewId', auth, async (req, res, next) => {
  try {
    const { reviewId } = req.params;
    const userId = req.user.id;

    const review = await Review.findById(reviewId);

    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    if (review.userId.toString() !== userId) {
      return res.status(403).json({ message: 'You can only delete your own reviews' });
    }

    await Review.findByIdAndDelete(reviewId);

    res.json({
      success: true,
      message: 'Review deleted successfully'
    });
  } catch (err) {
    if (err.kind === 'ObjectId') {
      return res.status(400).json({ message: 'Invalid review ID' });
    }
    next(err);
  }
});

/* ================= MARK REVIEW HELPFUL ================= */

router.post('/:reviewId/helpful', async (req, res, next) => {
  try {
    const { reviewId } = req.params;

    const review = await Review.findById(reviewId);

    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    review.helpful += 1;
    await review.save();

    res.json({
      success: true,
      message: 'Thank you for your feedback',
      data: { helpful: review.helpful }
    });
  } catch (err) {
    if (err.kind === 'ObjectId') {
      return res.status(400).json({ message: 'Invalid review ID' });
    }
    next(err);
  }
});

/* ================= MARK REVIEW NOT HELPFUL ================= */

router.post('/:reviewId/not-helpful', async (req, res, next) => {
  try {
    const { reviewId } = req.params;

    const review = await Review.findById(reviewId);

    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    review.notHelpful += 1;
    await review.save();

    res.json({
      success: true,
      message: 'Thank you for your feedback',
      data: { notHelpful: review.notHelpful }
    });
  } catch (err) {
    if (err.kind === 'ObjectId') {
      return res.status(400).json({ message: 'Invalid review ID' });
    }
    next(err);
  }
});

module.exports = router;
