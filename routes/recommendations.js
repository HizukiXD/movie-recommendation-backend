const express = require('express');
const Movie = require('../models/Movie');
const Rating = require('../models/Rating');
const Watchlist = require('../models/Watchlist');
const { auth } = require('../middleware/auth');

const router = express.Router();

/* ================= GENRE-BASED RECOMMENDATIONS ================= */
/**
 * Recommends movies based on the user's favorite genres.
 * - Uses user's highly-rated movies (rating >= 7) to identify preferred genres
 * - Excludes movies already watched or rated
 * - If no ratings exist, returns top-rated movies overall
 */
router.get('/genre-based', auth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const limit = parseInt(req.query.limit) || 10;

    // Get user's top-rated movies
    const userRatings = await Rating.find({ userId, rating: { $gte: 7 } })
      .populate('movieId')
      .limit(5);

    if (userRatings.length === 0) {
      // If no ratings, return top-rated movies
      const topMovies = await Movie.find()
        .sort({ rating: -1 })
        .limit(limit);

      return res.json({
        success: true,
        type: 'genre-based',
        message: 'Recommendations based on popular movies',
        data: topMovies
      });
    }

    // Extract genres from user's liked movies
    const likedGenres = new Set();
    userRatings.forEach(rating => {
      if (rating.movieId && rating.movieId.genre) {
        rating.movieId.genre.forEach(g => likedGenres.add(g));
      }
    });

    // Get user's already watched movies
    const watchedMovies = await Watchlist.find({ userId }).select('movieId');
    const watchedIds = watchedMovies.map(w => w.movieId.toString());
    const ratedMovies = userRatings.map(r => r.movieId._id.toString());
    const excludeIds = [...watchedIds, ...ratedMovies];

    // Find movies with matching genres
    const recommendations = await Movie.find({
      genre: { $in: Array.from(likedGenres) },
      _id: { $nin: excludeIds }
    })
      .sort({ rating: -1 })
      .limit(limit);

    res.json({
      success: true,
      type: 'genre-based',
      message: 'Recommendations based on your favorite genres',
      data: recommendations
    });
  } catch (err) {
    next(err);
  }
});

/* ================= COLLABORATIVE FILTERING RECOMMENDATIONS ================= */
/**
 * Recommends movies based on similar users (user-user collaborative filtering)
 * - Finds users with overlapping movie ratings
 * - Computes similarity score
 * - Aggregates ratings from top similar users
 * - Recommends movies the current user hasn't rated
 * - Falls back to trending movies if no ratings exist
 */
router.get('/collaborative', auth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const limit = parseInt(req.query.limit) || 10;

    // Get user's ratings
    const userRatings = await Rating.find({ userId }).select('movieId rating');
    const userMovieIds = userRatings.map(r => r.movieId.toString());
    const userRatingMap = {};
    userRatings.forEach(r => {
      userRatingMap[r.movieId.toString()] = r.rating;
    });

    if (userRatings.length === 0) {
      // No ratings yet, return trending movies
      const trendingMovies = await Movie.find()
        .sort({ rating: -1, createdAt: -1 })
        .limit(limit);

      return res.json({
        success: true,
        type: 'collaborative',
        message: 'Start rating movies to get personalized recommendations',
        data: trendingMovies
      });
    }

    // Find users with similar tastes
    const similarUsers = await Rating.aggregate([
      { $match: { userId: { $ne: require('mongoose').Types.ObjectId(userId) } } },
      { $group: {
          _id: '$userId',
          ratings: { $push: { movieId: '$movieId', rating: '$rating' } }
        }
      },
      { $limit: 100 }
    ]);

    // Calculate similarity score with other users
    const userSimilarities = [];

    similarUsers.forEach(otherUser => {
      let similarityScore = 0;
      let commonMovies = 0;

      otherUser.ratings.forEach(rating => {
        const movieId = rating.movieId.toString();
        if (userRatingMap[movieId]) {
          commonMovies++;
          similarityScore += Math.abs(userRatingMap[movieId] - rating.rating);
        }
      });

      if (commonMovies > 0) {
        // Lower difference = higher similarity
        const similarity = commonMovies / (Math.max(userRatings.length, otherUser.ratings.length)) - (similarityScore / (commonMovies * 10));
        
        if (similarity > 0) {
          userSimilarities.push({
            userId: otherUser._id,
            similarity: similarity,
            ratings: otherUser.ratings
          });
        }
      }
    });

    // Get top similar users
    userSimilarities.sort((a, b) => b.similarity - a.similarity);
    const topSimilarUsers = userSimilarities.slice(0, 5);

    // Get movies recommended by similar users
    const recommendedMovieIds = {};
    topSimilarUsers.forEach(user => {
      user.ratings.forEach(rating => {
        const movieId = rating.movieId.toString();
        if (!userMovieIds.includes(movieId)) {
          if (!recommendedMovieIds[movieId]) {
            recommendedMovieIds[movieId] = { score: 0, count: 0 };
          }
          recommendedMovieIds[movieId].score += rating.rating * user.similarity;
          recommendedMovieIds[movieId].count++;
        }
      });
    });

    // Sort by score
    const sortedRecommendations = Object.entries(recommendedMovieIds)
      .map(([movieId, data]) => ({
        movieId,
        score: data.score / data.count
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);

    const movieIds = sortedRecommendations.map(r => require('mongoose').Types.ObjectId(r.movieId));
    const movies = await Movie.find({ _id: { $in: movieIds } });

    // Preserve order
    const recommendedMovies = sortedRecommendations.map(rec => 
      movies.find(m => m._id.toString() === rec.movieId)
    ).filter(m => m);

    res.json({
      success: true,
      type: 'collaborative',
      message: 'Recommendations based on similar users',
      data: recommendedMovies
    });
  } catch (err) {
    next(err);
  }
});

