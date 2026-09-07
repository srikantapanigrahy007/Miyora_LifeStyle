import { useState } from 'react';
import { PlayCircle } from 'lucide-react';
import ImageWithFallback from '../common/ImageWithFallback';
import { cn } from '../../utils/cn';

export default function ProductGallery({ images = [], videos = [] }) {
  const media = [
    ...images.map((i) => ({ type: 'image', url: i.url })),
    ...videos.map((v) => ({ type: 'video', url: v.url })),
  ];
  const [activeIndex, setActiveIndex] = useState(0);
  const active = media[activeIndex] || media[0];

  if (media.length === 0) {
    return <div className="aspect-square w-full rounded-2xl bg-paper-muted" />;
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="aspect-square w-full overflow-hidden rounded-2xl bg-paper-muted">
        {active.type === 'video' ? (
          // eslint-disable-next-line jsx-a11y/media-has-caption
          <video src={active.url} controls className="h-full w-full object-cover" />
        ) : (
          <ImageWithFallback src={active.url} alt="Product" className="h-full w-full object-cover" />
        )}
      </div>

      {media.length > 1 && (
        <div className="flex gap-2 overflow-x-auto">
          {media.map((item, i) => (
            <button
              key={`${item.url}-${i}`}
              type="button"
              onClick={() => setActiveIndex(i)}
              className={cn(
                'flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border-2 bg-paper-muted',
                i === activeIndex ? 'border-brand-500' : 'border-transparent'
              )}
            >
              {item.type === 'video' ? (
                <PlayCircle size={20} className="text-ink-soft" />
              ) : (
                <ImageWithFallback src={item.url} alt="" className="h-full w-full object-cover" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
