import { STATS } from '../../data/benefits';
import { Container } from '../layout/Container';

/** Key numbers on a full-width blue band. */
export function StatsBand() {
  return (
    <section className="mc-stats-band" aria-label="MediCare+ in numbers">
      <Container>
        <ul className="mc-stats-band__grid">
          {STATS.map((stat) => (
            <li className="mc-stats-band__item" key={stat.id}>
              <p className="mc-stats-band__value">{stat.value}</p>
              <p className="mc-stats-band__label">{stat.label}</p>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
