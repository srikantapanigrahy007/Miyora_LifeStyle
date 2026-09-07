import { useProducts } from '../../hooks/useProducts';
import ProductGrid from './ProductGrid';

export default function RelatedProducts({ categoryId, excludeProductId }) {
  const { data, isLoading, isError } = useProducts({ category: categoryId, limit: 4 });
  const products = data?.products?.filter((p) => p._id !== excludeProductId);

  if (!categoryId) return null;
  if (!isLoading && !isError && (!products || products.length === 0)) return null;

  return (
    <section className="mt-16">
      <h2 className="font-display mb-6 text-2xl text-ink">You may also like</h2>
      <ProductGrid products={products} isLoading={isLoading} isError={isError} />
    </section>
  );
}
