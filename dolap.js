// Renk ödülleri. Ekran (DOM) yok; test.html bunları tek başına dener.

// Sıra önemli: 0 baştan sende; düz sırada n. leveli 3 yıldızla bitirmek n. rengi açar
// (1-10 Liman, 11-20 Orman). Adları dil.js içinde (renk0 ... renk20). Eski sıralar değişmez.
const RENKLER = ['#d62f3a', '#1565c0', '#3f8f1f', '#f57c00', '#8438b8', '#d69c00',
                 '#10b5ad', '#f472b6', '#96592c', '#58adf2', '#8faf14',
                 // Orman
                 '#a83560', '#256b47', '#b6490a', '#3b46ea', '#b6947a',
                 '#ed787f', '#8d8b3e', '#0b6b95', '#f6450b', '#7f8f98'];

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
  { id: 'piksel', zor: 'donusYok', bolum: 3, yildiz: 3 }
];

function gozlukKazanildi(g, yildiz, zorYildiz) {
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
    renk: sec(acikRenkler(kayit.yildiz)), sekil: sec(SEKILLER), yuzTipi: sec(YUZLER),
    gozluk: sec(acikGozlukler(kayit.yildiz, kayit.zor))
  };
}

function yildizHesapla(hamle, hedef) {
  if (hamle <= hedef) return 3;
  if (hamle <= Math.ceil(hedef * 1.5)) return 2;
  return 1;
}

// Açık renkler ayrıca saklanmaz, yıldızlardan hesaplanır: böylece hiç kaybolmaz.
function acikRenkler(yildiz) {
  const acik = [0];
  for (let i = 0; i < RENKLER.length - 1; i++) {
    if (yildiz[i] === 3) acik.push(i + 1);
  }
  return acik;
}

// 'sende': renk kazanılmış. 'kacti': hamle hedefi aşıldı. 'acik': hâlâ kazanılabilir.
function odulDurumu(yildiz, sira, hamle, hedef) {
  if (yildiz[sira] === 3) return 'sende';
  return hamle > hedef ? 'kacti' : 'acik';
}
