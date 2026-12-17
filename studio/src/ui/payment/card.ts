/** Card rules used while typing. The validation that counts is the payment provider's. */

import { cardGroups, cardLength, detectBrand, luhn, onlyDigits } from '../card-id'

export function maskCardNumber(v: string) {
  let rest = onlyDigits(v)
  const out: string[] = []
  for (const size of cardGroups(detectBrand(rest))) {
    if (!rest) break
    out.push(rest.slice(0, size))
    rest = rest.slice(size)
  }
  return out.join(' ')
}

/** Accepts 1228, 12/28 and 12/2028 (browser autofill). */
export function maskExpiry(v: string) {
  let d = onlyDigits(v)
  if (/^[2-9]/.test(d)) d = `0${d}`
  if (d.length === 6) d = d.slice(0, 2) + d.slice(4)
  d = d.slice(0, 4)
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d
}

/** Right length for the network, and check digit (Luhn). */
export function isCardNumberValid(v: string) {
  return onlyDigits(v).length === cardLength(detectBrand(v)) && luhn(v)
}

/** The card is valid until the last day of the printed month. */
export function isExpiryValid(v: string, now = new Date()) {
  const m = /^(\d{2})\/(\d{2})$/.exec(v)
  if (!m) return false
  const month = Number(m[1])
  return month >= 1 && month <= 12 && new Date(2000 + Number(m[2]), month, 1) > now
}
