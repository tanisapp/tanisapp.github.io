/* tanış — sitenin içindeki ilk buluşma anketi.
   Sorular anket-veri.js'te (Google Forms'taki formun birebir kopyası). Her ekranda tek soru; formdaki dallanma aynen:
   yaş 18'den küçükse anket biter, İstanbul seçilirse semt, semte göre mekânlar sorulur.
   Cevap Google Forms'un formResponse adresine isimsiz gönderilir; kişisel bilgi sorulmaz, adres satırına hiçbir şey yazılmaz. */
(() => {
  'use strict';
  const A = window.ANKET;
  const kok = document.querySelector('[data-anket]');
  if (!A || !kok) return;

  const OTOMATIK_GECIS_MS = 260;   // tek seçimli soruda dokununca bir sonrakine geçmeden önceki kısa bekleme
  const DOKUNMA_PENCERESI_MS = 800; // son dokunuştan bu kadar içinde gelen seçim "dokunma" sayılır (klavyede otomatik geçiş yok)

  let cevaplar = {};               // soru kimliği → seçilenler (dizi); her değişiklikte yeni nesne
  let adim = 0;
  let sonDokunma = -Infinity;
  let gonderiliyor = false;

  const kosulTutar = (s, c) => !s.kosul || Object.entries(s.kosul).every(([k, v]) => (c[k] || []).includes(v));
  function gorunenler(c) {
    const ilk = A.sorular[0];
    if (ilk.bitiren && (c[ilk.id] || []).includes(ilk.bitiren)) return [ilk];
    return A.sorular.filter((s) => kosulTutar(s, c));
  }

  const el = (etiket, ozellik = {}, ...cocuklar) => {
    const e = document.createElement(etiket);
    Object.entries(ozellik).forEach(([k, v]) => {
      if (k === 'sinif') e.className = v;
      else if (k === 'metin') e.textContent = v;
      else e.setAttribute(k, v);
    });
    cocuklar.filter(Boolean).forEach((c) => e.append(c));
    return e;
  };

  /* ---------- çizim ---------- */
  function ciz({ odakla = true } = {}) {
    const liste = gorunenler(cevaplar);
    adim = Math.min(adim, liste.length - 1);
    const s = liste[adim];
    const secili = cevaplar[s.id] || [];
    const sonAdim = adim === liste.length - 1;

    const cubuk = el('div', { sinif: 'anket__cubuk', 'aria-hidden': 'true' }, el('i'));
    cubuk.firstChild.style.transform = `scaleX(${(adim + 1) / liste.length})`;
    const ust = el('div', { sinif: 'anket__ust' },
      el('span', { sinif: 'anket__sayac', metin: `${adim + 1} / ${liste.length}` }), cubuk);

    const legend = el('legend', { metin: s.soru });
    const ipucuMetni = s.ipucu || (s.enCok ? `En fazla ${s.enCok} seçebilirsin.` : (s.tip === 'cok' ? 'Birden fazla seçebilirsin.' : ''));
    const secenekler = el('div', { sinif: 'anket__secenekler' },
      ...s.secenekler.map((metin) => {
        const girdi = el('input', { type: s.tip === 'tek' ? 'radio' : 'checkbox', name: s.id, value: metin });
        girdi.checked = secili.includes(metin);
        return el('label', { sinif: 'secim' }, girdi, el('span', { metin }));
      }));
    // Odak soru grubuna gelir (legend'e değil: Firefox legend'e odak vermez); ekran okuyucu soruyu okur.
    const alan = el('fieldset', { sinif: 'anket__soru', tabindex: '-1' }, legend,
      ipucuMetni ? el('p', { sinif: 'anket__ipucu', metin: ipucuMetni }) : null, secenekler);

    const geri = adim > 0 ? el('button', { type: 'button', sinif: 'anket__geri', metin: 'Geri' }) : null;
    const ileri = el('button', { type: 'submit', sinif: 'dugme', metin: sonAdim ? 'Gönder' : 'Devam' });
    const not = el('small', { sinif: 'anket__not', 'aria-live': 'polite' });
    const hata = el('p', { sinif: 'anket__hata', role: 'alert' });
    const eylem = el('div', { sinif: 'anket__eylem' }, geri, ileri, not);

    kok.replaceChildren(ust, alan, eylem, hata);
    sinirla(s, secenekler, not);

    secenekler.addEventListener('change', (e) => degisti(s, e.target, secenekler, not, hata));
    if (geri) geri.addEventListener('click', () => { adim -= 1; ciz(); });
    if (odakla) alan.focus({ preventScroll: true });
  }

  /* ---------- seçim ---------- */
  function sinirla(s, kutu, not) {
    const girdiler = [...kutu.querySelectorAll('input')];
    const sayi = girdiler.filter((g) => g.checked).length;
    if (s.enCok) {
      girdiler.forEach((g) => { g.disabled = !g.checked && sayi >= s.enCok; });
      not.textContent = sayi ? `${sayi} / ${s.enCok} seçili` : '';
    }
  }

  function degisti(s, girdi, kutu, not, hata) {
    hata.textContent = '';
    if (s.tip === 'cok' && s.tekBasina && girdi.checked) {
      // "Hiçbiri" ile diğerleri birlikte seçilemez.
      kutu.querySelectorAll('input').forEach((g) => {
        if (g !== girdi && (girdi.value === s.tekBasina || g.value === s.tekBasina)) g.checked = false;
      });
    }
    const secilen = [...kutu.querySelectorAll('input:checked')].map((g) => g.value);
    cevaplar = { ...cevaplar, [s.id]: secilen };
    sinirla(s, kutu, not);
    ustGuncelle();

    const dokunmayla = performance.now() - sonDokunma < DOKUNMA_PENCERESI_MS;
    const sonAdim = adim === gorunenler(cevaplar).length - 1;
    if (s.tip === 'tek' && dokunmayla && !sonAdim) {
      const bekleyenAdim = adim;   // bu arada "Devam"a basıldıysa ya da geri dönüldüyse ikinci kez ilerleme
      setTimeout(() => { if (adim === bekleyenAdim && !gonderiliyor) ilerle(); }, OTOMATIK_GECIS_MS);
    }
  }

  /** Cevap soru sayısını değiştirebilir (18'den küçük, İstanbul dışı): sayaç, çubuk ve düğme yazısı yeniden. */
  function ustGuncelle() {
    const liste = gorunenler(cevaplar);
    kok.querySelector('.anket__sayac').textContent = `${adim + 1} / ${liste.length}`;
    kok.querySelector('.anket__cubuk i').style.transform = `scaleX(${(adim + 1) / liste.length})`;
    kok.querySelector('button[type="submit"]').textContent = adim === liste.length - 1 ? 'Gönder' : 'Devam';
  }

  /* ---------- ilerleme ve gönderme ---------- */
  function ilerle() {
    const liste = gorunenler(cevaplar);
    const s = liste[adim];
    if (s.zorunlu && !(cevaplar[s.id] || []).length) {
      kok.querySelector('.anket__hata').textContent = s.tip === 'tek' ? 'Devam etmek için bir seçenek seç.' : 'Devam etmek için en az bir seçenek seç.';
      return;
    }
    if (adim === liste.length - 1) { gonder(liste); return; }
    adim += 1;
    ciz();
  }

  function govde(liste) {
    const g = new URLSearchParams();
    liste.forEach((s) => (cevaplar[s.id] || []).forEach((v) => g.append(`entry.${s.entry}`, v)));
    g.append('fvv', '1');
    g.append('pageHistory', [...new Set(liste.map((s) => s.bolum))].sort((a, b) => a - b).join(','));
    return g;
  }

  async function gonder(liste) {
    if (gonderiliyor) return;
    gonderiliyor = true;
    const dugme = kok.querySelector('button[type="submit"]');
    const hata = kok.querySelector('.anket__hata');
    dugme.disabled = true;
    dugme.textContent = 'Gönderiliyor…';
    try {
      // Google Forms CORS başlığı vermez; no-cors ile yanıt okunamaz, ağ hatası yoksa kayıt alınmış sayılır.
      await fetch(A.adres, { method: 'POST', mode: 'no-cors', body: govde(liste) });
      bitir(liste.length === 1);
    } catch {
      gonderiliyor = false;
      dugme.disabled = false;
      dugme.textContent = 'Yeniden dene';
      hata.textContent = 'Gönderilemedi. Bağlantını kontrol edip yeniden dene; cevapların duruyor.';
    }
  }

  function bitir(kucuk) {
    const baslik = el('h3', { tabindex: '-1', metin: kucuk ? 'Bu anket 18 yaş ve üstü için.' : 'Teşekkürler.' });
    const yazi = el('p', { metin: kucuk ? 'İlgin için teşekkür ederiz.' : 'Cevabın isimsiz olarak kaydedildi. Tanış\'ı bu cevaplara bakarak yapıyoruz.' });
    // Açılış haberi yalnız yetişkinlere önerilir; ayrı ve isteğe bağlı bir form, yeni sekmede açılır.
    const haber = kucuk || !A.haberFormu ? null : el('p', { sinif: 'anket__haber' },
      'Açılınca haber almak istersen ayrı ve isteğe bağlı bir form var. ',
      el('a', { href: A.haberFormu, target: '_blank', rel: 'noopener noreferrer', sinif: 'dugme dugme--kucuk', metin: 'Açılınca haber al' }));
    kok.replaceChildren(el('div', { sinif: 'anket__bitti' }, baslik, yazi, haber));
    kok.dataset.durum = 'gonderildi';
    baslik.focus({ preventScroll: true });
  }

  kok.addEventListener('pointerdown', () => { sonDokunma = performance.now(); });
  kok.addEventListener('submit', (e) => { e.preventDefault(); ilerle(); });
  ciz({ odakla: false });
})();
