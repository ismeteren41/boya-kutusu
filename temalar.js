// Yerlerin görünüşü: atölye (GORUNUM) ve 10 bölümün kendi masası, duvarı, zemini ve eşyaları.
// Hepsi durağan katmana bir kez çizilir; kayma sırasında hiçbir iş eklenmez.
// cizim.js'ten sonra yüklenir (kutuYolu, daire, karisik oradan).

// masa: ekranın zemini, desen: masanın çizgisi, cukur: masa üstündeki düğme.
// duvar/duvarYan/kenar/zemin/iz: tahta (GORUNUM ile aynı adlar). sus: duvar üstü motifinin rengi.
const TEMALAR = [
  { id: 'liman', simge: 'capa', masa: '#174260', desen: 'rgba(190,225,245,0.17)', cukur: '#0e2b40',
    duvar: '#1b2a3c', duvarYan: '#0e1826', kenar: 'rgba(200,228,245,0.48)', zemin: '#dfe8ea', iz: '#86a5b4', sus: 'rgba(160,205,235,0.55)',
    esyalar: ['capa', 'gemi', 'simit', 'marti', 'denizfeneri', 'sandik'] },
  { id: 'orman', simge: 'agac', masa: '#35501f', desen: 'rgba(200,230,140,0.17)', cukur: '#233714',
    duvar: '#27301a', duvarYan: '#151b0d', kenar: 'rgba(214,232,170,0.45)', zemin: '#e3e8d8', iz: '#93a878', sus: 'rgba(150,190,90,0.6)',
    esyalar: ['agac', 'mantar', 'cam', 'sincap', 'palamut', 'kutuk'],
    yenilik: { id: 'kopru', harf: 'K' } }, // bölümün yeni mekaniği: bir kez bilgi kartı
  { id: 'col', simge: 'kaktus', masa: '#8a4a22', desen: 'rgba(255,214,150,0.22)', cukur: '#5c2f13',
    duvar: '#3d281b', duvarYan: '#23160e', kenar: 'rgba(250,220,175,0.48)', zemin: '#ece3d1', iz: '#bda480', sus: 'rgba(225,175,115,0.55)',
    esyalar: ['kaktus', 'gunes', 'tas', 'kaktus'],
    yenilik: { id: 'kum', harf: 'S' } },
  { id: 'gece', simge: 'ay', masa: '#171a3a', desen: 'rgba(150,160,240,0.16)', cukur: '#0c0e24',
    duvar: '#1e2036', duvarYan: '#0e0f1e', kenar: 'rgba(190,196,255,0.45)', zemin: '#dfe0ea', iz: '#9a9cbb', sus: 'rgba(255,214,110,0.75)',
    esyalar: ['bina', 'ay', 'lamba', 'bina'],
    yenilik: { id: 'kapi', harf: 'ac' } },
  { id: 'ari', simge: 'kovan', masa: '#6e5208', desen: 'rgba(255,214,70,0.3)', cukur: '#473504',
    duvar: '#33280e', duvarYan: '#1d1606', kenar: 'rgba(255,224,130,0.5)', zemin: '#ede8d6', iz: '#bfa95e', sus: 'rgba(240,190,50,0.55)',
    esyalar: ['ari', 'kovan', 'kavanoz', 'ari'],
    yenilik: { id: 'bal', harf: 'H' } },
  { id: 'sualti', simge: 'balik', masa: '#0b4d55', desen: 'rgba(160,240,235,0.2)', cukur: '#063238',
    duvar: '#10313a', duvarYan: '#081b21', kenar: 'rgba(170,240,235,0.45)', zemin: '#daeae7', iz: '#80b0aa', sus: 'rgba(140,220,220,0.55)',
    esyalar: ['mercan', 'balik', 'yosun', 'mercan'],
    yenilik: { id: 'akinti', harf: '^v<>' } },
  { id: 'seker', simge: 'lolipop', masa: '#73224b', desen: 'rgba(255,190,220,0.15)', cukur: '#4c1231',
    duvar: '#3b1a2d', duvarYan: '#220d19', kenar: 'rgba(255,200,226,0.5)', zemin: '#efe5e9', iz: '#c496aa', sus: 'rgba(255,170,205,0.6)',
    esyalar: ['seker', 'lolipop', 'baston', 'seker'],
    yenilik: { id: 'jole', harf: 'J' } },
  { id: 'maden', simge: 'kazma', masa: '#352c27', desen: 'rgba(220,195,170,0.16)', cukur: '#1f1915',
    duvar: '#261e18', duvarYan: '#130f0b', kenar: 'rgba(230,200,165,0.4)', zemin: '#e0ddd6', iz: '#9d9284', sus: 'rgba(120,215,225,0.7)',
    esyalar: ['fener', 'kazma', 'kristal', 'fener'],
    yenilik: { id: 'tunel', harf: '123' } },
  { id: 'gok', simge: 'balon', masa: '#2c5f9c', desen: 'rgba(225,242,255,0.22)', cukur: '#1c4272',
    duvar: '#223553', duvarYan: '#131f33', kenar: 'rgba(220,238,255,0.55)', zemin: '#e6edf3', iz: '#9ab1c8', sus: 'rgba(225,240,255,0.55)',
    esyalar: ['bulut', 'balon', 'kus', 'bulut'],
    yenilik: { id: 'ruzgar', harf: 'udlr' } },
  { id: 'kale', simge: 'kule', masa: '#45474e', desen: 'rgba(225,228,238,0.17)', cukur: '#2a2c31',
    duvar: '#25272e', duvarYan: '#131419', kenar: 'rgba(222,225,238,0.45)', zemin: '#e0e0e0', iz: '#98989e', sus: 'rgba(170,174,188,0.5)',
    esyalar: ['kule', 'bayrak', 'kule', 'grib'],
    yenilik: { id: 'karisim', harf: 'SacH^v<>J123udlrK' } }
];

// Bir levelin masasındaki dört eşya: seçim ve taraf levele göre değişir, aynı bölümde iki level aynı görünmez.
function esyaSecimi(T, level) {
  const n = T.esyalar.length;
  return {
    adlar: [0, 1, 2, 3].map(function (k) { return T.esyalar[(level + k) % n]; }),
    aynali: (level + Math.floor(level / n)) % 2 === 1
  };
}

