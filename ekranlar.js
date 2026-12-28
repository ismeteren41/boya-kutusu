// Ekranlar: menü, bölüm seçimi, dolap, ayarlar ve aralarındaki geçiş.

const EKRANLAR = ['menu', 'bolumler', 'dolap', 'ayarlar', 'oyun'];
let ekran = 'menu';
let yol = []; // "Geri" için: hangi ekranlardan geldik

function ekranAc(ad, geriDonus) {
  if (ekran === 'oyun' && ad !== 'oyun') oyundanAyril();
  if (ad === 'menu') yol = [];
  else if (!geriDonus && ad !== ekran) yol.push(ekran);
  ekran = ad;
  EKRANLAR.forEach(function (e) { $('ekran-' + e).hidden = e !== ad; });
  dokunma = null;
  cancelAnimationFrame(vitrin.kimlik);
  ekranYenile();
  if (ad === 'oyun') boyutla();
  odakla();
}

function geriGit() {
  if (ekran === 'menu') return;
  if (ekran === 'oyun') ekranAc('menu');
  else ekranAc(yol.pop() || 'menu', true);
}

// Klavye kullanan kaybolmasın: açılan ekranda mantıklı bir yere odaklan.
function odakla() {
  let hedef;
  if (ekran === 'menu') hedef = $('oynaDugmesi');
  else if (ekran === 'bolumler') hedef = $('bolumSecici').children[kayit.son];
  else if (ekran === 'dolap') hedef = $('renkListesi').children[kayit.renk];
  else if (ekran === 'ayarlar') hedef = $('muzikKaydirici');
  else hedef = $('bitisPaneli').hidden ? $('sahne') : $('sonrakiDugmesi');
  hedef.focus();
}

function bolumeGit(no) {
  bolumAc(no);
  ekranAc('oyun');
}

// Oyna / Devam et: yeni oyuncu önce alıştırmaya gider.
function oynaBasildi() {
  if (!kayit.basladi && !kayit.ogretici) {
    ogreticiAc(false);
  } else if (mod === 'bolum' && bolum && sira === kayit.son) {
    ekranAc('oyun'); // yarım kalan tahta olduğu gibi dursun
  } else {
    bolumeGit(kayit.son);
  }
}

function ogreticiAc(menuden) {
  ekranAc('oyun');
  Ogretici.basla(menuden);
  boyutla();
  $('sahne').focus();
}

// ---- Çizimler ----

