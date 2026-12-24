import { useState } from 'react';
import { Plus, Trash2, Sparkles } from 'lucide-react';
import TextField from './common/TextField';
import Button from './common/Button';
import { useCategoryOptions, useBrandOptions, useCreateBrand } from '../hooks/useCatalogOptions';
import { generateProductDescription } from '../services/sellerAi.service';

function KeyValueEditor({ label, entries, onChange, keyPlaceholder = 'Key', valuePlaceholder = 'Value' }) {
  function updateRow(i, field, value) {
    const next = entries.slice();
    next[i] = { ...next[i], [field]: value };
    onChange(next);
  }
  function addRow() {
    onChange([...entries, { key: '', value: '' }]);
  }
  function removeRow(i) {
    onChange(entries.filter((_, idx) => idx !== i));
  }

  return (
    <div>
      <p className="mb-1.5 text-sm font-medium text-ink">{label}</p>
      <div className="flex flex-col gap-2">
        {entries.map((row, i) => (
          // eslint-disable-next-line react/no-array-index-key
          <div key={i} className="flex gap-2">
            <input
              value={row.key}
              onChange={(e) => updateRow(i, 'key', e.target.value)}
              placeholder={keyPlaceholder}
              className="w-1/3 rounded-lg border border-line px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
            />
            <input
              value={row.value}
              onChange={(e) => updateRow(i, 'value', e.target.value)}
              placeholder={valuePlaceholder}
              className="flex-1 rounded-lg border border-line px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
            />
            <button type="button" onClick={() => removeRow(i)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink-soft hover:bg-paper-muted hover:text-red-600">
              <Trash2 size={14} />
            </button>
          </div>
        ))}
        <button type="button" onClick={addRow} className="flex items-center gap-1 self-start text-xs font-medium text-brand-600 hover:underline">
          <Plus size={12} /> Add row
        </button>
      </div>
    </div>
  );
}

function ImageListEditor({ label, images, onChange }) {
  function updateRow(i, url) {
    const next = images.slice();
    next[i] = { url };
    onChange(next);
  }
  function addRow() {
    onChange([...images, { url: '' }]);
  }
  function removeRow(i) {
    onChange(images.filter((_, idx) => idx !== i));
  }

  return (
    <div>
      <p className="mb-1.5 text-sm font-medium text-ink">{label}</p>
      <div className="flex flex-col gap-2">
        {images.map((img, i) => (
          // eslint-disable-next-line react/no-array-index-key
          <div key={i} className="flex gap-2">
            <input
              value={img.url}
              onChange={(e) => updateRow(i, e.target.value)}
              placeholder="Image URL"
              className="flex-1 rounded-lg border border-line px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
            />
            <button type="button" onClick={() => removeRow(i)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink-soft hover:bg-paper-muted hover:text-red-600">
              <Trash2 size={14} />
            </button>
          </div>
        ))}
        <button type="button" onClick={addRow} className="flex items-center gap-1 self-start text-xs font-medium text-brand-600 hover:underline">
          <Plus size={12} /> Add image
        </button>
      </div>
    </div>
  );
}

function VariantEditor({ variants, onChange }) {
  function updateVariant(i, field, value) {
    const next = variants.slice();
    next[i] = { ...next[i], [field]: value };
    onChange(next);
  }
  function addVariant() {
    onChange([...variants, { sku: '', price: '', stock: 0, attributes: [{ key: '', value: '' }], images: [] }]);
  }
  function removeVariant(i) {
    onChange(variants.filter((_, idx) => idx !== i));
  }

  return (
    <div>
      <p className="mb-1.5 text-sm font-medium text-ink">Variants</p>
      <div className="flex flex-col gap-3">
        {variants.map((v, i) => (
          // eslint-disable-next-line react/no-array-index-key
          <div key={i} className="rounded-xl border border-line p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Variant {i + 1}</span>
              <button type="button" onClick={() => removeVariant(i)} className="flex items-center gap-1 text-xs font-medium text-ink-soft hover:text-red-600">
                <Trash2 size={12} /> Remove
              </button>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <input
                value={v.sku}
                onChange={(e) => updateVariant(i, 'sku', e.target.value)}
                placeholder="Variant SKU"
                className="rounded-lg border border-line px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
              />
              <input
                type="number"
                value={v.price}
                onChange={(e) => updateVariant(i, 'price', e.target.value)}
                placeholder="Price override (optional)"
                className="rounded-lg border border-line px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
              />
              <input
                type="number"
                value={v.stock}
                onChange={(e) => updateVariant(i, 'stock', e.target.value)}
                placeholder="Stock"
                min={0}
                className="rounded-lg border border-line px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
              />
            </div>
            <div className="mt-2">
              <KeyValueEditor
                label="Attributes (e.g. color, size)"
                entries={v.attributes}
                onChange={(entries) => updateVariant(i, 'attributes', entries)}
              />
            </div>
          </div>
        ))}
        <button type="button" onClick={addVariant} className="flex items-center gap-1 self-start text-xs font-medium text-brand-600 hover:underline">
          <Plus size={12} /> Add variant
        </button>
      </div>
    </div>
  );
}

function toEntries(obj) {
  return Object.entries(obj || {}).map(([key, value]) => ({ key, value: String(value) }));
}
function fromEntries(entries) {
  return Object.fromEntries(entries.filter((e) => e.key.trim()).map((e) => [e.key.trim(), e.value]));
}

// Deliberately generic — this file is duplicated byte-for-byte in both
// admin-panel and seller-panel (see the migration report for why there's no
// shared package). It carries no admin-only or seller-only data-fetching of its
// own: category/brand OPTIONS come from useCatalogOptions (reads the public
// /categories, /brands endpoints — safe for either app), and the seller
// reassignment dropdown's data comes in as a plain `sellers` prop that only
// admin-panel's caller ever populates. Seller-panel's caller simply never passes
// `isAdmin`/`sellers`, so that section never renders and no admin-only code path
// is reachable from seller-panel at all.
export default function ProductForm({ initial, onSubmit, onCancel, submitting, error, isAdmin = true, sellers = [] }) {
  const { data: categories } = useCategoryOptions();
  const { data: brands } = useBrandOptions();
  const createBrand = useCreateBrand();

  const [newBrandMode, setNewBrandMode] = useState(false);
  const [newBrandName, setNewBrandName] = useState('');
  const [newBrandError, setNewBrandError] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessage, setAiMessage] = useState('');

  const [form, setForm] = useState({
    name: initial?.name || '',
    slug: initial?.slug || '',
    description: initial?.description || '',
    shortDescription: initial?.shortDescription || '',
    brand: initial?.brand?._id || initial?.brand || '',
    category: initial?.category?._id || initial?.category || '',
    subcategory: initial?.subcategory?._id || initial?.subcategory || '',
    price: initial?.price ?? '',
    compareAtPrice: initial?.compareAtPrice ?? '',
    discount: initial?.discount ?? 0,
    sku: initial?.sku || '',
    stock: initial?.stock ?? 0,
    lowStockThreshold: initial?.lowStockThreshold ?? 5,
    tags: (initial?.tags || []).join(', '),
    seller: initial?.seller?._id || initial?.seller || '',
    isActive: initial?.isActive ?? true,
    isFeatured: initial?.isFeatured ?? false,
  });
  const [images, setImages] = useState(initial?.images?.length ? initial.images.map((i) => ({ url: i.url })) : [{ url: '' }]);
  const [specifications, setSpecifications] = useState(
    initial?.specifications?.length ? initial.specifications.map((s) => ({ key: s.key, value: s.value })) : []
  );
  const [attributes, setAttributes] = useState(toEntries(initial?.attributes));
  const [variants, setVariants] = useState(
    (initial?.variants || []).map((v) => ({
      _id: v._id,
      images: v.images,
      sku: v.sku,
      price: v.price ?? '',
      stock: v.stock,
      attributes: toEntries(v.attributes).length ? toEntries(v.attributes) : [{ key: '', value: '' }],
    }))
  );

  const hasVariants = variants.length > 0;
  const topLevelCategories = (categories || []).filter((c) => !c.parentCategory);
  const subcategories = (categories || []).filter((c) => c.parentCategory === form.category);

  function field(name) {
    return {
      value: form[name],
      onChange: (e) => setForm((f) => ({ ...f, [name]: e.target.value })),
    };
  }

  async function handleGenerateDescription() {
    setAiMessage('');
    if (form.name.trim().length < 2) {
      setAiMessage('Add a product name first.');
      return;
    }
    setAiLoading(true);
    try {
      const result = await generateProductDescription({
        name: form.name.trim(),
        category: (categories || []).find((c) => c._id === form.category)?.name || '',
        brand: (brands || []).find((b) => b._id === form.brand)?.name || '',
        specifications: specifications.filter((s) => s.key.trim() && s.value.trim()),
      });
      setForm((f) => ({
        ...f,
        description: result.description,
        shortDescription: result.shortDescription || f.shortDescription,
      }));
      setAiMessage('Draft added. Please review and edit it before saving.');
    } catch (err) {
      setAiMessage(err.response?.data?.message || 'Could not generate a description right now.');
    } finally {
      setAiLoading(false);
    }
  }

  // POST /brands allows SELLER too (see server's brand.routes.js) — a brand
  // created this way is immediately active and usable, same as one an admin
  // creates. Only name is sent; description/logo/etc. can be filled in later from
  // the admin side if needed.
  function handleCreateBrand() {
    const name = newBrandName.trim();
    if (!name || createBrand.isPending) return;
    setNewBrandError('');
    createBrand.mutate(
      { name },
      {
        onSuccess: (brand) => {
          setForm((f) => ({ ...f, brand: brand._id }));
          setNewBrandMode(false);
          setNewBrandName('');
        },
        onError: (err) => {
          setNewBrandError(err.response?.data?.message || 'Could not create this brand.');
        },
      }
    );
  }

  function handleSubmit(e) {
    e.preventDefault();

    const payload = {
      name: form.name,
      description: form.description,
      shortDescription: form.shortDescription || undefined,
      brand: form.brand,
      category: form.category,
      subcategory: form.subcategory || undefined,
      images: images.filter((i) => i.url.trim()).map((i) => ({ url: i.url.trim() })),
      price: Number(form.price),
      compareAtPrice: form.compareAtPrice !== '' ? Number(form.compareAtPrice) : undefined,
      discount: Number(form.discount) || 0,
      sku: form.sku,
      lowStockThreshold: Number(form.lowStockThreshold) || 0,
      tags: form.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      specifications: specifications.filter((s) => s.key.trim() && s.value.trim()),
      attributes: fromEntries(attributes),
      isActive: form.isActive,
      isFeatured: form.isFeatured,
    };

    if (form.slug) payload.slug = form.slug;
    if (form.seller) payload.seller = form.seller;

    if (hasVariants) {
      payload.variants = variants
        .filter((v) => v.sku.trim())
        .map((v) => ({
          _id: v._id,
          images: v.images,
          sku: v.sku.trim(),
          price: v.price !== '' ? Number(v.price) : undefined,
          stock: Number(v.stock) || 0,
          attributes: fromEntries(v.attributes),
        }));
    } else {
      payload.variants = [];
      payload.stock = Number(form.stock) || 0;
    }

    onSubmit(payload);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{error}</p>}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <TextField id="p-name" label="Name" required {...field('name')} />
        <TextField id="p-slug" label="Slug (optional)" {...field('slug')} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={handleGenerateDescription} disabled={aiLoading}>
          <Sparkles size={14} />
          {aiLoading ? 'Generating...' : 'Generate description'}
        </Button>
        <p className="text-xs text-ink-soft">
          {aiMessage || 'Uses the name, category, brand and specifications. Nothing is saved until you submit.'}
        </p>
      </div>
      <TextField id="p-shortdesc" label="Short description" {...field('shortDescription')} />
      <div>
        <label htmlFor="p-desc" className="mb-1.5 block text-sm font-medium text-ink">Description</label>
        <textarea
          id="p-desc"
          required
          rows={3}
          {...field('description')}
          className="w-full rounded-lg border border-line px-3.5 py-2.5 text-sm focus:border-brand-400 focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {/* Spans the full row while adding a brand — the input + two buttons need
            more room than a 1-of-3 column ever has, which is what was causing them
            to overflow into the Category field next to it. */}
        <div className={newBrandMode ? 'sm:col-span-3' : undefined}>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="p-brand" className="block text-sm font-medium text-ink">Brand</label>
            {!newBrandMode && (
              <button
                type="button"
                onClick={() => setNewBrandMode(true)}
                className="flex items-center gap-1 text-xs font-medium text-brand-600 hover:underline"
              >
                <Plus size={12} /> New brand
              </button>
            )}
          </div>
          {newBrandMode ? (
            <div className="flex flex-wrap gap-2">
              <input
                autoFocus
                value={newBrandName}
                onChange={(e) => setNewBrandName(e.target.value)}
                placeholder="New brand name"
                className="min-w-0 flex-1 rounded-lg border border-line px-3 py-2.5 text-sm focus:border-brand-400 focus:outline-none"
              />
              <Button type="button" size="sm" onClick={handleCreateBrand} disabled={createBrand.isPending || !newBrandName.trim()}>
                {createBrand.isPending ? 'Adding…' : 'Add'}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setNewBrandMode(false);
                  setNewBrandName('');
                  setNewBrandError('');
                }}
              >
                Cancel
              </Button>
            </div>
          ) : (
            <select id="p-brand" required {...field('brand')} className="w-full rounded-lg border border-line px-3 py-2.5 text-sm focus:border-brand-400 focus:outline-none">
              <option value="">Select brand</option>
              {(brands || []).map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
            </select>
          )}
          {newBrandError && <p className="mt-1 text-xs text-red-600">{newBrandError}</p>}
        </div>
        <div>
          <label htmlFor="p-category" className="mb-1.5 block text-sm font-medium text-ink">Category</label>
          <select
            id="p-category"
            required
            value={form.category}
            onChange={(e) => setForm((f) => ({ ...f, category: e.target.value, subcategory: '' }))}
            className="w-full rounded-lg border border-line px-3 py-2.5 text-sm focus:border-brand-400 focus:outline-none"
          >
            <option value="">Select category</option>
            {topLevelCategories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="p-subcategory" className="mb-1.5 block text-sm font-medium text-ink">Subcategory</label>
          <select id="p-subcategory" {...field('subcategory')} className="w-full rounded-lg border border-line px-3 py-2.5 text-sm focus:border-brand-400 focus:outline-none">
            <option value="">None</option>
            {subcategories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <TextField id="p-price" type="number" label="Price" required {...field('price')} />
        <TextField id="p-compare" type="number" label="Compare-at price" {...field('compareAtPrice')} />
        <TextField id="p-discount" type="number" label="Discount %" {...field('discount')} />
        <TextField id="p-sku" label="SKU" required {...field('sku')} />
      </div>

      {!hasVariants && (
        <div className="grid grid-cols-2 gap-3">
          <TextField id="p-stock" type="number" label="Stock" min={0} {...field('stock')} />
          <TextField id="p-threshold" type="number" label="Low stock threshold" min={0} {...field('lowStockThreshold')} />
        </div>
      )}
      {hasVariants && <TextField id="p-threshold-v" type="number" label="Low stock threshold" min={0} {...field('lowStockThreshold')} />}

      <TextField id="p-tags" label="Tags (comma separated)" {...field('tags')} />

      {isAdmin && (
        <div>
          <label htmlFor="p-seller" className="mb-1.5 block text-sm font-medium text-ink">Seller</label>
          <select id="p-seller" {...field('seller')} className="w-full rounded-lg border border-line px-3 py-2.5 text-sm focus:border-brand-400 focus:outline-none">
            <option value="">{initial ? 'Keep current seller' : 'Assign to myself (admin)'}</option>
            {sellers.map((s) => <option key={s._id} value={s._id}>{s.name} ({s.email})</option>)}
          </select>
        </div>
      )}

      <ImageListEditor label="Images" images={images} onChange={setImages} />
      <KeyValueEditor label="Attributes (e.g. material, ram)" entries={attributes} onChange={setAttributes} />
      <KeyValueEditor label="Specifications" entries={specifications} onChange={setSpecifications} keyPlaceholder="Spec name" valuePlaceholder="Spec value" />
      <VariantEditor variants={variants} onChange={setVariants} />

      <div className="flex flex-wrap gap-4">
        <label className="flex items-center gap-2 text-sm text-ink-soft">
          <input type="checkbox" checked={form.isActive} onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))} className="h-4 w-4 rounded border-line text-brand-500" />
          Active
        </label>
        {isAdmin && (
          <label className="flex items-center gap-2 text-sm text-ink-soft">
            <input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm((f) => ({ ...f, isFeatured: e.target.checked }))} className="h-4 w-4 rounded border-line text-brand-500" />
            Featured
          </label>
        )}
      </div>

      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={submitting}>{submitting ? 'Saving...' : 'Save Product'}</Button>
      </div>
    </form>
  );
}
