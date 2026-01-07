const mongoose = require('mongoose');

const movieSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      index: true
    },

    genre: {
      type: [String],
      required: true,
      default: []
    },

    year: {
      type: Number,
      required: true
    },

    rating: {
      type: Number,
      min: 0,
      max: 10,
      default: 0
    },

    director: {
      type: String,
      required: true,
      trim: true
    },

    description: {
      type: String,
      trim: true
    },

    posterUrl: {
      type: String
    },

    releaseDate: {
      type: Date
    },

    runtime: {
      type: Number // in minutes
    },

    cast: {
      type: [String],
      default: []
    },

    language: {
      type: String,
      default: 'English'
    },

    country: {
      type: String
    },

    budget: {
      type: Number
    },

    boxOffice: {
      type: Number
    },

    imdbId: {
      type: String,
      unique: true,
      sparse: true
    },

    totalRatings: {
      type: Number,
      default: 0
    },

    totalReviews: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true
  }
);

// Create text index for search
movieSchema.index({ title: 'text', genre: 'text', director: 'text', description: 'text' });

module.exports = mongoose.model('Movie', movieSchema);
