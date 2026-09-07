import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import TextField from '../components/common/TextField';
import Button from '../components/common/Button';
import GoogleButton from '../components/common/GoogleButton';
import { useAuth } from '../hooks/useAuth';

const GOOGLE_ERROR_MESSAGES = {
  cancelled: 'Google sign-in was cancelled.',
  invalid_request: 'That sign-in link expired. Please try again.',
  verification_failed: "We couldn't verify your Google account. Please try again.",
  account_error: 'We could not sign you in with that Google account. Please try again.',
};

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const googleErrorCode = new URLSearchParams(location.search).get('googleError');
  const googleError = googleErrorCode && (GOOGLE_ERROR_MESSAGES[googleErrorCode] || 'Google sign-in failed.');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(form);
      const redirectTo = location.state?.from?.pathname || '/';
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to sign in. Please check your details and try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 py-8">
      <div>
        <h1 className="font-display text-2xl text-ink">Welcome back</h1>
        <p className="mt-1 text-sm text-ink-soft">Sign in to continue to Miyora Lifestyle.</p>
      </div>

      {googleError && (
        <p className="rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-700">{googleError}</p>
      )}
      {error && <p className="rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</p>}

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

      <div className="flex items-center gap-3 text-xs text-ink-soft">
        <div className="h-px flex-1 bg-line" />
        or
        <div className="h-px flex-1 bg-line" />
      </div>

      <GoogleButton label="Sign in with Google" />

      <p className="text-center text-sm text-ink-soft">
        New to Miyora?{' '}
        <Link to="/register" className="font-medium text-brand-600 hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
