// Generates src/ui/card-id/bins.br.json from a CSV in the bin-list-data format
// (BIN,Brand,Type,Category,Issuer,…,isoCode2,…).
//   node scripts/build-card-bins.mjs <file.csv | URL>
// Source used: https://raw.githubusercontent.com/venelinkochev/bin-list-data/master/bin-list-data.csv (CC BY 4.0)
import { readFileSync, writeFileSync } from 'node:fs'

const src = process.argv[2]
if (!src) { console.error('Usage: node scripts/build-card-bins.mjs <file.csv | URL>'); process.exit(1) }
const csv = /^https:/.test(src) ? await fetch(src).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.text() }) : readFileSync(src, 'utf8')

const parseLine = (l) => [...l.matchAll(/("([^"]*)"|[^,]*)(,|$)/g)].map((m) => m[2] ?? m[1])
const [head, ...lines] = csv.split(/\r?\n/).filter(Boolean)
const cols = parseLine(head)
const at = (name) => cols.indexOf(name)
const [BIN, BRAND, TYPE, CATEGORY, ISSUER, ISO] = ['BIN', 'Brand', 'Type', 'Category', 'Issuer', 'isoCode2'].map(at)

// id | name | clearing code (for the logo) | pattern in the issuer name. The first match wins.
const ISSUERS = String.raw`nubank|Nubank|260|^NU PAGAMENTOS
inter|Inter|077|^BANCO INTER,|INTERMEDIUM
c6|C6 Bank|336|BANCO C6
itau|Itaú|341|ITAU(?!.*CBD)|^UNIBANCO
itaucbd|Itaú CBD (Pão de Açúcar)||ITAU CBD
bradescard|Bradescard|237|BRADESCARD|BANCO IBI
bradesco|Bradesco|237|BRADESCO|BANCO HSBC|^HSBC BANK BRASIL
santander|Santander|033|SANTANDER|BANCO REAL$|ABN-AMRO
bb|Banco do Brasil|001|^BANCO DO BRASIL
caixa|Caixa|104|CAIXA ECONOMICA
btg|BTG Pactual|208|BTG
xp|XP|348|^BANCO XP
picpay|PicPay|380|PICPAY
mercadopago|Mercado Pago|323|MERCADO ?PAGO
neon|Neon|536|^NEON
will|Will Bank||^WILL
digio|Digio|335|DIGIO|CBSS|COMPANHIA BRASILEIRA DE SOLUCOES E SERV
porto|Porto Bank||PORTOSEG
carrefour|Banco Carrefour|368|BANCO CSF
sicoob|Sicoob|756|SICOOB|COOPERATIVO DO BRASIL
sicredi|Sicredi|748|SICREDI
safra|Safra|422|SAFRA
pan|Banco Pan|623|BANCO PAN
original|Banco Original|212|ORIGINAL
pagbank|PagBank|290|PAGSEGURO
bv|BV|655|BANCO BV|BV FINANCEIRA|VOTORANTIM
bmg|BMG|318|BMG
banrisul|Banrisul|041|BANRISUL|RIO GRANDE DO SUL
brb|BRB|070|BANCO DE BRASILIA
bs2|BS2|218|BS2
agibank|Agibank|121|AGIBANK
mercantil|Mercantil|389|MERCANTIL DO BRASIL
credicard|Credicard||CREDICARD
citi|Citibank|745|CITIBANK
banestes|Banestes|021|BANESTES
bnb|Banco do Nordeste|004|NORDESTE
banpara|Banpará|037|ESTADO DO PARA
banese|Banese|047|BANESE|SERGIPE
basa|Banco da Amazônia|003|AMAZONIA
daycoval|Daycoval|707|DAYCOVAL
unicred|Unicred|136|UNICRED
realize|Realize (Renner)||REALIZE|A J RENNER
pernambucanas|Pernambucanas||PERNAMBUCANAS
midway|Midway (Riachuelo)||MIDWAY
afinz|Afinz||AFINZ|SOROCRED
triangulo|Tribanco|634|TRIANGULO
genial|Genial|125|GENIAL
rendimento|Rendimento|633|RENDIMENTO
alelo|Alelo||ALELO
ticket|Ticket (Edenred)||EDENRED|TICKET
cabal|Cabal||CABAL
gol|Gol||^GOL LINHAS
99pay|99Pay||99PAY
cloudwalk|InfinitePay||CLOUDWALK
stone|Stone|197|^STONE
asaas|Asaas|461|ASAAS
cora|Cora|403|^CORA
stark|Stark Bank|462|STARK
flash|Flash||^FLASH
swap|Swap||^SWAP
dock|Dock||^DOCK
clara|Clara||^CLARA
efi|Efí|364|^EFI
cetelem|Cetelem||CETELEM
omni|Omni|613|^OMNI
sofisa|Sofisa|637|SOFISA
modal|Modal|746|MODAL
master|Master|243|BANCO MASTER
bnp|BNP Paribas|752|BNP
banqi|banQi||BANQI`.split('\n').map((l) => { const [id, name, code, ...re] = l.split('|'); return { id, name, code, re: new RegExp(re.join('|')) } })

// Acquirers, networks and markers that are not the cardholder's bank.
const UNKNOWN = /^$|^NEWELO$|DISPONIVEL|NAO IDENTIFICADO|^DC BRAZIL|DINERS CLUB|MAESTRO INTER|^AMERICAN EXPRESS|HDQTRS|^BANCO MULTIPLO$|^CREDITO, S|HUB SITE|CENTER OWNED|^CSU|REDECARD|^CIELO|^ISSUER|MASTERCARD|^VISA|DEBIT ISIS|LATIN AMERICA|^PJ PAYMENT/
const BRANDS = { VISA: 'visa', MASTERCARD: 'mastercard', MAESTRO: 'maestro', ELO: 'elo', 'AMERICAN EXPRESS': 'amex', HIPERCARD: 'hipercard', 'DINERS CLUB INTERNATIONAL': 'diners', CABAL: 'cabal', JCB: 'jcb', 'CHINA UNION PAY': 'unionpay', AURA: 'aura' }
const SMALL = new Set(['DO', 'DA', 'DE', 'DOS', 'DAS', 'E', 'OF', 'AND', 'PARA'])
const ACRONYM = new Set(['ACG', 'ASA', 'BBC', 'BCR', 'BIZ', 'BTR', 'CCB', 'DM', 'GFS', 'HS', 'HUB', 'ICBC', 'N26', 'NBC', 'PLC', 'QI'])

function cleanName(raw) {
  const s = raw.replace(/\*+.*?\*+|\*|\(OFFBOARDING\)|- OFFBOARDING/g, '')
    .split(/,? S[./]?A\b|,? LTDA| INSTITUICAO| SOCIEDADE| CREDITO,? FIN| SOLUCOES| MEIOS DE| SERVICOS| ADMINISTRADORA| PAGAMENTOS/)[0]
    .replace(/^[\s,.-]+|[\s,.-]+$/g, '').replace(/ DE$/, '')
  return s.split(/\s+/).filter(Boolean).map((w, i) => (ACRONYM.has(w) ? w : i && SMALL.has(w) ? w.toLowerCase() : w[0] + w.slice(1).toLowerCase())).join(' ')
}
function issuerOf(raw) {
  const s = raw.trim()
  if (UNKNOWN.test(s)) return null
  const known = ISSUERS.find((i) => i.re.test(s))
  if (known) return [known.id, known.name, known.code]
  const name = cleanName(s)
  return name ? [name.toLowerCase().replace(/\W+/g, '-'), name, ''] : null
}

// Level: 0 entry · 1 gold · 2 platinum · 3 premium · 4 top
const TIERS = [
  ['NANQUIM DINERS', 'Nanquim Diners Club', 4], ['NANQUIM', 'Nanquim', 4], ['WORLD ELITE', 'World Elite', 4], ['BLACK', 'Black', 4], ['INFINITE', 'Infinite', 4], ['CENTURION', 'Centurion', 4],
  ['SIGNATURE', 'Signature', 3], ['GRAFITE', 'Grafite', 3], ['WORLD', 'World', 3], ['PLATINUM', 'Platinum', 2], ['TITANIUM', 'Titanium', 2], ['GOLD', 'Gold', 1], ['MAIS', 'Mais', 1],
  ['GREEN', 'Green', 0], ['CLASSIC', 'Classic', 0], ['ELECTRON', 'Electron', 0], ['BASIC', 'Básico', 0], ['STANDARD', 'Standard', 0],
].map(([k, label, level]) => [new RegExp(`\\b${k}\\b`), label, level])

/** [tier, level, business, prepaid]. The source has translated Elo names (NANJING = Nanquim). */
function tierOf(raw) {
  const c = raw.replace('NANJING', 'NANQUIM').replace('ELO MORE', 'MAIS').replace('GRAPHITE', 'GRAFITE')
  const business = /BUSINESS|CORPORATE|EMPRESARIAL|PURCHAS|SUPPLIER|COMMERCIAL|CENTRAL TRAVEL|PJ /.test(c)
  const prepaid = /PREPAID|GIFT|ALIMENTACAO|FOOD|MEAL|REFEICAO/.test(c)
  const hit = TIERS.find(([re]) => re.test(c))
  if (hit) return [hit[1], hit[2], business, prepaid]
  if (/ALIMENTACAO|FOOD/.test(c)) return ['Alimentação', 0, business, true]
  if (/GIFT/.test(c)) return ['Presente', 0, business, true]
  if (/BUSINESS/.test(c)) return ['Business', 1, true, prepaid]
  if (/CORPORATE/.test(c)) return ['Corporate', 2, true, prepaid]
  return ['', 0, business, prepaid]
}

const rows = new Map()
for (const line of lines) {
  const f = parseLine(line)
  const brand = BRANDS[f[BRAND]]
  if (f[ISO] !== 'BR' || !brand || !/^\d{6}$/.test(f[BIN])) continue
  rows.set(+f[BIN], { brand, issuer: issuerOf(f[ISSUER]), debit: f[TYPE] === 'DEBIT', tier: tierOf(f[CATEGORY]) })
}
// Missing from the source and listed at https://fyatu.com/bins/issuer/nu-pagamentos-sa/
for (const [bin, debit, category] of [[528892, true, 'STANDARD'], [555825, false, 'GOLD'], [555829, false, 'PLATINUM']]) {
  if (!rows.has(bin)) rows.set(bin, { brand: 'mastercard', issuer: ['nubank', 'Nubank', '260'], debit, tier: tierOf(category) })
}

const brands = [...new Set(Object.values(BRANDS))].sort()
const issuers = new Map(), tiers = new Map(), combos = new Map()
const indexIn = (map, key, value) => { if (!map.has(key)) map.set(key, { i: map.size, value }); return map.get(key).i }
let prev = 0
const bins = [...rows].sort((a, b) => a[0] - b[0]).map(([bin, r]) => {
  const [label, level, business, prepaid] = r.tier
  const combo = [brands.indexOf(r.brand), r.issuer ? indexIn(issuers, r.issuer[0], r.issuer) : -1, indexIn(tiers, `${label}|${level}`, [label, level]), (r.debit ? 1 : 0) + (prepaid ? 2 : 0) + (business ? 4 : 0)]
  const out = `${(bin - prev).toString(36)}.${indexIn(combos, combo.join(), combo).toString(36)}`
  prev = bin
  return out
}).join(',')

const values = (map) => [...map.values()].map((v) => v.value)
const data = { source: 'bin-list-data, by Venelin Kochev (https://github.com/venelinkochev/bin-list-data), CC BY 4.0. Filtered to Brazil, with normalized issuers and tiers.', brands, tiers: values(tiers), issuers: values(issuers), combos: values(combos), bins }
writeFileSync(new URL('../src/ui/card-id/bins.br.json', import.meta.url), JSON.stringify(data) + '\n')
console.log(`${rows.size} BINs, ${issuers.size} issuers`)
