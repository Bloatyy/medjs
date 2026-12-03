import { ClipboardCheck, Search, Truck } from 'lucide-react';

import { Container } from '../layout/Container';
import { Section } from '../layout/Section';
import { SectionHeading } from '../ui/SectionHeading';

const STEPS = [
  {
    title: 'Search or upload',
    description:
      'Find the medicine you need, or upload a photo of your prescription for a pharmacist review.',
    icon: Search,
  },
  {
    title: 'Confirm your order',
    description:
      'Check your cart and delivery address. A pharmacist reviews every prescription order.',
    icon: ClipboardCheck,
  },
  {
    title: 'Track the delivery',
    description: 'Follow your order from the pharmacy to your doorstep, step by step.',
    icon: Truck,
  },
];

export function HowItWorks() {
  return (
    <Section id="how-it-works" tone="subtle" labelledBy="how-it-works-title">
      <Container>
        <SectionHeading
          id="how-it-works-title"
          eyebrow="How it works"
          title="Three steps from your screen to your doorstep"
          description="Browse freely, check out in minutes, and let our pharmacists take care of the rest."
          align="center"
        />

        <ol className="mc-process">
          {STEPS.map((step, index) => {
            const Icon = step.icon;

            return (
              <li
                key={step.title}
                className="mc-process__step"
                data-reveal
                style={{ transitionDelay: `${index * 90}ms` }}
              >
                <span className="mc-process__marker" aria-hidden="true">
                  <Icon size={30} />
                  <span className="mc-process__number">{index + 1}</span>
                </span>
                <h3 className="mc-process__title">{step.title}</h3>
                <p className="mc-process__text">{step.description}</p>
              </li>
            );
          })}
        </ol>
      </Container>
    </Section>
  );
}
