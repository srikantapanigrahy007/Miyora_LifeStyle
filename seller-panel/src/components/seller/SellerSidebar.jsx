import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Package, PlusCircle, Boxes, ClipboardList, Star } from 'lucide-react';
import { cn } from '../../utils/cn';

// Paths are rooted at "/" — this app's own router IS the seller panel now, there's
// no "/seller" prefix to nest under.
const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/products', label: 'My Products', icon: Package, end: true },
  { to: '/products/new', label: 'Add Product', icon: PlusCircle },
  { to: '/inventory', label: 'Inventory', icon: Boxes },
  { to: '/orders', label: 'Orders', icon: ClipboardList },
  { to: '/reviews', label: 'Reviews', icon: Star },
];

export default function SellerSidebar({ onNavigate }) {
  return (
    <nav className="flex flex-col gap-1 px-3" aria-label="Seller navigation">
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
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
