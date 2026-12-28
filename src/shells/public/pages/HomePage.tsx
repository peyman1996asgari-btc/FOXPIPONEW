import { Slot } from '@/core/modules';
import { CtaClose } from '../sections/CtaClose';
import { Features } from '../sections/Features';
import { Hero } from '../sections/Hero';
import { HowItHelps } from '../sections/HowItHelps';
import { Principles } from '../sections/Principles';
import { ProductPreview } from '../sections/ProductPreview';
import { IntroSlot } from '../IntroSlot';
import styles from './HomePage.module.css';

/** Public home page. Section order follows the design specification, section 10. */
export function HomePage() {
  return (
    <>
      <IntroSlot />
      <div className={styles.top}>
        <Slot id="public.top" />
      </div>
      <Hero />
      <Slot id="public.main" />
      <Principles />
      <Features />
      <ProductPreview />
      <HowItHelps />
      <CtaClose />
    </>
  );
}
