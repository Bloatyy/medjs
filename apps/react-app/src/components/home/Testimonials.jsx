import { TESTIMONIALS } from '../../data/testimonials';
import { Container } from '../layout/Container';
import { Section } from '../layout/Section';
import { SectionHeading } from '../ui/SectionHeading';
import { CustomerReviews } from './CustomerReviews';

export function Testimonials() {
  return (
    <Section id="testimonials" labelledBy="testimonials-title">
      <Container>
        <SectionHeading
          id="testimonials-title"
          eyebrow="Testimonials"
          title="What our customers say"
          description="Care that shows up in the small details, from the first search to the doorstep."
          align="center"
        />

        {/* Real reviews replace these samples as they come in. */}
        <CustomerReviews samples={TESTIMONIALS} />
      </Container>
    </Section>
  );
}