// ---- Zemin izi: seyrek, ince; boya gibi durmaz, küreyi ve oku örtmez. ----
function temaZeminIzi(c, T, x, y, b, no) {
  const s = karisik(no, 31);
  if (s < 0.45) return;
  const px = x + b * (0.2 + karisik(no, 32) * 0.18), py = y + b * (s > 0.72 ? 0.74 : 0.26);
  const u = b * 0.11;
  c.strokeStyle = c.fillStyle = T.iz;
  c.lineWidth = Math.max(1, b * 0.028);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  if (T.id === 'liman') { // dalga
    c.moveTo(px - u, py);
    c.quadraticCurveTo(px - u / 2, py - u * 0.8, px, py);
    c.quadraticCurveTo(px + u / 2, py + u * 0.8, px + u, py);
    c.quadraticCurveTo(px + u * 1.5, py - u * 0.8, px + u * 2, py);
  } else if (T.id === 'orman') { // yaprak
    c.moveTo(px - u, py + u * 0.5);
    c.quadraticCurveTo(px, py - u, px + u, py - u * 0.3);
    c.quadraticCurveTo(px + u * 0.2, py + u, px - u, py + u * 0.5);
    c.lineTo(px + u * 0.5, py - u * 0.2);
  } else if (T.id === 'col') { // kum çizgisi
    for (let i = 0; i < 2; i++) {
      c.moveTo(px - u + i * u * 0.6, py + i * u * 0.6);
      c.quadraticCurveTo(px + i * u * 0.6, py - u * 0.6 + i * u * 0.6, px + u * 1.4 + i * u * 0.6, py + i * u * 0.6);
    }
  } else if (T.id === 'gece') { // parke taşı
    c.rect(px - u, py - u * 0.6, u * 1.3, u);
    c.moveTo(px + u * 0.3, py + u * 0.4);
    c.lineTo(px + u * 1.4, py + u * 0.4);
  } else if (T.id === 'ari') { // petek
    for (let i = 0; i < 7; i++) c[i ? 'lineTo' : 'moveTo'](px + Math.cos(i * Math.PI / 3) * u, py + Math.sin(i * Math.PI / 3) * u);
  } else if (T.id === 'sualti') { // kabarcık
    c.arc(px, py, u * 0.7, 0, Math.PI * 2);
    c.moveTo(px + u * 1.55, py - u * 0.7);
    c.arc(px + u * 1.2, py - u * 0.7, u * 0.35, 0, Math.PI * 2);
  } else if (T.id === 'seker') { // şeker kırığı
    [[0, 0], [1.3, -0.6], [0.8, 0.8]].forEach(function (n, i) {
      const a = karisik(no, 33 + i) * 3;
      c.moveTo(px + n[0] * u - Math.cos(a) * u * 0.3, py + n[1] * u - Math.sin(a) * u * 0.3);
      c.lineTo(px + n[0] * u + Math.cos(a) * u * 0.3, py + n[1] * u + Math.sin(a) * u * 0.3);
    });
  } else if (T.id === 'maden') { // çakıl ve çatlak
    c.moveTo(px - u, py);
    c.lineTo(px - u * 0.2, py - u * 0.3);
    c.lineTo(px + u * 0.3, py + u * 0.4);
    c.lineTo(px + u * 1.2, py + u * 0.2);
  } else if (T.id === 'gok') { // rüzgâr kıvrımı
    c.moveTo(px - u, py);
    c.lineTo(px + u * 0.6, py);
    c.arc(px + u * 0.6, py - u * 0.45, u * 0.45, Math.PI / 2, -Math.PI * 0.8, true);
  } else { // taş derzi
    c.moveTo(px - u, py);
    c.lineTo(px + u * 1.2, py);
    c.moveTo(px, py);
    c.lineTo(px, py + (s > 0.72 ? -u : u));
  }
  c.stroke();
}

// ---- Duvarın üstüne seyrek küçük motif. ----
function temaDuvarSusu(c, T, x, y, b, no) {
  if (karisik(no, 41) < 0.55) return;
  const cx = x + b * (0.4 + karisik(no, 42) * 0.2), cy = y + b * (0.4 + karisik(no, 43) * 0.2), u = b * 0.14;
  c.strokeStyle = c.fillStyle = T.sus;
  c.lineWidth = Math.max(1, b * 0.045);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  if (T.id === 'liman') { // cankurtaran simidi
    c.arc(cx, cy, u, 0, Math.PI * 2);
    c.moveTo(cx + u * 0.4, cy);
    c.arc(cx, cy, u * 0.4, 0, Math.PI * 2);
    c.stroke();
  } else if (T.id === 'orman') {
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + (i - 1) * 1.1;
      c.moveTo(cx, cy + u * 0.6);
      c.quadraticCurveTo(cx + Math.cos(a - 0.5) * u, cy + Math.sin(a - 0.5) * u, cx + Math.cos(a) * u * 1.3, cy + Math.sin(a) * u * 1.3);
      c.quadraticCurveTo(cx + Math.cos(a + 0.5) * u, cy + Math.sin(a + 0.5) * u, cx, cy + u * 0.6);
    }
    c.fill();
  } else if (T.id === 'col') { // küçük kaktüs
    c.lineWidth = Math.max(1.5, b * 0.09);
    c.moveTo(cx, cy + u);
    c.lineTo(cx, cy - u);
    c.moveTo(cx - u * 0.8, cy - u * 0.5);
    c.lineTo(cx - u * 0.8, cy);
    c.lineTo(cx, cy + u * 0.1);
    c.moveTo(cx + u * 0.8, cy - u * 0.8);
    c.lineTo(cx + u * 0.8, cy - u * 0.2);
    c.lineTo(cx, cy - u * 0.1);
    c.stroke();
  } else if (T.id === 'gece') { // ışıklı pencere
    for (let i = 0; i < 4; i++) c.rect(cx + (i % 2 ? 0.2 : -1) * u, cy + (i > 1 ? 0.2 : -1) * u, u * 0.8, u * 0.8);
    c.fill();
  } else if (T.id === 'ari') {
    for (let k = 0; k < 2; k++) {
      for (let i = 0; i < 7; i++) c[i ? 'lineTo' : 'moveTo'](cx + (k - 0.5) * u * 1.5 + Math.cos(i * Math.PI / 3) * u * 0.75, cy + (k - 0.5) * u * 0.8 + Math.sin(i * Math.PI / 3) * u * 0.75);
    }
    c.stroke();
  } else if (T.id === 'sualti') { // deniz kabuğu
    c.arc(cx, cy + u * 0.6, u * 1.2, Math.PI, Math.PI * 2);
    c.closePath();
    [-0.6, 0, 0.6].forEach(function (k) {
      c.moveTo(cx, cy + u * 0.6);
      c.lineTo(cx + k * u, cy - u * 0.35);
    });
    c.stroke();
  } else if (T.id === 'seker') { // sarılı şeker
    c.arc(cx, cy, u * 0.6, 0, Math.PI * 2);
    [-1, 1].forEach(function (o) {
      c.moveTo(cx + o * u * 0.5, cy);
      c.lineTo(cx + o * u * 1.25, cy - u * 0.55);
      c.lineTo(cx + o * u * 1.25, cy + u * 0.55);
      c.closePath();
    });
    c.fill();
  } else if (T.id === 'maden') { // kristal
    c.moveTo(cx, cy - u * 1.2);
    c.lineTo(cx + u * 0.55, cy - u * 0.3);
    c.lineTo(cx + u * 0.3, cy + u * 0.9);
    c.lineTo(cx - u * 0.3, cy + u * 0.9);
    c.lineTo(cx - u * 0.55, cy - u * 0.3);
    c.fill();
  } else if (T.id === 'gok') { // bulutçuk
    c.arc(cx - u * 0.6, cy, u * 0.55, 0, Math.PI * 2);
    c.moveTo(cx + u * 0.75, cy - u * 0.3);
    c.arc(cx, cy - u * 0.3, u * 0.75, 0, Math.PI * 2);
    c.moveTo(cx + u * 1.25, cy);
    c.arc(cx + u * 0.7, cy, u * 0.55, 0, Math.PI * 2);
    c.fill();
  } else { // kale taşları
    c.rect(x + b * 0.14, y + b * 0.24, b * 0.72, b * 0.5);
    c.moveTo(x + b * 0.14, y + b * 0.49);
    c.lineTo(x + b * 0.86, y + b * 0.49);
    c.moveTo(x + b * 0.5, y + b * 0.24);
    c.lineTo(x + b * 0.5, y + b * 0.49);
    c.moveTo(x + b * 0.32, y + b * 0.49);
    c.lineTo(x + b * 0.32, y + b * 0.74);
    c.stroke();
  }
}

