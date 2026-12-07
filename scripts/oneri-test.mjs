// Mevcut yapı önerileri (Bina Yangın Yönetmeliği) — seçim testleri. Çalıştır: node scripts/oneri-test.mjs
// shortcut: TS dosyaları nuxt'un bağımlılığı jiti ile yüklenir (scripts/depolama-test.mjs ile aynı); jiti kalkarsa ekle.
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { createJiti } from 'jiti'

const kok = fileURLToPath(new URL('..', import.meta.url))
const jiti = createJiti(import.meta.url, { alias: { '~': kok }, fsCache: false })
const { hesapla, mevcutSoru, byyOnerileri, byyZorunluluklari } = await jiti.import('~/utils/onDegerlendirmeMotoru.ts')
const V = await jiti.import('~/data/onDegerlendirme.ts')

let gecen = 0, toplam = 0
const test = (ad, f) => { toplam++; try { f(); gecen++; console.log(`PASS ${ad}`) } catch (e) { console.log(`FAIL ${ad}: ${e.message}`) } }
// Yeni yönetmelik soruları (şarj, GES) varsayılan "yok"; periyodu etkilemez
const tamam = (esas, c) => {
  const d = { esas, c: { digerVar: 'hayir', byySarj: 'yok', byyGes: 'yok', ...c } }
  assert.equal(mevcutSoru(d), null, `akış bitmedi: ${mevcutSoru(d)?.id}`)
  return d
}
const nolar = (esas, c) => { const d = tamam(esas, c); return byyOnerileri(d.c, hesapla(d).kullanimlar).map(o => o.no) }
const kodlar = (esas, c) => { const d = tamam(esas, c); return byyZorunluluklari(d.c, hesapla(d).kullanimlar).map(o => o.kod) }
const HER = [1, 2, 4, 7, 8, 9, 10, 11]
const konut = y => nolar('konut', { konutTuru: 'apartman', konutAltTuru: 'a1', yukseklik: y })

test('Konut 30,50–51,50 → #13 var; #23 yok; konut dışı öneriler yok', () => {
  const n = konut('30_50_51_50')
  for (const x of [13, ...HER]) assert.ok(n.includes(x), `#${x}`)
  for (const x of [15, 16, 23]) assert.ok(!n.includes(x), `#${x}`)
})
test('Konut <30,50 → yalnız her yapı', () => assert.deepEqual(konut('lt_30_50'), HER))
test('Konut ≥51,50 → #13, #23', () => { const n = konut('ge_51_50'); for (const x of [13, 23]) assert.ok(n.includes(x), `#${x}`) })
test('Sıra: özel → her yapı', () => assert.deepEqual(konut('ge_51_50'), [13, 23, ...HER]))
test('Konaklama >25 oda → #22, #17, #15, #16', () => {
  const n = nolar('konaklama', { konaklamaTuru: 'otel', oda: 'gt_25' })
  for (const x of [15, 16, 17, 22]) assert.ok(n.includes(x), `#${x}`)
})
test('Konaklama ≤25 oda → #22 yok', () => assert.ok(!nolar('konaklama', { konaklamaTuru: 'otel', oda: 'le_25' }).includes(22)))
const yuksek = tesis => nolar('yuksek', { yhFaaliyetler: { madde: ['sivi'], tesis: [tesis], islem: ['satis'] }, yhIliski: 'esas' })
test('Yüksek tehlike → #24', () => { const n = yuksek('kimyasal_depo'); assert.ok(n.includes(24)); assert.ok(!n.includes(26) && !n.includes(27)) })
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
  for (const x of [13, 15, 16, 17, 22, 23]) assert.ok(n.includes(x), `#${x}`)
})

