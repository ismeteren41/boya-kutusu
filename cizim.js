// Tahtanın görünüşü: boya kalıbı (metal kutu), ıslak boya, boyaya bulanmış küp ve küre.
// Oyun, menüdeki küçük tahta, dolap önizlemesi ve başlık aynı işlevleri kullanır.
// Yerlerin (bölümlerin) renk ve süsleri temalar.js içinde.

const GORUNUM = {
  duvar: '#243035', duvarYan: '#141c20', kenar: 'rgba(214,232,236,0.45)',
  zemin: '#e6e4d9', iz: '#a9a794', murekkep: '#17231f', pirinc: '#f0b43c'
};
const DERINLIK = 0.22; // duvarın ön yüzünün yüksekliği (kare boyunun oranı)

// Çok yoğun ekranda (3x, 4x) çizim pahalı, fark gözle seçilmez; pil için sınırlanır.
const ORAN_SINIRI = 2.5;
let oranTavani = ORAN_SINIRI; // cihaz yetişemezse oyun.js düşürür
function pikselOrani() {
  return Math.min((typeof window !== 'undefined' && window.devicePixelRatio) || 1, oranTavani);
}

// Rengi koyulaştırır (oran < 0) ya da açar (oran > 0).
function tonla(renk, oran) {
  const hedef = oran < 0 ? 0 : 255, k = Math.abs(oran);
  return 'rgb(' + [1, 3, 5].map(function (i) {
    const v = parseInt(renk.slice(i, i + 2), 16);
    return Math.round(v + (hedef - v) * k);
  }).join(',') + ')';
}

