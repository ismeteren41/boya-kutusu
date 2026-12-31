// Renk ödülleri. Ekran (DOM) yok; test.html bunları tek başına dener.

// Sıra önemli: 0 baştan sende; düz sırada n. leveli 3 yıldızla bitirmek n. rengi açar
// (1-10 Liman, 11-20 Orman, ... 91-100 Gri Kale). İlk 21'in adı dil.js içinde (renk0 ... renk20),
// sonrakilerin adı yerinden ve sırasından gelir (renkYeri). Eski sıralar değişmez.
const RENKLER = ['#d62f3a', '#1565c0', '#3f8f1f', '#f57c00', '#8438b8', '#d69c00',
                 '#10b5ad', '#f472b6', '#96592c', '#58adf2', '#8faf14',
                 // Orman
                 '#a83560', '#256b47', '#b6490a', '#3b46ea', '#b6947a',
                 '#ed787f', '#8d8b3e', '#0b6b95', '#f6450b', '#7f8f98',
                 // Çöl
                 '#985000', '#de9876', '#aa302d', '#67955a', '#ff623e',
                 '#c6a53c', '#836d5b', '#e45b85', '#6aaca8', '#933d7b',
                 // Gece Şehri
                 '#8a47e3', '#e940b2', '#0fb4e5', '#bd8c45', '#824396',
                 '#1872b6', '#c1667a', '#199578', '#988dff', '#867692',
                 // Arı Kovanı
                 '#bfaa00', '#a57005', '#5e6b00', '#ff8a43', '#88b75b',
                 '#a96bb1', '#74582e', '#bea867', '#db5b53', '#6c9275',
                 // Sualtı
                 '#1e8e9e', '#ff5b6f', '#4b634b', '#0389f8', '#c34698',
                 '#55b779', '#7e66e9', '#e99659', '#708dc2', '#784e84',
                 // Şekerci
                 '#ff4692', '#ff303d', '#b365e2', '#06bf9b', '#ff8664',
                 '#ca7400', '#76bb3e', '#e388d3', '#8282d7', '#9c3e46',
                 // Maden
                 '#c6693d', '#8b65c9', '#0e854e', '#c23852', '#56626f',
                 '#8a885f', '#76accd', '#9c9e2d', '#975e5d', '#c86c9e',
                 // Gökyüzü
                 '#70a3ff', '#e5939e', '#c790f1', '#db5600', '#f91f55',
                 '#04b9ce', '#5a58a1', '#b09bc6', '#006eee', '#df9b3b',
                 // Gri Kale
                 '#bc005c', '#4752bd', '#516a2d', '#975578', '#8a7700',
                 '#326b6c', '#bf6a5b', '#505c87', '#c42a10', '#0d9f4e',
                 // Kusursuz ödülü: altın (metalik çizilir, cizim.js)
                 '#b58c0c'];

const ALTIN_RENK = 101;          // RENKLER içindeki yeri
const RENK_ODUL_SAYISI = 100;    // level ödülü olan boyalar (1-100)
const KUSURSUZ_HEDEF = 110;      // 100 level + 10 meydan okuma, hepsi 3 yıldız

// Rengin yeri: yer 0'dan (TEMALAR sırası), sira o yerde 1-10. 0. boya hiçbir yere bağlı değildir.
function renkYeri(no) { return { yer: Math.floor((no - 1) / 10), sira: (no - 1) % 10 + 1 }; }

// Kare şekli ve yüzler herkese açık. Adları dil.js içinde (s_..., y_...).
const SEKILLER = ['kare', 'yuvarlak', 'ucgen'];
const YUZLER = ['klasik', 'iri', 'uykulu', 'tek', 'cilli', 'biyik'];

