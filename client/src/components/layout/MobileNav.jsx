import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { X, User, LogOut, ShoppingBag, Heart, Package } from 'lucide-react';
import SearchBar from './SearchBar';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../hooks/useCart';
import { useWishlist } from '../../hooks/useWishlist';
import { cn } from '../../utils/cn';

const DRAWER_ID = 'mobile-nav-drawer';

export default function MobileNav({ open, onClose, categories = [] }) {
  const { isAuthenticated, user, logout } = useAuth();
  const { data: cart } = useCart();
  const { data: wishlist } = useWishlist();
  const cartCount = cart?.itemCount || 0;
  const wishlistCount = wishlist?.length || 0;

  // Body scroll lock + Escape-to-close while the drawer is open. Both are torn
  // down on close/unmount so they never leak into the rest of the app.
  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  return createPortal(
    <>
      <div
        className={cn(
          'fixed inset-0 z-40 bg-ink/40 transition-opacity duration-200 lg:hidden',
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        )}
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        id={DRAWER_ID}
        role="dialog"
        aria-modal="true"
        aria-label="Mobile navigation"
        inert={!open}
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex h-dvh w-full max-w-[min(360px,90vw)] flex-col overflow-hidden bg-paper shadow-xl transition-transform duration-200 lg:hidden',
          open ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-line px-5 py-4">
          <span className="font-display text-lg text-ink">MIYORA</span>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-paper-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500"
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {isAuthenticated ? (
            <Link
              to="/account"
              onClick={onClose}
              className="mb-4 flex items-center gap-3 rounded-xl bg-paper-muted p-3 hover:bg-paper-muted/70"
            >
              <User size={18} className="shrink-0 text-brand-500" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink">{user?.name}</p>
                <p className="truncate text-xs text-ink-soft">{user?.email}</p>
              </div>
            </Link>
          ) : (
            <Link
              to="/login"
              onClick={onClose}
              className="mb-4 flex min-h-11 items-center justify-center rounded-xl bg-ink px-4 py-2.5 text-center text-sm font-medium text-white"
            >
              Login / Register
            </Link>
          )}

          <div className="mb-4">
            <SearchBar onNavigate={onClose} />
          </div>

          <nav className="flex flex-col" aria-label="Primary">
            <Link
              to="/cart"
              onClick={onClose}
              className="flex min-h-11 items-center justify-between rounded-lg px-3 text-sm text-ink hover:bg-paper-muted"
            >
              <span className="flex items-center gap-2">
                <ShoppingBag size={18} /> Cart
              </span>
              {cartCount > 0 && <span className="text-xs font-semibold text-brand-600">{cartCount}</span>}
            </Link>
            <Link
              to="/wishlist"
              onClick={onClose}
              className="flex min-h-11 items-center justify-between rounded-lg px-3 text-sm text-ink hover:bg-paper-muted"
            >
              <span className="flex items-center gap-2">
                <Heart size={18} /> Wishlist
              </span>
              {wishlistCount > 0 && <span className="text-xs font-semibold text-brand-600">{wishlistCount}</span>}
            </Link>
            <Link
              to="/orders"
              onClick={onClose}
              className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm text-ink hover:bg-paper-muted"
            >
              <Package size={18} /> My Orders
            </Link>
            <div className="my-2 h-px bg-line" />
            <Link
              to="/"
              onClick={onClose}
              className="flex min-h-11 items-center rounded-lg px-3 text-sm text-ink hover:bg-paper-muted"
            >
              Home
            </Link>
            <p className="mb-1 mt-3 px-3 text-xs font-semibold uppercase tracking-wide text-ink-soft">
              Shop by category
            </p>
            <Link
              to="/categories"
              onClick={onClose}
              className="flex min-h-11 items-center rounded-lg px-3 text-sm text-ink hover:bg-paper-muted"
            >
              All Categories
            </Link>
            {categories.map((category) => (
              <Link
                key={category._id}
                to={`/category/${category.slug}`}
                onClick={onClose}
                className="flex min-h-11 items-center rounded-lg px-3 text-sm text-ink hover:bg-paper-muted"
              >
                {category.name}
              </Link>
            ))}
            <Link
              to="/products"
              onClick={onClose}
              className="mt-2 flex min-h-11 items-center rounded-lg px-3 text-sm text-ink hover:bg-paper-muted"
            >
              Products
            </Link>
            <Link
              to="/brands"
              onClick={onClose}
              className="flex min-h-11 items-center rounded-lg px-3 text-sm text-ink hover:bg-paper-muted"
            >
              Brands
            </Link>
          </nav>
        </div>

        {isAuthenticated && (
          <div className="shrink-0 border-t border-line px-5 py-4">
            <button
              type="button"
              onClick={() => {
                onClose();
                logout();
              }}
              className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-sm font-medium text-ink hover:bg-paper-muted"
            >
              <LogOut size={16} /> Logout
            </button>
          </div>
        )}
      </div>
    </>,
    document.body
  );
}

export { DRAWER_ID };
