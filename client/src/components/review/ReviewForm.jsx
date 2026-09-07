import { useState } from 'react';
import { Star } from 'lucide-react';
import Button from '../common/Button';
import TextField from '../common/TextField';

const TITLE_MAX = 120;
const COMMENT_MAX = 2000;
const COMMENT_MIN = 10;
const TITLE_MIN = 3;

function StarInput({ value, onChange }) {
  const [hovered, setHovered] = useState(0);

  return (
    <div role="radiogroup" aria-label="Rating, 1 to 5 stars" className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= (hovered || value);
        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={`${star} star${star === 1 ? '' : 's'}`}
            onMouseEnter={() => setHovered(star)}
            onMouseLeave={() => setHovered(0)}
            onFocus={() => setHovered(star)}
            onBlur={() => setHovered(0)}
            onClick={() => onChange(star)}
            className="flex h-10 w-10 items-center justify-center rounded-full text-ink-soft transition hover:bg-paper-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500"
          >
            <Star size={22} className={filled ? 'fill-brand-500 text-brand-500' : 'fill-line text-line'} />
          </button>
        );
      })}
    </div>
  );
}

// Shared by ProductReviewsSection (create/edit on the product page), OrderDetailPage
// (create, with an orderId hint), and AccountPage's My Reviews (edit only) — the
// caller owns what onSubmit does with the payload, this component only owns
// validation/character-count/loading/success UI.
export default function ReviewForm({ initialValues, onSubmit, onCancel, submitting, error, success }) {
  const [rating, setRating] = useState(initialValues?.rating || 0);
  const [title, setTitle] = useState(initialValues?.title || '');
  const [comment, setComment] = useState(initialValues?.comment || '');
  const [touched, setTouched] = useState(false);

  const ratingError = touched && rating === 0 ? 'Please select a rating' : '';
  const titleError = touched && title.trim().length < TITLE_MIN ? `Title must be at least ${TITLE_MIN} characters` : '';
  const commentError =
    touched && comment.trim().length < COMMENT_MIN ? `Review must be at least ${COMMENT_MIN} characters` : '';
  const isValid = rating > 0 && title.trim().length >= TITLE_MIN && comment.trim().length >= COMMENT_MIN;

  function handleSubmit(e) {
    e.preventDefault();
    setTouched(true);
    // The submitting guard is what actually prevents a double submit (disabling the
    // button alone isn't enough against a fast double Enter-key press).
    if (!isValid || submitting) return;
    onSubmit({ rating, title: title.trim(), comment: comment.trim() });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5">
      <div>
        <p className="mb-1.5 text-sm font-medium text-ink">Your rating</p>
        <StarInput value={rating} onChange={setRating} />
        {ratingError && <p className="mt-1 text-xs text-red-600">{ratingError}</p>}
      </div>

      <div>
        <TextField
          id="review-title"
          label="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value.slice(0, TITLE_MAX))}
          error={titleError}
          maxLength={TITLE_MAX}
          placeholder="Sum up your experience"
        />
        <p className="mt-1 text-right text-xs text-ink-soft/70">
          {title.length}/{TITLE_MAX}
        </p>
      </div>

      <div>
        <label htmlFor="review-comment" className="mb-1.5 block text-sm font-medium text-ink">
          Your review
        </label>
        <textarea
          id="review-comment"
          rows={4}
          value={comment}
          onChange={(e) => setComment(e.target.value.slice(0, COMMENT_MAX))}
          placeholder="What did you like or dislike? How did you use this product?"
          className="w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-soft/50 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100"
        />
        <div className="mt-1 flex items-center justify-between">
          {commentError ? <p className="text-xs text-red-600">{commentError}</p> : <span />}
          <p className="text-xs text-ink-soft/70">
            {comment.length}/{COMMENT_MAX}
          </p>
        </div>
      </div>

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{error}</p>}
      {success && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">{success}</p>}

      <div className="flex items-center gap-2">
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Submitting...' : initialValues ? 'Update Review' : 'Submit Review'}
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel} disabled={submitting}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
