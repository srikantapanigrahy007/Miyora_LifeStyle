import { Link } from 'react-router-dom';
import { BRAND_TAGLINE, SELLER_URL } from '../../constants/config';

const columns = [
  {
    title: 'Shop',
    links: [
      { label: 'All Categories', to: '/categories' },
      { label: 'Brands', to: '/brands' },
      { label: 'All Products', to: '/products' },
    ],
  },
  {
    title: 'Account',
    links: [
      { label: 'Login', to: '/login' },
      { label: 'Create Account', to: '/register' },
      { label: 'My Account', to: '/account' },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="mt-24 border-t border-line bg-paper-muted/40">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-5">
          <div className="col-span-2 sm:col-span-2">
            <span className="font-display text-xl text-ink">MIYORA</span>
            <p className="mt-2 max-w-xs text-sm text-ink-soft">{BRAND_TAGLINE}</p>
          </div>

          {columns.map((col) => (
            <div key={col.title}>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-soft">{col.title}</p>
              <ul className="flex flex-col gap-2">
                {col.links.map((link) => (
                  <li key={link.to}>
                    <Link to={link.to} className="text-sm text-ink-soft hover:text-ink">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-soft">Sell With Us</p>
            <ul className="flex flex-col gap-2">
              <li>
                {/* The seller-panel is a separate app on its own origin — a plain
                    cross-origin link, never a react-router <Link>. */}
                <a href={`${SELLER_URL}/register`} className="text-sm text-ink-soft hover:text-ink">
                  Become a Seller
                </a>
              </li>
              <li>
                <a href={`${SELLER_URL}/login`} className="text-sm text-ink-soft hover:text-ink">
                  Seller Login
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-line pt-6 text-xs text-ink-soft/70">
          &copy; {new Date().getFullYear()} Miyora Lifestyle. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
