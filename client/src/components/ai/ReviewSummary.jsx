import { useQuery } from '@tanstack/react-query';
import { Sparkles } from 'lucide-react';
import { getReviewSummary } from '../../services/ai.service';
import { queryKeys } from '../../constants/queryKeys';

const MIN_REVIEWS = 3;

export default function ReviewSummary({ product }) {
  const hasEnoughReviews = (product.reviewCount || 0) >= MIN_REVIEWS;
  const { data: summary } = useQuery({
    queryKey: queryKeys.reviewSummary(product._id, product.reviewCount),
    queryFn: () => getReviewSummary(product._id),
    enabled: hasEnoughReviews,
    retry: false,
    staleTime: 10 * 60 * 1000,
  });

  if (!hasEnoughReviews || !summary) return null;

  return (
    <section className="mt-12 rounded-2xl border border-brand-200 bg-brand-50/60 p-5">
      <p className="flex items-center gap-2 text-sm font-semibold text-ink">
        <Sparkles size={16} className="text-brand-500" />
        AI summary of reviews
      </p>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">{summary}</p>
      <p className="mt-2 text-xs text-ink-soft/80">Generated from approved customer reviews. It may not be perfect.</p>
    </section>
  );
}
