// Ekran tarafı: çizim, tuşlar, dokunma ve kayıt. Kurallar kurallar.js içinde.

// Hareketin temposu (milisaniye): acele ettirmesin diye sakin tutuldu.
const DINLENME_SURESI = 130; // kare durduktan sonra hamle alınmayan süre
const KARE_SURESI = 55;      // bir karelik yol
const EN_KISA_KAYMA = 150;
const EN_UZUN_KAYMA = 480;
const EZILME_SURESI = 120;   // duvara konunca hafif yaylanma
const UYARI_SURESI = 450;    // kapalı kapı, rüzgâr, kırık köprü tepkisi
const ADIM_AGIRLIGI = { kay: 1, don: 1, zipla: 3, isin: 3 }; // kayma süresinde adımın payı
const TUSLAR = {
  arrowright: 'sag', arrowleft: 'sol', arrowup: 'yukari', arrowdown: 'asagi',
  d: 'sag', a: 'sol', w: 'yukari', s: 'asagi'
};

const $ = function (id) { return document.getElementById(id); };
const tuval = $('tuval');
const gorunum = TahtaGorunumu($('tahta'), tuval);

let mod = 'bolum';     // 'bolum', 'ogretici' ya da 'zor' (meydan okuma)
let zorTur = ZOR_TURLERI[0]; // açık meydan okuma türü
let sira = 0;          // kaçıncı leveldeyiz (düz sıra, 0'dan: 10-19 Orman)
let bolum = null;      // okunmuş harita (adı eskiden kaldı: oynanan levelin haritası)
let hedef = 0;         // en az hamle sayısı
let durum;             // karenin yeri, boyalı kareler, hamle sayısı
let animasyon = null;  // kare kayarken dolu
let ezilme = null;     // kare duvara konunca kısa süre dolu
let dinlenmeBitis = 0; // bu ana kadar hamle alınmaz
let kareBoyu = 40;     // bir ızgara karesinin ekrandaki boyu
let bakis = 'asagi';   // karenin gözleri bu yöne bakar
let sonuc3 = null;     // bitiş panelinde gösterilen sonuç
let patlama = null;    // küre alınınca kısa halka
let uyari = null;      // kımıldatmayan basışta engelin kendi tepkisi
let golge = false;     // efekt katmanında zıplama gölgesi duruyor mu
let kiymiklar = [];    // kırılan köprünün savrulan parçaları
let kupYuzu = {};      // yüzün olayları (yuz.js okur)
let yavasKayma = 0;    // üst üste takılan kayma sayısı
let gorunenHak = 0;    // ekranda görünen hamle hakkı: artınca "+1" uçar
let dolumBitis = null; // sayaç dolunca kısa süre tam görünür
let sayacMesaji = false; // boya sayacı bu bölümde anlatılıyor mu
// Bu denemede kullanılanlar (başarımlar için).
let deneme = { geriAldi: false, basaAldi: false, ipucu: false };
let bekleyenBasarim = []; // henüz bildirilmemiş yeni başarımlar
const kayit = kayitOku();
let yenilgiSayildi = false; // bu denemenin yenilgisi istatistiğe yazıldı
let sayimSorusu = null;     // istatistik şeridine dokunuldu: cümlesi mesaj satırında

// Ayarlar'daki "Animasyonlar" kapalıysa yalnız süsler durur; kare yine kayar. Sistemin
// "hareketi azalt" ayarı oyunu etkilemez (dersler/ders-animasyon-isinlanma.md).
function suslerKapali() { return !kayit.animasyon; }
function animasyonUygula() { document.documentElement.classList.toggle('sade', suslerKapali()); }
animasyonUygula();

// ---- İstatistik ----
function say(alan) {
  if (mod === 'ogretici') return;
  istatistikEkle(kayit.istatistik, mod, zorTur.id, sira, alan);
  kayitYaz();
  sayimCiz();
}
// Deneme başına en çok bir yenilgi; yeni deneme: level açılışı, Baştan, Tekrar oyna.
function yenilgiBak() {
  if (mod === 'ogretici' || yenilgiSayildi || !yenilgiMi(mod === 'zor', durum.hamle, sinirSon(), kazandiMi(bolum, durum), sikistiMi())) return;
  yenilgiSayildi = true;
  say('yenilgi');
}
function sayimCumlesi() {
  const s = istatistikOku(kayit.istatistik, mod, zorTur.id, sira);
  return metin(mod === 'zor' ? 'sayimZorYazi' : 'sayimYazi', { y: s.yenilgi, b: s.bastan, g: s.geri });
}
function sayimCiz() {
  if (mod === 'ogretici') return;
  const s = istatistikOku(kayit.istatistik, mod, zorTur.id, sira), serit = $('sayimSeridi');
  ['yenilgi', 'bastan', 'geri'].forEach(function (ad) { yaz(serit.querySelector('[data-say="' + ad + '"] b'), String(s[ad])); });
  const geri = serit.querySelector('[data-say="geri"]');
  if (geri.hidden !== (mod === 'zor')) geri.hidden = mod === 'zor';
  nitelik(serit, 'aria-label', sayimCumlesi());
}
$('sayimSeridi').addEventListener('click', function () {
  clearTimeout(sayimSorusu);
  clearTimeout(odulSorusu);
  odulSorusu = null;
  sayimSorusu = setTimeout(function () { sayimSorusu = null; mesajCiz(); }, 4000);
  mesajCiz();
});

// Bir haritayı tahtaya koyar (bölüm de alıştırma adımı da buradan geçer).
function tahtaAc(tanim, yeniMod) {
  mod = yeniMod;
  bolum = yeniMod === 'zor' ? zorBolumOku(zorTur, sira) : kureKoy(bolumOku(tanim.harita), tanim.kureler);
  hedef = tanim.enAz;
  deneme = { geriAldi: false, basaAldi: false, ipucu: false };
  document.querySelector('#ekran-oyun').dataset.mod = mod;
  bastanBasla();
  boyutla();
}

// Kilitli bölüm hiçbir yoldan açılmaz: false döner.
function bolumAc(yeniSira) {
  if (!bolumAcik(kayit.yildiz, yeniSira, LEVELLER.length)) return false;
  sira = yeniSira;
  kayit.son = sira;
  kayit.basladi = true;
  kayitYaz();
  // Küreyle ilk karşılaşmada bir kez, oyunu durdurmadan tanıtılır.
  kureMesaji = LEVELLER[sira].kureler !== undefined && !kayit.kureGoruldu;
  if (kureMesaji) kayit.kureGoruldu = true;
  // Sayacı olan ilk bölümde o da bir kez anlatılır.
  sayacMesaji = !kayit.sayacGoruldu &&
    boyaHakki(bolumOku(LEVELLER[sira].harita).zemin.length) > 0;
  if (sayacMesaji) kayit.sayacGoruldu = true;
  kayitYaz();
  tahtaAc(LEVELLER[sira], 'bolum');
  if (ekran === 'oyun') muzikYeri(); // Liman 10'dan Orman 1'e geçişte ekran değişmez
  hikayeBak();
  return true;
}