// ---- Masa: düz renk üstünde yerin deseni. ----
function temaMasaCiz(c, T, en, boy) {
  c.fillStyle = T.masa;
  c.fillRect(0, 0, en, boy);
  c.strokeStyle = c.fillStyle = T.desen;
  c.lineWidth = 2;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  // Izgara üstünde gezilir; tek ve çift sıralar kayık durur.
  const gez = function (gx, gy, islev) {
    let n = 0;
    for (let y = 0, s = 0; y < boy + gy; y += gy, s++) {
      for (let x = (s % 2) * gx / 2 - gx; x < en + gx; x += gx) islev(x, y, ++n);
    }
  };
  if (T.id === 'liman') {
    gez(64, 34, function (x, y) {
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + 14, y - 11, x + 28, y);
      c.quadraticCurveTo(x + 40, y + 9, x + 52, y);
      c.stroke();
    });
  } else if (T.id === 'orman') {
    gez(58, 50, function (x, y, n) {
      c.save();
      c.translate(x + karisik(n, 1) * 18, y + karisik(n, 2) * 18);
      c.rotate(karisik(n, 3) * 6.3);
      c.beginPath();
      c.moveTo(-11, 0);
      c.quadraticCurveTo(0, -10, 12, 0);
      c.quadraticCurveTo(0, 10, -11, 0);
      c.fill();
      c.restore();
    });
  } else if (T.id === 'col') {
    gez(150, 30, function (x, y, n) {
      c.beginPath();
      c.moveTo(x, y);
      c.bezierCurveTo(x + 35, y - 14, x + 70, y + 12, x + 100 + karisik(n, 1) * 20, y - 2);
      c.stroke();
      daire(c, x + 120, y - 10, 1.8, T.desen);
    });
  } else if (T.id === 'gece') {
    gez(46, 62, function (x, y, n) {
      c.globalAlpha = karisik(n, 2) < 0.2 ? 1 : 0.55;
      c.fillStyle = karisik(n, 2) < 0.2 ? 'rgba(255,214,110,0.4)' : T.desen;
      c.fillRect(x, y, 7, 11);
      c.fillRect(x + 11, y, 7, 11);
      c.globalAlpha = 1;
    });
  } else if (T.id === 'ari') {
    const r = 24;
    gez(r * 1.732, r * 1.5, function (x, y) {
      c.beginPath();
      for (let i = 0; i < 7; i++) c[i ? 'lineTo' : 'moveTo'](x + Math.sin(i * Math.PI / 3) * r, y + Math.cos(i * Math.PI / 3) * r);
      c.stroke();
    });
  } else if (T.id === 'sualti') {
    gez(72, 62, function (x, y, n) {
      const px = x + karisik(n, 1) * 30, py = y + karisik(n, 2) * 30, r = 3 + karisik(n, 3) * 9;
      c.beginPath();
      c.arc(px, py, r, 0, Math.PI * 2);
      c.stroke();
      daire(c, px - r * 0.3, py - r * 0.35, r * 0.2, T.desen);
    });
  } else if (T.id === 'seker') {
    c.lineCap = 'butt';
    c.lineWidth = 14;
    for (let x = -boy; x < en; x += 44) {
      c.beginPath();
      c.moveTo(x, boy);
      c.lineTo(x + boy, 0);
      c.stroke();
    }
  } else if (T.id === 'maden') {
    gez(86, 66, function (x, y, n) {
      const px = x + karisik(n, 1) * 24, py = y + karisik(n, 2) * 20;
      c.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2, u = 12 + karisik(n * 7 + i, 3) * 14;
        c[i ? 'lineTo' : 'moveTo'](px + Math.cos(a) * u, py + Math.sin(a) * u * 0.7);
      }
      c.closePath();
      c.stroke();
    });
  } else if (T.id === 'gok') {
    gez(130, 92, function (x, y, n) {
      const px = x + karisik(n, 1) * 40, py = y + karisik(n, 2) * 24;
      c.beginPath();
      c.moveTo(px, py);
      c.arc(px + 12, py, 12, Math.PI, Math.PI * 1.7);
      c.arc(px + 33, py - 7, 17, Math.PI * 1.15, Math.PI * 1.85);
      c.arc(px + 55, py, 12, Math.PI * 1.3, Math.PI * 2);
      c.closePath();
      c.fill();
    });
  } else {
    const gx = 62, gy = 30;
    for (let y = 0, s = 0; y < boy; y += gy, s++) {
      c.fillRect(0, y, en, 2);
      for (let x = (s % 2) * gx / 2; x < en; x += gx) c.fillRect(x, y, 2, gy);
    }
  }
}

// ---- Eşyalar: 100x100'lük kutuda, elle kesilmiş kâğıt gibi. ----
const ESYA_CIZGI = '#14201d';

