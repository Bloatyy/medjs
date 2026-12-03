import { BENEFITS } from '../../data/benefits';
import { Container } from '../layout/Container';

/** The four promises of the pharmacy, in a card that overlaps the hero. */
export function FeatureStrip() {
  return (
    <Container>
      <ul className="mc-feature-strip" aria-label="Why customers choose MediCare+">
        {BENEFITS.map((benefit) => {
          const Icon = benefit.icon;

          return (
            <li className="mc-feature" key={benefit.id}>
              <span className="mc-feature__icon" aria-hidden="true">
                <Icon size={24} />
              </span>
              <span>
                <h2 className="mc-feature__title">{benefit.title}</h2>
                <p className="mc-feature__text">{benefit.description}</p>
              </span>
            </li>
          );
        })}
      </ul>
    </Container>
  );
}
