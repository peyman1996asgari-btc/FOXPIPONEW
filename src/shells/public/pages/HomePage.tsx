import { CtaClose } from '../sections/CtaClose';
import { Features } from '../sections/Features';
import { Hero } from '../sections/Hero';
import { HowItHelps } from '../sections/HowItHelps';
import { Principles } from '../sections/Principles';
import { ProductPreview } from '../sections/ProductPreview';
import { IntroSlot } from '../IntroSlot';

/** Public home page. Section order follows the design specification, section 10. */
export function HomePage() {
  return (
    <>
      <IntroSlot />
      <Hero />
      <Principles />
      <Features />
      <ProductPreview />
      <HowItHelps />
      <CtaClose />
    </>
  );
}
