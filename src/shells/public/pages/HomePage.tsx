import { Slot } from '@/core/modules';
import { useSiteSettings } from '@/core/site/settings';
import { CtaClose } from '../sections/CtaClose';
import { Features } from '../sections/Features';
import { Hero } from '../sections/Hero';
import { HowItHelps } from '../sections/HowItHelps';
import { Principles } from '../sections/Principles';
import { ProductPreview } from '../sections/ProductPreview';
import { IntroSlot } from '../IntroSlot';
import styles from './HomePage.module.css';

/** Public home: banner, welcome, tools, boards, the way of working; articles sit above the footer (the shell). */
export function HomePage() {
  const { config } = useSiteSettings();
  return (
    <>
      <IntroSlot />
      <div className={styles.top}>
        <Slot id="public.top" />
      </div>
      <Hero />
      <Features />
      {config.boards.day ? <ProductPreview /> : null}
      <div className={styles.top}>
        <Slot id="public.boards" />
      </div>
      <Principles />
      <HowItHelps />
      <CtaClose />
    </>
  );
}
