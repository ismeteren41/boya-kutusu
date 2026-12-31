// Oyunun kuralları. Burada ekran (DOM) yok; böylece kurallar tek başına denenebilir.
// Kare numarası = satır * genişlik + sütun (ızgarayı tek sıra liste gibi tutmak kolay).

const YONLER = {
  sag: { x: 1, y: 0 },
  sol: { x: -1, y: 0 },
  yukari: { x: 0, y: -1 },
  asagi: { x: 0, y: 1 }
};

const TERS_YON = { sag: 'sol', sol: 'sag', yukari: 'asagi', asagi: 'yukari' };
const YON_NO = { sag: 0, sol: 1, yukari: 2, asagi: 3 };

// ---- Özel kareler (hepsi zemindir, boyanır). ----
// S kum: durdurur. H bal: durdurur, baldan yalnız bir kare çıkılır. J jöle: bir kareyi atlatır.
// ^ v < > akıntı: yönü çevirir. u d l r rüzgâr: tersine girilmez ve çıkılmaz.
// a / c ışıklı kapı: 'a' faz 0'da, 'c' faz 1'de açık (faz = hamle sayısı % 2). 1 2 3 tünel çiftleri.
const AKINTI_YONU = { '^': 'yukari', v: 'asagi', '<': 'sol', '>': 'sag' };
const RUZGAR_YONU = { u: 'yukari', d: 'asagi', l: 'sol', r: 'sag' };
const OZEL_HARFLER = 'SacH^v<>J123udlr';

// Yazı haritasını ('#' duvar, '.' zemin, 'B' başlangıç, 'K' kütük köprü ve özel kareler) bölüme çevirir.
function bolumOku(harita) {
  const boy = harita.length;
  const en = boy ? harita[0].length : 0;
  const duvar = [];
  const zemin = [];
  const kopruler = [];
  const ozel = [];
  const tuneller = {};
  let baslangic = -1, ozelVar = false, kapiVar = false;

  harita.forEach(function (satir) {
    if (satir.length !== en) throw new Error('Satır uzunlukları farklı');
    for (const harf of satir) {
      if (!'#.BK'.includes(harf) && !OZEL_HARFLER.includes(harf)) throw new Error('Bilinmeyen harf: ' + harf);
      const no = duvar.length;
      duvar.push(harf === '#');
      ozel.push(OZEL_HARFLER.includes(harf) ? harf : null);
      if (OZEL_HARFLER.includes(harf)) ozelVar = true;
      if (harf === 'a' || harf === 'c') kapiVar = true;
      if (harf >= '1' && harf <= '3') (tuneller[harf] = tuneller[harf] || []).push(no);
      if (harf !== '#') zemin.push(no);
      if (harf === 'K') kopruler.push(no);
      if (harf === 'B') {
        if (baslangic !== -1) throw new Error('Birden fazla başlangıç var');
        baslangic = no;
      }
    }
  });
  if (baslangic === -1) throw new Error('Başlangıç (B) yok');
  const bolum = { en: en, boy: boy, duvar: duvar, zemin: zemin, baslangic: baslangic };
  if (kopruler.length) { // köprüsüz haritada bu alanlar hiç yoktur
    bolum.kopruler = kopruler;
    bolum.kopru = duvar.map(function (_, no) { return kopruler.includes(no); });
  }
  if (ozelVar) { // mekaniksiz haritada da öyle
    bolum.ozel = ozel;
    bolum.tunel = {};
    Object.keys(tuneller).forEach(function (rakam) {
      const c = tuneller[rakam];
      if (c.length !== 2) throw new Error('Tünel ' + rakam + ' tam iki kez olmalı');
      bolum.tunel[c[0]] = c[1];
      bolum.tunel[c[1]] = c[0];
    });
    if (kapiVar) bolum.kapi = true;
  }
  return bolum;
}

// Kütük köprü: kare üstünden kayar (köprü durdurmaz); ayrılınca kırılır ve duvar gibi
// durdurur. Ek durum yoktur: kırık = boyalı ve kare üstünde değil.
function kirikKopruler(bolum, boyali, konum) {
  if (!bolum.kopru) return null;
  return new Set(bolum.kopruler.filter(function (no) { return no !== konum && boyali.has(no); }));
}

function kapiAcikMi(harf, faz) { return harf === 'a' ? !faz : harf === 'c' ? !!faz : true; }

