import { Container } from '../layout/Container';
import { Section } from '../layout/Section';
import { SectionHeading } from '../ui/SectionHeading';
import { CATEGORIES } from '../../data/categories';
import { CategoryCard } from './CategoryCard';

export function CategoryGrid() {
  return (
    <Section id="categories" labelledBy="categories-title">
      <Container>
        <SectionHeading
          id="categories-title"
          eyebrow="Shop by category"
          title="Everything your family needs, in one place"
          description="Browse the aisles of a modern pharmacy — from everyday prescriptions to clinical-grade monitoring devices."
          align="center"
        />

        <div className="mc-category-grid">
          {CATEGORIES.map((category, index) => (
            <CategoryCard key={category.id} category={category} index={index} />
          ))}
        </div>
      </Container>
    </Section>
  );
}
