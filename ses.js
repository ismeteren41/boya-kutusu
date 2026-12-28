// Sesler: hepsi burada Web Audio ile üretilir; ses dosyası yok, telif derdi de yok.
// Her ses bir "düzen" alır; böylece test.html aynı sesleri hoparlöre vermeden ölçebilir.

const MUZIK_DUZEYI = 0.13;   // müzik efektlerin belirgin biçimde altında kalsın
const ENGEL_ARASI = 0.25;    // duvara üst üste basınca "güm" yağmasın (saniye)

// Kaydırıcıdaki 0-100 sayısını ses çarpanına çevirir. Kare alınır çünkü kulak
// düşük seslerdeki farkı daha çok duyar. Efektte 100, müzikte 60 = eski gürlük.
function efektKazanci(duzey) { return Math.pow(duzey / 100, 2); }
function muzikKazanci(duzey) { return MUZIK_DUZEYI * Math.pow(duzey / 60, 2); }

// Bütün sesler sınırlayıcıdan geçer: üst üste binseler de patlama/cızırtı olmaz.
function sesDuzeniKur(baglam, duzeyler, gurultu) {
  duzeyler = duzeyler || { muzik: 60, efekt: 100 };
  const sinirlayici = baglam.createDynamicsCompressor();
  sinirlayici.threshold.value = -12;
  sinirlayici.knee.value = 6;
  sinirlayici.ratio.value = 12;
  sinirlayici.attack.value = 0.003;
  sinirlayici.release.value = 0.2;
  sinirlayici.connect(baglam.destination);

  const ana = kazancKur(baglam, 0.8, sinirlayici);
  const efekt = kazancKur(baglam, efektKazanci(duzeyler.efekt), ana);
  const muzik = kazancKur(baglam, muzikKazanci(duzeyler.muzik), ana);
  const kisma = kazancKur(baglam, 1, muzik); // bölüm bitince müziği kısmak için

  // Fırça sesi için bir saniyelik hışırtı.
  const hisirti = baglam.createBuffer(1, baglam.sampleRate, baglam.sampleRate);
  const veri = hisirti.getChannelData(0);
  if (gurultu && gurultu.length >= veri.length) veri.set(gurultu.subarray(0, veri.length));
  else gurultuDoldur(veri);

  return { baglam: baglam, efekt: efekt, muzik: muzik, kisma: kisma, hisirti: hisirti };
}

function gurultuDoldur(veri) {
  for (let i = 0; i < veri.length; i++) veri[i] = Math.random() * 2 - 1;
  return veri;
}

function kazancKur(baglam, deger, hedef) {
  const dugum = baglam.createGain();
  dugum.gain.value = deger;
  dugum.connect(hedef);
  return dugum;
}

// Tek nota. Ses yumuşak açılıp söner; ani başlayıp bitse "tık" diye duyulurdu.
function notaCal(duzen, hedef, t, ayar) {
  const baglam = duzen.baglam;
  const kaynak = baglam.createOscillator();
  const zarf = kazancKur(baglam, 0, hedef);
  const bitis = t + ayar.sure;
  kaynak.type = ayar.tur || 'sine';
  kaynak.frequency.setValueAtTime(ayar.frekans, t);
  if (ayar.son) kaynak.frequency.exponentialRampToValueAtTime(ayar.son, bitis);
  zarf.gain.setValueAtTime(0, t);
  zarf.gain.linearRampToValueAtTime(ayar.ses, t + (ayar.giris || 0.008));
  zarf.gain.exponentialRampToValueAtTime(0.001, bitis);
  zarf.gain.linearRampToValueAtTime(0, bitis + 0.01);
  kaynak.connect(zarf);
  kaynak.start(t);
  kaynak.stop(bitis + 0.02);
}

