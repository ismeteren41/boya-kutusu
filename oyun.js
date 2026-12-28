// Ekran tarafı: çizim, tuşlar, dokunma ve kayıt. Kurallar kurallar.js içinde.

// Hareketin temposu (milisaniye): acele ettirmesin diye sakin tutuldu.
const DINLENME_SURESI = 130; // kare durduktan sonra hamle alınmayan süre
const KARE_SURESI = 55;      // bir karelik yol
const EN_KISA_KAYMA = 150;
const EN_UZUN_KAYMA = 480;
const EZILME_SURESI = 120;   // duvara konunca hafif yaylanma
const TUSLAR = {
  arrowright: 'sag', arrowleft: 'sol', arrowup: 'yukari', arrowdown: 'asagi',
  d: 'sag', a: 'sol', w: 'yukari', s: 'asagi'
};

const $ = function (id) { return document.getElementById(id); };
const tuval = $('tuval');
const cizici = tuval.getContext('2d');
const azHareket = window.matchMedia('(prefers-reduced-motion: reduce)');

let mod = 'bolum';     // 'bolum' ya da 'ogretici'
let sira = 0;          // kaçıncı bölümdeyiz (0'dan başlar)
let bolum = null;      // okunmuş harita
let hedef = 0;         // en az hamle sayısı
let durum;             // karenin yeri, boyalı kareler, hamle sayısı
let animasyon = null;  // kare kayarken dolu
let ezilme = null;     // kare duvara konunca kısa süre dolu
let dinlenmeBitis = 0; // bu ana kadar hamle alınmaz
let kareBoyu = 40;     // bir ızgara karesinin ekrandaki boyu
let bakis = 'asagi';   // karenin gözleri bu yöne bakar
let sonuc3 = null;     // bitiş panelinde gösterilen sonuç
let hazirTahta = null; // tahtanın önceden çizilmiş katmanları
let patlama = null;    // küre alınınca kısa halka
let gorunenHak = 0;    // ekranda görünen hamle hakkı: artınca "+1" uçar
let dolumBitis = null; // sayaç dolunca kısa süre tam görünür
let sayacMesaji = false; // boya sayacı bu bölümde anlatılıyor mu
let gozKapali = false;
const kayit = kayitOku();

// Bir haritayı tahtaya koyar (bölüm de alıştırma adımı da buradan geçer).
function tahtaAc(tanim, yeniMod) {
  mod = yeniMod;
  bolum = kureKoy(bolumOku(tanim.harita), tanim.kureler);
  hedef = tanim.enAz;
  document.querySelector('#ekran-oyun').dataset.mod = mod;
  bastanBasla();
  boyutla();
}

function bolumAc(yeniSira) {
  sira = yeniSira;
  kayit.son = sira;
  kayit.basladi = true;
  kayitYaz();
  // Küreyle ilk karşılaşmada bir kez, oyunu durdurmadan tanıtılır.
  kureMesaji = BOLUMLER[sira].kureler !== undefined && !kayit.kureGoruldu;
  if (kureMesaji) kayit.kureGoruldu = true;
  // Sayacı olan ilk bölümde o da bir kez anlatılır.
  sayacMesaji = !kayit.sayacGoruldu &&
    boyaHakki(bolumOku(BOLUMLER[sira].harita).zemin.length) > 0;
  if (sayacMesaji) kayit.sayacGoruldu = true;
  kayitYaz();
  tahtaAc(BOLUMLER[sira], 'bolum');
}

// Titreşim yalnız parmakla oynanan ve destekleyen cihazda; iPhone tarayıcısında yoktur.
function titresimVar() {
  return dokunmatik && typeof navigator.vibrate === 'function';
}
let dokunuldu = false; // tarayıcı, kullanıcı dokunmadan titreşimi engeller ve uyarı yazar
function titret(desen) {
  if (dokunuldu && titresimVar() && kayit.titresim && !document.hidden) navigator.vibrate(desen);
}