// Kare numarasından hep aynı "rastgele" sayı: boya kenarları titremesin diye.
function karisik(no, tuz) {
  const s = Math.sin(no * 127.1 + tuz * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// Köşeleri ayrı ayrı yuvarlanabilen dikdörtgen. kose: [sol üst, sağ üst, sağ alt, sol alt]
function kutuYolu(c, x, y, en, boy, kose) {
  c.moveTo(x + kose[0], y);
  c.arcTo(x + en, y, x + en, y + boy, kose[1]);
  c.arcTo(x + en, y + boy, x, y + boy, kose[2]);
  c.arcTo(x, y + boy, x, y, kose[3]);
  c.arcTo(x, y, x + en, y, kose[0]);
  c.closePath();
}

function daire(c, x, y, yaricap, renk) {
  c.fillStyle = renk;
  c.beginPath();
  c.arc(x, y, yaricap, 0, Math.PI * 2);
  c.fill();
}

// Yalnız iki komşusu da boş olan köşe yuvarlanır; böylece kareler tek parça görünür.
function koseler(dolu, x, y, r) {
  const u = dolu(x, y - 1), a = dolu(x, y + 1), sl = dolu(x - 1, y), sg = dolu(x + 1, y);
  return [u || sl ? 0 : r, u || sg ? 0 : r, a || sg ? 0 : r, a || sl ? 0 : r];
}

const KOMSULAR = [[0, -1], [1, 0], [0, 1], [-1, 0]];

// Islak boya: önce biraz koyu renkle bütün şekil, sonra içine asıl renk (kenar izi kalır).
// kareler: [{x, y, no}], dolu(x,y): boyalı mı, tasar(x,y): boya o yana taşabilir mi.
function boyaCiz(c, kareler, dolu, tasar, b, renk) {
  const kenar = Math.max(Math.min(1.5, b * 0.18), b * 0.06); // küçük harflerde kenar da küçülür
  const altin = renk === RENKLER[ALTIN_RENK];
  [0, 1].forEach(function (kat) {
    c.fillStyle = !kat ? tonla(renk, -0.3) : altin ? altinGecisi(c, b) : renk;
    c.beginPath();
    kareler.forEach(function (k) {
      const pay = KOMSULAR.map(function (d) { // üst, sağ, alt, sol
        return kat && !dolu(k.x + d[0], k.y + d[1]) ? kenar : 0;
      });
      kutuYolu(c, k.x * b + pay[3], k.y * b + pay[0],
        b - pay[1] - pay[3] + 0.5, b - pay[0] - pay[2] + 0.5, // yarım piksel taşma ek yerini kapatır
        koseler(dolu, k.x, k.y, b * 0.32 - (kat ? kenar : 0)));
    });
    c.fill();
    // Kenarlarda küçük taşmalar.
    kareler.forEach(function (k) {
      KOMSULAR.forEach(function (d, i) {
        const nx = k.x + d[0], ny = k.y + d[1];
        if (dolu(nx, ny) || !tasar(nx, ny)) return;
        if (karisik(k.no, i + 11) < 0.3) return; // her kenar düzensiz olmasın
        const kayma = 0.34 + karisik(k.no, i) * 0.32;
        const uzun = b * (0.22 + karisik(k.no, i + 7) * 0.14);
        const kisa = b * (0.022 + karisik(k.no, i + 5) * 0.035);
        const ic = kat ? kenar : 0; // asıl renk katı içeri kayar, koyu kenar taşmayı da izler
        const x = k.x * b + (d[0] ? b * (d[0] + 1) / 2 - d[0] * ic : b * kayma);
        const y = k.y * b + (d[1] ? b * (d[1] + 1) / 2 - d[1] * ic : b * kayma);
        c.beginPath();
        c.ellipse(x, y, Math.max(0.5, d[0] ? kisa : uzun), Math.max(0.5, d[0] ? uzun : kisa), 0, 0, Math.PI * 2);
        c.fill();
      });
    });
  });
  if (altin) altinPariltilari(c, kareler, b);
  // Ölçülü parlaklık: yalnız bazı üst kenarlarda kısa bir ışık.
  c.strokeStyle = 'rgba(255,255,255,0.42)';
  c.lineCap = 'round';
  c.lineWidth = Math.max(1, b * 0.055);
  kareler.forEach(function (k) {
    if (dolu(k.x, k.y - 1) || karisik(k.no, 3) < 0.35) return;
    const x = k.x * b + b * (0.24 + karisik(k.no, 4) * 0.2);
    c.beginPath();
    c.moveTo(x, k.y * b + b * 0.2);
    c.lineTo(x + b * (0.12 + karisik(k.no, 5) * 0.18), k.y * b + b * 0.19);
    c.stroke();
  });
}

// Altın: çapraz parlak ve koyu şeritler. Geçiş tahtanın sol üstüne bağlıdır (b birimiyle), bu yüzden
// yalnız bir bölgeyi yeniden boyamak da aynı resmi verir; düz boyayla aynı maliyette tek dolgudur.
function altinGecisi(c, b) {
  const boy = b * 24, g = c.createLinearGradient(0, 0, boy * 0.5, boy * 0.5);
  const tonlar = ['#b58c0c', '#d9b02a', '#fff0a8', '#c99d15', '#a57c08'];
  const adim = 1 / 30;
  for (let i = 0; i <= 30; i++) g.addColorStop(i * adim, tonlar[i % tonlar.length]);
  return g;
}

// Az sayıda sabit, dört köşeli parıltı: yalnız bazı karelerde, hep aynı yerde.
function altinPariltilari(c, kareler, b) {
  c.fillStyle = '#fffdf0';
  kareler.forEach(function (k) {
    if (karisik(k.no, 21) < 0.68) return;
    const x = (k.x + 0.28 + karisik(k.no, 22) * 0.44) * b, y = (k.y + 0.3 + karisik(k.no, 23) * 0.4) * b;
    const r = b * (0.1 + karisik(k.no, 24) * 0.06), d = r * 0.18;
    c.beginPath();
    c.moveTo(x, y - r);
    c.quadraticCurveTo(x + d, y - d, x + r, y);
    c.quadraticCurveTo(x + d, y + d, x, y + r);
    c.quadraticCurveTo(x - d, y + d, x - r, y);
    c.quadraticCurveTo(x - d, y - d, x, y - r);
    c.fill();
  });
}

// Renk körü desteği açıksa boyalı kareler çizgili olur. ekranlar.js ayarlar.
let BOYA_DESENI = false;

// Kurumuş boya: mat, kabarık, çatlak bir karo; artık duvardır.
function kuruCiz(c, kareler, b, renk) {
  kareler.forEach(function (k) {
    const x = k.x * b, y = k.y * b;
    const kutu = function (kx, ky, ke, kb, dolgu) {
      c.fillStyle = dolgu;
      c.beginPath();
      kutuYolu(c, kx, ky, ke, kb, [b * 0.12, b * 0.12, b * 0.12, b * 0.12]);
      c.fill();
    };
    kutu(x, y, b + 0.5, b + 0.5, tonla(renk, -0.68));
    kutu(x + b * 0.06, y + b * 0.04, b * 0.88, b * 0.76, tonla(renk, -0.3));
    kutu(x + b * 0.06, y + b * 0.04, b * 0.88, b * 0.76, 'rgba(128,128,116,0.28)');
    c.fillStyle = 'rgba(255,255,255,0.3)';
    c.fillRect(x + b * 0.16, y + b * 0.07, b * 0.68, Math.max(1, b * 0.035));
    c.strokeStyle = tonla(renk, -0.68);
    c.lineWidth = Math.max(1, b * 0.035);
    c.beginPath(); // iki küçük çatlak
    const ox = x + b * (0.35 + karisik(k.no, 21) * 0.3), oy = y + b * (0.3 + karisik(k.no, 22) * 0.25);
    c.moveTo(x + b * 0.08, y + b * (0.2 + karisik(k.no, 23) * 0.45));
    c.lineTo(ox, oy);
    c.lineTo(x + b * (0.55 + karisik(k.no, 24) * 0.35), y + b * 0.78);
    c.moveTo(ox, oy);
    c.lineTo(x + b * (0.6 + karisik(k.no, 25) * 0.3), y + b * 0.1);
    c.stroke();
  });
}

// ---- Kütük köprü ----
// hal: 'saglam' (renk yok: ahşap; renk verilirse boyanmış) ya da 'kirik' (renk: boya izi).
// yatay: geçiş soldan sağa. Sol üstü (x, y), bir kare.
function kopruCiz(c, x, y, b, yatay, hal, renk) {
  c.save();
  c.translate(x + b / 2, y + b / 2);
  if (!yatay) c.rotate(Math.PI / 2);
  c.translate(-b / 2, -b / 2);
  const kutu = function (kx, ky, ke, kb, r, dolgu) {
    c.fillStyle = dolgu;
    c.beginPath();
    kutuYolu(c, kx, ky, ke, kb, [r, r, r, r]);
    c.fill();
  };
  // Altındaki boşluk: koyu, ortası daha da derin.
  c.fillStyle = '#1c1611';
  c.fillRect(0, 0, b + 0.5, b + 0.5);
  c.fillStyle = '#0b0807';
  c.fillRect(0, b * 0.2, b + 0.5, b * 0.6);
  const ahsap = renk || '#b77a42';
  const ip = '#ecd29a', ipKalin = Math.max(1.2, b * 0.06);
  if (hal !== 'kirik') {
    for (let i = 0; i < 4; i++) { // yan yana dört kütük
      const kx = b * (0.045 + i * 0.235), ke = b * 0.2;
      kutu(kx, b * 0.07, ke, b * 0.86, ke * 0.45, tonla(ahsap, -0.5));
      kutu(kx + ke * 0.1, b * 0.085, ke * 0.72, b * 0.8, ke * 0.34, ahsap);
      c.fillStyle = 'rgba(255,255,255,0.28)';
      c.fillRect(kx + ke * 0.25, b * 0.2, Math.max(1, ke * 0.18), b * 0.56);
      daire(c, kx + ke * 0.5, b * 0.12, ke * 0.26, renk ? tonla(renk, 0.45) : '#e3b77f'); // kesik uç
    }
    c.strokeStyle = ip;
    c.lineWidth = ipKalin;
    c.beginPath();
    [0.24, 0.76].forEach(function (v) { c.moveTo(0, b * v); c.lineTo(b + 0.5, b * v); });
    c.stroke();
  } else {
    // İki yakada kırık kütük uçları; ortası boş.
    [false, true].forEach(function (sag) {
      c.save();
      if (sag) { c.translate(b, b); c.rotate(Math.PI); }
      const uc = function (noktalar, dolgu) {
        c.fillStyle = dolgu;
        c.beginPath();
        noktalar.forEach(function (n, i) { c[i ? 'lineTo' : 'moveTo'](n[0] * b, n[1] * b); });
        c.closePath();
        c.fill();
      };
      uc([[0, 0.07], [0.2, 0.09], [0.14, 0.22], [0.31, 0.3], [0.17, 0.4], [0.24, 0.52],
        [0.12, 0.6], [0.29, 0.72], [0.15, 0.8], [0.22, 0.93], [0, 0.93]], '#5d3b20');
      uc([[0, 0.12], [0.13, 0.14], [0.08, 0.25], [0.22, 0.31], [0.11, 0.41], [0.17, 0.51],
        [0.07, 0.6], [0.2, 0.72], [0.09, 0.8], [0.14, 0.88], [0, 0.88]], '#b77a42');
      if (renk) { // yakada kalan boya izi
        c.fillStyle = renk;
        c.fillRect(0, b * 0.1, b * 0.085, b * 0.8);
        daire(c, b * 0.13, b * 0.31, b * 0.07, renk);
        daire(c, b * 0.12, b * 0.69, b * 0.085, renk);
      }
      c.strokeStyle = ip; // kopan ip aşağı sarkar
      c.lineWidth = ipKalin;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(0, b * 0.24);
      c.quadraticCurveTo(b * 0.26, b * 0.25, b * 0.33, b * 0.45);
      c.stroke();
      c.restore();
    });
    // Aşağıda görünen bir kıymık.
    c.save();
    c.translate(b * 0.5, b * 0.6);
    c.rotate(0.7);
    kutu(-b * 0.11, -b * 0.035, b * 0.22, b * 0.07, b * 0.02, '#5d3b20');
    c.restore();
  }
  c.restore();
}

// ---- Özel kareler: her biri elle bırakılmış bir nesne. ----
// Boyanınca renk değişir, biçim değişmez: renk ayırt edilmeden de tanınır.
// c, sol üst (x, y), kare boyu b; renk verilirse boyanmış hâli.
function ozelCiz(c, x, y, b, harf, renk) {
  c.save();
  c.translate(x, y);
  c.scale(b / 100, b / 100); // çizimler 100 birimlik karede
  c.lineCap = c.lineJoin = 'round';
  const boya = function (dolgu, kenar, kalin) {
    c.fillStyle = dolgu;
    c.fill();
    if (!kenar) return;
    c.strokeStyle = kenar;
    c.lineWidth = kalin || 6;
    c.stroke();
  };
  const cizgi = function (renk_, kalin, yol) {
    c.strokeStyle = renk_;
    c.lineWidth = kalin;
    c.beginPath();
    yol();
    c.stroke();
  };
  const nokta = function (nx, ny, r, renk_) { daire(c, nx, ny, r, renk_); };
  if (harf === 'S') { // kum birikintisi: basık tepe, dalga izleri, taneler
    const koyu = renk ? tonla(renk, -0.55) : '#8a6428';
    c.beginPath();
    c.moveTo(6, 74);
    c.bezierCurveTo(10, 52, 24, 52, 32, 40);
    c.bezierCurveTo(44, 18, 60, 18, 68, 40);
    c.bezierCurveTo(76, 54, 92, 50, 95, 72);
    c.bezierCurveTo(98, 90, 74, 92, 50, 91);
    c.bezierCurveTo(24, 92, 3, 90, 6, 74);
    c.closePath();
    boya(renk ? tonla(renk, 0.42) : '#dfb86e', koyu, 6);
    cizgi(koyu, 5, function () {
      c.moveTo(20, 70); c.quadraticCurveTo(32, 62, 44, 70); c.quadraticCurveTo(56, 78, 68, 70);
      c.moveTo(38, 49); c.quadraticCurveTo(48, 43, 58, 50);
    });
    [[80, 74], [56, 84], [30, 82], [66, 57], [48, 32]].forEach(function (n) { nokta(n[0], n[1], 3.4, koyu); });
  } else if (harf === 'H') { // bal: akışkan leke ve petek gözleri
    const koyu = renk ? tonla(renk, -0.55) : '#8a5200';
    c.beginPath();
    c.moveTo(18, 20);
    c.bezierCurveTo(34, 2, 50, 20, 64, 10);
    c.bezierCurveTo(86, 0, 99, 24, 88, 40);
    c.bezierCurveTo(78, 54, 100, 62, 92, 80);
    c.bezierCurveTo(84, 100, 66, 84, 56, 92);
    c.bezierCurveTo(42, 106, 30, 88, 24, 86);
    c.bezierCurveTo(0, 88, 2, 66, 14, 56);
    c.bezierCurveTo(22, 46, 2, 34, 18, 20);
    c.closePath();
    boya(renk ? tonla(renk, 0.16) : '#f5ae1c', koyu, 6);
    [[36, 38], [62, 38], [49, 61]].forEach(function (m) {
      c.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = Math.PI / 6 + i * Math.PI / 3;
        c[i ? 'lineTo' : 'moveTo'](m[0] + Math.cos(a) * 14, m[1] + Math.sin(a) * 14);
      }
      c.closePath();
      boya(renk ? tonla(renk, -0.12) : '#ffd35a', koyu, 4.5);
    });
    cizgi('rgba(255,255,255,0.8)', 6, function () { c.moveTo(18, 70); c.quadraticCurveTo(20, 80, 30, 80); });
  } else if (AKINTI_YONU[harf]) { // akıntı: kıyısı dalgalı su yolu, yöne kıvrılan dalgalar
    const d = YONLER[AKINTI_YONU[harf]];
    c.translate(50, 50);
    c.rotate(Math.atan2(d.y, d.x));
    c.beginPath(); // yanlar dalgalı: su akışı boyunca
    c.moveTo(-46, -36);
    c.bezierCurveTo(-30, -50, -14, -32, 2, -40);
    c.bezierCurveTo(18, -50, 30, -32, 46, -40);
    c.bezierCurveTo(52, -14, 40, 12, 46, 38);
    c.bezierCurveTo(30, 50, 18, 32, 2, 40);
    c.bezierCurveTo(-14, 50, -30, 32, -46, 40);
    c.bezierCurveTo(-52, 14, -40, -12, -46, -36);
    c.closePath();
    boya(renk ? tonla(renk, -0.14) : '#3c9bd6', renk ? tonla(renk, -0.6) : '#17577f', 6);
    const dalgalar = function () {
      [-15, 19].forEach(function (k) {
        c.moveTo(k - 13, -25);
        c.bezierCurveTo(k - 9, -14, k + 6, -13, k + 14, 0);
        c.bezierCurveTo(k + 6, 13, k - 9, 14, k - 13, 25);
      });
    };
    cizgi('#10242c', 17, dalgalar);
    cizgi('#f4fdff', 9, dalgalar);
    cizgi('#f4fdff', 4.5, function () { c.moveTo(-39, -8); c.quadraticCurveTo(-34, -13, -29, -8); c.moveTo(-38, 14); c.quadraticCurveTo(-33, 9, -28, 14); });
  } else if (RUZGAR_YONU[harf]) { // rüzgâr: karosuz, ince kıvrımlı esintiler
    const d = YONLER[RUZGAR_YONU[harf]];
    c.translate(50, 50);
    c.rotate(Math.atan2(d.y, d.x));
    c.translate(-50, -50);
    const esinti = function () {
      c.moveTo(8, 30); c.lineTo(52, 30); c.bezierCurveTo(78, 30, 78, 6, 62, 9);
      c.moveTo(6, 51); c.lineTo(88, 51); c.moveTo(72, 37); c.lineTo(90, 51); c.lineTo(72, 65);
      c.moveTo(16, 73); c.lineTo(48, 73); c.bezierCurveTo(72, 73, 72, 96, 56, 92);
    };
    cizgi('#22405c', 13, esinti);
    cizgi('#f6fbff', 5.5, esinti);
  } else if (harf === 'J') { // jöle: kalıptan çıkmış dilimli tatlı, tabağında
    const koyu = renk ? tonla(renk, -0.55) : '#8c1f4d';
    c.beginPath();
    c.ellipse(50, 76, 45, 17, 0, 0, Math.PI * 2);
    boya('#f4f1e6', '#59645e', 5);
    c.beginPath();
    c.moveTo(15, 70);
    c.bezierCurveTo(8, 58, 16, 48, 24, 48);
    c.bezierCurveTo(20, 30, 32, 24, 38, 27);
    c.bezierCurveTo(40, 8, 60, 8, 62, 27);
    c.bezierCurveTo(68, 24, 80, 30, 76, 48);
    c.bezierCurveTo(84, 48, 92, 58, 85, 70);
    c.bezierCurveTo(78, 86, 22, 86, 15, 70);
    c.closePath();
    boya(renk ? tonla(renk, 0.2) : '#ee5f98', koyu, 6);
    cizgi(koyu, 4, function () { c.moveTo(38, 30); c.quadraticCurveTo(30, 54, 33, 74); c.moveTo(62, 30); c.quadraticCurveTo(70, 54, 67, 74); });
    cizgi('rgba(255,255,255,0.85)', 7, function () { c.moveTo(45, 24); c.quadraticCurveTo(42, 34, 43, 46); });
  } else if (harf >= '1' && harf <= '3') { // tünel ağzı: çiftler çerçevenin biçimiyle ayrılır
    const n = +harf;
    const cerceve = function (pay) {
      c.beginPath();
      if (n === 1) c.arc(50, 50, 44 - pay, 0, Math.PI * 2);
      else if (n === 2) kutuYolu(c, 8 + pay, 8 + pay, 84 - 2 * pay, 84 - 2 * pay, [10, 10, 10, 10]);
      else {
        c.moveTo(50, 3 + pay * 1.7);
        c.lineTo(97 - pay * 1.5, 89 - pay * 0.9);
        c.lineTo(3 + pay * 1.5, 89 - pay * 0.9);
        c.closePath();
      }
    };
    cerceve(0);
    boya(renk ? tonla(renk, 0.12) : '#b07a44', renk ? tonla(renk, -0.65) : '#3c2410', 7);
    cerceve(n === 3 ? 13 : 15);
    boya('#140d09', '#000', 3);
    const ny = n === 3 ? 66 : 52;
    for (let i = 0; i < n; i++) nokta(50 + (i - (n - 1) / 2) * 16, ny, 6.5, '#f0b43c');
  }
  c.restore();
}

// Işıklı kapı. a: düz çubuklar ve yuvarlak lamba; c: çapraz kafes ve baklava lamba.
// acik: 0 kapalı (çubuklar yukarıda), 1 açık (yere inmiş, yerinde yalnız delikleri).
function kapiCiz(c, x, y, b, harf, acik) {
  c.save();
  c.translate(x, y);
  c.scale(b / 100, b / 100);
  c.lineCap = c.lineJoin = 'round';
  const a = harf === 'a', isik = a ? '#ffc53d' : '#7fd8ff', koyu = '#171c24';
  const cizgi = function (renk, kalin, yol) {
    c.strokeStyle = renk;
    c.lineWidth = kalin;
    c.beginPath();
    yol();
    c.stroke();
  };
  const lamba = function (lx, ly, r, dolgu) {
    c.beginPath();
    if (a) c.arc(lx, ly, r, 0, Math.PI * 2);
    else { c.moveTo(lx, ly - r * 1.3); c.lineTo(lx + r * 1.3, ly); c.lineTo(lx, ly + r * 1.3); c.lineTo(lx - r * 1.3, ly); c.closePath(); }
    c.fillStyle = dolgu;
    c.fill();
    c.strokeStyle = koyu;
    c.lineWidth = 5;
    c.stroke();
  };
  // İki yanda direkler.
  [3, 83].forEach(function (px) {
    c.fillStyle = koyu;
    c.beginPath();
    kutuYolu(c, px, 8, 14, 84, a ? [7, 7, 7, 7] : [1, 1, 1, 1]);
    c.fill();
    c.fillStyle = isik;
    c.fillRect(px + 4, 16, 6, 14);
    c.fillRect(px + 4, 70, 6, 14);
  });
  const boy = 76 * (1 - acik);
  if (acik > 0.9) { // açık: eşik çizgisi ve çubuk delikleri
    cizgi(koyu, 3.5, function () { c.moveTo(20, 86); c.lineTo(80, 86); });
    (a ? [31, 50, 69] : [28, 42, 58, 72]).forEach(function (px) { daire(c, px, 86, 6, koyu); daire(c, px, 85, 2.6, isik); });
    c.globalAlpha = 0.85;
    lamba(50, 38, 10, 'rgba(255,255,255,0.35)');
    c.globalAlpha = 1;
  } else {
    const ust = 88 - boy;
    const teller = function () {
      if (a) [31, 50, 69].forEach(function (px) { c.moveTo(px, 88); c.lineTo(px, ust); });
      else {
        c.moveTo(20, 88); c.lineTo(80, ust); c.moveTo(20, ust); c.lineTo(80, 88);
        c.moveTo(50, 88); c.lineTo(80, ust + boy / 2); c.lineTo(50, ust); c.lineTo(20, ust + boy / 2); c.closePath();
      }
      c.moveTo(17, ust + 3); c.lineTo(83, ust + 3);
    };
    cizgi(koyu, 11, teller);
    cizgi('#c9d2da', 4, teller);
    lamba(50, ust + boy / 2, 13 * Math.max(0.5, 1 - acik), isik);
  }
  c.restore();
}

// ---- Yol üstünde yer: kayma, köşe, zıplama ve ışınlanma. ----
// ilerleme: yolun kaçıncı adımında (ondalıklı). adimlar yoksa dümdüz kayma.
function yolNoktasi(en, yol, adimlar, ilerleme) {
  const yer = function (no) { return { x: no % en, y: Math.floor(no / en) }; };
  if (yol.length < 2) return yer(yol[0]);
  const i = Math.max(0, Math.min(Math.floor(ilerleme), yol.length - 2)), f = ilerleme - i;
  const a = yer(yol[i]), b = yer(yol[i + 1]);
  const tur = adimlar ? adimlar[i].tur : 'kay';
  if (tur === 'isin') { // girip küçülür, eşinden büyüyerek çıkar
    const s = f < 0.5 ? a : b;
    return { x: s.x, y: s.y, olcek: Math.max(0.08, Math.abs(1 - 2 * f)) };
  }
  if (tur === 'zipla') {
    const yay = Math.sin(Math.max(0, Math.min(1, f)) * Math.PI);
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, yukari: yay * 0.85, olcek: 1 + yay * 0.2, golge: yay };
  }
  const duz = function (t) { return t === 'kay' || t === 'don'; };
  if (adimlar) { // köşeyi yuvarlayarak döner
    let p, q, r, t;
    if (f > 0.5 && i + 2 < yol.length && duz(adimlar[i + 1].tur) && adimlar[i + 1].yon !== adimlar[i].yon) {
      p = a; q = b; r = yer(yol[i + 2]); t = f - 0.5;
    } else if (f < 0.5 && i > 0 && duz(adimlar[i - 1].tur) && adimlar[i - 1].yon !== adimlar[i].yon) {
      p = yer(yol[i - 1]); q = a; r = b; t = f + 0.5;
    }
    if (q) {
      const u = 1 - t;
      return {
        x: u * u * (p.x + q.x) / 2 + 2 * u * t * q.x + t * t * (q.x + r.x) / 2,
        y: u * u * (p.y + q.y) / 2 + 2 * u * t * q.y + t * t * (q.y + r.y) / 2
      };
    }
  }
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
}