/* ================= COLLABORATIVE FILTERING RECOMMENDATIONS ================= */
/**
 * Recommends movies based on similar users (user-user collaborative filtering)
 * - Finds users with overlapping movie ratings
 * - Computes similarity score
 * - Aggregates ratings from top similar users
 * - Recommends movies the current user hasn't rated
 * - Falls back to trending movies if no ratings exist
 */
router.get('/trending', async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const days = parseInt(req.query.days) || 7;

    const sinceDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    // Get movies with most recent ratings
    const trendingMovies = await Rating.aggregate([
      { $match: { createdAt: { $gte: sinceDate } } },
      { $group: {
          _id: '$movieId',
          avgRating: { $avg: '$rating' },
          ratingCount: { $sum: 1 }
        }
      },
      { $match: { ratingCount: { $gte: 2 } } },
      { $sort: { ratingCount: -1, avgRating: -1 } },
      { $limit: limit },
      { $lookup: {
          from: 'movies',
          localField: '_id',
          foreignField: '_id',
          as: 'movie'
        }
      },
      { $unwind: '$movie' }
    ]);

    const data = trendingMovies.map(item => ({
      ...item.movie,
      avgRating: item.avgRating.toFixed(1),
      ratingCount: item.ratingCount
    }));

    res.json({
      success: true,
      type: 'trending',
      message: `Trending movies in the last ${days} days`,
      data: data
    });
  } catch (err) {
    next(err);
  }
});

/* ================= POPULAR RECOMMENDATIONS ================= */

router.get('/popular', async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit) || 10;

    const popularMovies = await Rating.aggregate([
      { $group: {
          _id: '$movieId',
          avgRating: { $avg: '$rating' },
          ratingCount: { $sum: 1 }
        }
      },
      { $match: { ratingCount: { $gte: 3 } } },
      { $sort: { avgRating: -1, ratingCount: -1 } },
      { $limit: limit },
      { $lookup: {
          from: 'movies',
          localField: '_id',
          foreignField: '_id',
          as: 'movie'
        }
      },
      { $unwind: '$movie' }
    ]);

    const data = popularMovies.map(item => ({
      ...item.movie,
      avgRating: item.avgRating.toFixed(1),
      ratingCount: item.ratingCount
    }));

    res.json({
      success: true,
      type: 'popular',
      message: 'Most popular movies based on ratings',
      data: data
    });
  } catch (err) {
    next(err);
  }
});

/* ================= SIMILAR MOVIES ================= */

