import { pickDesign } from '@/core/site/config';
import type { ClockDesign, TimelineDesign } from '@/core/site/config';
import { useSiteSettings } from '@/core/site/settings';
import { useSettings } from '../logic/settings';

/** Which clock and timeline to draw: the person's choice among those the admins offer. */
export function useDesigns(): { clock: ClockDesign; timeline: TimelineDesign } {
  const { config, clockStyle } = useSiteSettings();
  const mine = useSettings();
  // "modern" is the older admin switch for the digital clock.
  const fallback = config.clock === 'classic' && clockStyle === 'modern' ? 'digital' : config.clock;
  return {
    clock: pickDesign(mine.clock, fallback, config.clocks),
    timeline: pickDesign(mine.timeline, config.timeline, config.timelines),
  };
}