// Bu ilerlemede karenin "vardığı" adım: zıplarken ancak konunca boyanır.
function yolAdimi(adimlar, ilerleme, adimSayisi) {
  const i = Math.floor(ilerleme), f = ilerleme - i;
  const esik = adimlar && adimlar[i] && adimlar[i].tur === 'zipla' ? 0.9 : 0.5;
  return Math.min(adimSayisi, f >= esik ? i + 1 : i);
}

// Kırılma anı: birkaç kıymık savrulur (oran 0..1).
function kiymikCiz(c, x, y, b, oran) {
  c.globalAlpha = Math.max(0, 1 - oran * oran);
  for (let i = 0; i < 6; i++) {
    const aci = i * 1.05 + 0.4, u = b * (0.15 + oran * (0.55 + (i % 3) * 0.12));
    c.save();
    c.translate(x + Math.cos(aci) * u, y + Math.sin(aci) * u + oran * oran * b * 0.3);
    c.rotate(aci + oran * 4);
    c.fillStyle = '#2a1a0c';
    c.fillRect(-b * 0.12, -b * 0.05, b * 0.24, b * 0.1);
    c.fillStyle = i % 2 ? '#d89b5c' : '#b77a42';
    c.fillRect(-b * 0.1, -b * 0.03, b * 0.2, b * 0.06);
    c.restore();
  }
  c.globalAlpha = 1;
}

// Boyasız zemin düz kalır; yaş boyada eğik çizgi, kurumuşta çapraz tarama.
function desenCiz(c, kareler, b, kuru) {
  c.lineCap = 'round';
  c.lineWidth = Math.max(1.2, b * 0.055);
  kareler.forEach(function (k) {
    const x = k.x * b, y = k.y * b;
    const cizgi = function (ax, ay, bx, by) { c.moveTo(x + ax * b, y + ay * b); c.lineTo(x + bx * b, y + by * b); };
    c.strokeStyle = 'rgba(255,255,255,0.6)';
    c.beginPath();
    cizgi(0.22, 0.52, 0.52, 0.22);
    cizgi(0.48, 0.76, 0.78, 0.46);
    c.stroke();
    if (!kuru || !kuru.has(k.no)) return;
    c.strokeStyle = 'rgba(0,0,0,0.6)';
    c.beginPath();
    cizgi(0.48, 0.22, 0.78, 0.52);
    cizgi(0.22, 0.46, 0.52, 0.76);
    c.stroke();
  });
}

function bosTuval(en, boy, oran) {
  const tuval = document.createElement('canvas');
  tuval.width = Math.ceil(en * oran);
  tuval.height = Math.ceil(boy * oran);
  const c = tuval.getContext('2d');
  c.setTransform(oran, 0, 0, oran, 0, 0);
  return { tuval: tuval, c: c };
}

