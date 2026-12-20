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
  const azHareket = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  const kosulTutar = (s, c) => !s.kosul || Object.entries(s.kosul).every(([k, v]) => (c[k] || []).includes(v));
  /** Koşullar yalnız o ana kadar GÖRÜNEN soruların cevabına bakar: geri dönüp şehri değiştirene eski semtin mekânı sorulmaz. */
  function gorunenler(c) {
    const ilk = A.sorular[0];
    if (ilk.bitiren && (c[ilk.id] || []).includes(ilk.bitiren)) return [ilk];
    return A.sorular.reduce((acc, s) => {
      const gecerli = Object.fromEntries(acc.map((g) => [g.id, c[g.id]]));
      return kosulTutar(s, gecerli) ? [...acc, s] : acc;
    }, []);
  }

  /** Sayaçtaki toplam ilerledikçe büyümesin: henüz cevaplanmamış dallanmanın en uzun yolu sayılır (18 altı hariç). */
  function enCokSoru(c) {
    const liste = gorunenler(c);
    const acik = liste.find((s) => !(c[s.id] || []).length && A.sorular.some((q) => q.kosul && s.id in q.kosul));
    if (!acik) return liste.length;
    return Math.max(...acik.secenekler.filter((v) => v !== acik.bitiren).map((v) => enCokSoru({ ...c, [acik.id]: [v] })));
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
    cubuk.firstChild.style.transform = `scaleX(${(adim + 1) / enCokSoru(cevaplar)})`;
    const ust = el('div', { sinif: 'anket__ust' },
      el('span', { sinif: 'anket__sayac', metin: `${adim + 1} / ${enCokSoru(cevaplar)}` }), cubuk);

    const sahne = s.sahne ? el('p', { sinif: 'anket__sahne', metin: s.sahne }) : null;
    const legend = el('legend', { metin: s.soru });
    const ipucuMetni = s.ipucu || (s.enCok ? `En fazla ${s.enCok} seçebilirsin.` : (s.tip === 'cok' ? 'Birden fazla seçebilirsin.' : ''));
    const secenekler = el('div', { sinif: 'anket__secenekler' },
      ...s.secenekler.map((metin) => {
        const girdi = el('input', { type: s.tip === 'tek' ? 'radio' : 'checkbox', name: s.id, value: metin });
        girdi.checked = secili.includes(metin);
        const gorunen = (s.etiketler && s.etiketler[metin]) || metin;   // forma yine `metin` gider
        return el('label', { sinif: 'secim' }, girdi, el('span', { metin: gorunen }));
      }));
    // Odak soru grubuna gelir (legend'e değil: Firefox legend'e odak vermez); ekran okuyucu soruyu okur.
    const alan = el('fieldset', { sinif: 'anket__soru', tabindex: '-1', 'aria-describedby': 'anket-hata' }, legend,
      ipucuMetni ? el('p', { sinif: 'anket__ipucu', metin: ipucuMetni }) : null, secenekler);

    const geri = adim > 0 ? el('button', { type: 'button', sinif: 'anket__geri', metin: 'Geri' }) : null;
    const ileri = el('button', { type: 'submit', sinif: 'dugme', metin: sonAdim ? 'Gönder' : 'Devam' });
    const not = el('small', { sinif: 'anket__not', 'aria-live': 'polite' });
    const hata = el('p', { sinif: 'anket__hata', id: 'anket-hata', role: 'alert' });
    const eylem = el('div', { sinif: 'anket__eylem' }, geri, ileri, not);

    kok.replaceChildren(ust, sahne || '', alan, eylem, hata);
    sinirla(s, secenekler, not);

    secenekler.addEventListener('change', (e) => degisti(s, e.target, secenekler, not, hata));
    if (geri) geri.addEventListener('click', () => { adim -= 1; ciz(); });
    if (odakla) {
      alan.focus({ preventScroll: true });
      // Uzun soruda aşağı kaydırıp Devam'a basan, yeni sorunun başını ekranın üstünde kaçırmasın.
      if (kok.getBoundingClientRect().top < 76) kok.scrollIntoView({ block: 'start', behavior: azHareket() ? 'auto' : 'smooth' });
    }
  }

  /* ---------- seçim ---------- */
  function sinirla(s, kutu, not) {
    const girdiler = [...kutu.querySelectorAll('input')];
    const sayi = girdiler.filter((g) => g.checked).length;
    if (s.enCok) {
      // "Hiçbiri" sınıra takılmaz: seçilince ötekileri zaten kaldırır.
      girdiler.forEach((g) => { g.disabled = !g.checked && sayi >= s.enCok && g.value !== s.tekBasina; });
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
    kok.querySelector('.anket__sayac').textContent = `${adim + 1} / ${enCokSoru(cevaplar)}`;
    kok.querySelector('.anket__cubuk i').style.transform = `scaleX(${(adim + 1) / enCokSoru(cevaplar)})`;
    kok.querySelector('button[type="submit"]').textContent = adim === liste.length - 1 ? 'Gönder' : 'Devam';
  }

  /* ---------- ilerleme ve gönderme ---------- */
  function ilerle() {
    const liste = gorunenler(cevaplar);
    const s = liste[adim];
    if (s.zorunlu && !(cevaplar[s.id] || []).length) {
      kok.querySelector('.anket__hata').textContent = s.tip === 'tek' ? 'Bir seçenek seç.' : 'En az bir seçenek seç.';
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
    const not = kok.querySelector('.anket__not');
    const kilitle = (k) => {   // gönderim sürerken geri dönülmesin, cevap değişmesin
      kok.querySelector('.anket__soru').disabled = k;
      const geri = kok.querySelector('.anket__geri');
      if (geri) geri.disabled = k;
    };
    kilitle(true);
    dugme.disabled = true;
    dugme.textContent = 'Gönderiliyor…';
    not.textContent = 'Gönderiliyor…';
    try {
      // Google Forms CORS başlığı vermez; no-cors ile yanıt okunamaz, ağ hatası yoksa kayıt alınmış sayılır.
      await fetch(A.adres, { method: 'POST', mode: 'no-cors', body: govde(liste) });
      bitir(liste.length === 1);
    } catch {
      gonderiliyor = false;
      kilitle(false);
      not.textContent = '';
      dugme.disabled = false;
      dugme.textContent = 'Yeniden dene';
      hata.textContent = 'Gönderilemedi. Bağlantını kontrol edip yeniden dene; cevapların duruyor.';
    }
  }

  const METIN = Object.freeze({
    tesekkur: 'Teşekkürler.',
    tesekkurSahne: '23:41',
    tesekkurYazi: "Cevapların isimsiz olarak gönderildi. tanış'ı bu cevaplara bakarak yapıyoruz.",
    kucukBaslik: 'Bu anket 18 yaş ve üstü için.',
    kucukYazi: 'Yalnız yaş aralığın gönderildi; başka bir şey sormadık. İlgin için teşekkürler.',
    haberBaslik: 'Açıldığında haber verelim mi?',
    haberYazi: 'İstersen e-postanı bırak, tanış açılınca yazalım. Adresin ayrı bir listeye gider; anket cevaplarınla birleştirmiyoruz.',
    epostaEtiket: 'E-posta',
    haberDugme: 'Bana haber ver',
    haberGidiyor: 'Gönderiliyor…',
    haberTamam: 'Tamam, açılınca bu adrese yazacağız. E-postanı başka bir şey için kullanmayacağız.',
    epostaHata: 'Geçerli bir e-posta adresi yaz.',
    rizaHata: 'Göndermek için onay kutusunu işaretle.',
    agHata: 'Gönderilemedi. Bağlantını kontrol edip yeniden dene.',
  });
  const EPOSTA = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  let haberAcik = false;

  function bitir(kucuk) {
    const baslik = el('h3', { tabindex: '-1', metin: kucuk ? METIN.kucukBaslik : METIN.tesekkur });
    const yazi = el('p', { metin: kucuk ? METIN.kucukYazi : METIN.tesekkurYazi });
    const sahne = kucuk ? null : el('p', { sinif: 'anket__sahne', metin: METIN.tesekkurSahne });
    // Açılış haberi yalnız yetişkinlere sorulur; isteğe bağlı, ayrı forma ayrı istekle gider.
    haberAcik = !kucuk && Boolean(A.haber);
    kok.replaceChildren(el('div', { sinif: 'anket__bitti' }, sahne, baslik, yazi, haberAcik ? haberAlani() : null));
    kok.dataset.durum = 'gonderildi';
    baslik.focus({ preventScroll: true });
  }

  function haberAlani() {
    const girdi = el('input', { type: 'email', id: 'haber-eposta', name: 'eposta', autocomplete: 'email',
      inputmode: 'email', autocapitalize: 'off', spellcheck: 'false', 'aria-describedby': 'haber-hata' });
    const onay = el('input', { type: 'checkbox', id: 'haber-riza', name: 'riza' });
    // Rıza metni formdaki seçenekle aynı; kişi neye onay verdiğini tam olarak görsün. Kutu boş gelir.
    return el('fieldset', { sinif: 'anket__haber' },
      el('legend', { metin: METIN.haberBaslik }),
      el('p', { sinif: 'haber__yazi', metin: METIN.haberYazi }),
      el('label', { for: 'haber-eposta', sinif: 'haber__etiket', metin: METIN.epostaEtiket }),
      girdi,
      el('label', { sinif: 'haber__riza', for: 'haber-riza' }, onay,
        el('span', {}, `${A.haber.rizaMetni} `, el('a', { href: '/gizlilik/#haber', target: '_blank', rel: 'noopener', metin: 'Ayrıntılar: Gizlilik' }))),
      el('div', { sinif: 'haber__eylem' }, el('button', { type: 'submit', sinif: 'dugme', metin: METIN.haberDugme })),
      el('p', { sinif: 'anket__hata', id: 'haber-hata', role: 'alert' }));
  }

  async function haberGonder() {
    const alan = kok.querySelector('.anket__haber');
    if (!alan || alan.dataset.durum === 'gidiyor') return;
    const girdi = alan.querySelector('#haber-eposta');
    const onay = alan.querySelector('#haber-riza');
    const hata = alan.querySelector('.anket__hata');
    const dugme = alan.querySelector('button[type="submit"]');
    const eposta = girdi.value.trim();
    if (!EPOSTA.test(eposta)) { hata.textContent = METIN.epostaHata; girdi.setAttribute('aria-invalid', 'true'); girdi.focus(); return; }
    girdi.removeAttribute('aria-invalid');
    if (!onay.checked) { hata.textContent = METIN.rizaHata; onay.focus(); return; }
    hata.textContent = '';
    alan.dataset.durum = 'gidiyor';
    dugme.disabled = true;
    dugme.textContent = METIN.haberGidiyor;
    const g = new URLSearchParams();
    g.append(`entry.${A.haber.eposta}`, eposta);
    g.append(`entry.${A.haber.riza}`, A.haber.rizaMetni);
    g.append('fvv', '1');
    g.append('pageHistory', '0');
    try {
      await fetch(A.haber.adres, { method: 'POST', mode: 'no-cors', body: g });
      const tamam = el('p', { sinif: 'anket__haber-tamam', tabindex: '-1', metin: METIN.haberTamam });
      alan.replaceWith(tamam);
      haberAcik = false;
      tamam.focus({ preventScroll: true });
    } catch {
      delete alan.dataset.durum;
      dugme.disabled = false;
      dugme.textContent = METIN.haberDugme;
      hata.textContent = METIN.agHata;
    }
  }

  // Yalnız seçeneğe dokunuş sayılır; Devam/Geri'ye basıp ardından klavyeyle seçen otomatik geçişe uğramaz.
  kok.addEventListener('pointerdown', (e) => { if (e.target.closest('.secim')) sonDokunma = performance.now(); });
  kok.addEventListener('submit', (e) => { e.preventDefault(); if (haberAcik) haberGonder(); else if (!kok.dataset.durum) ilerle(); });
  ciz({ odakla: false });
})();
