import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { cx } from '@/shared/ui';
import { LONG_PRESS_MS, PIXELS_PER_SECOND, RESUME_MS, copiesFor, wrapPosition } from '../logic/marquee';
import styles from './articles.module.css';

const motionOff = () => document.documentElement.dataset.motion === 'off';

function useMotionOff(): boolean {
  const [off, setOff] = useState(motionOff);
  useEffect(() => {
    const observer = new MutationObserver(() => setOff(motionOff()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
    return () => observer.disconnect();
  }, []);
  return off;
}

/**
 * A row of cards that drifts on without stopping. A finger swipes it either way (native scrolling), a mouse drags
 * it, and touching, hovering or focusing holds it; it carries on by itself afterwards. It has no arrow buttons.
 * `renderSet` draws the cards once; a repeat is hidden from screen readers and the Tab key.
 */
export function ArticleRail({
  count,
  renderSet,
  label,
}: {
  count: number;
  renderSet: (copy: number, repeat: boolean) => ReactNode;
  label: string;
}) {
  const rail = useRef<HTMLUListElement>(null);
  const still = useMotionOff();
  const [copies, setCopies] = useState(3);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const holds = useRef({ touch: false, hover: false, focus: false, mouse: false });
  const resumeAt = useRef(0);
  const position = useRef<number | null>(null);
  const press = useRef({ at: 0, long: false });
  const sets = still ? 1 : copies;
  const main = sets > 1 ? 1 : 0;

  /** The width of one set, measured between the same card in two neighbouring sets. */
  const period = useCallback(() => {
    const el = rail.current;
    const first = el?.children[0] as HTMLElement | undefined;
    const next = el?.children[count] as HTMLElement | undefined;
    return first && next ? Math.abs(next.offsetLeft - first.offsetLeft) : 0;
  }, [count]);

  useEffect(() => {
    const el = rail.current;
    if (!el || still) return;
    const measure = () => {
      const size = period();
      if (size) setCopies(Math.max(3, copiesFor(el.clientWidth, size)));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      position.current = null;
      measure();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [still, period]);

  useEffect(() => {
    const el = rail.current;
    if (!el || still) return;
    const sign = getComputedStyle(el).direction === 'rtl' ? -1 : 1;
    const speed =
      PIXELS_PER_SECOND * (Number(document.documentElement.style.getPropertyValue('--motion-speed')) || 1);
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const elapsed = Math.min(now - last, 100);
      last = now;
      frame = requestAnimationFrame(tick);
      const size = period();
      if (!size || document.hidden) return;
      const h = holds.current;
      if (h.touch || h.hover || h.focus || h.mouse || now < resumeAt.current) {
        // The person is in charge; continue from wherever they leave it.
        position.current = null;
        return;
      }
      const from = position.current ?? Math.abs(el.scrollLeft);
      // Kept as a fraction here: the browser rounds scrollLeft, which would stop a slow drift.
      position.current = wrapPosition(from + (speed * elapsed) / 1000, size);
      el.scrollLeft = sign * position.current;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [still, period]);

  const hold = (key: keyof typeof holds.current, on: boolean) => {
    holds.current[key] = on;
    if (!on) resumeAt.current = performance.now() + RESUME_MS;
  };

  const down = (e: ReactPointerEvent) => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || !rail.current) return;
    hold('mouse', true);
    drag.current = { x: e.clientX, left: rail.current.scrollLeft, moved: false };
  };
  const move = (e: ReactPointerEvent) => {
    const d = drag.current;
    if (!d || !rail.current || !holds.current.mouse) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) < 8) return;
    d.moved = true;
    setDragging(true);
    rail.current.scrollLeft = d.left - dx;
  };
  const end = () => {
    if (holds.current.mouse) hold('mouse', false);
    setDragging(false);
    // The click that follows a drag must not open the card under the pointer.
    if (!drag.current?.moved) drag.current = null;
    else setTimeout(() => (drag.current = null), 0);
  };

  return (
    <ul
      ref={rail}
      className={cx(styles.rail, dragging && styles.dragging, still && styles.still)}
      aria-label={label}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onPointerEnter={(e) => e.pointerType === 'mouse' && hold('hover', true)}
      onPointerLeave={(e) => {
        if (e.pointerType !== 'mouse') return;
        end();
        hold('hover', false);
      }}
      onTouchStart={() => {
        press.current = { at: Date.now(), long: false };
        hold('touch', true);
      }}
      onTouchEnd={(e) => {
        // Holding a card only holds the row; it does not open the article.
        press.current.long = Date.now() - press.current.at >= LONG_PRESS_MS;
        if (e.touches.length === 0) hold('touch', false);
      }}
      onContextMenu={(e) => holds.current.touch && e.preventDefault()}
      onTouchCancel={(e) => e.touches.length === 0 && hold('touch', false)}
      onScroll={() => {
        // A swipe keeps gliding after the finger leaves; wait for it to settle.
        if (position.current === null && !holds.current.touch && !holds.current.hover)
          resumeAt.current = performance.now() + RESUME_MS;
      }}
      onFocus={(e) => e.target.matches(':focus-visible') && hold('focus', true)}
      onBlur={() => hold('focus', false)}
      onClickCapture={(e) => {
        if (drag.current?.moved || press.current.long) {
          press.current.long = false;
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      onDragStart={(e) => e.preventDefault()}
    >
      {Array.from({ length: sets }, (_, copy) => renderSet(copy, copy !== main))}
    </ul>
  );
}