// Değişmeyen kısımlar bir kez çizilip saklanır: alt (zemin) ve üst (duvarlar).
// tema: temalar.js'ten bir yer; verilmezse atölye.
function tahtaHazirla(bolum, b, oran, tema) {
  const T = tema || GORUNUM;
  const en = bolum.en * b, boy = bolum.boy * b + b * 0.4;
  const icinde = function (x, y) { return x >= 0 && y >= 0 && x < bolum.en && y < bolum.boy; };
  const zeminMi = function (x, y) { return icinde(x, y) && !bolum.duvar[y * bolum.en + x]; };
  // Zemine komşu olmayan duvarlar çizilmez; böylece her kutunun kendi şekli olur.
  const duvarMi = function (x, y) {
    if (!icinde(x, y) || !bolum.duvar[y * bolum.en + x]) return false;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) if (zeminMi(x + dx, y + dy)) return true;
    }
    return false;
  };
  const duvarlar = [], zeminler = [];
  for (let no = 0; no < bolum.duvar.length; no++) {
    const k = { x: no % bolum.en, y: Math.floor(no / bolum.en), no: no };
    if (duvarMi(k.x, k.y)) duvarlar.push(k);
    else if (!bolum.duvar[no]) zeminler.push(k);
  }
  const duvarYolu = function (c, asagi) {
    c.beginPath();
    duvarlar.forEach(function (k) {
      kutuYolu(c, k.x * b, k.y * b + asagi, b + 0.5, b + 0.5, koseler(duvarMi, k.x, k.y, b * 0.3));
    });
  };

  const alt = bosTuval(en, boy, oran), ust = bosTuval(en, boy, oran);
  // Kutunun masaya düşen gölgesi.
  alt.c.shadowColor = 'rgba(0,0,0,0.55)';
  alt.c.shadowBlur = b * 0.35 * oran;
  alt.c.shadowOffsetY = b * 0.12 * oran;
  duvarYolu(alt.c, b * DERINLIK);
  alt.c.fillStyle = T.duvarYan;
  alt.c.fill();
  alt.c.shadowColor = 'transparent';
  zeminler.forEach(function (k) {
    const x = k.x * b, y = k.y * b;
    alt.c.fillStyle = T.zemin;
    alt.c.fillRect(x, y, b + 0.5, b + 0.5);
    // Kare izleri: köşelerde küçük artılar ve ortada bir nokta.
    alt.c.fillStyle = T.iz;
    alt.c.fillRect(x, y, b * 0.1, 1);
    alt.c.fillRect(x, y, 1, b * 0.1);
    alt.c.fillRect(x + b * 0.9, y + b - 1, b * 0.1, 1);
    alt.c.fillRect(x + b - 1, y + b * 0.9, 1, b * 0.1);
    daire(alt.c, x + b / 2, y + b / 2, b * 0.05, T.iz);
    if (tema) temaZeminIzi(alt.c, tema, x, y, b, k.no);
  });

  // Köprüler: geçiş yönü, iki karşı komşunun açık olduğu yön.
  let kopru = null;
  if (bolum.kopru) {
    kopru = {};
    zeminler.forEach(function (k) {
      if (!bolum.kopru[k.no]) return;
      kopru[k.no] = zeminMi(k.x - 1, k.y) && zeminMi(k.x + 1, k.y);
      kopruCiz(alt.c, k.x * b, k.y * b, b, kopru[k.no], 'saglam', null);
    });
  }

  // Özel kareler zemine çizilir; kapılar duruma bağlı olduğundan ayrı tutulur.
  let ozel = null;
  const kapilar = [];
  if (bolum.ozel) {
    ozel = {};
    zeminler.forEach(function (k) {
      const harf = bolum.ozel[k.no];
      if (!harf) return;
      if (harf === 'a' || harf === 'c') { kapilar.push({ no: k.no, x: k.x, y: k.y, harf: harf }); return; }
      ozel[k.no] = harf;
      ozelCiz(alt.c, k.x * b, k.y * b, b, harf, null);
    });
  }

  // Duvarın yuvarlak köşesinin ardından masa değil zemin görünsün.
  duvarlar.forEach(function (k) {
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (d) {
      if (!zeminMi(k.x + d[0], k.y) && !zeminMi(k.x, k.y + d[1])) return;
      alt.c.fillStyle = T.zemin;
      alt.c.fillRect(k.x * b + (d[0] > 0 ? b / 2 : 0), k.y * b + (d[1] > 0 ? b / 2 : 0), b / 2 + 0.5, b / 2 + 0.5);
    });
  });
  // Duvar dibindeki yumuşak gölge (boyanın da üstüne düşer).
  const golge = function (x, y, gx, gy, gen, yuk) {
    const g = ust.c.createLinearGradient(x, y, x + gx, y + gy);
    g.addColorStop(0, 'rgba(10,20,20,0.34)');
    g.addColorStop(1, 'rgba(10,20,20,0)');
    ust.c.fillStyle = g;
    ust.c.fillRect(x, y, gen, yuk);
  };
  zeminler.forEach(function (k) {
    const x = k.x * b, y = k.y * b;
    if (!zeminMi(k.x, k.y - 1)) golge(x, y + b * DERINLIK, 0, b * 0.18, b, b * 0.18);
    if (!zeminMi(k.x - 1, k.y)) golge(x, y, b * 0.16, 0, b * 0.16, b);
    if (!zeminMi(k.x + 1, k.y)) golge(x + b, y, -b * 0.09, 0, -b * 0.09, b);
  });
  // Ön yüz, sonra üstüne ışık alan üst yüz.
  duvarYolu(ust.c, b * DERINLIK);
  ust.c.fillStyle = T.duvarYan;
  ust.c.fill();
  duvarYolu(ust.c, 0);
  ust.c.fillStyle = T.duvar;
  ust.c.fill();
  // Emaye parlaklığı: sol üstten gelen ışık, yalnız duvarın üstünde.
  const isik = ust.c.createLinearGradient(0, 0, en, boy);
  [[0, 0.17], [0.28, 0.04], [0.36, 0.11], [0.44, 0.02], [1, 0]].forEach(function (a) {
    isik.addColorStop(a[0], 'rgba(200,235,245,' + a[1] + ')');
  });
  ust.c.fillStyle = isik;
  ust.c.fill();
  if (tema) duvarlar.forEach(function (k) { temaDuvarSusu(ust.c, tema, k.x * b, k.y * b, b, k.no); });
  // Kıvrılmış dış kenar: kutunun dışına bakan yanlarda ince bir oluk.
  const disari = function (x, y) { return !duvarMi(x, y) && !zeminMi(x, y); };
  const ic = b * 0.16;
  duvarlar.forEach(function (k) {
    const x = k.x * b, y = k.y * b;
    KOMSULAR.forEach(function (d) {
      if (!disari(k.x + d[0], k.y + d[1])) return;
      const yatay = d[1] !== 0;
      // Köşede öteki kenarın oluğuyla buluşsun.
      const bas = disari(k.x - (yatay ? 1 : 0), k.y - (yatay ? 0 : 1)) ? ic : 0;
      const son = disari(k.x + (yatay ? 1 : 0), k.y + (yatay ? 0 : 1)) ? b - ic : b;
      const yer = d[0] + d[1] < 0 ? ic : b - ic;
      [['rgba(0,0,0,0.45)', 0], ['rgba(214,232,236,0.2)', 1.5]].forEach(function (cizgi) {
        ust.c.fillStyle = cizgi[0];
        if (yatay) ust.c.fillRect(x + bas, y + yer + cizgi[1], son - bas, 1.5);
        else ust.c.fillRect(x + yer + cizgi[1], y + bas, 1.5, son - bas);
      });
    });
  });
  // Açık metal kenar: yalnız duvarın bittiği yerlerde.
  const kalin = Math.max(1, b * 0.04);
  duvarlar.forEach(function (k) {
    const x = k.x * b, y = k.y * b, r = koseler(duvarMi, k.x, k.y, b * 0.3);
    ust.c.fillStyle = T.kenar;
    if (!duvarMi(k.x, k.y - 1)) ust.c.fillRect(x + r[0], y, b - r[0] - r[1], kalin);
    if (!duvarMi(k.x, k.y + 1)) ust.c.fillRect(x + r[3], y + b - kalin, b - r[3] - r[2], kalin);
    ust.c.fillStyle = 'rgba(214,232,236,0.22)';
    if (!duvarMi(k.x - 1, k.y)) ust.c.fillRect(x, y + r[0], kalin, b - r[0] - r[3]);
    if (!duvarMi(k.x + 1, k.y)) ust.c.fillRect(x + b - kalin, y + r[1], kalin, b - r[1] - r[2]);
  });
  return { bolum: bolum, b: b, en: en, boy: boy, alt: alt.tuval, ust: ust.tuval, zeminMi: zeminMi, kopru: kopru, ozel: ozel, kapilar: kapilar };
}

// sahne: { boya, renk, kare: {x, y}, bakis, goz, ezilme, kureler, zaman, yol, patlama, yuz } (tek parça çizim)
function tahtaCiz(c, hazir, sahne) {
  const b = hazir.b, bolum = hazir.bolum;
  c.clearRect(0, 0, hazir.en, hazir.boy);
  c.drawImage(hazir.alt, 0, 0, hazir.en, hazir.boy);
  const kareler = [];
  sahne.boya.forEach(function (no) {
    kareler.push({ x: no % bolum.en, y: Math.floor(no / bolum.en), no: no });
  });
  const dolu = function (x, y) { return hazir.zeminMi(x, y) && sahne.boya.has(y * bolum.en + x); };
  boyaCiz(c, kareler, dolu, hazir.zeminMi, b, sahne.renk);
  boyaliKopruler(c, hazir, kareler, sahne.renk, sahne.kirik);
  c.drawImage(hazir.ust, 0, 0, hazir.en, hazir.boy);
  kapilariCiz(c, hazir, sahne.faz || 0);
  (sahne.kureler || []).forEach(function (no) {
    kureCiz(c, b, (no % bolum.en + 0.5) * b, (Math.floor(no / bolum.en) + 0.5) * b, sahne.zaman || 0);
  });
  if (sahne.yol) yolCiz(c, hazir, sahne.yol, sahne.zaman || 0, sahne.adimlar);
  kupCiz(c, b, sahne);
  if (sahne.patlama) { // küre alınınca yayılan halka
    const p = sahne.patlama;
    c.strokeStyle = GORUNUM.pirinc;
    c.globalAlpha = 1 - p.oran;
    c.lineWidth = b * 0.12 * (1 - p.oran) + 1;
    c.beginPath();
    c.arc((p.no % bolum.en + 0.5) * b, (Math.floor(p.no / bolum.en) + 0.5) * b,
      b * (0.3 + p.oran * 0.9), 0, Math.PI * 2);
    c.stroke();
    c.globalAlpha = 1;
  }
}

function kapilariCiz(c, hazir, faz) {
  hazir.kapilar.forEach(function (k) {
    kapiCiz(c, k.x * hazir.b, k.y * hazir.b, hazir.b, k.harf, kapiAcikMi(k.harf, faz) ? 1 : 0);
  });
}

// Küre: koyu halkalı pirinç bir bilye, içinde göz. Hafifçe inip kalkar.
function kureCiz(c, b, x, y, zaman) {
  const sallan = Math.sin(zaman / 420) * b * 0.05;
  c.fillStyle = 'rgba(10,20,20,0.28)';
  c.beginPath();
  c.ellipse(x, y + b * 0.3, b * 0.2 - sallan * 0.3, b * 0.07, 0, 0, Math.PI * 2);
  c.fill();
  const yy = y - b * 0.04 + sallan;
  daire(c, x, yy, b * 0.29, GORUNUM.murekkep);
  daire(c, x, yy, b * 0.24, GORUNUM.pirinc);
  daire(c, x - b * 0.09, yy - b * 0.13, b * 0.05, '#fff6dc');
  c.fillStyle = GORUNUM.murekkep;
  c.beginPath();
  c.moveTo(x - b * 0.17, yy);
  c.quadraticCurveTo(x, yy - b * 0.15, x + b * 0.17, yy);
  c.quadraticCurveTo(x, yy + b * 0.15, x - b * 0.17, yy);
  c.fill();
  daire(c, x, yy, b * 0.045, GORUNUM.pirinc);
}

// İpucu: kaymanın yolu (kesik çizgi), ucunda ok ve konacağı karede köşe işaretleri.
// adimlar: bükülen, zıplayan ve ışınlanan yol için (kaydir'ın verdiği).
function yolCiz(c, hazir, yol, zaman, adimlar) {
  const b = hazir.b, en = hazir.bolum.en;
  const orta = function (no) { return { x: (no % en + 0.5) * b, y: (Math.floor(no / en) + 0.5) * b }; };
  const n = yol.length - 1;
  const yonu = function (i) {
    const p = orta(yol[i]), q = orta(yol[i + 1]);
    return adimlar ? { x: YONLER[adimlar[i].yon].x, y: YONLER[adimlar[i].yon].y }
      : { x: Math.sign(q.x - p.x), y: Math.sign(q.y - p.y) };
  };
  const tur = function (i) { return adimlar ? adimlar[i].tur : 'kay'; };
  const bas = orta(yol[0]), son = orta(yol[n]);
  const ilk = yonu(0), d = yonu(n - 1), dx = d.x, dy = d.y;
  const nefes = Math.sin(zaman / 260) * b * 0.03;
  const kose = b * 0.4 + nefes;
  const ciz = function (renk, kalin) {
    c.strokeStyle = renk;
    c.lineWidth = kalin;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.setLineDash([b * 0.16, b * 0.2]);
    c.lineDashOffset = -zaman / 30;
    c.beginPath();
    c.moveTo(bas.x + ilk.x * b * 0.4, bas.y + ilk.y * b * 0.4);
    for (let i = 0; i < n; i++) {
      const q = orta(yol[i + 1]), p = orta(yol[i]);
      const uc = i === n - 1 ? { x: q.x - dx * b * 0.2, y: q.y - dy * b * 0.2 } : q;
      if (tur(i) === 'isin') c.moveTo(q.x, q.y);
      else if (tur(i) === 'zipla') c.quadraticCurveTo((p.x + q.x) / 2, (p.y + q.y) / 2 - b * 1.1, uc.x, uc.y);
      else c.lineTo(uc.x, uc.y);
    }
    c.stroke();
    c.setLineDash([]);
    c.beginPath(); // ok ucu
    const ux = son.x + dx * (b * 0.2 + nefes), uy = son.y + dy * (b * 0.2 + nefes);
    c.moveTo(ux - (dx + dy) * b * 0.28, uy - (dy - dx) * b * 0.28);
    c.lineTo(ux, uy);
    c.lineTo(ux - (dx - dy) * b * 0.28, uy - (dy + dx) * b * 0.28);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (k) {
      c.moveTo(son.x + k[0] * kose, son.y + k[1] * (kose - b * 0.16));
      c.lineTo(son.x + k[0] * kose, son.y + k[1] * kose);
      c.lineTo(son.x + k[0] * (kose - b * 0.16), son.y + k[1] * kose);
    });
    for (let i = 0; i < n; i++) { // ışınlanmanın iki ağzında halka
      if (tur(i) !== 'isin') continue;
      [orta(yol[i]), orta(yol[i + 1])].forEach(function (m) {
        c.moveTo(m.x + b * 0.3 + nefes, m.y);
        c.arc(m.x, m.y, b * 0.3 + nefes, 0, Math.PI * 2);
      });
    }
    c.stroke();
  };
  ciz(GORUNUM.murekkep, b * 0.2);
  ciz('#fffbe9', b * 0.09);
}

