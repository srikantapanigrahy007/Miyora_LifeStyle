import { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Store, Clock3 } from 'lucide-react';
import TextField from '../components/common/TextField';
import Button from '../components/common/Button';
import GoogleButton from '../components/common/GoogleButton';
import { useAuth } from '../hooks/useAuth';

const GOOGLE_ERROR_MESSAGES = {
  cancelled: 'Google sign-in was cancelled.',
  invalid_request: 'That sign-in link expired. Please try again.',
  verification_failed: "We couldn't verify your Google account. Please try again.",
  not_authorized: 'This Google account is not linked to an authorized seller account.',
};

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const searchParams = new URLSearchParams(location.search);
  const googleErrorCode = searchParams.get('googleError');
  const googleError = googleErrorCode && (GOOGLE_ERROR_MESSAGES[googleErrorCode] || 'Google sign-in failed.');
  // Set by the backend when Google sign-in resolved to a pending seller
  // application instead of an actual login (see auth.controller.js#googleAuthCallback)
  // — a submitted-or-already-pending application, never a real error, so it gets
  // its own info-styled banner rather than the red error one above.
  const sellerApplicationPending = searchParams.get('sellerApplication') === 'pending';

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(form);
      navigate('/', { replace: true });
    } catch (err) {
      // The backend rejects a correct password on the wrong audience with a
      // distinct 403 ("This account does not have seller access.") rather than the
      // generic 401 invalid-credentials message — surfaced here as-is since it's
      // genuinely useful, not a security leak (the person already knows their own
      // email/password; this just tells them which door to use).
      setError(err.response?.data?.message || 'Unable to sign in. Please check your details and try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-paper-muted px-4">
      <div className="w-full max-w-md rounded-2xl border border-line bg-white p-8">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <Store size={28} className="text-brand-500" />
          <h1 className="font-display text-2xl text-ink">Miyora Seller</h1>
          <p className="text-sm text-ink-soft">Sign in to manage your store.</p>
        </div>

        {sellerApplicationPending && (
          <p className="mb-4 flex items-start gap-2 rounded-lg bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
            <Clock3 size={16} className="mt-0.5 shrink-0" />
            Your seller application has been submitted and is waiting on admin review. You&apos;ll be able to sign in
            here once it&apos;s approved.
          </p>
        )}
        {googleError && <p className="mb-4 rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-700">{googleError}</p>}
        {error && <p className="mb-4 rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</p>}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <TextField
            id="email"
            type="email"
            label="Email address"
            required
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
          />
          <TextField
            id="password"
            type="password"
            label="Password"
            required
            value={form.password}
            onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
          />
          <Button type="submit" disabled={submitting} className="mt-2 w-full">
            {submitting ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>

        <div className="my-6 flex items-center gap-3 text-xs text-ink-soft">
          <div className="h-px flex-1 bg-line" />
          or
          <div className="h-px flex-1 bg-line" />
        </div>

        <GoogleButton label="Sign in with Google" />

        <p className="mt-6 text-center text-sm text-ink-soft">
          Not a seller yet?{' '}
          <Link to="/register" className="font-medium text-brand-600 hover:underline">
            Create a seller account
          </Link>
        </p>
      </div>
    </div>
  );
}
