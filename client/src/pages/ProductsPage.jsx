import ProductListing from '../components/product/ProductListing';

export default function ProductsPage() {
  return (
    <div>
      <h1 className="font-display mb-6 text-2xl text-ink sm:text-3xl">All Products</h1>
      <ProductListing />
    </div>
  );
}
