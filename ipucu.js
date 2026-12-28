// "İleri Görüş": bulunduğun yerden en kısa bitiriş yolunun ilk hamlesini bulur.
// coz ile aynı genişlik öncelikli aramadır; farkı hızıdır: boya BigInt yerine iki
// tam sayıda (alt, ust) tutulur ve iş parça parça yapılır ki sayfa donmasın.
// Ekran (DOM) yok.

const IPUCU_SINIR = 1 << 20;      // en çok bu kadar farklı durum tutulur
const IPUCU_YER = 1 << 21;        // tekrar denetimi tablosu (sınırın iki katı)
let ipucuDeposu = null;           // büyük diziler bir kez ayrılır, sonra yeniden kullanılır

function ipucuDepo() {
  if (!ipucuDeposu) {
    ipucuDeposu = {
      tablo: new Int32Array(IPUCU_YER), // 0 boş; yoksa kuyruk sırası + 1
      durak: new Uint16Array(IPUCU_SINIR), // (kare, faz) düğümü 64'ü aşabilir
      alt: new Int32Array(IPUCU_SINIR),
      ust: new Int32Array(IPUCU_SINIR),
      ilk: new Uint8Array(IPUCU_SINIR)  // bu duruma hangi ilk hamleyle gelindi
    };
  }
  return ipucuDeposu;
}

// Aramayı hazırlar. Dönen işlevi "kaç milisaniye çalışabilirsin" diye çağır:
// bitmediyse null, bittiyse { hamle: kalan en az hamle, yon: ilk hamle } verir.
// Aynı anda yalnız bir arama sürdürülür (depo ortaktır).
function ipucuAramasi(bolum, konum, boyali, faz) {
  const sira = new Map(); // kare no -> zemin sırası (bit numarası)
  bolum.zemin.forEach(function (no, i) { sira.set(no, i); });

  // Kaymaları baştan hesapla: her durağın hamleleri ve boyadığı bitler.
  const ilkDugum = dugumNo(bolum, konum, faz); // düğüm: (kare, faz)
  const duraklar = [ilkDugum];
  const durakNo = new Map([[ilkDugum, 0]]);
  const numarala = function (no) {
    if (!durakNo.has(no)) { durakNo.set(no, duraklar.length); duraklar.push(no); }
    return durakNo.get(no);
  };
  const hamleler = [];
  for (let d = 0; d < duraklar.length; d++) {
    const liste = [];
    const kare = dugumKaresi(bolum, duraklar[d]), simdikiFaz = dugumFazi(bolum, duraklar[d]);
    for (const yon in YONLER) {
      const s = kaydir(bolum, kare, yon, null, null, simdikiFaz);
      if (!s.gecilen.length) continue;
      const bit = bitler(s.gecilen);
      const hamle = { yon: yon, durak: numarala(dugumNo(bolum, s.durak, 1 - simdikiFaz)), alt: bit[0], ust: bit[1] };
      if (bolum.kopru) { // yoldaki köprü kırıksa hamle ondan önce biter
        const kesik = [];
        s.gecilen.forEach(function (no, i) {
          if (!bolum.kopru[no]) return;
          const k = bitler([no]), on = bitler(s.gecilen.slice(0, i));
          kesik.push({ kAlt: k[0], kUst: k[1], alt: on[0], ust: on[1], yon: yon,
            durak: i ? numarala(dugumNo(bolum, s.gecilen[i - 1], 1 - simdikiFaz)) : -1 });
        });
        if (kesik.length) hamle.kesik = kesik;
      }
      liste.push(hamle);
    }
    hamleler.push(liste);
  }

  function bitler(kareler) {
    let alt = 0, ust = 0;
    kareler.forEach(function (no) {
      const i = sira.get(no);
      if (i < 32) alt |= 1 << i; else ust |= 1 << (i - 32);
    });
    return [alt, ust];
  }

  const hepsi = bitler(bolum.zemin);
  const ilkBoya = bitler(Array.from(boyali));
  if (ilkBoya[0] === hepsi[0] && ilkBoya[1] === hepsi[1]) {
    return function () { return { hamle: 0, yon: null }; };
  }

  const depo = ipucuDepo();
  const tablo = depo.tablo;
  tablo.fill(0);
  depo.durak[0] = 0;
  depo.alt[0] = ilkBoya[0];
  depo.ust[0] = ilkBoya[1];
  let bas = 0, son = 1;     // kuyruk: bas'tan okunur, son'a eklenir
  let katSonu = 1;          // aynı hamle sayısındaki durumların bittiği yer
  let derinlik = 1;
  const ilkHamleler = hamleler[0];

  return function (butce) {
    const basla = Date.now();
    while (bas < son) {
      if ((bas & 255) === 0 && Date.now() - basla >= butce) return null;
      if (bas === katSonu) { katSonu = son; derinlik++; }
      const liste = hamleler[depo.durak[bas]];
      for (let i = 0; i < liste.length; i++) {
        let h = liste[i];
        if (h.kesik) {
          for (let k = 0; k < h.kesik.length; k++) {
            if ((depo.alt[bas] & h.kesik[k].kAlt) | (depo.ust[bas] & h.kesik[k].kUst)) { h = h.kesik[k]; break; }
          }
          if (h.durak < 0) continue; // ilk kare kırık köprü: kımıldamaz
        }
        const alt = depo.alt[bas] | h.alt, ust = depo.ust[bas] | h.ust;
        const ilk = bas === 0 ? i : depo.ilk[bas];
        if (alt === hepsi[0] && ust === hepsi[1]) return { hamle: derinlik, yon: ilkHamleler[ilk].yon };
        // Aynı yerde aynı boyayla daha önce bulunduysak atla.
        let yer = (Math.imul(alt, 0x9E3779B1) ^ Math.imul(ust ^ (h.durak << 26) ^ (h.durak >> 6), 0x85EBCA77)) >>> 11;
        let kayit_;
        while ((kayit_ = tablo[yer]) !== 0) {
          const j = kayit_ - 1;
          if (depo.alt[j] === alt && depo.ust[j] === ust && depo.durak[j] === h.durak) break;
          yer = (yer + 1) & (IPUCU_YER - 1);
        }
        if (kayit_ !== 0) continue;
        if (son === IPUCU_SINIR) return { hamle: -1, yon: null };
        depo.durak[son] = h.durak;
        depo.alt[son] = alt;
        depo.ust[son] = ust;
        depo.ilk[son] = ilk;
        tablo[yer] = ++son;
      }
      bas++;
    }
    return { hamle: -1, yon: null };
  };
}

// Beklemeden sonuç isteyenler için (testler ve menüdeki küçük tahta).
function ipucuHemen(bolum, konum, boyali, faz) {
  return ipucuAramasi(bolum, konum, boyali, faz)(Infinity);
}
