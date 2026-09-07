import { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Search } from 'lucide-react';
import { useAdminBrands, useCreateBrand, useUpdateBrand, useDeleteBrand } from '../hooks/useAdminCatalog';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import TextField from '../components/common/TextField';
import Modal from '../components/admin/Modal';
import ConfirmDialog from '../components/admin/ConfirmDialog';
import ErrorState from '../components/common/ErrorState';
import { FullPageSpinner } from '../components/common/Spinner';

function BrandForm({ initial, onSubmit, onCancel, submitting, error }) {
  const [form, setForm] = useState({
    name: initial?.name || '',
    slug: initial?.slug || '',
    description: initial?.description || '',
    logo: initial?.logo?.url || '',
    banner: initial?.banner?.url || '',
    website: initial?.website || '',
    isActive: initial?.isActive ?? true,
  });

  function handleSubmit(e) {
    e.preventDefault();
    const payload = {
      name: form.name,
      description: form.description,
      logo: form.logo ? { url: form.logo } : undefined,
      banner: form.banner ? { url: form.banner } : undefined,
      website: form.website,
      isActive: form.isActive,
    };
    if (form.slug) payload.slug = form.slug;
    onSubmit(payload);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{error}</p>}
      <TextField id="brand-name" label="Name" required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
      <TextField id="brand-slug" label="Slug (optional, auto-generated if blank)" value={form.slug} onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))} />
      <TextField id="brand-desc" label="Description" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
      <TextField id="brand-logo" label="Logo URL" value={form.logo} onChange={(e) => setForm((f) => ({ ...f, logo: e.target.value }))} />
      <TextField id="brand-banner" label="Banner URL" value={form.banner} onChange={(e) => setForm((f) => ({ ...f, banner: e.target.value }))} />
      <TextField id="brand-website" label="Website" value={form.website} onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))} />
      <label className="flex items-center gap-2 text-sm text-ink-soft">
        <input type="checkbox" checked={form.isActive} onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))} className="h-4 w-4 rounded border-line text-brand-500" />
        Active
      </label>
      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</Button>
      </div>
    </form>
  );
}

export default function BrandsPage() {
  const { data: brands, isLoading, isError, refetch } = useAdminBrands();
  const createBrand = useCreateBrand();
  const updateBrand = useUpdateBrand();
  const deleteBrand = useDeleteBrand();

  const [search, setSearch] = useState('');
  const [formTarget, setFormTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState('');

  const filtered = useMemo(() => {
    if (!brands) return [];
    if (!search) return brands;
    const q = search.toLowerCase();
    return brands.filter((b) => b.name.toLowerCase().includes(q) || b.slug.toLowerCase().includes(q));
  }, [brands, search]);

  const activeMutation = formTarget === 'new' ? createBrand : updateBrand;

  function handleSubmit(payload) {
    if (formTarget === 'new') {
      createBrand.mutate(payload, { onSuccess: () => setFormTarget(null) });
    } else {
      updateBrand.mutate({ id: formTarget._id, ...payload }, { onSuccess: () => setFormTarget(null) });
    }
  }

  function handleDelete() {
    setDeleteError('');
    deleteBrand.mutate(deleteTarget._id, {
      onSuccess: () => setDeleteTarget(null),
      onError: (err) => setDeleteError(err.response?.data?.message || 'Could not delete this brand.'),
    });
  }

  if (isLoading) return <FullPageSpinner />;
  if (isError) return <ErrorState message="We couldn't load brands." onRetry={refetch} />;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl text-ink">Brands</h1>
        <Button onClick={() => setFormTarget('new')}>
          <Plus size={16} /> Add Brand
        </Button>
      </div>

      <div className="relative max-w-sm">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft/60" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search brands"
          className="w-full rounded-lg border border-line bg-white py-2 pl-9 pr-3 text-sm focus:border-brand-400 focus:outline-none"
        />
      </div>

      <div className="overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-xs uppercase tracking-wide text-ink-soft">
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Slug</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((b) => (
              <tr key={b._id} className="border-b border-line last:border-0">
                <td className="px-4 py-3 font-medium text-ink">{b.name}</td>
                <td className="px-4 py-3 text-ink-soft">{b.slug}</td>
                <td className="px-4 py-3">
                  <Badge tone={b.isActive ? 'success' : 'danger'}>{b.isActive ? 'Active' : 'Inactive'}</Badge>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={() => setFormTarget(b)} className="flex items-center gap-1 text-xs font-medium text-ink-soft hover:text-ink">
                      <Pencil size={12} /> Edit
                    </button>
                    <button type="button" onClick={() => { setDeleteError(''); setDeleteTarget(b); }} className="flex items-center gap-1 text-xs font-medium text-ink-soft hover:text-red-600">
                      <Trash2 size={12} /> Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center text-sm text-ink-soft">No brands found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal open={Boolean(formTarget)} title={formTarget === 'new' ? 'Add Brand' : 'Edit Brand'} onClose={() => setFormTarget(null)}>
        {formTarget && (
          <BrandForm
            initial={formTarget === 'new' ? null : formTarget}
            onSubmit={handleSubmit}
            onCancel={() => setFormTarget(null)}
            submitting={activeMutation.isPending}
            error={activeMutation.error?.response?.data?.message}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.name}?`}
        message={deleteError || 'This cannot be undone. Brands with assigned products cannot be deleted.'}
        confirmLabel="Delete"
        loading={deleteBrand.isPending}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