// ── Yeni yönetmelikle gelen zorunluluklar (BYY_ZORUNLULUKLAR) ───────────────────
test('Önerilerde #12, #25, #30, #31 yok', () => assert.deepEqual(V.BYY_ONERILER.map(o => o.no).filter(x => [12, 25, 30, 31].includes(x)), []))
test('Şarj ve GES soruları son iki soru, kullanım sorularından sonra', () => {
  const d = { esas: 'konut', c: { konutTuru: 'apartman', konutAltTuru: 'a1', yukseklik: 'lt_30_50', digerVar: 'hayir' } }
  assert.equal(mevcutSoru(d).id, 'byySarj'); assert.equal(mevcutSoru({ ...d, c: { ...d.c, byySarj: 'yok' } }).id, 'byyGes')
  assert.deepEqual(mevcutSoru(d).secenekler.map(o => o.deger), ['var', 'kurulacak', 'yok'])
})
test('Eski kayıt (eskiKayit) → şarj / GES sorulmaz, sonuca gider', () => {
  const d = { esas: 'konut', c: { konutTuru: 'apartman', konutAltTuru: 'a1', yukseklik: 'lt_30_50', digerVar: 'hayir', eskiKayit: true } }
  assert.equal(mevcutSoru(d), null)
})
test('Konut 30,50–51,50 → a (algılama + söndürücü)', () => assert.deepEqual(kodlar('konut', { konutTuru: 'apartman', konutAltTuru: 'a1', yukseklik: '30_50_51_50' }), ['konut']))
test('Konut ≥51,50 → a', () => assert.deepEqual(kodlar('konut', { konutTuru: 'apartman', konutAltTuru: 'a1', yukseklik: 'ge_51_50' }), ['konut']))
test('Konut <30,50, şarj yok, GES yok → hiçbiri (yalnız "ek tedbir getirmiyor")', () => {
  assert.deepEqual(kodlar('konut', { konutTuru: 'apartman', konutAltTuru: 'a1', yukseklik: 'lt_30_50' }), [])
  assert.equal(V.BYY_ZORUNLULUK_METIN.yok, 'Yeni yönetmelik mevcut yapınıza ek tedbir getirmiyor.'); assert.equal(V.BYY_ZORUNLULUK_METIN.yokDayanak, 'Md. 141/1')
})
test('Şarj kurulacak → b; var → b; GES var → c; kurulacak → c', () => {
  const b = { buroTuru: 'b4', alan: 'le_1000' }
  assert.deepEqual(kodlar('buro', { ...b, byySarj: 'kurulacak' }), ['sarj']); assert.deepEqual(kodlar('buro', { ...b, byySarj: 'var' }), ['sarj'])
  assert.deepEqual(kodlar('buro', { ...b, byyGes: 'var' }), ['ges']); assert.deepEqual(kodlar('buro', { ...b, byyGes: 'kurulacak' }), ['ges'])
})
test('Yüksek tehlike → d', () => assert.deepEqual(kodlar('yuksek', { yhFaaliyetler: { madde: ['sivi'], tesis: ['kimyasal_depo'], islem: ['satis'] }, yhIliski: 'esas' }), ['tehlikeli']))
test('Büro + aynı yapıda yüksek tehlikeli bölüm → d', () => assert.ok(kodlar('buro', { buroTuru: 'b4', alan: 'le_1000', digerVar: 'evet', diger_1: 'yuksek',
  d_yhFaaliyetler: { madde: ['gaz'], tesis: ['lpg_tup'], islem: ['satis'] }, iliski_yuksek: 'ayni', d_yhMod: 'faaliyet', digerDaha_1: 'hayir' }).includes('tehlikeli')))
test('Cezaevi / tutukevi / ıslahevi → e (ceza), periyot aynı', () => {
  for (const t of ['ceza', 'tutukevi', 'islahevi']) {
    const c = { kurumsalTuru: t, yerlesim: 'tek', alan: 'gt_1000' }
    assert.deepEqual(kodlar('kurumsal', c), ['ceza'], t)
    const d = tamam('kurumsal', c), d2 = tamam('kurumsal', { ...c, kurumsalTuru: 'okul' })
    assert.equal(hesapla(d).nihai, hesapla(d2).nihai, t)
  }
})
test('Enerji üretim tesisi / rafineri → e (enerji), periyot aynı', () => {
  assert.deepEqual(['e16', 'e17'].map(x => V.END_TURU.find(o => o.deger === x).etiket), ['Enerji Üretim Tesisi', 'Rafineri'])
  for (const t of ['e16', 'e17']) {
    const c = { endTuru: t, endTehlike: 'orta' }
    assert.deepEqual(kodlar('endustri', c), ['enerji'], t)
    assert.equal(hesapla(tamam('endustri', c)).nihai, hesapla(tamam('endustri', { ...c, endTuru: 'e1' })).nihai)
  }
  assert.deepEqual(kodlar('endustri', { endTuru: 'e1', endTehlike: 'orta' }), [])
})
test('Şarj / GES cevabı periyodu değiştirmez', () => {
  const c = { konutTuru: 'apartman', konutAltTuru: 'a1', yukseklik: '30_50_51_50' }
  const p = hesapla(tamam('konut', c)).nihai
  for (const s of ['var', 'kurulacak', 'yok']) for (const g of ['var', 'kurulacak', 'yok']) assert.equal(hesapla(tamam('konut', { ...c, byySarj: s, byyGes: g })).nihai, p)
})
test('Karma: konut ≥51,50 + iki büro + iki yüksek tehlikeli + iki cezaevi bölümü + şarj + GES → her madde bir kez', () => {
  const k = kodlar('konut', { konutTuru: 'apartman', konutAltTuru: 'a1', yukseklik: 'ge_51_50', digerVar: 'evet', byySarj: 'var', byyGes: 'kurulacak',
    diger_1: 'buro', d_buroTuru: 'b4', iliski_buro: 'ayni', digerDaha_1: 'evet',
    diger_2: 'buro', d2_buroTuru: 'b7', iliski2_buro: 'ayni', digerDaha_2: 'evet',
    diger_3: 'yuksek', d3_yhFaaliyetler: { madde: ['gaz'], tesis: ['lpg_tup'], islem: ['satis'] }, iliski3_yuksek: 'ayni', d3_yhMod: 'faaliyet', digerDaha_3: 'evet',
    diger_4: 'yuksek', d4_yhFaaliyetler: { madde: ['sivi'], tesis: ['kimyasal_depo'], islem: ['depolama'] }, iliski4_yuksek: 'ayni', d4_yhMod: 'faaliyet', digerDaha_4: 'evet',
    diger_5: 'kurumsal', d5_kurumsalTuru: 'ceza', iliski5_kurumsal: 'ayni', digerDaha_5: 'evet',
    diger_6: 'kurumsal', d6_kurumsalTuru: 'tutukevi', iliski6_kurumsal: 'ayni', digerDaha_6: 'hayir', alan: 'gt_1000' })
  assert.deepEqual(k, ['konut', 'sarj', 'ges', 'tehlikeli', 'ceza'])
})

