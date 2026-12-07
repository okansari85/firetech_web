// Mevcut yapı önerileri (Bina Yangın Yönetmeliği) — seçim testleri. Çalıştır: node scripts/oneri-test.mjs
// shortcut: TS dosyaları nuxt'un bağımlılığı jiti ile yüklenir (scripts/depolama-test.mjs ile aynı); jiti kalkarsa ekle.
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { createJiti } from 'jiti'

const kok = fileURLToPath(new URL('..', import.meta.url))
const jiti = createJiti(import.meta.url, { alias: { '~': kok }, fsCache: false })
const { hesapla, mevcutSoru, byyOnerileri, toplanmaKisi } = await jiti.import('~/utils/onDegerlendirmeMotoru.ts')

let gecen = 0, toplam = 0
const test = (ad, f) => { toplam++; try { f(); gecen++; console.log(`PASS ${ad}`) } catch (e) { console.log(`FAIL ${ad}: ${e.message}`) } }
const nolar = (esas, c) => {
  const d = { esas, c: { digerVar: 'hayir', ...c } }
  assert.equal(mevcutSoru(d), null, `akış bitmedi: ${mevcutSoru(d)?.id}`)
  return byyOnerileri(d.c, hesapla(d).kullanimlar).map(o => o.no)
}
const HER = [1, 2, 4, 7, 8, 9, 10, 11]
const konut = y => nolar('konut', { konutTuru: 'apartman', konutAltTuru: 'a1', yukseklik: y })

test('Konut 30,50–51,50 → #12, #13 var; #23 yok; konut dışı öneriler yok', () => {
  const n = konut('30_50_51_50')
  for (const x of [12, 13, ...HER, 30, 31]) assert.ok(n.includes(x), `#${x}`)
  for (const x of [15, 16, 23]) assert.ok(!n.includes(x), `#${x}`)
})
test('Konut <30,50 → #12 yok, yalnız her yapı + varsa', () => assert.deepEqual(konut('lt_30_50'), [30, 31, ...HER]))
test('Konut ≥51,50 → #12, #13, #23', () => { const n = konut('ge_51_50'); for (const x of [12, 13, 23]) assert.ok(n.includes(x), `#${x}`) })
test('Sıra: özel → varsa → her yapı', () => assert.deepEqual(konut('ge_51_50'), [12, 13, 23, 30, 31, ...HER]))
test('Konaklama >25 oda → #22, #17, #15, #16', () => {
  const n = nolar('konaklama', { konaklamaTuru: 'otel', oda: 'gt_25' })
  for (const x of [15, 16, 17, 22]) assert.ok(n.includes(x), `#${x}`)
})
test('Konaklama ≤25 oda → #22 yok', () => assert.ok(!nolar('konaklama', { konaklamaTuru: 'otel', oda: 'le_25' }).includes(22)))
const yuksek = tesis => nolar('yuksek', { yhFaaliyetler: { madde: ['sivi'], tesis: [tesis], islem: ['satis'] }, yhIliski: 'esas' })
test('Yüksek tehlike → #24, #25', () => { const n = yuksek('kimyasal_depo'); assert.ok(n.includes(24) && n.includes(25)); assert.ok(!n.includes(26) && !n.includes(27)) })
test('Akaryakıt istasyonu → #27; LPG tesisi → #26', () => { assert.ok(yuksek('akaryakit_istasyon').includes(27)); assert.ok(yuksek('lpg_tesis').includes(26)) })
test('Hastane → #18, #20; okul → #19, #21; kreş → #19 var, #21 yok', () => {
  const k = t => nolar('kurumsal', { kurumsalTuru: t, yerlesim: 'tek', alan: 'le_1000' })
  const h = k('hastane'), o = k('okul'), kr = k('kres')
  assert.ok(h.includes(18) && h.includes(20)); assert.ok(o.includes(19) && o.includes(21)); assert.ok(kr.includes(19) && !kr.includes(21))
})
test('Site → #14', () => assert.ok(nolar('konut', { konutTuru: 'site', siteKullanici: 'oturan', siteTuru: 's2', blokAdi: '', yukseklik: 'lt_30_50' }).includes(14)))
test('Karma: konut + iki büro + konaklama → aynı öneri bir kez', () => {
  const n = nolar('konut', { konutTuru: 'apartman', konutAltTuru: 'a1', yukseklik: 'ge_51_50', digerVar: 'evet',
    diger_1: 'buro', d_buroTuru: 'b4', iliski_buro: 'ayni', digerDaha_1: 'evet',
    diger_2: 'buro', d2_buroTuru: 'b7', iliski2_buro: 'ayni', digerDaha_2: 'evet',
    diger_3: 'konaklama', d3_konaklamaTuru: 'otel', iliski3_konaklama: 'ayni', digerDaha_3: 'hayir', alan: 'gt_1000', oda: 'gt_25' })
  assert.equal(new Set(n).size, n.length, `tekrar: ${n}`)
  for (const x of [12, 13, 15, 16, 17, 22, 23]) assert.ok(n.includes(x), `#${x}`)
})

test('EK-5: terminal 1,5 m²/kişi; müze ve spor net alan', () => {
  assert.equal(toplanmaKisi({ toplanmaTuru: 'gar', toplanmaAlani: 75 }).kisi, 50)
  assert.match(toplanmaKisi({ toplanmaTuru: 'muze', toplanmaAlani: 250 }).aciklama, /250 m² net ÷ 5/)
  assert.match(toplanmaKisi({ toplanmaTuru: 'spor', toplanmaAlani: 150 }).aciklama, /150 m² net ÷ 3/)
})

console.log(`${gecen}/${toplam} geçti`)
assert.equal(gecen, toplam)