// Efektler. t: sesin başlayacağı an (saniye).
const EFEKTLER = {
  // Kayma boyunca süren fırça sesi. Dönen işlev, hamle geri alınırsa sesi keser.
  kayma: function (duzen, t, sure) {
    const baglam = duzen.baglam;
    const kaynak = baglam.createBufferSource();
    const suzgec = baglam.createBiquadFilter();
    const kesici = kazancKur(baglam, 1, duzen.efekt);
    const zarf = kazancKur(baglam, 0, kesici);
    kaynak.buffer = duzen.hisirti;
    kaynak.loop = true;
    suzgec.type = 'bandpass';
    suzgec.Q.value = 0.8;
    suzgec.frequency.setValueAtTime(700, t);
    suzgec.frequency.linearRampToValueAtTime(1500, t + sure);
    zarf.gain.setValueAtTime(0, t);
    zarf.gain.linearRampToValueAtTime(0.45, t + sure * 0.3);
    zarf.gain.linearRampToValueAtTime(0, t + sure);
    kaynak.connect(suzgec);
    suzgec.connect(zarf);
    kaynak.start(t);
    kaynak.stop(t + sure + 0.02);
    return function () {
      kesici.gain.setTargetAtTime(0, baglam.currentTime, 0.015);
    };
  },
  inis: function (duzen, t) {
    notaCal(duzen, duzen.efekt, t, { frekans: 180, son: 60, sure: 0.18, ses: 0.5 });
  },
  // sira: bu kaymada kaçıncı yeni kare; ses her karede biraz incelir.
  plip: function (duzen, t, sira) {
    const basamak = [0, 2, 4, 7, 9, 12, 14, 16, 19]; // birbirine hep uyan aralıklar
    const frekans = 523 * Math.pow(2, basamak[Math.min(sira || 0, basamak.length - 1)] / 12);
    notaCal(duzen, duzen.efekt, t, { frekans: frekans * 0.93, son: frekans, sure: 0.13, ses: 0.4 });
  },
  engel: function (duzen, t) {
    notaCal(duzen, duzen.efekt, t, { frekans: 130, son: 85, tur: 'triangle', sure: 0.13, ses: 0.6 });
  },
  geriAl: function (duzen, t) {
    notaCal(duzen, duzen.efekt, t, { frekans: 620, son: 520, sure: 0.11, ses: 0.22 });
    notaCal(duzen, duzen.efekt, t + 0.08, { frekans: 440, son: 370, sure: 0.14, ses: 0.22 });
  },
  bastan: function (duzen, t) {
    [587, 440, 294].forEach(function (frekans, i) {
      notaCal(duzen, duzen.efekt, t + i * 0.07, { frekans: frekans, tur: 'triangle', sure: 0.12, ses: 0.2 });
    });
  },
  kure: function (duzen, t) {
    [784, 1175, 1568].forEach(function (frekans, i) {
      notaCal(duzen, duzen.efekt, t + i * 0.07, { frekans: frekans, sure: 0.28, ses: 0.3, tur: 'triangle' });
    });
  },
  tik: function (duzen, t) {
    notaCal(duzen, duzen.efekt, t, { frekans: 880, son: 660, tur: 'triangle', sure: 0.07, ses: 0.7 });
  },
  // Sayaç doldu: kısa, parlak iki nota.
  hak: function (duzen, t) {
    notaCal(duzen, duzen.efekt, t, { frekans: 988, tur: 'triangle', sure: 0.1, ses: 0.3 });
    notaCal(duzen, duzen.efekt, t + 0.07, { frekans: 1319, tur: 'triangle', sure: 0.22, ses: 0.3 });
  },
  // 3 yıldız şenliği (yaklaşık 2,5 sn): boya şapırtısı, yükselen üç vuruş, sonra akor.
  // Anlar kutlama.js'teki YILDIZ_ANLARI ile aynıdır. Dönen işlev sesi keser.
  fanfar: function (duzen, t) {
    const baglam = duzen.baglam;
    const kesici = kazancKur(baglam, 1, duzen.efekt);
    const cal = function (an, ayar) { notaCal(duzen, kesici, t + an, ayar); };
    duzen.kisma.gain.setTargetAtTime(0.25, t, 0.05);
    duzen.kisma.gain.setTargetAtTime(1, t + 2.4, 0.4);

    const kaynak = baglam.createBufferSource(), suzgec = baglam.createBiquadFilter();
    const zarf = kazancKur(baglam, 0, kesici);
    kaynak.buffer = duzen.hisirti;
    suzgec.type = 'lowpass';
    suzgec.frequency.setValueAtTime(2400, t);
    suzgec.frequency.exponentialRampToValueAtTime(300, t + 0.6);
    zarf.gain.setValueAtTime(0, t);
    zarf.gain.linearRampToValueAtTime(0.4, t + 0.04);
    zarf.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
    kaynak.connect(suzgec);
    suzgec.connect(zarf);
    kaynak.start(t);
    kaynak.stop(t + 0.65);

    [523, 659, 784].forEach(function (frekans, i) {
      const an = 0.6 + i * 0.38;
      cal(an, { frekans: 150, son: 55, sure: 0.2, ses: 0.4 }); // yıldızın yere vuruşu
      cal(an, { frekans: frekans, tur: 'triangle', sure: 0.35, ses: 0.26 });
      cal(an, { frekans: frekans * 2, sure: 0.22, ses: 0.09 });
    });
    [523, 659, 784, 1047].forEach(function (frekans) {
      cal(1.76, { frekans: frekans, tur: 'triangle', sure: 0.85, ses: 0.13 });
    });
    [1047, 1319, 1568, 2093].forEach(function (frekans, i) {
      cal(1.84 + i * 0.08, { frekans: frekans, sure: 0.4, ses: 0.1 });
    });
    return function () {
      const simdi = baglam.currentTime;
      kesici.gain.setTargetAtTime(0, simdi, 0.02);
      duzen.kisma.gain.cancelScheduledValues(simdi);
      duzen.kisma.gain.setTargetAtTime(1, simdi, 0.2);
    };
  },
  // Kazanılan her yıldız için bir nota; bu sırada müzik hafifçe kısılır.
  bitis: function (duzen, t, yildiz) {
    duzen.kisma.gain.setTargetAtTime(0.4, t, 0.05);
    duzen.kisma.gain.setTargetAtTime(1, t + 1.3, 0.3);
    [523, 659, 784].slice(0, yildiz).forEach(function (frekans, i) {
      const an = t + i * 0.2;
      const sure = i === yildiz - 1 ? 0.6 : 0.25;
      notaCal(duzen, duzen.efekt, an, { frekans: frekans, tur: 'triangle', sure: sure, ses: 0.28 });
      notaCal(duzen, duzen.efekt, an, { frekans: frekans * 2, sure: sure * 0.6, ses: 0.08 });
    });
  }
};

