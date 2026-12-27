'use strict';
{
  const kok = document.documentElement, hareket = kok.classList.contains('hareket');
  const sec = (s, e = document) => [...e.querySelectorAll(s)], sinir = (v, a, b) => Math.min(b, Math.max(a, v));

  // ---------------------------------------------------------------- kaydırma sahneleri
  // sabit: sahne ekrana yapışıkken 0..1 | gec: alttan girip üstten çıkana dek 0..1 | cik: kapağın yukarı kayan pikseli (--s)
  const sahneler = sec('[data-sahne]').map(e => ({ e, tur: e.dataset.sahne, p: -1, ust: 0, boy: 1 }));
  const yuru = document.querySelector('.yuru'), kosan = sec('.kosan i'), satirlar = sec('.satir > *'), disler = sec('.disler path');
  let ekran = 1, son = 0, donuyor = 0;

  const kareSec = (e, n) => { n = ((n % 12) + 12) % 12; e.style.backgroundPosition = `${(n % 4) * 100 / 3}% ${(n >> 2) * 50}%`; };
  const olc = () => {
    ekran = innerHeight;
    for (const s of sahneler) { const k = s.e.getBoundingClientRect(); s.ust = k.top + scrollY; s.boy = k.height; }
    baslat();
  };
  const hedef = s => {
    const y = scrollY - s.ust;
    if (s.tur === 'cik') return sinir(y, 0, s.boy);
    if (s.tur === 'sabit') return sinir(y / Math.max(1, s.boy - ekran), 0, 1);
    return sinir((y + ekran) / (ekran + s.boy), 0, 1);
  };
  const uygula = s => {
    if (s.tur === 'cik') { s.e.style.setProperty('--s', s.p.toFixed(1)); return; }
    s.e.style.setProperty('--p', s.p.toFixed(4));
    if (s.tur === 'sabit') {
      kareSec(yuru, Math.floor(s.p * 96));
      const n = Math.min(satirlar.length - 1, Math.floor(s.p * satirlar.length));
      satirlar.forEach((e, i) => { e.classList.toggle('acik', i === n); e.classList.toggle('gecti', i < n); });
    }
    if (s.e.classList.contains('ters')) disler.forEach((e, i) => e.classList.toggle('dolu', s.p > 0.36 + i * 0.045));
  };
  const don = z => {
    const d = Math.min(0.05, (z - son) / 1000 || 0.016); son = z;
    let suruyor = false;
    for (const s of sahneler) {
      const h = hedef(s), gorunur = scrollY + ekran > s.ust - 200 && scrollY < s.ust + s.boy + 200;
      if (s.p < 0 || !gorunur) { if (s.p !== h) { s.p = h; uygula(s); } continue; }
      const fark = h - s.p, esik = s.tur === 'cik' ? 0.3 : 0.0004;
      if (Math.abs(fark) < esik) { if (fark) { s.p = h; uygula(s); } }
      else { s.p += fark * (1 - Math.exp(-d * 9)); uygula(s); suruyor = true; }        // yumuşak yetişme
      if (s.e.classList.contains('kosu')) {                                            // koşu: sahne görünürken hep sürer
        kosan.forEach((e, i) => kareSec(e, Math.floor(z / 58 + i * 2.6)));
        suruyor = true;
      }
    }
    for (const e of sec('.bekle')) if (e.getBoundingClientRect().top < ekran * 0.92) e.classList.remove('bekle');
    donuyor = suruyor ? requestAnimationFrame(don) : 0;
  };
  const baslat = () => { if (!donuyor && !document.hidden) { son = performance.now(); donuyor = requestAnimationFrame(don); } };

  if (hareket) {
    addEventListener('scroll', baslat, { passive: true });
    addEventListener('resize', olc);
    const boyGoz = new ResizeObserver(olc); boyGoz.observe(document.body);
    document.addEventListener('visibilitychange', () => { cancelAnimationFrame(donuyor); donuyor = 0; baslat(); });
    // sırayla gelen parçalar: yalnız ekranın altında kalanlar gizlenir
    for (const e of sec('.gel')) {
      e.style.setProperty('--i', Math.max(0, sec(':scope > .gel', e.parentElement).indexOf(e)) % 5);
      if (e.getBoundingClientRect().top > innerHeight) { e.classList.add('bekle'); }
    }
  }

  // ---------------------------------------------------------------- kar ve kül
  const kar = tuval => {
    const c = tuval.getContext('2d'), kul = tuval.dataset.kar === 'kul';
    let en = 0, boy = 0, t = [], kare = 0, once = 0, acik = false;
    const kur = () => {
      const o = Math.min(devicePixelRatio || 1, 2);
      en = tuval.clientWidth; boy = tuval.clientHeight;
      tuval.width = en * o; tuval.height = boy * o; c.setTransform(o, 0, 0, o, 0, 0);
      t = Array.from({ length: Math.min(kul ? 90 : 150, Math.round(en / 8)) }, (_, i) => {
        const y = Math.random();
        return { x: Math.random() * en, y: Math.random() * boy, r: 0.8 + y * y * 3, h: 18 + y * 58, f: Math.random() * 6.28, kor: kul && i % 3 === 0 };
      });
    };
    const boya = (z, d, kor) => {
      c.beginPath();
      for (const a of t) {
        if (a.kor !== kor) continue;
        a.y += (kor ? -a.h * 0.7 : a.h) * d; a.x += (Math.sin(z / 1300 + a.f) * 16 - a.h * 0.35) * d;
        if (a.y > boy + 5) { a.y = -5; a.x = Math.random() * en * 1.2; } else if (a.y < -5) { a.y = boy + 5; a.x = Math.random() * en; }
        if (a.x < -5) a.x = en + 5;
        c.moveTo(a.x + a.r, a.y); c.arc(a.x, a.y, a.r, 0, 6.2832);
      }
      c.fill();
    };
    const ciz = z => {
      const d = Math.min(0.05, (z - once) / 1000 || 0); once = z;
      c.clearRect(0, 0, en, boy);
      c.fillStyle = kul ? '#8d8792' : '#e8f1fb'; boya(z, d, false);
      if (kul) { c.fillStyle = '#ff8a4c'; boya(z, d, true); }
      kare = requestAnimationFrame(ciz);
    };
    const boyut = new ResizeObserver(kur); boyut.observe(tuval);
    const goz = new IntersectionObserver(g => {
      acik = g[g.length - 1].isIntersecting; cancelAnimationFrame(kare);
      if (acik) { once = performance.now(); kare = requestAnimationFrame(ciz); }
    });
    goz.observe(tuval);
  };
  if (hareket) sec('[data-kar]').forEach(kar);

  // ---------------------------------------------------------------- oyun karesine tıklayınca büyür
  const buyuk = document.getElementById('buyuk'), resim = buyuk?.querySelector('img'), yazi = buyuk?.querySelector('p');
  for (const d of sec('.izgara button')) d.addEventListener('click', () => {
    const k = d.querySelector('img');
    resim.src = k.src; resim.alt = k.alt; yazi.textContent = d.querySelector('span').textContent;
    buyuk.showModal();
  });
  buyuk?.addEventListener('click', e => { if (e.target === buyuk || e.target.tagName === 'BUTTON') buyuk.close(); });
}
