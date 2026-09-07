import { Link } from 'react-router-dom';

// Frontend-only curated entry points, deliberately not a backend "Collections"
// module (out of scope for this phase) — each tile links to a real, working
// filtered listing driven by the existing product/category APIs.
const collections = [
  { title: 'Under ₹999', to: '/products?maxPrice=999', tone: 'bg-brand-100' },
  { title: 'Fashion Edit', to: '/category/fashion', tone: 'bg-paper-muted' },
  { title: 'Home Refresh', to: '/category/home-living', tone: 'bg-brand-50' },
  { title: 'Gym Essentials', to: '/category/fitness-wellness', tone: 'bg-paper-muted' },
];

export default function CollectionsGrid() {
  return (
    <section className="mt-16">
      <h2 className="font-display mb-6 text-2xl text-ink">Lifestyle Collections</h2>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {collections.map((c) => (
          <Link
            key={c.title}
            to={c.to}
            className={`font-display flex h-32 items-end rounded-2xl p-5 text-lg text-ink transition hover:opacity-90 ${c.tone}`}
          >
            {c.title}
          </Link>
        ))}
      </div>
    </section>
  );
}
