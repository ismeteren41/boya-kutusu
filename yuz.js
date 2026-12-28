// Küpün yüzü ve halleri. Saf hesap: aynı olaylar ve an hep aynı yüzü verir (test.html dener).
// Ekran yok; çizim cizim.js içindeki kupCiz'de.

const YUZ_BAKINMA = 6000;  // girdi gelmezse (ms): etrafa bakar
const YUZ_SIKILMA = 12000; // sıkılır
const YUZ_UYKU = 25000;    // uyur
const UZUN_KAYMA = 4;      // bu kadar karede gözler sımsıkı kapanır
const SERSEM_KAYMA = 6;    // bundan uzununda konunca başı döner

// Düzensiz ama tekrarlanabilir göz kırpma: her dilimde anı başka.
function kirpiyorMu(simdi) {
  const dilim = Math.floor(simdi / 3200);
  const s = Math.sin(dilim * 91.7) * 43758.5453;
  const an = dilim * 3200 + 300 + (s - Math.floor(s)) * 2500;
  return simdi >= an && simdi < an + 130;
}

// g: { girdi, uyandi, kayma: {basla, uzunluk, yon}, inis: {t, uzunluk}, engel: {t, yon},
//      kure (alındığı an), yakin: {x, y}, ipucu: yön, kaygili, sikisti, bitis: yıldız, renkSevinci: an }
// sakin: hareket azaltma açık — ifade kalır, oynama olmaz.
function yuzHesapla(g, simdi, sakin) {
  const y = { hal: 'normal', goz: 'acik', kas: '', agiz: '', bak: { x: 0, y: 0 }, sx: 1, sy: 1, dx: 0, dy: 0, don: 0, z: -1 };
  const gecen = function (t) { return t === undefined || t === null ? Infinity : simdi - t; };
  const yonu = function (ad) { const v = YONLER[ad]; y.bak = { x: v.x, y: v.y }; return v; };
  const dalga = function (ms) { return sakin ? 0 : Math.sin(simdi / ms); };

  if (g.kayma) {
    const uzun = g.kayma.uzunluk >= UZUN_KAYMA, v = yonu(g.kayma.yon);
    y.hal = 'kayma';
    y.goz = uzun ? 'sikili' : 'dar';
    if (uzun) y.agiz = 'o';
    if (!sakin) {
      const esne = uzun ? 0.13 : 0.07; // gidiş yönünde uzar
      y.sx = v.x ? 1 + esne : 1 - esne * 0.6;
      y.sy = v.y ? 1 + esne : 1 - esne * 0.6;
      if (uzun) { y.dx = v.y ? Math.sin(simdi / 19) * 0.025 : 0; y.dy = v.x ? Math.sin(simdi / 19) * 0.025 : 0; }
    }
    return y;
  }
  if (g.bitis) {
    y.hal = g.bitis === 3 ? 'sevinc' : g.bitis === 2 ? 'gurur' : 'buruk';
    if (g.bitis === 3) { y.goz = 'mutlu'; y.agiz = 'buyukGulus'; y.dy = -Math.abs(dalga(190)) * 0.12; }
    else if (g.bitis === 2) { y.goz = 'mutlu'; y.agiz = 'gulus'; }
    else { y.kas = 'uzgun'; y.agiz = 'buruk'; y.bak = { x: 0, y: 0.5 }; } // üzgün ama cana yakın
    return y;
  }
  if (g.sikisti) { // kurumuş boyada yol kalmadı
    y.hal = 'sikisti'; y.kas = 'uzgun'; y.agiz = 'buruk'; y.bak = { x: 0, y: 0.6 };
    return y;
  }
  const engel = g.engel ? gecen(g.engel.t) : Infinity;
  if (engel < 750) {
    const v = yonu(g.engel.yon);
    y.hal = 'kizgin'; y.kas = 'kizgin'; y.goz = 'dar'; y.agiz = 'duz';
    if (!sakin && engel < 200) {
      const it = Math.sin(engel / 200 * Math.PI) * 0.1; // duvara doğru küçük tos
      y.dx = v.x * it; y.dy = v.y * it;
    }
    return y;
  }
  const uyanma = gecen(g.uyandi);
  if (uyanma < 600) {
    y.hal = 'irkildi'; y.goz = 'buyuk'; y.agiz = 'o';
    if (!sakin) y.dy = -Math.sin(Math.min(1, uyanma / 300) * Math.PI) * 0.16;
    return y;
  }
  const inis = g.inis ? gecen(g.inis.t) : Infinity;
  if (g.inis && inis < 260) {
    y.hal = 'indi'; y.goz = 'buyuk';
    return y;
  }
  if (g.inis && g.inis.uzunluk >= SERSEM_KAYMA && inis < 1100) {
    y.hal = 'sersem'; y.goz = 'sersem'; y.agiz = 'duz';
    y.don = dalga(75) * 0.11 * (1 - inis / 1100);
    return y;
  }
  const bekleme = gecen(g.girdi);
  const kureSevinci = gecen(g.kure);
  if (kureSevinci < 1000 || gecen(g.renkSevinci) < 1400) {
    y.hal = 'parladi'; y.goz = 'parlak'; y.agiz = 'gulus';
    y.dy = -Math.abs(dalga(140)) * 0.06;
    return y;
  }
  if (g.ipucu) {
    yonu(g.ipucu);
    y.hal = 'bakiyor';
  } else if (bekleme >= YUZ_UYKU) {
    y.hal = 'uyku'; y.goz = 'kapali'; y.agiz = 'o';
    const nefes = dalga(700) * 0.03;
    y.sy = 1 + nefes; y.sx = 1 - nefes * 0.6;
    y.z = sakin ? 0.5 : (simdi % 2400) / 2400;
    return y;
  } else if (bekleme >= YUZ_SIKILMA) {
    y.hal = 'sikildi'; y.goz = 'yari'; y.agiz = 'duz';
    const tur = (bekleme - YUZ_SIKILMA) % 4200; // önce iç çeker, sonra yerde tık tık
    if (!sakin && tur < 900) {
      const c = Math.sin(tur / 900 * Math.PI);
      y.sy = 1 - c * 0.12; y.sx = 1 + c * 0.08;
    } else if (!sakin && tur > 2200 && tur < 3000) {
      y.dy = -Math.abs(Math.sin((tur - 2200) / 200 * Math.PI)) * 0.08;
    }
    return y;
  } else if (bekleme >= YUZ_BAKINMA) {
    y.hal = 'bakiniyor';
    const sira = [[-1, 0], [1, 0], [0, -1], [1, 1]][Math.floor((bekleme - YUZ_BAKINMA) / 900) % 4];
    y.bak = { x: sira[0], y: sira[1] };
  } else if (g.kaygili) {
    y.hal = 'kaygili'; y.kas = 'kaygili'; y.agiz = 'buruk';
  } else if (g.yakin) {
    y.hal = 'kureye'; y.bak = { x: g.yakin.x, y: g.yakin.y };
  } else if (g.bak) {
    y.bak = { x: g.bak.x, y: g.bak.y };
  }
  if (kirpiyorMu(simdi)) y.goz = 'kirp';
  return y;
}