function esyaCiz(c, ad, x, y, boyu) {
  c.save();
  c.translate(x, y);
  c.scale(boyu / 100, boyu / 100);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  // Bir parça: gölgesi, rengi, ince koyu sınırı.
  const parca = function (yol, renk) {
    c.save();
    c.translate(3, 5);
    c.beginPath();
    yol();
    c.fillStyle = 'rgba(0,0,0,0.3)';
    c.fill();
    c.restore();
    c.beginPath();
    yol();
    c.fillStyle = renk;
    c.fill();
    c.strokeStyle = ESYA_CIZGI;
    c.lineWidth = 3;
    c.stroke();
  };
  const cokgen = function (n) {
    return function () {
      for (let i = 0; i < n.length; i += 2) c[i ? 'lineTo' : 'moveTo'](n[i], n[i + 1]);
      c.closePath();
    };
  };
  const yuvar = function (cx, cy, rx, ry, aci) { return function () { c.ellipse(cx, cy, rx, ry === undefined ? rx : ry, aci || 0, 0, Math.PI * 2); }; };
  const kutu = function (kx, ky, ke, kb, r) { return function () { kutuYolu(c, kx, ky, ke, kb, [r, r, r, r]); }; };
  const cizgi = function (n, renk, kalin) {
    c.beginPath();
    c.moveTo(n[0], n[1]);
    for (let i = 2; i < n.length; i += 2) c.lineTo(n[i], n[i + 1]);
    c.strokeStyle = renk;
    c.lineWidth = kalin;
    c.stroke();
  };
  const kalinCizgi = function (yol, renk, kalin) { // sap, dal: sınırlı kalın çizgi
    [[ESYA_CIZGI, kalin + 6], [renk, kalin]].forEach(function (k) {
      c.beginPath();
      yol();
      c.strokeStyle = k[0];
      c.lineWidth = k[1];
      c.stroke();
    });
  };

  if (ad === 'capa') {
    kalinCizgi(function () {
      c.moveTo(50, 28);
      c.lineTo(50, 86);
      c.moveTo(32, 40);
      c.lineTo(68, 40);
      c.moveTo(16, 60);
      c.bezierCurveTo(20, 96, 80, 96, 84, 60);
    }, '#c3ccd2', 8);
    parca(yuvar(50, 17, 11), '#c3ccd2');
    daire(c, 50, 17, 4, ESYA_CIZGI);
    parca(cokgen([8, 68, 16, 50, 28, 66]), '#c3ccd2');
    parca(cokgen([92, 68, 84, 50, 72, 66]), '#c3ccd2');
  } else if (ad === 'gemi') {
    parca(cokgen([46, 10, 46, 62, 14, 62]), '#eef2ee');
    parca(cokgen([54, 22, 54, 62, 82, 62]), '#e2574c');
    cizgi([50, 8, 50, 68], ESYA_CIZGI, 4);
    parca(cokgen([8, 66, 92, 66, 76, 86, 24, 86]), '#8a5a34');
    cizgi([6, 92, 20, 87, 34, 92, 48, 87, 62, 92, 76, 87, 92, 92], '#9fd0ee', 4);
  } else if (ad === 'simit') {
    parca(yuvar(50, 50, 40), '#f2f0e8');
    [0, 1, 2, 3].forEach(function (i) {
      c.beginPath();
      c.arc(50, 50, 31, i * Math.PI / 2 - 0.35, i * Math.PI / 2 + 0.35);
      c.strokeStyle = '#e2574c';
      c.lineWidth = 17;
      c.lineCap = 'butt';
      c.stroke();
      c.lineCap = 'round';
    });
    parca(yuvar(50, 50, 18), '#174260');
  } else if (ad === 'marti') {
    parca(kutu(36, 72, 28, 24, 5), '#8a5a34');
    cizgi([44, 62, 44, 72], '#f7a23c', 5);
    cizgi([60, 62, 60, 72], '#f7a23c', 5);
    parca(cokgen([66, 46, 96, 38, 84, 60, 66, 62]), '#8c98a4');
    parca(yuvar(52, 52, 27, 17), '#f4f6f4');
    parca(yuvar(34, 33, 15), '#f4f6f4');
    parca(cokgen([22, 30, 4, 37, 22, 41]), '#f7a23c');
    parca(function () {
      c.moveTo(42, 48);
      c.quadraticCurveTo(68, 36, 88, 52);
      c.quadraticCurveTo(64, 66, 42, 48);
    }, '#aeb9c2');
    daire(c, 32, 29, 3.5, ESYA_CIZGI);
  } else if (ad === 'denizfeneri') {
    daire(c, 50, 24, 26, 'rgba(255,214,110,0.28)');
    cizgi([30, 22, 8, 14], '#ffd66e', 4);
    cizgi([70, 22, 92, 14], '#ffd66e', 4);
    parca(cokgen([32, 90, 40, 34, 60, 34, 68, 90]), '#f2f0e8');
    parca(cokgen([37, 56, 63, 56, 65, 70, 35, 70]), '#e2574c');
    parca(kutu(40, 18, 20, 16, 3), '#ffd66e');
    parca(cokgen([36, 19, 64, 19, 50, 5]), '#e2574c');
    parca(kutu(32, 31, 36, 7, 3), '#8c98a4');
    parca(yuvar(50, 90, 36, 7), '#9d9284');
  } else if (ad === 'sandik') {
    parca(kutu(14, 46, 72, 44, 6), '#a8753f');
    cizgi([18, 62, 82, 62], '#6b4a26', 4);
    cizgi([18, 76, 82, 76], '#6b4a26', 4);
    for (let i = 0; i < 5; i++) {
      cizgi([18 + i * 14, 24, 40 + i * 14, 56], '#e9ddb8', 2.5);
      cizgi([40 + i * 14, 24, 18 + i * 14, 56], '#e9ddb8', 2.5);
    }
    cizgi([14, 30, 88, 24], '#d9c49a', 5);
    parca(yuvar(28, 32, 12), '#f57c00');
    parca(yuvar(68, 38, 9), '#f2f0e8');
  } else if (ad === 'sincap') {
    kalinCizgi(function () {
      c.moveTo(56, 80);
      c.bezierCurveTo(96, 78, 94, 30, 74, 22);
      c.bezierCurveTo(60, 16, 56, 34, 70, 38);
    }, '#c96f32', 17);
    parca(yuvar(44, 66, 19, 24, 0.15), '#d9823c');
    parca(yuvar(40, 74, 10, 14, 0.15), '#f4dcb4');
    parca(cokgen([28, 26, 30, 6, 44, 22]), '#d9823c');
    parca(yuvar(36, 34, 18, 16), '#d9823c');
    daire(c, 30, 31, 3.8, ESYA_CIZGI);
    daire(c, 19, 37, 3, ESYA_CIZGI);
    parca(yuvar(24, 58, 8, 10), '#b98b52');
    parca(yuvar(24, 50, 10, 5), '#6b4a26');
    parca(yuvar(46, 89, 16, 6), '#c96f32');
  } else if (ad === 'palamut') {
    kalinCizgi(function () {
      c.moveTo(50, 28);
      c.quadraticCurveTo(52, 10, 66, 8);
    }, '#8a5a34', 5);
    parca(function () {
      c.moveTo(24, 42);
      c.bezierCurveTo(22, 76, 40, 88, 50, 94);
      c.bezierCurveTo(60, 88, 78, 76, 76, 42);
      c.closePath();
    }, '#c99a55');
    parca(function () {
      c.moveTo(18, 46);
      c.bezierCurveTo(18, 16, 82, 16, 82, 46);
      c.quadraticCurveTo(50, 56, 18, 46);
    }, '#7a5230');
    [[30, 38], [44, 32], [58, 32], [70, 39], [38, 45], [52, 43], [64, 45]].forEach(function (k) { daire(c, k[0], k[1], 3.2, '#a67a48'); });
    cizgi([34, 60, 38, 74], 'rgba(255,255,255,0.55)', 5);
  } else if (ad === 'kutuk') {
    parca(function () {
      c.moveTo(20, 40);
      c.lineTo(22, 74);
      c.quadraticCurveTo(16, 88, 6, 92);
      c.quadraticCurveTo(30, 96, 38, 88);
      c.quadraticCurveTo(52, 98, 62, 88);
      c.quadraticCurveTo(74, 96, 94, 92);
      c.quadraticCurveTo(82, 86, 78, 74);
      c.lineTo(80, 40);
      c.closePath();
    }, '#8a5a34');
    parca(yuvar(50, 40, 30, 14), '#e0bd85');
    [20, 11, 4].forEach(function (r) {
      c.beginPath();
      c.ellipse(50, 40, r, r * 0.45, 0, 0, Math.PI * 2);
      c.strokeStyle = '#a8753f';
      c.lineWidth = 2.5;
      c.stroke();
    });
    cizgi([34, 58, 34, 76], '#5c3a1e', 4);
    cizgi([62, 62, 62, 80], '#5c3a1e', 4);
    parca(cokgen([74, 36, 82, 14, 96, 8, 94, 24]), '#79a83a');
  } else if (ad === 'agac' || ad === 'cam') {
    parca(kutu(43, 62, 15, 30, 4), '#8a5a34');
    if (ad === 'cam') {
      parca(cokgen([50, 6, 72, 36, 62, 36, 80, 58, 68, 58, 86, 76, 14, 76, 32, 58, 20, 58, 38, 36, 28, 36]), '#4f8a3c');
    } else {
      // Tepe: önce sınır, sonra dolgu; içteki daire çizgileri görünmesin.
      const tepe = function () {
        c.beginPath();
        [[32, 48, 22], [68, 48, 22], [50, 28, 24], [50, 56, 22]].forEach(function (k) {
          c.moveTo(k[0] + k[2], k[1]);
          c.arc(k[0], k[1], k[2], 0, Math.PI * 2);
        });
      };
      tepe();
      c.strokeStyle = ESYA_CIZGI;
      c.lineWidth = 6;
      c.stroke();
      c.fillStyle = '#79a83a';
      c.fill();
      daire(c, 38, 38, 4.5, '#e2574c');
      daire(c, 64, 50, 4.5, '#e2574c');
      daire(c, 54, 22, 4.5, '#e2574c');
    }
  } else if (ad === 'mantar') {
    parca(kutu(38, 48, 24, 42, 10), '#f1ead6');
    parca(function () {
      c.moveTo(10, 56);
      c.bezierCurveTo(12, 8, 88, 8, 90, 56);
      c.quadraticCurveTo(50, 46, 10, 56);
    }, '#d8503c');
    [[32, 34, 7], [58, 24, 6], [70, 42, 5]].forEach(function (k) { daire(c, k[0], k[1], k[2], '#fbf6e8'); });
  } else if (ad === 'kaktus') {
    kalinCizgi(function () {
      c.moveTo(50, 76);
      c.lineTo(50, 18);
      c.moveTo(48, 58);
      c.quadraticCurveTo(24, 60, 24, 36);
      c.moveTo(52, 46);
      c.quadraticCurveTo(78, 48, 76, 24);
    }, '#5d9a52', 15);
    cizgi([50, 20, 50, 70], 'rgba(20,32,29,0.35)', 2);
    daire(c, 50, 10, 6, '#f472b6');
    parca(cokgen([28, 72, 72, 72, 66, 94, 34, 94]), '#c9703f');
  } else if (ad === 'gunes') {
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2;
      cizgi([50 + Math.cos(a) * 33, 50 + Math.sin(a) * 33, 50 + Math.cos(a) * 45, 50 + Math.sin(a) * 45], '#ffcf5a', 6);
    }
    parca(yuvar(50, 50, 25), '#ffb83d');
  } else if (ad === 'tas') {
    parca(cokgen([6, 86, 18, 62, 40, 56, 58, 70, 62, 86]), '#c9a27a');
    parca(cokgen([50, 86, 62, 52, 82, 56, 94, 86]), '#a97f5c');
  } else if (ad === 'bina') {
    parca(kutu(12, 36, 34, 58, 3), '#3c4272');
    parca(kutu(48, 10, 40, 84, 3), '#2f3460');
    c.fillStyle = '#ffd66e';
    [[19, 46], [32, 46], [19, 62], [32, 78], [57, 22], [72, 22], [72, 38], [57, 54], [57, 70], [72, 70]].forEach(function (k) {
      c.fillRect(k[0], k[1], 8, 10);
    });
  } else if (ad === 'ay') {
    parca(function () {
      c.arc(50, 50, 36, Math.PI * 0.32, Math.PI * 1.68);
      c.bezierCurveTo(48, 30, 46, 70, 72, 76);
      c.closePath();
    }, '#f6e7a8');
    [[82, 22], [88, 54], [68, 8]].forEach(function (k) { daire(c, k[0], k[1], 3.5, '#f6e7a8'); });
  } else if (ad === 'lamba') {
    parca(kutu(44, 30, 10, 62, 3), '#6a70a0');
    parca(kutu(30, 88, 38, 8, 3), '#6a70a0');
    daire(c, 49, 24, 24, 'rgba(255,214,110,0.25)');
    parca(cokgen([34, 14, 64, 14, 58, 36, 40, 36]), '#ffd66e');
    parca(cokgen([28, 15, 70, 15, 49, 3]), '#6a70a0');
  } else if (ad === 'ari') {
    parca(yuvar(42, 30, 15, 22, -0.5), '#eef6ff');
    parca(yuvar(64, 28, 13, 19, 0.4), '#eef6ff');
    parca(yuvar(52, 58, 34, 25), '#f7c23c');
    c.save();
    c.beginPath();
    c.ellipse(52, 58, 33, 24, 0, 0, Math.PI * 2);
    c.clip();
    c.fillStyle = ESYA_CIZGI;
    c.fillRect(48, 30, 9, 60);
    c.fillRect(66, 30, 9, 60);
    c.restore();
    daire(c, 30, 52, 5, ESYA_CIZGI);
    cizgi([86, 58, 94, 60], ESYA_CIZGI, 4);
    cizgi([26, 40, 16, 28], ESYA_CIZGI, 3);
  } else if (ad === 'kovan') {
    [[30, 14, 40], [20, 32, 60], [14, 50, 72], [18, 68, 64]].forEach(function (k) { parca(kutu(k[0], k[1], k[2], 20, 10), '#d89a2b'); });
    parca(yuvar(50, 77, 10, 11), '#33280e');
  } else if (ad === 'kavanoz') {
    parca(kutu(20, 32, 60, 60, 16), '#f0a92a');
    parca(kutu(26, 16, 48, 18, 4), '#c9ccc4');
    parca(kutu(30, 50, 40, 26, 4), '#f4efdc');
    for (let i = 0; i < 7; i++) c[i ? 'lineTo' : 'moveTo'](50 + Math.cos(i * Math.PI / 3) * 9, 63 + Math.sin(i * Math.PI / 3) * 9);
    c.strokeStyle = '#b57a10';
    c.stroke();
  } else if (ad === 'mercan') {
    kalinCizgi(function () {
      c.moveTo(50, 92);
      c.lineTo(50, 34);
      c.moveTo(50, 68);
      c.quadraticCurveTo(24, 62, 22, 30);
      c.moveTo(50, 56);
      c.quadraticCurveTo(76, 52, 78, 20);
      c.moveTo(34, 58);
      c.lineTo(34, 42);
      c.moveTo(66, 48);
      c.lineTo(62, 26);
    }, '#ef7b6c', 9);
    parca(yuvar(50, 92, 28, 7), '#c9b98e');
  } else if (ad === 'balik') {
    parca(cokgen([68, 50, 94, 28, 90, 52, 94, 72]), '#f2a13c');
    parca(yuvar(44, 50, 34, 22), '#f7b84a');
    daire(c, 28, 44, 7, '#fffdf7');
    daire(c, 27, 44, 3.5, ESYA_CIZGI);
    cizgi([46, 34, 54, 50, 46, 66], ESYA_CIZGI, 3);
    [[10, 24, 5], [18, 10, 3]].forEach(function (k) {
      c.beginPath();
      c.arc(k[0], k[1], k[2], 0, Math.PI * 2);
      c.strokeStyle = '#bff0ee';
      c.lineWidth = 2.5;
      c.stroke();
    });
  } else if (ad === 'yosun') {
    [[30, 14, '#3f9a6c'], [52, 4, '#57b07a'], [72, 30, '#3f9a6c']].forEach(function (k) {
      kalinCizgi(function () {
        c.moveTo(k[0], 92);
        c.bezierCurveTo(k[0] - 20, 70, k[0] + 20, 50, k[0], k[1]);
      }, k[2], 8);
    });
    parca(yuvar(52, 92, 34, 7), '#c9b98e');
  } else if (ad === 'seker') {
    parca(cokgen([30, 50, 6, 30, 10, 50, 6, 70]), '#7fd6d0');
    parca(cokgen([70, 50, 94, 30, 90, 50, 94, 70]), '#7fd6d0');
    parca(yuvar(50, 50, 26, 22), '#f472b6');
    cizgi([40, 32, 54, 68], '#fbe4ee', 7);
    cizgi([56, 31, 66, 56], '#fbe4ee', 7);
  } else if (ad === 'lolipop') {
    parca(kutu(46, 58, 8, 38, 4), '#f4f1e4');
    parca(yuvar(50, 36, 30), '#f7c23c');
    c.beginPath();
    for (let i = 0; i < 34; i++) c[i ? 'lineTo' : 'moveTo'](50 + Math.cos(i * 0.4) * i * 0.75, 36 + Math.sin(i * 0.4) * i * 0.75);
    c.strokeStyle = '#d8434c';
    c.lineWidth = 6;
    c.stroke();
  } else if (ad === 'baston') {
    const yol = function () {
      c.moveTo(62, 92);
      c.lineTo(62, 30);
      c.bezierCurveTo(62, 4, 24, 4, 26, 34);
    };
    kalinCizgi(yol, '#f4f1e4', 13);
    c.setLineDash([9, 12]);
    c.beginPath();
    yol();
    c.strokeStyle = '#d8434c';
    c.lineWidth = 13;
    c.lineCap = 'butt';
    c.stroke();
    c.setLineDash([]);
  } else if (ad === 'fener') {
    daire(c, 50, 54, 46, 'rgba(255,200,90,0.2)');
    c.beginPath();
    c.arc(50, 24, 16, Math.PI, Math.PI * 2);
    c.strokeStyle = '#b9a58c';
    c.lineWidth = 5;
    c.stroke();
    parca(kutu(30, 34, 40, 44, 12), '#ffd66e');
    cizgi([42, 38, 42, 74], ESYA_CIZGI, 2.5);
    cizgi([58, 38, 58, 74], ESYA_CIZGI, 2.5);
    parca(kutu(26, 24, 48, 12, 4), '#8c7560');
    parca(kutu(26, 76, 48, 14, 4), '#8c7560');
  } else if (ad === 'kazma') {
    kalinCizgi(function () {
      c.moveTo(22, 90);
      c.lineTo(66, 34);
    }, '#a8753f', 9);
    parca(function () {
      c.moveTo(26, 14);
      c.quadraticCurveTo(72, 6, 90, 62);
      c.quadraticCurveTo(70, 34, 52, 32);
      c.closePath();
    }, '#c3ccd2');
  } else if (ad === 'kristal') {
    parca(cokgen([30, 88, 14, 48, 26, 34, 40, 50, 44, 88]), '#6fd0dc');
    parca(cokgen([38, 88, 40, 24, 54, 8, 66, 26, 62, 88]), '#9be6ee');
    parca(cokgen([58, 88, 68, 46, 84, 40, 88, 56, 76, 88]), '#59b8cc');
    parca(cokgen([8, 88, 92, 88, 82, 96, 18, 96]), '#6b5a4c');
  } else if (ad === 'bulut' || ad === 'grib') {
    temaBulutu(c, 50, 54, 44, ad === 'grib' ? '#9a9ea8' : '#f2f6fa', ad === 'grib' ? 'kizgin' : '');
  } else if (ad === 'balon') {
    cizgi([34, 56, 44, 76], ESYA_CIZGI, 2.5);
    cizgi([66, 56, 56, 76], ESYA_CIZGI, 2.5);
    parca(function () {
      c.moveTo(50, 66);
      c.bezierCurveTo(8, 48, 14, 6, 50, 6);
      c.bezierCurveTo(86, 6, 92, 48, 50, 66);
    }, '#e2574c');
    parca(yuvar(50, 36, 11, 30), '#f7c23c');
    parca(kutu(40, 76, 20, 16, 4), '#a8753f');
  } else if (ad === 'kus') {
    parca(function () {
      c.moveTo(8, 36);
      c.quadraticCurveTo(30, 20, 50, 46);
      c.quadraticCurveTo(70, 20, 92, 36);
      c.quadraticCurveTo(68, 40, 54, 66);
      c.lineTo(46, 66);
      c.quadraticCurveTo(32, 40, 8, 36);
    }, '#f2f6fa');
    parca(cokgen([54, 52, 70, 58, 54, 62]), '#f7a23c');
    daire(c, 50, 54, 3, ESYA_CIZGI);
  } else if (ad === 'kule') {
    parca(cokgen([24, 94, 28, 36, 72, 36, 76, 94]), '#8a8e99');
    parca(cokgen([20, 38, 20, 14, 33, 14, 33, 24, 44, 24, 44, 14, 56, 14, 56, 24, 67, 24, 67, 14, 80, 14, 80, 38]), '#a3a7b1');
    parca(function () {
      c.moveTo(40, 94);
      c.lineTo(40, 74);
      c.arc(50, 74, 10, Math.PI, Math.PI * 2);
      c.lineTo(60, 94);
    }, '#3a3d46');
    parca(kutu(44, 46, 12, 16, 6), '#3a3d46');
  } else if (ad === 'bayrak') {
    parca(kutu(24, 8, 7, 86, 3), '#a3a7b1');
    parca(function () {
      c.moveTo(31, 12);
      c.quadraticCurveTo(52, 4, 62, 18);
      c.quadraticCurveTo(72, 30, 92, 22);
      c.lineTo(84, 40);
      c.lineTo(92, 56);
      c.quadraticCurveTo(68, 64, 58, 52);
      c.quadraticCurveTo(46, 42, 31, 48);
      c.closePath();
    }, '#7d818c');
    parca(cokgen([14, 94, 42, 94, 36, 84, 20, 84]), '#8a8e99');
  }
  c.restore();
}

