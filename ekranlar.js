// Ekranlar: menü, bölüm seçimi, dolap, ayarlar ve aralarındaki geçiş.

const EKRANLAR = ['menu', 'bolumler', 'leveller', 'zor', 'dolap', 'ayarlar', 'basarimlar', 'oyun'];
let ekran = 'menu';
let yol = []; // "Geri" için: hangi ekranlardan geldik
let acikYer = 0; // level ekranında gösterilen bölüm (0'dan)

function ekranAc(ad, geriDonus) {
  if (ekran === 'oyun' && ad !== 'oyun') oyundanAyril();
  if (ad !== 'oyun') hikayeGizle();
  if (ad === 'menu') yol = [];
  else if (!geriDonus && ad !== ekran) yol.push(ekran);
  ekran = ad;
  EKRANLAR.forEach(function (e) { $('ekran-' + e).hidden = e !== ad; });
  dokunma = null;
  cancelAnimationFrame(vitrin.kimlik);
  ekranYenile();
  if (ad === 'oyun') boyutla();
  muzikYeri();
  odakla();
  if (ad === 'oyun') hikayeBak();
  else basarimBildir(); // kutlama yarıda bırakıldıysa bildirim kaybolmasın
  altinBak();
  if (ad === 'zor' && !kayit.zorGoruldu) { // ilk girişte kural bir kez anlatılır
    kayit.zorGoruldu = true;
    kayitYaz();
    soruAc('zorIlk', [{ yazi: 'anladim', ana: true }]);
  }
}

// Hak edilip henüz görülmemiş altın kutlama menüde kendiliğinden çıkar (yarıda kalmışsa da).
function altinBak() {
  if (ekran === 'menu' && !kayit.altinGoruldu && $('soru').hidden && kusursuzMu(kayit.yildiz, kayit.zor)) AltinKutlama.basla();
}

function geriGit() {
  if (ekran === 'menu') return;
  if (ekran === 'oyun') ekranAc('menu');
  else if (ekran === 'leveller') ekranAc('bolumler', true); // level → bölümler → menü
  else if (ekran === 'bolumler') ekranAc('menu');
  else ekranAc(yol.pop() || 'menu', true);
}

// Müzik yere göre: level ekranı ve ana bölümde oyun o yerin, gerisi atölyenin.
function muzikYeri() {
  const yer = ekran === 'leveller' ? acikYer : ekran === 'oyun' && mod === 'bolum' && bolum ? yerSirasi(sira) : -1;
  Ses.yer(yer < 0 ? 'atolye' : TEMALAR[yer].id);
}

// Klavye kullanan kaybolmasın: açılan ekranda mantıklı bir yere odaklan.
function odakla() {
  let hedef;
  if (ekran === 'menu') hedef = $('oynaDugmesi');
  else if (ekran === 'bolumler') hedef = $('yerSecici').children[yerSirasi(kayit.son)];
  else if (ekran === 'leveller') hedef = $('levelSecici').children[yerSirasi(kayit.son) === acikYer ? levelSirasi(kayit.son) : 0];
  else if (ekran === 'zor') hedef = $('zorListesi').querySelector('button');
  else if (ekran === 'dolap') hedef = $(sekme + 'Listesi').querySelector('[aria-pressed="true"]') || $('karistirDugmesi');
  else if (ekran === 'ayarlar') hedef = $('muzikKaydirici');
  else if (ekran === 'basarimlar') hedef = $('ekran-basarimlar').querySelector('[data-geri]');
  else hedef = $('bitisPaneli').hidden ? $('sahne') : $('sonrakiDugmesi');
  hedef.focus();
}

function bolumeGit(no) {
  if (bolumAc(no)) ekranAc('oyun');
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
  muzikYeri();
  hikayeGizle();
  boyutla();
  $('sahne').focus();
}

// ---- Hikâye kartları: bölüm başında açılış, bölümün son leveli bitince kapanış. ----

// Bilgi kartı: bölümün yeni mekaniği (temalar.js'teki "yenilik"), onu içeren ilk levelde bir kez.
let hikayeAcik = null; // açık kart: { yer (0'dan), kapanis, tekrar } ya da { yer, yenilik }
let kartAcildi = 0;

// Oyun ekranında gösterilmemiş bir kart varsa açar.
function hikayeBak() {
  if (ekran !== 'oyun' || mod !== 'bolum' || !bolum) return;
  const yer = yerSirasi(sira);
  if (!$('bitisPaneli').hidden) {
    if (levelSirasi(sira) === BOLUM_BOYU - 1 && !kayit.kapanis[yer]) hikayeAc(yer, true);
  } else if (levelSirasi(sira) === 0 && !kayit.acilis[yer]) hikayeAc(yer, false);
  else {
    const y = TEMALAR[yer].yenilik;
    const harita = LEVELLER[sira].harita.join('');
    if (y && !kayit.yenilik[y.id] && Array.from(y.harf).some(function (h) { return harita.includes(h); })) yenilikAc(yer);
  }
}

function yenilikAc(yer) {
  const id = TEMALAR[yer].yenilik.id;
  const c = tuvalKur($('hikayeResmi'), 260, 112, 0);
  yenilikResmi(c, yer, 260, 112, RENKLER[kayit.renk]);
  kartGoster({ yer: yer, yenilik: id }, metin('yenilik_' + id), '', metin('yenilikYazi_' + id), 'anladim');
  kartAcildi = performance.now();
}

function hikayeAc(yer, kapanis, tekrar) {
  const c = tuvalKur($('hikayeResmi'), 260, 112, 0);
  hikayeResmi(c, yer, 260, 112, RENKLER[yer * BOLUM_BOYU + 1] || RENKLER[0], kapanis);
  kartGoster({ yer: yer, kapanis: !!kapanis, tekrar: !!tekrar }, metin('yer' + (yer + 1)),
    yer === 0 && !kapanis ? metin('hikayeGiris') : '', metin((kapanis ? 'kapanis' : 'hikaye') + (yer + 1)),
    kapanis ? 'anladim' : 'basla');
}

function kartGoster(kart, baslik, giris, yazi, dugme) {
  hikayeAcik = kart;
  dokunma = null;
  $('hikayeBaslik').textContent = baslik;
  $('hikayeGiris').textContent = giris;
  $('hikayeYazi').textContent = yazi;
  $('hikayeDugmesi').textContent = metin(dugme);
  $('ekran-oyun').inert = true;
  $('hikaye').hidden = false;
  $('hikaye').scrollTop = 0;
  $('hikayeDugmesi').focus({ preventScroll: true });
}

// Görülmüş saymadan kaldırır (ekran değişince).
function hikayeGizle() {
  if (hikayeAcik === null) return;
  hikayeAcik = null;
  $('hikaye').hidden = true;
  $('ekran-oyun').inert = false;
}

function hikayeKapat() {
  if (hikayeAcik === null) return;
  const kart = hikayeAcik;
  if (kart.kapanis && !kart.son && kart.yer === TEMALAR.length - 1) { sonSozAc(); return; }
  if (kart.yenilik) kayit.yenilik[kart.yenilik] = true;
  else kayit[kart.kapanis ? 'kapanis' : 'acilis'][kart.yer] = true;
  kayitYaz();
  hikayeGizle();
  kupYuzu.girdi = performance.now();
  odakla();
  if (kart.yenilik || kart.kapanis) return;
  // Açılış kartının ardından bölümün bilgi kartı (başlıktan yeniden okunurken de).
  if (kart.tekrar && TEMALAR[kart.yer].yenilik) yenilikAc(kart.yer);
  else hikayeBak();
}

// Hikâyenin sonu (100. level): son kapanış kartının ardından. Kapanış ancak bu da kapanınca görülmüş sayılır.
function sonSozAc() {
  kartGoster({ yer: TEMALAR.length - 1, kapanis: true, son: true }, metin('yer' + TEMALAR.length), '', metin('hikayeSon'), 'anladim');
  kartAcildi = performance.now();
}

// Düğme ya da ekranın herhangi bir yeri.
$('hikaye').addEventListener('click', function () {
  // Çift dokunuş iki kartı birden kapatmasın.
  if (hikayeAcik && (hikayeAcik.yenilik || hikayeAcik.son) && performance.now() - kartAcildi < 350) return;
  Ses.cal('tik');
  hikayeKapat();
});
$('oyunBaslik').addEventListener('click', function () {
  if (mod !== 'bolum' || animasyon || Kutlama.suruyor()) return;
  Ses.cal('tik');
  hikayeAc(yerSirasi(sira), false, true);
});

// ---- Çizimler ----

