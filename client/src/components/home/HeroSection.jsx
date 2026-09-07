import { Link } from 'react-router-dom';
import Button from '../common/Button';
import { BRAND_TAGLINE } from '../../constants/config';

export default function HeroSection() {
  return (
    <section className="relative overflow-hidden rounded-3xl bg-ink">
      <img
        src="https://picsum.photos/seed/miyora-hero/1600/700"
        alt=""
        className="absolute inset-0 h-full w-full object-cover opacity-40"
      />
      <div className="relative flex flex-col items-start gap-4 px-6 py-16 sm:px-12 sm:py-24">
        <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium uppercase tracking-wide text-white">
          New Season
        </span>
        <h1 className="font-display max-w-lg text-3xl text-white sm:text-5xl">{BRAND_TAGLINE}</h1>
        <p className="max-w-md text-sm text-white/80 sm:text-base">
          Discover fashion, home, tech, and wellness essentials curated for the way you actually live.
        </p>
        <div className="mt-2 flex flex-wrap gap-3">
          <Button as={Link} to="/products" size="lg">
            Shop Now
          </Button>
          <Button
            as={Link}
            to="/categories"
            size="lg"
            variant="outline"
            className="border-white/40 text-white hover:border-white"
          >
            Explore Categories
          </Button>
        </div>
      </div>
    </section>
  );
}
