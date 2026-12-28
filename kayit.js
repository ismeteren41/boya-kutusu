// Kayıt: okuma, onarma ve yazma. Eski ya da bozuk kayıt oyunu asla bozmamalı.

const KAYIT_ADI = 'boyakutusu';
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
  for (let i = 0; i < 10; i++) {
    const adet = sayi(yildizlar[i], 0, 3, 0);
    if (adet) yeni.yildiz[i] = adet;
  }
  yeni.son = sayi(eski.son, 0, 9, 0);
  yeni.basladi = eski.basladi === true || yeni.son > 0 || Object.keys(yeni.yildiz).length > 0;
  yeni.ogretici = eski.ogretici === true;
  yeni.kureGoruldu = eski.kureGoruldu === true; // ilk küre mesajı bir kez gösterilir
  yeni.sayacGoruldu = eski.sayacGoruldu === true; // boya sayacı da bir kez anlatılır
  yeni.titresim = eski.titresim !== false; // eski kayıtta yok: açık gelir
  yeni.dil = eski.dil === 'tr' || eski.dil === 'en' ? eski.dil : null;
  yeni.renk = acikRenkler(yeni.yildiz).includes(eski.renk) ? eski.renk : 0;
  ['muzik', 'efekt'].forEach(function (ad) {
    // Eski kayıtta yalnız true/false vardı: false olan sessiz gelir.
    const duzey = sayi(eski[ad + 'Duzeyi'], 0, 100, eski[ad] === false ? 0 : SES_VARSAYILAN[ad]);
    yeni[ad + 'Duzeyi'] = duzey;
    yeni[ad + 'Onceki'] = sayi(eski[ad + 'Onceki'], 1, 100, duzey || SES_VARSAYILAN[ad]);
    yeni[ad] = duzey > 0;
  });
  return yeni;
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
  try {
    return kayitDuzelt(JSON.parse(localStorage.getItem(KAYIT_ADI)));
  } catch (hata) {
    return kayitDuzelt(null);
  }
}

function kayitYaz() {
  try {
    localStorage.setItem(KAYIT_ADI, JSON.stringify(kayit));
  } catch (hata) { /* kaydedilemezse oyun devam eder */ }
}
