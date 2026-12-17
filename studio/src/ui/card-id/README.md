# card-id

Identifies the network, issuing bank, tier (Black, Infinite, Platinum…) and type (credit, debit, prepaid, business) of Brazilian cards from their first digits. No dependencies and no DOM: copy this folder to any TypeScript project that imports JSON (Vite, Next, webpack).

```ts
import { loadCardIdentifier, tierLabel, typeLabel } from './card-id'

const identify = await loadCardIdentifier() // downloads the base once, as a separate file
const card = identify('5200 48')

card.brand        // 'mastercard'
card.issuer       // { id: 'nubank', name: 'Nubank', code: '260' }
card.tier         // 'Black'
card.level        // 4 (0 entry … 4 top)
tierLabel(card)   // 'Black · Ultravioleta'
typeLabel(card)   // 'Credit'
card.matched      // 6 (digits that matched; 0 = network only)
```

| Function | Use |
|---|---|
| `detectBrand(number)` | Network only, without downloading the base. Works for cards from any country |
| `cardGroups`, `cardLength`, `cvvLength`, `luhn` | Masking and validation |
| `withIssuer(card, issuer)` | Manual bank correction |
| `skinFor(card)` | Card colors (approximations of the brands) |
| `createCardIdentifier(data)` | Uses another base in the same format |

In React, use `useCardIdentity` and `CardWallet`, in `src/ui/payment`.

## 6 or 8 digits

Since 2022 issuers may use 8-digit BINs, but we found no reliable public base with them. The base here has 6. If your acquirer provides a table, pass it in: 8-digit prefixes win over 6-digit ones, which win over the base.

```ts
const TABLE = { '52004812': { tier: 'Platinum', level: 2 } } as const
identify(number, TABLE)
```

## Coverage

7,568 BINs and 214 issuers, Brazil only. Share of BINs with a bank / with a tier:

| Network | BINs | Bank | Tier |
|---|---|---|---|
| Visa | 2174 | 93% | 88% |
| Mastercard | 1946 | 97% | 79% |
| Elo | 1457 | 35% | 69% |
| Maestro | 940 | 3% | 86% |
| Diners Club | 552 | 0% | 70% |
| Amex | 341 | 47% | 25% |
| Hipercard | 8 | 100% | 38% |

This is the share of BINs in the base, not of cards in circulation. Banks change hands and BINs change use: treat the result as a visual hint, let people correct it, and do not base billing or fraud decisions on it.

## Privacy

The lookup happens on the device; the number is never sent. To show saved cards, store the identification result and the last 4 digits, never the full number.

## Source

[bin-list-data](https://github.com/venelinkochev/bin-list-data), by Venelin Kochev, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (February 2025). Filtered to Brazil, with normalized issuers and tiers, plus 3 Nubank BINs. Keep this credit when copying the folder. To update: `node scripts/build-card-bins.mjs <csv or URL>`.
