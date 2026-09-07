import {
  Shirt,
  UserRound,
  User,
  Baby,
  Gem,
  Footprints,
  Cpu,
  Smartphone,
  Headphones,
  Watch,
  Home,
  Lamp,
  Sofa,
  UtensilsCrossed,
  Archive,
  Sparkles,
  Droplet,
  Scissors,
  HeartPulse,
  Flame,
  Dumbbell,
  LayoutGrid,
} from 'lucide-react';

// A category with no uploaded image (see admin category management) falls back to
// one of these, keyed by slug — every seeded category gets its own icon instead of
// all of them collapsing to the same generic placeholder. A category not listed
// here (e.g. a brand-new one an admin just created, before uploading an image)
// falls back to LayoutGrid.
export const DEFAULT_CATEGORY_ICON = LayoutGrid;

export const CATEGORY_ICONS = {
  fashion: Shirt,
  'fashion-men': UserRound,
  'fashion-women': User,
  'fashion-kids': Baby,
  'fashion-accessories': Gem,
  footwear: Footprints,
  electronics: Cpu,
  'electronics-mobile-accessories': Smartphone,
  'electronics-audio': Headphones,
  'electronics-wearables': Watch,
  'home-living': Home,
  'home-decor': Lamp,
  furniture: Sofa,
  'kitchen-dining': UtensilsCrossed,
  storage: Archive,
  'beauty-personal-care': Sparkles,
  skincare: Droplet,
  haircare: Scissors,
  'fitness-wellness': HeartPulse,
  activewear: Flame,
  'gym-equipment': Dumbbell,
};
