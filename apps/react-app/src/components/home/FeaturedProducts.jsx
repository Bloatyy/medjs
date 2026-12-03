import { Container } from '../layout/Container';
import { Section } from '../layout/Section';
import { SectionHeading } from '../ui/SectionHeading';
import { MedicineCard } from '../catalog/MedicineCard';
import { CatalogSkeleton } from '../catalog/CatalogStates';
import { ButtonLink } from '../ui/Button';
import { useCatalog } from '../../hooks/useCatalog';
import { ArrowRight } from 'lucide-react';
import { buildCatalogHash } from '../../router/routes';

export function FeaturedProducts() {
  const { status, data } = useCatalog({
    page: 1,
    limit: 8,
    category: null,
    search: '',
    availability: 'in-stock',
    sort: 'name-asc',
  });

  const medicines = data?.medicines ?? [];

  return (
    <Section id="shop" tone="subtle" labelledBy="featured-title">
      <Container>
        <SectionHeading
          id="featured-title"
          eyebrow="Featured this week"
          title="Popular medicines our customers reorder"
          description="Pharmacist curated essentials with transparent pricing, live inventory, and direct add to cart ordering."
        />

        {status === 'loading' && !data ? <CatalogSkeleton /> : null}

        {medicines.length > 0 ? (
          <>
            <div className="mc-catalog-grid">
              {medicines.map((medicine, index) => (
                <MedicineCard key={medicine.id} medicine={medicine} index={index} />
              ))}
            </div>

            <div style={{ textAlign: 'center', marginTop: 'var(--space-8)' }}>
              <ButtonLink
                variant="primary"
                size="lg"
                href={buildCatalogHash({})}
                iconRight={<ArrowRight size={18} />}
              >
                Browse full catalogue
              </ButtonLink>
            </div>
          </>
        ) : null}
      </Container>
    </Section>
  );
}
