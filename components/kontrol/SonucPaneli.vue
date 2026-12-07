<script setup lang="ts">
// Sonuç (YGU Rehberi "BinaSonuc" düzeni, FireTech dili): bina periyodu, belirleyen bilgi, kullanım tablosu,
// nasıl karar verildi, detaylı analiz ön izlemesi ve uyarı. Metinler data/onDegerlendirme.ts'de.
import { METIN, SINIFLAR, DEPO_METIN, BYY_METIN, BYY_ZORUNLULUK_METIN } from '~/data/onDegerlendirme'
import { byyOnerileri, byyZorunluluklari, type Sonuc, type KullanimSonucu, type Cevaplar } from '~/utils/onDegerlendirmeMotoru'

const props = defineProps<{ sonuc: Sonuc; c: Cevaplar }>()
const emit = defineEmits<{ duzenle: []; duzenleSoru: [id: string]; yeni: [] }>()
// Detaylı analiz: üye değilse giriş / üyelik → ödeme (taslak; composables/useUyelik.ts)
const { analiziBaslat } = useUyelik()

const periyotHucre = (k: KullanimSonucu) => ({
  gecerli: `${k.periyot} yıl`, tanimsiz: 'EK-1’de tanımlı değil', belirlenemedi: 'Belirlenemedi', inceleme: 'Doğrulama gerekli',
  ana_parcasi: 'Ayrı periyot yok', ayri_yapi: 'Ayrıca değerlendirilir', eksik: '—'
}[k.durum])
const uygulanan = (k: KullanimSonucu) => props.sonuc.nihai !== null && k.periyot === props.sonuc.nihai && k.durum === 'gecerli'
const belirsizler = computed(() => props.sonuc.kullanimlar.filter(k => ['belirlenemedi', 'inceleme'].includes(k.durum)))
// Belirlenemeyen periyot için doğrudan ilgili soruya dönen düğmeler (spesifikasyonlardaki "Yapı İnşaat Alanını Düzenle" vb.).
const DUZENLE_ETIKETI: [RegExp, string][] = [
  [/^alan/, 'Yapı İnşaat Alanını Düzenle'], [/^oda$/, 'Oda Sayısını Düzenle'], [/^yukseklik$/, 'Yapı Yüksekliğini Düzenle'],
  [/Tehlike$/, 'Tehlike Sınıfını Düzenle'], [/toplanmaTuru$/, 'Toplanma Türünü Düzenle'],
  [/toplanma(Alani|Oturma|Ayakta)$/, 'Toplanma Alanını Düzenle'], [/yh(Iliski|Mod)$/, 'Faaliyet Bilgisini Düzenle'], [/^diger_\d+$/, 'Diğer Kullanımları Düzenle']
]
const duzenleDugmeleri = computed(() => {
  const ids = [...new Set(belirsizler.value.map(k => k.soru).filter((x): x is string => !!x))]
  return ids.map(id => ({ id, etiket: DUZENLE_ETIKETI.find(([r]) => r.test(id))?.[1] ?? 'Bilgiyi Düzenle' }))
})
// Mevcut yapı önerileri (yeni Bina Yangın Yönetmeliği); kayıtlı sonuca girmez, cevaplardan hesaplanır
const oneriler = computed(() => byyOnerileri(props.c, props.sonuc.kullanimlar))
// Yeni yönetmelikle gelen zorunluluklar; hiçbiri uymazsa tek satır "ek tedbir getirmiyor" (Md. 141/1)
const zorunluluklar = computed(() => {
  const l = byyZorunluluklari(props.c, props.sonuc.kullanimlar)
  return l.length ? l : [{ kod: 'yok', baslik: '', metin: BYY_ZORUNLULUK_METIN.yok, dayanak: BYY_ZORUNLULUK_METIN.yokDayanak }]
})
const blok = computed(() => (props.c.blokAdi ? `Değerlendirilen yapı: ${props.c.blokAdi}` : ''))
// Soru ikonu: soru havuzundaki konu grubuna göre; pakete özgü konularda metne göre (utils/baslikIkonu.ts)
const KONU_IKON: Record<string, string> = {
  KONTROLE_HAZIRLIK: 'report', KACIS_TAHLIYE: 'kacis', ALGILAMA_UYARI: 'alarm', SONDURME: 'sondurme', ALGILAMA_SONDURME_ORTAK: 'alarm',
  EKIP_ORGANIZASYON: 'people', PLAN_BELGE: 'book', ANALIZE_GECIS: 'search', DUMAN_YANGIN_AYRIMI: 'duman'
}
const soruIkonu = (q: { metin: string; konu: string }) => KONU_IKON[q.konu] ?? baslikIkonu(q.metin)
</script>

