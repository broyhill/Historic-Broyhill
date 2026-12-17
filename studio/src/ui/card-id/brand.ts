/** Network, lengths and check digit. Does not depend on the BIN base. */
export type CardBrandId = 'visa' | 'mastercard' | 'elo' | 'amex' | 'hipercard' | 'diners' | 'maestro' | 'cabal' | 'jcb' | 'unionpay' | 'aura'
export type CardBrand = CardBrandId | null

export const BRAND_LABEL: Record<CardBrandId, string> = {
  visa: 'Visa', mastercard: 'Mastercard', elo: 'Elo', amex: 'Amex', hipercard: 'Hipercard', diners: 'Diners Club',
  maestro: 'Maestro', cabal: 'Cabal', jcb: 'JCB', unionpay: 'UnionPay', aura: 'Aura',
}

// 6-digit ranges: Elo shares prefixes with Visa and Mastercard, so 4 digits are not enough (4011 belongs to both).
const ELO: [number, number][] = [
  [401178, 401179], [431274, 431274], [438935, 438935], [451416, 451416], [457393, 457393], [457631, 457632], [504175, 504175],
  [506699, 506778], [509000, 509999], [627780, 627780], [636297, 636297], [636368, 636369], [650031, 650033], [650035, 650051],
  [650057, 650081], [650405, 650439], [650485, 650538], [650552, 650598], [650700, 650727], [650901, 650978], [651652, 651704],
  [655000, 655019], [655021, 655058],
]
const HIPERCARD = new Set(['384100', '384140', '384160', '606282', '637095', '637568', '637599', '637609', '637612'])
const PREFIXES: [CardBrandId, RegExp][] = [
  ['amex', /^3[47]/],
  ['diners', /^3(0[0-5]|[689])/],
  ['jcb', /^35/],
  ['mastercard', /^(5[1-5]|222[1-9]|22[3-9]|2[3-6]|27[01]|2720)/],
  ['visa', /^4/],
]

export const onlyDigits = (v: string) => v.replace(/\D/g, '')

/** A guess from the first digit; exact from the sixth. */
export function detectBrand(number: string): CardBrand {
  const d = onlyDigits(number)
  if (d.length >= 6) {
    const six = d.slice(0, 6)
    if (ELO.some(([a, b]) => +six >= a && +six <= b)) return 'elo'
    if (HIPERCARD.has(six)) return 'hipercard'
  } else if (/^(509|5067|650|6516|655)/.test(d)) return 'elo'
  return PREFIXES.find(([, re]) => re.test(d))?.[0] ?? null
}

/** Size of the groups printed on the card (Amex: 4-6-5; Diners: 4-6-4). */
export const cardGroups = (brand: CardBrand) => (brand === 'amex' ? [4, 6, 5] : brand === 'diners' ? [4, 6, 4] : [4, 4, 4, 4])
export const cardLength = (brand: CardBrand) => cardGroups(brand).reduce((a, b) => a + b, 0)
export const cvvLength = (brand: CardBrand) => (brand === 'amex' ? 4 : 3)

/** Check digit (Luhn). */
export function luhn(v: string) {
  const sum = [...onlyDigits(v)].reverse().reduce((acc, ch, i) => {
    const n = Number(ch) * (i % 2 ? 2 : 1)
    return acc + (n > 9 ? n - 9 : n)
  }, 0)
  return sum % 10 === 0
}
