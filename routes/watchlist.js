const express = require('express');
const Joi = require('joi');
const Watchlist = require('../models/Watchlist');
const Movie = require('../models/Movie');
const { auth } = require('../middleware/auth');

const router = express.Router();

/* ================= VALIDATION ================= */

const watchlistSchema = Joi.object({
  movieId: Joi.string().required(),
  status: Joi.string().valid('watchlist', 'watching', 'completed'),
  notes: Joi.string().max(500),
  priority: Joi.string().valid('low', 'medium', 'high')
});

/* ================= GET USER WATCHLIST ================= */

router.get('/', auth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { status } = req.query;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Build filter
    const filter = { userId };
    if (status) filter.status = status;

    const total = await Watchlist.countDocuments(filter);

    const watchlist = await Watchlist.find(filter)
      .populate('movieId', 'title genre year rating director')
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(skip);

    res.json({
      success: true,
      data: watchlist,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalItems: total
      }
    });
  } catch (err) {
    next(err);
  }
});

/* ================= ADD TO WATCHLIST ================= */

router.post('/', auth, async (req, res, next) => {
  const { error } = watchlistSchema.validate(req.body);
  if (error) return res.status(400).json({ message: error.details[0].message });

  try {
    const { movieId, status, notes, priority } = req.body;
    const userId = req.user.id;

    // Check if movie exists
    const movie = await Movie.findById(movieId);
    if (!movie) {
      return res.status(404).json({ message: 'Movie not found' });
    }

    // Check if already in watchlist
    const existing = await Watchlist.findOne({ userId, movieId });
    if (existing) {
      return res.status(400).json({ message: 'Movie already in your watchlist' });
    }

    const watchlistItem = new Watchlist({
      userId,
      movieId,
      status: status || 'watchlist',
      notes,
      priority: priority || 'medium'
    });

    await watchlistItem.save();

    res.status(201).json({
      success: true,
      message: 'Movie added to watchlist',
      data: watchlistItem
    });
  } catch (err) {
    next(err);
  }
});

/* ================= UPDATE WATCHLIST ITEM ================= */

router.put('/:watchlistId', auth, async (req, res, next) => {
  const { error } = watchlistSchema.validate(req.body);
  if (error) return res.status(400).json({ message: error.details[0].message });

  try {
    const { watchlistId } = req.params;
    const userId = req.user.id;
    const { status, notes, priority } = req.body;

    let watchlistItem = await Watchlist.findById(watchlistId);

    if (!watchlistItem) {
      return res.status(404).json({ message: 'Watchlist item not found' });
    }

    if (watchlistItem.userId.toString() !== userId) {
      return res.status(403).json({ message: 'You can only update your own watchlist' });
    }

    if (status) watchlistItem.status = status;
    if (notes !== undefined) watchlistItem.notes = notes;
    if (priority) watchlistItem.priority = priority;

    await watchlistItem.save();

    res.json({
      success: true,
      message: 'Watchlist item updated',
      data: watchlistItem
    });
  } catch (err) {
    if (err.kind === 'ObjectId') {
      return res.status(400).json({ message: 'Invalid watchlist ID' });
    }
    next(err);
  }
});

/* ================= REMOVE FROM WATCHLIST ================= */

router.delete('/:watchlistId', auth, async (req, res, next) => {
  try {
    const { watchlistId } = req.params;
    const userId = req.user.id;

    const watchlistItem = await Watchlist.findById(watchlistId);

    if (!watchlistItem) {
      return res.status(404).json({ message: 'Watchlist item not found' });
    }

    if (watchlistItem.userId.toString() !== userId) {
      return res.status(403).json({ message: 'You can only delete your own watchlist items' });
    }

    await Watchlist.findByIdAndDelete(watchlistId);

    res.json({
      success: true,
      message: 'Movie removed from watchlist'
    });
  } catch (err) {
    if (err.kind === 'ObjectId') {
      return res.status(400).json({ message: 'Invalid watchlist ID' });
    }
    next(err);
  }
});

/* ================= GET WATCHLIST STATS ================= */

router.get('/stats/summary', auth, async (req, res, next) => {
  try {
    const userId = req.user.id;

    const stats = await Watchlist.aggregate([
      { $match: { userId: require('mongoose').Types.ObjectId(userId) } },
      { $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const summary = {
      watchlist: 0,
      watching: 0,
      completed: 0
    };

    stats.forEach(stat => {
      summary[stat._id] = stat.count;
    });

    res.json({
      success: true,
      data: summary
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
