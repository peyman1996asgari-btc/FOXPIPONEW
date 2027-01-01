import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, FocusEvent, MouseEvent, PointerEvent } from 'react';
import { Link } from 'react-router';
import { createKeyer } from '@/shared/media/chromaKey';
import { CLIPS, clipUrl } from '@/shared/media/clips';
import { Icon } from '@/shared/icons';
import type { IconName } from '@/shared/icons';
import { cx, toneOf } from '@/shared/ui';
import type { IconTone } from '@/shared/ui';
import type { SiteConfig } from '@/core/site/config';
import styles from './CubeMenu.module.css';

export interface CubeItem {
  id: string;
  to: string;
  label: string;
  icon: IconName;
  image?: string;
  tone?: IconTone;
  note?: string;
}

// Physics of the 0.17.4.3 menu (config/fox.config.js), in pixels and seconds.
const TURBO = { speed: 5600, flickMin: 1000, gain: 2.1, maxV: 9000, dragStart: 3 };
const DRIFT = { still: 0, slow: 13, normal: 26, fast: 52 };
const TIMELINE = { spin: 4200, decay: 5600, brake: 6000, hold: 6900 };
const FACES = [1, 2, 3, 4, 5, 6];

const motionOn = () => document.documentElement.getAttribute('data-motion') !== 'off';

/**
 * The quick access of 0.17.4.3: spinning cubes that drift sideways and follow the finger. A quick flick sets
 * them spinning and the fox peeks over the row to stop them.
 */
