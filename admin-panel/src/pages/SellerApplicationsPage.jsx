import { useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import {
  useSellerApplications,
  useApproveSellerApplication,
  useRejectSellerApplication,
} from '../hooks/useAdminUsers';
import Badge from '../components/common/Badge';
import Pagination from '../components/common/Pagination';
import Modal from '../components/admin/Modal';
import TextField from '../components/common/TextField';
import Button from '../components/common/Button';
import ErrorState from '../components/common/ErrorState';
import { FullPageSpinner } from '../components/common/Spinner';

const STATUS_TONE = { PENDING: 'warning', APPROVED: 'success', REJECTED: 'danger' };

function RejectModal({ target, onClose, onSubmit, submitting, error }) {
  const [reason, setReason] = useState('');

  function handleClose() {
    setReason('');
    onClose();
  }

  return (
    <Modal open={Boolean(target)} title={`Reject ${target?.name}'s application?`} onClose={handleClose}>
      <div className="flex flex-col gap-4">
        <p className="text-sm text-ink-soft">
          They&apos;ll stay a regular customer account. You can optionally tell them why.
        </p>
        <TextField
          id="reject-reason"
          label="Reason (optional)"
          value={reason}
          onChange={(e) => setReason(e.target.value.slice(0, 300))}
          placeholder="e.g. Missing business details"
        />
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={handleClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => onSubmit(reason.trim() || undefined)}
            disabled={submitting}
          >
            {submitting ? 'Rejecting…' : 'Reject application'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

export default function SellerApplicationsPage() {
  const [status, setStatus] = useState('PENDING');
  const [page, setPage] = useState(1);
  const [rejectTarget, setRejectTarget] = useState(null);

  const params = { page, limit: 20, status: status || undefined };
  const { data, isLoading, isError, refetch } = useSellerApplications(params);
  const approve = useApproveSellerApplication();
  const reject = useRejectSellerApplication();

  function handleStatusChange(value) {
    setStatus(value);
    setPage(1);
  }

  function handleReject(reason) {
    reject.mutate(
      { id: rejectTarget._id, reason },
      { onSuccess: () => setRejectTarget(null) }
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="font-display text-2xl text-ink">Seller Applications</h1>
        <p className="text-xs text-ink-soft">
          Someone who registers on the seller app stays a regular customer until you approve them here.
        </p>
      </div>

      <select
        value={status}
        onChange={(e) => handleStatusChange(e.target.value)}
        className="w-fit rounded-lg border border-line bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
      >
        <option value="PENDING">Pending</option>
        <option value="APPROVED">Approved</option>
        <option value="REJECTED">Rejected</option>
        <option value="">All</option>
      </select>

      {isLoading ? (
        <FullPageSpinner />
      ) : isError ? (
        <ErrorState message="We couldn't load seller applications." onRetry={refetch} />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-line bg-white">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wide text-ink-soft">
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Applied</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.applications.map((app) => (
                  <tr key={app._id} className="border-b border-line last:border-0">
                    <td className="px-4 py-3 font-medium text-ink">{app.name}</td>
                    <td className="px-4 py-3 text-ink-soft">{app.email}</td>
                    <td className="px-4 py-3 text-ink-soft">
                      {new Date(app.appliedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={STATUS_TONE[app.status] || 'neutral'}>{app.status}</Badge>
                      {app.status === 'REJECTED' && app.rejectionReason && (
                        <p className="mt-1 max-w-[200px] text-xs text-ink-soft">{app.rejectionReason}</p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {app.status === 'PENDING' ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => approve.mutate(app._id)}
                            disabled={approve.isPending}
                            className="flex min-h-11 items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs font-medium text-ink-soft hover:border-emerald-300 hover:text-emerald-700 disabled:opacity-50"
                          >
                            <CheckCircle2 size={14} /> Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => setRejectTarget(app)}
                            className="flex min-h-11 items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs font-medium text-ink-soft hover:border-red-300 hover:text-red-600"
                          >
                            <XCircle size={14} /> Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-ink-soft">
                          {app.decidedAt &&
                            `Decided ${new Date(app.decidedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
                {data.applications.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-sm text-ink-soft">
                      No applications match this filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <Pagination page={data.pagination.page} totalPages={data.pagination.totalPages} onPageChange={setPage} />
        </>
      )}

      <RejectModal
        target={rejectTarget}
        onClose={() => {
          setRejectTarget(null);
          reject.reset();
        }}
        onSubmit={handleReject}
        submitting={reject.isPending}
        error={reject.isError ? reject.error?.response?.data?.message || 'Could not reject this application.' : ''}
      />
    </div>
  );
}
