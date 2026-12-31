// Başarımlar. Ekran (DOM) yok; test.html bunları tek başına dener.
// Adları ve koşulları dil.js içinde: basarim_<id>, basarimKosul_<id>.
//
// Yıldızlardan hesaplanabilen başarım saklanmaz (eski oyuncu hemen alır). Gerisi kayit.basarim altında:
//   temiz: geri al ve Baştan kullanmadan 3 yıldızla bitirilen leveller { sira: true }
//   sade:  küresi olup İleri Görüş kullanmadan bitirilen leveller { sira: true }
//   tam:   zor bir level tam en az hamleyle bitirildi
//   kare:  bitirişlerde boyanan toplam kare
//   gorulen: oyuncuya duyurulmuş başarımlar { id: true } (yeni bildirimi bir kez çıksın diye)
// Kullanım: kayıt okununca basarimEsitle(kayit) (eskiler sessizce sayılır), her bitişte basarimOlay(kayit, olay).

const BASARIM_LEVEL_SAYISI = 100;
const BASARIM_ZOR_SAYISI = 10;
const BASARIM_KARE_SINIRI = 1000000;
const TEMIZ_ILK_LEVEL = 4;  // bölümün 5. levelinden itibaren (0'dan sayılır)
const TAM_EN_AZ = 15;
// Bölüm sırasıyla yerler; simgeleri temalar.js'teki eşya çizimleridir.
const BASARIM_YER_SIMGELERI = ['capa', 'agac', 'kaktus', 'ay', 'kovan', 'balik', 'lolipop', 'kazma', 'balon', 'kule'];

// yildiz: kayit.yildiz (düz sıra -> 0..3)
function basarimBolumleri(yildiz) {
  const bolumler = [];
  for (let yer = 0; yer < 10; yer++) {
    let biten = 0, toplam = 0;
    for (let l = 0; l < 10; l++) {
      const y = (yildiz && yildiz[yer * 10 + l]) || 0;
      if (y > 0) biten++;
      toplam += y;
    }
    bolumler.push({ biten: biten, toplam: toplam });
  }
  return bolumler;
}

function basarimSay(tablo, kosul) {
  return Object.keys(tablo || {}).filter(function (k) { return kosul(tablo[k]); }).length;
}

// Her başarım: kimlik, hedef, simge adı ve sayacı.
const BASARIMLAR = (function () {
  const liste = [];
  const ekle = function (id, hedef, simge, deger) { liste.push({ id: id, hedef: hedef, simge: simge, deger: deger }); };
  const bitti = function (y) { return y > 0; }, uc = function (y) { return y === 3; };
  ekle('ilk', 1, 'firca', function (k) { return basarimSay(k.yildiz, bitti); });
  [1, 10, 30].forEach(function (n) {
    ekle('temiz' + n, n, 'temiz', function (k, b) { return basarimSay(b.temiz, Boolean); });
  });
  ekle('sade10', 10, 'kure', function (k, b) { return basarimSay(b.sade, Boolean); });
  ekle('tam', 1, 'hedef', function (k, b) { return b.tam ? 1 : 0; });
  [10, 50, 100].forEach(function (n) {
    ekle('yildiz' + n, n, 'yildiz', function (k) { return basarimSay(k.yildiz, uc); });
  });
  BASARIM_YER_SIMGELERI.forEach(function (simge, yer) {
    ekle('yer' + (yer + 1), 10, simge, function (k) { return basarimBolumleri(k.yildiz)[yer].biten; });
  });
  ekle('otuz', 30, 'tac', function (k) {
    return Math.max.apply(null, basarimBolumleri(k.yildiz).map(function (y) { return y.toplam; }));
  });
  const zorBiten = function (k) { return basarimSay(k.zor && k.zor.donusYok, bitti); };
  ekle('zor1', 1, 'kilit', zorBiten);
  ekle('zor10', BASARIM_ZOR_SAYISI, 'kupa', zorBiten);
  [1000, 10000].forEach(function (n) {
    ekle('kare' + n, n, 'kova', function (k, b) { return b.kare || 0; });
  });
  // Büyük ödül: 100 level + 10 meydan okuma, hepsi 3 yıldız (dolap.js). Listede altın damga.
  ekle('kusursuz', KUSURSUZ_HEDEF, 'kusursuz', function (k) { return kusursuzSayisi(k.yildiz, k.zor); });
  return liste;
})();