// Çarptığı kenar sabit kalacak şekilde hareket yönünde basılır, yana yayılır.
// x, y: küpün sol üstü.
function ezilmeHesabi(b, x, y, bakis, oran) {
  const yon = YONLER[bakis], k = Math.sin(oran * Math.PI) * 0.14;
  return {
    ax: x + b * 0.76 * (0.5 + yon.x * 0.5), ay: y + b * 0.87 * (0.5 + yon.y * 0.5),
    kx: yon.x ? 1 - k : 1 + k * 0.7, ky: yon.y ? 1 - k : 1 + k * 0.7
  };
}

// Küpün giyimi (dolapta seçilen). ekranlar.js ayarlar; sahne.giyim verilirse o kullanılır.
const KUP_GIYIM = { sekil: 'kare', yuzTipi: 'klasik', gozluk: 'yok' };

// Gövdenin dış çizgisi. Yuvarlakta boya tenekesi gibi: üstte elips, altta aynı kavis.
// tepe: üst yüzün boyu (boy - tepe: ön yüzün yüksekliği).
// Üçgen: tombul, bol yuvarlak köşeli; kare kadar iri görünsün diye biraz daha geniş.
const UCGEN_GENIS = 1.17, UCGEN_USTTEN = 0.04;
function ucgenYuzu(c, x, y, en, boy) {
  const n = function (u, v) { return [x + u * en, y + v * boy]; };
  const egri = function (a, b_, d) { c.bezierCurveTo.apply(c, n.apply(null, a).concat(n.apply(null, b_), n.apply(null, d))); };
  const kavis = function (a, d) { c.quadraticCurveTo.apply(c, n.apply(null, a).concat(n.apply(null, d))); };
  c.moveTo.apply(c, n(0.36, 0.13));
  egri([0.43, -0.045], [0.57, -0.045], [0.64, 0.13]);
  kavis([0.85, 0.39], [0.965, 0.72]);
  egri([1.04, 0.87], [0.98, 1], [0.82, 1]);
  c.lineTo.apply(c, n(0.18, 1));
  egri([0.02, 1], [-0.04, 0.87], [0.035, 0.72]);
  kavis([0.15, 0.39], [0.36, 0.13]);
  c.closePath();
}

function govdeYolu(c, sekil, x, y, en, boy, r, tepe) {
  if (sekil === 'ucgen') { // üst yüz, aşağı kaydırılmış eşi ve aradaki yan yüz
    const gen = en * UCGEN_GENIS, sol = x + en / 2 - gen / 2, ustten = y - tepe * UCGEN_USTTEN;
    const yuk = y + tepe - ustten, on = boy - tepe, uc = ustten + yuk * 0.842;
    ucgenYuzu(c, sol, ustten, gen, yuk);
    ucgenYuzu(c, sol, ustten + on, gen, yuk);
    c.moveTo(sol + gen * 0.004, uc);
    c.lineTo(sol + gen * 0.996, uc);
    c.lineTo(sol + gen * 0.996, uc + on);
    c.lineTo(sol + gen * 0.004, uc + on);
    c.closePath();
    return;
  }
  if (sekil !== 'yuvarlak') { kutuYolu(c, x, y, en, boy, [r, r, r, r]); return; }
  const ox = x + en / 2, ry = tepe / 2;
  c.moveTo(x, y + boy - ry);
  c.lineTo(x, y + ry);
  c.ellipse(ox, y + ry, en / 2, ry, 0, Math.PI, Math.PI * 2);
  c.lineTo(x + en, y + boy - ry);
  c.ellipse(ox, y + boy - ry, en / 2, ry, 0, 0, Math.PI);
  c.closePath();
}

// Oyuncu: boyaya bulanmış tombul küp; üst yüzü, ön yüzü, gölgesi ve yüzü var.
// sahne.yuz: yuz.js'in verdiği hal. Yoksa (kutlama, simge) bakis ve goz yeter.
function kupCiz(c, b, sahne) {
  const renk = sahne.renk;
  const yuz = sahne.yuz || { goz: sahne.goz === false ? 'kirp' : 'acik', kas: '', agiz: '',
    bak: YONLER[sahne.bakis], sx: 1, sy: 1, dx: 0, dy: 0, don: 0, z: -1 };
  const x = sahne.kare.x * b + b * 0.12, y = sahne.kare.y * b + b * 0.05;
  const en = b * 0.76, ust = b * 0.68, on = b * 0.19, r = b * 0.17;
  const giyim = sahne.giyim || KUP_GIYIM, yuvarlak = giyim.sekil === 'yuvarlak', ucgen = giyim.sekil === 'ucgen';
  c.save();
  if (sahne.ezilme) {
    const e = ezilmeHesabi(b, x, y, sahne.bakis, sahne.ezilme);
    c.translate(e.ax, e.ay);
    c.scale(e.kx, e.ky);
    c.translate(-e.ax, -e.ay);
  }
  // Esneme, titreme ve sallanma tabana göre: küp yerden kopmuş gibi durmasın.
  const ox = x + en / 2, oy = y + ust + on;
  c.translate(ox + yuz.dx * b, oy + yuz.dy * b);
  c.rotate(yuz.don);
  c.scale(yuz.sx, yuz.sy);
  c.translate(-ox, -oy);
  const kutu = function (kx, ky, ke, kb, dolgu, tepe) {
    c.fillStyle = dolgu;
    c.beginPath();
    govdeYolu(c, giyim.sekil, kx, ky, ke, kb, r, tepe === undefined ? ust : tepe);
    c.fill();
  };
  kutu(x + b * 0.07, y + b * 0.14, en, ust + on, 'rgba(8,16,16,0.34)'); // gölge
  kutu(x - 1, y - 1, en + 2, ust + on + 2, tonla(renk, -0.62), ust + 2); // ince sınır
  kutu(x, y, en, ust + on, tonla(renk, -0.34));                        // ön yüz
  kutu(x, y, en, ust, tonla(renk, 0.1));                               // üst yüz
  if (renk === RENKLER[ALTIN_RENK]) { // altın küp: çapraz metal parıltısı
    const g = c.createLinearGradient(x, y, x + en, y + ust);
    [[0, '#d9b02a'], [0.3, '#fff0a8'], [0.5, '#d4a81f'], [0.75, '#c99d15'], [1, '#f6da6a']].forEach(function (d) { g.addColorStop(d[0], d[1]); });
    kutu(x, y, en, ust, g);
  }
  c.strokeStyle = 'rgba(255,255,255,0.5)';
  c.lineWidth = Math.max(1, b * 0.045);
  c.lineCap = 'round';
  c.beginPath();
  if (yuvarlak) c.ellipse(x + en / 2, y + ust / 2, en / 2 - b * 0.065, ust / 2 - b * 0.065, 0, Math.PI * 1.17, Math.PI * 1.72);
  else if (ucgen) { // sol kenar boyunca kısa ışık
    c.moveTo(x + en * 0.16, y + ust * 0.53);
    c.quadraticCurveTo(x + en * 0.27, y + ust * 0.26, x + en * 0.43, y + ust * 0.11);
  } else {
    c.moveTo(x + r, y + b * 0.075);
    c.lineTo(x + en - r, y + b * 0.075);
  }
  c.stroke();
  daire(c, x + en * 0.2, y + ust + on * (yuvarlak ? 0.1 : 0.35), b * 0.04, tonla(renk, -0.1)); // boya damlası
  yuzCiz(c, b, x, y, en, ust, renk, yuz, giyim);
  c.restore();
  if (yuz.z >= 0) uykuCiz(c, x + en * (ucgen ? 0.72 : 0.82), y, b, yuz.z);
}

// Yüzün yerleri şekle göre değişir: üçgende gözler geniş yere iner ve yaklaşır.
// agiz: ağız çizilecek mi. govde: gözlüğün sapının bittiği yerler.
function yuzYerleri(giyim, x, y, en, ust, b, agiz) {
  const tip = giyim.yuzTipi, tekGoz = tip === 'tek';
  if (giyim.sekil === 'ucgen') {
    const gozY = y + ust * (tip === 'biyik' ? (agiz ? 0.56 : 0.58) : tekGoz ? (agiz ? 0.58 : 0.62) : (agiz ? 0.6 : 0.63));
    const ox = x + en / 2, ara = b * (tip === 'iri' ? 0.142 : 0.134);
    return {
      yerler: tekGoz ? [{ x: ox, y: gozY }] : [{ x: ox - ara, y: gozY }, { x: ox + ara, y: gozY }],
      govde: { x: ox - b * 0.355, en: b * 0.71 },
      cil: { ara: 0.36, v: 0.83 }, biyikV: 0.8, agizV: tip === 'biyik' ? 0.955 : 0.855
    };
  }
  const gozY = y + ust * (tip === 'biyik' ? (agiz ? 0.4 : 0.44) : tekGoz ? (agiz ? 0.44 : 0.5) : (agiz ? 0.46 : 0.52));
  return {
    yerler: (tekGoz ? [0.5] : [0.31, 0.69]).map(function (g) { return { x: x + en * g, y: gozY }; }),
    govde: { x: x, en: en }, cil: { ara: 0.34, v: 0.73 }, biyikV: 0.73, agizV: tip === 'biyik' ? 0.96 : 0.83
  };
}

