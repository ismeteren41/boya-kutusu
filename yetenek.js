// İleri Görüş yeteneğinin ekran tarafı: düğme, arama, ipucu oku ve mesaj satırı.
// Kurallar kurallar.js içinde, arama ipucu.js içinde.

const PARCA_SURESI = 8; // bir ekran karesinde aramaya ayrılan süre (ms)

let arama = null;   // süren arama: { kare } — tahta değişirse atılır
let ipucu = null;   // gösterilen ipucu: { yol, yon, hamle }
let kureMesaji = false; // ilk küre tanıtımı bu bölümde gösteriliyor mu

// Tahta her değiştiğinde çağrılır: eski ipucu ve yarım arama geçersizdir.
function ipucuSil() {
  if (arama) cancelAnimationFrame(arama.kare);
  arama = null;
  ipucu = null;
}

function yetenekBas() {
  if (ekran !== 'oyun' || arama || animasyon || Kutlama.suruyor() || !$('bitisPaneli').hidden) return;
  if (ipucu) return; // aynı tahtada ikinci küre boşa gitmesin
  if (mod === 'ogretici' && Ogretici.bitti()) return;
  const hal = yetenekHali(bolum, durum);
  if (hal !== 'hazir') {
    if (hal !== 'gizli') Ses.cal('engel');
    return;
  }
  const adim = ipucuAramasi(bolum, durum.konum, durum.boyali, durum.hamle % 2);
  const bu = arama = { kare: 0 };
  Ses.cal('tik');
  const surdur = function () {
    if (arama !== bu) return; // bu arada hamle, geri al ya da bölüm değişimi oldu
    const sonuc = adim(PARCA_SURESI);
    if (!sonuc) { bu.kare = requestAnimationFrame(surdur); return; }
    arama = null;
    ipucuGoster(sonuc);
  };
  bu.kare = requestAnimationFrame(surdur);
  guncelle();
}

// Hak ancak sonuç ekrana gelince harcanır; yarıda kesilen arama hakkı yemez.
function ipucuGoster(sonuc) {
  if (!sonuc.yon || !yetenekKullan(bolum, durum)) { guncelle(); return; }
  deneme.ipucu = true;
  const kayma_ = kaydir(bolum, durum.konum, sonuc.yon, null, durum.boyali, durum.hamle % 2);
  ipucu = {
    hamle: sonuc.hamle,
    yon: sonuc.yon,
    yol: [durum.konum].concat(kayma_.gecilen),
    adimlar: kayma_.adimlar
  };
  bakis = sonuc.yon;
  Ses.cal('kure');
  kupYuzu.girdi = performance.now();
  guncelle();
  if (mod === 'ogretici') Ogretici.ipucuGeldi();
}

function yetenekCiz() {
  const dugme = $('yetenekDugmesi');
  const hal = arama ? 'dusunuyor' : yetenekHali(bolum, durum);
  if (dugme.hidden !== (hal === 'gizli')) dugme.hidden = hal === 'gizli';
  if (hal === 'gizli') return;
  const kalan = kullanimSayisi(durum);
  const anahtar = hal === 'yok' ? (durum.kureler.length ? 'yetenekObur' : 'yetenekYok')
    : hal === 'hazir' && ipucu ? 'yetenekAcik'
      : { hazir: 'yetenekHazir', dusunuyor: 'yetenekDusunuyor', kullanildi: 'yetenekBitti' }[hal];
  const yazi = metin(anahtar);
  if ($('yetenekHali').textContent !== yazi) $('yetenekHali').textContent = yazi;
  yaz($('yetenekSayi'), String(kalan));
  nitelik(dugme, 'data-hal', hal);
  const kapali = hal !== 'hazir' || ipucu !== null;
  if (dugme.disabled !== kapali) dugme.disabled = kapali;
}

// Mesaj satırı: ipucu, yoksa sayaç ya da küre tanıtımı, yoksa kısa yardım.
function mesajCiz() {
  let yazi = '', onemli = true;
  if (mod !== 'ogretici' && sayimSorusu) { // oyuncu istatistik şeridine dokundu
    satirYaz(sayimCumlesi(), true);
    return;
  }
  if (mod !== 'ogretici' && odulSorusu) { // oyuncu ödül rozetine dokundu
    satirYaz(odulCumlesi(), true);
    return;
  }
  if (mod === 'zor') {
    const sikisti = !animasyon && sikistiMi();
    satirYaz(sikisti ? metin('zorSikisti') : durum.hamle === 0 ? metin('zorIpucu') : '', sikisti);
    return;
  }
  // İki tanıtım aynı bölüme düşerse sırayla: önce sayaç, sonra küre.
  const sayacSirasi = mod === 'bolum' && sayacMesaji && durum.hamle < 3 && !durum.kureler.length;
  if (ipucu) {
    const ucYildiz = mod !== 'bolum' ||
      ucYildizMumkun(durum.hamle, ipucu.hamle, sonSinir(bolum, hedef));
    yazi = metin('yon_' + ipucu.yon) + ' ' +
      metin(ucYildiz ? 'ipucuIyi' : 'ipucuGec', { n: ipucu.hamle });
  } else if (sayacSirasi) {
    yazi = metin('sayacIlk');
  } else if (mod === 'bolum' && kureMesaji && !durum.kullanilan) {
    yazi = metin(durum.kureler.length ? 'kureAlindi' : 'kureIlk');
  } else {
    onemli = false;
    if (mod === 'bolum' && durum.hamle === 0 && yerSirasi(sira) < 2) yazi = metin('ipucu');
  }
  satirYaz(yazi, onemli);
}

function satirYaz(yazi, onemli) {
  const satir = $('mesaj');
  satir.classList.toggle('onemli', onemli);
  yaz(satir, yazi);
}

$('yetenekDugmesi').addEventListener('click', function () { yetenekBas(); $('sahne').focus(); });
