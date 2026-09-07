import { cn } from '../../utils/cn';

export default function VariantSelector({ variants, selected, onSelect }) {
  const attributeKeys = Array.from(new Set(variants.flatMap((v) => Object.keys(v.attributes || {}))));

  return (
    <div className="flex flex-col gap-4">
      {attributeKeys.map((key) => {
        const values = Array.from(new Set(variants.map((v) => v.attributes?.[key]).filter(Boolean)));

        return (
          <div key={key}>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-soft capitalize">{key}</p>
            <div className="flex flex-wrap gap-2">
              {values.map((value) => {
                const isSelected = selected[key] === value;
                const available = variants.some(
                  (v) =>
                    v.attributes?.[key] === value &&
                    v.stock > 0 &&
                    Object.entries(selected).every(([k, val]) => k === key || !val || v.attributes?.[k] === val)
                );

                return (
                  <button
                    key={value}
                    type="button"
                    disabled={!available}
                    onClick={() => onSelect(key, value)}
                    className={cn(
                      'rounded-full border px-4 py-1.5 text-sm transition',
                      isSelected ? 'border-ink bg-ink text-white' : 'border-line text-ink hover:border-ink',
                      !available && 'cursor-not-allowed opacity-30 line-through'
                    )}
                  >
                    {value}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