// Bozuk ya da eksik kaydı onarır: her zaman eksiksiz, yeni bir nesne döner.
function basarimDuzelt(ham) {
  const eski = ham && typeof ham === 'object' ? ham : {};
  const levelTablosu = function (t) {
    const yeni = {};
    if (t && typeof t === 'object') {
      for (let i = 0; i < BASARIM_LEVEL_SAYISI; i++) if (t[i] === true) yeni[i] = true;
    }
    return yeni;
  };
  const gorulen = {};
  if (eski.gorulen && typeof eski.gorulen === 'object') {
    BASARIMLAR.forEach(function (a) { if (eski.gorulen[a.id] === true) gorulen[a.id] = true; });
  }
  return {
    temiz: levelTablosu(eski.temiz),
    sade: levelTablosu(eski.sade),
    tam: eski.tam === true,
    kare: Number.isFinite(eski.kare) ? Math.min(BASARIM_KARE_SINIRI, Math.max(0, Math.round(eski.kare))) : 0,
    gorulen: gorulen
  };
}

// Ekran için: [{id, simge, deger, hedef, acik}]. Kaydı değiştirmez.
function basarimDurumu(kayit) {
  const b = basarimDuzelt(kayit && kayit.basarim);
  return BASARIMLAR.map(function (a) {
    const deger = Math.min(a.hedef, a.deger(kayit || {}, b));
    return { id: a.id, simge: a.simge, deger: deger, hedef: a.hedef, acik: deger >= a.hedef };
  });
}

// Açık olup henüz duyurulmamışları duyurulmuş sayar ve kimliklerini döner.
function basarimEsitle(kayit) {
  kayit.basarim = basarimDuzelt(kayit.basarim);
  const yeni = basarimDurumu(kayit)
    .filter(function (a) { return a.acik && !kayit.basarim.gorulen[a.id]; })
    .map(function (a) { return a.id; });
  yeni.forEach(function (id) { kayit.basarim.gorulen[id] = true; });
  return yeni;
}

// Bir bitiş olayı: sayaçları işler, yeni açılan kimlikleri döner. Yıldız kayda önce ya da sonra yazılmış
// olabilir diye bu bitişin yıldızı burada da (yalnız yükselterek) yazılır.
// olay: { tur: 'bitis', mod: 'normal' | 'zor', sira (0'dan), hamle, enAz, yildiz, geriAldi, basaAldi,
//         ipucu (İleri Görüş kullanıldı), kureli (levelde küre var), yeniKare (bu oyunda boyanan kare) }
function basarimOlay(kayit, olay) {
  if (!olay || olay.tur !== 'bitis' || (olay.mod !== 'normal' && olay.mod !== 'zor')) return [];
  const b = kayit.basarim = basarimDuzelt(kayit.basarim);
  const zor = olay.mod === 'zor';
  const sinir = zor ? BASARIM_ZOR_SAYISI : BASARIM_LEVEL_SAYISI;
  if (!Number.isInteger(olay.sira) || olay.sira < 0 || olay.sira >= sinir) return [];
  if (olay.yildiz > 0) {
    if (zor) { kayit.zor = kayit.zor || {}; kayit.zor.donusYok = kayit.zor.donusYok || {}; }
    const tablo = zor ? kayit.zor.donusYok : (kayit.yildiz = kayit.yildiz || {});
    tablo[olay.sira] = Math.max(tablo[olay.sira] || 0, Math.min(3, olay.yildiz));
  }
  if (olay.yeniKare > 0) b.kare = Math.min(BASARIM_KARE_SINIRI, b.kare + Math.round(olay.yeniKare));
  if (!zor) {
    if (olay.yildiz === 3 && !olay.geriAldi && !olay.basaAldi && olay.sira % 10 >= TEMIZ_ILK_LEVEL) b.temiz[olay.sira] = true;
    const kureli = olay.kureli !== undefined ? olay.kureli
      : typeof LEVELLER !== 'undefined' && !!(LEVELLER[olay.sira] && (LEVELLER[olay.sira].kureler || []).length);
    if (kureli && !olay.ipucu) b.sade[olay.sira] = true;
    if (olay.enAz >= TAM_EN_AZ && olay.hamle <= olay.enAz) b.tam = true;
  }
  return basarimEsitle(kayit);
}
