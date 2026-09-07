const mongoose = require('mongoose');
const { REPORT_REASONS } = require('../constants/review.constants');

// One row per (review, user) — the unique index is what stops the same user from
// reporting the same review repeatedly (see review.service.js#reportReview).
const reviewReportSchema = new mongoose.Schema(
  {
    review: { type: mongoose.Schema.Types.ObjectId, ref: 'Review', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reason: { type: String, enum: REPORT_REASONS, required: true },
  },
  { timestamps: true }
);

reviewReportSchema.index({ review: 1, user: 1 }, { unique: true });

module.exports = mongoose.model('ReviewReport', reviewReportSchema);
