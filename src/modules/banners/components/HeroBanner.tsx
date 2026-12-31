import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, MouseEvent, PointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ButtonLink, Skeleton, cx } from '@/shared/ui';
import { ROTATE_MS, releaseStep, visibleBanners, wrap } from '../logic/carousel';
import { bannerImage } from './art';
import { useBanners } from './useBanners';
import styles from './banners.module.css';

/**
 * The banner of the home pages. It turns every ten seconds. There are no arrows or dots: a tap or click shows the
 * next one, a swipe or drag moves either way, and pressing holds the current one. Arrow keys work for keyboards.
 */
export default function HeroBanner() {
  const { t, i18n } = useTranslation('banners');
  const lang = i18n.language === 'en' ? 'en' : 'fa';
  const { banners, phase, signedIn } = useBanners();
  const list = visibleBanners(banners, signedIn);
  const count = list.length;
  const [index, setIndex] = useState(0);
  const [drag, setDrag] = useState<number | null>(null);
  const [focused, setFocused] = useState(false);
  const press = useRef<{ id: number; x: number; y: number; at: number; dx: number } | null>(null);
  const dragged = useRef(false);
  const shown = wrap(index, count);
  const rtl = lang === 'fa';
  const holding = drag !== null || focused;
  const hero = useRef<HTMLElement>(null);
  const ready = count > 0;

  // Some phone browsers take a sideways swipe for themselves and cancel the pointer. Once the finger is clearly
  // moving sideways the banner keeps it; up and down still scrolls the page.
  useEffect(() => {
    const el = hero.current;
    if (!el) return;
    const keep = (e: TouchEvent) => {
      if (dragged.current && e.cancelable) e.preventDefault();
    };
    el.addEventListener('touchmove', keep, { passive: false });
    return () => el.removeEventListener('touchmove', keep);
  }, [ready]);

  useEffect(() => {
    if (holding || count < 2) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setTimeout(() => setIndex((i) => wrap(i + 1, count)), ROTATE_MS);
    return () => clearTimeout(timer);
  }, [shown, holding, count]);

  if (phase === 'loading' && !count) return <Skeleton height="220px" />;
  if (!count) return null;

  const onControl = (target: EventTarget) =>
    target instanceof Element && target.closest('a, button') !== null;
  const down = (e: PointerEvent<HTMLElement>) => {
    dragged.current = false;
    if (e.button !== 0 || onControl(e.target)) return;
    press.current = { id: e.pointerId, x: e.clientX, y: e.clientY, at: Date.now(), dx: 0 };
    setDrag(0);
  };
  const move = (e: PointerEvent<HTMLElement>) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    p.dx = e.clientX - p.x;
    if (Math.abs(p.dx) > 8 && Math.abs(p.dx) > Math.abs(e.clientY - p.y)) {
      if (!dragged.current) e.currentTarget.setPointerCapture?.(e.pointerId);
      dragged.current = true;
      setDrag(p.dx);
    }
  };
  const end = (e: PointerEvent<HTMLElement>, cancelled: boolean) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    press.current = null;
    setDrag(null);
    // A cancelled press is the page scrolling under the finger.
    if (cancelled || count < 2) return;
    const step = releaseStep(p.dx, Date.now() - p.at, rtl);
    if (step) setIndex(wrap(shown + step, count));
  };
  const key = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    setIndex(wrap(shown + ((e.key === 'ArrowRight') !== rtl ? 1 : -1), count));
  };

  return (
    <section
      ref={hero}
      className={styles.hero}
      aria-label={t('label')}
      aria-roledescription={t('carousel')}
      tabIndex={0}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={(e) => end(e, false)}
      onPointerCancel={(e) => end(e, true)}
      onClickCapture={(e: MouseEvent) => dragged.current && e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      onContextMenu={(e) => !onControl(e.target) && e.preventDefault()}
      onKeyDown={key}
      onFocus={(e) => e.target.matches(':focus-visible') && setFocused(true)}
      onBlur={() => setFocused(false)}
    >
      <div
        className={cx(styles.track, drag !== null && styles.dragging)}
        style={{ transform: `translateX(calc(${(rtl ? 100 : -100) * shown}% + ${drag ?? 0}px))` }}
      >
        {list.map((b, i) => (
          <div
            key={b.id}
            className={styles.slide}
            role="group"
            aria-label={t('position', { n: i + 1, total: count })}
            inert={i !== shown}
          >
            <div className={styles.copy}>
              <h2 className={styles.title}>{b[`title_${lang}`]}</h2>
              {b[`text_${lang}`] ? <p className={styles.text}>{b[`text_${lang}`]}</p> : null}
              {b.link && b[`button_${lang}`] ? (
                <ButtonLink to={b.link}>{b[`button_${lang}`]}</ButtonLink>
              ) : null}
            </div>
            <div className={styles.art} aria-hidden="true">
              <img src={bannerImage(b)} alt="" width="1600" height="900" draggable={false} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