function yuzCiz(c, b, x, y, en, ust, renk, yuz, giyim) {
  const cizgi = function (noktalar, kalin, egri) {
    c.strokeStyle = GORUNUM.murekkep;
    c.lineWidth = Math.max(1.2, b * kalin);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(noktalar[0], noktalar[1]);
    if (egri) c.quadraticCurveTo(noktalar[2], noktalar[3], noktalar[4], noktalar[5]);
    else for (let i = 2; i < noktalar.length; i += 2) c.lineTo(noktalar[i], noktalar[i + 1]);
    c.stroke();
  };
  const goz = yuz.goz, bak = yuz.bak, tip = giyim.yuzTipi;
  const tekGoz = tip === 'tek', olcek = tekGoz ? 1.45 : tip === 'iri' ? 1.2 : 1;
  const olculer = yuzYerleri(giyim, x, y, en, ust, b, yuz.agiz), yerler = olculer.yerler;
  const ucgen = giyim.sekil === 'ucgen';
  yerler.forEach(function (yer, i) {
    const gx = yer.x, gy = yer.y, ic = i ? -1 : 1; // ic: burna doğru
    const u = b * 0.1;
    c.save();
    c.translate(gx, gy);
    c.scale(olcek, olcek);
    c.translate(-gx, -gy);
    if (goz === 'kirp') cizgi([gx - u, gy, gx + u, gy], 0.05);
    else if (goz === 'kapali') cizgi([gx - u, gy - b * 0.01, gx, gy + b * 0.075, gx + u, gy - b * 0.01], 0.05, true);
    else if (goz === 'mutlu') cizgi([gx - u, gy + b * 0.04, gx, gy - b * 0.13, gx + u, gy + b * 0.04], 0.06, true);
    else if (goz === 'sikili') cizgi([gx - ic * u, gy - b * 0.075, gx + ic * u * 0.7, gy, gx - ic * u, gy + b * 0.075], 0.055);
    else if (goz === 'sersem') {
      daire(c, gx, gy, b * 0.115, '#fffdf7');
      c.strokeStyle = GORUNUM.murekkep;
      c.lineWidth = Math.max(1, b * 0.032);
      c.beginPath();
      for (let a = 0; a < 11; a++) {
        const u_ = b * 0.009 * a, aci = a * 1.25 * ic;
        c[a ? 'lineTo' : 'moveTo'](gx + Math.cos(aci) * u_, gy + Math.sin(aci) * u_);
      }
      c.stroke();
    } else {
      const buyuk = goz === 'buyuk' || goz === 'parlak' ? 1.16 : 1;
      const basik = goz === 'dar' ? 0.45 : 1;
      c.save();
      c.translate(gx, gy);
      c.scale(1, basik);
      daire(c, 0, 0, b * 0.122 * buyuk, GORUNUM.murekkep);
      daire(c, 0, 0, b * 0.102 * buyuk, '#fffdf7');
      const px = bak.x * b * 0.042, py = bak.y * b * 0.042;
      daire(c, px, py, b * (goz === 'parlak' ? 0.078 : goz === 'buyuk' ? 0.046 : 0.056), GORUNUM.murekkep);
      if (goz === 'parlak') {
        daire(c, px - b * 0.028, py - b * 0.03, b * 0.03, '#fffdf7');
        daire(c, px + b * 0.032, py + b * 0.028, b * 0.015, '#fffdf7');
      }
      // Düşen göz kapağı: sıkılınca herkeste, "uykulu" yüzde her açık gözde.
      const uykulu = tip === 'uykulu';
      if (goz === 'yari' || uykulu) {
        const alt = b * (goz === 'yari' ? (uykulu ? 0.03 : -0.012) : goz === 'buyuk' ? -0.075 : -0.02);
        c.fillStyle = tonla(renk, 0.1);
        if (ucgen) { // dar gövde: kapak gözün dışına taşmasın
          c.beginPath();
          c.arc(0, 0, b * 0.128 * buyuk, 0, Math.PI * 2);
          c.clip();
        }
        c.fillRect(-b * 0.15, -b * 0.17, b * 0.3, b * 0.17 + alt);
        cizgi([-b * 0.125, alt, b * 0.125, alt], 0.04);
      }
      c.restore();
    }
    // Uykulu yüz kapalı gözde de tanınsın: üstte kapak çizgisi.
    if (tip === 'uykulu' && ['kirp', 'kapali', 'mutlu', 'sikili', 'sersem'].includes(goz)) {
      cizgi([gx - u * 1.1, gy - b * 0.1, gx, gy - b * 0.125, gx + u * 1.1, gy - b * 0.1], 0.03, true);
    }
    c.restore();
  });
  if (tip === 'cilli') cilCiz(c, b, x, y, en, ust, olculer.cil.ara, olculer.cil.v);
  const gozlukR = b * (tekGoz ? 0.19 : tip === 'iri' ? 0.148 : 0.135);
  // Üçgende boydan boya kayışlar gövdeden taşmasın.
  const kirp = ucgen && ['korsan', 'vizor', 'piksel', 'yuzucu'].includes(giyim.gozluk);
  if (kirp) {
    c.save();
    c.beginPath();
    govdeYolu(c, 'ucgen', x, y, en, ust + b * 0.19, 0, ust);
    c.clip();
  }
  gozlukCiz(c, b, giyim.gozluk, yerler, gozlukR, olculer.govde);
  if (kirp) c.restore();
  // Kaşlar gözlüğün üstüne: koyu camda da ifade okunsun.
  if (yuz.kas) {
    yerler.forEach(function (yer, i) {
      const gx = yer.x, ic = i ? -1 : 1, u = b * (ucgen ? 0.085 : 0.1) * olcek;
      const ky = yer.y - b * (ucgen ? 0.155 : 0.17) * olcek - (giyim.gozluk !== 'yok' ? b * 0.015 : 0);
      const icY = yuz.kas === 'kizgin' ? b * 0.065 : -b * 0.05;
      cizgi([gx - ic * u, ky - (yuz.kas === 'kizgin' ? b * 0.02 : -b * 0.02), gx + ic * u, ky + icY], 0.05);
    });
  }
  if (tip === 'biyik') biyikCiz(c, b, x + en / 2, y + ust * olculer.biyikV);
  const mx = x + en / 2, my = y + ust * olculer.agizV, a = yuz.agiz;
  if (a === 'gulus') cizgi([mx - b * 0.09, my - b * 0.02, mx, my + b * 0.08, mx + b * 0.09, my - b * 0.02], 0.045, true);
  else if (a === 'buyukGulus') {
    c.fillStyle = GORUNUM.murekkep;
    c.beginPath();
    c.moveTo(mx - b * 0.12, my - b * 0.035);
    c.quadraticCurveTo(mx, my + b * 0.19, mx + b * 0.12, my - b * 0.035);
    c.fill();
  } else if (a === 'duz') cizgi([mx - b * 0.06, my + b * 0.01, mx + b * 0.06, my], 0.04);
  else if (a === 'o') daire(c, mx, my + b * 0.015, b * 0.04, GORUNUM.murekkep);
  else if (a === 'buruk') cizgi([mx - b * 0.08, my + b * 0.035, mx - b * 0.01, my - b * 0.04, mx + b * 0.08, my + b * 0.015], 0.04, true);
}

// Uyurken yükselen iki küçük "z": yazı tipiyle değil, elle çizilmiş.
function uykuCiz(c, x, y, b, evre) {
  [0, 0.5].forEach(function (kay) {
    const t = (evre + kay) % 1, u = b * (0.07 + t * 0.09);
    const zx = x + t * b * 0.3, zy = y - t * b * 0.62;
    c.globalAlpha = Math.min(1, 2.4 * (1 - t));
    c.lineCap = 'round';
    c.lineJoin = 'round';
    [[GORUNUM.murekkep, 0.1], ['#fffbe9', 0.05]].forEach(function (k) {
      c.strokeStyle = k[0];
      c.lineWidth = Math.max(1, b * k[1]);
      c.beginPath();
      c.moveTo(zx - u, zy - u);
      c.lineTo(zx + u, zy - u * 0.85);
      c.lineTo(zx - u * 0.9, zy + u);
      c.lineTo(zx + u * 1.05, zy + u * 0.9);
      c.stroke();
    });
    c.globalAlpha = 1;
  });
}

// ---- Katmanlar: tahta ve boya altta, küre/ok ortada, küp kendi küçük tuvalinde. ----
// Kayarken yalnız küpün tuvali yer değiştirir; boya yalnız yeni karenin çevresinde yeniden çizilir.

// Boyanmış köprüler ve özel kareler boyanın üstüne yeniden çizilir: nesne boya rengini alır,
// kırık köprü çukurdur.
function boyaliKopruler(c, hazir, kareler, renk, kirik) {
  if (hazir.ozel) {
    kareler.forEach(function (k) {
      if (hazir.ozel[k.no]) ozelCiz(c, k.x * hazir.b, k.y * hazir.b, hazir.b, hazir.ozel[k.no], renk);
    });
  }
  if (!hazir.kopru) return;
  kareler.forEach(function (k) {
    if (!(k.no in hazir.kopru)) return;
    kopruCiz(c, k.x * hazir.b, k.y * hazir.b, hazir.b, hazir.kopru[k.no],
      kirik && kirik.has(k.no) ? 'kirik' : 'saglam', renk);
  });
}