<template>
  <section class="sonuc">
    <!-- Ana sonuç -->
    <div class="ana card" :class="sonuc.genel">
      <div class="ana-metin">
        <SectionTag num="SONUÇ" :label="sonuc.genel === 'tabi' ? 'Periyot belirlendi' : sonuc.genel === 'tanimsiz' ? 'Süre tanımlı değil' : 'Bilgi gerekli'" />
        <h2 v-if="sonuc.genel === 'tabi'">{{ METIN.tabi }}</h2>
        <h2 v-else-if="sonuc.genel === 'tanimsiz'">{{ METIN.tanimsizBaslik }}</h2>
        <h2 v-else>{{ METIN.belirlenemedi }}</h2>
        <div v-if="sonuc.genel === 'tabi'" class="belirleyen">
          <span class="b-baslik">Süreyi belirleyen</span>
          <ul><li v-for="k in sonuc.surucu" :key="k.anahtar"><strong>{{ k.sinif ? SINIFLAR[k.sinif].kisa : k.ad }}:</strong> {{ k.belirleyici }}</li></ul>
        </div>
        <!-- R20: süreyi depolama malzeme hesabı belirlediyse; başka kullanım daha kısa süre veriyorsa gösterilmez -->
        <p v-if="sonuc.genel === 'tabi' && sonuc.surucu.some(k => k.tahmini)" class="hesap-notu" role="note"><strong>{{ DEPO_METIN.hesapNotuBaslik }}</strong>{{ DEPO_METIN.hesapNotu }}</p>
        <p v-else-if="sonuc.genel === 'tanimsiz'" class="belirleyen">{{ METIN.tanimsizKonut }}</p>
        <ul v-else class="eksikler">
          <li v-for="k in belirsizler" :key="k.anahtar"><strong>{{ k.sinif ? SINIFLAR[k.sinif].kisa : k.ad }}:</strong> {{ k.belirleyici }}</li>
          <li v-if="!belirsizler.length">Periyodik kontrol süresinin belirlenebilmesi için gerekli bilgi eksik.</li>
        </ul>
        <div v-if="duzenleDugmeleri.length" class="duzenle">
          <button v-for="b in duzenleDugmeleri" :key="b.id" type="button" class="btn" @click="emit('duzenleSoru', b.id)">{{ b.etiket }}</button>
        </div>
        <p v-if="blok" class="blok">{{ blok }}</p>
      </div>
      <div v-if="sonuc.genel === 'tabi'" class="periyot">
        <small>PERİYODİK KONTROL SÜRESİ</small>
        <strong>{{ sonuc.nihai }} YIL</strong>
      </div>
    </div>

    <!-- Detaylı analiz -->
    <div class="card cta">
      <p class="analiz-etiket">{{ METIN.analizEtiket }}</p>
      <h3 class="analiz-adi">{{ sonuc.analizAdi }}</h3>
      <!-- Yapıya özel yönlendirme soruları (soru havuzu; cevap beklenmez). Seçilemezse eski analiz başlıkları. -->
      <ul v-if="sonuc.sorular?.length" class="basliklar sorular"><li v-for="q in sonuc.sorular" :key="q.id"><span class="b-ikon"><AppIcon :name="soruIkonu(q)" /></span>{{ q.metin }}</li></ul>
      <ul v-else class="basliklar"><li v-for="b in sonuc.basliklar" :key="b"><span class="b-ikon"><AppIcon :name="baslikIkonu(b)" /></span>{{ b }}</li></ul>
      <!-- Yeni yönetmelikle gelen zorunluluklar: data/onDegerlendirme.ts BYY_ZORUNLULUKLAR -->
      <p class="analiz-etiket">{{ BYY_ZORUNLULUK_METIN.baslik }}</p>
      <p class="oneri-alt">{{ BYY_ZORUNLULUK_METIN.alt }}</p>
      <ul class="oneriler"><li v-for="z in zorunluluklar" :key="z.kod"><strong v-if="z.baslik">{{ z.baslik }}:</strong> {{ z.metin }}<small>Dayanak: {{ z.dayanak }}<template v-if="z.sonTarih"> · Son tarih: {{ z.sonTarih }}</template></small></li></ul>
      <!-- Mevcut yapı önerileri: Bina Yangın Yönetmeliği (RG 27.11.2026); metinler data/onDegerlendirme.ts BYY_ONERILER -->
      <template v-if="oneriler.length">
        <p class="analiz-etiket">{{ BYY_METIN.baslik }}</p>
        <p class="oneri-alt">{{ BYY_METIN.alt }}</p>
        <ul class="oneriler"><li v-for="o in oneriler" :key="o.no">{{ o.metin }}<small>Dayanak: {{ o.dayanak }}</small></li></ul>
      </template>
      <!-- Analize çağrı metni: aynı yerde, vurgulu kutuda (kullanıcı 18 Ekim 2026) -->
      <div class="deger-kutu">
        <p class="deger-soru">{{ METIN.degerSoru }}</p>
        <p class="deger">{{ METIN.degerMetni.replace('{A}', sonuc.kullanimAdlari) }}</p>
      </div>
      <div class="dugmeler">
        <button type="button" class="btn analiz-btn" @click="navigateTo('/ucretli-analiz')">{{ METIN.cta }} <AppIcon name="arrow" class="ico" /></button>
        <button type="button" class="btn ghost" @click="emit('duzenle')">Cevapları Düzenle</button>
        <button type="button" class="link" @click="emit('yeni')">Yeni değerlendirme</button>
      </div>
    </div>

    <!-- Nasıl karar verildi -->
    <div v-if="sonuc.notlar.length" class="card notlar">
      <h3>Nasıl karar verildi?</h3>
      <ol><li v-for="n in sonuc.notlar" :key="n">{{ n }}</li></ol>
    </div>

    <!-- Kullanım bazında -->
    <div class="card tablo-kart">
      <h3>Kullanım bazında sonuç</h3>
      <div class="tablo-sar">
        <table>
          <thead><tr><th>Kullanım</th><th>Sınıf</th><th>Belirleyici bilgi</th><th class="sag">Periyot</th></tr></thead>
          <tbody>
            <tr v-for="k in sonuc.kullanimlar" :key="k.anahtar" :class="{ uygulanan: uygulanan(k) }">
              <td><span class="nokta" :style="{ background: k.sinif ? SINIFLAR[k.sinif].renk : '#9aa1a9' }" />{{ k.sinif ? SINIFLAR[k.sinif].kisa : k.ad }}<small>{{ k.iliski === 'esas' ? 'Esas kullanım' : k.iliski === 'ayni' ? 'Aynı yapıda bağımsız' : k.iliski === 'ayri' ? 'Ayrı yapı' : k.iliski === 'yardimci' ? 'Yardımcı / ortak alan' : '' }}</small></td>
              <td class="nw">{{ k.madde ? `Md. ${k.madde}` : '—' }}</td>
              <td>{{ k.belirleyici || '—' }}</td>
              <td class="sag"><strong>{{ periyotHucre(k) }}</strong><small v-if="uygulanan(k)">uygulanan</small></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

  </section>