// Küçük çizimler (SVG): kalın, dolu ve elle kesilmiş gibi hafif eğri. Hepsi aynı elden.
function svg(ic, sinif) {
  return '<svg viewBox="0 0 24 24" aria-hidden="true"' + (sinif ? ' class="' + sinif + '"' : '') + '>' + ic + '</svg>';
}
function yol_(d) { return '<path d="' + d + '"/>'; }
const YILDIZ_YOLU = yol_('M12.3 1.8l2.9 6.1 6.8.9-4.9 4.7 1.3 6.9-6.2-3.4-6 3.6 1.1-6.9-5-4.6 6.7-1.1z');
const HOPARLOR = 'M2.6 8.7l4.3-.3L12.6 3.6l.5 16.7-6-4.6-4.4-.1z';
// Kapalı ses düğmesinde üstünü çizen bant (.cizik) görünür.
const CIZIK = '<path class="cizik" d="M2.2 4.4L4.7 2.1 21.9 19.4l-2.5 2.5z"/>';
const SIMGE = {
  geri: svg(yol_('M2.4 11.7L11 3.6l.3 4.9 10.3-.3.1 7.4-10.5-.2.2 5z')),
  geriAl: svg(yol_('M2.3 8.9L9.6 2.6l.1 4.1c7.4-.6 12.1 3 11.9 8.4-.2 4.700-4 7-10.100 6.500l.3-4.300c3.600.3 5.300-.6 5.400-2.500.1-2.300-2.700-3.600-7.400-3.200l.1 4.2z')),
  bastan: svg(yol_('M11.8 3.1c5.6-.3 9.7 3.900 9.500 9.2-.2 5.200-4.300 9.100-9.500 8.800-4.700-.2-8.300-3.400-9-7.900l4.2-.7c.4 2.600 2.3 4.500 5 4.600 3 .2 5.1-1.9 5.200-4.800.1-3-2.300-5.200-5.300-4.900l-1.2.3 1.900 2.600-8.200.5L6.100 3.200l1.8 2.3c1.2-1.400 2.3-2.300 3.900-2.400z')),
  menu: svg(yol_('M3.2 4.3l17.9-.6.3 3.9-18 .5zM2.7 10.4l16.6.2-.2 3.8-16.5-.1zM3.4 16.500l17.800-.4.1 3.900-17.700.3z')),
  bolumler: svg(yol_('M2.8 3.1l7.9-.4.2 8-8.200.2zM13.600 2.800l7.800.5-.4 7.600-7.600-.3zM3.100 13.400l7.600.3-.3 7.700-7.500-.4zM13.300 13.200l8.200.2-.2 8.200-7.900-.3z')),
  muzik: svg(yol_('M8.2 4.9L21 2.3l.2 13.6c0 2.2-1.9 3.9-4.2 3.800-2-.1-3.400-1.400-3.200-3.100.2-2.1 2.8-3.400 4.900-2.6l-.2-6-7 1.5.1 9.200c-.1 2.200-2 3.800-4.3 3.6-1.900-.2-3.200-1.500-3-3.2.3-2 2.600-3.200 4.800-2.6z') + CIZIK),
  efekt: svg(yol_(HOPARLOR + 'M15.200 8.200c2.900 1.700 3 5.900.2 7.800l-1.600-2.300c1.100-.9 1.100-2.400-.1-3.2zM17.300 4.1c6 3.400 6.300 12.200.4 16l-1.6-2.500c4-2.700 3.800-8.400-.2-10.900z') + CIZIK),
  goz: svg('<path fill-rule="evenodd" d="M1.4 12.2C4 7.3 7.7 5 12.2 5.1c4.400.1 8 2.500 10.400 7-2.600 4.600-6.200 6.900-10.700 6.800-4.400-.1-7.900-2.400-10.500-6.700zM12 8.2a3.9 3.9 0 1 0 .1 7.800 3.9 3.9 0 0 0-.1-7.800z"/>'),
  yildiz: svg(YILDIZ_YOLU, 'yildiz')
};

function yildizSimgeleri(adet, toplam) {
  let html = '';
  for (let i = 0; i < toplam; i++) html += svg(YILDIZ_YOLU, i < adet ? 'yildiz' : 'yildiz bos');
  return html;
}

document.querySelectorAll('[data-simge]').forEach(function (oge) { oge.innerHTML = SIMGE[oge.dataset.simge]; });

function damla(renk) {
  return '<span class="ornek" style="--renk:' + renk + '"></span>';
}

// İlk 20 boyanın kendi adı var; sonrakiler yeriyle anılır: "Çöl 3".
function renkAdi(no) {
  if (no === ALTIN_RENK) return metin('renkAltin');
  if (no <= 20) return metin('renk' + no);
  const y = renkYeri(no);
  return metin('yer' + (y.yer + 1)) + ' ' + y.sira;
}

// Bölümün küçük teneke kutusu: gerçek haritası; bitmişse oyuncunun rengine boyalı.
function kutuBoyu() { return window.innerHeight > 700 ? (window.innerWidth > 900 ? 118 : 90) : 68; }
function kucukHarita(tuval_, bolum_, boyali, tema) {
  const b = kutuBoyu() / Math.max(bolum_.en, bolum_.boy + 0.4);
  const hazir = tahtaHazirla(bolum_, b, pikselOrani(), tema);
  const c = tuvalKur(tuval_, hazir.en, hazir.boy, 3);
  if (tema) { // yerin masası kutunun altında görünür
    c.fillStyle = tema.masa;
    c.beginPath();
    kutuYolu(c, -3, -3, hazir.en + 6, hazir.boy + 6, [7, 7, 7, 7]);
    c.fill();
  }
  c.drawImage(hazir.alt, 0, 0, hazir.en, hazir.boy);
  if (boyali) {
    const kareler = bolum_.zemin.map(function (n) { return { x: n % bolum_.en, y: Math.floor(n / bolum_.en), no: n }; });
    boyaCiz(c, kareler, hazir.zeminMi, hazir.zeminMi, b, RENKLER[kayit.renk]);
    boyaliKopruler(c, hazir, kareler, RENKLER[kayit.renk], null);
    if (BOYA_DESENI) desenCiz(c, kareler, b, null);
  }
  c.drawImage(hazir.ust, 0, 0, hazir.en, hazir.boy);
  kapilariCiz(c, hazir, 0);
  if (!boyali) { // henüz boyanmamış: başlangıç noktası
    daire(c, (bolum_.baslangic % bolum_.en + 0.5) * b, (Math.floor(bolum_.baslangic / bolum_.en) + 0.5) * b, b * 0.28, GORUNUM.murekkep);
  }
}

function bolumKutusu(islev) {
  const dugme = document.createElement('button');
  dugme.type = 'button';
  dugme.innerHTML = '<b></b><canvas aria-hidden="true"></canvas><span class="sira"></span>';
  dugme.addEventListener('click', function () {
    if (dugme.getAttribute('aria-disabled') !== 'true') Ses.cal('tik');
    islev();
  });
  return dugme;
}

// Kilitli kutu: kapağı kapalı, bantlı ve kilitli. Haritası da görünmez; boyu hep aynı.
function kapaliKutu(tuval_) {
  const s = kutuBoyu() * 0.92;
  const c = tuvalKur(tuval_, s, s, 3);
  const kutu = function (x, y, en, boy, r, renk) {
    c.fillStyle = renk;
    c.beginPath();
    kutuYolu(c, x, y, en, boy, [r, r, r, r]);
    c.fill();
  };
  kutu(0, s * 0.05, s, s * 0.95, s * 0.13, GORUNUM.duvarYan);
  kutu(0, 0, s, s * 0.93, s * 0.13, '#56635f');
  kutu(s * 0.09, s * 0.08, s * 0.82, s * 0.77, s * 0.08, '#44524e');
  [[0.07, 0.07], [0.93, 0.07], [0.07, 0.86], [0.93, 0.86]].forEach(function (v) { daire(c, v[0] * s, v[1] * s, s * 0.025, '#c3ccc4'); });
  c.save(); // maskeleme bandı
  c.translate(s / 2, s * 0.47);
  c.rotate(-0.6);
  c.fillStyle = 'rgba(217,196,154,0.95)';
  c.fillRect(-s * 0.56, -s * 0.11, s * 1.12, s * 0.22);
  c.restore();
  c.strokeStyle = GORUNUM.murekkep;
  c.lineWidth = s * 0.085;
  c.beginPath();
  c.arc(s / 2, s * 0.43, s * 0.13, Math.PI, Math.PI * 2);
  c.lineTo(s * 0.63, s * 0.5);
  c.moveTo(s * 0.37, s * 0.43);
  c.lineTo(s * 0.37, s * 0.5);
  c.stroke();
  c.strokeStyle = '#d6dcd6';
  c.lineWidth = s * 0.04;
  c.stroke();
  kutu(s * 0.29, s * 0.46, s * 0.42, s * 0.31, s * 0.06, GORUNUM.murekkep);
  kutu(s * 0.315, s * 0.485, s * 0.37, s * 0.26, s * 0.045, GORUNUM.pirinc);
  daire(c, s / 2, s * 0.59, s * 0.045, GORUNUM.murekkep);
  c.fillStyle = GORUNUM.murekkep;
  c.fillRect(s * 0.482, s * 0.59, s * 0.036, s * 0.09);
}

// Kutunun içini yazar. gozluk: henüz kazanılmamış gözlük ödülü (yoksa null).
function kutuDoldur(dugme, no, bolum_, yildiz, gozluk, tema, kilitli, harita) {
  const resim = dugme.children[1];
  const anahtar = [yildiz > 0, kayit.renk, pikselOrani(), window.innerHeight > 700, window.innerWidth > 900, kayit.desen, !!kilitli, harita].join();
  if (resim.dataset.cizim !== anahtar) {
    if (kilitli) kapaliKutu(resim);
    else kucukHarita(resim, bolum_, yildiz > 0, tema);
    resim.dataset.cizim = anahtar;
  }
  boyaliYazi(dugme.children[0], String(no + 1), { b: 3.5, renk: GORUNUM.murekkep, dil: dil });
  const sira_ = dugme.children[2];
  sira_.innerHTML = yildiz ? yildizSimgeleri(yildiz, 3) : '';
  if (gozluk) sira_.appendChild(gozlukSimgesi(gozluk.id, 36, 20));
  dugme.classList.toggle('bitti', yildiz > 0);
}

