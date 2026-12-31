// Kusursuz kutlaması: 100 level ve 10 Challenge'ın hepsi 3 yıldız olunca bir kez, tam ekran.
// Altın boya yağar, on yerin simgesi renklenerek küpün çevresine dizilir, küp elmas taçlı gözlüğünü
// takar, "Kusursuz" yazılır, sonunda iki ödül ve düğmeler. Dokunuş ya da tuş son hâle atlatır.
// "Görüldü" ancak son hâle varınca kaydedilir: yarıda yenilenirse menüde yeniden çıkar.

const ALTIN_SURESI = 5600;
// ms; ses.js'teki altinFanfar ile aynı anlar.
const ALTIN_ANLARI = { simge: 700, aralik: 200, gozluk: 2850, yazi: 3300, odul: 4200 };
const ALTIN_DAMLA = 70;

const AltinKutlama = (function () {
  let k = null; // açık kutlama

  const oge = function (id) { return document.getElementById(id); };
  const sinirla = function (v) { return Math.max(0, Math.min(1, v)); };
  const yavasla = function (v) { return 1 - Math.pow(1 - v, 3); };
  const siplat = function (v) { return 1 + 2.7 * Math.pow(v - 1, 3) + 1.7 * Math.pow(v - 1, 2); }; // hafif taşıp oturur

  // bitince: kapanınca yapılacak iş (bitiş paneli); yoksa ekrana odak döner.
  function basla(bitince) {
    iptal();
    k = { bitince: bitince || null, gecen: 0, once: 0, son: false, sonAni: 0, kimlik: 0, agir: 0, olcu: null };
    const kok = oge('altin');
    EKRANLAR.forEach(function (e) { oge('ekran-' + e).inert = true; });
    oge('basarimBildirimi').hidden = true;
    kok.className = '';
    kok.hidden = false;
    yaziYaz();
    olc();
    if (suslerKapali()) { sonHal(false); return; }
    Ses.cal('altinFanfar', 0, 0.05);
    titret([0, ALTIN_ANLARI.gozluk, 40, 450, 60, 400, 90]);
    ciz(0);
    k.once = performance.now();
    k.kimlik = requestAnimationFrame(dongu);
    kok.focus({ preventScroll: true });
  }

  function yaziYaz() {
    boyaliYazi(oge('altinBaslik'), metin('basarim_kusursuz'),
      { b: 8, renk: RENKLER[ALTIN_RENK], dil: dil, enCok: Math.min(window.innerWidth - 40, 340) });
    oge('altinYazi').textContent = metin('altinYazi');
    oge('altinBoyaAdi').textContent = renkAdi(ALTIN_RENK);
    oge('altinGozlukAdi').textContent = metin('g_altin');
    oge('altinTeneke').innerHTML = teneke('★', true, 2);
    portreCiz(oge('altinGozlukResmi'), 52, yuzHesapla({ girdi: 0 }, 0, true),
      { sekil: kayit.sekil, yuzTipi: kayit.yuzTipi, gozluk: 'altin' }, RENKLER[ALTIN_RENK]);
    oge('altinKullan').textContent = metin('altinKullan');
    oge('altinKapat').textContent = metin('altinKapat');
  }

  // Sahne alanı, parçaların boyu ve değişmeyen resimler bir kez hazırlanır.
  function olc() {
    const t = oge('altinTuvali'), r = oge('altinSahne').getBoundingClientRect();
    const en = window.innerWidth, boy = window.innerHeight, oran = Math.min(k.agir > 3 ? 1 : 2, pikselOrani());
    t.width = Math.ceil(en * oran);
    t.height = Math.ceil(boy * oran);
    const kisa = Math.max(120, Math.min(r.width, r.height, 620));
    const s = kisa * 0.17, R = kisa / 2 - s * 0.62, kb = kisa * 0.34;
    const simgeler = TEMALAR.map(function (T) {
      const renkli = bosTuval(s * 1.2, s * 1.2, oran);
      esyaCiz(renkli.c, T.simge, s * 0.1, s * 0.1, s);
      const soluk = bosTuval(s * 1.2, s * 1.2, oran);
      soluk.c.drawImage(renkli.tuval, 0, 0, s * 1.2, s * 1.2);
      soluk.c.globalCompositeOperation = 'source-atop';
      soluk.c.fillStyle = 'rgba(92,104,100,0.93)';
      soluk.c.fillRect(0, 0, s * 1.2, s * 1.2);
      return { renkli: renkli.tuval, soluk: soluk.tuval };
    });
    const gozluk = bosTuval(kb * 0.82, kb * 0.46, oran);
    gozlukResmi(gozluk.c, 'altin', kb * 0.82, kb * 0.46);
    k.olcu = { en: en, boy: boy, oran: oran, cx: r.left + r.width / 2, cy: r.top + r.height / 2, s: s, R: R, kb: kb, simgeler: simgeler, gozluk: gozluk.tuval };
  }

  function dongu(simdi) {
    const aralik = simdi - k.once;
    if (aralik > 30) k.agir++;
    k.gecen = ilerlemeAdimi(k.gecen, aralik);
    k.once = simdi;
    if (k.gecen >= ALTIN_SURESI) { sonHal(false); return; }
    ciz(k.gecen);
    k.kimlik = requestAnimationFrame(dongu);
  }

  // Durağan son hâl: atlayınca, süre bitince ya da animasyonlar kapalıyken.
  function sonHal(atlandi) {
    cancelAnimationFrame(k.kimlik);
    k.son = true;
    k.sonAni = performance.now(); // atlatan dokunuşun devamı düğmeye basmasın
    k.gecen = ALTIN_SURESI;
    if (atlandi) { Ses.fanfarKes(); titret(0); }
    ciz(ALTIN_SURESI);
    if (!kayit.altinGoruldu) {
      kayit.altinGoruldu = true;
      kayitYaz();
    }
    oge('altinKapat').focus({ preventScroll: true });
  }

  // Üstten sarkan altın boya.
  function akinti(c, en, boy, oran) {
    const n = Math.max(6, Math.round(en / 62)), gen = en / n;
    c.fillStyle = RENKLER[ALTIN_RENK];
    c.fillRect(0, 0, en, 9);
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * gen, uzun = (8 + karisik(i, 31) * Math.min(46, boy * 0.06)) * yavasla(sinirla(oran - karisik(i, 32) * 0.3));
      const kalin = 8 + karisik(i, 33) * 9;
      c.fillStyle = RENKLER[ALTIN_RENK];
      c.beginPath();
      kutuYolu(c, x - kalin / 2, 0, kalin, 9 + uzun, [0, 0, kalin / 2, kalin / 2]);
      c.fill();
      daire(c, x, 9 + uzun, kalin * 0.66, RENKLER[ALTIN_RENK]);
      daire(c, x - kalin * 0.18, 7 + uzun, kalin * 0.18, '#fff4b8');
    }
  }

  function parilti(c, x, y, r, renk) {
    const d = r * 0.16;
    c.fillStyle = renk;
    c.beginPath();
    c.moveTo(x, y - r);
    c.quadraticCurveTo(x + d, y - d, x + r, y);
    c.quadraticCurveTo(x + d, y + d, x, y + r);
    c.quadraticCurveTo(x - d, y + d, x - r, y);
    c.quadraticCurveTo(x - d, y - d, x, y - r);
    c.fill();
  }

  function ciz(gecen) {
    const m = k.olcu, c = oge('altinTuvali').getContext('2d');
    const son = gecen >= ALTIN_SURESI, A = ALTIN_ANLARI;
    c.setTransform(m.oran, 0, 0, m.oran, 0, 0);
    c.clearRect(0, 0, m.en, m.boy);

    // Küpün arkasındaki ışık hüzmeleri, "Kusursuz" anında açılır.
    const isik = sinirla((gecen - A.yazi) / 500);
    if (isik > 0) {
      c.save();
      c.translate(m.cx, m.cy);
      c.rotate(son ? 0.13 : 0.13 - (ALTIN_SURESI - gecen) / 6000);
      c.fillStyle = 'rgba(255,214,90,' + 0.13 * isik + ')';
      for (let i = 0; i < 12; i++) {
        c.beginPath();
        c.moveTo(0, 0);
        c.arc(0, 0, m.R * 1.6 * yavasla(isik), i * Math.PI / 6, i * Math.PI / 6 + Math.PI / 13);
        c.fill();
      }
      c.restore();
    }

    akinti(c, m.en, m.boy, son ? 2 : gecen / 1100);

    // Altın boya yağmuru.
    if (!son) {
      for (let i = 0; i < ALTIN_DAMLA; i++) {
        const t = (gecen - karisik(i, 41) * 3600) / 1000;
        if (t <= 0) continue;
        const y = -20 + m.boy * (0.45 + karisik(i, 42) * 0.45) * t;
        if (y > m.boy + 20) continue;
        const r = 2.5 + karisik(i, 43) * 4;
        c.fillStyle = ['#f2c230', '#b58c0c', '#ffe27a'][i % 3];
        c.beginPath();
        c.ellipse(karisik(i, 44) * m.en, y, r, r * 2.1, 0, 0, Math.PI * 2);
        c.fill();
      }
    }

    // Halka: simgeler renklendikçe altın boyayla çizilir.
    const boyanan = sinirla((gecen - A.simge) / (A.aralik * 10));
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(214,232,236,0.14)';
    c.lineWidth = m.s * 0.16;
    c.beginPath();
    c.arc(m.cx, m.cy, m.R, 0, Math.PI * 2);
    c.stroke();
    if (boyanan > 0) {
      c.strokeStyle = RENKLER[ALTIN_RENK];
      c.beginPath();
      c.arc(m.cx, m.cy, m.R, -Math.PI / 2, -Math.PI / 2 + boyanan * Math.PI * 2);
      c.stroke();
    }
    m.simgeler.forEach(function (r, i) {
      const gel = sinirla((gecen - 80 - i * 50) / 260);
      if (!gel) return;
      const renk = sinirla((gecen - A.simge - i * A.aralik) / 300);
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const x = m.cx + Math.cos(a) * m.R, y = m.cy + Math.sin(a) * m.R;
      const boy = m.s * 1.2 * yavasla(gel) * (renk > 0 && renk < 1 ? 1 + Math.sin(renk * Math.PI) * 0.3 : 1);
      c.drawImage(renk > 0 ? r.renkli : r.soluk, x - boy / 2, y - boy / 2, boy, boy);
      if (renk > 0 && renk < 1) parilti(c, x + m.s * 0.4, y - m.s * 0.4, m.s * 0.34 * Math.sin(renk * Math.PI), '#fffbe0');
    });

    // Küp ortada; gözlük yukarıdan iner, konunca sevinip bir kez zıplar.
    const kb = m.kb, gel = sinirla((gecen - 150) / 450);
    const zip = !son && gecen > A.gozluk ? Math.sin(sinirla((gecen - A.gozluk) / 500) * Math.PI) : 0;
    const y0 = m.cy - kb / 2 - zip * kb * 0.16;
    if (gel > 0) {
      const b = kb * Math.max(0.05, siplat(gel));
      const takili = gecen >= A.gozluk;
      c.save();
      c.translate(m.cx - b / 2, m.cy - b / 2 - zip * kb * 0.16);
      kupCiz(c, b, {
        renk: RENKLER[ALTIN_RENK], kare: { x: 0, y: 0 }, bakis: takili ? 'asagi' : 'yukari',
        giyim: { sekil: kayit.sekil, yuzTipi: kayit.yuzTipi, gozluk: takili ? 'altin' : 'yok' },
        yuz: { goz: takili && !son && gecen < A.gozluk + 900 ? 'mutlu' : 'buyuk', kas: '', agiz: takili ? 'buyukGulus' : 'o',
          bak: { x: 0, y: takili ? 0.2 : -0.8 }, sx: 1, sy: 1, dx: 0, dy: 0, don: 0, z: -1 }
      });
      c.restore();
      const dus = sinirla((gecen - (A.gozluk - 600)) / 600);
      if (dus > 0 && !takili) { // gözün hizasına iner (yüzün yeri cizim.js'teki küple aynı)
        const goz = y0 + kb * (0.05 + 0.68 * 0.46);
        const y = goz - kb * 0.46 * 0.66 - (1 - yavasla(dus)) * kb * 0.9;
        c.drawImage(m.gozluk, m.cx - kb * 0.41, y, kb * 0.82, kb * 0.46);
      }
    }

    // Sabit parıltılar: son hâlde de durur.
    const yan = sinirla((gecen - A.yazi) / 600);
    if (yan > 0) {
      [[-0.62, -0.5, 0.13], [0.66, -0.4, 0.09], [-0.5, 0.55, 0.08], [0.56, 0.5, 0.12], [0.02, -0.66, 0.07]].forEach(function (p, i) {
        const goz = son ? 1 : 0.6 + 0.4 * Math.sin(gecen / 140 + i * 2);
        parilti(c, m.cx + p[0] * m.R, m.cy + p[1] * m.R, m.R * p[2] * yan * goz, '#fff4b8');
      });
    }

    const kok = oge('altin');
    kok.classList.toggle('yazili', gecen >= A.yazi);
    kok.classList.toggle('odullu', gecen >= A.odul);
  }

  function iptal() {
    if (!k) return;
    cancelAnimationFrame(k.kimlik);
    Ses.fanfarKes();
    titret(0);
    k = null;
    oge('altin').hidden = true;
    EKRANLAR.forEach(function (e) { oge('ekran-' + e).inert = false; });
  }

  function kapat() {
    if (!k) return;
    const bitince = k.bitince;
    iptal();
    if (bitince) bitince(); else odakla();
  }

  // Son hâlin düğmeleri: çift dokunuş onlara kaçmasın.
  function hazir() { return k !== null && k.son && performance.now() - k.sonAni > 350; }

  function kullan() {
    if (!hazir()) return;
    kayit.renk = ALTIN_RENK;
    kayit.gozluk = 'altin';
    kayitYaz();
    giyimUygula();
    renkUygula();
    ekranYenile();
    if (bolum && ekran === 'oyun') ciz_();
    Ses.cal('tik');
    kapat();
  }
  // Tahta ve küp yeni boyayla. (Buradaki "ciz" kutlamanınki olduğu için oyunun çizimi boyutla ile.)
  function ciz_() { boyutla(true); }

  oge('altinKullan').addEventListener('click', kullan);
  oge('altinKapat').addEventListener('click', function () { if (hazir()) { Ses.cal('tik'); kapat(); } });
  oge('altin').addEventListener('click', function () { if (k && !k.son) sonHal(true); });
  window.addEventListener('resize', function () {
    if (!k) return;
    olc();
    ciz(k.gecen);
  });

  return {
    basla: basla,
    atla: function () { if (k && !k.son) sonHal(true); },
    kapat: kapat,
    acik: function () { return k !== null; },
    suruyor: function () { return k !== null && !k.son; }
  };
})();
