import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { useProducts } from '../../hooks/useProducts';
import ImageWithFallback from '../common/ImageWithFallback';
import { formatCurrency } from '../../utils/formatCurrency';

export default function SearchBar({ onNavigate, autoFocus = false }) {
  const [term, setTerm] = useState('');
  const [debounced, setDebounced] = useState('');
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const id = setTimeout(() => setDebounced(term.trim()), 300);
    return () => clearTimeout(id);
  }, [term]);

  const searchActive = debounced.length >= 2;
  const { data } = useProducts({ search: debounced, limit: 5 }, { enabled: searchActive });
  const suggestions = searchActive ? data?.products : undefined;

  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  function goToSearch(e) {
    e?.preventDefault();
    if (!term.trim()) return;
    setOpen(false);
    navigate(`/search?q=${encodeURIComponent(term.trim())}`);
    onNavigate?.();
  }

  return (
    <div ref={containerRef} className="relative w-full">
      <form onSubmit={goToSearch} className="relative">
        <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-soft/60" />
        <input
          type="search"
          value={term}
          autoFocus={autoFocus}
          onChange={(e) => {
            setTerm(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder="Search for products, brands and more"
          className="w-full rounded-full border border-line bg-paper-muted/60 py-2.5 pl-10 pr-9 text-sm text-ink placeholder:text-ink-soft/60 focus:border-brand-400 focus:bg-white focus:outline-none"
        />
        {term && (
          <button
            type="button"
            onClick={() => setTerm('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft/60 hover:text-ink"
            aria-label="Clear search"
          >
            <X size={16} />
          </button>
        )}
      </form>

      {open && suggestions && suggestions.length > 0 && (
        <div className="absolute z-30 mt-2 w-full overflow-hidden rounded-2xl border border-line bg-white shadow-lg">
          {suggestions.map((product) => (
            <button
              key={product._id}
              type="button"
              onClick={() => {
                setOpen(false);
                setTerm('');
                navigate(`/products/${product.slug}`);
                onNavigate?.();
              }}
              className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-paper-muted"
            >
              <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-paper-muted">
                <ImageWithFallback
                  src={product.images?.[0]?.url}
                  alt={product.name}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm text-ink">{product.name}</p>
                <p className="text-xs text-ink-soft">{formatCurrency(product.price)}</p>
              </div>
            </button>
          ))}
          <button
            type="button"
            onClick={goToSearch}
            className="w-full border-t border-line px-4 py-2.5 text-left text-sm font-medium text-brand-600 hover:bg-paper-muted"
          >
            See all results for &ldquo;{term}&rdquo;
          </button>
        </div>
      )}
    </div>
  );
}
