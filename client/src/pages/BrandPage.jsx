import { useParams } from 'react-router-dom';
import { useBrand } from '../hooks/useBrands';
import ProductListing from '../components/product/ProductListing';
import { FullPageSpinner } from '../components/common/Spinner';
import ErrorState from '../components/common/ErrorState';
import ImageWithFallback from '../components/common/ImageWithFallback';

export default function BrandPage() {
  const { slug } = useParams();
  const { data: brand, isLoading, isError, refetch } = useBrand(slug);

  if (isLoading) return <FullPageSpinner />;
  if (isError || !brand) {
    return <ErrorState title="Brand not found" message="This brand may have moved or no longer exists." onRetry={refetch} />;
  }

  return (
    <div>
      <div className="mb-8 flex items-center gap-4">
        {brand.logo?.url && (
          <div className="h-16 w-16 overflow-hidden rounded-full bg-paper-muted">
            <ImageWithFallback src={brand.logo.url} alt={brand.name} className="h-full w-full object-cover" />
          </div>
        )}
        <div>
          <h1 className="font-display text-2xl text-ink sm:text-3xl">{brand.name}</h1>
          {brand.description && <p className="mt-1 max-w-2xl text-sm text-ink-soft">{brand.description}</p>}
        </div>
      </div>

      <ProductListing
        baseFilters={{ brand: brand._id }}
        hiddenFilterKeys={['brand']}
        emptyMessage="No products from this brand yet."
      />
    </div>
  );
}
