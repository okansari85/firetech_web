<script setup lang="ts">
// İnce çizgili ikon seti (sunumdaki lacivert rozet ikonları gibi). Yeni ikon: paths'e ekle.
const props = defineProps<{ name: string }>()
const paths: Record<string, string> = {
  shield: 'M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3z M9 12l2 2 4-4',
  platform: 'M3 5h18v11H3z M8 20h8 M12 16v4 M7 9h4 M7 12h7',
  academy: 'M2 9l10-5 10 5-10 5-10-5z M6 11v5c3 2 9 2 12 0v-5 M22 9v6',
  chart: 'M4 20V10 M10 20V4 M16 20v-7 M22 20H2',
  flask: 'M9 3h6 M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3 M7 15h10',
  gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M5 19l2-2 M17 7l2-2',
  book: 'M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4z M20 4h-4a3 3 0 0 0-3 3',
  chip: 'M7 7h10v10H7z M10 10h4v4h-4z M9 3v4 M15 3v4 M9 17v4 M15 17v4 M3 9h4 M3 15h4 M17 9h4 M17 15h4',
  people: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M3 20c0-3 3-5 6-5s6 2 6 5 M17 11a2.5 2.5 0 1 0 0-5 M18 15c2 .5 3 2 3 5',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 7v5l3 2',
  building: 'M4 21V4h10v17 M14 9h6v12 M2 21h20 M7 8h4 M7 12h4 M7 16h4 M17 13h1 M17 17h1',
  report: 'M6 2h9l5 5v15H6z M14 2v6h6 M9 13h8 M9 17h6',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M21 21l-5-5',
  scale: 'M12 3v18 M5 21h14 M4 7h16 M4 7l-3 7a4 4 0 0 0 6 0z M20 7l-3 7a4 4 0 0 0 6 0z',
  alert: 'M12 3l10 18H2z M12 10v5 M12 18v.5',
  kalem: 'M4 20h4L19 9l-4-4L4 16z M14 6l4 4',
  isilti: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z',
  // Ön değerlendirme sonucundaki analiz başlığı ikonları (utils/baslikIkonu.ts)
  kacis: 'M14 4a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z M8 21l3-6 3 2v4 M6 12l3-3 4 1 3 3h3 M11 15l1-5',
  kapi: 'M5 21V3h12v18 M3 21h18 M14 12h.5 M17 3l3 2v16',
  alarm: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4z M10 21h4 M3 9a9 9 0 0 1 2-4 M21 9a9 9 0 0 0-2-4',
  sondurme: 'M9 8h6v13H9z M10 8V5h4v3 M14 5h3l2 2 M12 5V3 M9 12h6',
  cikis: 'M3 6h18v12H3z M7 12h7 M11 9l3 3-3 3 M17 9v6',
  mutfak: 'M7 13a4 4 0 0 1 1-8 4 4 0 0 1 8 0 4 4 0 0 1 1 8v7H7z M7 17h10',
  alev: 'M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-9z',
  elektrik: 'M13 2L5 14h6l-1 8 8-12h-6z',
  kutu: 'M3 8l9-5 9 5v8l-9 5-9-5z M3 8l9 5 9-5 M12 13v8',
  arac: 'M4 16v-4l2-5h12l2 5v4z M4 16v2 M20 16v2 M7 13h.5 M16.5 13h.5',
  itfaiye: 'M2 17V9h11v8 M13 12h5l3 3v2 M2 17h19 M6 17a2 2 0 1 0 4 0 M15 17a2 2 0 1 0 4 0 M4 6l7-2',
  duman: 'M3 8h11a3 3 0 1 0-3-3 M3 12h15a3 3 0 1 1-3 3 M3 16h7',
  arrow: 'M5 12h14 M13 6l6 6-6 6',
  menu: 'M4 7h16 M4 12h16 M4 17h16',
  close: 'M6 6l12 12 M18 6L6 18',
  check: 'M5 12l5 5 9-10',
  gunes: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M12 2v2 M12 20v2 M4.9 4.9l1.4 1.4 M17.7 17.7l1.4 1.4 M2 12h2 M20 12h2 M4.9 19.1l1.4-1.4 M17.7 6.3l1.4-1.4',
  chevron: 'M6 9l6 6 6-6'
}
</script>

<template>
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path :d="paths[props.name] || paths.shield" />
  </svg>
</template>
