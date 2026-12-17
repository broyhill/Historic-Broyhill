// Tests for the identification lib: npm test
import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { createServer } from 'vite'

const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] } })
const lib = await vite.ssrLoadModule('/src/ui/card-id/index.ts')
const identify = await lib.loadCardIdentifier()
after(() => vite.close())

const is = (number, brand, issuer, tier, type = 'credit') => {
  const c = identify(number)
  assert.deepEqual([c.brand, c.issuer?.name ?? null, c.tier, c.type], [brand, issuer, tier, type], number)
}

test('bank, tier and type of the main issuers', () => {
  is('5200 48', 'mastercard', 'Nubank', 'Black')
  is('516220', 'mastercard', 'Nubank', 'Gold')
  is('555829', 'mastercard', 'Nubank', 'Platinum')
  is('533129', 'mastercard', 'Inter', 'Black')
  is('538164', 'mastercard', 'C6 Bank', 'Platinum')
  is('407237', 'visa', 'Itaú', 'Infinite')
  is('407302', 'visa', 'Santander', 'Signature')
  is('499818', 'visa', 'XP', 'Infinite')
  is('509068', 'elo', 'Banco do Brasil', 'Nanquim')
  is('451996', 'visa', 'Mercado Pago', 'Classic')
  is('466763', 'visa', 'XP', 'Electron', 'debit')
})
test('commercial name and labels', () => {
  assert.equal(lib.tierLabel(identify('520048')), 'Black · Ultravioleta')
  assert.equal(lib.typeLabel(identify('515906')), 'Prepaid')
  assert.equal(lib.typeLabel(identify('533412')), 'Credit business')
})
test('fewer than 6 digits: network only', () => {
  const c = identify('52004')
  assert.deepEqual([c.brand, c.issuer, c.matched], ['mastercard', null, 0])
  assert.equal(identify('').brand, null)
})
test('a BIN outside the base does not make up a bank', () => {
  const c = identify('4000000000000002')
  assert.deepEqual([c.brand, c.issuer, c.tier, c.type, c.matched], ['visa', null, '', null, 0])
})
test('your 8-digit table wins over the 6-digit one, which wins over the base', () => {
  const own = { 52004812: { tier: 'Platinum', level: 2 }, 520048: { tier: 'Gold', level: 1 } }
  assert.deepEqual([identify('5200481', own).tier, identify('5200481', own).matched], ['Gold', 6])
  assert.deepEqual([identify('52004812', own).tier, identify('52004812', own).matched], ['Platinum', 8])
  assert.equal(identify('52004812', own).issuer.name, 'Nubank')
})
test('the network rule agrees with the whole base', async () => {
  const data = (await vite.ssrLoadModule('/src/ui/card-id/bins.br.json')).default
  let bin = 0
  const wrong = []
  for (const e of data.bins.split(',')) {
    bin += parseInt(e.split('.')[0], 36)
    const { brand } = identify(String(bin))
    if (['visa', 'mastercard', 'elo', 'amex', 'hipercard'].includes(brand) && lib.detectBrand(String(bin)) !== brand) wrong.push(`${bin} ${brand} ${lib.detectBrand(String(bin))}`)
  }
  // Six Elo BINs in ranges that are not its own: only the base knows them.
  assert.deepEqual(wrong, ['603688 elo null', '603690 elo null', '636117 elo null', '637470 elo null', '637472 elo null', '637473 elo null'])
})
test('correcting the bank swaps the issuer and rebuilds the commercial name', () => {
  const inter = identify.issuers.find((i) => i.id === 'inter')
  const c = lib.withIssuer(identify('520048'), inter)
  assert.deepEqual([c.issuer.name, lib.tierLabel(c)], ['Inter', 'Black'])
})
test('Luhn, lengths and CVV', () => {
  assert.ok(lib.luhn('4111 1111 1111 1111'))
  assert.ok(!lib.luhn('4111 1111 1111 1112'))
  assert.deepEqual([lib.cardLength('amex'), lib.cardLength('diners'), lib.cardLength('visa'), lib.cvvLength('amex')], [15, 14, 16, 4])
})
test('readable text on both colors of every bank (contrast ≥ 4.5)', () => {
  const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0)
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
  const low = []
  for (const issuer of identify.issuers.filter((i) => lib.hasIssuerSkin(i.id))) for (const level of [0, 1, 2, 3, 4]) {
    const s = lib.skinFor({ ...lib.brandOnly('4'), issuer, level })
    for (const c of [s.from, s.to]) if (ratio(c, s.fg) < 4.5) low.push(`${issuer.id} ${level} ${c} ${ratio(c, s.fg).toFixed(2)}`)
  }
  assert.deepEqual(low, [])
})