function bastanBasla() {
  animasyonuKes();
  durum = durumOlustur(bolum);
  bakis = 'asagi';
  patlama = null;
  gorunenHak = 0;
  $('bitisPaneli').hidden = true;
  guncelle();
}

function yenidenBaslat() {
  bastanBasla();
  Ses.cal('bastan');
  if (mod === 'ogretici') Ogretici.geriAlindi();
}

function geriAlHamle() {
  animasyonuKes();
  if (!geriAl(durum)) { guncelle(); return; }
  patlama = null;
  Ses.cal('geriAl');
  $('bitisPaneli').hidden = true;
  gorunenHak = boyaHakki(durum.boyali.size); // geri alışta "+1" uçmaz
  guncelle();
  if (mod === 'ogretici') Ogretici.geriAlindi();
}

// Geri al, baştan ve bölüm değişimi: bekleyen kare, ses ve kilit kalmasın.
function animasyonuKes() {
  if (animasyon) cancelAnimationFrame(animasyon.kimlik);
  if (ezilme) cancelAnimationFrame(ezilme.kimlik);
  animasyon = null;
  ezilme = null;
  dinlenmeBitis = 0;
  Ses.kaymaKes();
  Ses.fanfarKes();
  Kutlama.iptal();
  titret(0);
  sayacTemizle();
  ipucuSil();
}

// Ekrandan çıkarken: yarım kalan kayma sessizce sonuna alınır. Bölüm o hamleyle
// bitmişse yıldız yine yazılır, yoksa kazanılan ödül kaybolurdu.
function oyundanAyril() {
  const kayiyordu = animasyon !== null;
  // Menüye gidip dönünce gösterilen ipucu dursun; yarım arama atılsın.
  const gosterilen = ipucu;
  Kutlama.atla(); // yarıda çıkılan kutlama son hâline alınır
  animasyonuKes();
  ipucu = gosterilen;
  guncelle();
  if (!kayiyordu) return;
  if (mod === 'bolum' && kazandiMi(bolum, durum)) bitir(true);
}

// Kayarken basılan tuş saklanmaz, yok sayılır: oyuncu kare durunca yeniden karar verir.
function oyna(yon) {
  if (!$('bitisPaneli').hidden || Kutlama.suruyor()) return;
  if (mod === 'ogretici' && Ogretici.bitti()) return;
  if (hamleKilitli(animasyon !== null, performance.now(), dinlenmeBitis)) return;

  const eskiKonum = durum.konum;
  const eskiBoya = new Set(durum.boyali);
  const sonuc = hamleYap(bolum, durum, yon);
  if (!sonuc) {
    Ses.cal('engel');
    if (mod === 'ogretici') Ogretici.engel();
    return;
  }
  animasyonuKes(); // önceki yaylanma bitmediyse bırak
  bakis = yon;
  // Yoldaki küreler: kare üstlerine gelene kadar tahtada görünür.
  const bekleyen = sonuc.aldigi.map(function (no) { return { no: no, i: sonuc.gecilen.indexOf(no) + 1 }; });

  if (azHareket.matches) {
    sonuc.gecilen.filter(function (no) { return !eskiBoya.has(no); })
      .forEach(function (_, i) { Ses.cal('plip', i, i * 0.04); });
    if (bekleyen.length) Ses.cal('kure');
    hamleBitti();
    return;
  }

  animasyon = {
    bekleyen: bekleyen,
    yol: [eskiKonum].concat(sonuc.gecilen),
    eskiBoya: eskiBoya,
    sure: kaymaSuresi(sonuc.gecilen.length, KARE_SURESI, EN_KISA_KAYMA, EN_UZUN_KAYMA),
    basla: performance.now(),
    ilerleme: 0,
    sesSirasi: 1,  // sesi henüz denetlenmemiş ilk kare
    yeniKare: 0,   // bu kaymada boyanan yeni kare sayısı
    kimlik: 0
  };
  Ses.cal('kayma', animasyon.sure / 1000);
  animasyon.kimlik = requestAnimationFrame(canlandir);
  guncelle();
}

