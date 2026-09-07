import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Eye, EyeOff } from 'lucide-react';
import TextField from '../components/common/TextField';
import Button from '../components/common/Button';
import { useAuth } from '../hooks/useAuth';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(form);
      navigate('/', { replace: true });
    } catch (err) {
      // The backend rejects a correct password on the wrong audience with a
      // distinct 403 ("This account does not have admin access.") rather than the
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
          <ShieldCheck size={28} className="text-brand-500" />
          <h1 className="font-display text-2xl text-ink">Miyora Admin</h1>
          <p className="text-sm text-ink-soft">Sign in with your administrator account.</p>
        </div>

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
          <div className="relative">
            <TextField
              id="password"
              type={showPassword ? 'text' : 'password'}
              label="Password"
              required
              value={form.password}
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              className="[&_input]:pr-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
              className="absolute right-1 top-[30px] flex h-9 w-9 items-center justify-center rounded-full text-ink-soft hover:bg-paper-muted hover:text-ink"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          <Button type="submit" disabled={submitting} className="mt-2 w-full">
            {submitting ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
      </div>
    </div>
  );
}