// ---- Müzik ----
// Üç farklı bölümlü, 24 ölçülük özgün döngü (60 saniye).
// Sayılar nota numarasıdır (60 = orta do).

const VURUS = 60 / 96; // dakikada 96 vuruş

// Her akor: ilk sayı bas, kalanlar arkadaki yumuşak ses.
const AKORLAR = {
  Do: [48, 60, 64, 67], Lam: [45, 60, 64, 67], Fa: [41, 60, 64, 65], Sol: [43, 59, 62, 64],
  Mim: [40, 59, 62, 67], Rem: [38, 60, 62, 65], SolAsili: [43, 60, 62, 67]
};

// Her ölçü: akor, sonra ezgi [kaçıncı vuruş, nota]. Boşluklar bilerek bırakıldı.
const OLCULER = [
  // A: sakin, sorulu cevaplı
  ['Do', [0, 76], [1.5, 79], [2, 72]], ['Lam', [1, 69], [2.5, 72]],
  ['Fa', [0, 77], [0.5, 76], [2, 72]], ['Sol', [1.5, 74], [3, 67]],
  ['Do', [0, 72], [1, 76], [2.5, 79]], ['Mim', [0.5, 83], [2, 79]],
  ['Fa', [0, 81], [1.5, 77], [3, 76]], ['Sol', [0, 74]],
  // B: biraz daha oyuncu
  ['Fa', [0, 69], [0.5, 72], [1.5, 76], [3, 77]], ['Sol', [0.5, 74], [2, 79], [2.5, 74]],
  ['Mim', [0, 71], [1.5, 76], [2, 79]], ['Lam', [1, 72], [3, 69]],
  ['Rem', [0, 74], [0.5, 77], [2, 81]], ['Sol', [0, 79], [1.5, 71], [2.5, 74]],
  ['Do', [0, 76], [2, 72]], ['Do', [2, 67], [2.5, 71], [3, 72]],
  // C: seyrek, dinlendirici
  ['Lam', [0, 81]], ['Fa', [2, 77]], ['Do', [0, 79], [3, 76]], ['Sol', [1, 74]],
  ['Rem', [0, 77], [2, 74]], ['Fa', [1, 72], [3, 69]],
  ['SolAsili', [0, 72], [2, 74]], ['Sol', [0, 74], [2, 71], [3, 67]]
];