function canlandir(simdi) {
  const oran = Math.max(0, Math.min(1, (simdi - animasyon.basla) / animasyon.sure));
  const yumusak = Math.sin(oran * Math.PI / 2); // sona doğru yavaşlayarak konar
  animasyon.ilerleme = yumusak * (animasyon.yol.length - 1); // kaç kare yol alındı
  boyaSesi();
  while (animasyon.bekleyen.length && animasyon.ilerleme >= animasyon.bekleyen[0].i - 0.4) {
    kureAlindi(animasyon.bekleyen.shift().no);
  }
  if (oran < 1) {
    guncelle();
    animasyon.kimlik = requestAnimationFrame(canlandir);
    return;
  }
  animasyon = null;
  hamleBitti();
}

function kureAlindi(no) {
  patlama = { no: no, basla: performance.now(), oran: 0 };
  Ses.cal('kure');
}

// Kare yeni bir yeri boyadıkça "plip"; boyalı yerden geçerken ses çıkmaz.
function boyaSesi() {
  let buKarede = 0;
  while (animasyon.sesSirasi <= Math.round(animasyon.ilerleme)) {
    if (!animasyon.eskiBoya.has(animasyon.yol[animasyon.sesSirasi])) {
      Ses.cal('plip', animasyon.yeniKare++, buKarede++ * 0.025);
    }
    animasyon.sesSirasi++;
  }
}

function hamleBitti() {
  dinlenmeBitis = performance.now() + DINLENME_SURESI;
  Ses.cal('inis');
  titret(12);
  if (!azHareket.matches) {
    ezilme = { basla: performance.now(), oran: 0, kimlik: 0 };
    ezilme.kimlik = requestAnimationFrame(yaylan);
  }
  guncelle();
  if (mod === 'ogretici') Ogretici.hamle();
  else if (kazandiMi(bolum, durum)) bitir();
}

function yaylan(simdi) {
  ezilme.oran = Math.max(0, Math.min(1, (simdi - ezilme.basla) / EZILME_SURESI));
  if (ezilme.oran < 1) ezilme.kimlik = requestAnimationFrame(yaylan);
  else ezilme = null;
  ciz(gorunenBoya());
}

function bitir(sessiz) {
  const sinir = sonSinir(bolum, hedef);
  const yildiz = yildizHesapla(durum.hamle, sinir);
  const onceki = kayit.yildiz[sira] || 0;
  kayit.yildiz[sira] = Math.max(yildiz, onceki);
  kayitYaz();
  // Kayıt yukarıda yazıldı: kutlama yarıda kalsa da ödül kaybolmaz.
  sonuc3 = { yildiz: yildiz, yeniRenk: yildiz === 3 && onceki < 3, hamle: durum.hamle, sinir: sinir };
  if (yildiz === 3 && !sessiz && !azHareket.matches) {
    // Üç vuruş, kutlamadaki yıldız anlarına denk gelir.
    titret([0, YILDIZ_ANLARI[0], 30, 350, 30, 350, 60]);
    kutla();
    return;
  }
  if (!sessiz) {
    if (yildiz === 3) titret([30, 90, 30, 90, 60]);
    if (yildiz === 3) Ses.cal('fanfar', 0, 0.1);
    else Ses.cal('bitis', yildiz, 0.15);
  }
  paneliAc(!sessiz, false);
}