// Gri Bulut: hikâyenin kaçağı. yuz: 'kizgin' (kaşlı) ya da 'gulen'.
function temaBulutu(c, x, y, r, renk, yuz) {
  const yol = function () {
    [[-0.58, 0.14, 0.42], [-0.14, -0.2, 0.55], [0.44, -0.04, 0.48], [0.68, 0.24, 0.32], [0.05, 0.22, 0.5]].forEach(function (k) {
      c.moveTo(x + k[0] * r + k[2] * r, y + k[1] * r);
      c.arc(x + k[0] * r, y + k[1] * r, k[2] * r, 0, Math.PI * 2);
    });
  };
  c.save();
  c.lineCap = 'round';
  c.strokeStyle = ESYA_CIZGI;
  c.lineWidth = r * 0.14;
  c.beginPath();
  yol();
  c.stroke();
  c.fillStyle = renk;
  c.fill();
  if (yuz) {
    [-0.24, 0.24].forEach(function (k, i) {
      daire(c, x + k * r, y + r * 0.08, r * 0.14, '#fffdf7');
      daire(c, x + k * r, y + r * 0.1, r * 0.075, ESYA_CIZGI);
      if (yuz !== 'kizgin') return;
      c.lineWidth = r * 0.07;
      c.beginPath();
      c.moveTo(x + (k + (i ? 0.13 : -0.13)) * r, y - r * 0.18);
      c.lineTo(x + (k + (i ? -0.11 : 0.11)) * r, y - r * 0.07);
      c.stroke();
    });
    c.lineWidth = r * 0.075;
    c.beginPath();
    if (yuz === 'gulen') c.arc(x, y + r * 0.24, r * 0.18, Math.PI * 0.15, Math.PI * 0.85);
    else c.arc(x, y + r * 0.46, r * 0.14, Math.PI * 1.2, Math.PI * 1.8);
    c.stroke();
  }
  c.restore();
}

