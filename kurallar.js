// Oyunun kuralları. Burada ekran (DOM) yok; böylece kurallar tek başına denenebilir.
// Kare numarası = satır * genişlik + sütun (ızgarayı tek sıra liste gibi tutmak kolay).

const YONLER = {
  sag: { x: 1, y: 0 },
  sol: { x: -1, y: 0 },
  yukari: { x: 0, y: -1 },
  asagi: { x: 0, y: 1 }
};

// Yazı haritasını ('#' duvar, '.' zemin, 'B' başlangıç) bölüme çevirir.
function bolumOku(harita) {
  const boy = harita.length;
  const en = boy ? harita[0].length : 0;
  const duvar = [];
  const zemin = [];
  let baslangic = -1;

  harita.forEach(function (satir) {
    if (satir.length !== en) throw new Error('Satır uzunlukları farklı');
    for (const harf of satir) {
      if (!'#.B'.includes(harf)) throw new Error('Bilinmeyen harf: ' + harf);
      const no = duvar.length;
      duvar.push(harf === '#');
      if (harf !== '#') zemin.push(no);
      if (harf === 'B') {
        if (baslangic !== -1) throw new Error('Birden fazla başlangıç var');
        baslangic = no;
      }
    }
  });
  if (baslangic === -1) throw new Error('Başlangıç (B) yok');
  return { en: en, boy: boy, duvar: duvar, zemin: zemin, baslangic: baslangic };
}

// Kareyi duvara çarpana kadar kaydırır. Geçilen kareleri sırayla verir.
function kaydir(bolum, konum, yon) {
  const adim = YONLER[yon];
  let x = konum % bolum.en;
  let y = Math.floor(konum / bolum.en);
  const gecilen = [];
  while (true) {
    x += adim.x;
    y += adim.y;
    if (x < 0 || y < 0 || x >= bolum.en || y >= bolum.boy) break;
    const no = y * bolum.en + x;
    if (bolum.duvar[no]) break;
    gecilen.push(no);
  }
  const durak = gecilen.length ? gecilen[gecilen.length - 1] : konum;
  return { gecilen: gecilen, durak: durak };
}

function durumOlustur(bolum) {
  return {
    konum: bolum.baslangic,
    boyali: new Set([bolum.baslangic]),
    hamle: 0,
    gecmis: [], // geri alabilmek için eski hâller
    kureler: [],   // alınan kürelerin kare numaraları, alınış sırasıyla
    kullanilan: 0  // harcanan kullanım: listenin ilk bu kadar küresi boştur
  };
}

// Hamleyi uygular. Kare kımıldamıyorsa null döner ve hamle sayılmaz.
function hamleYap(bolum, durum, yon) {
  const sonuc = kaydir(bolum, durum.konum, yon);
  if (sonuc.gecilen.length === 0) return null;
  durum.gecmis.push({ konum: durum.konum, boyali: new Set(durum.boyali), kureSayisi: durum.kureler.length });
  // Kürenin üstünden geçmek yeter; durmak gerekmez.
  sonuc.aldigi = sonuc.gecilen.filter(function (no) {
    return (bolum.kureler || []).includes(no) && !durum.kureler.includes(no);
  });
  durum.kureler = durum.kureler.concat(sonuc.aldigi);
  sonuc.gecilen.forEach(function (no) { durum.boyali.add(no); });
  durum.konum = sonuc.durak;
  durum.hamle += 1;
  return sonuc;
}

function geriAl(durum) {
  const onceki = durum.gecmis.pop();
  if (!onceki) return false;
  durum.konum = onceki.konum;
  durum.boyali = onceki.boyali;
  // Harcanan küre yerine dönmez (yoksa yeniden kullanılırdı); harcanmamışı döner.
  durum.kureler = durum.kureler.slice(0, Math.max(durum.kullanilan, onceki.kureSayisi));
  durum.hamle -= 1;
  return true;
}

// Küre yerleri haritadan ayrı verilir: [[sütun, satır], ...]. Küresiz bölümde boş kalır.
function kureKoy(bolum, yerler) {
  if (yerler) bolum.kureler = yerler.map(function (y) { return y[1] * bolum.en + y[0]; });
  return bolum;
}

// Kalan kullanım: toplanan küre eksi harcanan.
function kullanimSayisi(durum) {
  return durum.kureler.length - durum.kullanilan;
}

// 'gizli': bu bölümde küre yok. 'yok': elde kullanım yok, tahtada küre var.
// 'hazir'. 'kullanildi': bütün küreler alındı ve harcandı.
function yetenekHali(bolum, durum) {
  if (!bolum.kureler) return 'gizli';
  if (kullanimSayisi(durum) > 0) return 'hazir';
  return durum.kureler.length === bolum.kureler.length ? 'kullanildi' : 'yok';
}

// Her küre bir kullanım. Kare kımıldamaz, hamle sayılmaz.
function yetenekKullan(bolum, durum) {
  if (yetenekHali(bolum, durum) !== 'hazir') return false;
  durum.kullanilan += 1;
  return true;
}

// ---- Boya sayacı: her 10 yeni kare, 3 yıldız sınırına +1 hamle. ----
// Her şey boyalı kare sayısından hesaplanır: geri alınca boya da hak da kendiliğinden döner.
const SAYAC_KARE = 10;

