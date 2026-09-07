import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import TextField from '../components/common/TextField';
import Button from '../components/common/Button';
import GoogleButton from '../components/common/GoogleButton';
import { useAuth } from '../hooks/useAuth';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  function updateField(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    setSubmitting(true);
    try {
      await register({ ...form, phone: form.phone || undefined });
      navigate('/', { replace: true });
    } catch (err) {
      const details = err.response?.data?.details;
      if (Array.isArray(details)) {
        const merged = {};
        details.forEach((d) => {
          merged[d.path] = merged[d.path] ? `${merged[d.path]}. ${d.message}` : d.message;
        });
        setFieldErrors(merged);
      }
      setError(err.response?.data?.message || 'Unable to create your account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 py-8">
      <div>
        <h1 className="font-display text-2xl text-ink">Create your account</h1>
        <p className="mt-1 text-sm text-ink-soft">Join Miyora Lifestyle to start shopping.</p>
      </div>

      {error && <p className="rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</p>}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <TextField
          id="name"
          label="Full name"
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
          {submitting ? 'Creating account…' : 'Create account'}
        </Button>
      </form>

      <div className="flex items-center gap-3 text-xs text-ink-soft">
        <div className="h-px flex-1 bg-line" />
        or
        <div className="h-px flex-1 bg-line" />
      </div>

      <GoogleButton label="Sign up with Google" />

      <p className="text-center text-sm text-ink-soft">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-brand-600 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
