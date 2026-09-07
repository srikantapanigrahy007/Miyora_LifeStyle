import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useProducts } from '../../hooks/useProducts';
import ProductGrid from '../product/ProductGrid';

export default function HomeProductSection({ title, subtitle, queryParams, viewAllLink }) {
  const { data, isLoading, isError, refetch } = useProducts({ limit: 8, ...queryParams });
  const products = data?.products;

  if (!isLoading && !isError && (!products || products.length === 0)) return null;

  return (
    <section className="mt-16">
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h2 className="font-display text-2xl text-ink">{title}</h2>
          {subtitle && <p className="mt-1 text-sm text-ink-soft">{subtitle}</p>}
        </div>
        {viewAllLink && (
          <Link
            to={viewAllLink}
            className="flex shrink-0 items-center gap-1 text-sm font-medium text-brand-600 hover:underline"
          >
            View all <ArrowRight size={14} />
          </Link>
        )}
      </div>
      <ProductGrid products={products} isLoading={isLoading} isError={isError} onRetry={refetch} />
    </section>
  );
}
