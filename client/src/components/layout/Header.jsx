import { useEffect, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, User, ChevronDown, Heart, ShoppingBag } from 'lucide-react';
import SearchBar from './SearchBar';
import MobileNav, { DRAWER_ID } from './MobileNav';
import CountBadge from '../common/CountBadge';
import { useCategories } from '../../hooks/useCategories';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../hooks/useCart';
import { useWishlist } from '../../hooks/useWishlist';
import { cn } from '../../utils/cn';

export default function Header() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountButtonRef = useRef(null);
  const accountMenuRef = useRef(null);
  const { data: categories } = useCategories();
  const { user, isAuthenticated, logout } = useAuth();
  const { data: cart } = useCart();
  const { data: wishlist } = useWishlist();
  const cartCount = cart?.itemCount || 0;
  const wishlistCount = wishlist?.length || 0;

  const topCategories = (categories || []).filter((c) => !c.parentCategory).slice(0, 6);

  // Click-outside + Escape close — mirrors the exact patterns SearchBar (click-
  // outside) and MobileNav (Escape) already use elsewhere in this same layout,
  // replacing the previous onMouseLeave-only behavior, which never worked on touch
  // and could close the menu mid-click if the pointer path drifted off the
  // dropdown's box on the way to a menu item.
  useEffect(() => {
    if (!accountOpen) return undefined;

    function handleClickOutside(e) {
      if (
        !accountButtonRef.current?.contains(e.target) &&
        !accountMenuRef.current?.contains(e.target)
      ) {
        setAccountOpen(false);
      }
    }
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setAccountOpen(false);
        accountButtonRef.current?.focus();
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [accountOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur">
      {/* Carries the SAME max-w-7xl/mx-auto/px-N constraint row 1's content used to
          apply to itself, moved up one level — so an absolutely positioned child
          of THIS wrapper (the account dropdown below) can use plain `right-0` and
          still land flush with the button's own edge at every viewport width,
          including ≥1280px where mx-auto centering leaves extra space `right-N`
          alone can't account for. It also wraps the mobile-only search row below,
          so `top-full` anchors to the bottom of whichever rows are actually
          rendered: both on mobile, just the icon row on desktop (the search row is
          `md:hidden` — display:none, contributing no height there), which
          reproduces the original desktop position unchanged. */}
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3 py-3">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink hover:bg-paper-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 lg:hidden"
            aria-label="Open menu"
            aria-expanded={mobileNavOpen}
            aria-controls={DRAWER_ID}
          >
            <Menu size={22} />
          </button>

          <Link to="/" className="flex shrink-0 flex-col leading-none">
            <span className="font-display text-xl tracking-wide text-ink">MIYORA</span>
            <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-brand-500">Lifestyle</span>
          </Link>

          <div className="hidden min-w-0 flex-1 md:block">
            <SearchBar />
          </div>

          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
            <Link
              to="/wishlist"
              className="relative hidden h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-paper-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 sm:flex"
              aria-label="Wishlist"
            >
              <Heart size={20} />
              <CountBadge count={wishlistCount} />
            </Link>
            <Link
              to="/cart"
              className="relative flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-paper-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500"
              aria-label="Cart"
            >
              <ShoppingBag size={20} />
              <CountBadge count={cartCount} />
            </Link>
            {isAuthenticated ? (
              <button
                ref={accountButtonRef}
                type="button"
                onClick={() => setAccountOpen((v) => !v)}
                aria-label="Account menu"
                aria-haspopup="menu"
                aria-expanded={accountOpen}
                className="flex h-11 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-ink hover:bg-paper-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500"
              >
                <User size={18} />
                <span className="hidden sm:inline">{user?.name?.split(' ')[0]}</span>
                <ChevronDown size={14} className="hidden sm:inline" />
              </button>
            ) : (
              <Link
                to="/login"
                className="flex h-11 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-ink hover:bg-paper-muted"
              >
                <User size={18} />
                <span className="hidden sm:inline">Login</span>
              </Link>
            )}
          </div>
        </div>

        {/* Negative margins cancel the wrapper's own px-4/sm:px-6 padding just for
            this row's outer edge, so the border/background still spans edge-to-edge
            exactly as before — the inner div then re-applies the same px-4/sm:px-6
            inset the SearchBar always had. Only sm: needs a match (not lg:): this
            row is already display:none by the time lg: (1024px) is reached. */}
        <div className="-mx-4 border-t border-line/70 sm:-mx-6 md:hidden">
          <div className="mx-auto max-w-7xl px-4 py-2 sm:px-6">
            <SearchBar />
          </div>
        </div>

        {isAuthenticated && accountOpen && (
          <div
            ref={accountMenuRef}
            role="menu"
            aria-label="Account"
            className="absolute right-0 top-full z-30 mt-2 w-48 max-w-[calc(100vw-24px)] rounded-xl border border-line bg-white py-1 shadow-lg"
          >
            <Link
              role="menuitem"
              to="/account"
              onClick={() => setAccountOpen(false)}
              className="block px-4 py-2 text-sm text-ink hover:bg-paper-muted"
            >
              My Account
            </Link>
            <Link
              role="menuitem"
              to="/orders"
              onClick={() => setAccountOpen(false)}
              className="block px-4 py-2 text-sm text-ink hover:bg-paper-muted"
            >
              My Orders
            </Link>
            <button
              role="menuitem"
              type="button"
              onClick={() => {
                setAccountOpen(false);
                logout();
              }}
              className="block w-full px-4 py-2 text-left text-sm text-ink hover:bg-paper-muted"
            >
              Logout
            </button>
          </div>
        )}
      </div>

      <nav className="hidden border-t border-line/70 lg:block" aria-label="Primary">
        <div className="mx-auto flex max-w-7xl items-center gap-6 overflow-x-auto px-4 py-2.5 sm:px-6 lg:px-8">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              cn('shrink-0 text-sm text-ink-soft hover:text-ink', isActive && 'font-medium text-brand-600')
            }
          >
            Home
          </NavLink>
          <NavLink
            to="/categories"
            className={({ isActive }) =>
              cn('shrink-0 text-sm font-medium text-ink-soft hover:text-ink', isActive && 'text-brand-600')
            }
          >
            All Categories
          </NavLink>
          {topCategories.map((category) => (
            <NavLink
              key={category._id}
              to={`/category/${category.slug}`}
              className={({ isActive }) =>
                cn('shrink-0 text-sm text-ink-soft hover:text-ink', isActive && 'font-medium text-brand-600')
              }
            >
              {category.name}
            </NavLink>
          ))}
          <NavLink
            to="/products"
            className={({ isActive }) =>
              cn('shrink-0 text-sm text-ink-soft hover:text-ink', isActive && 'font-medium text-brand-600')
            }
          >
            Products
          </NavLink>
          <NavLink
            to="/brands"
            className={({ isActive }) =>
              cn('shrink-0 text-sm text-ink-soft hover:text-ink', isActive && 'font-medium text-brand-600')
            }
          >
            Brands
          </NavLink>
        </div>
      </nav>

      <MobileNav open={mobileNavOpen} onClose={() => setMobileNavOpen(false)} categories={topCategories} />
    </header>
  );
}
