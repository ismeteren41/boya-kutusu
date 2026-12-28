// 3 yıldız şenliği: kareden taşan boya, kapağa çakılan üç yıldız, sıçrayan küp.
// Tek tuvale çizilir; iptal edilince geride bir şey kalmaz.

const KUTLAMA_SURESI = 2400;
const YILDIZ_ANLARI = [600, 980, 1360]; // ms; ses.js'teki fanfarla aynı
const DAMLA_SINIRI = 140;

const Kutlama = (function () {
  let k = null; // süren kutlama

  const tuval = function () { return document.getElementById('kutlamaTuvali'); };
  const sinirla = function (v) { return Math.max(0, Math.min(1, v)); };
  const yavasla = function (v) { return 1 - Math.pow(1 - v, 3); };

  // ayar: { renk, b, tahta (ekrandaki dikdörtgen), x, y (karenin yeri), sahne, bitince(atlandi) }
  function basla(ayar) {
    iptal();
    k = { a: ayar, basla: performance.now(), once: 0, damlalar: [], vurulan: 0, sarsinti: -1000, kimlik: 0, tuz: 1, agir: 0 };
    const t = tuval();
    t.hidden = false;
    document.getElementById('karartma').hidden = false;
    k.en = t.clientWidth;
    k.boy = t.clientHeight;
    sicrat(ayar.x, ayar.y, 34, ayar.b * 9);
    ciz(k.basla);
    k.kimlik = requestAnimationFrame(dongu);
  }

  function temizle() {
    cancelAnimationFrame(k.kimlik);
    k.a.sahne.style.transform = '';
    const t = tuval();
    t.getContext('2d').clearRect(0, 0, t.width, t.height);
    t.hidden = true;
    document.getElementById('karartma').hidden = true;
  }

  function iptal() {
    if (!k) return;
    temizle();
    k = null;
  }

  function son(atlandi) {
    if (!k) return;
    const bitince = k.a.bitince;
    iptal();
    bitince(atlandi);
  }

  function dongu(simdi) {
    if (simdi - k.basla >= KUTLAMA_SURESI) { son(false); return; }
    if (k.once && simdi - k.once > 28) k.agir++;
    ciz(simdi);
    k.kimlik = requestAnimationFrame(dongu);
  }

  // Bir noktadan her yöne (ağırlıkla yukarı) boya damlaları.
  function sicrat(x, y, adet, hiz) {
    for (let i = 0; i < adet && k.damlalar.length < DAMLA_SINIRI; i++) {
      const n = k.tuz++;
      const aci = karisik(n, 1) * Math.PI * 2, v = hiz * (0.35 + karisik(n, 2) * 0.65);
      k.damlalar.push({
        x: x, y: y, vx: Math.cos(aci) * v, vy: Math.sin(aci) * v - hiz * 0.45,
        r: 2.5 + karisik(n, 3) * 5, acik: karisik(n, 4)
      });
    }
  }

  // Islak boya lekesi: topak topak kenar, sivrilip damlayla biten düzensiz diller, kopan benekler.
  function leke(c, x, y, yaricap, renk, tuz, diller) {
    const n = 26;
    const nokta_ = function (aci, oran) {
      return [x + Math.cos(aci) * yaricap * oran, y + Math.sin(aci) * yaricap * oran];
    };
    c.fillStyle = renk;
    c.beginPath();
    c.moveTo.apply(c, nokta_(0, 0.96));
    for (let i = 1; i <= n; i++) {
      const uc = nokta_((i - 0.5) / n * Math.PI * 2, 0.86 + Math.pow(karisik(i % n, tuz), 2) * 0.46);
      const dip = nokta_(i / n * Math.PI * 2, i === n ? 0.96 : 0.86 + karisik(i, tuz + 1) * 0.14);
      c.quadraticCurveTo(uc[0], uc[1], dip[0], dip[1]);
    }
    c.fill();
    for (let i = 0; i < diller; i++) {
      const aci = (i + karisik(i, tuz + 2) * 0.9) / diller * Math.PI * 2;
      const uzak = 1.08 + Math.pow(karisik(i, tuz + 3), 2) * 0.32, gen = 0.07 + karisik(i, tuz + 4) * 0.13;
      const uc = nokta_(aci, uzak), bas = yaricap * gen * 0.36;
      const sol = nokta_(aci - gen, 0.82), sag = nokta_(aci + gen, 0.82);
      const boyunSol = nokta_(aci - gen * 0.12, uzak * 0.93), boyunSag = nokta_(aci + gen * 0.12, uzak * 0.93);
      c.beginPath();
      c.moveTo(sol[0], sol[1]);
      c.quadraticCurveTo.apply(c, nokta_(aci - gen * 0.15, 0.98).concat(boyunSol));
      c.lineTo(uc[0], uc[1]);
      c.lineTo(boyunSag[0], boyunSag[1]);
      c.quadraticCurveTo.apply(c, nokta_(aci + gen * 0.15, 0.98).concat(sag));
      c.fill();
      daire(c, uc[0], uc[1], bas, renk);
      if (i % 2) { // dilden kopup ileri fırlayan benek
        const b_ = nokta_(aci + 0.03, uzak + 0.13 + karisik(i, tuz + 5) * 0.14);
        daire(c, b_[0], b_[1], bas * 0.55, renk);
      }
    }
  }

  function yildizYolu(c, r) {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const aci = -Math.PI / 2 + i * Math.PI / 5, u = i % 2 ? r * 0.48 : r;
      c[i ? 'lineTo' : 'moveTo'](Math.cos(aci) * u, Math.sin(aci) * u);
    }
    c.closePath();
  }

  // Koyu emaye levha: üç yıldız yuvası, köşelerde vida.
  function levha(c, x, y, en, boy) {
    const kutu = function (asagi, dolgu) {
      c.fillStyle = dolgu;
      c.beginPath();
      kutuYolu(c, x - en / 2, y - boy / 2 + asagi, en, boy, [14, 14, 14, 14]);
      c.fill();
    };
    kutu(9, 'rgba(0,0,0,0.4)');
    kutu(4, GORUNUM.duvarYan);
    kutu(0, GORUNUM.duvar);
    c.strokeStyle = GORUNUM.kenar;
    c.lineWidth = 2;
    c.stroke();
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (d) {
      const vx = x + d[0] * (en / 2 - 11), vy = y + d[1] * (boy / 2 - 11);
      daire(c, vx, vy, 4.5, '#b9bfb2');
      daire(c, vx, vy, 1.8, '#4d5a55');
    });
  }

  function lekeHazirla(R, renk, oran) {
    const yari = R * 1.75;
    const h = bosTuval(2 * yari, 2 * yari, oran);
    leke(h.c, yari, yari + 6, R * 1.02, tonla(renk, -0.45), 5, 9);
    leke(h.c, yari, yari, R, renk, 5, 9);
    // Islak boyanın derinliği: içte hafif açık bir göl.
    leke(h.c, yari - R * 0.08, yari - R * 0.08, R * 0.68, tonla(renk, 0.1), 17, 0);
    return { tuval: h.tuval, yari: yari };
  }

  function ciz(simdi) {
    const t = tuval(), a = k.a, renk = a.renk;
    // Tam ekran ve kısa süreli: 2x yeter. Ölçü başta bir kez okunur.
    // Kareler gecikirse (zayıf cihaz) çözünürlük bir kez düşer.
    const oran = Math.min(k.agir > 3 ? 1 : 2, pikselOrani()), en = k.en, boy = k.boy;
    if (t.width !== Math.ceil(en * oran) || t.height !== Math.ceil(boy * oran)) {
      t.width = Math.ceil(en * oran);
      t.height = Math.ceil(boy * oran);
    }
    const gecen = Math.max(0, simdi - k.basla);
    const dt = Math.min(0.05, Math.max(0, simdi - (k.once || simdi)) / 1000);
    k.once = simdi;
    const c = t.getContext('2d');
    c.setTransform(oran, 0, 0, oran, 0, 0);
    c.clearRect(0, 0, en, boy);

    // Ekran sarsıntısı: her yıldız vuruşunda, hızla söner.
    const sars = Math.max(0, 1 - (simdi - k.sarsinti) / 220);
    const sx = Math.sin(simdi / 17) * 7 * sars, sy = Math.cos(simdi / 13) * 6 * sars;
    a.sahne.style.transform = sars ? 'translate(' + sx + 'px,' + sy + 'px)' : '';

    c.save();
    c.translate(sx, sy);

    // 1) Boya kareden taşıp kutunun üstüne yayılır, merkezi tahtanın ortasına kayar.
    const tahta = a.tahta;
    const mx = tahta.left + tahta.width / 2, my = tahta.top + tahta.height / 2;
    const yay = yavasla(sinirla(gecen / 700));
    const px = a.x + (mx - a.x) * yay, py = a.y + (my - a.y) * yay;
    const Rson = Math.min(en * 0.4, Math.max(tahta.width, tahta.height) * 0.52);
    const R = a.b * 0.5 + (Rson - a.b * 0.5) * yay;
    // Leke bir kez çizilir, sonra yalnız büyütülerek basılır.
    if (!k.leke) k.leke = lekeHazirla(Rson, renk, oran);
    const olcu = R / Rson * k.leke.yari;
    c.drawImage(k.leke.tuval, px - olcu, py - olcu, 2 * olcu, 2 * olcu);
    // Alt kenardan süzülen akıntılar.
    const ak = sinirla((gecen - 600) / 1700);
    [-0.62, -0.25, 0.2, 0.55].forEach(function (g, i) {
      const x = px + g * R, y = py + Math.sqrt(1 - g * g) * R * 0.9;
      const uzun = R * (0.2 + karisik(i, 9) * 0.45) * yavasla(ak), kalin = 9 + karisik(i, 8) * 9;
      c.strokeStyle = renk;
      c.lineCap = 'round';
      c.lineWidth = kalin;
      c.beginPath();
      c.moveTo(x, y - 6);
      c.lineTo(x, y + uzun);
      c.stroke();
      daire(c, x, y + uzun, kalin * 0.68, renk);
    });
    c.strokeStyle = 'rgba(255,255,255,0.45)';
    c.lineWidth = Math.max(2, R * 0.035);
    c.beginPath();
    c.arc(px, py, R * 0.78, Math.PI * 1.08, Math.PI * 1.42);
    c.stroke();

    // Uçuşan damlalar levhanın arkasından geçer; yıldızları örtmez.
    k.damlalar = k.damlalar.filter(function (d) {
      d.vy += 900 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      return d.y < boy + 20;
    });
    if (!k.tonlar) k.tonlar = [renk, tonla(renk, 0.45), tonla(renk, -0.3)];
    k.damlalar.forEach(function (d) {
      const boyu = Math.hypot(d.vx, d.vy);
      c.fillStyle = k.tonlar[d.acik > 0.75 ? 1 : d.acik < 0.2 ? 2 : 0];
      c.beginPath();
      c.ellipse(d.x, d.y, d.r * (1 + Math.min(1.2, boyu / 600)), d.r, Math.atan2(d.vy, d.vx), 0, Math.PI * 2);
      c.fill();
    });
    // 2) Levha iner, yıldızlar sırayla çakılır.
    const s = Math.min(46, en * 0.11);
    const lx = en / 2, ly = Math.max(s * 2.1, Math.min(my - s * 0.9, boy * 0.4));
    const in_ = yavasla(sinirla((gecen - 260) / 260));
    if (in_ > 0) {
      const y = ly - (1 - in_) * (ly + s * 3);
      levha(c, lx, y, s * 7.6, s * 3);
      YILDIZ_ANLARI.forEach(function (an, i) {
        const x = lx + (i - 1) * s * 2.25, yy = y + (i === 1 ? -s * 0.16 : s * 0.1);
        const r = i === 1 ? s * 1.16 : s * 0.94;
        c.save();
        c.translate(x, yy);
        yildizYolu(c, r);
        c.fillStyle = '#101a1d';
        c.fill();
        c.restore();
        const u = (gecen - an + 190) / 190; // 190 ms önceden düşmeye başlar
        if (u <= 0) return;
        const dus = sinirla(u), olcek = 1 + (1 - dus * dus) * 2.6;
        const ez = u > 1 ? Math.sin(sinirla((gecen - an) / 220) * Math.PI) * 0.2 : 0;
        c.save();
        c.translate(x, yy - (1 - dus) * s * 1.5);
        c.scale(olcek * (1 + ez), olcek * (1 - ez));
        c.rotate((1 - dus) * (i - 1.2) * 0.7);
        c.globalAlpha = sinirla(u * 2.5);
        yildizYolu(c, r);
        c.lineJoin = 'round';
        c.lineWidth = r * 0.2;
        c.strokeStyle = GORUNUM.murekkep;
        c.stroke();
        c.fillStyle = GORUNUM.pirinc;
        c.fill();
        yildizYolu(c, r * 0.55);
        c.fillStyle = '#ffd77a';
        c.fill();
        daire(c, -r * 0.14, -r * 0.34, r * 0.09, '#fff6dc');
        c.restore();
      });
      while (k.vurulan < 3 && gecen >= YILDIZ_ANLARI[k.vurulan]) {
        sicrat(lx + (k.vurulan - 1) * s * 2.25, ly, 24, s * 13);
        k.sarsinti = simdi;
        k.vurulan++;
      }
    }

    // 3) Küp sevinçle zıplar: her zıplayışta konunca yaylanır.
    const kb = Math.max(a.b * 1.6, s * 2.5);
    const tur = sinirla((gecen - 250) / 500);
    const hedefY = Math.min(boy - kb, ly + s * 1.5 + kb * 1.4);
    const kx = a.x + (lx - a.x) * yavasla(tur), ky = a.y + (hedefY - a.y) * yavasla(tur);
    const faz = gecen % 400 / 400;
    const zipla = Math.sin(faz * Math.PI) * kb * 0.75 * (gecen < 2000 ? 1 : 0.4);
    c.fillStyle = 'rgba(8,16,16,0.35)';
    c.beginPath();
    c.ellipse(kx, ky + kb * 0.42, kb * (0.46 - zipla / kb * 0.18), kb * 0.11, 0, 0, Math.PI * 2);
    c.fill();
    c.save();
    c.translate(kx - kb / 2, ky - kb / 2 - zipla);
    // Kendi boyasının üstünde seçilsin diye açık bir çerçeve.
    c.fillStyle = GORUNUM.zemin;
    c.beginPath();
    kutuYolu(c, kb * 0.07, kb * 0.0, kb * 0.86, kb * 0.97, [kb * 0.22, kb * 0.22, kb * 0.22, kb * 0.22]);
    c.fill();
    kupCiz(c, kb, { renk: renk, kare: { x: 0, y: 0 }, bakis: faz < 0.5 ? 'yukari' : 'asagi',
      ezilme: faz < 0.2 ? faz * 5 : 0,
      yuz: { goz: gecen > 900 ? 'mutlu' : 'buyuk', kas: '', agiz: 'buyukGulus', bak: { x: 0, y: 0 }, sx: 1, sy: 1, dx: 0, dy: 0, don: 0, z: -1 } });
    c.restore();

    c.restore();
  }

  return {
    basla: basla,
    atla: function () { son(true); },
    iptal: iptal,
    suruyor: function () { return k !== null; },
    damlaSayisi: function () { return k ? k.damlalar.length : 0; }
  };
})();
