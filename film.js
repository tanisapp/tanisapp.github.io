/* Akşamın filmi: dört Flow geçişi (Omni, ilk/son kare) uç uca, 12 kare/sn, 1280×720 WebP.
   Geçiş ortalarındaki kişiler hayalet.py ile uzun pozlamaya çevrildi (Omni yüzleri net çiziyordu).
   18:30 → 19:30 → 20:15 → 22:10 → 23:40; her geçiş 6 saniye. */
window.FILM = Object.freeze({
  fps: 12,
  sayi: 289,
  en: 1280,
  boy: 720,
  kare: (i) => `img/film/${String(i).padStart(3, '0')}.webp`,
  // Saat dakikası → film saniyesi
  dakikadanSaniye: Object.freeze({ 1110: 0, 1170: 6, 1215: 12, 1330: 18, 1420: 24 }),
});
