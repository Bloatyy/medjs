import { ArrowRight } from 'lucide-react';

export function CategoryCard({ category, index = 0 }) {
  const Icon = category.icon;

  return (
    <article
      className="mc-category-card"
      data-reveal
      style={{ transitionDelay: `${index * 60}ms` }}
    >
      <span className="mc-category-card__icon">
        <Icon size={24} aria-hidden="true" />
      </span>
      <h3 className="mc-category-card__title">{category.name}</h3>
      <p className="mc-category-card__description">{category.description}</p>
      <a
        className="mc-category-card__link mc-link-arrow"
        href={'#/catalog?category=' + category.id}
      >
        {category.hint}
        <ArrowRight size={16} aria-hidden="true" />
      </a>
    </article>
  );
}
