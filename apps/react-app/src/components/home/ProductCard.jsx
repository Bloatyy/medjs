import { formatCurrency } from '@medicare/shared';
import { ShoppingBag, Star } from 'lucide-react';
import { ProductVisual } from '../product/ProductVisual';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

export function ProductCard({ product, index = 0 }) {
  const discount = Math.round(((product.mrp - product.price) / product.mrp) * 100);

  return (
    <article className="mc-product-card" data-reveal style={{ transitionDelay: `${index * 70}ms` }}>
      <div className="mc-product-card__media">
        {product.badge ? (
          <span className="mc-product-card__badge">
            <Badge tone={product.badge.tone}>{product.badge.label}</Badge>
          </span>
        ) : null}
        <ProductVisual type={product.visual} title={product.name} />
      </div>

      <div className="mc-product-card__body">
        <span className="mc-product-card__brand">{product.brand}</span>
        <h3 className="mc-product-card__title">{product.name}</h3>

        <span className="mc-product-card__rating">
          <span className="mc-product-card__stars" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((star) => (
              <Star key={star} size={14} fill="currentColor" strokeWidth={0} />
            ))}
          </span>
          <span>
            {product.rating.toFixed(1)} · {product.reviews.toLocaleString('en-IN')} ratings
          </span>
        </span>

        <p className="mc-product-card__price">
          <span className="mc-product-card__price-current">{formatCurrency(product.price)}</span>
          <span className="mc-product-card__price-old">{formatCurrency(product.mrp)}</span>
          <span className="mc-product-card__price-off">{discount}% off</span>
        </p>

        <div className="mc-product-card__footer">
          <Button
            block
            variant="secondary"
            iconLeft={<ShoppingBag size={16} />}
            disabled
            title="Cart and checkout arrive in a later module"
          >
            Add to cart
          </Button>
          <p className="mc-product-card__note">Cart &amp; checkout arrive in a later module</p>
        </div>
      </div>
    </article>
  );
}
