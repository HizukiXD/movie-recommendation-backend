const express = require('express');
const Joi = require('joi');
const Movie = require('../models/Movie');
const { auth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

/* ================= VALIDATION ================= */

const movieSchema = Joi.object({
  title: Joi.string().required(),
  genre: Joi.array().items(Joi.string()).required(),
  year: Joi.number().required(),
  rating: Joi.number().min(0).max(10),
  director: Joi.string().required(),
  description: Joi.string(),
  posterUrl: Joi.string().uri(),
  releaseDate: Joi.date(),
  runtime: Joi.number(),
  cast: Joi.array().items(Joi.string()),
  language: Joi.string(),
  country: Joi.string(),
  budget: Joi.number(),
  boxOffice: Joi.number(),
  imdbId: Joi.string()
});

/* ================= GET ALL MOVIES ================= */

router.get('/', async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Get filters
    const { genre, year, minRating, sortBy } = req.query;

    // Build filter object
    const filter = {};
    if (genre) filter.genre = { $in: [genre] };
    if (year) filter.year = parseInt(year);
    if (minRating) filter.rating = { $gte: parseFloat(minRating) };

    // Get sort option
    const sort = {};
    switch (sortBy) {
      case 'rating':
        sort.rating = -1;
        break;
      case 'year':
        sort.year = -1;
        break;
      case 'latest':
        sort.createdAt = -1;
        break;
      default:
        sort.title = 1;
    }

    // Get total count
    const total = await Movie.countDocuments(filter);

    // Get movies with pagination and sorting
    const movies = await Movie.find(filter)
      .sort(sort)
      .limit(limit)
      .skip(skip)
      .select('-description'); // Exclude description for list view

    res.json({
      success: true,
      data: movies,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalMovies: total,
        moviesPerPage: limit
      }
    });
  } catch (err) {
    next(err);
  }
});

/* ================= GET TOP RATED MOVIES ================= */

router.get('/top/rated', async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit) || 10;

    const movies = await Movie.find()
      .sort({ rating: -1 })
      .limit(limit)
      .select('title rating year director genre');

    res.json({
      success: true,
      data: movies
    });
  } catch (err) {
    next(err);
  }
});

/* ================= GET MOVIES BY GENRE ================= */

router.get('/genre/:genre', async (req, res, next) => {
  try {
    const { genre } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const total = await Movie.countDocuments({ genre: genre });

    const movies = await Movie.find({ genre: genre })
      .limit(limit)
      .skip(skip)
      .sort({ rating: -1 });

    res.json({
      success: true,
      data: movies,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalMovies: total
      }
    });
  } catch (err) {
    next(err);
  }
});

/* ================= SEARCH MOVIES ================= */

router.get('/search/:query', async (req, res, next) => {
  try {
    const { query } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Search using text index
    const movies = await Movie.find(
      { $text: { $search: query } },
      { score: { $meta: 'textScore' } }
    )
      .sort({ score: { $meta: 'textScore' } })
      .limit(limit)
      .skip(skip);

    const total = movies.length;

    res.json({
      success: true,
      data: movies,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalResults: total
      }
    });
  } catch (err) {
    next(err);
  }
});

/* ================= GET MOVIE BY ID ================= */

router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const movie = await Movie.findById(id);

    if (!movie) {
      return res.status(404).json({ message: 'Movie not found' });
    }

    res.json({
      success: true,
      data: movie
    });
  } catch (err) {
    if (err.kind === 'ObjectId') {
      return res.status(400).json({ message: 'Invalid movie ID' });
    }
    next(err);
  }
});

/* ================= CREATE MOVIE (ADMIN ONLY) ================= */

router.post('/', auth, requireAdmin, async (req, res, next) => {
  const { error } = movieSchema.validate(req.body);
  if (error) return res.status(400).json({ message: error.details[0].message });

  try {
    const {
      title,
      genre,
      year,
      rating,
      director,
      description,
      posterUrl,
      releaseDate,
      runtime,
      cast,
      language,
      country,
      budget,
      boxOffice,
      imdbId
    } = req.body;

    // Check if movie already exists
    const existingMovie = await Movie.findOne({ title, year });
    if (existingMovie) {
      return res.status(400).json({ message: 'Movie already exists' });
    }

    const movie = new Movie({
      title,
      genre,
      year,
      rating,
      director,
      description,
      posterUrl,
      releaseDate,
      runtime,
      cast,
      language,
      country,
      budget,
      boxOffice,
      imdbId
    });

    await movie.save();

    res.status(201).json({
      success: true,
      message: 'Movie created successfully',
      data: movie
    });
  } catch (err) {
    next(err);
  }
});

/* ================= UPDATE MOVIE (ADMIN ONLY) ================= */

router.put('/:id', auth, requireAdmin, async (req, res, next) => {
  const { error } = movieSchema.validate(req.body);
  if (error) return res.status(400).json({ message: error.details[0].message });

  try {
    const { id } = req.params;

    let movie = await Movie.findById(id);

    if (!movie) {
      return res.status(404).json({ message: 'Movie not found' });
    }

    // Update fields
    Object.assign(movie, req.body);
    await movie.save();

    res.json({
      success: true,
      message: 'Movie updated successfully',
      data: movie
    });
  } catch (err) {
    if (err.kind === 'ObjectId') {
      return res.status(400).json({ message: 'Invalid movie ID' });
    }
    next(err);
  }
});

/* ================= DELETE MOVIE (ADMIN ONLY) ================= */

router.delete('/:id', auth, requireAdmin, async (req, res, next) => {
  try {
    const { id } = req.params;

    const movie = await Movie.findByIdAndDelete(id);

    if (!movie) {
      return res.status(404).json({ message: 'Movie not found' });
    }

    res.json({
      success: true,
      message: 'Movie deleted successfully',
      data: movie
    });
  } catch (err) {
    if (err.kind === 'ObjectId') {
      return res.status(400).json({ message: 'Invalid movie ID' });
    }
    next(err);
  }
});

module.exports = router;