// Biten bölüm yeniden oynanınca "kaldığı yer" yine o bölümdür.
function sonBurasi() {
  if (mod !== 'bolum' || kayit.son === sira) return;
  kayit.son = sira;
  kayitYaz();
}

// Meydan okuma bölümü: kayıttaki "son" ve normal yıldızlar değişmez.
function zorAc(tur, yeniSira) {
  zorTur = tur;
  sira = yeniSira;
  kureMesaji = false;
  sayacMesaji = false;
  tahtaAc(tur.bolumler[sira], 'zor');
}

// Bu moddaki yıldız tablosu.
function yildizTablosu() { return mod === 'zor' ? kayit.zor[zorTur.id] : kayit.yildiz; }
// 3 yıldız sınırı: meydan okumada boya sayacı yok, sınır en kısa çözümdür.
function sinirSon() { return mod === 'zor' ? hedef : sonSinir(bolum, hedef); }
function sinirAn(boyali) { return mod === 'zor' ? hedef : anlikSinir(hedef, boyali); }
function sikistiMi() { return mod === 'zor' && !kazandiMi(bolum, durum) && !hareketVar(bolum, durum); }
// Kurumuş kareler: kayarken o hamleden öncekiler, durunca bütün boya.
function kuruKume() { return mod !== 'zor' ? null : animasyon ? animasyon.eskiBoya : durum.boyali; }

// Bu bölümün gözlük ödülü: yildiz 2 (yalnız normal) ya da 3.
function bolumGozlugu(yildiz) {
  return GOZLUKLER.find(function (g) {
    return g.bolum === sira + 1 && g.yildiz === yildiz && (mod === 'zor' ? g.zor === zorTur.id : !g.zor);
  });
}
function gozlukAdi(id) { return metin('g_' + id); }

function gozlukSimgesi(id, en, boy) {
  const t = document.createElement('canvas');
  gozlukResmi(tuvalKur(t, en, boy, 0), id, en, boy);
  t.setAttribute('aria-hidden', 'true');
  return t;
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
  uyari = null;
  gorunenHak = 0;
  yenilgiSayildi = false;
  clearTimeout(sayimSorusu);
  sayimSorusu = null;
  kupYuzu = { girdi: performance.now() };
  $('bitisPaneli').hidden = true;
  guncelle();
}

function yenidenBaslat() {
  // Biten tahtayı tekrar oynamak yeni denemedir; yarıdayken Baştan sayılır.
  if (kazandiMi(bolum, durum)) deneme = { geriAldi: false, basaAldi: false, ipucu: false };
  else if (durum.hamle > 0) {
    deneme.basaAldi = true;
    animasyonuKes(); // kayıt kayma sırasında yazılmaz
    yenilgiBak();    // yarıda kesilen son kayma hakkı bitirmiş olabilir
    say('bastan');
  }
  sonBurasi();
  bastanBasla();
  Ses.cal('bastan');
  if (mod === 'ogretici') Ogretici.geriAlindi();
}

function geriAlHamle() {
  if (mod === 'zor') return; // meydan okumada geri alma yok
  animasyonuKes();
  yenilgiBak();
  if (!geriAl(durum)) { guncelle(); return; }
  deneme.geriAldi = true;
  say('geri');
  sonBurasi();
  patlama = null;
  kupYuzu = { girdi: performance.now() };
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
  kiymiklar = [];
  uyari = null;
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
  yenilgiBak();
  if (mod !== 'ogretici' && kazandiMi(bolum, durum)) bitir(true);
}

// Küp şimdi hamle alabilir mi?
function hamleAlir() {
  return $('bitisPaneli').hidden && !Kutlama.suruyor() && !AltinKutlama.acik() && !(mod === 'ogretici' && Ogretici.bitti()) &&
    !hamleKilitli(animasyon !== null, performance.now(), dinlenmeBitis);
}

// Her girdi küpü uyandırır; uyuyorduysa irkilir.
function dirilt() {
  const simdi = performance.now();
  if (simdi - kupYuzu.girdi >= YUZ_UYKU) kupYuzu.uyandi = simdi;
  kupYuzu.girdi = simdi;
  if (ekran === 'oyun' && bolum && !animasyon) kupCizdir();
}

// Kayarken basılan tuş saklanmaz, yok sayılır: oyuncu kare durunca yeniden karar verir.
function oyna(yon) {
  dirilt();
  if (!hamleAlir()) return;

  const eskiKonum = durum.konum, eskiFaz = durum.hamle % 2;
  const eskiBoya = new Set(durum.boyali);
  const sonuc = hamleYap(bolum, durum, yon);
  if (!sonuc) {
    kupYuzu.engel = { t: performance.now(), yon: yon };
    bakis = yon;
    Ses.cal('engel');
    engelTepkisi(yon);
    kupCizdir();
    if (mod === 'ogretici') Ogretici.engel();
    return;
  }
  animasyonuKes(); // önceki yaylanma bitmediyse bırak
  bakis = yon;
  kupYuzu.engel = kupYuzu.inis = null;
  // Yoldaki küreler: kare üstlerine gelene kadar tahtada görünür.
  const bekleyen = sonuc.aldigi.map(function (no) { return { no: no, i: sonuc.gecilen.indexOf(no) + 1 }; });

  // Sayaç bu kaymada dolacaksa "+1"in yolu şimdiden ölçülür: kayarken ölçüm yapılmaz.
  if (mod !== 'zor' && boyaHakki(durum.boyali.size) > boyaHakki(eskiBoya.size)) hakYolu();
  const basla = performance.now();
  // Her adımın payı: zıplama ve ışınlanma düz kareden uzun sürer.
  const birikim = [0];
  for (let i = 0; i < sonuc.gecilen.length; i++) {
    birikim.push(birikim[i] + (sonuc.adimlar ? ADIM_AGIRLIGI[sonuc.adimlar[i].tur] : 1));
  }
  animasyon = {
    adimlar: sonuc.adimlar || null,
    birikim: birikim,
    faz: eskiFaz,
    varilan: 0,   // karenin ulaştığı son adım (mekanik sesleri)
    ruzgarDuyuldu: false,
    bekleyen: bekleyen,
    kirilacak: (sonuc.kirilan || []).slice(),
    kirdi: !!(sonuc.kirilan && sonuc.kirilan.length),
    yol: [eskiKonum].concat(sonuc.gecilen),
    eskiBoya: eskiBoya,
    boya: new Set(eskiBoya), // o anda görünen boya; kare ilerledikçe büyür
    boyanan: 0,
    sure: kaymaSuresi(birikim[birikim.length - 1], KARE_SURESI, EN_KISA_KAYMA, EN_UZUN_KAYMA),
    basla: basla,
    gecen: 0,     // kaymanın işlenen süresi (ilerlemeAdimi)
    ilerleme: 0,
    sesSirasi: 1,  // sesi henüz denetlenmemiş ilk kare
    yeniKare: 0,   // bu kaymada boyanan yeni kare sayısı
    once: 0, kareSayisi: 0, takilan: 0,
    yaziBekliyor: true,
    kimlik: 0
  };
  kupYuzu.kayma = { uzunluk: sonuc.gecilen.length, yon: yon };
  Ses.cal('kayma', animasyon.sure / 1000);
  // Sayaç ve yazılar bir sonraki karede yenilenir: ilk karede iş üst üste binmesin.
  animasyon.kimlik = requestAnimationFrame(canlandir);
}