function frekansBul(no) { return 440 * Math.pow(2, (no - 69) / 12); }

// Ölçüleri, başlama anına göre sıralı bir nota listesine çevirir.
function muzikListesi() {
  const olcu = 4 * VURUS;
  const notalar = [];
  OLCULER.forEach(function (satir, i) {
    const bas = i * olcu;
    const akor = AKORLAR[satir[0]];
    // bas: ölçü başında kök, ortasında beşlisi
    notalar.push({ t: bas, frekans: frekansBul(akor[0]), sure: VURUS * 1.8, ses: 0.3, giris: 0.03 });
    notalar.push({ t: bas + 2 * VURUS, frekans: frekansBul(akor[0] + 7), sure: VURUS * 1.5, ses: 0.18, giris: 0.03 });
    akor.slice(1).forEach(function (no) {
      notalar.push({ t: bas, frekans: frekansBul(no), sure: olcu, ses: 0.06, giris: 0.5 });
    });
    satir.slice(1).forEach(function (ezgi) {
      notalar.push({ t: bas + ezgi[0] * VURUS, frekans: frekansBul(ezgi[1]), sure: 0.7, ses: 0.2, tur: 'triangle' });
    });
  });
  notalar.sort(function (a, b) { return a.t - b.t; });
  return { uzunluk: OLCULER.length * olcu, notalar: notalar };
}

// ---- Oyunun kullandığı kısım ----

