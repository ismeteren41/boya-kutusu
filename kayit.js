// Kayıt: okuma, onarma ve yazma. Eski ya da bozuk kayıt oyunu asla bozmamalı.

const KAYIT_ADI = 'boyakutusu';
const TEMALAR_SAYISI = 10; // hikâye kartı olan yer sayısı (temalar.js)
const SES_VARSAYILAN = { muzik: 60, efekt: 100 };

// Ne gelirse gelsin (boş, yarım, bozuk) eksiksiz bir kayıt döndürür.
// Her alan ayrı onarılır ki bir bozukluk öteki bilgileri silmesin.
function kayitDuzelt(ham) {
  const eski = ham && typeof ham === 'object' ? ham : {};
  const sayi = function (deger, enAz, enCok, yoksa) {
    return Number.isFinite(deger) ? Math.min(enCok, Math.max(enAz, Math.round(deger))) : yoksa;
  };
  const yeni = { yildiz: {} };
  const yildizlar = eski.yildiz && typeof eski.yildiz === 'object' ? eski.yildiz : {};
  for (let i = 0; i < LEVELLER.length; i++) {
    const adet = sayi(yildizlar[i], 0, 3, 0);
    if (adet) yeni.yildiz[i] = adet;
  }
  // Meydan okuma yıldızları ayrı durur; normal bölümlere karışmaz.
  yeni.zor = {};
  const zorlar = eski.zor && typeof eski.zor === 'object' ? eski.zor : {};
  ZOR_TURLERI.forEach(function (tur) {
    const liste = zorlar[tur.id] && typeof zorlar[tur.id] === 'object' ? zorlar[tur.id] : {};
    yeni.zor[tur.id] = {};
    tur.bolumler.forEach(function (_, i) {
      const adet = sayi(liste[i], 0, 3, 0);
      if (adet) yeni.zor[tur.id][i] = adet;
    });
  });
  const son = sayi(eski.son, 0, LEVELLER.length - 1, 0);
  yeni.son = Math.min(son, acikBolumSayisi(yeni.yildiz, LEVELLER.length) - 1); // kilitli levelde kalınmaz
  yeni.basladi = eski.basladi === true || son > 0 || Object.keys(yeni.yildiz).length > 0;
  yeni.ogretici = eski.ogretici === true;
  // Görülen hikâye kartları, bölüm (0'dan) başına: açılış ve kapanış.
  const kartlar = function (ham) {
    const gorulen = {};
    if (ham && typeof ham === 'object') {
      for (let i = 0; i < TEMALAR_SAYISI; i++) if (ham[i] === true) gorulen[i] = true;
    }
    return gorulen;
  };
  // Eski kayıtta kartlar level başınaydı ('hikaye'): yalnız ilk levelinki Liman açılışı sayılır.
  // Orman'ın açılışı, eskiden 2. levelde görülmüş olsa da, bir kez gösterilir.
  yeni.acilis = eski.acilis === undefined ? kartlar({ 0: !!(eski.hikaye && eski.hikaye[0] === true) }) : kartlar(eski.acilis);
  yeni.kapanis = kartlar(eski.kapanis);
  // Görülen bilgi kartları (bölüm yenilikleri), adıyla. Hikâyeyi önceden görmüş oyuncu da bir kez görür.
  yeni.yenilik = {};
  if (eski.yenilik && typeof eski.yenilik === 'object') {
    Object.keys(eski.yenilik).forEach(function (ad) { if (eski.yenilik[ad] === true) yeni.yenilik[ad] = true; });
  }
  yeni.kureGoruldu = eski.kureGoruldu === true; // ilk küre mesajı bir kez gösterilir
  yeni.sayacGoruldu = eski.sayacGoruldu === true; // boya sayacı da bir kez anlatılır
  yeni.titresim = eski.titresim !== false; // eski kayıtta yok: açık gelir
  yeni.zorGoruldu = eski.zorGoruldu === true; // meydan okuma açıklaması bir kez
  yeni.desen = eski.desen === true; // renk körü desteği: varsayılan kapalı
  yeni.animasyon = eski.animasyon !== false; // eski kayıtta yok: açık gelir
  yeni.istatistik = istatistikDuzelt(eski.istatistik);
  // Altın kutlama son hâline kadar görüldü mü (yalnız hak edildiyse anlamlı).
  yeni.altinGoruldu = eski.altinGoruldu === true && kusursuzMu(yeni.yildiz, yeni.zor);
  yeni.dil = typeof eski.dil === 'string' && Object.prototype.hasOwnProperty.call(DIL_ADLARI, eski.dil) ? eski.dil : null;
  yeni.sekil = SEKILLER.includes(eski.sekil) ? eski.sekil : SEKILLER[0];
  yeni.yuzTipi = YUZLER.includes(eski.yuzTipi) ? eski.yuzTipi : YUZLER[0];
  yeni.gozluk = acikGozlukler(yeni.yildiz, yeni.zor).includes(eski.gozluk) ? eski.gozluk : 'yok';
  yeni.renk = acikRenkler(yeni.yildiz, yeni.zor).includes(eski.renk) ? eski.renk : 0;
  ['muzik', 'efekt'].forEach(function (ad) {
    // Eski kayıtta yalnız true/false vardı: false olan sessiz gelir.
    const duzey = sayi(eski[ad + 'Duzeyi'], 0, 100, eski[ad] === false ? 0 : SES_VARSAYILAN[ad]);
    yeni[ad + 'Duzeyi'] = duzey;
    yeni[ad + 'Onceki'] = sayi(eski[ad + 'Onceki'], 1, 100, duzey || SES_VARSAYILAN[ad]);
    yeni[ad] = duzey > 0;
  });
  yeni.basarim = basarimDuzelt(eski.basarim);
  return yeni;
}

// "İlerlemeyi sıfırla": yalnız tercihler (dil, ses, titreşim, desen, animasyon) kalır.
function kayitSifirla(eski) {
  const kalan = {};
  ['dil', 'muzikDuzeyi', 'muzikOnceki', 'efektDuzeyi', 'efektOnceki', 'titresim', 'desen', 'animasyon'].forEach(function (ad) {
    kalan[ad] = eski[ad];
  });
  return kayitDuzelt(kalan);
}

// Kaydırıcıdan gelen düzey. "kalici": parmak bırakıldı; M/E bu düzeye döner.
function sesAyarla(kayit, ad, duzey, kalici) {
  kayit[ad + 'Duzeyi'] = duzey;
  kayit[ad] = duzey > 0;
  if (kalici && duzey > 0) kayit[ad + 'Onceki'] = duzey;
}

// M ve E tuşları: kapatır, tekrar basınca önceki düzeye döner.
function sesAcKapa(kayit, ad) {
  const duzey = kayit[ad + 'Duzeyi'];
  if (duzey > 0) kayit[ad + 'Onceki'] = duzey;
  sesAyarla(kayit, ad, duzey > 0 ? 0 : kayit[ad + 'Onceki'], false);
}

// localStorage bazı tarayıcılarda kapalıdır; oyun yine de çalışmalı.
function kayitOku() {
  let okunan;
  try {
    okunan = kayitDuzelt(JSON.parse(localStorage.getItem(KAYIT_ADI)));
  } catch (hata) {
    okunan = kayitDuzelt(null);
  }
  basarimEsitle(okunan); // eskiden hak edilenler sessizce sayılır
  return okunan;
}

function kayitYaz() {
  try {
    localStorage.setItem(KAYIT_ADI, JSON.stringify(kayit));
  } catch (hata) { /* kaydedilemezse oyun devam eder */ }
}