// c üstünde, yalnız verilen kare aralığını yeniden boyar (tam çizimle aynı piksel).
function boyaBolgesi(c, hazir, oran, boya, renk, x0, y0, x1, y1, kuru, kirik) {
  const b = hazir.b, en = hazir.bolum.en;
  const w = hazir.alt.width, h = hazir.alt.height;
  // Kenardaki karelerde tuvalin kenarına kadar gidilir.
  const px = Math.max(0, Math.floor((x0 <= 0 ? 0 : x0 * b) * oran));
  const py = Math.max(0, Math.floor((y0 <= 0 ? 0 : y0 * b) * oran));
  const pw = Math.min(w, x1 >= en - 1 ? w : Math.ceil((x1 + 1) * b * oran)) - px;
  const ph = Math.min(h, y1 >= hazir.bolum.boy - 1 ? h : Math.ceil((y1 + 1) * b * oran)) - py;
  if (pw <= 0 || ph <= 0) return;
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.beginPath();
  c.rect(px, py, pw, ph);
  c.clip();
  c.clearRect(px, py, pw, ph);
  c.drawImage(hazir.alt, px, py, pw, ph, px, py, pw, ph);
  c.setTransform(oran, 0, 0, oran, 0, 0);
  const kareler = [];
  boya.forEach(function (no) {
    const x = no % en, y = Math.floor(no / en);
    if (x >= x0 - 1 && x <= x1 + 1 && y >= y0 - 1 && y <= y1 + 1) kareler.push({ x: x, y: y, no: no });
  });
  const dolu = function (x, y) { return hazir.zeminMi(x, y) && boya.has(y * en + x); };
  boyaCiz(c, kareler, dolu, hazir.zeminMi, b, renk);
  if (kuru) kuruCiz(c, kareler.filter(function (k) { return kuru.has(k.no); }), b, renk);
  boyaliKopruler(c, hazir, kareler, renk, kirik);
  if (BOYA_DESENI) {
    desenCiz(c, kareler.filter(function (k) { return !(kirik && kirik.has(k.no)) && !(hazir.ozel && hazir.ozel[k.no]); }), b, kuru);
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(hazir.ust, px, py, pw, ph, px, py, pw, ph);
  c.restore();
}

// Kımıldatmayan basışta nedenin olduğu karede kısa tepki. u: { no, tur: 'kapi'|'ruzgar', yon, oran 0..1 }
function engelUyarisi(c, hazir, u) {
  const b = hazir.b, en = hazir.bolum.en;
  const x = (u.no % en) * b, y = Math.floor(u.no / en) * b;
  c.save();
  c.globalAlpha = Math.max(0, 1 - u.oran * u.oran);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const ciz = function (yol) {
    [[GORUNUM.murekkep, 0.16], ['#fffbe9', 0.07]].forEach(function (k) {
      c.strokeStyle = k[0];
      c.lineWidth = b * k[1];
      c.beginPath();
      yol();
      c.stroke();
    });
  };
  if (u.tur === 'kapi') { // kapı sarsılır
    const s = Math.sin(u.oran * 28) * b * 0.08 * (1 - u.oran);
    ciz(function () { kutuYolu(c, x + s + b * 0.03, y + b * 0.03, b * 0.94, b * 0.94, [b * 0.2, b * 0.2, b * 0.2, b * 0.2]); });
  } else { // rüzgâr geri iter: esintiler hamlenin tersine akar
    const d = YONLER[u.yon], k = b * (0.45 - u.oran * 0.6);
    ciz(function () {
      [-0.3, 0, 0.3].forEach(function (yan) {
        const ox = x + b / 2 - d.x * k + d.y * yan * b, oy = y + b / 2 - d.y * k + d.x * yan * b;
        c.moveTo(ox - d.x * b * 0.22, oy - d.y * b * 0.22);
        c.lineTo(ox + d.x * b * 0.14, oy + d.y * b * 0.14);
      });
    });
  }
  c.restore();
}

// kap: konumu "relative/absolute" olan kutu; taban: içindeki tahta tuvali.
function TahtaGorunumu(kap, taban) {
  const katman = function (sinif) {
    const t = document.createElement('canvas');
    t.className = sinif;
    t.setAttribute('aria-hidden', 'true');
    kap.appendChild(t);
    return t;
  };
  const kapiT = katman('efektKatmani kapiKatmani'), efekt = katman('efektKatmani'), kup = katman('kupKatmani');
  const bc = taban.getContext('2d'), ec = efekt.getContext('2d'), kc = kup.getContext('2d'), gc = kapiT.getContext('2d');
  let kapiFazi = -1, kapiKimlik = 0;
  let hazir = null, oran = 1, renk = '', boyaAnahtari = '', cizili = new Set(), ciziliKirik = new Set(), kirli = [], kupAnahtari = '', konum = '';

  const boyutVer = function (t, en, boy) {
    t.style.width = en + 'px';
    t.style.height = boy + 'px';
    t.width = Math.ceil(en * oran);
    t.height = Math.ceil(boy * oran);
  };

  const oran_ = function () { return oran; };
  return {
    hazir: function () { return hazir; },
    kur: function (bolum, b, yeniOran, tema) {
      oran = yeniOran;
      hazir = tahtaHazirla(bolum, b, oran, tema);
      kap.style.width = hazir.en + 'px';
      kap.style.height = hazir.boy + 'px';
      boyutVer(taban, hazir.en, hazir.boy);
      boyutVer(efekt, hazir.en, hazir.boy);
      boyutVer(kapiT, hazir.en, hazir.boy);
      cancelAnimationFrame(kapiKimlik);
      kapiFazi = -1;
      boyutVer(kup, 3 * b, 3 * b);
      kup.style.left = kup.style.top = -b + 'px';
      kup.style.transformOrigin = '0 0';
      renk = ''; boyaAnahtari = ''; kupAnahtari = ''; konum = ''; kirli = [];
      cizili = new Set();
      ciziliKirik = new Set();
    },
    // Yeni kare eklendiyse yalnız çevresi; renk değişti ya da kare eksildiyse hepsi.
    // kuru: kurumuş (duvar olmuş) kareler; yalnız meydan okumada verilir.
    // kirik: kırılmış köprüler (yalnız köprülü haritada).
    boya: function (boya, yeniRenk, kuru, kirik) {
      const yeni = [];
      boya.forEach(function (no) { if (!cizili.has(no)) yeni.push(no); });
      const anahtar = yeniRenk + (kuru ? kuru.size : '') + (BOYA_DESENI ? 'd' : '');
      let hepsi = anahtar !== boyaAnahtari || cizili.size + yeni.length !== boya.size;
      if (kirik || ciziliKirik.size) {
        const simdiki = kirik || new Set();
        ciziliKirik.forEach(function (no) { if (!simdiki.has(no)) hepsi = true; }); // onarıldı
        simdiki.forEach(function (no) { if (!ciziliKirik.has(no)) yeni.push(no); });
        ciziliKirik = new Set(simdiki);
      }
      if (!hepsi && !yeni.length) return;
      const en = hazir.bolum.en;
      let x0 = 0, y0 = 0, x1 = en - 1, y1 = hazir.bolum.boy - 1;
      if (!hepsi) {
        const xs = yeni.map(function (no) { return no % en; }), ys = yeni.map(function (no) { return Math.floor(no / en); });
        x0 = Math.min.apply(null, xs) - 1; x1 = Math.max.apply(null, xs) + 1;
        y0 = Math.min.apply(null, ys) - 1; y1 = Math.max.apply(null, ys) + 1;
      }
      renk = yeniRenk;
      boyaAnahtari = anahtar;
      cizili = new Set(boya);
      boyaBolgesi(bc, hazir, oran, cizili, renk, x0, y0, x1, y1, kuru, kirik);
    },
    // Işıklı kapılar kendi katmanında: faz değişince yalnız kapı kareleri, kısa bir iniş çıkışla.
    kapi: function (faz, canli) {
      if (!hazir.kapilar.length || faz === kapiFazi) return;
      const gecis = canli && kapiFazi >= 0, b = hazir.b;
      kapiFazi = faz;
      cancelAnimationFrame(kapiKimlik);
      const ciz = function (oran) {
        gc.setTransform(oran_(), 0, 0, oran_(), 0, 0);
        hazir.kapilar.forEach(function (k) {
          gc.clearRect(k.x * b - 1, k.y * b - 1, b + 2, b + 2);
          kapiCiz(gc, k.x * b, k.y * b, b, k.harf, kapiAcikMi(k.harf, faz) ? oran : 1 - oran);
        });
      };
      if (!gecis) { ciz(1); return; }
      let basla = 0;
      const adim = function (simdi) {
        basla = basla || simdi;
        const t = Math.min(1, (simdi - basla) / 160);
        ciz(t);
        if (t < 1) kapiKimlik = requestAnimationFrame(adim);
      };
      kapiKimlik = requestAnimationFrame(adim);
    },
    // Küreler, ipucu yolu ve halka. Yalnız bir önceki çizimin yerleri silinir.
    efekt: function (s) {
      const b = hazir.b, en = hazir.bolum.en;
      ec.setTransform(1, 0, 0, 1, 0, 0);
      kirli.forEach(function (k) { ec.clearRect(k[0], k[1], k[2], k[3]); });
      kirli = [];
      const isaretle = function (no, pay) {
        kirli.push([Math.floor((no % en - pay) * b * oran), Math.floor((Math.floor(no / en) - pay) * b * oran),
          Math.ceil((1 + 2 * pay) * b * oran), Math.ceil((1 + 2 * pay) * b * oran)]);
      };
      ec.setTransform(oran, 0, 0, oran, 0, 0);
      s.kureler.forEach(function (no) {
        kureCiz(ec, b, (no % en + 0.5) * b, (Math.floor(no / en) + 0.5) * b, s.zaman);
        isaretle(no, 0.15);
      });
      if (s.golge) { // zıplayan karenin yerdeki gölgesi
        const g = s.golge, gx = (g.x + 0.5) * b, gy = (g.y + 0.72) * b;
        ec.fillStyle = 'rgba(8,16,16,0.34)';
        ec.beginPath();
        ec.ellipse(gx, gy, b * (0.38 - g.oran * 0.14), b * (0.15 - g.oran * 0.05), 0, 0, Math.PI * 2);
        ec.fill();
        kirli.push([Math.floor((g.x - 0.2) * b * oran), Math.floor((g.y + 0.3) * b * oran), Math.ceil(1.4 * b * oran), Math.ceil(0.9 * b * oran)]);
      }
      if (s.uyari) { engelUyarisi(ec, hazir, s.uyari); isaretle(s.uyari.no, 0.4); }
      if (s.yol) {
        yolCiz(ec, hazir, s.yol, s.zaman, s.adimlar);
        kirli.push([0, 0, efekt.width, efekt.height]);
      }
      (s.kiymiklar || []).forEach(function (k) {
        kiymikCiz(ec, (k.no % en + 0.5) * b, (Math.floor(k.no / en) + 0.5) * b, b, k.oran);
        isaretle(k.no, 1);
      });
      if (s.patlama) {
        const p = s.patlama;
        ec.strokeStyle = GORUNUM.pirinc;
        ec.globalAlpha = 1 - p.oran;
        ec.lineWidth = b * 0.12 * (1 - p.oran) + 1;
        ec.beginPath();
        ec.arc((p.no % en + 0.5) * b, (Math.floor(p.no / en) + 0.5) * b, b * (0.3 + p.oran * 0.9), 0, Math.PI * 2);
        ec.stroke();
        ec.globalAlpha = 1;
        isaretle(p.no, 1);
      }
    },
    // Yer değişimi, titreme ve yaylanma yalnız CSS ile; küp ancak görünüşü değişince yeniden çizilir.
    kup: function (kare, sahne) {
      const b = hazir.b;
      const yuz = sahne.yuz, dx = yuz.dx * b, dy = yuz.dy * b;
      let yer = 'translate3d(' + (kare.x * b).toFixed(2) + 'px,' + ((kare.y - (kare.yukari || 0)) * b).toFixed(2) + 'px,0)';
      if (kare.olcek !== undefined && kare.olcek !== 1) { // zıplarken büyür, tünelde küçülür
        yer += ' translate(' + 1.5 * b + 'px,' + 1.45 * b + 'px) scale(' + kare.olcek.toFixed(3) + ') translate(' + -1.5 * b + 'px,' + -1.45 * b + 'px)';
      }
      if (sahne.ezilme) { // kupCiz'deki yaylanmanın aynısı
        const e = ezilmeHesabi(b, b * 1.12, b * 1.05, sahne.bakis, sahne.ezilme);
        yer += ' translate(' + e.ax + 'px,' + e.ay + 'px) scale(' + e.kx + ',' + e.ky + ') translate(' + -e.ax + 'px,' + -e.ay + 'px)';
      }
      if (dx || dy) yer += ' translate(' + dx.toFixed(2) + 'px,' + dy.toFixed(2) + 'px)';
      if (yer !== konum) kup.style.transform = konum = yer;
      yuz.dx = yuz.dy = sahne.ezilme = 0;
      const g = sahne.giyim || KUP_GIYIM;
      const anahtar = sahne.renk + sahne.bakis + g.sekil + g.yuzTipi + g.gozluk +
        JSON.stringify(sahne.yuz, function (_, v) { return typeof v === 'number' ? Math.round(v * 60) : v; });
      if (anahtar === kupAnahtari) return;
      kupAnahtari = anahtar;
      kc.setTransform(1, 0, 0, 1, 0, 0);
      kc.clearRect(0, 0, kup.width, kup.height);
      kc.setTransform(oran, 0, 0, oran, 0, 0);
      sahne.kare = { x: 1, y: 1 };
      kupCiz(kc, b, sahne);
    }
  };
}

// ---- Başlık: harfler küçük karelerden, oyundaki boyayla. ----

// Komşu kareler kenardan değsin (çaprazdan değil) ki harf tek parça boya gibi dursun.
// Beş satır; noktalı ve işaretli Türkçe harflerde üste (-2) ya da alta (5) ek kare konur.
const HARFLER = {
  A: ['####', '#..#', '####', '#..#', '#..#'],
  B: ['###.', '#.#.', '####', '#..#', '####'],
  C: ['####', '#...', '#...', '#...', '####'],
  D: ['###.', '#.##', '#..#', '#.##', '###.'],
  E: ['###', '#..', '###', '#..', '###'],
  F: ['###', '#..', '###', '#..', '#..'],
  G: ['####', '#...', '#.##', '#..#', '####'],
  H: ['#..#', '#..#', '####', '#..#', '#..#'],
  I: ['###', '.#.', '.#.', '.#.', '###'],
  J: ['.###', '...#', '...#', '#..#', '####'],
  K: ['#..#', '#.##', '###.', '#.##', '#..#'],
  L: ['#..', '#..', '#..', '#..', '###'],
  M: ['##.##', '#####', '#.#.#', '#...#', '#...#'],
  N: ['#..#', '##.#', '####', '#.##', '#..#'],
  O: ['####', '#..#', '#..#', '#..#', '####'],
  P: ['####', '#..#', '####', '#...', '#...'],
  Q: ['####.', '#..#.', '#..#.', '#.##.', '#####'],
  R: ['####', '#..#', '####', '#.#.', '#.##'],
  S: ['####', '#...', '####', '...#', '####'],
  T: ['###', '.#.', '.#.', '.#.', '.#.'],
  U: ['#..#', '#..#', '#..#', '#..#', '####'],
  V: ['#...#', '#...#', '##.##', '.###.', '..#..'],
  W: ['#...#', '#...#', '#.#.#', '#####', '##.##'],
  X: ['#..#', '####', '.##.', '####', '#..#'],
  Y: ['#.#', '#.#', '###', '.#.', '.#.'],
  Z: ['####', '..##', '.##.', '##..', '####'],
  '0': ['###', '#.#', '#.#', '#.#', '###'],
  '1': ['##.', '.#.', '.#.', '.#.', '###'],
  '2': ['###', '..#', '###', '#..', '###'],
  '3': ['###', '..#', '###', '..#', '###'],
  '4': ['#.#', '#.#', '###', '..#', '..#'],
  '5': ['###', '#..', '###', '..#', '###'],
  '6': ['###', '#..', '###', '#.#', '###'],
  '7': ['####', '...#', '..##', '..#.', '..#.'],
  '8': ['###', '#.#', '###', '#.#', '###'],
  '9': ['###', '#.#', '###', '..#', '###'],
  '!': ['#', '#', '#', '.', '#'],
  '¡': ['#', '.', '#', '#', '#'],
  '?': ['###', '..#', '.##', '...', '.#.'],
  '.': ['.', '.', '.', '.', '#'],
  '·': ['.', '.', '#', '.', '.'],
  '+': ['...', '.#.', '###', '.#.', '...'],
  ' ': ['..', '..', '..', '..', '..'],
  '’': ['#', '#', '.', '.', '.'],
  '-': ['..', '..', '##', '..', '..'],
  // Kiril (Latin'le aynı görünenler aşağıda bağlanır)
  'Б': ['####', '#...', '####', '#..#', '####'],
  'Г': ['###', '#..', '#..', '#..', '#..'],
  'Д': ['.###.', '.#.#.', '.#.#.', '#####', '#...#'],
  'Ж': ['#.#.#', '#.#.#', '#####', '#.#.#', '#.#.#'],
  'И': ['#..#', '#.##', '####', '##.#', '#..#'],
  'Л': ['.###', '.#.#', '.#.#', '.#.#', '##.#'],
  'П': ['####', '#..#', '#..#', '#..#', '#..#'],
  'У': ['#..#', '#..#', '####', '...#', '####'],
  'Ф': ['#####', '#.#.#', '#####', '..#..', '..#..'],
  'Ц': ['#.#.', '#.#.', '#.#.', '####', '...#'],
  'Ч': ['#..#', '#..#', '####', '...#', '...#'],
  'Ш': ['#.#.#', '#.#.#', '#.#.#', '#.#.#', '#####'],
  'Щ': ['#.#.#.', '#.#.#.', '#.#.#.', '######', '.....#'],
  'Ъ': ['##..', '.#..', '.###', '.#.#', '.###'],
  'Ы': ['#...#', '#...#', '###.#', '#.#.#', '###.#'],
  'Ь': ['#..', '#..', '###', '#.#', '###'],
  'Э': ['####', '...#', '.###', '...#', '####'],
  'Ю': ['#.###', '#.#.#', '###.#', '#.#.#', '#.###'],
  'Я': ['####', '#..#', '####', '.#.#', '##.#']
};
[['А', 'A'], ['В', 'B'], ['Е', 'E'], ['З', '3'], ['К', 'K'], ['М', 'M'], ['Н', 'H'], ['О', 'O'], ['Р', 'P'],
 ['С', 'C'], ['Т', 'T'], ['Х', 'X']].forEach(function (c) { HARFLER[c[0]] = HARFLER[c[1]]; });
HARFLER["'"] = HARFLER['’'];
// Harf = taban harf + işaret. İşaretin kareleri: [sütun, satır]; sütun, harfin ortasına göre.
const ISARETLI = {
  'Ç': ['C', [[0, 5], [0, 6]]], 'Ş': ['S', [[0, 5], [0, 6]]], 'Ğ': ['G', [[-1, -2], [0, -2], [1, -2]]],
  'İ': ['I', [[0, -2]]], 'Ö': ['O', [[-1, -2], [1, -2]]], 'Ü': ['U', [[-1, -2], [1, -2]]],
  'Ä': ['A', [[-1, -2], [1, -2]]], 'Á': ['A', [[1, -3], [0, -2]]], 'À': ['A', [[-1, -3], [0, -2]]], 'Â': ['A', [[-1, -2], [0, -3], [1, -2]]],
  'Ã': ['A', [[-1, -2], [0, -2], [1, -2]]], 'É': ['E', [[1, -3], [0, -2]]], 'È': ['E', [[-1, -3], [0, -2]]], 'Ê': ['E', [[-1, -2], [0, -3], [1, -2]]],
  'Í': ['I', [[1, -3], [0, -2]]], 'Î': ['I', [[-1, -2], [0, -3], [1, -2]]], 'Ì': ['I', [[-1, -3], [0, -2]]], 'Ó': ['O', [[1, -3], [0, -2]]], 'Ò': ['O', [[-1, -3], [0, -2]]],
  'Ô': ['O', [[-1, -2], [0, -3], [1, -2]]], 'Õ': ['O', [[-1, -2], [0, -2], [1, -2]]], 'Ú': ['U', [[1, -3], [0, -2]]], 'Ù': ['U', [[-1, -3], [0, -2]]],
  'Ñ': ['N', [[-1, -2], [0, -2], [1, -2]]], 'Ё': ['E', [[-1, -2], [1, -2]]], 'Й': ['И', [[0, -2], [1, -2]]]
};

// Bir satır yazının kareleri. null: kümede olmayan harf var.
function yaziKareleri(yazi) {
  const kareler = [];
  let x = 0, ustte = 0, altta = 4;
  for (const harf of yazi) {
    const isaretli = ISARETLI[harf];
    const sekil = HARFLER[isaretli ? isaretli[0] : harf];
    if (!sekil) return null;
    const gen = sekil[0].length;
    for (let sx = 0; sx < gen; sx++) {
      for (let sy = 0; sy < 5; sy++) {
        if (sekil[sy][sx] === '#') kareler.push({ x: x + sx, y: sy, no: kareler.length });
      }
    }
    (isaretli ? isaretli[1] : []).forEach(function (k) {
      kareler.push({ x: x + Math.floor((gen - 1) / 2) + k[0], y: k[1], no: kareler.length });
      ustte = Math.min(ustte, k[1]);
      altta = Math.max(altta, k[1]);
    });
    x += gen + 1;
  }
  return { kareler: kareler, en: Math.max(0, x - 1), ust: ustte, boy: altta - ustte + 1 };
}

// Ekranda boyayla yazılmış yazı. Asıl metin ekran okuyucu için gizli durur.
// ayar: { b (en büyük kare), renk, enCok (piksel) }
function boyaliYazi(oge, yazi, ayar) {
  const anahtar = [yazi, ayar.b, ayar.enCok, ayar.renk, ayar.dil, pikselOrani()].join('|');
  if (oge.dataset.boyali === anahtar) return; // kayarken her karede sorulur: hiç hesap yapılmaz
  const buyuk = yazi.toLocaleUpperCase(ayar.dil === 'tr' ? 'tr' : 'en');
  const h = yaziKareleri(buyuk);
  // Bilinmeyen harf ya da okunamayacak kadar dar yer: düz yazı.
  if (!h || (ayar.enCok || 9999) / h.en < 2.25) { if (oge.textContent !== yazi) oge.textContent = yazi; delete oge.dataset.boyali; return; }
  const b = Math.max(2, Math.min(ayar.b, Math.floor((ayar.enCok || 9999) / h.en * 4) / 4));
  oge.dataset.boyali = anahtar;
  const pay = Math.ceil(b * 0.4), oran = pikselOrani();
  const en = h.en * b + 2 * pay, boy = h.boy * b + 2 * pay;
  const w = Math.ceil(en * oran), y_ = Math.ceil(boy * oran);
  // Ölçü aynıysa (sayaç her hamlede değişir) eski tuval kullanılır: yeni tuval ve yeni düzen gerekmez.
  let tuval = oge.firstElementChild, gizli = oge.lastElementChild;
  const eski = oge.childElementCount === 2 && tuval.tagName === 'CANVAS' && tuval.width === w &&
    tuval.height === y_ && tuval.style.width === en + 'px';
  if (!eski) {
    tuval = document.createElement('canvas');
    gizli = document.createElement('span');
    tuval.width = w;
    tuval.height = y_;
    tuval.style.width = en + 'px';
    tuval.style.height = boy + 'px';
    tuval.setAttribute('aria-hidden', 'true');
  }
  const c = tuval.getContext('2d');
  if (eski) {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, w, y_);
  }
  c.setTransform(oran, 0, 0, oran, pay * oran, (pay - h.ust * b) * oran);
  const kume = new Set(h.kareler.map(function (k) { return k.x + ',' + k.y; }));
  boyaCiz(c, h.kareler, function (x, y) { return kume.has(x + ',' + y); }, function () { return true; }, b, ayar.renk);
  if (eski) { if (gizli.textContent !== yazi) gizli.textContent = yazi; return; }
  gizli.className = 'gizli';
  gizli.textContent = yazi;
  oge.textContent = '';
  oge.appendChild(tuval);
  oge.appendChild(gizli);
}

