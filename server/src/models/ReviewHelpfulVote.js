const mongoose = require('mongoose');

// One row per (review, user) — the unique index is what actually guarantees a user
// can only mark a review helpful once (Review.helpfulCount is a derived counter,
// incremented only when a row here is successfully inserted; see
// review.service.js#markHelpful). Never exposed directly via any API response.
const reviewHelpfulVoteSchema = new mongoose.Schema(
  {
    review: { type: mongoose.Schema.Types.ObjectId, ref: 'Review', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

reviewHelpfulVoteSchema.index({ review: 1, user: 1 }, { unique: true });

module.exports = mongoose.model('ReviewHelpfulVote', reviewHelpfulVoteSchema);
