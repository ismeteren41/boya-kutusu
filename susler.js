// Gözlükler ve yüz süsleri: hepsi tuvale elle çizilir. Ödül tablosu dolap.js içinde.

// yerler: merceklerin ortaları (tek gözlü yüzde bir tane), r: merceğin yarı boyu,
// govde: {x, en} küpün sol kenarı ve eni (sap ve kayış için), b: kare boyu.
function gozlukCiz(c, b, id, yerler, r, govde) {
  if (id === 'yok' || !id) return;
  const M = GORUNUM.murekkep;
  const sol = yerler[0], sag = yerler[yerler.length - 1], tek = yerler.length === 1;
  const y = sol.y, x0 = govde.x + b * 0.02, x1 = govde.x + govde.en - b * 0.02;
  const dis = function (i) { return tek ? 1 : i ? 1 : -1; }; // merceğin dışa bakan yanı
  const ciz = function (renk, kalin) {
    c.strokeStyle = renk;
    c.lineWidth = Math.max(1, b * kalin);
    c.stroke();
  };
  const doldur = function (renk) { c.fillStyle = renk; c.fill(); };
  const cizgi = function (ax, ay, bx, by, renk, kalin) {
    c.beginPath();
    c.moveTo(ax, ay);
    c.lineTo(bx, by);
    ciz(renk, kalin);
  };
  // Köprü ve iki sap: yari merceğin köprüye ve sapa değdiği yarı eni.
  const takim = function (renk, kalin, yari, yukari) {
    const by = y - (yukari || 0);
    if (!tek) {
      c.beginPath();
      c.moveTo(sol.x + yari, by);
      c.quadraticCurveTo((sol.x + sag.x) / 2, by - b * 0.06, sag.x - yari, by);
      ciz(renk, kalin);
    }
    cizgi(sol.x - yari, by, x0, by + b * 0.02, renk, kalin);
    cizgi(sag.x + yari, by, x1, by + b * 0.02, renk, kalin);
  };
  // Her merceği kendi ortasında çizer; o: dış yön.
  const mercek = function (yol, islev) {
    yerler.forEach(function (m, i) {
      c.save();
      c.translate(m.x, m.y);
      c.beginPath();
      yol(dis(i), i);
      islev(i);
      c.restore();
    });
  };
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  if (id === 'yuvarlak') {
    takim(M, 0.03, r);
    mercek(function () { c.arc(0, 0, r, 0, Math.PI * 2); }, function () { doldur('rgba(255,255,255,0.14)'); ciz(M, 0.035); });
  } else if (id === 'okuma') { // burnun ucunda yarım camlar
    takim('#8a5a0c', 0.03, r, -r * 0.45);
    mercek(function () {
      c.moveTo(-r, r * 0.45);
      c.lineTo(r, r * 0.45);
      c.arc(0, r * 0.45, r, 0, Math.PI);
    }, function () { doldur('rgba(255,255,255,0.45)'); ciz('#8a5a0c', 0.045); });
  } else if (id === 'kare') {
    takim(M, 0.06, r * 1.05, r * 0.45);
    mercek(function () { kutuYolu(c, -r * 1.02, -r * 0.9, r * 2.04, r * 1.8, [r * 0.3, r * 0.3, r * 0.55, r * 0.55]); },
      function () { doldur('rgba(255,255,255,0.12)'); ciz(M, 0.08); });
  } else if (id === 'kedi') { // dış uçları havada
    takim('#7a1f4f', 0.035, r);
    mercek(function (o) {
      c.moveTo(o * r * 1.55, -r * 1.25);
      c.quadraticCurveTo(o * r * 0.2, -r * 0.55, -o * r * 0.95, -r * 0.45);
      c.quadraticCurveTo(-o * r * 1.05, r * 0.85, 0, r * 0.8);
      c.quadraticCurveTo(o * r * 1.05, r * 0.7, o * r * 1.55, -r * 1.25);
    }, function () { doldur('rgba(255,255,255,0.18)'); ciz('#a3245b', 0.065); });
  } else if (id === 'gunes') {
    takim(M, 0.055, r * 1.1, r * 0.55);
    mercek(function (o) {
      c.moveTo(-r * 1.12, -r * 0.85);
      c.lineTo(r * 1.12, -r * 0.85);
      c.quadraticCurveTo(r * 1.0, r * 0.95, o * r * 0.15, r * 0.95);
      c.quadraticCurveTo(-r * 0.95, r * 0.9, -r * 1.12, -r * 0.85);
    }, function () {
      doldur('rgba(14,26,30,0.82)');
      ciz(M, 0.05);
      cizgi(-r * 0.6, -r * 0.45, -r * 0.1, -r * 0.45, 'rgba(255,255,255,0.7)', 0.03);
    });
  } else if (id === 'kalp') {
    takim('#8d0c2e', 0.035, r * 1.05, r * 0.3);
    mercek(function () {
      c.moveTo(0, r * 1.2);
      c.bezierCurveTo(-r * 1.9, -r * 0.1, -r * 0.8, -r * 1.55, 0, -r * 0.45);
      c.bezierCurveTo(r * 0.8, -r * 1.55, r * 1.9, -r * 0.1, 0, r * 1.2);
    }, function () { doldur('rgba(240,40,90,0.6)'); ciz('#8d0c2e', 0.05); });
  } else if (id === 'pilot') { // damla camlar, çift köprü
    takim('#a06c0e', 0.03, r, r * 0.3);
    if (!tek) cizgi(sol.x + r * 0.6, y - r * 0.8, sag.x - r * 0.6, y - r * 0.8, '#a06c0e', 0.03);
    mercek(function (o) {
      c.moveTo(-o * r * 0.9, -r * 0.7);
      c.quadraticCurveTo(o * r * 0.1, -r * 1.05, o * r * 1.1, -r * 0.7);
      c.bezierCurveTo(o * r * 1.35, r * 0.6, o * r * 0.7, r * 1.45, o * r * 0.05, r * 1.25);
      c.bezierCurveTo(-o * r * 0.7, r * 0.95, -o * r * 1.05, r * 0.1, -o * r * 0.9, -r * 0.7);
    }, function () { doldur('rgba(70,120,100,0.62)'); ciz('#c58a16', 0.045); });
  } else if (id === 'yildiz') {
    takim(M, 0.03, r * 0.9);
    mercek(function () {
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5, u = r * (i % 2 ? 0.78 : 1.62);
        c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * u, Math.sin(a) * u);
      }
      c.closePath();
    }, function () { doldur('rgba(255,200,40,0.62)'); ciz(M, 0.035); });
  } else if (id === 'yuzucu') { // başı saran kayış ve şişkin çerçeve
    cizgi(x0, y, x1, y, '#12343d', 0.085);
    cizgi(x0, y, x1, y, '#f6d44a', 0.03);
    mercek(function () { c.ellipse(0, 0, r * 1.08, r * 0.78, 0, 0, Math.PI * 2); }, function () {
      doldur('rgba(150,235,255,0.45)');
      ciz('#0b6e7a', 0.085);
      ciz('#5fd6de', 0.035);
      cizgi(-r * 0.5, -r * 0.25, -r * 0.1, -r * 0.4, '#ffffff', 0.03);
    });
  } else if (id === 'monokl') { // tek halka ve sarkan zincir
    const m = sag;
    c.beginPath();
    c.moveTo(m.x + r * 0.8, m.y + r * 0.8);
    c.bezierCurveTo(m.x + r * 1.7, m.y + r * 2.4, m.x + r * 0.2, m.y + r * 3.2, m.x + r * 1.1, m.y + r * 3.6);
    ciz(M, 0.05);
    ciz('#ffd77a', 0.022);
    c.beginPath();
    c.arc(m.x, m.y, r * 1.18, 0, Math.PI * 2);
    doldur('rgba(255,255,255,0.2)');
    ciz('#5c3c06', 0.085);
    ciz('#f0b43c', 0.045);
  } else if (id === 'ucBoyut') {
    takim('#f4f1e4', 0.075, r * 1.15, r * 0.5);
    mercek(function () { c.rect(-r * 1.15, -r * 0.72, r * 2.3, r * 1.44); }, function (i) {
      doldur(i ? 'rgba(20,165,230,0.72)' : 'rgba(230,30,40,0.72)');
      ciz(M, 0.1);
      ciz('#f4f1e4', 0.06);
    });
  } else if (id === 'panjur') { // yatay çıtalar, cam yok
    takim('#c04a06', 0.045, r * 1.15, r * 0.6);
    mercek(function (o) {
      c.moveTo(-r * 1.15, -r * 0.95);
      c.lineTo(r * 1.15, -r * 0.95);
      c.lineTo(r * (o > 0 ? 0.95 : 1.15), r * 0.95);
      c.lineTo(-r * (o > 0 ? 1.15 : 0.95), r * 0.95);
      c.closePath();
    }, function () {
      ciz(M, 0.09);
      ciz('#ff7a14', 0.055);
      [-0.48, -0.02, 0.44].forEach(function (k) { cizgi(-r * 1.05, r * k, r * 1.05, r * k, '#ff7a14', 0.045); });
    });
  } else if (id === 'vizor') { // tek parça kavisli şerit
    const a = x0 + b * 0.03, z = x1 - b * 0.03;
    c.beginPath();
    c.moveTo(a, y - r * 0.8);
    c.quadraticCurveTo((a + z) / 2, y - r * 1.35, z, y - r * 0.8);
    c.lineTo(z - r * 0.25, y + r * 0.7);
    c.quadraticCurveTo((a + z) / 2, y + r * 0.2, a + r * 0.25, y + r * 0.7);
    c.closePath();
    doldur('rgba(20,70,90,0.8)');
    ciz('#dfe9e6', 0.04);
    c.beginPath();
    c.moveTo(a + r * 0.3, y - r * 0.45);
    c.quadraticCurveTo((a + z) / 2, y - r * 0.95, z - r * 0.3, y - r * 0.45);
    ciz('#6ff0e0', 0.035);
  } else if (id === 'disli') { // dişli çark çerçeveler
    takim('#56615c', 0.05, r * 1.2);
    mercek(function () {
      for (let i = 0; i < 32; i++) {
        const a = (i + 0.5) / 32 * Math.PI * 2, u = r * (i % 4 < 2 ? 1.42 : 1.08);
        c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * u, Math.sin(a) * u);
      }
      c.closePath();
    }, function () {
      doldur('#c9d0cb');
      ciz(M, 0.028);
      c.beginPath();
      c.arc(0, 0, r * 0.86, 0, Math.PI * 2);
      // Ortası cam: altındaki göz görünsün diye çark halkadır.
      c.save();
      c.clip();
      doldur(GORUNUM.zemin);
      daire(c, 0, 0, r * 0.45, M);
      daire(c, r * 0.14, -r * 0.14, r * 0.13, '#fffdf7');
      c.restore();
      ciz('#56615c', 0.04);
    });
  } else if (id === 'korsan') { // çapraz kayış ve göz bandı
    const m = sol, ust = tek ? m.y - r * 1.7 : m.y; // tek gözlüde bant alna kalkık
    cizgi(x0, ust - r * 1.4, x1, ust + r * 0.9, M, 0.045);
    c.beginPath();
    c.moveTo(m.x - r * 1.15, ust - r * 0.8);
    c.quadraticCurveTo(m.x, ust - r * 1.15, m.x + r * 1.15, ust - r * 0.6);
    c.quadraticCurveTo(m.x + r * 1.1, ust + r * 1.3, m.x, ust + r * 1.25);
    c.quadraticCurveTo(m.x - r * 1.15, ust + r * 1.1, m.x - r * 1.15, ust - r * 0.8);
    doldur(M);
    ciz('#e9e7da', 0.022);
    daire(c, m.x, ust + r * 0.1, r * 0.22, '#e9e7da');
  } else if (id === 'piksel') { // basamaklı kare gözlük
    const u = r * 0.52, ust = y - u * 1.4;
    const kare = function (px, py, en, renk) { c.fillStyle = renk; c.fillRect(px, py, en, u + 0.5); };
    kare(x0, ust, x1 - x0, M);
    yerler.forEach(function (m) {
      kare(m.x - u * 2.1, ust + u, u * 4.2, M);
      kare(m.x - u * 1.55, ust + u * 2, u * 3.1, M);
      kare(m.x - u * 0.9, ust + u * 3, u * 1.8, M);
      c.fillStyle = '#fffdf7';
      c.fillRect(m.x - u * 1.5, ust + u, u * 0.6, u * 0.6);
      c.fillRect(m.x - u * 0.9, ust + u * 1.6, u * 0.6, u * 0.6);
    });
  } else if (id === 'prizma') { // ucu aşağıda üçgen camlar
    takim('#0b6f5c', 0.04, r * 1.05, r * 0.55);
    mercek(function () {
      c.moveTo(-r * 1.22, -r * 0.9);
      c.lineTo(r * 1.22, -r * 0.9);
      c.lineTo(0, r * 1.45);
      c.closePath();
    }, function () { doldur('rgba(120,255,215,0.3)'); ciz('#0b6f5c', 0.095); ciz('#37d6ad', 0.04); });
  } else if (id === 'cicek') { // taç yapraklı çerçeve, ortası açık
    takim('#3f7d1f', 0.035, r * 1.2);
    mercek(function () {
      for (let i = 0; i <= 6; i++) {
        const a = (i - 0.5) / 6 * Math.PI * 2, o = a - Math.PI / 6;
        if (!i) c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else c.quadraticCurveTo(Math.cos(o) * r * 2.05, Math.sin(o) * r * 2.05, Math.cos(a) * r, Math.sin(a) * r);
      }
      c.closePath();
      c.moveTo(r * 0.78, 0);
      c.arc(0, 0, r * 0.78, 0, Math.PI * 2);
    }, function () {
      c.fillStyle = '#ffffff';
      c.fill('evenodd');
      ciz('#c2347a', 0.032);
      c.beginPath();
      c.arc(0, 0, r * 0.8, 0, Math.PI * 2);
      ciz('#f2b01e', 0.055);
    });
  } else if (id === 'simsek') { // şimşek biçimli sarı camlar
    takim(M, 0.035, r * 0.6);
    mercek(function () {
      [[-0.55, -1.65], [1.15, -1.65], [0.5, -0.45], [1.3, -0.45], [-0.65, 1.65], [-0.2, 0.35], [-1.15, 0.35]].forEach(function (n, i) {
        c[i ? 'lineTo' : 'moveTo'](n[0] * r, n[1] * r);
      });
      c.closePath();
    }, function () { doldur('rgba(255,214,0,0.62)'); ciz(M, 0.075); ciz('#ffd400', 0.03); });
  } else if (id === 'sapli') { // saplı gözlük: kulak sapı yok, elde tutulan çubuk
    const altin = '#b57a10';
    if (!tek) cizgi(sol.x + r * 0.8, y - r * 0.3, sag.x - r * 0.8, y - r * 0.3, altin, 0.045);
    cizgi(sag.x + r * 0.5, y + r * 0.6, x1 + b * 0.02, y + r * 1.55, M, 0.085);
    cizgi(sag.x + r * 0.5, y + r * 0.6, x1 + b * 0.02, y + r * 1.55, altin, 0.048);
    daire(c, x1 + b * 0.02, y + r * 1.55, r * 0.3, altin);
    mercek(function () { c.ellipse(0, 0, r * 0.92, r * 0.74, 0, 0, Math.PI * 2); },
      function () { doldur('rgba(255,255,255,0.28)'); ciz(M, 0.07); ciz('#f0b43c', 0.035); });
  } else if (id === 'kaynak') { // kaynakçı siperi: kalın plaka, dar yeşil pencere
    const a = sol.x - r * (tek ? 1.7 : 1.25), z = sag.x + r * (tek ? 1.7 : 1.25);
    cizgi(x0, y - r * 0.1, x1, y - r * 0.1, M, 0.07);
    c.beginPath();
    kutuYolu(c, a, y - r * 1.55, z - a, r * 2.8, [r * 0.35, r * 0.35, r * 0.9, r * 0.9]);
    const pencere = function () { kutuYolu(c, a + r * 0.35, y - r * 0.55, z - a - r * 0.7, r * 1.05, [r * 0.15, r * 0.15, r * 0.15, r * 0.15]); };
    pencere(); // plakada delik: koyu camın ardından gözler seçilir
    c.fillStyle = '#7d868a';
    c.fill('evenodd');
    ciz(M, 0.04);
    c.beginPath();
    pencere();
    doldur('rgba(14,64,34,0.72)');
    ciz('#e4e8e6', 0.035);
    cizgi(a + r * 0.7, y - r * 0.2, a + r * 1.5, y - r * 0.2, '#8dffb0', 0.035);
    [a + r * 0.4, z - r * 0.4].forEach(function (px) {
      daire(c, px, y - r * 1.1, r * 0.17, '#e4e8e6');
      daire(c, px, y + r * 0.8, r * 0.17, '#e4e8e6');
    });
  } else if (id === 'dalgic') { // tek camlı dalış maskesi ve şnorkel
    const a = sol.x - r * (tek ? 1.6 : 1.2), z = sag.x + r * (tek ? 1.6 : 1.15), orta = (a + z) / 2;
    cizgi(x0, y, x1, y, M, 0.055);
    c.beginPath(); // boru: ağız hizasından yukarı
    c.moveTo(x1 - r * 0.9, y + r * 1.65);
    c.quadraticCurveTo(x1 + b * 0.015, y + r * 1.7, x1 + b * 0.015, y + r * 0.7);
    c.lineTo(x1 + b * 0.015, y - r * 1.45);
    ciz(M, 0.11);
    ciz('#ffcf1f', 0.065);
    cizgi(x1 + b * 0.015, y - r * 1.5, x1 + b * 0.015, y - r * 1.2, '#e8432c', 0.09);
    c.beginPath();
    c.moveTo(a, y - r * 1.15);
    c.lineTo(z, y - r * 1.15);
    c.quadraticCurveTo(z + r * 0.2, y + r * 1.15, z - r * 0.75, y + r * 1.1);
    c.quadraticCurveTo(orta + r * 0.35, y + r * 1.1, orta, y + r * 0.45);
    c.quadraticCurveTo(orta - r * 0.35, y + r * 1.1, a + r * 0.75, y + r * 1.1);
    c.quadraticCurveTo(a - r * 0.2, y + r * 1.15, a, y - r * 1.15);
    doldur('rgba(140,225,255,0.4)');
    ciz(M, 0.095);
    ciz('#ff7a1a', 0.055);
    cizgi(a + r * 0.45, y - r * 0.75, a + r * 1.05, y - r * 0.75, '#ffffff', 0.035);
  } else if (id === 'maske') { // kahraman maskesi: göz delikli siyah bant
    const a = x0 - b * 0.02, z = x1 + b * 0.02;
    c.beginPath();
    c.moveTo(a, y - r * 1.65);
    c.quadraticCurveTo(a + r * 1.3, y - r * 0.9, (a + z) / 2, y - r * 0.75);
    c.quadraticCurveTo(z - r * 1.3, y - r * 0.9, z, y - r * 1.65);
    c.quadraticCurveTo(z - r * 0.1, y + r * 1.0, sag.x + r * 0.2, y + r * 1.3);
    c.quadraticCurveTo((a + z) / 2 + r * 0.3, y + r * 1.2, (a + z) / 2, y + r * 0.6);
    c.quadraticCurveTo((a + z) / 2 - r * 0.3, y + r * 1.2, sol.x - r * 0.2, y + r * 1.3);
    c.quadraticCurveTo(a + r * 0.1, y + r * 1.0, a, y - r * 1.65);
    yerler.forEach(function (m) {
      c.moveTo(m.x + r * 0.8, m.y);
      c.ellipse(m.x, m.y, r * 0.8, r * 0.7, 0, 0, Math.PI * 2);
    });
    c.fillStyle = '#2b1650';
    c.fill('evenodd');
    ciz('#b58cff', 0.028);
  } else if (id === 'altin') { // Kusursuz ödülü: altın çerçeve, elmas kesim camlar, küçük taç
    const KOYU = '#5f4300', ALTIN = '#f2c230', ISIK = '#fff4b8';
    const gen = tek ? r * 1.3 : r * 1.12, yuk = r * 0.98;
    const koseler_ = [[-0.55, -1], [0.55, -1], [1, -0.42], [0.62, 0.62], [0, 1.08], [-0.62, 0.62], [-1, -0.42]]
      .map(function (n) { return [n[0] * gen, n[1] * yuk]; });
    const cokgen = function (noktalar) {
      noktalar.forEach(function (n, i) { c[i ? 'lineTo' : 'moveTo'](n[0], n[1]); });
      c.closePath();
    };
    // Saplar ve köprü: koyu sınırlı altın.
    takim(KOYU, 0.07, gen * 0.92, yuk * 0.35);
    takim(ALTIN, 0.034, gen * 0.92, yuk * 0.35);
    mercek(function () { cokgen(koseler_); }, function () {
      doldur('rgba(196,240,255,0.5)');
      // Kesme yüzeyler: ortadaki küçük yüze kenarlardan açılan üçgenler, sırayla açık koyu.
      koseler_.forEach(function (n, i) {
        const s = koseler_[(i + 1) % koseler_.length];
        c.beginPath();
        cokgen([n, s, [s[0] * 0.45, s[1] * 0.45], [n[0] * 0.45, n[1] * 0.45]]);
        doldur(i % 2 ? 'rgba(255,255,255,0.45)' : 'rgba(92,170,220,0.22)');
      });
      c.beginPath();
      cokgen(koseler_);
      ciz(KOYU, 0.078);
      ciz(ALTIN, 0.048);
      cizgi(-gen * 0.45, -yuk * 0.86, gen * 0.45, -yuk * 0.86, ISIK, 0.016);
      cizgi(-gen * 0.42, -yuk * 0.28, -gen * 0.14, -yuk * 0.6, '#ffffff', 0.028);
    });
    // Taç: köprünün (tek gözde camın) üstünde, üç sivri ve taşları.
    const tx = (sol.x + sag.x) / 2, ty = y - yuk - r * (tek ? 0.16 : -0.3), w = r * 0.82, h = r * 0.9;
    c.beginPath();
    [[-w, 0], [-w * 1.12, -h * 0.82], [-w * 0.45, -h * 0.42], [0, -h * 1.12], [w * 0.45, -h * 0.42], [w * 1.12, -h * 0.82], [w, 0]]
      .forEach(function (n, i) { c[i ? 'lineTo' : 'moveTo'](tx + n[0], ty + n[1]); });
    c.closePath();
    ciz(KOYU, 0.042);
    doldur(ALTIN);
    cizgi(tx - w * 0.72, ty - h * 0.14, tx + w * 0.72, ty - h * 0.14, ISIK, 0.018);
    [[-w * 1.12, -h * 0.82, '#ffffff'], [0, -h * 1.12, '#ff5d73'], [w * 1.12, -h * 0.82, '#ffffff']].forEach(function (n) {
      daire(c, tx + n[0], ty + n[1], r * 0.17, KOYU);
      daire(c, tx + n[0], ty + n[1], r * 0.115, n[2]);
    });
  }
  c.restore();
}