// Kilit simgesi (bölüm kartı).
const KILIT_SIMGESI = svg('<path fill-rule="evenodd" d="M6 10V8a6 6 0 0 1 12 0v2h2v11H4V10zm3 0h6V8a3 3 0 0 0-6 0zm2 4v4h2v-4z"/>', 'kilitSimgesi');

// Bölüm açık mı: yazılmış olmalı ve ilk levelinin kilidi açılmış olmalı.
function yerDurumu(yer) {
  if (yer >= BOLUM_LEVELLERI.length) return 'yakinda';
  return bolumAcik(kayit.yildiz, yer * BOLUM_BOYU, LEVELLER.length) ? 'acik' : 'kilitli';
}

// Bölümler ekranı: her yere bir kart; simgesi, numarası, adı ve yıldız toplamı.
function yerleriCiz() {
  const kutu = $('yerSecici');
  if (!kutu.children.length) {
    TEMALAR.forEach(function (T, yer) {
      const dugme = document.createElement('button');
      dugme.type = 'button';
      dugme.innerHTML = '<canvas aria-hidden="true"></canvas><b></b><span class="ad"></span><span class="durum"></span>';
      dugme.style.setProperty('--masa', T.masa);
      dugme.addEventListener('click', function () {
        const hal = yerDurumu(yer);
        if (hal === 'acik') { Ses.cal('tik'); acikYer = yer; ekranAc('leveller'); return; }
        Ses.cal('engel');
        soyle('yerMesaji', hal === 'yakinda' ? metin('yakinda')
          : metin('onceBolum', { yer: metin('yer' + yer), n: yer }));
      });
      kutu.appendChild(dugme);
    });
  }
  $('yerMesaji').textContent = '';
  Array.from(kutu.children).forEach(function (dugme, yer) {
    const hal = yerDurumu(yer), ad = metin('yer' + (yer + 1)), resim = dugme.children[0];
    const b = window.innerHeight > 700 ? 62 : 42;
    const anahtar = b + ':' + pikselOrani();
    if (resim.dataset.cizim !== anahtar) {
      esyaCiz(tuvalKur(resim, b, b, 2), TEMALAR[yer].simge, 0, 0, b);
      resim.dataset.cizim = anahtar;
    }
    dugme.className = hal;
    dugme.setAttribute('aria-disabled', hal !== 'acik');
    dugme.setAttribute('aria-current', yer === yerSirasi(kayit.son));
    dugme.children[1].textContent = yer + 1;
    dugme.children[2].textContent = ad;
    const toplam = BOLUM_BOYU * 3, n = hal === 'acik' ? yerYildizi(kayit.yildiz, yer) : 0;
    dugme.children[3].innerHTML = hal === 'acik' ? SIMGE.yildiz + '<span>' + n + '/' + toplam + '</span>'
      : hal === 'kilitli' ? KILIT_SIMGESI : '<em></em>';
    if (hal === 'yakinda') dugme.children[3].firstChild.textContent = metin('yakinda');
    dugme.setAttribute('aria-label', (yer + 1) + '. ' + ad + ', ' + (hal === 'acik' ? metin('yildizToplam', { n: n, toplam: toplam })
      : hal === 'kilitli' ? metin('kilitli') + '. ' + metin('onceBolum', { yer: metin('yer' + yer), n: yer }) : metin('yakinda')));
  });
}

// Level ekranı: açık bölümün 10 teneke kutusu, o yerin masasında.
function seciciCiz() {
  const kutu = $('levelSecici');
  if (!kutu.children.length) {
    for (let l = 0; l < BOLUM_BOYU; l++) {
      kutu.appendChild(bolumKutusu(function () {
        const i = acikYer * BOLUM_BOYU + l;
        if (bolumAcik(kayit.yildiz, i, LEVELLER.length)) { bolumeGit(i); return; }
        Ses.cal('engel');
        soyle('kilitMesaji', kilitSozu());
      }));
    }
  }
  const tema = TEMALAR[acikYer];
  boyaliYazi($('levelBaslik'), metin('yer' + (acikYer + 1)), { b: 6, renk: '#e9e7da', dil: dil, enCok: baslikEni() });
  kutu.setAttribute('aria-label', metin('leveller'));
  levelMasasiCiz(tema);
  $('kilitMesaji').textContent = '';
  Array.from(kutu.children).forEach(function (dugme, l) {
    const i = acikYer * BOLUM_BOYU + l;
    const yildiz = kayit.yildiz[i] || 0;
    const kilitli = !bolumAcik(kayit.yildiz, i, LEVELLER.length);
    dugme.classList.toggle('kilitli', kilitli);
    dugme.setAttribute('aria-disabled', kilitli);
    if (kilitli) {
      kutuDoldur(dugme, l, null, 0, null, null, true);
      dugme.classList.remove('odullu');
      dugme.setAttribute('aria-current', false);
      dugme.setAttribute('aria-label', metin('bolumEtiket', { n: l + 1 }) + ', ' + metin('kilitli') + '. ' + kilitSozu());
      return;
    }
    const renk = RENKLER[i + 1], odul = yildiz < 3 && !!renk;
    const g = GOZLUKLER.find(function (g) { return !g.zor && g.bolum === i + 1 && !gozlukKazanildi(g, kayit.yildiz, kayit.zor); });
    kutuDoldur(dugme, l, bolumOku(LEVELLER[i].harita), yildiz, g, tema, false, i);
    dugme.style.setProperty('--renk', odul ? renk : 'transparent');
    dugme.classList.toggle('odullu', odul);
    dugme.setAttribute('aria-current', i === kayit.son);
    const parcalar = [metin('bolumEtiket', { n: l + 1 })];
    if (yildiz) parcalar.push(metin('bolumYildiz', { n: yildiz }));
    if (odul) parcalar.push(metin('bolumOdul', { renk: renkAdi(i + 1) }));
    if (g) parcalar.push(gozlukAdi(g.id));
    dugme.setAttribute('aria-label', parcalar.join(', '));
  });
}

// Level ekranının arkası: o yerin masa deseni. Yalnız yer ya da ölçü değişince çizilir.
function levelMasasiCiz(tema) {
  const tuval_ = $('levelMasasi'), ekran_ = $('ekran-leveller');
  ekran_.style.setProperty('--cukur', tema.cukur);
  ekran_.style.setProperty('--soluk', '#e9ece4');
  const W = window.innerWidth, H = window.innerHeight, oran = Math.min(2, pikselOrani());
  const anahtar = [tema.id, W, H, oran].join();
  if (tuval_.dataset.cizim === anahtar) return;
  tuval_.dataset.cizim = anahtar;
  tuval_.width = Math.ceil(W * oran);
  tuval_.height = Math.ceil(H * oran);
  const c = tuval_.getContext('2d');
  c.setTransform(oran, 0, 0, oran, 0, 0);
  temaMasaCiz(c, tema, W, H);
}

// Şimdi bitirilmesi gereken level: açık olanların sonuncusu (bölümündeki numarasıyla).
function kilitSozu() { return metin('kilitOnce', { n: levelSirasi(acikBolumSayisi(kayit.yildiz, LEVELLER.length) - 1) + 1 }); }
const soylemeSuresi = {};
function soyle(id, yazi) {
  $(id).textContent = yazi;
  clearTimeout(soylemeSuresi[id]);
  soylemeSuresi[id] = setTimeout(function () { $(id).textContent = ''; }, 2600);
}

// Meydan okuma ekranı: her tür bir başlık, kuralı ve bölüm kutuları.
function zorAcik(tur, i) { return bolumAcik(kayit.zor[tur.id], i, tur.bolumler.length); }
function zorCiz() {
  $('zorMesaji').textContent = '';
  const liste = $('zorListesi');
  if (!liste.children.length) {
    ZOR_TURLERI.forEach(function (tur) {
      const grup = document.createElement('section');
      grup.innerHTML = '<h3></h3><p class="ipucu"></p><div class="secici"></div>';
      tur.bolumler.forEach(function (_, i) {
        grup.lastChild.appendChild(bolumKutusu(function () {
          if (zorAcik(tur, i)) { zorAc(tur, i); ekranAc('oyun'); return; }
          Ses.cal('engel');
          soyle('zorMesaji', metin('kilitOnce', { n: acikBolumSayisi(kayit.zor[tur.id], tur.bolumler.length) }));
        }));
      });
      liste.appendChild(grup);
    });
  }
  ZOR_TURLERI.forEach(function (tur, t) {
    const grup = liste.children[t];
    grup.children[0].textContent = metin(tur.ad);
    grup.children[1].textContent = metin(tur.kural);
    Array.from(grup.children[2].children).forEach(function (dugme, i) {
      const yildiz = kayit.zor[tur.id][i] || 0;
      const g = GOZLUKLER.find(function (g) { return g.zor === tur.id && g.bolum === i + 1; });
      const kilitli = !zorAcik(tur, i);
      const bekleyen = g && !gozlukKazanildi(g, kayit.yildiz, kayit.zor) ? g : null;
      dugme.classList.toggle('kilitli', kilitli);
      dugme.setAttribute('aria-disabled', kilitli);
      if (kilitli) {
        kutuDoldur(dugme, i, null, 0, null, null, true);
        dugme.setAttribute('aria-label', metin(tur.ad) + ', ' + metin('bolumEtiket', { n: i + 1 }) + ', ' + metin('kilitli'));
        return;
      }
      kutuDoldur(dugme, i, zorBolumOku(tur, i), yildiz, bekleyen);
      const parcalar = [metin(tur.ad), metin('bolumEtiket', { n: i + 1 })];
      if (yildiz) parcalar.push(metin('bolumYildiz', { n: yildiz }));
      if (bekleyen) parcalar.push(gozlukAdi(bekleyen.id));
      dugme.setAttribute('aria-label', parcalar.join(', '));
    });
  });
}

