// Renk ödülleri. Ekran (DOM) yok; test.html bunları tek başına dener.

// Sıra önemli: 0 baştan sende; n. bölümü 3 yıldızla bitirmek n. rengi açar.
// Adları dil.js içinde (renk0 ... renk10).
const RENKLER = ['#d62f3a', '#1565c0', '#3f8f1f', '#f57c00', '#8438b8', '#d69c00',
                 '#10b5ad', '#f472b6', '#96592c', '#58adf2', '#8faf14'];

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
