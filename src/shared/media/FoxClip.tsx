import { useEffect, useRef, useState } from 'react';
import { createKeyer } from './chromaKey';

/** Looks at the two top corners of the current frame: a strongly green corner means a green-screen recording. */
function hasGreenBackground(video: HTMLVideoElement): boolean {
  try {
    const probe = document.createElement('canvas');
    probe.width = probe.height = 16;
    const context = probe.getContext('2d', { willReadFrequently: true });
    if (!context) return false;
    context.drawImage(video, 0, 0, 16, 16);
    return [0, 15].every((x) => {
      const [r = 0, g = 0, b = 0] = context.getImageData(x, 0, 1, 1).data;
      return g - Math.max(r, b) > 50;
    });
  } catch {
    return false;
  }
}

/**
 * A silent decorative clip. It loads and plays only while it is on screen and decorative motion is on.
 * With `green` the green background is removed live; 'auto' finds out from the first frame.
 */
export function FoxClip({
  src,
  green: asked,
  poster,
  loop = true,
  onEnded,
  className,
}: {
  src: string;
  green: boolean | 'auto';
  poster?: string;
  loop?: boolean;
  onEnded?: () => void;
  className?: string;
}) {
  const [found, setFound] = useState<boolean | null>(null);
  const green = asked === 'auto' ? found === true : asked;
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || document.documentElement.getAttribute('data-motion') === 'off') return;
    const canvas = canvasRef.current;
    let keyer: ReturnType<typeof createKeyer> = null;
    let frame = 0;
    let visible = false;
    video.muted = true;
    const inspect = () => {
      if (asked === 'auto') setFound(hasGreenBackground(video));
    };
    video.addEventListener('loadeddata', inspect);
    const paint = () => {
      keyer?.draw();
      if (visible) frame = requestAnimationFrame(paint);
    };
    const show = (now: boolean) => {
      if (now === visible) return;
      visible = now;
      if (!now) {
        cancelAnimationFrame(frame);
        video.pause();
        return;
      }
      if (!video.getAttribute('src')) video.src = src;
      if (green && canvas) keyer ??= createKeyer(canvas, video);
      void video.play()?.catch(() => undefined);
      if (keyer) frame = requestAnimationFrame(paint);
    };
    const observer =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver((entries) => show(entries.some((e) => e.isIntersecting)));
    observer?.observe(green && canvas ? canvas : video);
    return () => {
      observer?.disconnect();
      video.removeEventListener('loadeddata', inspect);
      show(false);
      keyer?.dispose();
      video.removeAttribute('src');
    };
  }, [src, green, asked]);

  return green ? (
    <>
      <video ref={videoRef} hidden muted playsInline loop={loop} preload="none" crossOrigin="anonymous" />
      <canvas
        ref={canvasRef}
        className={className}
        width={1}
        height={1}
        aria-hidden="true"
        onClick={onEnded}
      />
    </>
  ) : (
    <video
      ref={videoRef}
      className={className}
      muted
      playsInline
      loop={loop}
      preload="none"
      poster={poster}
      onEnded={onEnded}
      aria-hidden="true"
    />
  );
}