export function CubeMenu({ items, options }: { items: CubeItem[]; options: SiteConfig['quick'] }) {
  const stage = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLUListElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const move = useRef({ x: 0, v: 0, down: false, drag: false, sx: 0, x0: 0, lx: 0, lt: 0, lv: 0, moved: 0 });
  const fox = useRef<{ video: HTMLVideoElement; since: number; dir: number; stop: () => void } | null>(null);
  // One set of cubes must be at least as wide as the row, or the loop would show a gap.
  const [repeat, setRepeat] = useState(1);

  useEffect(() => {
    const el = menu.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const measure = () => setRepeat(Math.max(1, Math.ceil(el.clientWidth / Math.max(1, items.length * 92))));
    measure();
    const sizes = new ResizeObserver(measure);
    sizes.observe(el);
    return () => sizes.disconnect();
  }, [items.length]);

  const place = () => {
    const el = track.current;
    if (!el) return;
    const half = el.scrollWidth / 2;
    const m = move.current;
    if (half > 0) m.x = (((m.x % half) + half) % half) - half;
    el.style.transform = `translateX(${m.x}px)`;
  };

  const startFox = (dir: number) => {
    const surface = canvas.current;
    if (!surface || fox.current || !options.videos || !motionOn()) return;
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.src = clipUrl(CLIPS.analysis.file);
    const keyer = createKeyer(surface, video);
    if (!keyer) return;
    let frame = 0;
    const draw = () => {
      keyer.draw();
      frame = requestAnimationFrame(draw);
    };
    const catching = setTimeout(() => {
      menu.current?.classList.add(styles.catch!);
      setTimeout(() => menu.current?.classList.remove(styles.catch!), 480);
    }, TIMELINE.decay);
    const stop = () => {
      clearTimeout(catching);
      surface.classList.remove(styles.shown!);
      fox.current = null;
      setTimeout(() => {
        cancelAnimationFrame(frame);
        video.pause();
        video.removeAttribute('src');
      }, 250);
    };
    video.onended = stop;
    video.onerror = stop;
    fox.current = { video, since: performance.now(), dir, stop };
    surface.classList.add(styles.shown!);
    void video.play()?.catch(stop);
    draw();
  };

  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    const step = (now: number) => {
      frame = requestAnimationFrame(step);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const el = menu.current;
      const m = move.current;
      if (!el || document.hidden || m.down || !motionOn()) return;
      const drift = DRIFT[options.speed] * (options.reverse ? -1 : 1);
      const f = fox.current;
      const t = f ? f.video.currentTime * 1000 : Number.POSITIVE_INFINITY;
      if (f && t < TIMELINE.spin) m.v += (TURBO.speed * f.dir - m.v) * Math.min(1, dt * 5);
      else if (f && t < TIMELINE.decay) m.v += (1500 * f.dir - m.v) * Math.min(1, dt * 1.6);
      else if (f && t < TIMELINE.brake) m.v *= Math.exp(-dt * 14);
      else if (f && t < TIMELINE.hold) m.v *= Math.exp(-dt * 20);
      else m.v += (drift - m.v) * Math.min(1, dt * (Math.abs(m.v) > 600 ? 1.5 : 2.2));
      m.x += m.v * dt;
      place();
      el.style.setProperty('--sp', Math.min(1, Math.abs(m.v) / 4500).toFixed(3));
      el.classList.toggle(styles.spin!, Math.abs(m.v) > 1800);
      el.classList.toggle(styles.rev!, m.v < 0);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [options.speed, options.reverse]);

  useEffect(() => () => fox.current?.stop(), []);

  const down = (event: PointerEvent) => {
    if (!motionOn() || (event.pointerType === 'mouse' && event.button !== 0)) return;
    const m = move.current;
    Object.assign(m, { down: true, drag: false, sx: event.clientX, x0: m.x, moved: 0, lx: event.clientX });
    Object.assign(m, { lt: performance.now(), lv: 0, v: 0 });
    // Touching the row takes control back; the fox leaves.
    fox.current?.stop();
  };
  const drag = (event: PointerEvent) => {
    const m = move.current;
    if (!m.down) return;
    const dx = event.clientX - m.sx;
    m.moved = Math.max(m.moved, Math.abs(dx));
    if (!m.drag && m.moved > TURBO.dragStart) {
      m.drag = true;
      menu.current?.setPointerCapture?.(event.pointerId);
    }
    if (!m.drag) return;
    const now = performance.now();
    m.lv = m.lv * 0.35 + ((event.clientX - m.lx) / Math.max(1, now - m.lt)) * 1000 * 0.65;
    m.lx = event.clientX;
    m.lt = now;
    m.x = m.x0 + dx;
    place();
  };
  const up = () => {
    const m = move.current;
    if (!m.down) return;
    m.down = false;
    if (!m.drag) return;
    if (performance.now() - m.lt > 140) m.lv = 0;
    m.v = Math.max(-TURBO.maxV, Math.min(TURBO.maxV, m.lv * TURBO.gain));
    m.drag = false;
    if (Math.abs(m.v) >= TURBO.flickMin) startFox(Math.sign(m.v));
  };
  /** A drag must not open the cube under the finger. */
  const click = (event: MouseEvent) => {
    if (move.current.moved > TURBO.dragStart) {
      event.preventDefault();
      event.stopPropagation();
    }
    move.current.moved = 0;
  };
  /** The keyboard brings the focused cube into view. */
  const focus = (event: FocusEvent) => {
    const el = menu.current;
    if (!el || !motionOn() || !event.target.matches(':focus-visible')) return;
    el.scrollLeft = 0;
    const item = event.target.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    move.current.x += box.left + box.width / 2 - (item.left + item.width / 2);
    move.current.v = 0;
    place();
  };

  const row = Array.from({ length: repeat }, () => items).flat();

  return (
    <div className={styles.stage} ref={stage}>
      <div className={styles.foxLayer} aria-hidden="true">
        <canvas ref={canvas} className={styles.fox} width={1} height={1} />
      </div>
      <div
        ref={menu}
        className={cx(styles.mq, !options.spin && styles.calm)}
        onPointerDown={down}
        onPointerMove={drag}
        onPointerUp={up}
        onPointerCancel={up}
        onClickCapture={click}
        onFocus={focus}
      >
        <ul ref={track} className={styles.track}>
          {[...row, ...row].map((item, index) => {
            const copy = index >= items.length;
            return (
              <li
                key={`${item.id}-${index}`}
                className={cx(styles.cell, copy && styles.copy)}
                data-module={copy ? undefined : item.id}
                aria-hidden={copy || undefined}
              >
                <Link
                  to={item.to}
                  className={cx(styles.item, styles[item.tone ?? toneOf(item.icon)])}
                  tabIndex={copy ? -1 : undefined}
                  draggable={false}
                >
                  <span className={styles.cube} style={{ '--i': index % items.length } as CSSProperties}>
                    {FACES.map((face) => (
                      <b key={face} className={styles[`f${face}`]} aria-hidden="true">
                        {item.image ? <img src={item.image} alt="" /> : <Icon name={item.icon} size={25} />}
                      </b>
                    ))}
                  </span>
                  <span>{item.label}</span>
                  {item.note ? <small>{item.note}</small> : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
