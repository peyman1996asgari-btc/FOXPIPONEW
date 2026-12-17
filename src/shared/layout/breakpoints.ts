export const SIZE_CLASSES = ['compact', 'medium', 'expanded', 'large', 'xlarge'] as const;
export type SizeClass = (typeof SIZE_CLASSES)[number];

/**
 * Minimum viewport width (px) of every size class.
 * These numbers are copied into the CSS media queries (768, 1024, 1440, 1920); change both together.
 */
export const BREAKPOINTS: Record<SizeClass, number> = {
  compact: 0,
  medium: 768,
  expanded: 1024,
  large: 1440,
  xlarge: 1920,
};

export function sizeClassFor(width: number): SizeClass {
  if (width >= BREAKPOINTS.xlarge) return 'xlarge';
  if (width >= BREAKPOINTS.large) return 'large';
  if (width >= BREAKPOINTS.expanded) return 'expanded';
  if (width >= BREAKPOINTS.medium) return 'medium';
  return 'compact';
}
