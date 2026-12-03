

import {
  AboutSection,
  CategoryGrid,
  CtaBanner,
  FeaturedProducts,
  FeatureStrip,
  HomeHero,
  HowItWorks,
  StatsBand,
  Testimonials,
} from '../components/home/HomeSections';
import { SiteHeader } from '../components/SiteHeader';
import { listMedicines } from '../lib/api';

/** The featured medicines show live stock, so the page is never cached. */
export const dynamic = 'force-dynamic';

/** Reads the featured medicines; the home page still renders without them. */
async function loadFeaturedMedicines() {
  try {
    const payload = await listMedicines({
      page: 1,
      limit: 8,
      availability: 'in-stock',
      sort: 'name-asc',
    });

    return payload.medicines;
  } catch {
    return [];
  }
}

export default async function HomePage() {
  const featured = await loadFeaturedMedicines();

  return (
    <>
      <a className="mc-skip-link" href="#main-content">
        Skip to main content
      </a>

      <SiteHeader />

      <main id="main-content">
        <HomeHero />
        <FeatureStrip />
        <AboutSection />
        <CategoryGrid />
        <FeaturedProducts medicines={featured} />
        <StatsBand />
        <HowItWorks />
        <Testimonials />
        <CtaBanner />
      </main>
    </>
  );
}