// Gözlük ödülleri, tek liste: "bolum" (düz level sırası, 1'den; 1-10 Liman) en az "yildiz" ile bitince açılır.
// "zor" yazılıysa o meydan okumanın bölümüdür. Adları dil.js içinde (g_...).
const GOZLUKLER = [
  { id: 'yuvarlak', bolum: 1, yildiz: 2 },
  { id: 'okuma', bolum: 2, yildiz: 2 },
  { id: 'kare', bolum: 3, yildiz: 2 },
  { id: 'kedi', bolum: 4, yildiz: 2 },
  { id: 'gunes', bolum: 5, yildiz: 2 },
  { id: 'kalp', bolum: 6, yildiz: 2 },
  { id: 'pilot', bolum: 7, yildiz: 2 },
  { id: 'yildiz', bolum: 8, yildiz: 2 },
  { id: 'yuzucu', bolum: 9, yildiz: 2 },
  { id: 'monokl', bolum: 10, yildiz: 2 },
  { id: 'ucBoyut', bolum: 3, yildiz: 3 },
  { id: 'panjur', bolum: 6, yildiz: 3 },
  { id: 'vizor', bolum: 10, yildiz: 3 },
  { id: 'disli', zor: 'donusYok', bolum: 1, yildiz: 3 },
  { id: 'korsan', zor: 'donusYok', bolum: 2, yildiz: 3 },
  { id: 'piksel', zor: 'donusYok', bolum: 3, yildiz: 3 },
  { id: 'prizma', zor: 'donusYok', bolum: 4, yildiz: 3 },
  { id: 'cicek', zor: 'donusYok', bolum: 5, yildiz: 3 },
  { id: 'simsek', zor: 'donusYok', bolum: 6, yildiz: 3 },
  { id: 'sapli', zor: 'donusYok', bolum: 7, yildiz: 3 },
  { id: 'kaynak', zor: 'donusYok', bolum: 8, yildiz: 3 },
  { id: 'dalgic', zor: 'donusYok', bolum: 9, yildiz: 3 },
  { id: 'maske', zor: 'donusYok', bolum: 10, yildiz: 3 },
  { id: 'altin', kusursuz: true }
];

// 3 yıldızlı level ve meydan okuma sayısı (en çok 110). Yıldızlardan hesaplanır.
function kusursuzSayisi(yildiz, zorYildiz) {
  let n = 0;
  for (let i = 0; i < RENK_ODUL_SAYISI; i++) if (yildiz && yildiz[i] === 3) n++;
  const zor = (zorYildiz && zorYildiz.donusYok) || {};
  for (let i = 0; i < KUSURSUZ_HEDEF - RENK_ODUL_SAYISI; i++) if (zor[i] === 3) n++;
  return n;
}
function kusursuzMu(yildiz, zorYildiz) { return kusursuzSayisi(yildiz, zorYildiz) === KUSURSUZ_HEDEF; }

function gozlukKazanildi(g, yildiz, zorYildiz) {
  if (g.kusursuz) return kusursuzMu(yildiz, zorYildiz);
  const tablo = g.zor ? (zorYildiz && zorYildiz[g.zor]) || {} : yildiz;
  return (tablo[g.bolum - 1] || 0) >= g.yildiz;
}

// Renkler gibi: saklanmaz, yıldızlardan hesaplanır. 'yok' hep açıktır.
function acikGozlukler(yildiz, zorYildiz) {
  return ['yok'].concat(GOZLUKLER.filter(function (g) { return gozlukKazanildi(g, yildiz, zorYildiz); })
    .map(function (g) { return g.id; }));
}

// "Karıştır": yalnız açık olanlardan rastgele bir takım. rastgele: 0..1 veren işlev.
function rastgeleTakim(kayit, rastgele) {
  const sec = function (liste) { return liste[Math.floor(rastgele() * liste.length)]; };
  return {
    renk: sec(acikRenkler(kayit.yildiz, kayit.zor)), sekil: sec(SEKILLER), yuzTipi: sec(YUZLER),
    gozluk: sec(acikGozlukler(kayit.yildiz, kayit.zor))
  };
}

function yildizHesapla(hamle, hedef) {
  if (hamle <= hedef) return 3;
  if (hamle <= Math.ceil(hedef * 1.5)) return 2;
  return 1;
}

// Açık renkler ayrıca saklanmaz, yıldızlardan hesaplanır: böylece hiç kaybolmaz.
// zorYildiz verilmezse altın boya açık sayılmaz (Challenge yıldızları bilinmiyor).
function acikRenkler(yildiz, zorYildiz) {
  const acik = [0];
  for (let i = 0; i < RENK_ODUL_SAYISI; i++) {
    if (yildiz[i] === 3) acik.push(i + 1);
  }
  if (kusursuzMu(yildiz, zorYildiz)) acik.push(ALTIN_RENK);
  return acik;
}

// 'sende': renk kazanılmış. 'kacti': hamle hedefi aşıldı. 'acik': hâlâ kazanılabilir.
function odulDurumu(yildiz, sira, hamle, hedef) {
  if (yildiz[sira] === 3) return 'sende';
  return hamle > hedef ? 'kacti' : 'acik';
}