// Raftaki boya tenekesi. Açıkta kapağından boya akar; kapalıda bant ve bölüm numarası.
// no: kapalı tenekenin bandındaki level numarası; bicim: akıntı şekli.
function teneke(no, acik, bicim) {
  const akinti = ['M10 13c0 10-1 17 3 17s2-6 3-10 5 0 6 4 4 3 4-2V13z', 'M26 13v6c0 4 4 5 5 1s3-2 3 5 5 8 5 0V13z',
    'M14 13v5c0 5 5 5 5 0s6-4 6 6 6 9 6 0 5-6 6-3 2 1 2-3v-5z'][bicim];
  return '<svg class="teneke" viewBox="0 0 56 62" aria-hidden="true">' +
    '<path class="govde" d="M7 12v41c0 5 9 8 21 8s21-3 21-8V12"/>' +
    '<path class="etiket" d="M7 27c6 4 13 5 21 5s15-1 21-5v18c-6 4-13 5-21 5s-15-1-21-5z"/>' +
    '<ellipse class="agiz" cx="28" cy="12" rx="22" ry="7.500"/>' +
    (acik ? '<ellipse class="boyaYuzu" cx="28" cy="11.500" rx="18" ry="5"/><path class="akinti" d="' + akinti + '"/>'
      : '<ellipse class="kapak" cx="28" cy="11" rx="19" ry="5.500"/><g class="bant" transform="rotate(-7 28 37)"><path d="M11 29l34-1-2 4 2 4-2 5 2 4-35 1 2-5-2-4 2-4z"/>' +
        '<text x="28" y="42" text-anchor="middle">' + no + '</text></g>') + '</svg>';
}

// ---- Dolap: dört sekme (renk, şekil, yüz, gözlük). ----

let sekme = 'renk';
// ek: kayıttaki alan; liste: seçenekler; on: ad anahtarının ön eki.
const SEKMELER = {
  sekil: { alan: 'sekil', liste: SEKILLER, on: 's_' },
  yuz: { alan: 'yuzTipi', liste: YUZLER, on: 'y_' },
  gozluk: { alan: 'gozluk', liste: ['yok'].concat(GOZLUKLER.map(function (g) { return g.id; })), on: 'g_' }
};

function giyimUygula() {
  KUP_GIYIM.sekil = kayit.sekil;
  KUP_GIYIM.yuzTipi = kayit.yuzTipi;
  KUP_GIYIM.gozluk = kayit.gozluk;
  BOYA_DESENI = kayit.desen;
}

// Şekil, yüz ya da gözlük seçimi hemen kaydedilir.
function giyimSec(alan, id) {
  kayit[alan] = id;
  kayitYaz();
  giyimUygula();
  renkUygula();
  onizlemeYuzu.renkSevinci = performance.now();
  Ses.cal('tik');
}

// Kilitli gözlüğün nasıl kazanılacağı.
function kilitYazisi(g) {
  if (g.kusursuz) return metin('kilitAltin');
  if (g.zor) return metin('kilitZor', { tur: metin(ZOR_TURLERI.find(function (t) { return t.id === g.zor; }).ad), n: g.bolum });
  return levelKosulu(g.yildiz === 2 ? 'kilit2' : 'kilitNasil', g.bolum - 1);
}
function renkKosulu(no) { return no === ALTIN_RENK ? metin('kilitAltin') : levelKosulu('kilitNasil', no - 1); }
// "Orman 3. leveli 3 yıldızla bitir". i: düz level sırası.
function levelKosulu(anahtar, i) {
  return metin(anahtar, { yer: metin('yer' + (yerSirasi(i) + 1)), n: levelSirasi(i) + 1 });
}

function dolapCiz() {
  document.querySelectorAll('[data-sekme]').forEach(function (d) {
    d.setAttribute('aria-selected', d.dataset.sekme === sekme);
  });
  ['renk', 'sekil', 'yuz', 'gozluk'].forEach(function (ad) { $(ad + 'Listesi').hidden = ad !== sekme; });
  if (sekme === 'renk') renkleriCiz();
  else esyalariCiz(SEKMELER[sekme], $(sekme + 'Listesi'));
  $('onizleme').setAttribute('aria-label', metin('onizleme', { renk: renkAdi(kayit.renk) }));
  onizlemeCiz();
}

// Teneke resimleri yalnız görünür olan (ve yakınındaki) raflarda kurulur: 101 boya telefonda hızlı kalsın.
const tenekeGozcusu = window.IntersectionObserver ? new IntersectionObserver(function (olaylar) {
  olaylar.forEach(function (o) {
    o.target.gorunur = o.isIntersecting;
    if (o.isIntersecting) tenekeDoldur(o.target);
  });
}, { rootMargin: '250px 0px' }) : null;

function tenekeDoldur(dugme) {
  if (dugme.cizilen === dugme.istenen) return;
  dugme.cizilen = dugme.istenen;
  dugme.firstChild.innerHTML = dugme.istenen;
}

// Raf bölüm bölüm: her bölümün adı altında o bölümün boyaları (baştaki boya Liman'ın başında).
function renkleriCiz() {
  const liste = $('renkListesi');
  if (!liste.children.length) {
    RENKLER.forEach(function (_, i) {
      if (i === 0 || i === ALTIN_RENK || levelSirasi(i - 1) === 0 && i > 1) {
        const baslik = document.createElement('h3');
        if (i === ALTIN_RENK) baslik.className = 'altinBaslik';
        liste.appendChild(baslik);
      }
      const dugme = document.createElement('button');
      dugme.type = 'button';
      dugme.innerHTML = '<span class="tenekeYeri"></span><b></b><span class="gizli"></span>';
      if (i === ALTIN_RENK) dugme.className = 'altinKutu';
      dugme.addEventListener('click', function () { renkSec(i, dugme); });
      liste.appendChild(dugme);
      if (tenekeGozcusu) tenekeGozcusu.observe(dugme);
    });
  }
  const acik = acikRenkler(kayit.yildiz, kayit.zor);
  liste.querySelectorAll('h3').forEach(function (baslik, yer) {
    baslik.textContent = baslik.classList.contains('altinBaslik') ? metin('altinRaf') : metin('yer' + (yer + 1));
  });
  liste.querySelectorAll('button').forEach(function (dugme, i) {
    const var_ = acik.includes(i), secili = kayit.renk === i;
    const alt = !var_ ? metin('kilitli') + '. ' + renkKosulu(i)
      : metin(secili ? 'secili' : 'sec');
    dugme.istenen = teneke(i === ALTIN_RENK ? '★' : i ? levelSirasi(i - 1) + 1 : 0, var_, i % 3);
    if (dugme.gorunur || !tenekeGozcusu) tenekeDoldur(dugme);
    yaz(dugme.children[1], renkAdi(i));
    yaz(dugme.children[2], alt);
    dugme.style.setProperty('--renk', RENKLER[i]);
    dugme.classList.toggle('kilitli', !var_);
    dugme.setAttribute('aria-pressed', secili);
    dugme.setAttribute('aria-disabled', !var_);
  });
  $('secilenAd').textContent = renkAdi(kayit.renk);
}

// Her seçenek küpün üstünde gösterilir; kilitli olanda bantta bölüm ve yıldız.
function esyalariCiz(tanim, liste) {
  if (!liste.children.length) {
    tanim.liste.forEach(function (id) {
      const dugme = document.createElement('button');
      dugme.type = 'button';
      dugme.innerHTML = '<canvas aria-hidden="true"></canvas><span class="kosul" aria-hidden="true" hidden></span>';
      if (id === 'altin') dugme.className = 'altinEsya';
      dugme.addEventListener('click', function () { esyaSec(tanim, id, dugme); });
      liste.appendChild(dugme);
    });
  }
  const acik = tanim.alan === 'gozluk' ? acikGozlukler(kayit.yildiz, kayit.zor) : tanim.liste;
  Array.from(liste.children).forEach(function (dugme, i) {
    const id = tanim.liste[i], var_ = acik.includes(id), secili = kayit[tanim.alan] === id;
    const g = var_ ? null : GOZLUKLER.find(function (g) { return g.id === id; });
    const giyim = { sekil: kayit.sekil, yuzTipi: kayit.yuzTipi, gozluk: kayit.gozluk };
    giyim[tanim.alan] = id;
    portreCiz(dugme.children[0], 48, yuzHesapla({ girdi: 0 }, 0, true), giyim);
    const bant = dugme.children[1];
    bant.hidden = var_;
    bant.classList.toggle('zor', !!(g && g.zor));
    bant.textContent = !g ? '' : g.kusursuz ? '★ ' + KUSURSUZ_HEDEF
      : (g.zor ? g.bolum : levelSirasi(g.bolum - 1) + 1) + ' ' + '★'.repeat(g.yildiz);
    dugme.classList.toggle('kilitli', !var_);
    dugme.setAttribute('aria-pressed', secili);
    dugme.setAttribute('aria-disabled', !var_);
    dugme.setAttribute('aria-label', metin(tanim.on + id) + ', ' +
      (var_ ? metin(secili ? 'secili' : 'sec') : metin('kilitli') + '. ' + kilitYazisi(g)));
  });
  $('secilenAd').textContent = metin(tanim.on + kayit[tanim.alan]);
}

