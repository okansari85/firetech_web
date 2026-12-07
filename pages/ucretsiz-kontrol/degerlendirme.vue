<script setup lang="ts">
// Ücretsiz ön değerlendirme: solda sırayla sorular (motor belirler), sağda canlı bina görünümü; sonunda sonuç.
// Kurallar tarayıcıda (utils/onDegerlendirmeMotoru.ts, metinler data/onDegerlendirme.ts); sonuç backend'e kaydedilir.
import { SINIFLAR, KARMA_YOK, METIN } from '~/data/onDegerlendirme'
import { cevapEtiketi, type Eylem } from '~/utils/onDegerlendirmeMotoru'

useSeoMeta({ title: 'Ücretsiz Ön Değerlendirme', description: 'Binanızın periyodik yangın kontrol süresini birkaç soruda öğrenin.' })

const od = useOnDegerlendirme()
const { analiziBaslat, degerlendirmeKaydet } = useUyelik()
const { d, mevcut, cevaplananlar, sonuc, tamam } = od

// Sonuç çıkınca (ve "Düzenle" sonrası her yeni sonuçta) backend'e kaydedilir: Hesabım'daki geçmiş, ücretli analize devir.
watch(tamam, async (t) => {
  if (!t) return
  const uuid = await degerlendirmeKaydet(d.value, sonuc.value)
  if (uuid && uuid !== d.value.uuid) od.uuidYaz(uuid)
}, { immediate: true })
const soruAlani = ref<HTMLElement | null>(null)

onMounted(() => { if (!d.value.esas) navigateTo('/ucretsiz-kontrol/kullanim-sinifi') })

// Karma kullanım hesaplanmayan ana kullanımda (KARMA_YOK; şu an yok) "Diğer kullanımlar" adımı gösterilmez.
const adimlar = computed(() => (d.value.esas && KARMA_YOK.includes(d.value.esas) ? ['Kullanım sınıfı', 'Yapı bilgileri', 'Sonuç'] : ['Kullanım sınıfı', 'Yapı bilgileri', 'Diğer kullanımlar', 'Sonuç']))
const adim = computed(() => (tamam.value ? adimlar.value.length - 1 : mevcut.value?.grup === 'diger' ? 2 : 1))

const kaydir = () => nextTick(() => {
  if (import.meta.client && window.innerWidth < 1100) soruAlani.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
})
const cevap = (v: any, ek?: Record<string, any>) => { if (mevcut.value) { od.cevapla(mevcut.value.id, v, ek); kaydir() } }
const eylem = (e: Eylem) => {
  if (e.tip === 'sinif-sec') { od.sifirla(); navigateTo('/ucretsiz-kontrol/kullanim-sinifi') } else if (e.tip === 'sayfa' && e.urun) analiziBaslat(e.urun)
  else { od.eylem(e); kaydir() }
}
const geri = () => { if (!od.geri()) navigateTo('/ucretsiz-kontrol/kullanim-sinifi') }
// Sonuçtaki "… Düzenle" düğmesi: o soru ve sonrasındaki cevaplar silinir, akış o sorudan devam eder.
const soruyaDon = (id: string) => { od.degistir(id); kaydir() }
const yeni = () => { od.sifirla(); navigateTo('/ucretsiz-kontrol/kullanim-sinifi') }
</script>

