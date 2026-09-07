import { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Search } from 'lucide-react';
import {
  useAdminCategories,
  useCreateCategory,
  useUpdateCategory,
  useDeleteCategory,
} from '../hooks/useAdminCatalog';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import TextField from '../components/common/TextField';
import Modal from '../components/admin/Modal';
import ConfirmDialog from '../components/admin/ConfirmDialog';
import ErrorState from '../components/common/ErrorState';
import { FullPageSpinner } from '../components/common/Spinner';

function CategoryForm({ initial, categories, onSubmit, onCancel, submitting, error }) {
  const [form, setForm] = useState({
    name: initial?.name || '',
    slug: initial?.slug || '',
    description: initial?.description || '',
    image: initial?.image?.url || '',
    parentCategory: initial?.parentCategory || '',
    displayOrder: initial?.displayOrder ?? 0,
    isActive: initial?.isActive ?? true,
  });

  function handleSubmit(e) {
    e.preventDefault();
    const payload = {
      name: form.name,
      description: form.description,
      image: form.image ? { url: form.image } : undefined,
      parentCategory: form.parentCategory || null,
      displayOrder: Number(form.displayOrder) || 0,
      isActive: form.isActive,
    };
    if (form.slug) payload.slug = form.slug;
    onSubmit(payload);
  }

  const parentOptions = categories.filter((c) => c._id !== initial?._id);

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{error}</p>}
      <TextField id="cat-name" label="Name" required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
      <TextField id="cat-slug" label="Slug (optional, auto-generated if blank)" value={form.slug} onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))} />
      <TextField id="cat-desc" label="Description" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
      <TextField id="cat-image" label="Image URL" value={form.image} onChange={(e) => setForm((f) => ({ ...f, image: e.target.value }))} />
      <div>
        <label htmlFor="cat-parent" className="mb-1.5 block text-sm font-medium text-ink">Parent category</label>
        <select
          id="cat-parent"
          value={form.parentCategory || ''}
          onChange={(e) => setForm((f) => ({ ...f, parentCategory: e.target.value }))}
          className="w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm focus:border-brand-400 focus:outline-none"
        >
          <option value="">None (top-level)</option>
          {parentOptions.map((c) => (
            <option key={c._id} value={c._id}>{c.name}</option>
          ))}
        </select>
      </div>
      <TextField
        id="cat-order"
        type="number"
        label="Display order"
        value={form.displayOrder}
        onChange={(e) => setForm((f) => ({ ...f, displayOrder: e.target.value }))}
      />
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

export default function CategoriesPage() {
  const { data: categories, isLoading, isError, refetch } = useAdminCategories();
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const deleteCategory = useDeleteCategory();

  const [search, setSearch] = useState('');
  const [formTarget, setFormTarget] = useState(null); // null | 'new' | category object
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState('');

  const filtered = useMemo(() => {
    if (!categories) return [];
    if (!search) return categories;
    const q = search.toLowerCase();
    return categories.filter((c) => c.name.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q));
  }, [categories, search]);

  const activeMutation = formTarget === 'new' ? createCategory : updateCategory;

  function handleSubmit(payload) {
    if (formTarget === 'new') {
      createCategory.mutate(payload, { onSuccess: () => setFormTarget(null) });
    } else {
      updateCategory.mutate({ id: formTarget._id, ...payload }, { onSuccess: () => setFormTarget(null) });
    }
  }

  function handleDelete() {
    setDeleteError('');
    deleteCategory.mutate(deleteTarget._id, {
      onSuccess: () => setDeleteTarget(null),
      onError: (err) => setDeleteError(err.response?.data?.message || 'Could not delete this category.'),
    });
  }

  if (isLoading) return <FullPageSpinner />;
  if (isError) return <ErrorState message="We couldn't load categories." onRetry={refetch} />;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl text-ink">Categories</h1>
        <Button onClick={() => setFormTarget('new')}>
          <Plus size={16} /> Add Category
        </Button>
      </div>

      <div className="relative max-w-sm">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft/60" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search categories"
          className="w-full rounded-lg border border-line bg-white py-2 pl-9 pr-3 text-sm focus:border-brand-400 focus:outline-none"
        />
      </div>

      <div className="overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-xs uppercase tracking-wide text-ink-soft">
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Slug</th>
              <th className="px-4 py-3 font-medium">Parent</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((c) => (
              <tr key={c._id} className="border-b border-line last:border-0">
                <td className="px-4 py-3 font-medium text-ink">{c.name}</td>
                <td className="px-4 py-3 text-ink-soft">{c.slug}</td>
                <td className="px-4 py-3 text-ink-soft">
                  {categories.find((p) => p._id === c.parentCategory)?.name || '—'}
                </td>
                <td className="px-4 py-3">
                  <Badge tone={c.isActive ? 'success' : 'danger'}>{c.isActive ? 'Active' : 'Inactive'}</Badge>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={() => setFormTarget(c)} className="flex items-center gap-1 text-xs font-medium text-ink-soft hover:text-ink">
                      <Pencil size={12} /> Edit
                    </button>
                    <button type="button" onClick={() => { setDeleteError(''); setDeleteTarget(c); }} className="flex items-center gap-1 text-xs font-medium text-ink-soft hover:text-red-600">
                      <Trash2 size={12} /> Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-sm text-ink-soft">No categories found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal open={Boolean(formTarget)} title={formTarget === 'new' ? 'Add Category' : 'Edit Category'} onClose={() => setFormTarget(null)}>
        {formTarget && (
          <CategoryForm
            initial={formTarget === 'new' ? null : formTarget}
            categories={categories}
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
        message={deleteError || 'This cannot be undone. Categories with subcategories or assigned products cannot be deleted.'}
        confirmLabel="Delete"
        loading={deleteCategory.isPending}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
