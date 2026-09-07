import { Link } from 'react-router-dom';
import ImageWithFallback from '../common/ImageWithFallback';
import { CATEGORY_ICONS, DEFAULT_CATEGORY_ICON } from '../../constants/categoryIcons';

export default function CategoryCard({ category }) {
  const Icon = CATEGORY_ICONS[category.slug] || DEFAULT_CATEGORY_ICON;

  return (
    <Link
      to={`/category/${category.slug}`}
      className="group flex flex-col items-center gap-3 rounded-2xl border border-line bg-white p-4 text-center transition hover:border-brand-300 hover:shadow-sm"
    >
      <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-paper-muted">
        {category.image?.url ? (
          <ImageWithFallback src={category.image.url} alt={category.name} className="h-full w-full object-cover" />
        ) : (
          <Icon size={24} className="text-brand-500" />
        )}
      </div>
      <span className="text-sm font-medium text-ink group-hover:text-brand-600">{category.name}</span>
    </Link>
  );
}
