'use client';

import { useState } from 'react';
import {
  Droplet,
  Droplets,
  Gauge,
  Package,
  Pill,
  Snowflake,
  Sparkles,
  Syringe,
  Tablets,
  Wind,
} from 'lucide-react';

const DOSAGE_FORM_ICONS = {
  tablet: Tablets,
  capsule: Pill,
  syrup: Droplets,
  cream: Sparkles,
  ointment: Sparkles,
  drops: Droplet,
  inhaler: Wind,
  injection: Syringe,
  powder: Snowflake,
  gel: Sparkles,
  device: Gauge,
  kit: Package,
};

/**
 * The picture of a catalogue entry.
 *
 * It shows the product photo when the catalogue has one. Without a photo, or
 * when the photo fails to load (an image CDN outage, a removed photo), it
 * draws the illustrated tile from the design system icons instead, so a
 * card never shows a broken image.
 */
export function MedicineVisual({
  dosageForm,
  strength,
  packSize,
  imageUrl,
  name,
}) {
  const [failedUrl, setFailedUrl] = useState(null);
  const showPhoto = Boolean(imageUrl) && failedUrl !== imageUrl;

  if (showPhoto && imageUrl) {
    return (
      <div className="mc-medicine-visual mc-medicine-visual--photo">
        {/* A plain <img>, not next/image: an admin may enter a photo from any
            host, and next/image refuses hosts missing from next.config. The
            onError fallback below covers a broken or removed photo. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="mc-medicine-visual__photo"
          src={imageUrl}
          alt={name ? name + ' product photo' : 'Product photo'}
          decoding="async"
          onError={() => setFailedUrl(imageUrl)}
        />
      </div>
    );
  }

  const Icon = DOSAGE_FORM_ICONS[dosageForm] ?? Pill;
  const label = strength && strength.length > 0 ? strength : 'Standard';

  return (
    <div className="mc-medicine-visual">
      <span className="mc-medicine-visual__icon" aria-hidden="true">
        <Icon size={46} strokeWidth={1.4} />
      </span>
      <span className="mc-medicine-visual__label">{label}</span>
      {packSize ? <span className="mc-medicine-visual__meta">{packSize}</span> : null}
    </div>
  );
}