// ── Analiz başlıkları: şarj / GES (BYY_ANALIZ_BASLIKLARI), sınır 10 ──────────────
const basliklar = (esas, c) => hesapla(tamam(esas, c)).basliklar
const [SARJ, GES] = V.BYY_ANALIZ_BASLIKLARI.map(b => b.baslik)
const BURO = { buroTuru: 'b4', alan: 'le_1000' }
test('Başlık sınırı 10', () => assert.equal(V.ANALIZ_BASLIK_SINIRI, 10))
test('Şarj var → şarj başlığı; GES yok → GES başlığı yok', () => { const b = basliklar('buro', { ...BURO, byySarj: 'var' }); assert.ok(b.includes(SARJ)); assert.ok(!b.includes(GES)) })
test('GES kurulacak → GES başlığı', () => assert.ok(basliklar('buro', { ...BURO, byyGes: 'kurulacak' }).includes(GES)))
test('Şarj yok, GES yok → ikisi de yok', () => { const b = basliklar('buro', BURO); assert.ok(!b.includes(SARJ) && !b.includes(GES)) })
test('Karma + şarj + GES → en fazla 10, sonda şarj, GES; tekrar yok', () => {
  const b = basliklar('konut', { konutTuru: 'apartman', konutAltTuru: 'a1', yukseklik: 'ge_51_50', digerVar: 'evet', byySarj: 'var', byyGes: 'var',
    diger_1: 'buro', d_buroTuru: 'b4', iliski_buro: 'ayni', digerDaha_1: 'evet',
    diger_2: 'konaklama', d2_konaklamaTuru: 'otel', iliski2_konaklama: 'ayni', digerDaha_2: 'evet',
    diger_3: 'ticaret', d3_ticaretTuru: 'market', iliski3_ticaret: 'ayni', digerDaha_3: 'evet',
    diger_4: 'endustri', d4_endTuru: 'e1', d4_endTehlike: 'orta', iliski4_endustri: 'ayni', digerDaha_4: 'evet',
    diger_5: 'kurumsal', d5_kurumsalTuru: 'okul', iliski5_kurumsal: 'ayni', digerDaha_5: 'hayir', alan: 'gt_1000', oda: 'gt_25' })
  assert.ok(b.length <= 10, `${b.length}`); assert.deepEqual(b.slice(-2), [SARJ, GES]); assert.equal(new Set(b).size, b.length)
})

test('Soru kutusu: büro + şarj var + GES kurulacak → 8 havuz sorusu + 2 başlık = 10', () => {
  const s = hesapla({ esas: 'buro', c: { buroTuru: V.BURO_TURU[0].deger, alan: 'le_1000', digerVar: 'hayir', byySarj: 'var', byyGes: 'kurulacak' } })
  assert.ok(s.sorular, 'soru seçimi yok')
  assert.equal(s.sorular.length, 10); assert.deepEqual(s.sorular.slice(8).map(q => q.id), ['byySarj', 'byyGes'])
  const y = hesapla({ esas: 'buro', c: { buroTuru: V.BURO_TURU[0].deger, alan: 'le_1000', digerVar: 'hayir', byySarj: 'yok', byyGes: 'yok' } })
  assert.equal(y.sorular.length, 8)
})

console.log(`${gecen}/${toplam} geçti`)
assert.equal(gecen, toplam)