// Başlangıç karesi sayılmaz; yeniden boyanan kare kümeye ikinci kez girmez.
function boyaHakki(boyaliSayisi) { return Math.floor((boyaliSayisi - 1) / SAYAC_KARE); }
function sayacDolulugu(boyaliSayisi) { return (boyaliSayisi - 1) % SAYAC_KARE; }
function anlikSinir(enAz, boyaliSayisi) { return enAz + boyaHakki(boyaliSayisi); }
// Bölüm ancak her yer boyanınca biter; bu yüzden bitişteki sınır baştan bellidir.
function sonSinir(bolum, enAz) { return anlikSinir(enAz, bolum.zemin.length); }

// 3 yıldız ancak hamleler sınırı doldurduysa kesin kaçmıştır (bitmemiş tahtaya
// en az bir hamle daha gerekir). Daha azında "kaçtı" denmez.
function ucYildizKacti(hamle, sinir, bitti) {
  return bitti ? hamle > sinir : hamle >= sinir;
}

// İleri Görüş'ün sözü: en kısa kalanla sınırın içinde kalınıyor mu?
function ucYildizMumkun(hamle, kalan, sinir) { return hamle + kalan <= sinir; }

function kazandiMi(bolum, durum) {
  return bolum.zemin.every(function (no) { return durum.boyali.has(no); });
}

// Kaymanın süresi (ms): yol uzadıkça artar ama alt ve üst sınırın dışına çıkmaz.
function kaymaSuresi(kareSayisi, kareBasi, enKisa, enUzun) {
  return Math.min(enUzun, Math.max(enKisa, kareSayisi * kareBasi));
}

// Kare kayarken ya da durduktan sonraki dinlenmede yeni hamle alınmaz.
function hamleKilitli(kayiyor, simdi, dinlenmeBitis) {
  return kayiyor || simdi < dinlenmeBitis;
}

// Başlangıçtan gidilebilen her durak için dört yöndeki hamleleri çıkarır.
// "maske": geçilen karelerin bit olarak yazılmışı (BigInt, 64'ten fazla kareye yetsin diye).
function durakHaritasi(bolum) {
  const bit = new Map();
  bolum.zemin.forEach(function (no, sira) { bit.set(no, 1n << BigInt(sira)); });

  const duraklar = new Map();
  const sirada = [bolum.baslangic];
  while (sirada.length) {
    const konum = sirada.pop();
    if (duraklar.has(konum)) continue;
    const hamleler = [];
    for (const yon in YONLER) {
      const sonuc = kaydir(bolum, konum, yon);
      if (!sonuc.gecilen.length) continue;
      let maske = 0n;
      sonuc.gecilen.forEach(function (no) { maske |= bit.get(no); });
      hamleler.push({ yon: yon, durak: sonuc.durak, maske: maske });
      sirada.push(sonuc.durak);
    }
    duraklar.set(konum, hamleler);
  }
  const hepsi = (1n << BigInt(bolum.zemin.length)) - 1n;
  return { duraklar: duraklar, bit: bit, hepsi: hepsi };
}

// En az kaç hamlede biteceğini bulur (genişlik öncelikli arama: önce 1 hamlelik
// bütün olasılıklar, sonra 2 hamlelikler... İlk bulunan çözüm en kısasıdır).
// Sonuç: hamle sayısı; çözülemiyorsa -1; arama sınırı aşılırsa null.
// İstenirse başlangıç yerine yarım bir tahtadan (konum, boyali) da çözer.
function coz(bolum, sinir, konum, boyali) {
  sinir = sinir || 3000000;
  const h = durakHaritasi(bolum);
  if (konum === undefined) konum = bolum.baslangic;
  let ilkBoya = 0n;
  (boyali || [konum]).forEach(function (no) { ilkBoya |= h.bit.get(no); });
  if (ilkBoya === h.hepsi) return 0;

  // Aynı yerde aynı boyayla ikinci kez bulunmayı atlarız.
  const gorulen = new Map();
  h.duraklar.forEach(function (_, no) { gorulen.set(no, new Set()); });
  gorulen.get(konum).add(ilkBoya);

  let simdiki = [[konum, ilkBoya]];
  let toplam = 1;
  for (let hamle = 1; simdiki.length; hamle++) {
    const sonraki = [];
    for (const [konum, boya] of simdiki) {
      for (const secenek of h.duraklar.get(konum)) {
        const yeni = boya | secenek.maske;
        if (yeni === h.hepsi) return hamle;
        const kume = gorulen.get(secenek.durak);
        if (kume.has(yeni)) continue;
        kume.add(yeni);
        sonraki.push([secenek.durak, yeni]);
        if (++toplam > sinir) return null;
      }
    }
    simdiki = sonraki;
  }
  return -1;
}

// Oyuncu hiçbir zaman çıkmaza girmesin: ulaşılabilen her duraktan bakınca
// bütün zemin kareleri hâlâ boyanabiliyor olmalı.
function adilMi(bolum) {
  const h = durakHaritasi(bolum);
  for (const ilk of h.duraklar.keys()) {
    const gezilen = new Set();
    const sirada = [ilk];
    let boya = h.bit.get(ilk);
    while (sirada.length) {
      const konum = sirada.pop();
      if (gezilen.has(konum)) continue;
      gezilen.add(konum);
      for (const secenek of h.duraklar.get(konum)) {
        boya |= secenek.maske;
        sirada.push(secenek.durak);
      }
    }
    // Duraktaki kare zaten boyalıdır; geri kalanı buradan erişilebilmeli.
    if (boya !== h.hepsi) return false;
  }
  return true;
}

// Parmağın gittiği yol eşiği geçince yön; geçmediyse null (dokunuş hamle sayılmasın).
function kaydirmaYonu(dx, dy, esik) {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < esik) return null;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'sag' : 'sol';
  return dy > 0 ? 'asagi' : 'yukari';
}
