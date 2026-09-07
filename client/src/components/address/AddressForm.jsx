import { useState } from 'react';
import TextField from '../common/TextField';
import Button from '../common/Button';

const emptyForm = {
  fullName: '',
  phone: '',
  line1: '',
  line2: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'India',
  isDefault: false,
};

export default function AddressForm({ initialValues, onSubmit, onCancel, submitting, error }) {
  const [form, setForm] = useState({ ...emptyForm, ...initialValues });

  function updateField(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    onSubmit(form);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-4">
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{error}</p>}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <TextField
          id="fullName"
          label="Full name"
          required
          value={form.fullName}
          onChange={(e) => updateField('fullName', e.target.value)}
        />
        <TextField
          id="phone"
          label="Phone"
          required
          value={form.phone}
          onChange={(e) => updateField('phone', e.target.value)}
        />
      </div>

      <TextField
        id="line1"
        label="Address line 1"
        required
        value={form.line1}
        onChange={(e) => updateField('line1', e.target.value)}
      />
      <TextField
        id="line2"
        label="Address line 2 (optional)"
        value={form.line2}
        onChange={(e) => updateField('line2', e.target.value)}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <TextField
          id="city"
          label="City"
          required
          value={form.city}
          onChange={(e) => updateField('city', e.target.value)}
        />
        <TextField
          id="state"
          label="State"
          required
          value={form.state}
          onChange={(e) => updateField('state', e.target.value)}
        />
        <TextField
          id="postalCode"
          label="Postal code"
          required
          value={form.postalCode}
          onChange={(e) => updateField('postalCode', e.target.value)}
        />
      </div>

      <label className="flex items-center gap-2 text-sm text-ink-soft">
        <input
          type="checkbox"
          checked={form.isDefault}
          onChange={(e) => updateField('isDefault', e.target.checked)}
          className="h-4 w-4 rounded border-line text-brand-500 focus:ring-brand-400"
        />
        Set as default address
      </label>

      <div className="flex gap-2 pt-1">
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Saving...' : 'Save Address'}
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