// Komşu kare; harita dışıysa -1.
function komsuKare(bolum, no, yon) {
  if (no < 0) return -1;
  const x = no % bolum.en + YONLER[yon].x, y = Math.floor(no / bolum.en) + YONLER[yon].y;
  return x < 0 || y < 0 || x >= bolum.en || y >= bolum.boy ? -1 : y * bolum.en + x;
}

// cur'dan no'ya yon ile girmeyi ne engelliyor: 'duvar', 'kuru', 'ruzgar', 'kapi', 'kopru' ya da null.
// konum, gecilen: bu hamlede ayrılınan köprü de kırıktır.
function girisEngeli(bolum, cur, no, yon, kapali, boyali, faz, konum, gecilen) {
  if (no < 0 || bolum.duvar[no]) return 'duvar';
  if (kapali && kapali.has(no)) return 'kuru';
  const o = bolum.ozel;
  if (o) {
    if (RUZGAR_YONU[o[cur]] === TERS_YON[yon] || RUZGAR_YONU[o[no]] === TERS_YON[yon]) return 'ruzgar';
    if (!kapiAcikMi(o[no], faz)) return 'kapi';
  }
  if (bolum.kopru && bolum.kopru[no] &&
      (no === konum || gecilen.includes(no) || (boyali && boyali.has(no)))) return 'kopru';
  return null;
}

// Kare hiç kımıldamıyorsa nedeni (ekranın tepkisi için).
function engelNedeni(bolum, konum, yon, kapali, boyali, faz) {
  return girisEngeli(bolum, konum, komsuKare(bolum, konum, yon), yon, kapali, boyali, faz, konum, []);
}

// Hareketin tek yürütücüsü. Geçilen (boyanan) kareleri sırayla verir.
// kapali: kurumuş boya (meydan okuma); o kareler de duvar sayılır.
// boyali: köprülü haritada şimdiki boya. faz: kapılı haritada hamle sayısı % 2.
// Özel kareli haritada ayrıca adimlar: her kare için { tur: 'kay'|'don'|'zipla'|'isin', yon }.
// Köprü ya da kapı yolu yalnız baştan kesebilir: kırık köprüde sonuç, sağlam yolun bir ön parçasıdır.
function kaydir(bolum, konum, yon, kapali, boyali, faz) {
  const o = bolum.ozel;
  const gecilen = [], adimlar = o ? [] : null;
  const yapiskan = o && o[konum] === 'H';
  const gorulen = o ? new Set() : null; // (kare, yön): sonsuz döngüde kare orada durur
  let cur = konum, d = yon;
  const ekle = function (no, tur) {
    gecilen.push(no);
    if (!adimlar) return;
    const once = adimlar.length ? adimlar[adimlar.length - 1].yon : yon;
    adimlar.push({ tur: tur || (once === d ? 'kay' : 'don'), yon: d });
  };
  let dur = false;
  while (!dur) {
    const no = komsuKare(bolum, cur, d);
    if (girisEngeli(bolum, cur, no, d, kapali, boyali, faz, konum, gecilen)) break;
    ekle(no);
    cur = no;
    if (!o) continue;
    if (yapiskan) break; // baldan çıkış bir karedir; varılan karenin etkisi çalışmaz
    while (true) { // girilen karenin etkisi
      const ad = cur * 4 + YON_NO[d], harf = o[cur];
      if (gorulen.has(ad) || harf === 'S' || harf === 'H') { dur = true; break; }
      gorulen.add(ad);
      if (AKINTI_YONU[harf]) d = AKINTI_YONU[harf];
      else if (harf === 'J') {
        const son = komsuKare(bolum, komsuKare(bolum, cur, d), d); // aradaki kareye dokunulmaz
        if (girisEngeli(bolum, cur, son, d, kapali, boyali, faz, konum, gecilen)) { dur = true; break; }
        ekle(son, 'zipla');
        cur = son;
        continue;
      } else if (bolum.tunel[cur] !== undefined) {
        cur = bolum.tunel[cur];
        ekle(cur, 'isin');
      }
      break;
    }
  }
  const sonuc = { gecilen: gecilen, durak: gecilen.length ? cur : konum };
  if (adimlar) sonuc.adimlar = adimlar;
  return sonuc;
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
  const sonuc = kaydir(bolum, durum.konum, yon, bolum.kurur ? durum.boyali : null, durum.boyali, durum.hamle % 2);
  if (sonuc.gecilen.length === 0) return null;
  if (bolum.kopru) { // bu hamlede ayrılınan (kırılan) köprüler; i: yoldaki sırası, 0 kalkılan kare
    sonuc.kirilan = [];
    [durum.konum].concat(sonuc.gecilen.slice(0, -1)).forEach(function (no, i) {
      if (bolum.kopru[no]) sonuc.kirilan.push({ no: no, i: i });
    });
  }
  durum.gecmis.push({ konum: durum.konum, boyali: new Set(durum.boyali), kureSayisi: durum.kureler.length });
  // Kürenin üstünden geçmek yeter; durmak gerekmez.
  sonuc.aldigi = sonuc.gecilen.filter(function (no, i) { // yol aynı kareden iki kez geçebilir
    return (bolum.kureler || []).includes(no) && !durum.kureler.includes(no) && sonuc.gecilen.indexOf(no) === i;
  });
  durum.kureler = durum.kureler.concat(sonuc.aldigi);
  sonuc.gecilen.forEach(function (no) { durum.boyali.add(no); });
  durum.konum = sonuc.durak;
  durum.hamle += 1;
  return sonuc;
}