function canlandir(simdi) {
  const a = animasyon;
  // Kare az gelse de sıçramaz: geçen süre kare kare, sınırlı adımlarla birikir.
  a.gecen = ilerlemeAdimi(a.gecen, simdi - (a.once || a.basla));
  const oran = Math.min(1, a.gecen / a.sure);
  const yumusak = Math.sin(oran * Math.PI / 2); // sona doğru yavaşlayarak konar
  // Kaç adım yol alındı (ondalıklı): ağırlıklı yoldaki yerden.
  const pay = yumusak * a.birikim[a.birikim.length - 1];
  let n = 0;
  while (n < a.birikim.length - 2 && pay >= a.birikim[n + 1]) n++;
  a.ilerleme = n + (pay - a.birikim[n]) / (a.birikim[n + 1] - a.birikim[n]);
  if (a.once) { a.kareSayisi++; if (simdi - a.once > 25) a.takilan++; }
  if (a.once && a.yaziBekliyor) { a.yaziBekliyor = false; guncelle(); }
  a.once = simdi;
  const adim = yolAdimi(a.adimlar, a.ilerleme, a.yol.length - 1);
  if (a.adimlar) {
    const yon = a.adimlar[Math.min(n, a.adimlar.length - 1)].yon;
    bakis = yon;
    kupYuzu.kayma.yon = yon;
    adimSesleri(adim);
  }
  boyaSesi(adim);
  while (a.bekleyen.length && a.ilerleme >= a.bekleyen[0].i - 0.4) {
    kureAlindi(a.bekleyen.shift().no);
  }
  // Kare köprünün yarısından çıkınca arkasında kırılır.
  while (a.kirilacak.length && adim > a.kirilacak[0].i) kopruKirildi(a.kirilacak.shift().no);
  if (oran < 1) {
    let yeni = false;
    while (a.boyanan < adim) { a.boya.add(a.yol[++a.boyanan]); yeni = true; }
    if (yeni) { gorunum.boya(a.boya, RENKLER[kayit.renk], kuruKume(), kirikKume()); sayacCiz(a.boya.size); }
    kupCizdir();
    if (patlama || kiymiklar.length || golge || kareYeri().golge !== undefined) efektCizdir();
    a.kimlik = requestAnimationFrame(canlandir);
    return;
  }
  animasyon = null;
  hizDenetle(a);
  hamleBitti(a.yol.length - 1, a.kirdi);
}

function kopruKirildi(no) {
  if (!suslerKapali()) kiymiklar.push({ no: no, basla: performance.now(), oran: 0 });
  Ses.cal('catir');
}

// Kırık köprüler, o an ekranda görünen boyaya ve karenin yerine göre.
function kirikKume() {
  return bolum.kopru ? kirikKopruler(bolum, gorunenBoya(), animasyon ? animasyon.yol[animasyon.boyanan] : durum.konum) : null;
}

// Cihaz yetişemiyorsa (iki kayma üst üste takıldıysa) tuval çözünürlüğü bir kademe düşer.
function hizDenetle(a) {
  yavasKayma = a.kareSayisi >= 5 && a.takilan > a.kareSayisi * 0.3 ? yavasKayma + 1 : 0;
  if (yavasKayma < 2 || pikselOrani() <= 1.5) return;
  yavasKayma = 0;
  oranTavani = pikselOrani() - 0.5;
  boyutla(true);
}

function kureAlindi(no) {
  patlama = { no: no, basla: performance.now(), oran: 0 };
  kupYuzu.kure = performance.now();
  Ses.cal('kure');
}

// Mekanik sesleri; ses.js'te henüz yoksa sessiz geçilir.
function mekanikSesi(ad) {
  if (ad && typeof EFEKTLER !== 'undefined' && EFEKTLER[ad]) Ses.cal(ad);
}
function kareSesi(no) {
  const h = bolum.ozel && bolum.ozel[no];
  if (!h) return null;
  return h === 'S' ? 'kum' : h === 'H' ? 'bal' : h === 'J' ? 'jole' : AKINTI_YONU[h] ? 'akinti'
    : RUZGAR_YONU[h] ? 'ruzgar' : h >= '1' && h <= '3' ? 'tunel' : null;
}
// Kare vardıkça: özel karenin sesi. Tünelden çıkışta ve ardışık rüzgârda yinelenmez.
function adimSesleri(adim) {
  const a = animasyon;
  while (a.varilan < adim) {
    const i = a.varilan++, ad = kareSesi(a.yol[i + 1]);
    if (a.adimlar[i].tur === 'isin' || (ad === 'ruzgar' && a.ruzgarDuyuldu)) continue;
    if (ad === 'ruzgar') a.ruzgarDuyuldu = true;
    mekanikSesi(ad);
  }
}

// Kapalı kapı, rüzgâra karşı ve kırık köprü: engelin kendisi de tepki verir.
function engelTepkisi(yon) {
  if (!bolum.ozel && !bolum.kopru) return;
  const neden = engelNedeni(bolum, durum.konum, yon, bolum.kurur ? durum.boyali : null, durum.boyali, durum.hamle % 2);
  if (neden !== 'kapi' && neden !== 'ruzgar' && neden !== 'kopru') return;
  mekanikSesi(neden);
  if (suslerKapali()) return;
  // Rüzgâr: üstünde durulan karedense o, değilse gidilmek istenen kare.
  const burada = neden === 'ruzgar' && TERS_YON[RUZGAR_YONU[bolum.ozel[durum.konum]]] === yon;
  uyari = {
    no: burada ? durum.konum : komsuKare(bolum, durum.konum, yon),
    tur: neden === 'ruzgar' ? 'ruzgar' : 'kapi', yon: yon, basla: performance.now(), oran: 0
  };
  efektCizdir();
}

// Kare yeni bir yeri boyadıkça "plip"; boyalı yerden geçerken ses çıkmaz.
function boyaSesi(adim) {
  let buKarede = 0;
  while (animasyon.sesSirasi <= adim) {
    const no = animasyon.yol[animasyon.sesSirasi];
    if (!animasyon.eskiBoya.has(no) && animasyon.yol.indexOf(no) === animasyon.sesSirasi) {
      Ses.cal('plip', animasyon.yeniKare++, buKarede++ * 0.025);
    }
    animasyon.sesSirasi++;
  }
}