function esyaSec(tanim, id, dugme) {
  bakilanRenk(dugme);
  if (tanim.alan === 'gozluk' && !acikGozlukler(kayit.yildiz, kayit.zor).includes(id)) {
    Ses.cal('engel');
    onizlemeYuzu.engel = { t: performance.now(), yon: 'asagi' };
    $('secilenAd').textContent = metin('g_' + id) + ': ' + kilitYazisi(GOZLUKLER.find(function (g) { return g.id === id; }));
    return;
  }
  giyimSec(tanim.alan, id);
  dolapCiz();
}

// Kilitli renk seçilemez. Seçilen renk hemen kaydedilir.
function renkSec(no, dugme) {
  if (dugme) bakilanRenk(dugme);
  if (!acikRenkler(kayit.yildiz, kayit.zor).includes(no)) {
    Ses.cal('engel');
    onizlemeYuzu.engel = { t: performance.now(), yon: 'asagi' };
    $('secilenAd').textContent = renkKosulu(no);
    return;
  }
  if (kayit.renk !== no) onizlemeYuzu.renkSevinci = performance.now();
  kayit.renk = no;
  kayitYaz();
  renkUygula();
  dolapCiz();
  Ses.cal('tik');
}

function karistir() {
  Object.assign(kayit, rastgeleTakim(kayit, Math.random));
  kayitYaz();
  giyimUygula();
  renkUygula();
  onizlemeYuzu.renkSevinci = performance.now();
  dolapCiz();
  Ses.cal('tik');
}

function renkUygula() {
  document.documentElement.style.setProperty('--boya', RENKLER[kayit.renk]);
  // Ses kaydırıcılarının tutamağı oyuncunun küpü.
  const t = document.createElement('canvas');
  portreCiz(t, 36, yuzHesapla({ girdi: 0 }, 0, true));
  document.documentElement.style.setProperty('--kup', 'url(' + t.toDataURL() + ')');
}

// ---- Başarımlar: damga defteri ve kısa bildirim. ----

// Damganın içindeki resim (100 birimlik karede). Yerlerinki temalar.js'teki eşyalardır.
const DAMGA_CIZIMLERI = {
  firca: function (p) {
    p.cokgen([[62, 8], [92, 38], [58, 72], [28, 42]], '#c98a4b');
    p.cokgen([[28, 42], [58, 72], [48, 82], [18, 52]], '#c9d2d0');
    p.yol(function (c) { c.moveTo(18, 52); c.lineTo(48, 82); c.quadraticCurveTo(30, 100, 6, 94); c.quadraticCurveTo(16, 82, 8, 72); c.closePath(); }, '#d62f3a');
  },
  temiz: function (p) { // parlayan işaret
    p.cokgen([[10, 54], [24, 40], [40, 56], [78, 18], [92, 32], [40, 84]], '#4f9a4a');
    p.cokgen([[24, 8], [29, 18], [40, 22], [29, 27], [24, 38], [19, 27], [8, 22], [19, 18]], '#f0b43c');
  },
  kure: function (p) {
    p.daire(50, 50, 40, '#f0b43c');
    p.yol(function (c) { c.moveTo(20, 50); c.quadraticCurveTo(50, 22, 80, 50); c.quadraticCurveTo(50, 78, 20, 50); }, '#17231f');
    p.daire(50, 50, 8, '#f0b43c');
  },
  hedef: function (p) {
    p.daire(50, 50, 42, '#e9e7da');
    p.daire(50, 50, 29, '#d62f3a');
    p.daire(50, 50, 16, '#e9e7da');
    p.daire(50, 50, 6, '#d62f3a');
  },
  yildiz: function (p) { p.yildiz(50, 52, 46, '#f0b43c'); },
  tac: function (p) {
    p.cokgen([[10, 26], [32, 48], [50, 14], [68, 48], [90, 26], [82, 74], [18, 74]], '#f0b43c');
    p.cokgen([[18, 74], [82, 74], [80, 88], [20, 88]], '#c98a1f');
  },
  kilit: function (p) {
    p.yol(function (c) { c.moveTo(28, 48); c.lineTo(28, 34); c.arc(50, 34, 22, Math.PI, 0); c.lineTo(72, 48); c.lineTo(60, 48); c.lineTo(60, 34); c.arc(50, 34, 10, 0, Math.PI, true); c.lineTo(40, 48); c.closePath(); }, '#c9d2d0');
    p.cokgen([[18, 46], [82, 46], [80, 90], [20, 90]], '#f0b43c');
    p.cokgen([[45, 58], [55, 58], [57, 78], [43, 78]], '#17231f');
  },
  kupa: function (p) {
    p.yol(function (c) { c.arc(22, 30, 15, 0, Math.PI * 2); c.moveTo(93, 30); c.arc(78, 30, 15, 0, Math.PI * 2); }, '#c98a1f');
    p.yol(function (c) { c.moveTo(22, 10); c.lineTo(78, 10); c.quadraticCurveTo(78, 60, 50, 62); c.quadraticCurveTo(22, 60, 22, 10); }, '#f0b43c');
    p.cokgen([[43, 60], [57, 60], [59, 76], [41, 76]], '#c98a1f');
    p.cokgen([[28, 76], [72, 76], [76, 92], [24, 92]], '#8a5a2e');
  },
  kusursuz: function (p) { // taş kakmalı büyük taç
    p.cokgen([[6, 26], [30, 46], [50, 8], [70, 46], [94, 26], [84, 76], [16, 76]], '#f2c230');
    p.cokgen([[16, 76], [84, 76], [82, 92], [18, 92]], '#c99d15');
    [[6, 24], [50, 8], [94, 24]].forEach(function (n) { p.daire(n[0], n[1], 7, '#fffdf0'); });
    p.cokgen([[50, 44], [61, 58], [50, 72], [39, 58]], '#ff5d73');
    p.daire(28, 62, 5, '#9fe0ff');
    p.daire(72, 62, 5, '#9fe0ff');
  },
  kova: function (p) {
    p.yol(function (c) { c.moveTo(20, 34); c.quadraticCurveTo(50, -12, 80, 34); c.lineTo(73, 36); c.quadraticCurveTo(50, 2, 27, 36); c.closePath(); }, '#c9d2d0');
    p.cokgen([[16, 34], [84, 34], [74, 90], [26, 90]], '#9fb0ac');
    p.yol(function (c) { c.moveTo(16, 30); c.lineTo(84, 30); c.lineTo(82, 44); c.quadraticCurveTo(72, 40, 70, 58); c.quadraticCurveTo(62, 66, 60, 46); c.quadraticCurveTo(40, 40, 18, 44); c.closePath(); }, '#1565c0');
  }
};

function damgaSimgesi(c, ad, x, y, boyu) {
  if (!DAMGA_CIZIMLERI[ad]) { esyaCiz(c, ad, x, y, boyu); return; }
  c.save();
  c.translate(x, y);
  c.scale(boyu / 100, boyu / 100);
  c.lineJoin = c.lineCap = 'round';
  const boya = function (dolgu) {
    c.fillStyle = dolgu;
    c.fill();
    c.strokeStyle = GORUNUM.murekkep;
    c.lineWidth = 5;
    c.stroke();
  };
  const p = {
    yol: function (yol, dolgu) { c.beginPath(); yol(c); boya(dolgu); },
    cokgen: function (n, dolgu) {
      p.yol(function () { n.forEach(function (k, i) { c[i ? 'lineTo' : 'moveTo'](k[0], k[1]); }); c.closePath(); }, dolgu);
    },
    daire: function (dx, dy, r, dolgu) { p.yol(function () { c.arc(dx, dy, r, 0, Math.PI * 2); }, dolgu); },
    yildiz: function (dx, dy, r, dolgu) {
      p.yol(function () {
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + i * Math.PI / 5, u = i % 2 ? r * 0.46 : r;
          c[i ? 'lineTo' : 'moveTo'](dx + Math.cos(a) * u, dy + Math.sin(a) * u);
        }
        c.closePath();
      }, dolgu);
    }
  };
  DAMGA_CIZIMLERI[ad](p);
  c.restore();
}

