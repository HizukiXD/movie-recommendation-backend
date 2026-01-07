const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    movieId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Movie',
      required: true
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200
    },

    content: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 5000
    },

    rating: {
      type: Number,
      min: 1,
      max: 10,
      required: true
    },

    helpful: {
      type: Number,
      default: 0
    },

    notHelpful: {
      type: Number,
      default: 0
    },

    isVerified: {
      type: Boolean,
      default: false // Verified purchase or watched
    }
  },
  {
    timestamps: true
  }
);

// Index for quick lookups
reviewSchema.index({ movieId: 1, createdAt: -1 });
reviewSchema.index({ userId: 1, movieId: 1 }, { unique: true });

module.exports = mongoose.model('Review', reviewSchema);
