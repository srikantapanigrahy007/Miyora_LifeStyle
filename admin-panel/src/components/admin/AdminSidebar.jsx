import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Store,
  UserCheck,
  FolderTree,
  Tag,
  Package,
  Boxes,
  ClipboardList,
  Star,
} from 'lucide-react';
import { useSellerApplications } from '../../hooks/useAdminUsers';
import { cn } from '../../utils/cn';

// Paths are rooted at "/" — this app's own router IS the admin panel now, there's
// no "/admin" prefix to nest under.
const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/users', label: 'Users', icon: Users },
  { to: '/sellers', label: 'Sellers', icon: Store },
  { to: '/seller-applications', label: 'Seller Applications', icon: UserCheck },
  { to: '/categories', label: 'Categories', icon: FolderTree },
  { to: '/brands', label: 'Brands', icon: Tag },
  { to: '/products', label: 'Products', icon: Package },
  { to: '/inventory', label: 'Inventory', icon: Boxes },
  { to: '/orders', label: 'Orders', icon: ClipboardList },
  { to: '/reviews', label: 'Reviews', icon: Star },
];

export default function AdminSidebar({ onNavigate }) {
  // Polled so a newly submitted seller application shows up as a badge without a
  // manual refresh — there's no email/push infrastructure in this app, so this is
  // the honest equivalent of a "notification" for a pending application.
  const { data } = useSellerApplications({ status: 'PENDING', limit: 1 }, { refetchInterval: 30 * 1000 });
  const pendingCount = data?.pagination?.total || 0;

  return (
    <nav className="flex flex-col gap-1 px-3" aria-label="Admin navigation">
      {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors',
              isActive ? 'bg-brand-500 text-white' : 'text-paper/70 hover:bg-white/10 hover:text-paper'
            )
          }
        >
          <Icon size={18} />
          <span className="flex-1">{label}</span>
          {to === '/seller-applications' && pendingCount > 0 && (
            <span
              className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-semibold text-white"
              aria-label={`${pendingCount} pending seller application${pendingCount === 1 ? '' : 's'}`}
            >
              {pendingCount > 99 ? '99+' : pendingCount}
            </span>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
