import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Shield, LogOut, Plus, Package } from 'lucide-react';
import Button from '../components/common/Button';
import AddressCard from '../components/address/AddressCard';
import AddressForm from '../components/address/AddressForm';
import MyReviewsSection from '../components/account/MyReviewsSection';
import { useAuth } from '../hooks/useAuth';
import { useAddresses, useAddAddress, useUpdateAddress, useDeleteAddress } from '../hooks/useAddresses';

export default function AccountPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { data: addresses, isLoading: addressesLoading } = useAddresses();
  const addAddress = useAddAddress();
  const updateAddress = useUpdateAddress();
  const deleteAddress = useDeleteAddress();

  const [formMode, setFormMode] = useState(null); // null | 'add' | address object being edited

  async function handleLogout() {
    await logout();
    navigate('/', { replace: true });
  }

  function handleSubmit(data) {
    const mutation = formMode === 'add' ? addAddress : updateAddress;
    const payload = formMode === 'add' ? data : { id: formMode._id, ...data };
    mutation.mutate(payload, { onSuccess: () => setFormMode(null) });
  }

  const activeMutation = formMode === 'add' ? addAddress : updateAddress;

  return (
    <div className="mx-auto flex max-w-lg flex-col gap-8 py-8">
      <div>
        <h1 className="font-display mb-6 text-2xl text-ink">My Account</h1>

        <div className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-6">
          <div className="flex items-center gap-3">
            <User size={18} className="text-brand-500" />
            <div>
              <p className="text-xs uppercase tracking-wide text-ink-soft">Name</p>
              <p className="text-sm font-medium text-ink">{user?.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Mail size={18} className="text-brand-500" />
            <div>
              <p className="text-xs uppercase tracking-wide text-ink-soft">Email</p>
              <p className="text-sm font-medium text-ink">{user?.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Shield size={18} className="text-brand-500" />
            <div>
              <p className="text-xs uppercase tracking-wide text-ink-soft">Account type</p>
              <p className="text-sm font-medium capitalize text-ink">{user?.role?.toLowerCase()}</p>
            </div>
          </div>

          <Button as={Link} to="/orders" variant="outline" className="mt-2 w-full">
            <Package size={16} /> My Orders
          </Button>
          <Button variant="ghost" onClick={handleLogout} className="w-full">
            <LogOut size={16} /> Logout
          </Button>
        </div>
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg text-ink">Saved Addresses</h2>
          {formMode !== 'add' && (
            <button
              type="button"
              onClick={() => setFormMode('add')}
              className="flex items-center gap-1 text-xs font-medium text-brand-600 hover:underline"
            >
              <Plus size={14} /> Add address
            </button>
          )}
        </div>

        {addressesLoading ? (
          <p className="text-sm text-ink-soft">Loading addresses...</p>
        ) : (
          <div className="flex flex-col gap-3">
            {addresses?.map((address) =>
              formMode && formMode !== 'add' && formMode._id === address._id ? (
                <AddressForm
                  key={address._id}
                  initialValues={address}
                  onSubmit={handleSubmit}
                  onCancel={() => setFormMode(null)}
                  submitting={updateAddress.isPending}
                  error={updateAddress.error?.response?.data?.message}
                />
              ) : (
                <AddressCard
                  key={address._id}
                  address={address}
                  selected={address.isDefault}
                  onEdit={setFormMode}
                  onDelete={(id) => deleteAddress.mutate(id)}
                  deleting={deleteAddress.isPending}
                />
              )
            )}

            {(!addresses || addresses.length === 0) && formMode !== 'add' && (
              <p className="rounded-2xl border border-dashed border-line bg-paper-muted/40 px-4 py-6 text-center text-sm text-ink-soft">
                No saved addresses yet.
              </p>
            )}

            {formMode === 'add' && (
              <AddressForm
                onSubmit={handleSubmit}
                onCancel={() => setFormMode(null)}
                submitting={activeMutation.isPending}
                error={activeMutation.error?.response?.data?.message}
              />
            )}
          </div>
        )}
      </div>

      <MyReviewsSection />
    </div>
  );
}
