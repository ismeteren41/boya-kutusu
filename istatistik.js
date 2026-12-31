// Level başına sayılar: yenilgi, baştan, geri alma, bitirme. Ekran (DOM) yok; test.html dener.
// kayit.istatistik: { normal: { sira: sayılar }, zor: { donusYok: { sira: sayılar } } }. Hiç sayısı olmayan level tutulmaz.

const ISTATISTIK_ALANLARI = ['yenilgi', 'bastan', 'geri', 'bitirme'];
const ISTATISTIK_SINIRI = 99999;

function istatistikBos() { return { yenilgi: 0, bastan: 0, geri: 0, bitirme: 0 }; }

// Bozuk ya da eski kayıt: her zaman eksiksiz, yeni bir nesne döner.
function istatistikDuzelt(ham) {
  const eski = ham && typeof ham === 'object' ? ham : {};
  const tablo = function (t, adet) {
    const yeni = {};
    if (!t || typeof t !== 'object') return yeni;
    for (let i = 0; i < adet; i++) {
      if (!t[i] || typeof t[i] !== 'object') continue;
      const s = istatistikBos();
      let dolu = false;
      ISTATISTIK_ALANLARI.forEach(function (a) {
        if (!Number.isFinite(t[i][a])) return;
        s[a] = Math.min(ISTATISTIK_SINIRI, Math.max(0, Math.round(t[i][a])));
        if (s[a]) dolu = true;
      });
      if (dolu) yeni[i] = s;
    }
    return yeni;
  };
  const yeni = { normal: tablo(eski.normal, LEVELLER.length), zor: {} };
  const zor = eski.zor && typeof eski.zor === 'object' ? eski.zor : {};
  ZOR_TURLERI.forEach(function (tur) { yeni.zor[tur.id] = tablo(zor[tur.id], tur.bolumler.length); });
  return yeni;
}

// mod: 'zor' ise meydan okuma (turId), yoksa ana leveller.
function istatistikTablosu(ist, mod, turId) { return mod === 'zor' ? ist.zor[turId] : ist.normal; }

function istatistikEkle(ist, mod, turId, sira, alan) {
  const tablo = istatistikTablosu(ist, mod, turId);
  const s = tablo[sira] || (tablo[sira] = istatistikBos());
  s[alan] = Math.min(ISTATISTIK_SINIRI, s[alan] + 1);
}

function istatistikOku(ist, mod, turId, sira) {
  return Object.assign(istatistikBos(), istatistikTablosu(ist, mod, turId)[sira]);
}

function istatistikTopla(liste) {
  const t = istatistikBos();
  liste.forEach(function (s) { ISTATISTIK_ALANLARI.forEach(function (a) { t[a] += s[a]; }); });
  return t;
}

function istatistikToplam(ist) {
  const hepsi = Object.values(ist.normal);
  Object.values(ist.zor).forEach(function (t) { hepsi.push.apply(hepsi, Object.values(t)); });
  return istatistikTopla(hepsi);
}

// Deneme yenilgi mi? Normalde 3 yıldız hakkı bitince, meydan okumada sıkışınca.
function yenilgiMi(zor, hamle, sinir, bitti, sikisti) {
  return zor ? sikisti : ucYildizKacti(hamle, sinir, bitti);
}