// Hikâye kartının küçük resmi. no: bölüm (0'dan); renk: o yerin boyası.
// ---- Bilgi kartlarının küçük tahtası. ----
// satirlar: harita harfleri; o: { boya: [[sütun, satır]], kup: [sütun, satır, yön], faz }
function kartTahtasi(c, T, x0, y0, b, satirlar, renk, o) {
  const en = satirlar[0].length, boy = satirlar.length;
  c.fillStyle = T.duvar;
  c.beginPath();
  kutuYolu(c, x0 - 5, y0 - 8, b * en + 10, b * boy + 16, [7, 7, 7, 7]);
  c.fill();
  c.fillStyle = T.zemin;
  c.fillRect(x0, y0, b * en, b * boy);
  const boyali = function (x, y) { return (o.boya || []).some(function (k) { return k[0] === x && k[1] === y; }); };
  satirlar.forEach(function (satir, y) {
    for (let x = 0; x < en; x++) {
      const harf = satir[x], px = x0 + x * b, py = y0 + y * b;
      if (boyali(x, y)) {
        c.fillStyle = renk;
        c.fillRect(px, py, b + 0.5, b + 0.5);
      }
      c.fillStyle = 'rgba(90,100,90,0.35)';
      c.fillRect(px + b - 1, py, 1, b);
      if (harf === 'a' || harf === 'c') kapiCiz(c, px, py, b, harf, kapiAcikMi(harf, o.faz || 0) ? 1 : 0);
      else if (harf !== '.') ozelCiz(c, px, py, b, harf, boyali(x, y) ? renk : null);
    }
  });
  if (o.kup) {
    c.save();
    c.translate(x0, y0);
    kupCiz(c, b, { renk: renk, bakis: o.kup[2], kare: { x: o.kup[0], y: o.kup[1] } });
    const g = satirlar[o.kup[1]][o.kup[0]];
    if (g === 'S' || g === 'H') { // kare kuma ya da bala gömülür: alt yanı nesnenin içinde
      c.beginPath();
      c.rect(o.kup[0] * b, (o.kup[1] + 0.66) * b, b, b * 0.34);
      c.clip();
      ozelCiz(c, o.kup[0] * b, o.kup[1] * b, b, g, renk);
    }
    c.restore();
  }
}

