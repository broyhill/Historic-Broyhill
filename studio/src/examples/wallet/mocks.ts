import { cardLength, detectBrand, luhn, type CardIdentity, type SavedCard } from '@/ui'

/** Completes the first digits with zeros and the check digit: for demo purposes only. */
export function sampleNumber(bin: string) {
  const body = bin.padEnd(cardLength(detectBrand(bin)) - 1, '0')
  return body + [...'0123456789'].find((d) => luhn(body + d))
}

export const EXAMPLES: { label: string; bin: string }[] = [
  { label: 'Mastercard Black', bin: '520048' },
  { label: 'Visa Infinite', bin: '407237' },
  { label: 'Mastercard Gold', bin: '516220' },
  { label: 'Visa Signature', bin: '407302' },
  { label: 'Mastercard Platinum', bin: '538164' },
  { label: 'Amex', bin: '376411' },
  { label: 'Not in the base', bin: '400000' },
]

const credit = { type: 'credit', prepaid: false, business: false, matched: 6 } as const
const card = (id: string, last4: string, expiry: string, identity: Pick<CardIdentity, 'brand' | 'issuer' | 'tier' | 'level' | 'product'>): SavedCard => ({ id, last4, expiry, name: 'Helena Duarte', identity: { ...credit, ...identity } })

export const INITIAL_WALLET: SavedCard[] = [
  card('signature', '0913', '03/29', { brand: 'visa', issuer: null, tier: 'Signature', level: 3 }),
  card('black', '7724', '11/27', { brand: 'mastercard', issuer: null, tier: 'Black', level: 4 }),
  card('amex', '3358', '06/30', { brand: 'amex', issuer: null, tier: 'Green', level: 1 }),
  card('gold', '4242', '08/30', { brand: 'mastercard', issuer: null, tier: 'Gold', level: 1 }),
]