function hamleBitti(uzunluk, kirildi) {
  dinlenmeBitis = performance.now() + DINLENME_SURESI;
  kupYuzu.kayma = null;
  kupYuzu.inis = { t: performance.now(), uzunluk: uzunluk };
  if (bolum.kapi) mekanikSesi('kapi'); // kapılar yer değiştirir
  Ses.cal('inis');
  titret(kirildi ? [25, 30, 25] : 12);
  if (!suslerKapali()) {
    ezilme = { basla: performance.now(), oran: 0, kimlik: 0 };
    ezilme.kimlik = requestAnimationFrame(yaylan);
  }
  yenilgiBak();
  guncelle();
  if (mod === 'ogretici') Ogretici.hamle();
  else if (kazandiMi(bolum, durum)) bitir();
  else if (sikistiMi()) Ses.cal('engel');
}

function yaylan(simdi) {
  ezilme.oran = Math.max(0, Math.min(1, (simdi - ezilme.basla) / EZILME_SURESI));
  if (ezilme.oran < 1) ezilme.kimlik = requestAnimationFrame(yaylan);
  else ezilme = null;
  kupCizdir();
}

function bitir(sessiz) {
  const sinir = sinirSon();
  const yildiz = yildizHesapla(durum.hamle, sinir);
  const tablo = yildizTablosu();
  const onceki = tablo[sira] || 0;
  const eskiGozlukler = acikGozlukler(kayit.yildiz, kayit.zor);
  tablo[sira] = Math.max(yildiz, onceki);
  if (mod === 'bolum') kayit.son = sonrakiSon(kayit.yildiz, sira, LEVELLER.length);
  kayitYaz();
  say('bitirme');
  kupYuzu.bitis = yildiz;
  // Kayıt yukarıda yazıldı: kutlama yarıda kalsa da ödül kaybolmaz.
  sonuc3 = {
    yildiz: yildiz, yeniRenk: mod === 'bolum' && yildiz === 3 && onceki < 3, hamle: durum.hamle, sinir: sinir,
    yeniGozlukler: acikGozlukler(kayit.yildiz, kayit.zor).filter(function (id) { return !eskiGozlukler.includes(id); })
  };
  // Ödül karşılaştırmasından sonra: basarimOlay yıldızı da yazabilir.
  const yeniBasarimlar = mod === 'ogretici' ? [] : basarimOlay(kayit, {
    tur: 'bitis', mod: mod === 'zor' ? 'zor' : 'normal', sira: sira, hamle: durum.hamle, enAz: hedef, yildiz: yildiz,
    geriAldi: deneme.geriAldi, basaAldi: deneme.basaAldi, ipucu: deneme.ipucu,
    kureli: !!(bolum.kureler && bolum.kureler.length), yeniKare: durum.boyali.size
  });
  kayitYaz();
  // Son 3 yıldız bu bitişte geldiyse altın kutlama; panel ve hikâye kartı ondan sonra.
  // Yarıda çıkıldıysa (sessiz) menüde gösterilir.
  const altinSirada = mod !== 'ogretici' && !kayit.altinGoruldu && kusursuzMu(kayit.yildiz, kayit.zor);
  bekleyenBasarim = bekleyenBasarim.concat(yeniBasarimlar.filter(function (id) { return id !== 'kusursuz'; }));
  if (sessiz) basarimBildir();
  if (altinSirada && !sessiz) {
    guncelle();
    sayacTemizle();
    AltinKutlama.basla(function () { paneliAc(true, false); });
    return;
  }
  if (yildiz === 3 && !sessiz && !suslerKapali()) {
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
  hikayeBak(); // bölümün 10. leveli ilk bitince kapanış kartı panelin üstünde
  basarimBildir();
}

// Panel yazıları ayrı durur: dil ya da renk değişince yeniden yazılır.
function bitisYaz() {
  const yildiz = sonuc3.yildiz, sinir = sonuc3.sinir, zorMu = mod === 'zor';
  const sonBolum = sira === (zorMu ? zorTur.bolumler : LEVELLER).length - 1, uc = yildiz === 3;
  const bolumSonu = !zorMu && levelSirasi(sira) === BOLUM_BOYU - 1;
  const hepsiAcik = !zorMu && acikRenkler(kayit.yildiz).length > RENK_ODUL_SAYISI; // bütün level boyaları
  $('bitisPaneli').dataset.yildiz = yildiz;
  boyaliYazi($('bitisBaslik'), metin(uc ? 'tamamUc' : 'tamam'),
    { b: 7, renk: GORUNUM.murekkep, dil: dil, enCok: Math.min(window.innerWidth - 90, 320) });
  // Yıldızlar yalnız değişince kurulur; dil değişince tekrar düşmesin.
  if ($('bitisYildiz').dataset.n !== String(yildiz) || $('bitisPaneli').hidden) {
    $('bitisYildiz').innerHTML = yildizSimgeleri(yildiz, 3);
    $('bitisYildiz').dataset.n = yildiz;
  }
  $('bitisYildiz').setAttribute('aria-label', metin('yildizEtiket', { n: yildiz }));
  $('kusursuz').textContent = metin('kusursuz');
  $('kusursuz').hidden = !(uc && sonuc3.hamle <= hedef);
  $('bitisYazi').textContent = metin('bitisYazi', { n: sonuc3.hamle });
  $('bitisEk').hidden = uc && sonuc3.hamle <= hedef && sinir === sonuc3.hamle; // 'Kusursuz' yeter
  $('bitisSayim').textContent = sayimCumlesi();
  $('bitisEk').textContent = uc
    ? (sinir > sonuc3.hamle ? metin('artanHak', { n: sinir - sonuc3.hamle }) : metin('tamSinirda'))
    : metin('sinirAsildi', { n: sonuc3.hamle - sinir, h: sinir });
  const hepsiZor = zorMu && uc && sonBolum && zorTur.bolumler.every(function (_, i) { return yildizTablosu()[i] === 3; });
  // Yazılı son level: sıradaki bölüm "yakında" (hepsi açıldıysa son söz).
  const yakinda = !zorMu && sonBolum && yerSirasi(sira) + 1 < TEMALAR.length;
  const sonraYer = yakinda ? { yer: metin('yer' + (yerSirasi(sira) + 2)), n: yerSirasi(sira) + 2 } : null;
  const ozel = zorMu ? (hepsiZor ? 'zorSonTamam' : '')
    : yakinda ? 'yakindaBitis' : hepsiAcik && uc ? 'hepsiSende' : sonBolum ? 'sonTamam' : '';
  $('ozelSatir').hidden = !ozel;
  $('ozelSatir').textContent = ozel ? metin(ozel, sonraYer) : '';
  $('sonrakiDugmesi').textContent = metin(sonBolum ? (zorMu ? 'zorListe' : 'bolumler') : bolumSonu ? 'sonrakiBolum' : 'sonraki');
  portreCiz($('bitisKupu'), 46, yuzHesapla({ bitis: yildiz }, 0, true));
  odulKutusuYaz();
  $('skorDugmesi').hidden = !(uc && paylasimVar());
  $('skorDugmesi').textContent = metin('skorPaylas');
}

// Ödül kutusu: yeni boya (teneke) ve yeni gözlükler (küçük satırlar); yoksa nasıl kazanılacağı.
function odulKutusuYaz() {
  const yildiz = sonuc3.yildiz, sinir = sonuc3.sinir, zorMu = mod === 'zor', odul = sira + 1;
  const yeniler = sonuc3.yeniGozlukler, yeniVar = sonuc3.yeniRenk || yeniler.length > 0;
  const kazanilan = yildizTablosu()[sira] || 0;
  const kutu = $('odulKutusu');
  kutu.classList.toggle('kutlama', yeniVar);
  kutu.classList.toggle('gozluklu', yeniler.length > 0);
  $('yeniDugmeleri').hidden = !yeniVar;
  $('kullanDugmesi').hidden = !sonuc3.yeniRenk;
  $('boyaKutusuResmi').toggleAttribute('hidden', !sonuc3.yeniRenk); // SVG'de .hidden işlemez
  let yazi = '', renkDamlasi = '';
  if (zorMu) {
    const g = bolumGozlugu(3);
    if (g && !yeniler.length) yazi = kazanilan === 3 ? gozlukAdi(g.id) + ' ✓' : '★★★ ≤ ' + sinir + ': ' + gozlukAdi(g.id);
  } else {
    $('boyaKutusuResmi').style.setProperty('--renk', RENKLER[odul]);
    const sende = !sonuc3.yeniRenk && kazanilan === 3;
    yazi = sonuc3.yeniRenk ? metin('yeniRenk', { renk: renkAdi(odul) })
      : sende ? metin(yildiz === 3 ? 'renkSende' : 'ucYildizSende', { h: sinir })
        : metin('ucYildizIcin', { h: sinir, renk: renkAdi(odul) });
    renkDamlasi = sonuc3.yeniRenk || sende ? '' : damla(RENKLER[odul]);
    const takili = kayit.renk === odul;
    $('kullanDugmesi').textContent = metin(takili ? 'kullaniliyor' : 'hemenKullan');
    $('kullanDugmesi').disabled = takili;
  }
  $('odulYazisi').textContent = yazi;
  $('odulRengi').innerHTML = renkDamlasi;

  const liste = $('yeniGozlukler');
  liste.textContent = '';
  if (yeniler.length) {
    const baslik = document.createElement('b');
    baslik.textContent = metin('yeniGozluk');
    liste.appendChild(baslik);
    yeniler.forEach(function (id) {
      const satir = document.createElement('div');
      satir.className = 'gozlukSatiri';
      const resim = document.createElement('canvas');
      portreCiz(resim, 34, yuzHesapla({ girdi: 0 }, 0, true), { sekil: kayit.sekil, yuzTipi: kayit.yuzTipi, gozluk: id });
      const ad = document.createElement('span');
      ad.textContent = gozlukAdi(id);
      const tak = document.createElement('button');
      tak.type = 'button';
      tak.className = 'ana';
      tak.textContent = metin(kayit.gozluk === id ? 'takili' : 'tak');
      tak.disabled = kayit.gozluk === id;
      tak.addEventListener('click', function () {
        giyimSec('gozluk', id);
        bitisYaz();
        $('sonrakiDugmesi').focus();
      });
      satir.append(resim, ad, tak);
      liste.appendChild(satir);
    });
  } else {
    const iki = zorMu ? null : bolumGozlugu(2);
    if (iki && kazanilan < 2) liste.textContent = '★★ ≤ ' + Math.ceil(sinir * 1.5) + ': ' + gozlukAdi(iki.id);
  }
}

// Küpün tek başına resmi (bitiş kartı, ayar kaydırıcısı, dolap).
function portreCiz(tuval_, b, yuz, giyim, renk) {
  const c = tuvalKur(tuval_, b * 1.2, b * 1.2, 0);
  c.clearRect(0, 0, b * 1.2, b * 1.2);
  kupCiz(c, b, { renk: renk || RENKLER[kayit.renk], kare: { x: 0.1, y: 0.12 }, bakis: 'asagi', yuz: yuz, giyim: giyim });
}

// O anda ekranda görünmesi gereken boyalı kareler.
function gorunenBoya() {
  return animasyon ? animasyon.boya : durum.boyali;
}

// DOM'a yalnız değişen yazılır: her yazma yeniden düzen ve boyama demektir.
function yaz(oge, yazi) { if (oge.textContent !== yazi) oge.textContent = yazi; }
function nitelik(oge, ad, deger) { if (oge.getAttribute(ad) !== String(deger)) oge.setAttribute(ad, deger); }

// Yazıları, sayacı ve tahtayı yeniler (kayarken her karede değil).
function guncelle() {
  const boya = gorunenBoya();
  const baslik = mod === 'ogretici' ? metin('alistirma')
    : mod === 'zor' ? metin('bolumNo', { n: sira + 1 }) : metin('yer' + (yerSirasi(sira) + 1)) + ' ' + (levelSirasi(sira) + 1);
  boyaliYazi($('oyunBaslik'), baslik, { b: 4, renk: '#e9e7da', dil: dil, enCok: basligaKalan });
  if ($('oyunBaslik').disabled !== (mod !== 'bolum')) $('oyunBaslik').disabled = mod !== 'bolum';
  sayacCiz(boya.size);
  const geriYok = durum.gecmis.length === 0;
  if ($('geriAlDugmesi').disabled !== geriYok) $('geriAlDugmesi').disabled = geriYok;
  if ($('geriAlDugmesi').hidden !== (mod === 'zor')) $('geriAlDugmesi').hidden = mod === 'zor';
  $('bastanDugmesi').classList.toggle('cagir', !animasyon && sikistiMi());
  if (mod !== 'ogretici') odulCiz();
  sayimCiz();
  yetenekCiz();
  mesajCiz();
  ciz(boya);
}

const DAR_EKRAN = window.matchMedia('(orientation: landscape) and (max-height: 560px)');

// "3 yıldız için kalan hamle" ve boya tüpü. Kayarken görünen boyaya göre dolar.
function sayacCiz(boyali) {
  const bitti = kazandiMi(bolum, durum);
  const kacti = ucYildizKacti(durum.hamle, sinirSon(), bitti);
  const kalan = Math.max(0, sinirAn(boyali) - durum.hamle);
  const gizli = mod === 'ogretici' && hedef <= 3;
  if ($('sayac').hidden !== gizli) $('sayac').hidden = gizli;
  $('sayac').classList.toggle('kacti', kacti);
  boyaliYazi($('kalanSayi'), String(kalan), { b: window.innerWidth < 370 || DAR_EKRAN.matches ? 5.5 : 8, renk: kacti ? '#47564f' : GORUNUM.murekkep, dil: dil });
  yaz($('kalanEtiket'), metin(kacti ? 'kalanKacti' : 'kalanEtiket'));

  const varHak = mod !== 'zor' && boyaHakki(bolum.zemin.length) > 0;
  const olcek = $('boyaSayaci');
  if (olcek.hidden === varHak) olcek.hidden = !varHak;
  if (!varHak) return;
  const hak = boyaHakki(boyali);
  if (hak > gorunenHak) hakUcur();
  gorunenHak = hak;
  const dolu = dolumBitis ? SAYAC_KARE : sayacDolulugu(boyali);
  const boy = 'scaleX(' + dolu / SAYAC_KARE + ')';
  if ($('tupBoya').style.transform !== boy) $('tupBoya').style.transform = boy;
  nitelik(olcek, 'aria-valuenow', sayacDolulugu(boyali));
  nitelik(olcek, 'aria-label', metin('sayacEtiket'));
}

let hakKonumu = null;
function hakYolu() {
  const bas = $('boyaSayaci').getBoundingClientRect(), son = $('kalanSayi').getBoundingClientRect();
  hakKonumu = { x: bas.right - 24, y: bas.top, dx: son.left + son.width / 2 - (bas.right - 8), dy: son.top + son.height / 2 - bas.top - 8 };
}

// Tüp doldu: "+1" tüpün ağzından kalan hamle sayısına uçar.
function hakUcur() {
  Ses.cal('hak');
  if (suslerKapali()) return;
  if (dolumBitis) clearTimeout(dolumBitis);
  dolumBitis = setTimeout(function () { dolumBitis = null; guncelle(); }, 380);
  if (!hakKonumu) hakYolu();
  const k = hakKonumu;
  hakKonumu = null;
  const ucan = document.createElement('span');
  ucan.className = 'ucanHak';
  ucan.textContent = '+1';
  ucan.style.left = k.x + 'px';
  ucan.style.top = (k.y - 8) + 'px';
  $('ekran-oyun').appendChild(ucan);
  ucan.animate([
    { transform: 'translate(0,0) scale(0.6)' },
    { transform: 'translate(' + k.dx * 0.4 + 'px,' + (k.dy * 0.4 - 26) + 'px) scale(1.5)', offset: 0.45 },
    { transform: 'translate(' + k.dx + 'px,' + k.dy + 'px) scale(0.9)' }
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

// Ödül yalnız yıldız, renk damlası ve gözlük; cümlesi dokununca mesaj satırında görünür.
function odulCiz() {
  const sinir = sinirSon();
  // Bitmemiş tahtaya en az bir hamle daha gerekir.
  const hal = odulDurumu(yildizTablosu(), sira, durum.hamle + (kazandiMi(bolum, durum) ? 0 : 1), sinir);
  const cip = $('odulCipi');
  const kazanilan = yildizTablosu()[sira] || 0;
  // Sırada bekleyen gözlük: önce 2 yıldızlık, sonra 3 yıldızlık.
  const g = (kazanilan < 2 && mod !== 'zor' && bolumGozlugu(2)) || (kazanilan < 3 && bolumGozlugu(3)) || null;
  const html = SIMGE.yildiz + (mod === 'zor' || !RENKLER[sira + 1] ? '' : damla(RENKLER[sira + 1]));
  const anahtar = html + (g ? g.id : '') + pikselOrani();
  if (cip.dataset.html !== anahtar) {
    cip.innerHTML = html;
    if (g) cip.appendChild(gozlukSimgesi(g.id, 36, 20));
    cip.dataset.html = anahtar;
  }
  nitelik(cip, 'data-hal', hal);
  nitelik(cip, 'aria-label', odulCumlesi());
}

function odulCumlesi() {
  const sinir = sinirSon(), hal = $('odulCipi').dataset.hal;
  const kazanilan = yildizTablosu()[sira] || 0;
  const uc = bolumGozlugu(3), iki = mod === 'zor' ? null : bolumGozlugu(2);
  if (mod === 'zor') {
    if (hal === 'sende') return gozlukAdi(uc.id) + ' ✓';
    return hal === 'kacti' ? metin('odulKacti', { h: sinir }) : '★★★ ≤ ' + sinir + ': ' + gozlukAdi(uc.id);
  }
  if (hal === 'sende') return metin('odulSende', { renk: renkAdi(sira + 1) });
  // Gözlük bekliyorsa iki ödül kısaca yan yana.
  const parcalar = [];
  if (iki && kazanilan < 2) parcalar.push('★★ ≤ ' + Math.ceil(sinir * 1.5) + ': ' + gozlukAdi(iki.id));
  if (hal !== 'kacti' && (parcalar.length || uc)) {
    parcalar.push('★★★ ≤ ' + sinir + ': ' + renkAdi(sira + 1) + (uc ? ' + ' + gozlukAdi(uc.id) : ''));
  }
  if (parcalar.length) return parcalar.join(' · ');
  return metin(hal === 'kacti' ? 'odulKacti' : 'odulAcik', { h: sinir, renk: renkAdi(sira + 1) });
}

let odulSorusu = null; // ödül cümlesi gösterilirken dolu
$('odulCipi').addEventListener('click', function () {
  clearTimeout(sayimSorusu);
  sayimSorusu = null;
  clearTimeout(odulSorusu);
  odulSorusu = setTimeout(function () { odulSorusu = null; mesajCiz(); }, 4000);
  mesajCiz();
});

// Başlığa kalan genişlik: üst satırdaki düğmelerin arası.
let basligaKalan = 160;
// Tahtayı boş alana sığdırır. Keskin görünsün diye ekranın piksel oranıyla çizilir.
let tahtaOlcusu = '';
function boyutla(zorla) {
  const sahne = $('sahne');
  if (!bolum || !sahne.clientWidth) return; // ekran gizliyken ölçülemez
  const ust = document.querySelector('.oyunUst');
  const kalan = ust.clientWidth - ust.firstElementChild.offsetWidth - ust.lastElementChild.offsetWidth - 14;
  kareBoyu = Math.max(12, Math.floor(Math.min(
    (sahne.clientWidth - 6) / bolum.en,
    (sahne.clientHeight - 6) / (bolum.boy + 0.4),
    dokunmatik ? 128 : 76))); // telefon ve tablette tahta alanı sonuna kadar kullanır
  if (Math.abs(kalan - basligaKalan) > 1) { basligaKalan = kalan; guncelle(); }
  // Ölçü aynıysa yeniden kurulmaz: oyun sırasında yazı satırı oynayınca takılma olmasın.
  const tema = oyunTemasi();
  const olcu = [kareBoyu, pikselOrani(), bolum.zemin.join(), tema && tema.id].join('|');
  if (zorla || olcu !== tahtaOlcusu || gorunum.hazir().bolum !== bolum) {
    tahtaOlcusu = olcu;
    gorunum.kur(bolum, kareBoyu, pikselOrani(), tema);
  }
  masaCiz(tema);
  ciz(gorunenBoya());
}

// Yerin görünüşü yalnız ana bölümlerde; alıştırma ve meydan okuma atölyede kalır.
function oyunTemasi() { return mod === 'bolum' ? TEMALAR[yerSirasi(sira)] : null; }

// Masa: ekranın tamamını kaplayan durağan tuval. Yalnız yer ya da ölçü değişince çizilir.
let masaOlcusu = '';
function masaCiz(tema) {
  const tuval_ = $('masaTuvali'), ekran_ = $('ekran-oyun');
  if (tuval_.hidden === !!tema) tuval_.hidden = !tema;
  [['--cukur', tema && tema.cukur], ['--soluk', tema && '#e9ece4']].forEach(function (d) {
    if (d[1]) ekran_.style.setProperty(d[0], d[1]); else ekran_.style.removeProperty(d[0]);
  });
  if (!tema) { masaOlcusu = ''; return; }
  const W = window.innerWidth, H = window.innerHeight, oran = Math.min(2, pikselOrani());
  const s = $('sahne').getBoundingClientRect(), dis = ekran_.getBoundingClientRect();
  const hazir = gorunum.hazir();
  const secim = esyaSecimi(tema, levelSirasi(sira));
  const anahtar = [tema.id, levelSirasi(sira), W, H, oran, Math.round(s.left), Math.round(s.top), Math.round(s.width), Math.round(s.height), hazir.en, hazir.boy].join();
  if (anahtar === masaOlcusu) return;
  masaOlcusu = anahtar;
  tuval_.width = Math.ceil(W * oran);
  tuval_.height = Math.ceil(H * oran);
  const c = tuval_.getContext('2d');
  c.setTransform(oran, 0, 0, oran, 0, 0);
  temaMasaCiz(c, tema, W, H);
  esyaYerleri(s, dis, hazir.en, hazir.boy, W, H).forEach(function (y, i) {
    // Aynalı düzen: eşya tahtanın öbür yanına geçer.
    const x = secim.aynali ? (dis.left >= 90 ? W : s.left + s.right) - y.x - y.boyu : y.x;
    esyaCiz(c, secim.adlar[i], x, y.y, y.boyu);
  });
}

// Tahtanın çevresinde boş kalan yerlere en çok dört eşya; yer yoksa hiç.
function esyaYerleri(s, dis, en, boy, W, H) {
  const sol = s.left + (s.width - en) / 2, ust = s.top + (s.height - boy) / 2;
  const yerler = [];
  const koy = function (x, y, boyu) { if (boyu >= 34 && yerler.length < 4) yerler.push({ x: x, y: y, boyu: boyu }); };
  const kenar = dis.left; // geniş ekranda oyunun iki yanı
  if (kenar >= 90) {
    const b = Math.min(170, kenar * 0.7);
    koy((kenar - b) / 2, H * 0.6, b);
    koy(W - (kenar + b) / 2, H * 0.22, b);
    koy((kenar - b * 0.7) / 2, H * 0.2, b * 0.7);
    koy(W - (kenar + b * 0.7) / 2, H * 0.68, b * 0.7);
    return yerler;
  }
  const dikey = ust - s.top, yatay = sol - s.left;
  if (dikey >= yatay) { // üstte ve altta şerit
    const b = Math.min(96, dikey - 8);
    koy(s.left + s.width * 0.07, ust + boy + (dikey - b) / 2, b);
    koy(s.right - s.width * 0.07 - b, s.top + (dikey - b) / 2, b);
    koy(s.left + s.width * 0.16, s.top + (dikey - b * 0.8) / 2, b * 0.8);
    koy(s.right - s.width * 0.16 - b * 0.8, ust + boy + (dikey - b * 0.8) / 2, b * 0.8);
  } else { // iki yanda şerit
    const b = Math.min(96, yatay - 6);
    koy(s.left + (yatay - b) / 2, s.top + s.height * 0.62, b);
    koy(s.right - (yatay + b) / 2, s.top + s.height * 0.12, b);
    koy(s.left + (yatay - b * 0.8) / 2, s.top + s.height * 0.14, b * 0.8);
    koy(s.right - (yatay + b * 0.8) / 2, s.top + s.height * 0.66, b * 0.8);
  }
  return yerler;
}

// Karenin o an ızgaradaki yeri (kayarken iki kare arasında; zıplarken yukarıda).
function kareYeri() {
  if (!animasyon) return yolNoktasi(bolum.en, [durum.konum], null, 0);
  return yolNoktasi(bolum.en, animasyon.yol, animasyon.adimlar, animasyon.ilerleme);
}

// Kapılar: kayma boyunca hamlenin başındaki faz görünür, kare durunca değişir.
function gorunenFaz() { return animasyon ? animasyon.faz : durum.hamle % 2; }

// Küre, kare üstünden geçene kadar tahtada görünür.
function gorunenKureler() {
  return (bolum.kureler || []).filter(function (no) {
    return !durum.kureler.includes(no) ||
      animasyon !== null && animasyon.bekleyen.some(function (k) { return k.no === no; });
  });
}

function tahtaHazirMi() { return gorunum.hazir() !== null && gorunum.hazir().bolum === bolum; }

function ciz(boya) {
  if (!tahtaHazirMi()) return;
  gorunum.boya(boya, RENKLER[kayit.renk], kuruKume(), kirikKume());
  gorunum.kapi(gorunenFaz(), !suslerKapali());
  efektCizdir();
  kupCizdir();
}

function efektCizdir() {
  if (!tahtaHazirMi()) return;
  const simdi = performance.now();
  if (patlama) {
    patlama.oran = (simdi - patlama.basla) / 450;
    if (patlama.oran >= 1) patlama = null;
  }
  kiymiklar.forEach(function (k) { k.oran = (simdi - k.basla) / 280; });
  const savrulan = kiymiklar.filter(function (k) { return k.oran < 1; });
  const vardi = kiymiklar.length; // son parçalar da silinsin
  kiymiklar = savrulan;
  if (uyari) {
    uyari.oran = (simdi - uyari.basla) / UYARI_SURESI;
    if (uyari.oran >= 1) uyari = null;
  }
  const yer = animasyon ? kareYeri() : null;
  golge = !!(yer && yer.golge !== undefined);
  gorunum.efekt({
    kiymiklar: vardi ? savrulan : null,
    kureler: gorunenKureler(), zaman: suslerKapali() ? 0 : simdi,
    golge: golge ? { x: yer.x, y: yer.y, oran: yer.golge } : null, uyari: uyari,
    yol: ipucu && ipucu.yol, adimlar: ipucu && ipucu.adimlar, patlama: suslerKapali() ? null : patlama
  });
}

// Küpün yakınındaki (en çok iki buçuk kare) kürenin yönü.
function yakinKure(yer) {
  let en = 2.5, yon = null;
  gorunenKureler().forEach(function (no) {
    const dx = no % bolum.en - yer.x, dy = Math.floor(no / bolum.en) - yer.y, u = Math.hypot(dx, dy);
    if (u > 0 && u <= en) { en = u; yon = { x: dx / u, y: dy / u }; }
  });
  return yon;
}

function kupCizdir() {
  if (!tahtaHazirMi()) return;
  const yer = kareYeri(), simdi = performance.now();
  kupYuzu.yakin = animasyon ? null : yakinKure(yer);
  kupYuzu.ipucu = ipucu && ipucu.yon;
  kupYuzu.kaygili = mod !== 'ogretici' && durum.hamle > 0 && !kazandiMi(bolum, durum) &&
    sinirAn(durum.boyali.size) - durum.hamle === 1;
  kupYuzu.sikisti = !animasyon && sikistiMi();
  gorunum.kup(yer, {
    renk: RENKLER[kayit.renk], bakis: bakis, ezilme: ezilme ? ezilme.oran : 0,
    yuz: yuzHesapla(kupYuzu, simdi, suslerKapali())
  });
}

// Küre, ok ve halka: yalnız varsa, saniyede ~25 kez. Sekme gizliyken çizilmez.
function bostaCanlandir() {
  setTimeout(bostaCanlandir, 40);
  if (ekran !== 'oyun' || animasyon || suslerKapali() || document.hidden || !bolum) return;
  if (patlama || uyari || ipucu || kiymiklar.length || gorunenKureler().length) efektCizdir();
}

// Yüz: küçük bir tuval; çoğu an görünüş aynı kalır ve hiç çizilmez.
function yuzDongusu() {
  setTimeout(yuzDongusu, animasyon ? 200 : 60);
  if (ekran === 'oyun' && bolum && !animasyon && !ezilme && !document.hidden) kupCizdir();
}

document.addEventListener('keydown', function (olay) {
  if (olay.ctrlKey || olay.metaKey || olay.altKey) return; // tarayıcı kısayolları kalsın
  const tus = olay.key.toLowerCase();
  if (AltinKutlama.acik()) { // altın kutlama: tuş son hâle atlatır; sonra düğmeler, Esc kapatır
    if (tus === 'tab' || tus === 'shift') return;
    if (AltinKutlama.suruyor()) {
      olay.preventDefault();
      atlayanTus = olay.code;
      AltinKutlama.atla();
    } else if (tus === 'escape') { olay.preventDefault(); AltinKutlama.kapat(); }
    else if (atlayanTus === olay.code && olay.repeat) olay.preventDefault();
    return;
  }
  if (!$('soru').hidden) { // soru açıkken oyun tuşları işlemez; Esc vazgeçer
    if (tus === 'escape') { olay.preventDefault(); soruKapat(); }
    return;
  }
  if (hikayeAcik !== null) { // kartı kapatan tuş hamle yapmaz
    if (TUSLAR[tus] || ['enter', ' ', 'escape', 'z', 'r', 'f'].includes(tus)) {
      olay.preventDefault();
      if (olay.repeat) return;
      atlayanTus = olay.code;
      if (!['z', 'r', 'f'].includes(tus)) hikayeKapat();
    } else if ((tus === 'm' || tus === 'e') && !olay.repeat) sesDegistir(tus === 'm' ? 'muzik' : 'efekt');
    return;
  }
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

// Dokunmadan yapılabilen ses hazırlığı, sayfa açıldıktan sonra boş anda: ilk hamle takılmasın.
window.addEventListener('load', function () { Ses.isit(); });

// Parmakla (ya da fareyle) sürükleme: parmak kalkmadan art arda yön verilebilir.
// Hesap kurallar.js'teki surukle'de; burada yalnız tarayıcı olayları var.
let dokunma = null;
function esikler(olay) {
  const olcek = Math.min(window.innerWidth, window.innerHeight) / 390;
  const esik = Math.round(Math.max(22, Math.min(28, 24 * olcek)));
  return { esik: esik, ilk: olay.pointerType === 'mouse' ? 24 : 18 };
}
$('ekran-oyun').addEventListener('pointerdown', function (olay) {
  if (olay.isPrimary === false || olay.button > 0) return; // ikinci parmak yok sayılır
  if (olay.target.closest('button, a, input, #bitisPaneli, #kutlamaTuvali')) return;
  dokunma = surukleBaslat(olay.clientX, olay.clientY);
  dokunma.kimlik = olay.pointerId;
  dirilt();
});
window.addEventListener('pointermove', function (olay) {
  if (!dokunma || olay.pointerId !== dokunma.kimlik) return;
  if (olay.pointerType === 'mouse' && olay.buttons === 0) { dokunma = null; return; } // pencere dışında bırakılmış
  const e = esikler(olay);
  const yon = surukle(dokunma, olay.clientX, olay.clientY, hamleAlir(), e.esik, e.ilk);
  if (yon) oyna(yon);
});
// Çok hızlı savurmada ara hareket gelmeyebilir: parmak kalkınca da bakılır.
window.addEventListener('pointerup', function (olay) {
  if (!dokunma || olay.pointerId !== dokunma.kimlik) return;
  const yon = hamleAlir() ? surukleBitir(dokunma, olay.clientX, olay.clientY, esikler(olay).ilk) : null;
  dokunma = null;
  if (yon) oyna(yon);
});
window.addEventListener('pointercancel', function (olay) {
  if (dokunma && olay.pointerId === dokunma.kimlik) dokunma = null;
});
window.addEventListener('blur', function () { dokunma = null; });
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
  if (mod === 'zor') {
    if (sira === zorTur.bolumler.length - 1) { ekranAc('zor'); return; }
    zorAc(zorTur, sira + 1);
  } else if (sira === LEVELLER.length - 1) { ekranAc('bolumler'); return; }
  else bolumAc(sira + 1);
  $('sahne').focus(); // hikâye kartı açıksa ekran kapalıdır: odak kartta kalır
});
$('bolumDugmesi').addEventListener('click', function () {
  Ses.cal('tik');
  if (mod === 'zor') { ekranAc('zor'); return; }
  acikYer = yerSirasi(sira);
  ekranAc('leveller');
});
$('kullanDugmesi').addEventListener('click', function () {
  renkSec(sira + 1);
  bitisYaz();
  ciz(gorunenBoya());
  $('sonrakiDugmesi').focus();
});

// Oyun alanının boyu yazılara göre de değişebilir; alanı izleriz.
window.addEventListener('resize', function () { boyutla(true); });
if (window.ResizeObserver) new ResizeObserver(function () { boyutla(); }).observe($('sahne'));
['keydown', 'click'].forEach(function (tur) { window.addEventListener(tur, function () { if (bolum) dirilt(); }); });
// Telefon yan çevrilirse süren kutlamanın yerleri kayar: özet hemen gösterilir.
const dikDurus = window.matchMedia('(orientation: portrait)');
if (dikDurus.addEventListener) {
  dikDurus.addEventListener('change', function () { if (dokunmatik) Kutlama.atla(); });
}
