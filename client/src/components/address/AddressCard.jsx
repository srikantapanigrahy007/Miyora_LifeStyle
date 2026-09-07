import { Pencil, Trash2 } from 'lucide-react';
import { cn } from '../../utils/cn';

export default function AddressCard({ address, selected, onSelect, onEdit, onDelete, deleting }) {
  const selectable = Boolean(onSelect);
  const Wrapper = selectable ? 'label' : 'div';

  return (
    <Wrapper
      className={cn(
        'flex items-start gap-3 rounded-2xl border p-4 transition',
        selectable && 'cursor-pointer',
        selected ? 'border-ink bg-paper-muted/60' : 'border-line bg-white hover:border-ink/40'
      )}
    >
      {selectable && (
        <input
          type="radio"
          name="shipping-address"
          checked={selected}
          onChange={() => onSelect(address._id)}
          className="mt-1 h-4 w-4 shrink-0 text-brand-500 focus:ring-brand-400"
        />
      )}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-medium text-ink">{address.fullName}</p>
          {address.isDefault && (
            <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-600">
              Default
            </span>
          )}
        </div>
        <p className="mt-1 text-sm text-ink-soft">
          {address.line1}
          {address.line2 ? `, ${address.line2}` : ''}, {address.city}, {address.state} {address.postalCode}
        </p>
        <p className="text-sm text-ink-soft">Phone: {address.phone}</p>

        {(onEdit || onDelete) && (
          <div className="mt-2 flex items-center gap-3">
            {onEdit && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  onEdit(address);
                }}
                className="flex items-center gap-1 text-xs font-medium text-ink-soft hover:text-ink"
              >
                <Pencil size={12} /> Edit
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  onDelete(address._id);
                }}
                disabled={deleting}
                className="flex items-center gap-1 text-xs font-medium text-ink-soft hover:text-red-600 disabled:opacity-50"
              >
                <Trash2 size={12} /> Remove
              </button>
            )}
          </div>
        )}
      </div>
    </Wrapper>
  );
}