function kartOku(c, x, y) {
  c.strokeStyle = '#fffbe9';
  c.lineWidth = 4;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(x - 8, y);
  c.lineTo(x + 8, y);
  c.moveTo(x + 2, y - 6);
  c.lineTo(x + 8, y);
  c.lineTo(x + 2, y + 6);
  c.stroke();
}

// İki kare: önce ve sonra.
function ikiKare(c, T, en, boy, renk, b, satirlar, once, sonra) {
  const gen = b * satirlar[0].length, y = (boy - b * satirlar.length) / 2;
  kartTahtasi(c, T, 9, y, b, satirlar, renk, once);
  kartTahtasi(c, T, en - 9 - gen, y, b, satirlar, renk, sonra);
  kartOku(c, en / 2, boy / 2);
  return { x: en - 9 - gen, y: y };
}

// Bilgi kartının resmi, iki kare. Her biri bölümün yeni kuralını gösterir.
const YENILIK_RESIMLERI = {
  kum: function (c, T, en, boy, renk) { // kuma girince durur
    ikiKare(c, T, en, boy, renk, 36, ['.S.'], { kup: [0, 0, 'sag'] }, { boya: [[0, 0], [1, 0]], kup: [1, 0, 'sag'] });
  },
  kapi: function (c, T, en, boy, renk) { // bir hamle sonra kapı açılır
    ikiKare(c, T, en, boy, renk, 36, ['.c.'], { kup: [0, 0, 'sag'], faz: 0 },
      { boya: [[0, 0], [1, 0], [2, 0]], kup: [2, 0, 'sag'], faz: 1 });
  },
  bal: function (c, T, en, boy, renk) { // baldan yalnız bir kare çıkılır
    ikiKare(c, T, en, boy, renk, 36, ['H..'], { boya: [[0, 0]], kup: [0, 0, 'sag'] }, { boya: [[0, 0], [1, 0]], kup: [1, 0, 'sag'] });
  },
  akinti: function (c, T, en, boy, renk) {
    ikiKare(c, T, en, boy, renk, 34, ['.v.', '...'], { kup: [0, 0, 'sag'] }, { boya: [[0, 0], [1, 0], [1, 1]], kup: [1, 1, 'asagi'] });
  },
  jole: function (c, T, en, boy, renk) { // bir kareyi atlar, boyamaz
    const b = 27, k = ikiKare(c, T, en, boy, renk, b, ['.J..'], { kup: [0, 0, 'sag'] }, { boya: [[0, 0], [1, 0], [3, 0]], kup: [3, 0, 'sag'] });
    c.setLineDash([4, 4]);
    [['#17231f', 4], ['#fffbe9', 2]].forEach(function (s) {
      c.strokeStyle = s[0];
      c.lineWidth = s[1];
      c.beginPath();
      c.moveTo(k.x + b * 1.5, k.y);
      c.quadraticCurveTo(k.x + b * 2.5, k.y - b * 1.3, k.x + b * 3.5, k.y);
      c.stroke();
    });
    c.setLineDash([]);
  },
  tunel: function (c, T, en, boy, renk) { // birinden girer, eşinden çıkar
    ikiKare(c, T, en, boy, renk, 34, ['..1', '1..'], { kup: [0, 0, 'sag'] },
      { boya: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]], kup: [2, 1, 'sag'] });
  },
  ruzgar: function (c, T, en, boy, renk) { // tersine girilmez, yönünde geçilir
    const b = 36, k = ikiKare(c, T, en, boy, renk, b, ['.r.'], { kup: [2, 0, 'sol'] }, { boya: [[0, 0], [1, 0], [2, 0]], kup: [2, 0, 'sag'] });
    const x = 9 + b * 2, y = k.y + b / 2;
    [['#fffbe9', 8], ['#c22a35', 4.5]].forEach(function (s) { // girilemez çarpısı
      c.strokeStyle = s[0];
      c.lineWidth = s[1];
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(x - 7, y - 7); c.lineTo(x + 7, y + 7);
      c.moveTo(x + 7, y - 7); c.lineTo(x - 7, y + 7);
      c.stroke();
    });
  },
  karisim: function (c, T, en, boy, renk) { // hepsi bir arada
    kartTahtasi(c, T, 9, 22, 34, ['SH^', 'a..'], renk, { boya: [[2, 1], [1, 1]], kup: [2, 1, 'sol'] });
    kartTahtasi(c, T, en - 111, 22, 34, ['J1r', '..c'], renk, {});
  },
  kopru: function (c, T, en, boy, renk) {
    const b = 36, y = (boy - b) / 2;
    [0, 1].forEach(function (panel) {
      const x0 = panel ? en - 6 - b * 3 : 6;
      c.fillStyle = T.duvar;
      c.beginPath();
      kutuYolu(c, x0 - 5, y - 9, b * 3 + 10, b + 18, [7, 7, 7, 7]);
      c.fill();
      c.fillStyle = T.zemin;
      c.fillRect(x0, y, b * 3, b);
      c.fillStyle = renk; // karenin geçtiği yer
      c.fillRect(x0, y + 1, b * (panel ? 3 : 0.7), b - 2);
      kopruCiz(c, x0 + b, y, b, true, panel ? 'kirik' : 'saglam', renk);
      c.save();
      c.translate(x0, y);
      kupCiz(c, b, { renk: renk, bakis: 'sag', kare: { x: panel ? 2 : 0.3, y: 0 } }); // ilkinde köprüye giriyor
      c.restore();
    });
    // İki resim arasında ok.
    c.strokeStyle = '#fffbe9';
    c.lineWidth = 4;
    c.lineCap = c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(en / 2 - 8, boy / 2);
    c.lineTo(en / 2 + 8, boy / 2);
    c.moveTo(en / 2 + 2, boy / 2 - 6);
    c.lineTo(en / 2 + 8, boy / 2);
    c.lineTo(en / 2 + 2, boy / 2 + 6);
    c.stroke();
  }
};