// Gözlüğün tek başına küçük resmi (rozet, bölüm kutusu).
function gozlukResmi(c, id, en, boy) {
  const b = Math.min(en / 0.82, boy / 0.46);
  const x = en / 2 - b * 0.38, y = boy * (id === 'monokl' ? 0.3 : id === 'altin' ? 0.66 : 0.5); // taç üstte yer ister
  const iki = [{ x: x + b * 0.76 * 0.31, y: y }, { x: x + b * 0.76 * 0.69, y: y }];
  gozlukCiz(c, b, id, iki, b * 0.135, { x: x, en: b * 0.76 });
}

// Bıyık ve çiller.
function biyikCiz(c, b, mx, y) {
  c.fillStyle = GORUNUM.murekkep;
  c.beginPath();
  c.moveTo(mx, y - b * 0.03);
  [-1, 1].forEach(function (o) {
    c.moveTo(mx, y - b * 0.03);
    c.quadraticCurveTo(mx + o * b * 0.1, y - b * 0.07, mx + o * b * 0.14, y);
    c.quadraticCurveTo(mx + o * b * 0.19, y + b * 0.03, mx + o * b * 0.215, y - b * 0.045);
    c.quadraticCurveTo(mx + o * b * 0.21, y + b * 0.09, mx + o * b * 0.11, y + b * 0.055);
    c.quadraticCurveTo(mx + o * b * 0.04, y + b * 0.025, mx, y + b * 0.035);
    c.closePath();
  });
  c.fill();
}

// ara, v: yanakların ortadan uzaklığı ve yüksekliği (yüzün oranı olarak).
function cilCiz(c, b, x, y, en, ust, ara, v) {
  [-1, 1].forEach(function (o) {
    const cx = x + en * (0.5 + o * ara), cy = y + ust * v;
    c.fillStyle = 'rgba(255,120,120,0.55)';
    c.beginPath();
    c.ellipse(cx, cy, b * 0.075, b * 0.045, 0, 0, Math.PI * 2);
    c.fill();
    [[-0.04, -0.012], [0.005, 0.02], [0.045, -0.018]].forEach(function (n) {
      daire(c, cx + n[0] * b, cy + n[1] * b, b * 0.015, 'rgba(60,20,10,0.75)');
    });
  });
}