// Kelimeler alt alta. Kareler çizim sırasıyla döner: boyanma animasyonu bunu kullanır.
function baslikKareleri(kelimeler) {
  const satirlar = kelimeler.map(yaziKareleri);
  if (satirlar.some(function (s) { return !s; })) return null; // bu yazı karelerle yazılamıyor
  const en = Math.max.apply(null, satirlar.map(function (s) { return s.en; }));
  const kareler = [];
  const tepe = -satirlar[0].ust; // ilk satırın üst işaretleri (É, Î) levhanın içinde kalsın
  satirlar.forEach(function (s, satir) {
    const kay = Math.floor((en - s.en) / 2); // kısa kelime ortalanır
    s.kareler.forEach(function (k) { kareler.push({ x: k.x + kay, y: satir * 6 + k.y + tepe, no: kareler.length }); });
  });
  return { kareler: kareler, en: en, boy: kelimeler.length * 6 - 1 + tepe };
}

// oran: 0..1, başlığın ne kadarı boyandı. Harfler, astarlı bir boya kutusunun içine boyanır.
function baslikCiz(c, harfler, b, renk, oran) {
  const pay = b * 0.8, en = harfler.en * b + pay * 2, boy = harfler.boy * b + pay * 2;
  const levha = function (dis, asagi, dolgu) {
    c.fillStyle = dolgu;
    c.beginPath();
    kutuYolu(c, -pay - dis, -pay - dis + asagi, en + dis * 2, boy + dis * 2, [b, b, b, b]);
    c.fill();
  };
  c.clearRect(-pay - b, -pay - b, en + b * 2, boy + b * 2);
  levha(b * 0.55, b * 0.3, GORUNUM.duvarYan);
  levha(b * 0.55, 0, GORUNUM.duvar);
  levha(0, 0, GORUNUM.zemin);
  c.fillStyle = 'rgba(10,20,20,0.18)'; // üst kenarın gölgesi
  c.fillRect(-pay + b / 2, -pay, en - b, b * 0.22);
  c.fillStyle = GORUNUM.iz;
  for (let x = 0; x < harfler.en; x++) {
    for (let y = 0; y < harfler.boy; y++) daire(c, (x + 0.5) * b, (y + 0.5) * b, b * 0.07, GORUNUM.iz);
  }
  const boyali = harfler.kareler.slice(0, Math.round(harfler.kareler.length * oran));
  const kume = new Set(boyali.map(function (k) { return k.x + ',' + k.y; }));
  boyaCiz(c, boyali, function (x, y) { return kume.has(x + ',' + y); }, function () { return false; }, b, renk);
}