</template>

<style scoped>
.sonuc { display: flex; flex-direction: column; gap: 16px; }
.ana { display: grid; grid-template-columns: 1fr auto; gap: 24px; align-items: center; border-top: 4px solid var(--gold); padding: 28px; }
.ana.tanimsiz { border-top-color: var(--navy); }
.ana.belirlenemedi { border-top-color: var(--muted); }
.ana h2 { margin-top: 16px; font-size: clamp(26px, 2.8vw, 38px); }
.belirleyen { margin-top: 10px; color: var(--ink); }
.belirleyen strong { font-family: var(--font-head); font-weight: 700; color: var(--navy); }
.b-baslik { font-family: var(--font-head); font-size: 13px; font-weight: 700; letter-spacing: .5px; text-transform: uppercase; color: var(--gold); }
.belirleyen ul { margin: 4px 0 0; padding-left: 18px; font-size: 15px; }
.eksikler { margin: 10px 0 0; padding-left: 20px; }
.duzenle { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 14px; }
.hesap-notu { margin: 12px 0 0; padding: 12px 14px; border-radius: 8px; background: var(--paper); border-left: 3px solid var(--gold); font-size: 14.5px; color: var(--ink); }
.hesap-notu strong { display: block; margin-bottom: 4px; font-family: var(--font-head); color: var(--navy); }
.blok { margin-top: 8px; font-size: 14px; color: var(--muted); }
.periyot { display: flex; flex-direction: column; align-items: center; padding: 18px 28px; border-radius: 10px; background: var(--navy); color: #fff; }
.periyot small { font-family: var(--font-head); font-weight: 700; letter-spacing: .8px; color: #c9d3de; }
.periyot strong { font-family: var(--font-head); font-size: 64px; font-weight: 800; line-height: 1; color: var(--gold-2); }
h3 { font-size: 20px; margin-bottom: 12px; }
.tablo-sar { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; font-size: 14.5px; }
th { text-align: left; font-family: var(--font-head); font-size: 13px; text-transform: uppercase; letter-spacing: .5px; color: var(--muted); padding: 8px; border-bottom: 1.5px solid var(--gold-line); }
td { padding: 10px 8px; border-bottom: 1px solid var(--border); vertical-align: top; }
td small { display: block; font-size: 12px; color: var(--muted); }
td:first-child { font-family: var(--font-head); font-weight: 700; color: var(--navy); white-space: nowrap; }
.sag { text-align: right; white-space: nowrap; }
.nw { white-space: nowrap; }
.uygulanan td { background: #fbf6ea; }
.uygulanan .sag strong { color: var(--gold); }
.nokta { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 8px; }
.notlar ol { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 6px; }
.analiz-etiket { margin: 0; font-size: 12px; font-weight: 600; letter-spacing: .8px; text-transform: uppercase; color: var(--muted, #787878); }
.analiz-adi { margin: 4px 0 14px; font-family: var(--font-head); font-size: 22px; font-weight: 700; line-height: 1.2; color: var(--navy); text-transform: none; }
.basliklar { margin: 0 0 16px; padding: 0; list-style: none; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
/* Kutular: solda ikon, yanında başlık */
.basliklar li {
  display: flex; align-items: center; gap: 12px; min-height: 64px;
  padding: 10px 14px 10px 10px; border: 1px solid #e6e1d6; border-radius: 12px;
  background: linear-gradient(180deg, #fff 0%, #fbf8f2 100%);
  font-family: var(--font-head); font-size: 15.5px; font-weight: 700; color: var(--navy); line-height: 1.25;
  transition: border-color .15s, box-shadow .15s;
}
.basliklar li:hover { border-color: var(--gold); box-shadow: 0 4px 14px -8px rgba(156, 112, 32, .45); }
/* Sorular başlıklardan uzun: metin gövde yazısıyla, biraz küçük */
.basliklar.sorular li { align-items: flex-start; font-family: inherit; font-size: 14.5px; font-weight: 600; line-height: 1.45; }
.oneri-alt { margin: 4px 0 10px; font-size: 14px; color: var(--muted); }
.oneriler { margin: 0 0 16px; padding-left: 20px; display: flex; flex-direction: column; gap: 10px; font-size: 14.5px; line-height: 1.5; color: var(--ink); }
.oneriler small { display: block; margin-top: 2px; font-size: 12px; color: var(--muted); }
.b-ikon {
  display: grid; place-items: center; flex: none; width: 44px; height: 44px; border-radius: 10px;
  /* Lacivert zeminde daha belirgin olsun diye markanın altınından açık ton */
  background: var(--navy); color: #f5d27e;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .08);
}
.b-ikon svg { width: 24px; height: 24px; stroke-width: 2; }
.deger-kutu { margin: 20px 0 4px; padding: 18px 22px; border-left: 4px solid var(--gold); border-radius: 0 12px 12px 0; background: #fbf6ea; }
.deger-soru { margin: 0 0 8px; font-family: var(--font-head); font-size: 23px; font-weight: 700; color: var(--navy); line-height: 1.25; }
.deger { margin: 0; font-size: 16.5px; font-weight: 500; line-height: 1.6; color: #2b2b2b; }
@media (max-width: 640px) { .deger-kutu { padding: 14px 16px; } .deger-soru { font-size: 20px; } .deger { font-size: 15.5px; } }
.dugmeler { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-top: 18px; container-type: inline-size; }
/* Ana eylem: "4 YIL" kutusu gibi lacivert zemin, altın yazı; satırın tamamı */
.analiz-btn {
  flex: 1 0 100%; justify-content: center; min-height: 76px; padding: 0 20px;
  background: var(--navy); border-color: var(--navy); color: var(--gold-2);
  /* Yazı tek satırda, butonun genişliğine sığabildiği en büyük boyutta (≈ genişlik − ok ve kenar boşluğu, ÷ yazı oranı) */
  font-size: clamp(15px, calc((100cqw - 84px) / 20.4), 34px); letter-spacing: .4px; white-space: nowrap; box-shadow: 0 10px 24px -12px rgba(12, 40, 64, .7);
}
.analiz-btn:hover { background: var(--navy-2); border-color: var(--navy-2); color: var(--gold-2); }
.analiz-btn .ico { width: 28px; height: 28px; }
@media (max-width: 640px) { .analiz-btn { min-height: 62px; } }
.ico { width: 20px; height: 20px; }
.link { border: 0; background: none; color: var(--muted); text-decoration: underline; cursor: pointer; font: inherit; }
@media (max-width: 760px) {
  .ana { grid-template-columns: 1fr; }
  .periyot { align-items: flex-start; }
  .basliklar { grid-template-columns: 1fr; }
}
</style>
