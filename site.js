/* tanış — "Geri sar". Kaydırma, akşamın filmini geriye oynatır.
   Film ileri yönde kurgulandı (18:30 → 23:40); sayfa 23:40'tan başlar, aşağı indikçe zaman geri akar.

   Kare önbelleği (iOS belleği için):
   - Kareler sayfa yüklendikten sonra boşta indirilir ve SIKIŞTIRILMIŞ Blob olarak tutulur (~7 MB).
   - Çözülmüş kare (ImageBitmap) yalnız istenen karenin çevresinde tutulur; en çok ONBELLEK_SINIRI tane, eskiler close() ile bırakılır.
   - Çözme createImageBitmap ile ana iş parçacığını kilitlemeden yapılır; o arada en yakın çözülmüş kare çizilir.
   - İstenen zamana yakın kare yoksa (yavaş bağlantı, veri tasarrufu, hata) en yakın durağın keskin karesi gösterilir; siyah ekran kalmaz. */
(() => {
  'use strict';
  const FILM = window.FILM;
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  let azHareket = mq.matches;

  const geri = document.querySelector('.geri');
  const rakam = document.querySelector('.saat__rakam');
  const tuval = document.querySelector('.sahne__film');
  const ust = document.querySelector('.ust');
  if (!geri || !rakam) return;                       // işaretleme değiştiyse sessizce çekil; metin CSS'te zaten görünür
  const duraklar = [...document.querySelectorAll('.durak')];
  const kareler = [...document.querySelectorAll('.sahne__kare')];

  const DURMA = 0.2;              // durak ortasında filmin durduğu pay (ekran yüksekliği oranı)
  const GERI_SARMA_MS = 160;      // son kare değişiminden bu kadar sonra "geri sarılıyor" yazısı söner
  const ONBELLEK_SINIRI = 24;     // aynı anda çözülmüş tutulan kare sayısı (~90 MB, 1280×720)
  const ON_COZ = 3;               // istenen karenin iki yanında önceden çözülecek kare
  const YAKIN = 12;               // istenen kareye bu kadar yakın çizim varsa film yeterli sayılır (1 sn)
  const ES_ZAMANLI_INDIRME = 6;

  /** Her durağın film saniyesi ve saat dakikası. */
  const noktalar = duraklar.map((el) => {
    const dk = Number(el.dataset.dk);
    return { el, dk, t: FILM ? FILM.dakikadanSaniye[dk] ?? 0 : 0 };
  });

  const yumusat = (u) => u * u * (3 - 2 * u);
  const saatYaz = (dk) => {
    const d = Math.round(dk);
    return `${String(Math.floor(d / 60) % 24).padStart(2, '0')}:${String(d % 60).padStart(2, '0')}`;
  };

  /* ---------- yerleşim: yalnız yüklemede ve boyut değişince okunur ---------- */
  let merkezler = [];
  let geriSonu = 0;
  function olc() {
    merkezler = noktalar.map(({ el }) => {
      const r = el.getBoundingClientRect();
      return r.top + scrollY + r.height / 2;
    });
    geriSonu = geri.offsetTop + geri.offsetHeight - innerHeight;
  }

  /** Kaydırma konumundan durak indeksi ve iki durak arası ilerleme (0 = durakta). */
  function konum(y, vh) {
    const m = merkezler;
    const H = vh * DURMA;
    if (!m.length || y <= m[0] + H) return { i: 0, u: 0 };
    for (let i = 0; i < m.length - 1; i += 1) {
      if (y < m[i + 1] - H) {
        const bas = m[i] + H;
        const son = m[i + 1] - H;
        return y <= bas ? { i, u: 0 } : { i, u: yumusat(Math.min(1, (y - bas) / (son - bas))) };
      }
      if (y <= m[i + 1] + H) return { i: i + 1, u: 0 };
    }
    return { i: m.length - 1, u: 0 };
  }

  /* ---------- kare önbelleği ---------- */
  const filmAcik = () => Boolean(FILM && tuval && !azHareket);
  const bloblar = FILM ? new Array(FILM.sayi) : [];
  const cozulen = new Map();          // kare → ImageBitmap (Map sırası = son kullanım sırası)
  const cozuluyor = new Set();
  let istenen = -1;
  let cizilen = -1;
  let ctx = null;
  let indirmeBasladi = false;

  function indir() {
    if (indirmeBasladi || !filmAcik()) return;
    if (navigator.connection && navigator.connection.saveData) return;   // veri tasarrufu: yalnız duraklar
    indirmeBasladi = true;
    // Sayfa 23:40'ta (filmin sonunda) açılır: önce durak kareleri, sonra sondan başa.
    const sira = [...new Set([
      ...noktalar.map((n) => Math.min(FILM.sayi - 1, Math.round(n.t * FILM.fps))),
      ...Array.from({ length: FILM.sayi }, (_, k) => FILM.sayi - 1 - k),
    ])];
    let k = 0;
    const isci = async () => {
      while (k < sira.length) {
        const i = sira[k];
        k += 1;
        for (let deneme = 0; deneme < 2 && !bloblar[i]; deneme += 1) {
          try {
            const yanit = await fetch(FILM.kare(i));
            if (yanit.ok) bloblar[i] = await yanit.blob();
          } catch { /* ağ hatası: bir kez daha dene, olmazsa durak karesi yedeği devrede */ }
        }
        if (bloblar[i] && Math.abs(i - istenen) <= ON_COZ) coz(i);
      }
    };
    for (let j = 0; j < ES_ZAMANLI_INDIRME; j += 1) isci();
  }

  function onbellegeKoy(i, bmp) {
    cozulen.set(i, bmp);
    while (cozulen.size > ONBELLEK_SINIRI) {
      // En uzaktaki kareyi bırak (istenen çevresi korunur).
      let uzak = -1;
      let enUzak = -1;
      cozulen.forEach((_, k) => { const d = Math.abs(k - istenen); if (d > enUzak) { enUzak = d; uzak = k; } });
      cozulen.get(uzak).close();
      cozulen.delete(uzak);
      if (uzak === cizilen) cizilen = -1;
    }
  }

  function coz(i) {
    if (i < 0 || i >= bloblar.length || !bloblar[i] || cozulen.has(i) || cozuluyor.has(i)) return;
    cozuluyor.add(i);
    createImageBitmap(bloblar[i])
      .then((bmp) => {
        cozuluyor.delete(i);
        if (Math.abs(i - istenen) > ONBELLEK_SINIRI) { bmp.close(); return; }   // kullanıcı çoktan uzaklaştı
        onbellegeKoy(i, bmp);
        ciz();
      })
      .catch(() => cozuluyor.delete(i));
  }

  function enYakinCozulen(i) {
    let enIyi = -1;
    let fark = Infinity;
    cozulen.forEach((_, k) => { const d = Math.abs(k - i); if (d < fark) { fark = d; enIyi = k; } });
    return enIyi;
  }

  function ciz() {
    if (!ctx || istenen < 0) return;
    const i = cozulen.has(istenen) ? istenen : enYakinCozulen(istenen);
    if (i < 0) return;
    if (i !== cizilen) {
      ctx.drawImage(cozulen.get(i), 0, 0, tuval.width, tuval.height);
      cizilen = i;
      tuval.classList.add('hazir');
    }
    iste();     // durak/kare yedeği kararı çizilen kareye bağlı; bir kez daha değerlendir
  }

  /* ---------- ana döngü: önce oku, sonra yalnız değişeni yaz ---------- */
  let sonDegisim = 0;
  let bekleyen = false;
  let sonSaat = '';
  let sonGosterilen = -2;
  let sonDolu = null;
  function guncelle() {
    bekleyen = false;
    const vh = innerHeight;
    const y = scrollY + vh / 2;
    const { i, u } = konum(y, vh);
    const a = noktalar[i];
    const b = noktalar[Math.min(i + 1, noktalar.length - 1)];
    const simdi = performance.now();

    let yeni = istenen;
    if (filmAcik()) {
      const t = a.t + (b.t - a.t) * u;
      yeni = Math.max(0, Math.min(FILM.sayi - 1, Math.round(t * FILM.fps)));
    }

    // --- yazma ---
    const saat = saatYaz(a.dk + (b.dk - a.dk) * u);
    if (saat !== sonSaat) { rakam.textContent = saat; sonSaat = saat; }

    if (filmAcik() && yeni !== istenen) {
      istenen = yeni;
      sonDegisim = simdi;
      document.body.classList.add('geri-sariyor');
      for (let d = 0; d <= ON_COZ; d += 1) { coz(istenen + d); coz(istenen - d); }
      ciz();
    }

    // Durakta keskin kare. Arada film; film yoksa ya da istenene yakın kare çizilmemişse en yakın durağın karesi.
    const filmYeterli = filmAcik() && cizilen >= 0 && Math.abs(cizilen - istenen) <= YAKIN;
    const enYakinDurak = u < 0.5 ? i : i + 1;
    const gosterilen = u === 0 ? i : (filmYeterli ? -1 : enYakinDurak);
    if (gosterilen !== sonGosterilen) {
      kareler.forEach((k) => k.classList.toggle('sahne__kare--on', Number(k.dataset.durak) === gosterilen));
      sonGosterilen = gosterilen;
    }

    const dolu = scrollY > geriSonu;
    if (ust && dolu !== sonDolu) { ust.classList.toggle('dolu', dolu); sonDolu = dolu; }

    if (simdi - sonDegisim > GERI_SARMA_MS) document.body.classList.remove('geri-sariyor');
    else iste();
  }
  function iste() {
    if (bekleyen) return;
    bekleyen = true;
    requestAnimationFrame(guncelle);
  }

  /* ---------- yazıların girişi ----------
     Durak kutusu ekrandan uzun; görünürlüğü başlığa bakarak ver ki yazı yukarı kayarken saatin üstüne binmeden sönsün. */
  const gozcu = new IntersectionObserver((girdiler) => {
    girdiler.forEach((g) => g.target.closest('.durak').classList.toggle('gorunur', g.isIntersecting));
  }, { rootMargin: matchMedia('(max-aspect-ratio: 1/1)').matches
    ? '-32% 0px -8% 0px'      // telefon: başlık üst üçte bire çıkınca söner; saatin ve logonun altına girmez
    : '-18% 0px -8% 0px' });  // yatay ekran: saat altta; yazı kare durakta dururken erken sönmesin
  duraklar.forEach((d) => { const h = d.querySelector('h1, h2'); if (h) gozcu.observe(h); });

  /* ---------- başlat ---------- */
  function filmiHazirla() {
    if (!filmAcik() || ctx) return;
    tuval.width = FILM.en;
    tuval.height = FILM.boy;
    ctx = tuval.getContext('2d', { alpha: false });
    // Kareler (~6,5 MB) yalnız kaydıran için iner: hiç kaydırmayanın verisi gitmez.
    // Açılış karesiyle de yarışmasın: sayfa yüklendikten sonra, tarayıcı boşta kalınca.
    const basla = () => (window.requestIdleCallback ? requestIdleCallback(indir, { timeout: 2000 }) : setTimeout(indir, 300));
    const yukleninceBasla = () => (document.readyState === 'complete' ? basla() : addEventListener('load', basla, { once: true }));
    if (scrollY > 0) { yukleninceBasla(); return; }
    const ilkKaydirma = () => { removeEventListener('scroll', ilkKaydirma); yukleninceBasla(); };
    addEventListener('scroll', ilkKaydirma, { passive: true });
  }

  mq.addEventListener('change', (e) => { azHareket = e.matches; filmiHazirla(); sonGosterilen = -2; iste(); });
  new ResizeObserver(() => { olc(); iste(); }).observe(document.body);
  addEventListener('scroll', iste, { passive: true });
  olc();
  filmiHazirla();
  guncelle();

  // Testler için salt okunur durum (bellek sınırı ve yükleme gözlenebilsin).
  Object.defineProperty(window, 'GERI_SAR_DURUM', {
    get: () => ({ cozulen: cozulen.size, inen: bloblar.filter(Boolean).length, istenen, cizilen }),
  });
})();