// 3 yıldız: tahtadan taşan boya, düşen yıldızlar; sonra özet.
function kutla() {
  guncelle();
  sayacTemizle(); // uçan "+1" şenliğin önüne geçmesin
  Ses.cal('fanfar', 0, 0.05);
  const r = tuval.getBoundingClientRect(), yer = kareYeri();
  $('sahne').focus();
  Kutlama.basla({
    renk: RENKLER[kayit.renk], b: kareBoyu, tahta: r,
    x: r.left + (yer.x + 0.5) * kareBoyu, y: r.top + (yer.y + 0.5) * kareBoyu,
    sahne: $('sahne'),
    bitince: function (atlandi) {
      if (atlandi) { Ses.fanfarKes(); titret(0); }
      paneliAc(true, !atlandi);
    }
  });
}

function paneliAc(odakla_, canli) {
  bitisYaz();
  guncelle();
  // Kapak yalnız kutlama sonuna kadar izlendiyse açılırken gösterilir.
  $('bitisPaneli').classList.toggle('canli', canli);
  $('bitisPaneli').hidden = false;
  $('bitisPaneli').scrollTop = 0;
  if (odakla_) (sonuc3.yeniRenk ? $('kullanDugmesi') : $('sonrakiDugmesi')).focus({ preventScroll: true });
}

// Panel yazıları ayrı durur: dil ya da renk değişince yeniden yazılır.
function bitisYaz() {
  const yildiz = sonuc3.yildiz, odul = sira + 1, sinir = sonuc3.sinir;
  const sonBolum = sira === BOLUMLER.length - 1, uc = yildiz === 3;
  const hepsiAcik = acikRenkler(kayit.yildiz).length === RENKLER.length;
  $('bitisPaneli').dataset.yildiz = yildiz;
  $('bitisBaslik').textContent = metin(uc ? 'tamamUc' : 'tamam');
  // Yıldızlar yalnız değişince kurulur; dil değişince tekrar düşmesin.
  if ($('bitisYildiz').dataset.n !== String(yildiz) || $('bitisPaneli').hidden) {
    $('bitisYildiz').innerHTML = yildizSimgeleri(yildiz, 3);
    $('bitisYildiz').dataset.n = yildiz;
  }
  $('bitisYildiz').setAttribute('aria-label', metin('yildizEtiket', { n: yildiz }));
  $('kusursuz').textContent = metin('kusursuz');
  $('kusursuz').hidden = !(uc && sonuc3.hamle <= hedef);
  $('bitisYazi').textContent = metin('bitisYazi', { n: sonuc3.hamle });
  $('bitisEk').textContent = uc
    ? (sinir > sonuc3.hamle ? metin('artanHak', { n: sinir - sonuc3.hamle }) : metin('tamSinirda'))
    : metin('sinirAsildi', { n: sonuc3.hamle - sinir, h: sinir });
  const ozel = hepsiAcik && uc ? 'hepsiSende' : sonBolum ? 'sonTamam' : '';
  $('ozelSatir').hidden = !ozel;
  $('ozelSatir').textContent = ozel ? metin(ozel) : '';
  $('sonrakiDugmesi').textContent = metin(sonBolum ? 'basaDon' : 'sonraki');

  const kutu = $('odulKutusu');
  kutu.classList.toggle('kutlama', sonuc3.yeniRenk);
  $('yeniDugmeleri').hidden = !sonuc3.yeniRenk;
  $('boyaKutusuResmi').toggleAttribute('hidden', !sonuc3.yeniRenk); // SVG'de .hidden işlemez
  $('boyaKutusuResmi').style.setProperty('--renk', RENKLER[odul]);
  const sende = !sonuc3.yeniRenk && kayit.yildiz[sira] === 3;
  $('odulYazisi').textContent = sonuc3.yeniRenk ? metin('yeniRenk', { renk: renkAdi(odul) })
    : sende ? metin(uc ? 'renkSende' : 'ucYildizSende', { h: sinir })
      : metin('ucYildizIcin', { h: sinir, renk: renkAdi(odul) });
  $('odulRengi').innerHTML = sonuc3.yeniRenk || sende ? '' : damla(RENKLER[odul]);
  $('skorDugmesi').hidden = !(uc && paylasimVar());
  $('skorDugmesi').textContent = metin('skorPaylas');
  const takili = kayit.renk === odul;
  $('kullanDugmesi').textContent = metin(takili ? 'kullaniliyor' : 'hemenKullan');
  $('kullanDugmesi').disabled = takili;
}

