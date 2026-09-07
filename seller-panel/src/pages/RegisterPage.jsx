import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Store, Clock3 } from 'lucide-react';
import TextField from '../components/common/TextField';
import Button from '../components/common/Button';
import GoogleButton from '../components/common/GoogleButton';
import { useAuth } from '../hooks/useAuth';

// Always requests SELLER access (see auth.service.js#register), but that never
// grants it immediately — the backend creates the account with role:'CUSTOMER'
// and a PENDING sellerApplication, and it only becomes a real seller once an admin
// approves it (Admin → Seller Applications). So submitting this form doesn't log
// anyone into the dashboard; it shows a "you'll hear back" confirmation instead.
export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  function updateField(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    setSubmitting(true);
    try {
      const user = await register({ ...form, phone: form.phone || undefined });
      if (user.role === 'SELLER') {
        // Only reachable if this account already had seller access some other way
        // (e.g. an admin provisioned it directly) — nothing to wait on.
        navigate('/', { replace: true });
        return;
      }
      setSubmitted(true);
    } catch (err) {
      const details = err.response?.data?.details;
      if (Array.isArray(details)) {
        const merged = {};
        details.forEach((d) => {
          merged[d.path] = merged[d.path] ? `${merged[d.path]}. ${d.message}` : d.message;
        });
        setFieldErrors(merged);
      }
      setError(err.response?.data?.message || 'Unable to create your seller account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper-muted px-4 py-8">
        <div className="w-full max-w-md rounded-2xl border border-line bg-white p-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-600">
            <Clock3 size={26} />
          </div>
          <h1 className="font-display text-xl text-ink">Application submitted</h1>
          <p className="mt-2 text-sm text-ink-soft">
            Thanks for applying to sell on Miyora. An admin will review your application, and you&apos;ll be able to
            sign in here as soon as it&apos;s approved.
          </p>
          <Button as={Link} to="/login" variant="outline" className="mt-6 w-full">
            Back to sign in
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-paper-muted px-4 py-8">
      <div className="w-full max-w-md rounded-2xl border border-line bg-white p-8">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <Store size={28} className="text-brand-500" />
          <h1 className="font-display text-2xl text-ink">Become a Miyora Seller</h1>
          <p className="text-sm text-ink-soft">
            Apply below — an admin reviews every application before you get access to the seller dashboard.
          </p>
        </div>

        {error && <p className="mb-4 rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</p>}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <TextField
            id="name"
            label="Your name / store name"
            required
            value={form.name}
            onChange={(e) => updateField('name', e.target.value)}
            error={fieldErrors.name}
          />
          <TextField
            id="email"
            type="email"
            label="Email address"
            required
            value={form.email}
            onChange={(e) => updateField('email', e.target.value)}
            error={fieldErrors.email}
          />
          <TextField
            id="phone"
            type="tel"
            label="Phone number (optional)"
            value={form.phone}
            onChange={(e) => updateField('phone', e.target.value)}
            error={fieldErrors.phone}
          />
          <TextField
            id="password"
            type="password"
            label="Password"
            required
            minLength={8}
            value={form.password}
            onChange={(e) => updateField('password', e.target.value)}
            error={fieldErrors.password}
          />
          <p className="-mt-2 text-xs text-ink-soft">At least 8 characters, with a letter and a number.</p>

          <Button type="submit" disabled={submitting} className="mt-2 w-full">
            {submitting ? 'Submitting…' : 'Submit application'}
          </Button>
        </form>

        <div className="my-6 flex items-center gap-3 text-xs text-ink-soft">
          <div className="h-px flex-1 bg-line" />
          or
          <div className="h-px flex-1 bg-line" />
        </div>

        {/* Signed up with Google originally (or don't want a separate password)?
            This submits the same pending application using your Google identity
            as proof of ownership instead of a password — see
            server's auth.service.js#findSellerGoogleUser. */}
        <GoogleButton label="Apply with Google" />

        <p className="mt-6 text-center text-sm text-ink-soft">
          Already have a seller account?{' '}
          <Link to="/login" className="font-medium text-brand-600 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
