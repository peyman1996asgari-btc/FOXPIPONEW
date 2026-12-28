import { useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { cx } from '@/shared/ui';
import styles from './articles.module.css';

const STEP_MS = 4000;

/** A row of cards that moves on by itself and can be dragged or swiped. It has no arrow buttons. */
export function ArticleRail({ children, label }: { children: ReactNode; label: string }) {
  const rail = useRef<HTMLUListElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const [held, setHeld] = useState(false);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (held) return;
    const root = document.documentElement;
    const speed = Number(root.style.getPropertyValue('--motion-speed')) || 1;
    const timer = setInterval(() => {
      const el = rail.current;
      // The admins' motion switch (and the device's "reduce motion") stops the row.
      if (!el || root.dataset.motion === 'off' || document.hidden) return;
      const step = el.firstElementChild?.getBoundingClientRect().width ?? 0;
      if (!step || el.scrollWidth <= el.clientWidth + 4) return;
      const rtl = getComputedStyle(el).direction === 'rtl';
      if (Math.abs(el.scrollLeft) + el.clientWidth >= el.scrollWidth - 4)
        el.scrollTo({ left: 0, behavior: 'smooth' });
      else el.scrollBy({ left: rtl ? -step : step, behavior: 'smooth' });
    }, STEP_MS / speed);
    return () => clearInterval(timer);
  }, [held]);

  // Fingers scroll natively; this adds the same drag for a mouse.
  const down = (e: ReactPointerEvent) => {
    setHeld(true);
    if (e.pointerType !== 'mouse' || e.button !== 0 || !rail.current) return;
    drag.current = { x: e.clientX, left: rail.current.scrollLeft, moved: false };
  };
  const move = (e: ReactPointerEvent) => {
    const d = drag.current;
    if (!d || !rail.current) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) < 8) return;
    d.moved = true;
    setDragging(true);
    rail.current.scrollLeft = d.left - dx;
  };
  const end = () => {
    setDragging(false);
    // The click that follows a drag must not open the card under the pointer.
    const wasDragged = drag.current?.moved;
    if (!wasDragged) drag.current = null;
    else setTimeout(() => (drag.current = null), 0);
  };

  return (
    <ul
      ref={rail}
      className={cx(styles.rail, dragging && styles.dragging)}
      aria-label={label}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={(e) => {
        end();
        if (e.pointerType !== 'mouse') setHeld(false);
      }}
      onPointerCancel={() => {
        end();
        setHeld(false);
      }}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => {
        end();
        setHeld(false);
      }}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      onClickCapture={(e) => {
        if (drag.current?.moved) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      onDragStart={(e) => e.preventDefault()}
    >
      {children}
    </ul>
  );
}
