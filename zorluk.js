// Meydan okuma türleri ve bölümleri. Ekran (DOM) yok; test.html çözücüyle doğrular.
// "kurur": boyanan yer kurur ve duvar olur (başlangıç da). Yeni tür: listeye bir kayıt yazmak yeter.
// ad ve kural: dil.js anahtarları.

const ZOR_TURLERI = [
  {
    id: 'donusYok', ad: 'zorDonusYok', kural: 'zorKural', kurur: true,
    bolumler: [
      { enAz: 5, harita: [
        '######',
        '#....#',
        '#.#B.#',
        '#....#',
        '####.#',
        '######'
      ] },
      { enAz: 11, harita: [
        '########',
        '#.....##',
        '#......#',
        '#..B.#.#',
        '#....#.#',
        '####...#',
        '########'
      ] },
      { enAz: 14, harita: [
        '#########',
        '#......##',
        '#....B.##',
        '#......##',
        '#..##...#',
        '#.....#.#',
        '#.###...#',
        '#.....###',
        '#########'
      ] }
    ]
  }
];

// Bütün yolları dener (her hamle en az bir yeni kare boyar, bu yüzden arama biter).
// enAz: en kısa çözüm (-1: çözülemez), uzunluklar: {hamle: çözüm sayısı},
// cikmaz: hamle kalmayan ama boyası eksik farklı durumların sayısı.
function zorCoz(bolum) {
  const bit = new Map();
  bolum.zemin.forEach(function (no, i) { bit.set(no, 1n << BigInt(i)); });
  const hepsi = (1n << BigInt(bolum.zemin.length)) - 1n;
  const bellek = new Map();
  let cikmaz = 0;
  function ara(konum, boyali, maske) {
    if (maske === hepsi) return { 0: 1 };
    const anahtar = konum + ':' + maske;
    let sonuc = bellek.get(anahtar);
    if (sonuc) return sonuc;
    sonuc = {};
    let hamleVar = false;
    for (const yon in YONLER) {
      const s = kaydir(bolum, konum, yon, boyali);
      if (!s.gecilen.length) continue;
      hamleVar = true;
      let yeni = maske;
      const kume = new Set(boyali);
      s.gecilen.forEach(function (no) { yeni |= bit.get(no); kume.add(no); });
      const alt = ara(s.durak, kume, yeni);
      for (const n in alt) sonuc[+n + 1] = (sonuc[+n + 1] || 0) + alt[n];
    }
    if (!hamleVar) cikmaz++;
    bellek.set(anahtar, sonuc);
    return sonuc;
  }
  const uzunluklar = ara(bolum.baslangic, new Set([bolum.baslangic]), bit.get(bolum.baslangic));
  const boylar = Object.keys(uzunluklar).map(Number);
  return {
    enAz: boylar.length ? Math.min.apply(null, boylar) : -1,
    uzunluklar: uzunluklar,
    sayi: boylar.reduce(function (t, n) { return t + uzunluklar[n]; }, 0),
    cikmaz: cikmaz
  };
}

// Türün bölümünü okunmuş haritaya çevirir.
function zorBolumOku(tur, sira) {
  const bolum = bolumOku(tur.bolumler[sira].harita);
  bolum.kurur = tur.kurur === true;
  return bolum;
}