// Damga: açıksa dişli kenarlı dolu pul, değilse kesik çizgili boş yer ve soluk resim.
function damgaCiz(tuval_, simge, acik, b) {
  const altin = simge === 'kusursuz'; // büyük ödül: altın pul, ötekilerden farklı
  const c = tuvalKur(tuval_, b, b, 0), m = b / 2;
  c.clearRect(0, 0, b, b);
  c.beginPath();
  if (acik) {
    for (let i = 0; i <= 32; i++) {
      const a = i * Math.PI / 16, r = i % 2 ? m * 0.9 : m * 0.99;
      c[i ? 'lineTo' : 'moveTo'](m + Math.cos(a) * r, m + Math.sin(a) * r);
    }
    c.fillStyle = altin ? altinGecisi(c, b / 18) : '#d9c49a';
    c.fill();
    c.beginPath();
    c.arc(m, m, m * 0.76, 0, Math.PI * 2);
    c.strokeStyle = altin ? '#5f4300' : '#a8322c';
    c.lineWidth = b * 0.045;
    c.stroke();
  } else {
    c.arc(m, m, m * 0.9, 0, Math.PI * 2);
    c.setLineDash([b * 0.07, b * 0.07]);
    c.strokeStyle = altin ? '#8a6500' : 'rgba(23,35,31,0.45)';
    c.lineWidth = Math.max(1.2, b * 0.028);
    c.stroke();
    c.setLineDash([]);
  }
  c.globalAlpha = acik ? 1 : altin ? 0.5 : 0.28;
  damgaSimgesi(c, simge, b * 0.23, b * 0.23, b * 0.54);
  c.globalAlpha = 1;
}

function basarimlariCiz() {
  const liste = $('basarimListesi');
  const hallar = basarimDurumu(kayit);
  if (!liste.children.length) {
    hallar.forEach(function () {
      const li = document.createElement('li');
      li.innerHTML = '<canvas aria-hidden="true"></canvas><div><b></b><p></p></div><span></span>';
      liste.appendChild(li);
    });
    // Açık büyük ödüle basınca kutlama yeniden izlenir.
    const son = liste.children[hallar.findIndex(function (a) { return a.id === 'kusursuz'; })];
    son.className = 'altin';
    const izle = function () {
      if (!son.classList.contains('acik')) return;
      Ses.cal('tik');
      AltinKutlama.basla();
    };
    son.addEventListener('click', izle);
    son.addEventListener('keydown', function (olay) {
      if (olay.key !== 'Enter' && olay.key !== ' ') return;
      olay.preventDefault();
      olay.stopPropagation();
      izle();
    });
  }
  hallar.forEach(function (a, i) {
    const li = liste.children[i];
    li.classList.toggle('acik', a.acik);
    const anahtar = [a.acik, pikselOrani()].join();
    if (li.firstChild.dataset.cizim !== anahtar) {
      damgaCiz(li.firstChild, a.simge, a.acik, 58);
      li.firstChild.dataset.cizim = anahtar;
    }
    yaz(li.querySelector('b'), metin('basarim_' + a.id));
    yaz(li.querySelector('p'), metin('basarimKosul_' + a.id) + (a.id === 'kusursuz' && a.acik ? ' · ' + metin('altinIzle') + ' ▸' : ''));
    if (a.id === 'kusursuz') {
      if (a.acik) { li.tabIndex = 0; li.setAttribute('role', 'button'); }
      else { li.removeAttribute('tabindex'); li.removeAttribute('role'); }
    }
    yaz(li.lastChild, a.acik ? '✓' : a.deger + '/' + a.hedef);
  });
  yaz($('basarimSayisi'), metin('basarimSayi', { n: hallar.filter(function (a) { return a.acik; }).length, toplam: hallar.length }));
}

// ---- İstatistik defteri: toplamlar, altında oynanmış bölümler; bölüme basınca levelleri. ----

let defter = 'basarim'; // açık sekme: 'basarim' ya da 'istatistik'
let acikSatir = null;   // levelleri gösterilen bölüm: 0-9 yer, 'zor'
const ISTATISTIK_ADLARI = { yenilgi: 'istYenilgi', bastan: 'istBastan', geri: 'istGeri', bitirme: 'istBitirme' };
const YENILGI_SIMGESI = svg(YILDIZ_YOLU + '<path class="cizgiYildiz" d="M3 4.6L5.6 2.2 21.4 19.6l-2.6 2.4z"/>', 'kacanYildiz');
const BITIRME_SIMGESI = svg(yol_('M2.6 12.6l3.6-3.4 3.9 4 8-8.800 3.6 3.200-11.400 12.400z'));
function istatistikSimgesi(ad) {
  return { yenilgi: YENILGI_SIMGESI, bastan: SIMGE.bastan, geri: SIMGE.geriAl, bitirme: BITIRME_SIMGESI }[ad];
}
document.querySelectorAll('[data-say]').forEach(function (oge) {
  oge.insertAdjacentHTML('afterbegin', istatistikSimgesi(oge.dataset.say));
});

function yeniOge(tur, sinif, yazi) {
  const o = document.createElement(tur);
  if (sinif) o.className = sinif;
  if (yazi !== undefined) o.textContent = yazi;
  return o;
}

// Ad ve dört sayı. Meydan okumada geri alma yoktur: çizgi.
function sayiSutunlari(oge, s, zor) {
  ISTATISTIK_ALANLARI.forEach(function (a) {
    const yazi = zor && a === 'geri' ? '–' : String(s[a]);
    // Beş basamaktan uzun sayı 38 piksellik sütuna küçük yazıyla sığar.
    oge.appendChild(yeniOge('span', yazi.length > 4 ? 'sayi uzun' : 'sayi', yazi));
  });
}
function satirEtiketi(ad, s, zor) {
  return ad + ': ' + ISTATISTIK_ALANLARI.filter(function (a) { return !(zor && a === 'geri'); })
    .map(function (a) { return metin(ISTATISTIK_ADLARI[a]) + ' ' + s[a]; }).join(', ');
}

// Oynanmış bölümler: sayısı ya da yıldızı olan leveller.
function istatistikBolumleri() {
  const grup = function (kimlik, ad, simge, mod_, adet, ilk, yildiz) {
    const leveller = [];
    for (let i = 0; i < adet; i++) {
      const sira_ = ilk + i, s = istatistikOku(kayit.istatistik, mod_, ZOR_TURLERI[0].id, sira_);
      if (yildiz[sira_] || ISTATISTIK_ALANLARI.some(function (a) { return s[a]; })) leveller.push({ no: i + 1, sayilar: s });
    }
    return leveller.length ? { kimlik: kimlik, ad: ad, simge: simge, zor: mod_ === 'zor', leveller: leveller,
      toplam: istatistikTopla(leveller.map(function (l) { return l.sayilar; })) } : null;
  };
  return TEMALAR.map(function (T, yer) {
    return grup(yer, metin('yer' + (yer + 1)), T.simge, 'bolum', BOLUM_BOYU, yer * BOLUM_BOYU, kayit.yildiz);
  }).concat(ZOR_TURLERI.map(function (tur) {
    return grup('zor', metin('zorDugme'), 'kilit', 'zor', tur.bolumler.length, 0, kayit.zor[tur.id]);
  })).filter(Boolean);
}

function istatistikCiz() {
  const kutu = $('istatistikKutusu');
  kutu.textContent = '';
  const bolumler = istatistikBolumleri();
  if (!bolumler.length) { kutu.appendChild(yeniOge('p', 'istBos', metin('istBos'))); return; }

  const toplam = istatistikToplam(kayit.istatistik);
  const ust = yeniOge('dl', 'istToplam');
  ust.setAttribute('aria-label', metin('istToplam'));
  ISTATISTIK_ALANLARI.forEach(function (a) {
    const d = yeniOge('div');
    d.innerHTML = istatistikSimgesi(a);
    const sayi = String(toplam[a]);
    d.append(yeniOge('dd', sayi.length > 6 ? 'cokUzun' : sayi.length > 4 ? 'uzun' : '', sayi), yeniOge('dt', '', metin(ISTATISTIK_ADLARI[a])));
    ust.appendChild(d);
  });
  kutu.appendChild(ust);

  const defter_ = yeniOge('div', 'istDefter');
  const baslik = yeniOge('div', 'istSatir istBaslik');
  baslik.setAttribute('aria-hidden', 'true');
  baslik.appendChild(yeniOge('span'));
  ISTATISTIK_ALANLARI.forEach(function (a) {
    const s = yeniOge('span', 'sayi');
    s.innerHTML = istatistikSimgesi(a);
    s.title = metin(ISTATISTIK_ADLARI[a]);
    baslik.appendChild(s);
  });
  defter_.appendChild(baslik);
  bolumler.forEach(function (b) {
    const dugme = yeniOge('button', 'istSatir istBolum');
    dugme.type = 'button';
    dugme.dataset.bolum = b.kimlik;
    dugme.setAttribute('aria-expanded', acikSatir === b.kimlik);
    dugme.setAttribute('aria-label', satirEtiketi(b.ad, b.toplam, b.zor));
    const ad = yeniOge('span', 'ad');
    const resim = yeniOge('canvas');
    resim.setAttribute('aria-hidden', 'true');
    damgaSimgesi(tuvalKur(resim, 28, 28, 1), b.simge, 0, 0, 28);
    ad.append(resim, yeniOge('b', '', b.ad));
    dugme.appendChild(ad);
    sayiSutunlari(dugme, b.toplam, b.zor);
    dugme.addEventListener('click', function () {
      Ses.cal('tik');
      acikSatir = acikSatir === b.kimlik ? null : b.kimlik;
      istatistikCiz();
      const yeni = kutu.querySelector('[data-bolum="' + b.kimlik + '"]');
      yeni.focus({ preventScroll: true });
    });
    defter_.appendChild(dugme);
    if (acikSatir !== b.kimlik) return;
    b.leveller.forEach(function (l) {
      const satir = yeniOge('div', 'istSatir istLevel');
      satir.setAttribute('role', 'group');
      satir.setAttribute('aria-label', satirEtiketi(metin('bolumEtiket', { n: l.no }), l.sayilar, b.zor));
      satir.appendChild(yeniOge('span', 'ad', metin('bolumEtiket', { n: l.no })));
      sayiSutunlari(satir, l.sayilar, b.zor);
      defter_.appendChild(satir);
    });
  });
  kutu.appendChild(defter_);
}

