import { useState } from 'react';
import Modal from '../common/Modal';
import Button from '../common/Button';

const REASONS = [
  { value: 'SPAM', label: 'Spam' },
  { value: 'OFFENSIVE', label: 'Offensive' },
  { value: 'FAKE', label: 'Fake' },
  { value: 'INAPPROPRIATE', label: 'Inappropriate' },
  { value: 'OTHER', label: 'Other' },
];

export default function ReportReviewModal({ open, onClose, onSubmit, submitting, error, success }) {
  const [reason, setReason] = useState('');

  function handleClose() {
    setReason('');
    onClose();
  }

  function handleSubmit() {
    if (!reason || submitting) return;
    onSubmit(reason);
  }

  return (
    <Modal open={open} title="Report this review" onClose={handleClose}>
      {success ? (
        <div className="flex flex-col items-center gap-4 py-4 text-center">
          <p className="text-sm text-ink">{success}</p>
          <Button onClick={handleClose}>Done</Button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-ink-soft">Why are you reporting this review?</p>
          <div role="radiogroup" aria-label="Report reason" className="flex flex-col gap-2">
            {REASONS.map((r) => (
              <label
                key={r.value}
                className="flex cursor-pointer items-center gap-3 rounded-lg border border-line px-3.5 py-2.5 text-sm text-ink has-[:checked]:border-brand-400 has-[:checked]:bg-brand-50"
              >
                <input
                  type="radio"
                  name="report-reason"
                  value={r.value}
                  checked={reason === r.value}
                  onChange={() => setReason(r.value)}
                  className="h-4 w-4 accent-brand-500"
                />
                {r.label}
              </label>
            ))}
          </div>
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={handleClose} disabled={submitting}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={!reason || submitting}>
              {submitting ? 'Submitting...' : 'Submit Report'}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