// Küçük çizimler (SVG). Yazı işaretleri yerine kullanılır.
function svg(ic, sinif) {
  return '<svg viewBox="0 0 24 24" aria-hidden="true"' + (sinif ? ' class="' + sinif + '"' : '') + '>' + ic + '</svg>';
}
const YILDIZ_YOLU = '<path d="M12 2.5l2.8 6 6.5.7-4.9 4.4 1.4 6.5L12 16.8 6.2 20.1l1.4-6.5-4.9-4.4 6.5-.7z"/>';
// Kapalı ses düğmesinde üstünü çizen çizgi (.cizik) görünür.
const SIMGE = {
  geri: svg('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
  geriAl: svg('<path d="M9 5L4 10l5 5M4 10h10a6 6 0 0 1 0 12h-3"/>'),
  bastan: svg('<path d="M4 12a8 8 0 1 0 3-6.200M4 3v5h5"/>'),
  menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  bolumler: svg('<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>'),
  muzik: svg('<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/><path class="cizik" d="M3 3l18 18"/>'),
  efekt: svg('<path d="M4 9h4l5-4v14l-5-4H4zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/><path class="cizik" d="M3 3l18 18"/>'),
  goz: svg('<path d="M2 12s3.500-6.500 10-6.500S22 12 22 12s-3.500 6.500-10 6.500S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  yildiz: svg(YILDIZ_YOLU, 'yildiz')
};
const KILIT = svg('<path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z"/>', 'kilit');

function yildizSimgeleri(adet, toplam) {
  let html = '';
  for (let i = 0; i < toplam; i++) html += svg(YILDIZ_YOLU, i < adet ? 'yildiz' : 'yildiz bos');
  return html;
}

document.querySelectorAll('[data-simge]').forEach(function (oge) { oge.innerHTML = SIMGE[oge.dataset.simge]; });

function damla(renk) {
  return '<span class="ornek" style="--renk:' + renk + '"></span>';
}

function renkAdi(no) { return metin('renk' + no); }

function seciciCiz() {
  const kutu = $('bolumSecici');
  if (!kutu.children.length) {
    BOLUMLER.forEach(function (_, i) {
      const dugme = document.createElement('button');
      dugme.type = 'button';
      dugme.addEventListener('click', function () { Ses.cal('tik'); bolumeGit(i); });
      kutu.appendChild(dugme);
    });
  }
  Array.from(kutu.children).forEach(function (dugme, i) {
    const yildiz = kayit.yildiz[i] || 0;
    const odul = yildiz < 3;
    dugme.innerHTML = '<b>' + (i + 1) + '</b><span class="sira">' +
      (yildiz ? yildizSimgeleri(yildiz, 3) : '') + '</span>' +
      (odul ? '<span class="serit" style="--renk:' + RENKLER[i + 1] + '"></span>' : '<span></span>');
    dugme.classList.toggle('bitti', yildiz > 0);
    dugme.setAttribute('aria-current', i === kayit.son);
    const parcalar = [metin('bolumEtiket', { n: i + 1 })];
    if (yildiz) parcalar.push(metin('bolumYildiz', { n: yildiz }));
    if (odul) parcalar.push(metin('bolumOdul', { renk: renkAdi(i + 1) }));
    dugme.setAttribute('aria-label', parcalar.join(', '));
  });
}

function dolapCiz() {
  const liste = $('renkListesi');
  if (!liste.children.length) {
    RENKLER.forEach(function (_, i) {
      const dugme = document.createElement('button');
      dugme.type = 'button';
      dugme.addEventListener('click', function () { renkSec(i); });
      liste.appendChild(dugme);
    });
  }
  const acik = acikRenkler(kayit.yildiz);
  Array.from(liste.children).forEach(function (dugme, i) {
    const var_ = acik.includes(i), secili = kayit.renk === i;
    const alt = !var_ ? metin('kilitli') + '. ' + metin('kilitNasil', { n: i, ek: BOLUM_EKLERI[i - 1] })
      : metin(secili ? 'secili' : 'sec');
    dugme.innerHTML = '<span class="boya" style="--renk:' + RENKLER[i] + '">' + (var_ ? '' : KILIT) +
      '</span><b>' + renkAdi(i) + '</b><small>' + alt + '</small>';
    dugme.classList.toggle('kilitli', !var_);
    dugme.setAttribute('aria-pressed', secili);
    dugme.setAttribute('aria-disabled', !var_);
  });
  $('onizleme').setAttribute('aria-label', metin('onizleme', { renk: renkAdi(kayit.renk) }));
  $('secilenAd').textContent = renkAdi(kayit.renk);
  onizlemeCiz();
}

// Kilitli renk seçilemez. Seçilen renk hemen kaydedilir.
function renkSec(no) {
  if (!acikRenkler(kayit.yildiz).includes(no)) { Ses.cal('engel'); return; }
  kayit.renk = no;
  kayitYaz();
  renkUygula();
  dolapCiz();
  Ses.cal('tik');
}

function renkUygula() {
  document.documentElement.style.setProperty('--boya', RENKLER[kayit.renk]);
}

function sesGoster() {
  Ses.ayarla(kayit.muzikDuzeyi, kayit.efektDuzeyi);
  ['muzik', 'efekt'].forEach(function (ad) {
    const dugme = $(ad + 'Dugmesi');
    dugme.setAttribute('aria-pressed', kayit[ad]);
    const yazi = metin('yuzde', { n: kayit[ad + 'Duzeyi'] });
    $(ad + 'Kaydirici').value = kayit[ad + 'Duzeyi'];
    $(ad + 'Kaydirici').setAttribute('aria-valuetext', yazi);
    $(ad + 'Yuzde').textContent = yazi;
  });
}

function titresimGoster() {
  $('titresimAyari').hidden = !titresimVar();
  $('titresimDugmesi').setAttribute('aria-pressed', kayit.titresim);
  $('titresimDugmesi').textContent = metin(kayit.titresim ? 'acik' : 'kapali');
}

$('titresimDugmesi').addEventListener('click', function () {
  kayit.titresim = !kayit.titresim;
  kayitYaz();
  titresimGoster();
  Ses.cal('tik');
  titret(30);
});

function sesDegistir(ad) {
  sesAcKapa(kayit, ad);
  kayitYaz();
  sesGoster();
  Ses.cal('tik');
}

// Dil ya da ekran değişince görünen her şeyi yeniden yazar.
function ekranYenile() {
  document.documentElement.lang = dil;
  document.title = metin('baslik');
  document.querySelectorAll('[data-metin]').forEach(function (oge) {
    oge.textContent = metin(oge.dataset.metin);
  });
  document.querySelectorAll('[data-etiket]').forEach(function (oge) {
    oge.setAttribute('aria-label', metin(oge.dataset.etiket));
  });
  document.querySelectorAll('[data-dil]').forEach(function (dugme) {
    dugme.textContent = DIL_ADLARI[dugme.dataset.dil];
    dugme.lang = dugme.dataset.dil;
    dugme.setAttribute('aria-pressed', dugme.dataset.dil === dil);
  });
  $('oynaDugmesi').textContent = metin(kayit.basladi ? 'devam' : 'oyna');
  $('dolapDugmesi').textContent =
    metin('dolapSayi', { n: acikRenkler(kayit.yildiz).length, toplam: RENKLER.length });
  $('baslikYazisi').textContent = metin('baslik');
  $('paylasDugmesi').textContent = metin('gonder');
  seciciCiz();
  dolapCiz();
  if (ekran === 'menu') vitrinAc();
  sesGoster();
  titresimGoster();
  if (bolum) guncelle();
  if (mod === 'ogretici') Ogretici.ciz();
  if (!$('bitisPaneli').hidden) bitisYaz();
}

function dilSec(yeni) {
  dil = yeni;
  kayit.dil = yeni;
  kayitYaz();
  ekranYenile();
  Ses.cal('tik');
}

// ---- Menü vitrini: boyayla yazılmış başlık ve kendi kendine oynayan küçük tahta. ----

const VITRIN_BOLUMU = 3;
const vitrin = { kimlik: 0, bolum: null, hamleler: [], baslikBasi: 0 };

// Karenin izleyeceği yol bir kez hesaplanır.
(function () {
  const b = bolumOku(BOLUMLER[VITRIN_BOLUMU].harita);
  const d = durumOlustur(b);
  while (!kazandiMi(b, d)) {
    const yon = ipucuHemen(b, d.konum, d.boyali).yon;
    const eski = d.konum;
    const sonuc = hamleYap(b, d, yon);
    vitrin.hamleler.push({ yon: yon, yol: [eski].concat(sonuc.gecilen) });
  }
  vitrin.bolum = b;
})();

// Tuvali CSS boyuna ve ekranın piksel oranına göre kurar.
function tuvalKur(tuval, en, boy, pay) {
  const oran = pikselOrani();
  tuval.width = Math.ceil((en + 2 * pay) * oran);
  tuval.height = Math.ceil((boy + 2 * pay) * oran);
  tuval.style.width = (en + 2 * pay) + 'px';
  tuval.style.height = (boy + 2 * pay) + 'px';
  const c = tuval.getContext('2d');
  c.setTransform(oran, 0, 0, oran, pay * oran, pay * oran);
  return c;
}

function vitrinAc() {
  cancelAnimationFrame(vitrin.kimlik);
  const genis = window.innerWidth >= 820 && window.innerHeight > 560;
  // Yan tutulan telefon: başlık ve tahta solda, düğmeler sağda (stil.css ile aynı koşul).
  const yatay = window.matchMedia('(orientation: landscape) and (max-height: 560px)').matches;
  const alan = genis ? Math.min(500, window.innerWidth - 420)
    : yatay ? Math.min(420, window.innerWidth - 360) : Math.min(window.innerWidth - 36, 420);
  const harfler = baslikKareleri([metin('baslik1'), metin('baslik2')].map(function (k) {
    return k.toLocaleUpperCase('en'); // harf kümesinde noktalı İ yok
  }));
  const hb = Math.max(6, Math.min(genis ? 15 : 10, Math.floor(alan / (harfler.en + 3)),
    yatay ? Math.floor(window.innerHeight / 36) : 99));
  const baslikC = tuvalKur($('baslikTuvali'), harfler.en * hb, harfler.boy * hb, Math.ceil(hb * 1.7));
  // Kısa ekranda küçük tahta, düğmeler ve başlıktan kalan yere sığar.
  const artan = genis ? window.innerHeight - 330
    : window.innerHeight - $('baslikTuvali').offsetHeight - 60 -
      (yatay ? 0 : document.querySelector('#ekran-menu .yan').offsetHeight);
  const tb = Math.max(yatay ? 12 : 18, Math.min(genis ? 52 : 34,
    Math.floor(artan / (vitrin.bolum.boy + 0.4)) || 18));
  const hazir = tahtaHazirla(vitrin.bolum, tb, pikselOrani());
  const tahtaC = tuvalKur($('vitrinTuvali'), hazir.en, hazir.boy, 0);
  const renk = RENKLER[kayit.renk];
  const basla = performance.now();
  if (!vitrin.baslikBasi) vitrin.baslikBasi = basla; // başlık yalnız ilk açılışta boyanır

  const kareCizimi = function (adim, ara, goz) {
    const b = vitrin.bolum;
    const boya = new Set([b.baslangic]);
    vitrin.hamleler.slice(0, adim).forEach(function (h) { h.yol.forEach(function (no) { boya.add(no); }); });
    let yer = adim ? vitrin.hamleler[adim - 1].yol.slice(-1)[0] : b.baslangic;
    let kare = { x: yer % b.en, y: Math.floor(yer / b.en) };
    let bakis_ = adim ? vitrin.hamleler[adim - 1].yon : 'asagi';
    const h = vitrin.hamleler[adim];
    if (h && ara > 0) {
      const i = ara * (h.yol.length - 1);
      for (let n = 0; n <= Math.round(i); n++) boya.add(h.yol[n]);
      const yon = YONLER[h.yon];
      kare = { x: kare.x + yon.x * i, y: kare.y + yon.y * i };
      bakis_ = h.yon;
    }
    tahtaCiz(tahtaC, hazir, { boya: boya, renk: renk, kare: kare, bakis: bakis_, goz: goz });
  };

  if (azHareket.matches) { // hareketsiz: yarısı boyanmış bir an
    baslikCiz(baslikC, harfler, hb, renk, 1);
    kareCizimi(Math.ceil(vitrin.hamleler.length * 0.6), 0, true);
    return;
  }
  let son = 0, baslikBitti = false, cizilen = '';
  const dongu = function (simdi) {
    if (ekran !== 'menu') return; // görünmeyince durur
    vitrin.kimlik = requestAnimationFrame(dongu);
    if (simdi - son < 30) return;
    son = simdi;
    if (!baslikBitti) {
      const oran = Math.max(0, Math.min(1, (simdi - vitrin.baslikBasi) / 1300));
      baslikCiz(baslikC, harfler, hb, renk, oran);
      baslikBitti = oran === 1;
    }
    // Her hamle 900 ms (320 ms'si kayma); sonunda boyalı tahta biraz bekler.
    const tur = vitrin.hamleler.length * 900 + 2200;
    const t = Math.max(0, simdi - basla) % tur;
    const adim = Math.min(vitrin.hamleler.length, Math.floor(t / 900));
    const ara = adim < vitrin.hamleler.length ? Math.max(0, (t % 900) - 580) / 320 : 0;
    const goz = t % 3600 > 130, anahtar = adim + ' ' + ara + ' ' + goz;
    if (anahtar === cizilen) return; // bekleme anında aynı resim: çizme (pil)
    cizilen = anahtar;
    kareCizimi(adim, Math.sin(ara * Math.PI / 2), goz);
  };
  vitrin.kimlik = requestAnimationFrame(dongu);
}

// Dolaptaki önizleme: oyundakiyle aynı tahta ve küp.
function onizlemeCiz() {
  const b = bolumOku(['######', '#B...#', '######']);
  const hazir = tahtaHazirla(b, 44, pikselOrani());
  const c = tuvalKur($('onizlemeTuvali'), hazir.en, hazir.boy, 0);
  tahtaCiz(c, hazir, { boya: new Set([7, 8, 9]), renk: RENKLER[kayit.renk], kare: { x: 3, y: 1 }, bakis: 'sag' });
}

window.addEventListener('resize', function () { if (ekran === 'menu') vitrinAc(); });
if (azHareket.addEventListener) azHareket.addEventListener('change', function () { if (ekran === 'menu') vitrinAc(); });

// ---- Düğmeler ----

document.querySelectorAll('[data-git]').forEach(function (dugme) {
  dugme.addEventListener('click', function () { Ses.cal('tik'); ekranAc(dugme.dataset.git); });
});
document.querySelectorAll('[data-geri]').forEach(function (dugme) {
  dugme.addEventListener('click', function () { Ses.cal('tik'); geriGit(); });
});
document.querySelectorAll('[data-dil]').forEach(function (dugme) {
  dugme.addEventListener('click', function () { dilSec(dugme.dataset.dil); });
});
$('oynaDugmesi').addEventListener('click', function () { Ses.cal('tik'); oynaBasildi(); });
$('nasilDugmesi').addEventListener('click', function () { Ses.cal('tik'); ogreticiAc(true); });
$('atlaDugmesi').addEventListener('click', function () { Ses.cal('tik'); Ogretici.kapat(true); });
$('ileriDugmesi').addEventListener('click', function () { Ses.cal('tik'); Ogretici.ileri(); });

['muzik', 'efekt'].forEach(function (ad) {
  const kaydirici = $(ad + 'Kaydirici');
  const uygula = function (kalici) {
    sesAyarla(kayit, ad, Number(kaydirici.value), kalici);
    kayitYaz();
    sesGoster();
    Ses.hazirla();
  };
  kaydirici.addEventListener('input', function () { uygula(false); });
  kaydirici.addEventListener('change', function () {
    uygula(true);
    if (ad === 'efekt') Ses.cal('plip', 2); // yeni düzey duyulsun
  });
});

// ---- Açılış ----
dil = kayit.dil || ilkDil(navigator.language);
kayit.dil = dil;
kayitYaz();
renkUygula();
ekranAc('menu');

// Bu iki döngü "ekran" değişkenine bakar; o yüzden her şey yüklendikten sonra başlar.
requestAnimationFrame(bostaCanlandir);
gozKirp();
