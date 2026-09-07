import { useState } from 'react';
import { Search, Mail, Phone, ShieldCheck, CalendarDays } from 'lucide-react';
import { useAdminUsers, useAdminUser, useUpdateUserStatus, useUpdateUserRole } from '../hooks/useAdminUsers';
import { useAuth } from '../hooks/useAuth';
import Badge from '../components/common/Badge';
import Pagination from '../components/common/Pagination';
import ConfirmDialog from '../components/admin/ConfirmDialog';
import Modal from '../components/admin/Modal';
import ErrorState from '../components/common/ErrorState';
import { FullPageSpinner } from '../components/common/Spinner';

const ROLE_TONE = { ADMIN: 'brand', SELLER: 'warning', CUSTOMER: 'neutral' };

function UserDetailModal({ userId, onClose }) {
  const { data: user, isLoading, isError } = useAdminUser(userId);

  return (
    <Modal open={Boolean(userId)} title="User Details" onClose={onClose}>
      {isLoading ? (
        <div className="py-8">
          <FullPageSpinner />
        </div>
      ) : isError || !user ? (
        <p className="py-6 text-center text-sm text-ink-soft">We couldn&apos;t load this user.</p>
      ) : (
        <div className="flex flex-col gap-4">
          <div>
            <p className="font-display text-lg text-ink">{user.name}</p>
            <div className="mt-1 flex items-center gap-2">
              <Badge tone={ROLE_TONE[user.role] || 'neutral'}>{user.role}</Badge>
              <Badge tone={user.isActive ? 'success' : 'danger'}>{user.isActive ? 'Active' : 'Inactive'}</Badge>
            </div>
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-line bg-paper-muted/40 p-4 text-sm">
            <div className="flex items-center gap-3">
              <Mail size={16} className="shrink-0 text-brand-500" />
              <span className="text-ink">{user.email}</span>
              {user.isEmailVerified && <Badge tone="success">Verified</Badge>}
            </div>
            {user.phone && (
              <div className="flex items-center gap-3">
                <Phone size={16} className="shrink-0 text-brand-500" />
                <span className="text-ink">{user.phone}</span>
              </div>
            )}
            <div className="flex items-center gap-3">
              <ShieldCheck size={16} className="shrink-0 text-brand-500" />
              <span className="text-ink">Signed up via {user.authProvider === 'google' ? 'Google' : 'Email & password'}</span>
            </div>
            <div className="flex items-center gap-3">
              <CalendarDays size={16} className="shrink-0 text-brand-500" />
              <span className="text-ink">
                Joined {new Date(user.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
              </span>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}

export default function UsersPage() {
  const { user: currentAdmin } = useAuth();
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [isActive, setIsActive] = useState('');
  const [page, setPage] = useState(1);
  const [deactivateTarget, setDeactivateTarget] = useState(null);
  const [viewTarget, setViewTarget] = useState(null);

  const params = { page, limit: 20, search: search || undefined, role: role || undefined, isActive: isActive || undefined };
  const { data, isLoading, isError, refetch } = useAdminUsers(params);
  const updateStatus = useUpdateUserStatus();
  const updateRole = useUpdateUserRole();

  function handleSearchChange(e) {
    setSearch(e.target.value);
    setPage(1);
  }

  function confirmDeactivate() {
    updateStatus.mutate(
      { id: deactivateTarget._id, isActive: false },
      { onSuccess: () => setDeactivateTarget(null) }
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-2xl text-ink">Users</h1>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft/60" />
          <input
            value={search}
            onChange={handleSearchChange}
            placeholder="Search name or email"
            className="w-full rounded-lg border border-line bg-white py-2 pl-9 pr-3 text-sm focus:border-brand-400 focus:outline-none"
          />
        </div>
        <select
          value={role}
          onChange={(e) => {
            setRole(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-line bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
        >
          <option value="">All roles</option>
          <option value="CUSTOMER">Customer</option>
          <option value="SELLER">Seller</option>
          <option value="ADMIN">Admin</option>
        </select>
        <select
          value={isActive}
          onChange={(e) => {
            setIsActive(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-line bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
        >
          <option value="">All statuses</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>

      {isLoading ? (
        <FullPageSpinner />
      ) : isError ? (
        <ErrorState message="We couldn't load users." onRetry={refetch} />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-line bg-white">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wide text-ink-soft">
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Created</th>
                  <th className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.users.map((u) => {
                  const isSelf = u._id === currentAdmin?._id;
                  return (
                    <tr key={u._id} className="border-b border-line last:border-0">
                      <td className="px-4 py-3 font-medium text-ink">{u.name}</td>
                      <td className="px-4 py-3 text-ink-soft">{u.email}</td>
                      <td className="px-4 py-3">
                        <select
                          value={u.role}
                          disabled={isSelf || updateRole.isPending}
                          onChange={(e) => updateRole.mutate({ id: u._id, role: e.target.value })}
                          className="rounded-full border border-line bg-white px-2 py-1 text-xs font-medium disabled:opacity-50"
                          title={isSelf ? 'You cannot change your own role' : undefined}
                        >
                          <option value="CUSTOMER">Customer</option>
                          <option value="SELLER">Seller</option>
                          <option value="ADMIN">Admin</option>
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={u.isActive ? 'success' : 'danger'}>{u.isActive ? 'Active' : 'Inactive'}</Badge>
                      </td>
                      <td className="px-4 py-3 text-ink-soft">
                        {new Date(u.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setViewTarget(u._id)}
                            className="min-h-11 rounded-full border border-line px-3 py-1.5 text-xs font-medium text-ink-soft hover:border-ink hover:text-ink"
                          >
                            View
                          </button>
                          {u.isActive ? (
                            <button
                              type="button"
                              disabled={isSelf}
                              onClick={() => setDeactivateTarget(u)}
                              title={isSelf ? 'You cannot deactivate your own account' : undefined}
                              className="min-h-11 rounded-full border border-line px-3 py-1.5 text-xs font-medium text-ink-soft hover:border-red-300 hover:text-red-600 disabled:opacity-40"
                            >
                              Deactivate
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => updateStatus.mutate({ id: u._id, isActive: true })}
                              disabled={updateStatus.isPending}
                              className="min-h-11 rounded-full border border-line px-3 py-1.5 text-xs font-medium text-ink-soft hover:border-emerald-300 hover:text-emerald-700"
                            >
                              Activate
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {data.users.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-sm text-ink-soft">
                      No users match these filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <Pagination page={data.pagination.page} totalPages={data.pagination.totalPages} onPageChange={setPage} />
        </>
      )}

      <ConfirmDialog
        open={Boolean(deactivateTarget)}
        title={`Deactivate ${deactivateTarget?.name}?`}
        message="They will no longer be able to sign in until reactivated."
        confirmLabel="Deactivate"
        loading={updateStatus.isPending}
        onConfirm={confirmDeactivate}
        onCancel={() => setDeactivateTarget(null)}
      />

      <UserDetailModal userId={viewTarget} onClose={() => setViewTarget(null)} />
    </div>
  );
}
