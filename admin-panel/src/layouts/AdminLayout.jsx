import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import { Menu, X, LogOut, ShieldCheck, ChevronDown, User } from 'lucide-react';
import AdminSidebar from '../components/admin/AdminSidebar';
import { useAuth } from '../hooks/useAuth';
import { cn } from '../utils/cn';
import { CUSTOMER_URL } from '../constants/config';

function MobileDrawer({ open, onClose }) {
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

  // Portaled to <body> so it's never a descendant of a backdrop-blur/transformed
  // ancestor — see MobileNav.jsx for the exact bug this pattern avoids.
  return createPortal(
    <>
      <div
        className={cn(
          'fixed inset-0 z-40 bg-ink/50 transition-opacity duration-200 lg:hidden',
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        )}
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Admin navigation"
        inert={!open}
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex h-dvh w-72 max-w-[85vw] flex-col overflow-y-auto bg-ink py-4 shadow-xl transition-transform duration-200 lg:hidden',
          open ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="mb-4 flex items-center justify-between px-4">
          <span className="font-display text-lg text-paper">Miyora Admin</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="flex h-11 w-11 items-center justify-center rounded-full text-paper/70 hover:bg-white/10 hover:text-paper"
          >
            <X size={20} />
          </button>
        </div>
        <AdminSidebar onNavigate={onClose} />
      </div>
    </>,
    document.body
  );
}

function ProfileMenu({ user, onLogout }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    function handleKeyDown(e) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex h-11 items-center gap-2 rounded-full px-2 text-sm font-medium text-ink hover:bg-paper-muted sm:px-3"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-50 text-brand-600">
          <User size={16} />
        </span>
        <span className="hidden text-left sm:block">
          <span className="block max-w-[140px] truncate text-sm leading-tight text-ink">{user?.name}</span>
          <span className="block text-xs leading-tight text-ink-soft">Administrator</span>
        </span>
        <ChevronDown size={14} className="hidden text-ink-soft sm:block" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-52 rounded-xl border border-line bg-white py-1 shadow-lg"
        >
          <div className="border-b border-line px-4 py-2.5 sm:hidden">
            <p className="truncate text-sm font-medium text-ink">{user?.name}</p>
            <p className="truncate text-xs text-ink-soft">{user?.email}</p>
          </div>
          <a
            href={CUSTOMER_URL}
            className="block px-4 py-2.5 text-sm text-ink hover:bg-paper-muted"
          >
            View storefront
          </a>
          <button
            type="button"
            role="menuitem"
            onClick={onLogout}
            className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-ink hover:bg-paper-muted"
          >
            <LogOut size={14} /> Logout
          </button>
        </div>
      )}
    </div>
  );
}

export default function AdminLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen bg-paper-muted">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-ink py-6 lg:flex">
        <Link to="/" className="mb-6 flex items-center gap-2 px-6">
          <ShieldCheck size={20} className="text-brand-400" />
          <span className="font-display text-lg text-paper">Miyora Admin</span>
        </Link>
        <div className="flex-1 overflow-y-auto">
          <AdminSidebar />
        </div>
      </aside>

      <MobileDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-white px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            className="flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-paper-muted lg:hidden"
          >
            <Menu size={20} />
          </button>
          <div className="min-w-0 flex-1" />
          <ProfileMenu user={user} onLogout={handleLogout} />
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