const Ses = (function () {
  const parca = muzikListesi();
  let duzen = null;
  let kurulus = 0;       // ses sisteminin ilk dokunuşla açıldığı an (0: henüz dokunulmadı)
  let gurultu = null;    // önceden üretilen hışırtı
  let muzikBekliyor = null;
  let calan = null;      // müzik çalarken dolu
  let kaymayiKes = null;
  let fanfariKes = null;
  let sonEngel = -1;
  let duzeyler = { muzik: 60, efekt: 100 };

  // Tarayıcı sesi yalnız tuşa basınca ya da dokununca açmaya izin verir.
  function kur(Baglam) {
    if (!duzen) duzen = sesDuzeniKur(new Baglam(), duzeyler, gurultu);
  }

  // Dokunuş gerektirmeyen hazırlık, tarayıcı boştayken dilim dilim. Ses sistemi kapalı
  // (suspended) olarak yalnız Chromium'da önceden kurulur: Firefox/Zen bunu uyarıyla karşılar.
  function isit() {
    const bosta = window.requestIdleCallback || function (is) { setTimeout(is, 50); };
    bosta(function () {
      if (!gurultu) gurultu = gurultuDoldur(new Float32Array(48000));
      bosta(function () {
        if (!navigator.userAgentData || !window.AudioContext || document.hidden) return;
        try { kur(window.AudioContext); } catch (hata) { /* ilk dokunuşta yeniden denenir */ }
      });
    });
  }

  // gecikmesiz: müzik hemen başlasın (ses ayarı); ilk dokunuşta ise ilk kayma bitsin diye beklenir.
  function hazirla(gecikmesiz) {
    const Baglam = window.AudioContext || window.webkitAudioContext;
    if (!Baglam || document.hidden) return;
    try {
      const ilk = !kurulus;
      kur(Baglam);
      if (ilk) kurulus = performance.now();
      // iOS: arama/alarm sonrası durum 'interrupted' kalır; dokunuşta yeniden açılır.
      if (duzen.baglam.state !== 'running') {
        duzen.baglam.resume().catch(function () {});
        const bos = duzen.baglam.createBufferSource(); // eski iOS kilidi ancak ses başlatınca açar
        bos.buffer = duzen.baglam.createBuffer(1, 1, duzen.baglam.sampleRate);
        bos.connect(duzen.baglam.destination);
        bos.start(0);
      }
      if (gecikmesiz === true) muzikBaslat();
      else if (ilk) muzikBekliyor = setTimeout(muzikBaslat, 600);
      else if (!muzikBekliyor) muzikBaslat();
    } catch (hata) { /* ses açılamazsa oyun sessiz devam eder */ }
  }

  function muzikBaslat() {
    clearTimeout(muzikBekliyor);
    muzikBekliyor = null;
    if (calan || !(duzeyler.muzik > 0) || document.hidden) return;
    const kazanc = kazancKur(duzen.baglam, 0, duzen.kisma);
    kazanc.gain.setTargetAtTime(1, duzen.baglam.currentTime, 0.2);
    calan = { kazanc: kazanc, basla: duzen.baglam.currentTime + 0.1, sira: 0 };
    calan.zamanlayici = setInterval(muzikPlanla, 100);
    muzikPlanla();
  }

  // Notaları biraz önceden sıraya koyar; sayfa takılsa bile ritim bozulmaz.
  function muzikPlanla() {
    const simdi = duzen.baglam.currentTime;
    while (true) {
      const n = parca.notalar[calan.sira];
      let an = calan.basla + n.t;
      if (an > simdi + 0.4) return;
      if (an < simdi - 0.05) { // geç kaldıysak birikenleri topluca çalma, ileri kaydır
        calan.basla += simdi - an;
        an = simdi;
      }
      notaCal(duzen, calan.kazanc, an, n);
      calan.sira++;
      if (calan.sira === parca.notalar.length) {
        calan.sira = 0;
        calan.basla += parca.uzunluk;
      }
    }
  }

  function muzikDurdur() {
    if (!calan) return;
    const eski = calan.kazanc;
    clearInterval(calan.zamanlayici);
    calan = null;
    eski.gain.setTargetAtTime(0, duzen.baglam.currentTime, 0.04);
    setTimeout(function () { eski.disconnect(); }, 500);
  }

  function kaymaKes() {
    if (kaymayiKes) kaymayiKes();
    kaymayiKes = null;
  }

  function fanfarKes() {
    if (fanfariKes) fanfariKes();
    fanfariKes = null;
  }

  // ad: EFEKTLER'deki isim, deger: o efektin isteği, gecikme: saniye
  function cal(ad, deger, gecikme) {
    if (!duzeyler.efekt || !kurulus) return;
    // Ses hâlâ kapalıysa biriktirme; yoksa açıldığı an hepsi birden patlar.
    if (duzen.baglam.state !== 'running' && performance.now() - kurulus > 300) return;
    const t = duzen.baglam.currentTime + (gecikme || 0);
    if (ad === 'engel') {
      if (t - sonEngel < ENGEL_ARASI) return;
      sonEngel = t;
    }
    const sonuc = EFEKTLER[ad](duzen, t, deger);
    if (ad === 'kayma') kaymayiKes = sonuc;
    if (ad === 'fanfar') fanfariKes = sonuc;
  }

  function ayarla(muzik, efekt) {
    duzeyler = { muzik: muzik, efekt: efekt };
    if (duzen) { // kaydırıcı sürüklenirken çalan sese hemen uygulanır
      const simdi = duzen.baglam.currentTime;
      duzen.muzik.gain.setTargetAtTime(muzikKazanci(muzik), simdi, 0.02);
      duzen.efekt.gain.setTargetAtTime(efektKazanci(efekt), simdi, 0.02);
    }
    if (!muzik) muzikDurdur();
    else if (kurulus) hazirla(true);
    if (!efekt) { kaymaKes(); fanfarKes(); }
  }

  // Sekme gizlenince ses saati durur; dönünce kaldığı yerden sürer.
  document.addEventListener('visibilitychange', function () {
    if (!kurulus) return;
    if (document.hidden) duzen.baglam.suspend().catch(function () {});
    else duzen.baglam.resume().catch(function () {});
  });

  return {
    isit: isit,
    hazirla: hazirla,
    cal: cal,
    kaymaKes: kaymaKes,
    fanfarKes: fanfarKes,
    ayarla: ayarla,
    durum: function () { return kurulus ? duzen.baglam.state : 'yok'; }
  };
})();
