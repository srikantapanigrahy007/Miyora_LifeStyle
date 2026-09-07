import { Link } from 'react-router-dom';
import { Tag } from 'lucide-react';
import ImageWithFallback from '../common/ImageWithFallback';

export default function BrandCard({ brand }) {
  return (
    <Link
      to={`/brand/${brand.slug}`}
      className="group flex flex-col items-center gap-3 rounded-2xl border border-line bg-white p-6 text-center transition hover:border-brand-300 hover:shadow-sm"
    >
      <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-full bg-paper-muted">
        {brand.logo?.url ? (
          <ImageWithFallback src={brand.logo.url} alt={brand.name} className="h-full w-full object-cover" />
        ) : (
          <Tag size={22} className="text-brand-500" />
        )}
      </div>
      <span className="text-sm font-medium text-ink group-hover:text-brand-600">{brand.name}</span>
    </Link>
  );
}
