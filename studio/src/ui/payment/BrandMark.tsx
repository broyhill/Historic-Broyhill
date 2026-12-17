import { BRAND_LABEL, type CardBrand } from '../card-id'

/** Simplified network mark. Colors in PaymentCard.css (--m1 to --m3). */
export function BrandMark({ brand }: { brand: CardBrand }) {
  if (!brand) return null
  const circles = brand === 'mastercard' || brand === 'maestro'
  return (
    <span className="pc-mark" data-brand={brand}>
      {circles && (
        <svg viewBox="0 0 40 25">
          <circle cx="13" cy="12.5" r="12" fill="var(--m1)" />
          <circle cx="27" cy="12.5" r="12" fill="var(--m2)" />
          <path d="M20 2.8a12 12 0 0 1 0 19.4a12 12 0 0 1 0-19.4" fill="var(--m3)" />
        </svg>
      )}
      {brand === 'elo' && (
        <svg viewBox="0 0 20 20" fill="none" strokeWidth={4}>
          <path d="M6.2 4.2A7.5 7.5 0 0 1 14 3.7" stroke="var(--m1)" />
          <path d="M16.6 6.4A7.5 7.5 0 0 1 16.3 14" stroke="var(--m2)" />
          <path d="M13.6 16.6A7.5 7.5 0 0 1 4 14.6" stroke="var(--m3)" />
        </svg>
      )}
      {!circles && BRAND_LABEL[brand]}
    </span>
  )
}