// O anda ekranda görünmesi gereken boyalı kareler.
function gorunenBoya() {
  if (!animasyon) return durum.boyali;
  const boya = new Set(animasyon.eskiBoya);
  const kadar = Math.round(animasyon.ilerleme);
  for (let i = 0; i <= kadar; i++) boya.add(animasyon.yol[i]);
  return boya;
}

// Yazıları, çubuğu ve tuvali yeniler.
function guncelle() {
  const boya = gorunenBoya();
  // %100 yalnız her yer boyanınca yazsın diye aşağı yuvarlanır.
  const yuzde = Math.floor(100 * boya.size / bolum.zemin.length);
  const yazi = metin('hamleSade', { n: durum.hamle });
  if ($('hamleYazisi').textContent !== yazi) $('hamleYazisi').textContent = yazi;
  $('oyunBaslik').textContent = mod === 'bolum' ? metin('bolumNo', { n: sira + 1 }) : metin('nasil');
  $('yuzdeYazisi').textContent = metin('boyanan', { n: yuzde });
  sayacCiz(boya.size);
  $('geriAlDugmesi').disabled = durum.gecmis.length === 0;
  if (mod === 'bolum') odulCiz();
  yetenekCiz();
  mesajCiz();
  ciz(boya);
}

// "3 yıldız için kalan hamle" ve boya sayacı. Kayarken görünen boyaya göre dolar.
function sayacCiz(boyali) {
  const bitti = kazandiMi(bolum, durum);
  const kacti = ucYildizKacti(durum.hamle, sonSinir(bolum, hedef), bitti);
  const kalan = Math.max(0, anlikSinir(hedef, boyali) - durum.hamle);
  $('sayac').hidden = mod === 'ogretici' && hedef <= 3;
  $('sayac').classList.toggle('kacti', kacti);
  $('kalanSayi').textContent = kalan;
  $('kalanEtiket').textContent = metin(kacti ? 'kalanKacti' : 'kalanEtiket');
  const varHak = boyaHakki(bolum.zemin.length) > 0;
  $('kalanNot').textContent = !kacti && !bitti && kalan === 0 && varHak ? metin('barDolunca') : '';

  const olcek = $('boyaSayaci');
  olcek.hidden = !varHak;
  if (!varHak) return;
  const hak = boyaHakki(boyali);
  if (hak > gorunenHak) hakUcur();
  gorunenHak = hak;
  const dolu = dolumBitis ? SAYAC_KARE : sayacDolulugu(boyali);
  Array.from($('sayacHucreleri').children).forEach(function (hucre, i) {
    hucre.classList.toggle('dolu', i < dolu);
  });
  olcek.setAttribute('aria-valuenow', sayacDolulugu(boyali));
  olcek.setAttribute('aria-label', metin('sayacEtiket'));
}