<template>
  <section class="section sayfa">
    <div class="wrap">
      <SectionTag num="03" label="Ön Değerlendirme" />
      <h1 class="title">Binanızı <span class="gold">Tanıyalım</span></h1>
      <p v-if="d.esas" class="esas">Esas kullanım: <strong>{{ SINIFLAR[d.esas].ad }}</strong> <span class="madde">Bina Yangın Yönetmeliği Md. {{ SINIFLAR[d.esas].madde }}</span>
        <NuxtLink to="/ucretsiz-kontrol/kullanim-sinifi" class="degistir">Değiştir</NuxtLink></p>

      <ol class="adimlar" aria-label="Adımlar">
        <li v-for="(a, i) in adimlar" :key="a" :class="{ bitti: i < adim, aktif: i === adim }">
          <span class="num" :class="{ 'gold-num': i <= adim }">{{ i < adim ? '✓' : i + 1 }}</span>{{ a }}
        </li>
      </ol>
      <GoldRule class="rule" />

      <div class="izgara">
        <div ref="soruAlani" class="sol">
          <ClientOnly>
            <template v-if="tamam">
              <KontrolSonucPaneli :sonuc="sonuc" :c="d.c" @duzenle="geri" @duzenle-soru="soruyaDon" @yeni="yeni" />
            </template>
            <template v-else-if="mevcut">
              <KontrolSoruKarti :key="mevcut.id" :soru="mevcut" :deger="d.c[mevcut.id]" :esas="d.esas" @cevap="cevap" @eylem="eylem" />
              <div class="gezinti"><button type="button" class="btn ghost" @click="geri">← Geri</button></div>
            </template>
          </ClientOnly>

          <div v-if="cevaplananlar.length" class="cevaplar card">
            <h3>Cevaplarınız</h3>
            <ul>
              <li v-for="q in cevaplananlar" :key="q.id">
                <span class="c-ad">{{ q.kisaAd }}</span>
                <span class="c-deger">{{ cevapEtiketi(q, d.c[q.id], d.c) }}</span>
                <button type="button" class="link" @click="od.degistir(q.id)">Değiştir</button>
              </li>
            </ul>
          </div>
        </div>

        <div class="sag">
          <ClientOnly><KontrolBinaGorunumu :sonuc="sonuc" :c="d.c" :esas="d.esas" /></ClientOnly>
        </div>
      </div>

      <!-- Sonuç uyarısı: sayfanın en altında (dar ekranda bina görünümünün de altında) -->
      <ClientOnly><p v-if="tamam" class="uyari"><AppIcon name="alert" />{{ METIN.uyari }}</p></ClientOnly>
    </div>
  </section>
</template>

<style scoped>
.uyari { display: flex; gap: 10px; align-items: flex-start; margin-top: 16px; padding: 12px 16px; border: 1px solid var(--red); border-radius: 8px; background: #fdf6f5; color: var(--red); font-size: 14px; }
.uyari svg { width: 20px; height: 20px; flex: none; }
.sayfa { padding-top: 40px; }
.title { margin-top: 18px; }
.esas { margin-top: 10px; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 17px; }
.esas strong { font-family: var(--font-head); font-size: 20px; color: var(--navy); }
.madde { font-family: var(--font-head); font-weight: 700; font-size: 13px; color: var(--gold); text-transform: uppercase; }
.degistir { font-size: 14px; color: var(--muted); }
.adimlar { display: flex; flex-wrap: wrap; gap: 8px 22px; margin: 22px 0 0; padding: 0; list-style: none; }
.adimlar li { display: flex; align-items: center; gap: 8px; font-family: var(--font-head); font-weight: 700; color: var(--muted); }
.adimlar li.aktif, .adimlar li.bitti { color: var(--navy); }
.adimlar .num { width: 28px; height: 28px; font-size: 14px; background: #c9ced6; }
.adimlar .num.gold-num { background: var(--gold); }
.rule { margin: 20px 0 26px; }
.izgara { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, .85fr); gap: 28px; align-items: start; }
.sol { display: flex; flex-direction: column; gap: 16px; scroll-margin-top: 96px; }
.sag { position: sticky; top: 96px; }
.gezinti { display: flex; }
.cevaplar h3 { font-size: 18px; margin-bottom: 8px; }
.cevaplar ul { margin: 0; padding: 0; list-style: none; }
.cevaplar li { display: grid; grid-template-columns: minmax(120px, .8fr) 1.2fr auto; gap: 12px; align-items: baseline; padding: 9px 0; border-top: 1px solid var(--border); font-size: 14.5px; }
.c-ad { font-family: var(--font-head); font-weight: 700; color: var(--navy); }
.link { border: 0; background: none; color: var(--gold); cursor: pointer; font: inherit; font-size: 13.5px; font-weight: 500; }
@media (max-width: 1100px) {
  .izgara { grid-template-columns: 1fr; }
  .sag { position: static; }
}
@media (max-width: 560px) { .cevaplar li { grid-template-columns: 1fr auto; } .c-deger { grid-column: 1; } }
</style>