router.get('/similar/:movieId', async (req, res, next) => {
  try {
    const { movieId } = req.params;
    const limit = parseInt(req.query.limit) || 10;

    // Get the base movie
    const baseMovie = await Movie.findById(movieId);
    if (!baseMovie) {
      return res.status(404).json({ message: 'Movie not found' });
    }

    // Find movies with same genres
    const similarMovies = await Movie.find({
      _id: { $ne: movieId },
      genre: { $in: baseMovie.genre }
    })
      .sort({ rating: -1 })
      .limit(limit);

    res.json({
      success: true,
      type: 'similar',
      message: `Movies similar to ${baseMovie.title}`,
      baseMovie: {
        id: baseMovie._id,
        title: baseMovie.title,
        genres: baseMovie.genre
      },
      data: similarMovies
    });
  } catch (err) {
    next(err);
  }
});
/* ================= INITIALIZE INTEREST VECTOR ================= */
/**
 * Sets the user's initial interests based on genre selection during onboarding.
 * Basis: Converts selected strings into a numerical vector stored in User model.
 */
router.post('/initialize-vector', auth, async (req, res, next) => {
  try {
    const { preferences } = req.body; // Array of genres from Flutter: ["Action", "Social"]
    const userId = req.user.id;

    // Define the global genre order (Must match Flutter and Movie Schema)
    const genreMap = ["Action", "Comedy", "Drama", "Romance", "Social"];
    
    // Create the Vector: [1, 0, 0, 0, 1]
    const interestVector = genreMap.map(genre => preferences.includes(genre) ? 1 : 0);

    // Save to User Model
    const User = require('../models/User');
    await User.findByIdAndUpdate(userId, { interestVector });

    res.json({ success: true, message: "Interest Vector initialized successfully" });
  } catch (err) {
    next(err);
  }
});
/* ================= PERSONALIZED RECOMMENDATIONS ================= 
Hybrid(Algorithm)*/

router.get('/personalized', auth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const limit = parseInt(req.query.limit) || 10;

    // Combine genre-based and collaborative recommendations
    // Get user's preferred genres
    const userRatings = await Rating.find({ userId, rating: { $gte: 7 } })
      .populate('movieId');

    const preferredGenres = new Set();
    userRatings.forEach(rating => {
      if (rating.movieId && rating.movieId.genre) {
        rating.movieId.genre.forEach(g => preferredGenres.add(g));
      }
    });

    // Get watched movies
    const watchedMovies = await Watchlist.find({ userId }).select('movieId');
    const watchedIds = watchedMovies.map(w => w.movieId.toString());
    const ratedMovies = userRatings.map(r => r.movieId._id.toString());
    const excludeIds = [...watchedIds, ...ratedMovies];

    // Get recommendations
    let recommendations = [];

    if (preferredGenres.size > 0) {
      recommendations = await Movie.find({
        genre: { $in: Array.from(preferredGenres) },
        _id: { $nin: excludeIds }
      })
        .sort({ rating: -1 })
        .limit(Math.ceil(limit * 0.7));
    }

    // Fill remaining with top-rated movies
    if (recommendations.length < limit) {
      const additional = await Movie.find({
        _id: { $nin: [...excludeIds, ...recommendations.map(m => m._id)] }
      })
        .sort({ rating: -1 })
        .limit(limit - recommendations.length);

      recommendations = [...recommendations, ...additional];
    }

    res.json({
      success: true,
      type: 'personalized',
      message: 'Personalized recommendations for you',
      data: recommendations.slice(0, limit)
    });
  } catch (err) {
    next(err);
  }
});

/* ================= RECOMMENDATIONS SUMMARY ================= */

router.get('/summary', auth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const limit = 5;

    // Get different types of recommendations
    const [genreBased, trending, popular] = await Promise.all([
      Movie.find()
        .sort({ rating: -1 })
        .limit(limit),
      Rating.aggregate([
        { $group: { _id: '$movieId', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: limit },
        { $lookup: { from: 'movies', localField: '_id', foreignField: '_id', as: 'movie' } },
        { $unwind: '$movie' }
      ]),
      Movie.find({ genre: 'Action' })
        .sort({ rating: -1 })
        .limit(limit)
    ]);

    res.json({
      success: true,
      message: 'Recommendation summary',
      data: {
        topRated: genreBased,
        trending: trending.map(t => t.movie),
        byGenre: popular
      }
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