// Sayaç doldu: "+1" sayaçtan kalan hamle sayısına uçar.
function hakUcur() {
  Ses.cal('hak');
  if (azHareket.matches) return;
  if (dolumBitis) clearTimeout(dolumBitis);
  dolumBitis = setTimeout(function () { dolumBitis = null; guncelle(); }, 380);
  const bas = $('sayacHucreleri').getBoundingClientRect(), son = $('kalanSayi').getBoundingClientRect();
  const ucan = document.createElement('span');
  ucan.className = 'ucanHak';
  ucan.textContent = '+1';
  ucan.style.left = (bas.left + bas.width / 2 - 16) + 'px';
  ucan.style.top = (bas.top - 8) + 'px';
  $('ekran-oyun').appendChild(ucan);
  const dx = son.left + son.width / 2 - (bas.left + bas.width / 2);
  const dy = son.top + son.height / 2 - bas.top;
  ucan.animate([
    { transform: 'translate(0,0) scale(0.6)' },
    { transform: 'translate(' + dx * 0.4 + 'px,' + (dy * 0.4 - 26) + 'px) scale(1.5)', offset: 0.45 },
    { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(0.9)' }
  ], { duration: 650, easing: 'ease-in-out' }).onfinish = function () {
    ucan.remove();
    $('kalanSayi').animate([{ transform: 'scale(1.5)' }, { transform: 'scale(1)' }], 260);
  };
}

function sayacTemizle() {
  if (dolumBitis) clearTimeout(dolumBitis);
  dolumBitis = null;
  document.querySelectorAll('.ucanHak').forEach(function (o) { o.remove(); });
}

// Hamle sayacının altındaki satır: bu bölümde ne kazanılır?
function odulCiz() {
  const sinir = sonSinir(bolum, hedef);
  // Bitmemiş tahtaya en az bir hamle daha gerekir.
  const hal = odulDurumu(kayit.yildiz, sira, durum.hamle + (kazandiMi(bolum, durum) ? 0 : 1), sinir);
  const renk = damla(RENKLER[sira + 1]) + ' ' + renkAdi(sira + 1);
  const html = hal === 'kacti' ? metin('odulKacti', { h: sinir })
    : SIMGE.yildiz + ' ' + metin(hal === 'sende' ? 'odulSende' : 'odulAcik', { h: sinir }) + ' ' + renk;
  const cip = $('odulCipi');
  if (cip.dataset.html !== html) { cip.innerHTML = html; cip.dataset.html = html; }
  cip.dataset.hal = hal;
}

// Tuvali boş alana sığdırır. Keskin görünsün diye ekranın piksel oranıyla çizilir.
function boyutla() {
  const sahne = $('sahne');
  if (!bolum || !sahne.clientWidth) return; // ekran gizliyken ölçülemez
  kareBoyu = Math.max(12, Math.floor(Math.min(
    (sahne.clientWidth - 6) / bolum.en,
    (sahne.clientHeight - 6) / (bolum.boy + 0.4),
    dokunmatik ? 128 : 76))); // telefon ve tablette tahta alanı sonuna kadar kullanır
  const oran = pikselOrani();
  hazirTahta = tahtaHazirla(bolum, kareBoyu, oran); // değişmeyen çizim bir kez yapılır
  tuval.style.width = hazirTahta.en + 'px';
  tuval.style.height = hazirTahta.boy + 'px';
  tuval.width = Math.ceil(hazirTahta.en * oran);
  tuval.height = Math.ceil(hazirTahta.boy * oran);
  cizici.setTransform(oran, 0, 0, oran, 0, 0);
  ciz(gorunenBoya());
}

// Karenin o an ızgaradaki yeri (kayarken iki kare arasında).
function kareYeri() {
  const yer = function (no) {
    return { x: no % bolum.en, y: Math.floor(no / bolum.en) };
  };
  if (!animasyon) return yer(durum.konum);
  const i = Math.min(Math.floor(animasyon.ilerleme), animasyon.yol.length - 2);
  const kalan = animasyon.ilerleme - i;
  const once = yer(animasyon.yol[i]);
  const sonra = yer(animasyon.yol[i + 1]);
  return { x: once.x + (sonra.x - once.x) * kalan, y: once.y + (sonra.y - once.y) * kalan };
}

// Küre, kare üstünden geçene kadar tahtada görünür.
function gorunenKureler() {
  return (bolum.kureler || []).filter(function (no) {
    return !durum.kureler.includes(no) ||
      animasyon !== null && animasyon.bekleyen.some(function (k) { return k.no === no; });
  });
}

function ciz(boya) {
  if (!hazirTahta || hazirTahta.bolum !== bolum) return;
  const simdi = performance.now();
  const hareketli = !azHareket.matches;
  if (patlama) {
    patlama.oran = (simdi - patlama.basla) / 450;
    if (patlama.oran >= 1) patlama = null;
  }
  tahtaCiz(cizici, hazirTahta, {
    boya: boya, renk: RENKLER[kayit.renk], kare: kareYeri(), bakis: bakis, goz: !gozKapali,
    ezilme: ezilme ? ezilme.oran : 0, kureler: gorunenKureler(), zaman: hareketli ? simdi : 0,
    yol: ipucu && ipucu.yol, patlama: patlama
  });
}

// Yerinde duran hareketler (küre, ipucu oku, halka): yalnız gerektiğinde, saniyede ~30 kez
// (dokunmatikte ~20: pil). Sekme gizliyken tarayıcı bu döngüyü zaten durdurur.
let sonCizim = 0;
function bostaCanlandir(simdi) {
  requestAnimationFrame(bostaCanlandir);
  if (ekran !== 'oyun' || animasyon || ezilme || azHareket.matches || simdi - sonCizim < (dokunmatik ? 48 : 32)) return;
  if (!bolum || !(patlama || ipucu || gorunenKureler().length)) return;
  sonCizim = simdi;
  ciz(gorunenBoya());
}

// Ara sıra göz kırpar.
function gozKirp() {
  setTimeout(function () {
    if (ekran === 'oyun' && bolum && !azHareket.matches && !document.hidden) {
      gozKapali = true;
      ciz(gorunenBoya());
      setTimeout(function () { gozKapali = false; ciz(gorunenBoya()); }, 130);
    }
    gozKirp();
  }, 2500 + Math.random() * 4000);
}

document.addEventListener('keydown', function (olay) {
  if (olay.ctrlKey || olay.metaKey || olay.altKey) return; // tarayıcı kısayolları kalsın
  const tus = olay.key.toLowerCase();
  // Kutlama sürerken tuş yalnız son hâle atlatır; düğmeye basılmış sayılmaz.
  // Geri al, baştan ve Esc kendi işini yapar (kutlamayı da temizler).
  if (Kutlama.suruyor() && !['z', 'r', 'escape'].includes(tus)) {
    olay.preventDefault();
    atlayanTus = olay.code;
    if ((tus === 'm' || tus === 'e') && !olay.repeat) sesDegistir(tus === 'm' ? 'muzik' : 'efekt');
    Kutlama.atla();
    return;
  }
  // Atlatan tuş basılı kalırsa odaklanan düğmeyi de tetiklemesin.
  if (atlayanTus === olay.code && olay.repeat) { olay.preventDefault(); return; }
  if (tus === 'escape') { olay.preventDefault(); geriGit(); return; }
  if (tus === 'm' || tus === 'e') {
    if (!olay.repeat) sesDegistir(tus === 'm' ? 'muzik' : 'efekt');
    return;
  }
  // Hamle tuşları yalnız oyun ekranında; başka ekranda oklar kaydırıcıya kalır.
  if (ekran !== 'oyun') return;
  if (tus.startsWith('arrow')) olay.preventDefault(); // sayfa kaymasın
  if (olay.repeat) return; // basılı tutmak art arda hamle yapmasın
  if (TUSLAR[tus]) oyna(TUSLAR[tus]);
  else if (tus === 'z') geriAlHamle();
  else if (tus === 'r') yenidenBaslat();
  else if (tus === 'f') yetenekBas();
});

let atlayanTus = '';
document.addEventListener('keyup', function (olay) {
  if (olay.code !== atlayanTus) return;
  olay.preventDefault(); // Boşluk, tuş bırakılınca "tık" sayılır
  atlayanTus = '';
});
$('kutlamaTuvali').addEventListener('click', function () { Kutlama.atla(); });

// Tarayıcı sese ancak bir dokunuş ya da tuştan sonra izin verir; her birinde deneriz.
// iOS sesi yalnız touchend/click ile açar.
['keydown', 'pointerdown', 'pointerup', 'touchend', 'click'].forEach(function (tur) {
  window.addEventListener(tur, function (olay) {
    // Parmak ilk değdiğinde tarayıcı bunu henüz "dokundu" saymaz; kalkınca açılır.
    if (tur === 'pointerdown' && olay.pointerType !== 'mouse') return;
    if (tur !== 'keydown') dokunuldu = true;
    Ses.hazirla();
  }, true);
});

// Parmakla (ya da fareyle) kaydırma: oyun ekranının düğme olmayan her yerinden.
let dokunma = null;
function kaydirmaDene(olay) {
  if (!dokunma || olay.pointerId !== dokunma.kimlik) return;
  const yon = kaydirmaYonu(olay.clientX - dokunma.x, olay.clientY - dokunma.y,
    olay.pointerType === 'mouse' ? 24 : 18);
  if (!yon) return;
  dokunma = null; // bir kaydırma = bir hamle
  oyna(yon);
}
$('ekran-oyun').addEventListener('pointerdown', function (olay) {
  if (olay.isPrimary === false || olay.button > 0) return; // ikinci parmak yok sayılır
  if (olay.target.closest('button, a, input, #bitisPaneli, #kutlamaTuvali')) return;
  dokunma = { x: olay.clientX, y: olay.clientY, kimlik: olay.pointerId };
});
window.addEventListener('pointermove', kaydirmaDene);
// Çok hızlı savurmada ara hareket gelmeyebilir: parmak kalkınca da bakılır.
window.addEventListener('pointerup', function (olay) { kaydirmaDene(olay); dokunma = null; });
window.addEventListener('pointercancel', function () { dokunma = null; });
// Hızlı savurmayı tarayıcı "kaydırma" sayıp ardından gelen ilk dokunuşu yutmasın
// (eski iOS'ta aşağı çekip yenilemeyi de keser). Bitiş özeti kayabilsin.
$('ekran-oyun').addEventListener('touchmove', function (olay) {
  if (olay.cancelable && !olay.target.closest('#bitisPaneli')) olay.preventDefault();
}, { passive: false });
// Basılı tutunca menü çıkmasın.
$('ekran-oyun').addEventListener('contextmenu', function (olay) {
  if (dokunmatik) olay.preventDefault();
});

$('geriAlDugmesi').addEventListener('click', function () { geriAlHamle(); });
$('bastanDugmesi').addEventListener('click', function () { yenidenBaslat(); });
$('tekrarDugmesi').addEventListener('click', function () { yenidenBaslat(); $('sahne').focus(); });
$('muzikDugmesi').addEventListener('click', function () { sesDegistir('muzik'); });
$('efektDugmesi').addEventListener('click', function () { sesDegistir('efekt'); });
$('sonrakiDugmesi').addEventListener('click', function () {
  Ses.cal('tik');
  bolumAc((sira + 1) % BOLUMLER.length);
  $('sahne').focus();
});
$('kullanDugmesi').addEventListener('click', function () {
  renkSec(sira + 1);
  bitisYaz();
  ciz(gorunenBoya());
  $('sonrakiDugmesi').focus();
});

// Oyun alanının boyu yazılara göre de değişebilir; alanı izleriz.
window.addEventListener('resize', function () { boyutla(); });
if (window.ResizeObserver) new ResizeObserver(function () { boyutla(); }).observe($('sahne'));
// Telefon yan çevrilirse süren kutlamanın yerleri kayar: özet hemen gösterilir.
const dikDurus = window.matchMedia('(orientation: portrait)');
if (dikDurus.addEventListener) {
  dikDurus.addEventListener('change', function () { if (dokunmatik) Kutlama.atla(); });
}
