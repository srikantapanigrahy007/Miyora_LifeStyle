import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import Button from '../components/common/Button';

export default function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-24 text-center">
      <Compass size={40} className="text-brand-500" />
      <h1 className="font-display text-3xl text-ink">Page not found</h1>
      <p className="max-w-sm text-sm text-ink-soft">
        The page you're looking for doesn't exist or may have moved.
      </p>
      <Button as={Link} to="/">
        Back to home
      </Button>
    </div>
  );
}
