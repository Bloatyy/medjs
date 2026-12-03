import { useRef } from 'react';

import { AboutSection } from '../components/home/AboutSection';
import { CategoryGrid } from '../components/home/CategoryGrid';
import { CtaBanner } from '../components/home/CtaBanner';
import { FeaturedProducts } from '../components/home/FeaturedProducts';
import { FeatureStrip } from '../components/home/FeatureStrip';
import { Hero } from '../components/home/Hero';
import { HowItWorks } from '../components/home/HowItWorks';
import { StatsBand } from '../components/home/StatsBand';
import { Testimonials } from '../components/home/Testimonials';
import { Footer } from '../components/layout/Footer';
import { Header } from '../components/layout/Header';
import { useScrollReveal } from '../hooks/useScrollReveal';

export function HomePage() {
  const mainRef = useRef(null);

  useScrollReveal(mainRef);

  return (
    <>
      <Header />
      <main id="main-content" ref={mainRef}>
        <Hero />
        <FeatureStrip />
        <AboutSection />
        <CategoryGrid />
        <FeaturedProducts />
        <StatsBand />
        <HowItWorks />
        <Testimonials />
        <CtaBanner />
      </main>
      <Footer />
    </>
  );
}