function yenilikResmi(c, no, en, boy, renk) {
  const T = TEMALAR[no];
  c.save();
  c.beginPath();
  kutuYolu(c, 0, 0, en, boy, [10, 10, 10, 10]);
  c.clip();
  temaMasaCiz(c, T, en, boy);
  YENILIK_RESIMLERI[T.yenilik.id](c, T, en, boy, renk);
  c.restore();
}

// kapanis: yer yeniden boyandı, Gri Bulut uzaklaşıyor.
function hikayeResmi(c, no, en, boy, renk, kapanis) {
  const T = TEMALAR[no];
  c.save();
  c.beginPath();
  kutuYolu(c, 0, 0, en, boy, [10, 10, 10, 10]);
  c.clip();
  temaMasaCiz(c, T, en, boy);
  const s = boy * 0.72;
  const damlalar = function (yerler) {
    yerler.forEach(function (k) {
      const x = en * k[0], y = boy * k[1], r = boy * k[2];
      c.beginPath();
      c.moveTo(x, y - r * 2);
      c.quadraticCurveTo(x + r * 1.4, y, x, y + r);
      c.quadraticCurveTo(x - r * 1.4, y, x, y - r * 2);
      c.fillStyle = renk;
      c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.75)';
      c.lineWidth = 1.5;
      c.stroke();
    });
  };
  if (kapanis) daire(c, en / 2, boy * 0.64, boy * 0.36, renk);
  esyaCiz(c, T.esyalar[0], 8, boy - s - 6, s);
  esyaCiz(c, T.esyalar[1], en - s * 0.8 - 6, boy - s * 0.8 - 6, s * 0.8);
  if (kapanis) { // ortada yerin sakini; bulut köşeden kaçıyor
    esyaCiz(c, T.esyalar[3] || T.esyalar[2], en / 2 - s / 2, boy * 0.64 - s / 2, s);
    temaBulutu(c, en * 0.77, boy * 0.2, boy * 0.14, '#aeb2bb', 'kizgin');
    damlalar([[0.3, 0.24, 0.06], [0.37, 0.14, 0.04], [0.63, 0.3, 0.035]]);
  } else { // kaçan bulut ve ardında bıraktığı boya damlaları
    temaBulutu(c, en * 0.55, boy * 0.36, boy * 0.26, '#aeb2bb', 'kizgin');
    damlalar([[0.4, 0.7, 0.07], [0.48, 0.84, 0.05], [0.57, 0.66, 0.04]]);
  }
  c.restore();
}

// Karşıtlık (WCAG oranı): test.html bütün boyaları her yerin zeminine ve duvarına göre ölçer.
function parlaklik(renk) {
  const k = [1, 3, 5].map(function (i) {
    const v = parseInt(renk.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * k[0] + 0.7152 * k[1] + 0.0722 * k[2];
}
function karsitlik(a, b) {
  const x = parlaklik(a), y = parlaklik(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