function defterCiz() {
  document.querySelectorAll('[data-defter]').forEach(function (d) {
    d.setAttribute('aria-selected', d.dataset.defter === defter);
  });
  const ist = defter === 'istatistik';
  $('istatistikKutusu').hidden = !ist;
  $('basarimListesi').hidden = ist;
  $('basarimSayisi').hidden = ist;
  if (ist) istatistikCiz();
  else basarimlariCiz();
}
document.querySelectorAll('[data-defter]').forEach(function (dugme) {
  dugme.addEventListener('click', function () {
    Ses.cal('tik');
    defter = dugme.dataset.defter;
    defterCiz();
  });
});

let bildirimSuresi = null;
// Oyunu bölmez: üstte kısa süre durur, dokunuşu geçirir.
function basarimBildir() {
  if (!bekleyenBasarim.length) return;
  const idler = bekleyenBasarim;
  bekleyenBasarim = [];
  const kutu = $('basarimBildirimi'), a = BASARIMLAR.find(function (a) { return a.id === idler[0]; });
  damgaCiz(kutu.querySelector('canvas'), a.simge, true, 44);
  kutu.querySelector('small').textContent = metin('yeniBasarim');
  kutu.querySelector('b').textContent = metin('basarim_' + a.id) + (idler.length > 1 ? ' +' + (idler.length - 1) : '');
  kutu.hidden = false;
  mekanikSesi('basarim');
  clearTimeout(bildirimSuresi);
  bildirimSuresi = setTimeout(function () { kutu.hidden = true; }, 3400);
}

// ---- Soru kartı: sıfırlama onayı ve ilk kural anlatımı. ----

// dugmeler: [{ yazi: anahtar, ana: bool, islev }]. "ana" olan kolay seçimdir, odak ona gider.
function soruAc(yaziAnahtari, dugmeler) {
  $('soruYazisi').textContent = metin(yaziAnahtari);
  const kutu = $('soruDugmeleri');
  kutu.textContent = '';
  dugmeler.forEach(function (d) {
    const dugme = document.createElement('button');
    dugme.type = 'button';
    dugme.textContent = metin(d.yazi);
    if (d.ana) dugme.className = 'ana';
    dugme.addEventListener('click', function () {
      Ses.cal('tik');
      soruKapat();
      if (d.islev) d.islev();
    });
    kutu.appendChild(dugme);
  });
  EKRANLAR.forEach(function (e) { $('ekran-' + e).inert = true; });
  $('soru').hidden = false;
  const kolay = kutu.querySelector('.ana');
  if (kolay) kolay.focus();
}

function soruKapat() {
  $('soru').hidden = true;
  EKRANLAR.forEach(function (e) { $('ekran-' + e).inert = false; });
  odakla();
}

// İki ayrı onay. İkinci soruda düğmeler yer değiştirir: art arda iki dokunuş silmesin.
function sifirlamaSor() {
  $('sifirlandi').textContent = '';
  soruAc('sifirla1', [{ yazi: 'vazgec', ana: true }, {
    yazi: 'devamEt',
    islev: function () { soruAc('sifirla2', [{ yazi: 'evetSil', islev: ilerlemeyiSifirla }, { yazi: 'vazgec', ana: true }]); }
  }]);
}

function ilerlemeyiSifirla() {
  const yeni = kayitSifirla(kayit);
  Object.keys(kayit).forEach(function (a) { delete kayit[a]; });
  Object.assign(kayit, yeni);
  kayitYaz();
  animasyonuKes();
  bolum = null;
  durum = undefined;
  mod = 'bolum';
  sira = 0;
  masaOlcusu = '';
  sekme = 'renk';
  defter = 'basarim';
  acikSatir = null;
  animasyonUygula();
  $('bitisPaneli').hidden = true;
  giyimUygula();
  renkUygula();
  ekranYenile();
  $('sifirlandi').textContent = metin('sifirlandi');
}

