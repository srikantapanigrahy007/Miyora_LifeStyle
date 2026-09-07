// The public review list (GET /products/:id/reviews) doesn't expose whether the
// current viewer already marked a review helpful/reported it — the backend only
// guards against a *repeat* action (idempotent 200 / 409), it doesn't tell a later
// GET who already acted. This is a pure client-side convenience so the button
// still looks "already done" after a refresh in the same browser — it never grants
// or blocks anything; a stale/missing entry just means the (still backend-enforced,
// still idempotent) request gets sent again.
const HELPFUL_KEY = 'miyora:reviewsHelpful';
const REPORTED_KEY = 'miyora:reviewsReported';

function readSet(key) {
  try {
    const raw = localStorage.getItem(key);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

function writeSet(key, set) {
  try {
    localStorage.setItem(key, JSON.stringify([...set]));
  } catch {
    // Storage unavailable (private browsing, quota, etc.) — the UI just won't
    // remember across reloads; nothing else depends on this.
  }
}

export function hasMarkedHelpful(reviewId) {
  return readSet(HELPFUL_KEY).has(reviewId);
}

export function rememberMarkedHelpful(reviewId) {
  const set = readSet(HELPFUL_KEY);
  set.add(reviewId);
  writeSet(HELPFUL_KEY, set);
}

export function hasReported(reviewId) {
  return readSet(REPORTED_KEY).has(reviewId);
}

export function rememberReported(reviewId) {
  const set = readSet(REPORTED_KEY);
  set.add(reviewId);
  writeSet(REPORTED_KEY, set);
}
