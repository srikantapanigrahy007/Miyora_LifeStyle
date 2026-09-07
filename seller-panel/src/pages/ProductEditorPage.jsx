import { useParams, useNavigate } from 'react-router-dom';
import ProductForm from '../components/ProductForm';
import ErrorState from '../components/common/ErrorState';
import { FullPageSpinner } from '../components/common/Spinner';
import { useSellerProduct, useCreateSellerProduct, useUpdateSellerProduct } from '../hooks/useSellerProducts';

export default function ProductEditorPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const { data: product, isLoading, isError, refetch } = useSellerProduct(id);
  const createProduct = useCreateSellerProduct();
  const updateProduct = useUpdateSellerProduct();

  const activeMutation = isEdit ? updateProduct : createProduct;

  function handleSubmit(payload) {
    if (isEdit) {
      updateProduct.mutate({ id, ...payload }, { onSuccess: () => navigate('/products') });
    } else {
      createProduct.mutate(payload, { onSuccess: () => navigate('/products') });
    }
  }

  if (isEdit && isLoading) return <FullPageSpinner />;
  if (isEdit && (isError || !product)) {
    return (
      <ErrorState title="Product not found" message="This product doesn't exist or isn't yours." onRetry={refetch} />
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-display mb-6 text-2xl text-ink">{isEdit ? 'Edit Product' : 'Add Product'}</h1>
      <div className="rounded-2xl border border-line bg-white p-6">
        <ProductForm
          isAdmin={false}
          initial={isEdit ? product : null}
          onSubmit={handleSubmit}
          onCancel={() => navigate('/products')}
          submitting={activeMutation.isPending}
          error={activeMutation.error?.response?.data?.message}
        />
      </div>
    </div>
  );
}
