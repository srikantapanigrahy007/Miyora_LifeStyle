// Tiny classnames joiner — avoids pulling in `clsx` for something this small.
export function cn(...values) {
  return values.filter(Boolean).join(' ');
}