// Gidilecek bir yön kaldı mı? (Kurumuş boyada kare sıkışabilir.)
function hareketVar(bolum, durum) {
  return Object.keys(YONLER).some(function (yon) {
    return kaydir(bolum, durum.konum, yon, bolum.kurur ? durum.boyali : null, durum.boyali, durum.hamle % 2).gecilen.length > 0;
  });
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

// ---- Bölüm (yer) ve level. Leveller tek sırada tutulur: 0-9 Liman, 10-19 Orman. ----
const BOLUM_BOYU = 10; // her bölümde kaç level
function yerSirasi(i) { return Math.floor(i / BOLUM_BOYU); } // kaçıncı bölüm (0'dan)
function levelSirasi(i) { return i % BOLUM_BOYU; }            // bölümün kaçıncı leveli (0'dan)
function yerYildizi(yildiz, yer) {
  let toplam = 0;
  for (let i = 0; i < BOLUM_BOYU; i++) toplam += yildiz[yer * BOLUM_BOYU + i] || 0;
  return toplam;
}

// ---- Level kilidi: saklanmaz, yıldızlardan hesaplanır. ----
// En yüksek yıldızlı bölümün bir sonrasına kadar hepsi açık (eski kayıtta boşluk olsa da).
function acikBolumSayisi(yildiz, toplam) {
  let son = -1;
  for (let i = 0; i < toplam; i++) if (yildiz[i] > 0) son = i;
  return Math.min(toplam, son + 2);
}
function bolumAcik(yildiz, no, toplam) { return no >= 0 && no < acikBolumSayisi(yildiz, toplam); }
// Bölüm bitince "kaldığı yer": sonraki yıldızsızsa oraya geçer.
function sonrakiSon(yildiz, sira, toplam) { return sira + 1 < toplam && !yildiz[sira + 1] ? sira + 1 : sira; }

// ---- Menüdeki gezinti: çözüm değil, tohumlu rastgele geçerli hamleler. ----
function tohumlu(tohum) {
  let s = tohum >>> 0;
  return function () {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// En çok 6-10 hamle: hemen geri dönmez, bölümü bitirmez, bitmeye bir hamle de bırakmaz.
// Küçük haritada bu kadar yol yoksa daha kısa kalır. Ucuz: arama yapmaz.
function gezinti(bolum, tohum) {
  const rastgele = tohumlu(tohum), istenen = 6 + Math.floor(rastgele() * 5);
  const yonler = Object.keys(YONLER);
  const tehlikeli = function (konum, boya, faz) {
    return boya.size >= bolum.zemin.length || yonler.some(function (y) {
      const g = kaydir(bolum, konum, y, null, boya, faz).gecilen;
      return new Set([...boya, ...g]).size >= bolum.zemin.length;
    });
  };
  let enIyi = [];
  for (let deneme = 0; deneme < 60 && enIyi.length < istenen; deneme++) {
    let konum = bolum.baslangic, onceki = null;
    const boya = new Set([konum]), yol = [];
    while (yol.length < istenen) {
      const faz = yol.length % 2;
      const adimlari = function (liste) {
        return liste.map(function (y) {
          const s = kaydir(bolum, konum, y, null, boya, faz);
          return { yon: y, s: s, boya: new Set([...boya, ...s.gecilen]) };
        }).filter(function (a) { return a.s.gecilen.length && !tehlikeli(a.s.durak, a.boya, 1 - faz); });
      };
      let adaylar = adimlari(yonler.filter(function (y) { return y !== TERS_YON[onceki]; }));
      // Özel karelerde tek çıkış geri dönmek olabilir (kum, bal); yoksa gezinti bir hamlede biter.
      if (!adaylar.length && bolum.ozel && onceki) adaylar = adimlari([TERS_YON[onceki]]);
      if (!adaylar.length) break;
      const yeni = adaylar.filter(function (a) { return a.boya.size > boya.size; });
      const liste = yeni.length && rastgele() < 0.85 ? yeni : adaylar;
      const secim = liste[Math.floor(rastgele() * liste.length)];
      const hamle = { yon: secim.yon, yol: [konum].concat(secim.s.gecilen) };
      if (secim.s.adimlar) hamle.adimlar = secim.s.adimlar;
      yol.push(hamle);
      secim.s.gecilen.forEach(function (no) { boya.add(no); });
      konum = secim.s.durak;
      onceki = secim.yon;
    }
    if (yol.length > enIyi.length) enIyi = yol;
  }
  return enIyi;
}

// Kaymanın süresi (ms): yol uzadıkça artar ama alt ve üst sınırın dışına çıkmaz.
function kaymaSuresi(kareSayisi, kareBasi, enKisa, enUzun) {
  return Math.min(enUzun, Math.max(enKisa, kareSayisi * kareBasi));
}

// Kayma süresinde geçen zaman: bir ekran karesi en çok 50 ms sayılır. Kare az gelen ya da
// takılan cihazda da küp yol boyunca görünür (ışınlanmaz); normal hızda süre aynıdır.
const EN_UZUN_ADIM = 50;
function ilerlemeAdimi(gecen, aralik) { return gecen + Math.max(0, Math.min(EN_UZUN_ADIM, aralik)); }

// Kare kayarken ya da durduktan sonraki dinlenmede yeni hamle alınmaz.
function hamleKilitli(kayiyor, simdi, dinlenmeBitis) {
  return kayiyor || simdi < dinlenmeBitis;
}

// Kapılı haritada arama düğümü (kare, faz) çiftidir: faz 1 için kare numarasına tahtanın
// boyu eklenir. Kapısız haritada düğüm kare numarasının kendisidir.
function dugumNo(bolum, konum, faz) { return bolum.kapi && faz ? konum + bolum.duvar.length : konum; }
function dugumKaresi(bolum, dugum) { return dugum % bolum.duvar.length; }
function dugumFazi(bolum, dugum) { return dugum >= bolum.duvar.length ? 1 : 0; }

// Başlangıçtan (ve verilirse ek düğümden) gidilebilen her durak için dört yöndeki hamleleri çıkarır.
// "maske": geçilen karelerin bit olarak yazılmışı (BigInt, 64'ten fazla kareye yetsin diye).
// Köprülü hamlede "kesik": yoldaki her köprü için, o köprü kırıksa hamlenin kısalmış hali.
function durakHaritasi(bolum, ek) {
  const bit = new Map();
  bolum.zemin.forEach(function (no, sira) { bit.set(no, 1n << BigInt(sira)); });

  const duraklar = new Map();
  const sirada = ek === undefined ? [bolum.baslangic] : [ek, bolum.baslangic];
  while (sirada.length) {
    const dugum = sirada.pop();
    if (duraklar.has(dugum)) continue;
    const konum = dugumKaresi(bolum, dugum), faz = dugumFazi(bolum, dugum);
    const hamleler = [];
    for (const yon in YONLER) {
      const sonuc = kaydir(bolum, konum, yon, null, null, faz);
      if (!sonuc.gecilen.length) continue;
      let maske = 0n, once = konum;
      const kesik = [];
      sonuc.gecilen.forEach(function (no) {
        if (bolum.kopru && bolum.kopru[no]) {
          const d = dugumNo(bolum, once, 1 - faz);
          kesik.push({ bit: bit.get(no), yon: yon, durak: d, maske: maske });
          if (maske) sirada.push(d);
        }
        maske |= bit.get(no);
        once = no;
      });
      const hamle = { yon: yon, durak: dugumNo(bolum, sonuc.durak, 1 - faz), maske: maske };
      if (kesik.length) hamle.kesik = kesik;
      hamleler.push(hamle);
      sirada.push(hamle.durak);
    }
    duraklar.set(dugum, hamleler);
  }
  const hepsi = (1n << BigInt(bolum.zemin.length)) - 1n;
  return { duraklar: duraklar, bit: bit, hepsi: hepsi };
}

// Bu boyayla hamle nereye varır: yoldaki ilk kırık köprüde kesilir; hiç kımıldamıyorsa null.
function kayma(hamle, boya) {
  if (!hamle.kesik) return hamle;
  for (const k of hamle.kesik) if (boya & k.bit) return k.maske ? k : null;
  return hamle;
}

// En az kaç hamlede biteceğini bulur (genişlik öncelikli arama: önce 1 hamlelik
// bütün olasılıklar, sonra 2 hamlelikler... İlk bulunan çözüm en kısasıdır).
// Sonuç: hamle sayısı; çözülemiyorsa -1; arama sınırı aşılırsa null.
// İstenirse başlangıç yerine yarım bir tahtadan (konum, boyali, faz) da çözer.
function coz(bolum, sinir, konum, boyali, faz) {
  sinir = sinir || 3000000;
  if (konum === undefined) konum = bolum.baslangic;
  const kare = konum;
  konum = dugumNo(bolum, kare, faz);
  const h = durakHaritasi(bolum, konum);
  let ilkBoya = 0n;
  (boyali || [kare]).forEach(function (no) { ilkBoya |= h.bit.get(no); });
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
      for (const ham of h.duraklar.get(konum)) {
        const secenek = ham.kesik ? kayma(ham, boya) : ham;
        if (!secenek) continue;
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
  // Kapı, akıntı, rüzgâr gibi tek yönlü karelerde ucuz denetim haksız yere "adil değil" der:
  // geride kalan kare çoktan boyanmış olabilir. Onlarda da durumlar tek tek gezilir.
  if (bolum.kopru || bolum.ozel) return adilKoprulu(bolum, h);
  for (const ilk of h.duraklar.keys()) {
    const gezilen = new Set();
    const sirada = [ilk];
    let boya = h.bit.get(dugumKaresi(bolum, ilk));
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

// Köprülü haritada gidilebilecek yerler kırık köprülere bağlıdır. Çıkmaz = ulaşılan bir
// durumdan artık hiçbir yeni kare boyanamaması. Boya yalnız arttığı için, böyle bir durum
// yoksa her yerden bitirilir.
function adilKoprulu(bolum, h) {
  let kopruler = 0n;
  (bolum.kopruler || []).forEach(function (no) { kopruler |= h.bit.get(no); });
  const bellek = new Map();
  // Bu durak ve kırık köprü kümesinden boyanabilecek bütün kareler.
  const erisim = function (konum, kirik) {
    const ad = konum + ':' + kirik;
    let u = bellek.get(ad);
    if (u !== undefined) return u;
    u = 0n;
    const gorulen = new Set([ad]), sirada = [[konum, kirik]];
    while (sirada.length) {
      const s = sirada.pop();
      for (const ham of h.duraklar.get(s[0])) {
        const m = kayma(ham, s[1]);
        if (!m) continue;
        u |= m.maske;
        const k = s[1] | (m.maske & kopruler), a = m.durak + ':' + k;
        if (!gorulen.has(a)) { gorulen.add(a); sirada.push([m.durak, k]); }
      }
    }
    bellek.set(ad, u);
    return u;
  };
  // Önce ucuz yeterli koşul: her (durak, kırık küme) için kalan her kare erişilebiliyorsa adil.
  const ilkBoya = h.bit.get(bolum.baslangic);
  const gorulen = new Set(), sirada = [[bolum.baslangic, 0n]];
  let kuskulu = false;
  while (sirada.length && !kuskulu) {
    const s = sirada.pop();
    if ((erisim(s[0], s[1]) | s[1] | ilkBoya) !== h.hepsi) kuskulu = true;
    for (const ham of h.duraklar.get(s[0])) {
      const m = kayma(ham, s[1]);
      if (!m) continue;
      const k = s[1] | (m.maske & kopruler), a = m.durak + ':' + k;
      if (!gorulen.has(a)) { gorulen.add(a); sirada.push([m.durak, k]); }
    }
  }
  if (!kuskulu) return true;
  // Kesin denetim: bütün (durak, boya) durumları. Sınır aşılırsa "adil" denmez.
  const durumlar = new Set(), kuyruk = [[bolum.baslangic, ilkBoya]];
  for (let i = 0; i < kuyruk.length; i++) {
    const konum = kuyruk[i][0], boya = kuyruk[i][1];
    if (boya !== h.hepsi && (erisim(konum, boya & kopruler) & ~boya) === 0n) return false;
    for (const ham of h.duraklar.get(konum)) {
      const m = kayma(ham, boya);
      if (!m) continue;
      const yeni = boya | m.maske, a = m.durak + ':' + yeni;
      if (!durumlar.has(a)) { durumlar.add(a); kuyruk.push([m.durak, yeni]); }
    }
    if (kuyruk.length > 3000000) return false;
  }
  return true;
}

// Parmağın gittiği yol eşiği geçince yön; geçmediyse null (dokunuş hamle sayılmasın).
function kaydirmaYonu(dx, dy, esik) {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < esik) return null;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'sag' : 'sol';
  return dy > 0 ? 'asagi' : 'yukari';
}

// ---- Parmak kalkmadan sürükleme. Saf hesap: ekran yok. ----
// Çapa parmağın en çok bir eşik gerisinden gelir; baskın eksende eşik aşılınca hamle.

const SURUKLEME = { ilkOran: 1.2, donusOrani: 1.6, ayniOran: 1.3, mesgulPay: 0.6 };

function surukleBaslat(x, y) {
  return { x0: x, y0: y, x: x, y: y, ax: x, ay: y, son: null, mesgulGecti: false };
}

// Çapayı parmağa, aradaki yol en çok "uzak" olacak kadar yaklaştırır.
function capaCek(s, x, y, uzak) {
  const dx = x - s.ax, dy = y - s.ay, boy = Math.hypot(dx, dy);
  if (boy <= uzak) return;
  s.ax = x - dx * uzak / boy;
  s.ay = y - dy * uzak / boy;
}

// Parmak (x, y)'ye geldi. bos: küp hamle alabilir mi. İlk hamlede eşik daha kısadır.
// Dönen: yön ya da null. Meşgulken gelen hareket sıraya girmez.
function surukle(s, x, y, bos, esik, ilkEsik) {
  s.x = x;
  s.y = y;
  if (!bos) {
    // Pay bir eşikten kısa: küp boşalınca titreme değil, gerçek hareket gerekir.
    if (Math.hypot(x - s.ax, y - s.ay) >= (s.son ? esik : ilkEsik)) s.mesgulGecti = true;
    capaCek(s, x, y, esik * SURUKLEME.mesgulPay);
    return null;
  }
  const dx = x - s.ax, dy = y - s.ay;
  const yatay = Math.abs(dx) >= Math.abs(dy);
  const buyuk = Math.max(Math.abs(dx), Math.abs(dy)), kucuk = Math.min(Math.abs(dx), Math.abs(dy));
  if (buyuk < (s.son ? esik : ilkEsik)) return null;
  const yon = yatay ? (dx > 0 ? 'sag' : 'sol') : (dy > 0 ? 'asagi' : 'yukari');
  // Eksen değiştirmek daha belirgin bir hareket ister: çapraz titreme yön değiştirmesin.
  const oran = !s.son ? SURUKLEME.ilkOran
    : (s.son === 'sag' || s.son === 'sol') === yatay ? SURUKLEME.ayniOran : SURUKLEME.donusOrani;
  if (buyuk < kucuk * oran) { capaCek(s, x, y, esik * 1.5); return null; }
  s.ax = x;
  s.ay = y;
  // Küp hep duvara kadar gider: aynı yöne sürmek yalnız duvara vurmak olurdu, susulur.
  if (yon === s.son) return null;
  s.son = yon;
  return yon;
}

// Parmak kalktı: hiç hamle çıkmamış kısa savurma eskisi gibi sayılır.
function surukleBitir(s, x, y, ilkEsik) {
  return s.son || s.mesgulGecti ? null : kaydirmaYonu(x - s.x0, y - s.y0, ilkEsik);
}