function sesGoster() {
  Ses.ayarla(kayit.muzikDuzeyi, kayit.efektDuzeyi);
  ['muzik', 'efekt'].forEach(function (ad) {
    const dugme = $(ad + 'Dugmesi');
    dugme.setAttribute('aria-pressed', kayit[ad]);
    const yazi = metin('yuzde', { n: kayit[ad + 'Duzeyi'] });
    $(ad + 'Kaydirici').value = kayit[ad + 'Duzeyi'];
    $(ad + 'Kaydirici').setAttribute('aria-valuetext', yazi);
    $(ad + 'Kaydirici').style.setProperty('--dolu', kayit[ad + 'Duzeyi'] / 100);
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

function animasyonGoster() {
  $('animasyonDugmesi').setAttribute('aria-pressed', kayit.animasyon);
  $('animasyonDugmesi').textContent = metin(kayit.animasyon ? 'acik' : 'kapali');
}
$('animasyonDugmesi').addEventListener('click', function () {
  kayit.animasyon = !kayit.animasyon;
  kayitYaz();
  animasyonUygula();
  animasyonGoster();
  if (bolum) ciz(gorunenBoya());
  Ses.cal('tik');
});

function desenGoster() {
  $('desenDugmesi').setAttribute('aria-pressed', kayit.desen);
  $('desenDugmesi').textContent = metin(kayit.desen ? 'acik' : 'kapali');
}
$('desenDugmesi').addEventListener('click', function () {
  kayit.desen = !kayit.desen;
  kayitYaz();
  giyimUygula();
  desenGoster();
  if (bolum) ciz(gorunenBoya());
  Ses.cal('tik');
});

// Dar ekranda "Geri" yalnız okla görünür (stil.css); başlığa yer kalır.
function baslikEni() { return Math.min(window.innerWidth - (window.innerWidth <= 420 ? 140 : 220), 300); }

// Dil ya da ekran değişince görünen her şeyi yeniden yazar.
function ekranYenile() {
  document.documentElement.lang = DIL_KODLARI[dil] || dil;
  document.title = OYUN_ADI;
  document.querySelectorAll('[data-metin]').forEach(function (oge) {
    oge.textContent = metin(oge.dataset.metin);
  });
  document.querySelectorAll('[data-baslik]').forEach(function (oge) {
    boyaliYazi(oge, metin(oge.dataset.baslik), { b: 6, renk: '#e9e7da', dil: dil, enCok: baslikEni() });
  });
  document.querySelectorAll('[data-etiket]').forEach(function (oge) {
    oge.setAttribute('aria-label', metin(oge.dataset.etiket));
  });
  $('dilAdi').textContent = DIL_ADLARI[dil];
  document.querySelectorAll('[data-dil]').forEach(function (dugme) {
    dugme.setAttribute('aria-pressed', dugme.dataset.dil === dil);
  });
  boyaliYazi($('oynaDugmesi'), metin(kayit.basladi ? 'devam' : 'oyna'),
    { b: 7, renk: RENKLER[kayit.renk], dil: dil, enCok: 220 });
  $('dolapDugmesi').textContent =
    metin('dolapSayi', { n: acikRenkler(kayit.yildiz, kayit.zor).length + acikGozlukler(kayit.yildiz, kayit.zor).length - 1,
      toplam: RENKLER.length + GOZLUKLER.length });
  $('baslikYazisi').textContent = OYUN_ADI;
  $('paylasDugmesi').textContent = metin('gonder');
  if (ekran === 'bolumler') yerleriCiz();
  if (ekran === 'leveller') seciciCiz();
  if (ekran === 'zor') zorCiz();
  if (ekran === 'dolap') dolapCiz();
  if (ekran === 'basarimlar') defterCiz();
  if (ekran === 'menu') {
    const hallar = basarimDurumu(kayit);
    $('basarimSayaci').textContent = hallar.filter(function (a) { return a.acik; }).length + '/' + hallar.length;
  }
  desenGoster();
  animasyonGoster();
  if (ekran === 'menu') vitrinAc();
  sesGoster();
  titresimGoster();
  if (bolum) guncelle();
  if (mod === 'ogretici') Ogretici.ciz();
  if (!$('bitisPaneli').hidden) bitisYaz();
}

function dilSec(yeni) {
  $('sifirlandi').textContent = '';
  dil = yeni;
  kayit.dil = yeni;
  kayitYaz();
  ekranYenile();
  Ses.cal('tik');
}

// ---- Menü vitrini: boyayla yazılmış ad ve kaldığı bölümde gezinen küçük tahta. ----

const vitrin = { kimlik: 0, bolum: null, hamleler: [], baslikBasi: 0, sira: -1 };

// Kaldığı bölümün haritası; çözümü göstermeyen kısa gezinti (kurallar.js).
function vitrinHazirla() {
  if (vitrin.sira === kayit.son) return;
  vitrin.sira = kayit.son;
  vitrin.bolum = bolumOku(LEVELLER[vitrin.sira].harita);
  vitrin.hamleler = gezinti(vitrin.bolum, 7 + vitrin.sira);
}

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
  vitrinHazirla();
  const genis = window.innerWidth >= 820 && window.innerHeight > 560;
  // Yan tutulan telefon: başlık ve tahta solda, düğmeler sağda (stil.css ile aynı koşul).
  const yatay = window.matchMedia('(orientation: landscape) and (max-height: 560px)').matches;
  const alan = genis ? Math.min(500, window.innerWidth - 420)
    : yatay ? Math.min(420, window.innerWidth - 360) : Math.min(window.innerWidth - 36, 420);
  const harfler = baslikKareleri(OYUN_ADI.toUpperCase().split(' '));
  const hb = Math.max(4, Math.min(genis ? 15 : 10, Math.floor(alan / (harfler.en + 3.5)),
    yatay ? Math.floor(window.innerHeight / 36) : 99));
  const baslikC = tuvalKur($('baslikTuvali'), harfler.en * hb, harfler.boy * hb, Math.ceil(hb * 1.7));
  // Tahta, düğmeler ve başlıktan kalan yere sığar; yer yoksa hiç çizilmez, düğmeler itilmez.
  const artan = genis ? window.innerHeight - 330
    : window.innerHeight - $('baslikTuvali').offsetHeight - 60 -
      (yatay ? 0 : document.querySelector('#ekran-menu .yan').offsetHeight);
  const tb = Math.floor(Math.min(genis ? 52 : 34, artan / (vitrin.bolum.boy + 0.4), alan / vitrin.bolum.en));
  $('vitrinKabi').hidden = tb < 8;
  if (!vitrin.gorunum) vitrin.gorunum = TahtaGorunumu($('vitrinKabi'), $('vitrinTuvali'));
  const g = vitrin.gorunum;
  g.kur(vitrin.bolum, Math.max(8, tb), pikselOrani(), TEMALAR[yerSirasi(vitrin.sira)]);
  const renk = RENKLER[kayit.renk];
  const basla = performance.now();
  if (!vitrin.baslikBasi) vitrin.baslikBasi = basla; // başlık yalnız ilk açılışta boyanır

  // Oyundaki katmanların aynısı: kayarken yalnız küp yer değiştirir.
  const kareCizimi = function (adim, ara, simdi) {
    const b = vitrin.bolum;
    const boya = new Set([b.baslangic]);
    vitrin.hamleler.slice(0, adim).forEach(function (h) { h.yol.forEach(function (no) { boya.add(no); }); });
    let yer = adim ? vitrin.hamleler[adim - 1].yol.slice(-1)[0] : b.baslangic;
    let kare = { x: yer % b.en, y: Math.floor(yer / b.en) };
    let bakis_ = adim ? vitrin.hamleler[adim - 1].yon : 'asagi';
    const h = vitrin.hamleler[adim];
    const faz = adim % 2; // kapılı haritada gezinti de sırayla açıp kapatır
    const olay = { girdi: simdi, bak: YONLER[bakis_] };
    if (h && ara > 0) {
      const i = ara * (h.yol.length - 1);
      for (let n = 0; n <= yolAdimi(h.adimlar, i, h.yol.length - 1); n++) boya.add(h.yol[n]);
      kare = yolNoktasi(b.en, h.yol, h.adimlar, i);
      bakis_ = h.adimlar ? h.adimlar[Math.min(Math.floor(i), h.adimlar.length - 1)].yon : h.yon;
      olay.kayma = { yon: bakis_, uzunluk: h.yol.length - 1 };
    }
    // Kare köprüden çıkınca menüde de köprü kırılır.
    g.boya(boya, renk, null, kirikKopruler(b, boya, Math.round(kare.y) * b.en + Math.round(kare.x)));
    g.kapi(faz, !suslerKapali());
    g.kup(kare, { renk: renk, bakis: bakis_, yuz: yuzHesapla(olay, simdi, suslerKapali()) });
  };

  if (suslerKapali()) { // hareketsiz: yarısı boyanmış bir an
    baslikCiz(baslikC, harfler, hb, renk, 1);
    kareCizimi(Math.ceil(vitrin.hamleler.length * 0.6), 0, 0);
    return;
  }
  let son = 0, baslikBitti = false, oncekiAdim = '';
  const dongu = function (simdi) {
    if (ekran !== 'menu') return; // görünmeyince durur
    vitrin.kimlik = requestAnimationFrame(dongu);
    // Her hamle 900 ms (320 ms'si kayma); sonunda biraz bekler, baştan alır.
    const tur = vitrin.hamleler.length * 900 + 2200;
    const t = Math.max(0, simdi - basla) % tur;
    const adim = Math.min(vitrin.hamleler.length, Math.floor(t / 900));
    const ara = adim < vitrin.hamleler.length ? Math.max(0, (t % 900) - 580) / 320 : 0;
    // Beklerken seyrek çizilir (pil).
    if (ara === 0 && adim + ' ' === oncekiAdim && simdi - son < 90) return;
    son = simdi;
    oncekiAdim = adim + ' ';
    if (!baslikBitti) {
      const oran = Math.max(0, Math.min(1, (simdi - vitrin.baslikBasi) / 1300));
      baslikCiz(baslikC, harfler, hb, renk, oran);
      baslikBitti = oran === 1;
    }
    kareCizimi(adim, Math.sin(ara * Math.PI / 2), simdi);
  };
  vitrin.kimlik = requestAnimationFrame(dongu);
}

// Dolaptaki önizleme: oyundakiyle aynı tahta ve küp. Dokunulan boyaya bakar, yenisine sevinir.
const onizlemeYuzu = {};
let onizleme = null, onizlemeOlcusu = '';
function onizlemeCiz() {
  if (!onizleme) {
    onizleme = TahtaGorunumu($('onizlemeKabi'), $('onizlemeTuvali'));
  }
  const b = DAR_EKRAN.matches ? 40 : Math.max(40, Math.min(52, Math.floor((window.innerWidth - 28) / 6)));
  const olcu = b + ':' + pikselOrani();
  if (onizlemeOlcusu !== olcu) {
    onizlemeOlcusu = olcu;
    onizleme.kur(bolumOku(['######', '#B...#', '######']), b, pikselOrani());
  }
  onizleme.boya(new Set([7, 8, 9]), RENKLER[kayit.renk]);
  const simdi = performance.now();
  onizleme.kup({ x: 3, y: 1 }, { renk: RENKLER[kayit.renk], bakis: 'sag',
    yuz: yuzHesapla({ girdi: onizlemeYuzu.girdi || simdi, bak: onizlemeYuzu.bak || { x: -1, y: 0 }, engel: onizlemeYuzu.engel,
      renkSevinci: onizlemeYuzu.renkSevinci }, simdi, suslerKapali()) });
}
function bakilanRenk(dugme) {
  const a = dugme.getBoundingClientRect(), b = $('onizleme').getBoundingClientRect();
  const dx = a.left + a.width / 2 - (b.left + b.width / 2), dy = a.top - b.top, u = Math.hypot(dx, dy) || 1;
  onizlemeYuzu.bak = { x: dx / u, y: dy / u };
  onizlemeYuzu.girdi = performance.now();
}
setInterval(function () { if (ekran === 'dolap' && !document.hidden) onizlemeCiz(); }, 80);

window.addEventListener('resize', function () {
  if (ekran === 'menu') vitrinAc();
  if (ekran === 'bolumler' || ekran === 'leveller') ekranYenile();
});

// ---- Düğmeler ----

document.querySelectorAll('[data-git]').forEach(function (dugme) {
  dugme.addEventListener('click', function () { Ses.cal('tik'); ekranAc(dugme.dataset.git); });
});
document.querySelectorAll('[data-geri]').forEach(function (dugme) {
  dugme.addEventListener('click', function () { Ses.cal('tik'); geriGit(); });
});
// Dil seçici: kapalıyken tek düğme, açılınca her dil kendi adıyla.
Object.keys(DIL_ADLARI).forEach(function (kod) {
  const dugme = document.createElement('button');
  dugme.type = 'button';
  dugme.dataset.dil = kod;
  dugme.lang = DIL_KODLARI[kod] || kod;
  dugme.textContent = DIL_ADLARI[kod];
  dugme.addEventListener('click', function () {
    dilListesiAc(false);
    dilSec(kod);
    $('dilDugmesi').focus();
  });
  $('dilListesi').appendChild(dugme);
});
function dilListesiAc(acik) {
  $('dilListesi').hidden = !acik;
  $('dilDugmesi').setAttribute('aria-expanded', acik);
}
$('dilDugmesi').addEventListener('click', function () {
  Ses.cal('tik');
  dilListesiAc($('dilListesi').hidden);
  if (!$('dilListesi').hidden) $('dilListesi').scrollIntoView({ block: 'nearest' });
});
$('sifirlaDugmesi').addEventListener('click', function () { Ses.cal('tik'); sifirlamaSor(); });
$('karistirDugmesi').addEventListener('click', karistir);
document.querySelectorAll('[data-sekme]').forEach(function (dugme) {
  dugme.addEventListener('click', function () { sekme = dugme.dataset.sekme; dolapCiz(); Ses.cal('tik'); });
});
// Bitişte yalnız gözlük kazanıldıysa "Rafa bak" gözlük sekmesini açsın.
document.querySelector('#yeniDugmeleri [data-git="dolap"]').addEventListener('click', function () {
  sekme = sonuc3 && !sonuc3.yeniRenk ? 'gozluk' : 'renk';
  dolapCiz();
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
giyimUygula();
renkUygula();
ekranAc('menu');

// Bu iki döngü "ekran" değişkenine bakar; o yüzden her şey yüklendikten sonra başlar.
bostaCanlandir();
yuzDongusu();
