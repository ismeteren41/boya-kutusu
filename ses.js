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

// Süzülmüş hışırtı: süzgeç bas'tan son'a kayar, ses ortada en gür.
function hisirtiCal(duzen, t, ayar) {
  const baglam = duzen.baglam;
  const kaynak = baglam.createBufferSource(), suzgec = baglam.createBiquadFilter();
  const zarf = kazancKur(baglam, 0, duzen.efekt);
  kaynak.buffer = duzen.hisirti;
  suzgec.type = ayar.tur;
  suzgec.frequency.setValueAtTime(ayar.bas, t);
  suzgec.frequency.exponentialRampToValueAtTime(ayar.son, t + ayar.sure);
  zarf.gain.setValueAtTime(0, t);
  zarf.gain.linearRampToValueAtTime(ayar.ses, t + ayar.sure * 0.25);
  zarf.gain.linearRampToValueAtTime(0, t + ayar.sure);
  kaynak.connect(suzgec);
  suzgec.connect(zarf);
  kaynak.start(t);
  kaynak.stop(t + ayar.sure + 0.02);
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
  // Kütük köprü kırılması: kısa bir hışırtılı çatırtı ve iki kuru tık.
  catir: function (duzen, t) {
    const baglam = duzen.baglam;
    const kaynak = baglam.createBufferSource(), suzgec = baglam.createBiquadFilter();
    const zarf = kazancKur(baglam, 0, duzen.efekt);
    kaynak.buffer = duzen.hisirti;
    suzgec.type = 'highpass';
    suzgec.frequency.value = 1400;
    zarf.gain.setValueAtTime(0, t);
    [[0.004, 0.6], [0.03, 0.08], [0.05, 0.45], [0.16, 0]].forEach(function (a) { zarf.gain.linearRampToValueAtTime(a[1], t + a[0]); });
    kaynak.connect(suzgec);
    suzgec.connect(zarf);
    kaynak.start(t);
    kaynak.stop(t + 0.18);
    [[0, 240], [0.045, 170]].forEach(function (a) {
      notaCal(duzen, duzen.efekt, t + a[0], { frekans: a[1], son: a[1] * 0.45, tur: 'triangle', sure: 0.07, ses: 0.4 });
    });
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
  // Kusursuz kutlaması (yaklaşık 5 sn): on yer için yükselen on çan, gözlük "çın"ı, sonra uzun akor.
  // Anlar altin.js'teki ALTIN_ANLARI ile aynıdır. Dönen işlev sesi keser.
  altinFanfar: function (duzen, t) {
    const baglam = duzen.baglam;
    const kesici = kazancKur(baglam, 1, duzen.efekt);
    const cal = function (an, ayar) { notaCal(duzen, kesici, t + an, ayar); };
    duzen.kisma.gain.setTargetAtTime(0.2, t, 0.05);
    duzen.kisma.gain.setTargetAtTime(1, t + 4.8, 0.5);
    cal(0, { frekans: 110, son: 55, sure: 0.7, ses: 0.35 });
    [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760].forEach(function (frekans, i) {
      cal(0.7 + i * 0.2, { frekans: frekans, tur: 'triangle', sure: 0.3, ses: 0.2 });
      cal(0.7 + i * 0.2, { frekans: frekans * 2, sure: 0.16, ses: 0.05 });
    });
    [2093, 2637].forEach(function (frekans, i) { cal(2.85 + i * 0.07, { frekans: frekans, sure: 0.45, ses: 0.14 }); });
    cal(3.3, { frekans: 160, son: 60, sure: 0.25, ses: 0.4 });
    [[3.3, 392, 0.25], [3.55, 523, 0.25], [3.8, 659, 0.25]].forEach(function (a) {
      cal(a[0], { frekans: a[1], tur: 'triangle', sure: a[2], ses: 0.3 });
    });
    [262, 523, 659, 784, 1047].forEach(function (frekans) {
      cal(4.05, { frekans: frekans, tur: 'triangle', sure: 1.2, ses: 0.11, giris: 0.02 });
    });
    [1568, 2093, 2637, 3136].forEach(function (frekans, i) { cal(4.15 + i * 0.1, { frekans: frekans, sure: 0.5, ses: 0.07 }); });
    return function () {
      const simdi = baglam.currentTime;
      kesici.gain.setTargetAtTime(0, simdi, 0.02);
      duzen.kisma.gain.cancelScheduledValues(simdi);
      duzen.kisma.gain.setTargetAtTime(1, simdi, 0.2);
    };
  },
  // Bölüm yenilikleri: hepsi kısa ve yumuşak.
  kum: function (duzen, t) { // kuma gömülüş
    hisirtiCal(duzen, t, { tur: 'lowpass', bas: 2600, son: 500, sure: 0.22, ses: 0.55 });
    notaCal(duzen, duzen.efekt, t, { frekans: 160, son: 90, sure: 0.12, ses: 0.25 });
  },
  kapi: function (duzen, t) { // iki küçük sürgü tıkı
    notaCal(duzen, duzen.efekt, t, { frekans: 520, son: 390, tur: 'triangle', sure: 0.06, ses: 0.4 });
    notaCal(duzen, duzen.efekt, t + 0.07, { frekans: 700, son: 560, tur: 'triangle', sure: 0.09, ses: 0.35 });
  },
  bal: function (duzen, t) { // ağır ağır yapışan "vıcık"
    notaCal(duzen, duzen.efekt, t, { frekans: 420, son: 150, sure: 0.3, ses: 0.4, giris: 0.04 });
    notaCal(duzen, duzen.efekt, t + 0.18, { frekans: 190, son: 300, sure: 0.09, ses: 0.22 });
  },
  akinti: function (duzen, t) { // su süpürmesi ve bir baloncuk
    hisirtiCal(duzen, t, { tur: 'bandpass', bas: 500, son: 1500, sure: 0.28, ses: 0.5 });
    notaCal(duzen, duzen.efekt, t + 0.09, { frekans: 430, son: 860, sure: 0.11, ses: 0.25 });
  },
  jole: function (duzen, t) { // "boing": yukarı, aşağı, yukarı
    [[0, 220, 520], [0.09, 500, 300], [0.17, 320, 430]].forEach(function (a) {
      notaCal(duzen, duzen.efekt, t + a[0], { frekans: a[1], son: a[2], tur: 'triangle', sure: 0.1, ses: 0.36 });
    });
  },
  tunel: function (duzen, t) { // girer: kalınlaşır; çıkar: incelir
    notaCal(duzen, duzen.efekt, t, { frekans: 620, son: 210, sure: 0.14, ses: 0.36 });
    notaCal(duzen, duzen.efekt, t + 0.15, { frekans: 250, son: 700, sure: 0.15, ses: 0.32 });
  },
  ruzgar: function (duzen, t) {
    hisirtiCal(duzen, t, { tur: 'bandpass', bas: 700, son: 1800, sure: 0.36, ses: 0.55 });
  },
  // Başarım: damga "tok"u ve iki çan.
  basarim: function (duzen, t) {
    notaCal(duzen, duzen.efekt, t, { frekans: 170, son: 70, sure: 0.13, ses: 0.4 });
    [[0.09, 880], [0.2, 1319]].forEach(function (a) {
      notaCal(duzen, duzen.efekt, t + a[0], { frekans: a[1], tur: 'triangle', sure: 0.3, ses: 0.24 });
    });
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

// ---- Yerlerin müziği ----
// Her yerin kendi parçası; tabloda olmayan yer (henüz bestelenmedi) atölyeyi çalar.
// Sıra atölyedeki gibi: başlama anı, frekans, süre, ses; "calgi" yoksa düz notaCal.

const GECIS_SURESI = 0.8; // yer değişince eskisi söner, sonra yenisi açılır (üst üste binmez)

// Liman: 6/8, dalga gibi salınan; akordeon, uzaktan sis düdüğü, hafif dalga sesi. Fa majör.
const LIMAN_AKORLAR = {
  F: [41, 57, 60, 65], Dm: [38, 57, 62, 65], Bb: [46, 58, 62, 65], C: [36, 55, 60, 64], Am: [45, 57, 60, 64], Gm: [43, 55, 58, 62]
};
// Her ölçü: akor, sonra ezgi [kaçıncı sekizlik, nota, kaç sekizlik].
const LIMAN_OLCULER = [
  ['F', [0, 69, 3], [3, 72, 2], [5, 74, 1]], ['Dm', [0, 74, 4]], ['Bb', [0, 70, 2], [2, 74, 1], [3, 77, 3]], ['C', [0, 76, 5]],
  ['F', [0, 72, 3], [3, 69, 3]], ['Am', [0, 72, 2], [2, 76, 1], [3, 76, 3]], ['Bb', [0, 74, 3], [3, 70, 2], [5, 69, 1]], ['C', [0, 67, 5]],
  ['Dm', [1, 81, 2], [3, 77, 3]], ['Gm', [0, 79, 2], [2, 74, 1], [3, 70, 3]], ['C', [0, 72, 2], [2, 76, 1], [3, 79, 3]], ['F', [0, 77, 6]],
  ['Bb', [0, 74, 3], [3, 77, 3]], ['Gm', [0, 79, 3], [3, 74, 2]], ['Dm', [0, 77, 2], [2, 74, 1], [3, 69, 3]], ['C', [0, 72, 3], [3, 76, 3]],
  ['F', [0, 69, 2], [2, 72, 1], [3, 77, 3]], ['Dm', [0, 74, 3], [3, 69, 3]], ['Bb', [0, 70, 3], [3, 74, 2], [5, 77, 1]], ['C', [0, 76, 3], [3, 79, 3]],
  ['Am', [0, 81, 4]], ['Dm', [0, 77, 2], [2, 74, 1], [3, 74, 3]], ['Gm', [0, 70, 3], [3, 67, 3]], ['C', [0, 72, 3], [3, 64, 2]]
];
const LIMAN_KAZANC = 0.8;

function limanMuzigi() {
  const e = 0.4, olcu = 6 * e; // sekizlik
  const notalar = [];
  LIMAN_OLCULER.forEach(function (satir, i) {
    const bas = i * olcu, akor = LIMAN_AKORLAR[satir[0]];
    notalar.push({ t: bas, frekans: frekansBul(akor[0]), sure: 3 * e, ses: 0.3, giris: 0.05 });
    notalar.push({ t: bas + 3 * e, frekans: frekansBul(akor[0] + 7), sure: 2.6 * e, ses: 0.18, giris: 0.05 });
    [0, 3].forEach(function (s) { // körük iki kez açılıp kapanır
      akor.slice(1).forEach(function (no) {
        notalar.push({ t: bas + s * e, frekans: frekansBul(no), sure: 3 * e, ses: s ? 0.022 : 0.03, giris: 0.5, calgi: 'akordeon' });
      });
    });
    satir.slice(1).forEach(function (n) {
      notalar.push({ t: bas + n[0] * e, frekans: frekansBul(n[1]), sure: n[2] * e + 0.12, ses: 0.12, giris: 0.06, calgi: 'akordeon' });
    });
    if (i % 2 === 0) notalar.push({ t: bas + 0.3, sure: olcu * 1.7, ses: 0.09 + (i % 6) * 0.008, calgi: 'dalga' });
    if (i % 8 === 0) notalar.push({ t: bas, frekans: frekansBul(i === 8 ? 45 : 41), sure: olcu * 1.6, ses: 0.1, calgi: 'duduk' });
  });
  return parcaKur(notalar, LIMAN_OLCULER.length * olcu, LIMAN_KAZANC);
}

// Orman: yürür tempo, kalimba ve tahta, Re minör pentatonik; seyrek kuş.
// Her ölçü: bas notası, sonra ezgi [kaçıncı vuruş, nota].
const ORMAN_OLCULER = [
  [38, [0, 74], [0.5, 77], [1, 79], [2, 81], [3, 79]], [41, [0, 77], [1, 72], [2, 74], [2.5, 77], [3, 81]],
  [36, [0, 79], [1.5, 72], [2, 74], [3, 72]], [38, [0, 74], [2, 69]],
  [38, [0, 74], [0.5, 77], [1, 79], [2, 81], [3, 84]], [41, [0, 84], [1, 81], [1.5, 79], [2, 77], [3, 81]],
  [45, [0, 81], [1, 79], [2, 77], [3, 72]], [38, [0, 74]],
  [43, [0, 79], [1, 86], [2, 84], [3, 79]], [38, [0, 81], [1.5, 77], [2, 74]],
  [41, [0, 77], [0.5, 81], [1, 84], [2, 81], [3, 77]], [36, [0, 79], [2, 74], [2.5, 72]],
  [43, [0, 74], [1, 79], [2, 81], [2.5, 79], [3, 74]], [45, [0, 72], [1, 81], [2, 79]],
  [38, [0, 77], [1, 74], [2, 72], [3, 69]], [36, [0, 67], [0.5, 69], [1, 72], [2, 74]],
  [38, [0, 86], [1, 81], [2, 79], [2.5, 81]], [41, [0, 77], [1.5, 81], [3, 72]],
  [36, [0, 79], [0.5, 81], [1, 79], [2, 72]], [38, [0, 74], [1, 69], [3, 72]],
  [38, [0, 74], [1, 79], [1.5, 81], [2.5, 84]], [41, [0, 81], [1, 77], [2.5, 79], [3, 77]],
  [43, [0, 74], [1, 72], [2, 79], [3, 77]], [38, [0, 74], [2, 62]]
];
// Kuşun öttüğü ölçüler ve ötüşü: [an (sn), başlangıç Hz, bitiş Hz].
const ORMAN_KUSLARI = {
  2: [[1.6, 2600, 3300], [1.76, 2700, 3500]],
  7: [[0.9, 3400, 2500], [1.3, 3200, 2400], [1.5, 3200, 2400]],
  13: [[1.9, 2300, 3100]],
  18: [[0.4, 2900, 3600], [0.54, 2900, 3600], [0.68, 3000, 2500]],
  23: [[1.5, 2500, 3200], [1.9, 3100, 2300]]
};
const ORMAN_KAZANC = 0.8;

function ormanMuzigi() {
  const v = 0.6, olcu = 4 * v; // dakikada 100 vuruş
  const notalar = [];
  ORMAN_OLCULER.forEach(function (satir, i) {
    const bas = i * olcu, kok = satir[0];
    notalar.push({ t: bas, frekans: frekansBul(kok), sure: v * 1.5, ses: 0.3, giris: 0.02 });
    notalar.push({ t: bas + 2 * v, frekans: frekansBul(kok + 7), sure: v * 1.2, ses: 0.2, giris: 0.02 });
    [1, 3].forEach(function (s) { // adım: tahta
      notalar.push({ t: bas + s * v, frekans: s === 1 ? 620 : 830, sure: 0.09, ses: 0.1, calgi: 'tahta' });
    });
    if (i % 4 === 3) notalar.push({ t: bas + 3.5 * v, frekans: 620, sure: 0.08, ses: 0.07, calgi: 'tahta' });
    notalar.push({ t: bas + 1.5 * v, frekans: frekansBul(kok + 24), sure: 0.5, ses: 0.08, calgi: 'kalimba' });
    satir.slice(1).forEach(function (n) {
      notalar.push({ t: bas + n[0] * v, frekans: frekansBul(n[1]), sure: 0.9, ses: 0.22, calgi: 'kalimba' });
    });
    (ORMAN_KUSLARI[i] || []).forEach(function (k) {
      notalar.push({ t: bas + k[0], frekans: k[1], son: k[2], sure: 0.11, ses: 0.05, giris: 0.02 });
    });
  });
  return parcaKur(notalar, ORMAN_OLCULER.length * olcu, ORMAN_KAZANC);
}

function parcaKur(notalar, uzunluk, kazanc) {
  notalar.forEach(function (n) { n.ses *= kazanc; });
  notalar.sort(function (a, b) { return a.t - b.t; });
  return { uzunluk: uzunluk, notalar: notalar };
}

// Kalan sekiz yer: her ölçü [akor ya da bas, [vuruş, nota, uzunluk], ...]. Hepsi özgün.

// Bir ölçü listesini notalara çevirir. vurus: saniye, olcuVurus: ölçüdeki vuruş sayısı.
// kur(ekle, satir, i): ölçünün notalarını ekler; ekle(vuruş, nota, uzunluk (vuruş), ses, çalgı, ek).
function olculerdenParca(olculer, vurus, olcuVurus, kazanc, kur) {
  const notalar = [], olcu = olcuVurus * vurus;
  olculer.forEach(function (satir, i) {
    kur(function (an, no, uzun, ses, calgi, ek) {
      notalar.push(Object.assign({ t: i * olcu + an * vurus, frekans: no ? frekansBul(no) : 0,
        sure: uzun * vurus, ses: ses, giris: 0.02, calgi: calgi }, ek));
    }, satir, i);
  });
  return parcaKur(notalar, olculer.length * olcu, kazanc);
}

// Çöl: hicaz havası (La), ney, ud ve tef; ağır ağır yürüyen kervan.
const COL_OLCULER = [
  [45, [0, 69, 2], [2, 70, 1], [3, 73, 1]], [45, [0, 74, 1.5], [1.5, 73, .5], [2, 70, 2]],
  [50, [0, 74, 1], [1, 77, 1], [2, 76, 2]], [45, [0, 73, 1], [1, 70, 1], [2, 69, 2]],
  [45, [0, 76, 2], [2, 77, 1], [3, 76, 1]], [50, [0, 74, 1], [1, 76, .5], [1.5, 74, .5], [2, 73, 2]],
  [46, [0, 70, 1], [1, 74, 1], [2, 73, 1], [3, 70, 1]], [45, [0, 69, 3.5]],
  [50, [0.5, 81, 1.5], [2, 79, 1], [3, 77, 1]], [50, [0, 79, 2], [2, 76, 2]],
  [46, [0, 77, 1], [1, 74, 1], [2, 70, 2]], [45, [0, 73, 2], [2, 76, 2]],
  [43, [0, 79, 1], [1, 77, .5], [1.5, 76, .5], [2, 74, 2]], [45, [0, 76, 1.5], [1.5, 73, .5], [2, 74, 1], [3, 73, 1]],
  [46, [0, 70, 2], [2, 73, 1], [3, 70, 1]], [45, [0, 69, 3]]
];
function colMuzigi() {
  return olculerdenParca(COL_OLCULER, 0.72, 4, 0.83, function (ekle, satir) {
    const kok = satir[0];
    ekle(0, kok, 2.4, 0.16, 'tel');
    [[1.5, 12], [2.5, 19], [3, 12]].forEach(function (a) { ekle(a[0], kok + a[1], 1.2, 0.07, 'tel'); });
    ekle(0, kok + 12, 4.1, 0.025, 'yay');
    ekle(0, 0, .4, 0.16, 'dum');
    [1.5, 3].forEach(function (s) { ekle(s, 0, .12, 0.05, 'fis', { hz: 3200 }); });
    ekle(2, 0, .4, 0.1, 'dum');
    satir.slice(1).forEach(function (n) { ekle(n[0], n[1], n[2] + .1, 0.12, 'ney'); });
  });
}

// Gece Şehri: ağır caz (Re minör), yürüyen bas, fırça, gece saksofonu.
const GECE_OLCULER = [
  // bas yürüyüşü (4 vuruş), akor sesleri, ezgi [vuruş, nota, uzunluk]
  [[38, 41, 45, 44], [65, 69, 72, 76], [0.67, 69, 1.3], [2, 72, .67], [2.67, 76, 1.3]],
  [[43, 46, 50, 49], [65, 70, 74], [0, 74, 2], [2.67, 70, 1]],
  [[36, 40, 43, 45], [64, 67, 71], [0.67, 67, .67], [1.33, 71, .67], [2, 74, 2]],
  [[41, 45, 48, 44], [64, 69, 72], [0, 72, 2.5]],
  [[46, 45, 43, 41], [62, 65, 69], [1, 77, .67], [1.67, 76, .33], [2, 74, 1.67]],
  [[40, 43, 46, 45], [62, 67, 70], [0, 70, 1.67], [2.67, 67, 1]],
  [[45, 49, 52, 46], [61, 67, 70], [0.67, 73, 1.33], [2, 76, .67], [2.67, 73, 1]],
  [[38, 41, 45, 40], [65, 69, 72], [0, 74, 3]],
  [[43, 45, 46, 47], [65, 70, 74], [0, 79, 1.67], [2, 77, .67], [2.67, 74, 1]],
  [[48, 46, 45, 43], [64, 70, 74], [0, 76, 3]],
  [[41, 43, 45, 48], [64, 69, 72], [0.67, 72, .67], [1.33, 76, .67], [2, 81, 1.67]],
  [[46, 45, 43, 42], [62, 69, 74], [0, 77, 2.5]],
  [[40, 43, 46, 50], [62, 67, 70], [1, 74, 1], [2.67, 70, 1.2]],
  [[45, 43, 41, 40], [61, 67, 70], [0, 73, 1.33], [2, 69, 1.5]],
  [[38, 40, 41, 43], [65, 69, 72, 76], [0.67, 74, 2.5]],
  [[45, 43, 41, 39], [61, 67, 70]]
];
function geceMuzigi() {
  return olculerdenParca(GECE_OLCULER, 0.83, 4, 1, function (ekle, satir) {
    satir[0].forEach(function (no, s) { ekle(s, no, 1.05, 0.2, 'tel'); });
    satir[1].forEach(function (no) {
      ekle(1, no, .9, 0.032, 'org');
      ekle(2.67, no, 1.1, 0.026, 'org');
    });
    [0, 1, 2, 3].forEach(function (s) { ekle(s, 0, s % 2 ? .45 : .2, s % 2 ? 0.075 : 0.035, 'fis', { hz: 4200 }); });
    [1.67, 3.67].forEach(function (s) { ekle(s, 0, .12, 0.025, 'fis', { hz: 6500 }); });
    satir.slice(2).forEach(function (n) { ekle(n[0], n[1], n[2], 0.11, 'saks'); });
  });
}

// Arı Kovanı: canlı, kanat gibi üçlemeler (Sol majör); tahta zil ve kaval. Vızıltı yok.
const ARI_AKORLAR = { G: [43, 67, 71, 74], C: [48, 67, 72, 76], D: [50, 66, 69, 74], Em: [40, 67, 71, 76], Am: [45, 69, 72, 76] };
const ARI_OLCULER = [
  ['G', [0, 79, 1], [1.5, 83, .5]], ['G', [0, 86, 1], [1, 83, .5]], ['C', [0, 84, 1], [1.5, 79, .5]], ['D', [0, 81, 1.5]],
  ['Em', [0, 83, .5], [.5, 79, .5], [1, 76, 1]], ['C', [0, 76, .5], [.5, 79, .5], [1, 84, 1]], ['Am', [0, 81, 1], [1, 84, .5], [1.5, 81, .5]], ['D', [0, 78, 1.5]],
  ['G', [0, 79, .5], [.5, 81, .5], [1, 83, 1]], ['Em', [0, 88, 1], [1.5, 83, .5]], ['C', [0, 84, .5], [.5, 83, .5], [1, 79, 1]], ['D', [0, 81, .5], [1, 86, 1]],
  ['C', [0, 88, 1], [1, 84, 1]], ['G', [0, 86, 1], [1, 83, 1]], ['Am', [0, 81, .5], [.5, 76, .5], [1, 72, .5], [1.5, 78, .5]], ['D', [0, 74, 1.5]],
  ['G', [0, 83, 1.5]], ['C', [.5, 84, .5], [1, 88, 1]], ['D', [0, 86, .5], [.5, 81, .5], [1, 78, 1]], ['Em', [0, 79, 1.5]],
  ['C', [0, 76, .5], [.5, 79, .5], [1, 84, .5], [1.5, 83, .5]], ['D', [0, 81, 1], [1, 78, 1]], ['G', [0, 79, 1.5]], ['D', [1, 74, .5], [1.5, 78, .5]],
  ['G', [0, 79, 1], [1.5, 74, .5]], ['C', [0, 76, 1], [1.5, 79, .5]], ['D', [0, 81, .5], [.5, 83, .5], [1, 81, .5], [1.5, 78, .5]], ['G', [0, 79, 1.5]],
  // kovana dönüş: daha seyrek, sonra ilk cümle yankılanır
  ['Em', [0, 76, 1.5]], ['C', [.5, 79, 1.5]], ['G', [0, 83, 1], [1, 86, 1]], ['D', [0, 81, 1.5]],
  ['Am', [0, 84, .5], [.5, 81, .5], [1, 76, 1]], ['Em', [0, 79, 1], [1, 83, 1]], ['C', [0, 84, 1], [1, 88, .5], [1.5, 84, .5]], ['D', [0, 86, 1.5]],
  ['G', [0, 91, 1], [1.5, 86, .5]], ['C', [0, 88, .5], [.5, 84, .5], [1, 79, 1]], ['D', [0, 78, .5], [.5, 81, .5], [1, 86, .5], [1.5, 81, .5]], ['G', [0, 83, .5], [.5, 79, 1.2]], ['D', [1, 74, .5], [1.5, 78, .5]]
];
function ariMuzigi() {
  return olculerdenParca(ARI_OLCULER, 0.56, 2, 1, function (ekle, satir, i) {
    const a = ARI_AKORLAR[satir[0]];
    ekle(0, a[0], .9, 0.2, 'tel');
    ekle(1, a[0] + 7, .7, 0.12, 'tel');
    // üçlemeli kanat çırpışı: akorun seslerinde gidip gelir
    [1, 2, 3, 2].forEach(function (k, s) { ekle([.33, .67, 1.33, 1.67][s], a[k], .5, 0.055, 'kalimba'); });
    if (i % 2) ekle(1, 0, .15, 0.04, 'tahta', { frekans: 990 });
    satir.slice(1).forEach(function (n) { ekle(n[0], n[1], n[2] + .15, 0.1, 'flut'); });
  });
}

// Sualtı: yumuşak, ağır akan (Mi lidyen); arp dalgaları, uzun sesler, baloncuklar.
const SUALTI_AKORLAR = { E: [40, 64, 68, 71, 75], Fs: [42, 66, 70, 73, 76], Cm: [37, 64, 68, 71, 73], Gm: [44, 63, 68, 71, 75], B: [47, 63, 66, 71, 73] };
const SUALTI_OLCULER = [
  ['E', [0, 80, 3]], ['Fs', [1, 82, 2], [3, 78, 2.5]], ['E', [0, 75, 3], [3, 76, 1]], ['Fs', [0, 78, 4]],
  ['Cm', [0, 76, 2], [2, 80, 3]], ['Gm', [0, 83, 4]], ['Cm', [1, 85, 2], [3, 80, 2]], ['B', [0, 78, 5]],
  ['E', [0, 83, 3], [3, 82, 1]], ['Fs', [0, 82, 2], [2, 85, 3]], ['Gm', [1, 87, 2], [3, 83, 2]], ['Cm', [0, 80, 4]],
  ['E', [0, 75, 2], [2, 80, 3]], ['B', [1, 78, 3]], ['E', [0, 76, 5]], ['B', [2, 71, 2], [4, 75, 2]]
];
function sualtiMuzigi() {
  return olculerdenParca(SUALTI_OLCULER, 0.58, 6, 0.76, function (ekle, satir, i) {
    const a = SUALTI_AKORLAR[satir[0]];
    ekle(0, a[0], 6.4, 0.11, 'yay');
    ekle(0, a[0] + 12, 6.2, 0.05, 'yay');
    [a[1], a[3]].forEach(function (no) { ekle(0, no, 6.6, 0.028, 'yay'); });
    [1, 2, 3, 4, 3, 2].forEach(function (k, s) { ekle(s + .02, a[k], 2.2, 0.05, 'kalimba'); });
    // baloncuk: yükselen minik damla; yeri ölçüye göre değişir
    const an = [1.3, 4.6, 2.5, 3.7][i % 4];
    [0, .28, .5].slice(0, 1 + i % 3).forEach(function (ek, s) {
      const f = 520 + 90 * s + 40 * (i % 5);
      ekle(an + ek, 0, .16, 0.04, undefined, { frekans: f, son: f * 2.1 });
    });
    satir.slice(1).forEach(function (n) { ekle(n[0], n[1], n[2] + .4, 0.075, 'flut'); });
  });
}

// Şekerci: müzik kutusu valsi (Fa majör).
const SEKER_AKORLAR = { F: [53, 69, 72], C: [48, 67, 70], Bb: [46, 65, 70], Dm: [50, 65, 69], Gm: [43, 67, 70] };
const SEKER_OLCULER = [
  ['F', [0, 81, 1], [1, 84, 1], [2, 89, 1]], ['F', [0, 88, 2], [2, 84, 1]], ['Bb', [0, 86, 1], [1, 82, 1], [2, 86, 1]], ['C', [0, 84, 3]],
  ['Dm', [0, 81, 1], [1, 86, 1], [2, 89, 1]], ['Gm', [0, 91, 2], [2, 86, 1]], ['C', [0, 88, 1], [1, 84, 1], [2, 79, 1]], ['F', [0, 81, 3]],
  ['Bb', [0, 89, 1.5], [1.5, 86, .5], [2, 82, 1]], ['F', [0, 84, 2], [2, 81, 1]], ['Gm', [0, 82, 1], [1, 86, 1], [2, 91, 1]], ['C', [0, 88, 3]],
  ['F', [0, 89, 1], [1, 93, 1], [2, 84, 1]], ['Dm', [0, 86, 2], [2, 81, 1]], ['C', [0, 79, 1], [1, 84, 1], [2, 88, 1]], ['F', [0, 89, 3]],
  ['Dm', [0, 77, 1], [1, 81, 1], [2, 86, 1]], ['Bb', [0, 82, 2], [2, 77, 1]], ['Gm', [0, 79, 1], [1, 82, 1], [2, 86, 1]], ['C', [0, 84, 2], [2, 76, 1]],
  ['F', [0, 77, 1], [1, 81, 1], [2, 84, 1]], ['Bb', [0, 86, 1.5], [1.5, 89, .5], [2, 86, 1]], ['C', [0, 84, 1], [1, 82, 1], [2, 76, 1]], ['F', [0, 77, 2]],
  // kutunun yayı gevşer: yumuşak kuyruk
  ['Bb', [0, 89, 2], [2, 86, 1]], ['F', [0, 84, 3]], ['Gm', [0, 86, 1], [1, 82, 1], [2, 79, 1]], ['C', [0, 76, 3]],
  ['Dm', [0, 81, 2], [2, 86, 1]], ['Bb', [0, 89, 1], [1, 86, 1], [2, 82, 1]], ['C', [0, 79, 1], [1, 82, 1], [2, 88, 1]], ['F', [0, 89, 2.5]],
  ['F', [0, 84, 1], [2, 81, 1]], ['C', [0, 79, 2]]
];
function sekerMuzigi() {
  return olculerdenParca(SEKER_OLCULER, 0.46, 3, 1.14, function (ekle, satir) {
    const a = SEKER_AKORLAR[satir[0]];
    ekle(0, a[0], 2.6, 0.17, 'kutu');
    [1, 2].forEach(function (s) { [a[1], a[2]].forEach(function (no) { ekle(s, no, 1.6, 0.038, 'kutu'); }); });
    satir.slice(1).forEach(function (n) { ekle(n[0], n[1], n[2] + 1.4, 0.13, 'kutu'); });
  });
}

// Maden: tahta vuruşları, mağarada damlalar, uzaktan kazma (Do minör).
const MADEN_OLCULER = [
  [36, [0, 67, 1], [1.5, 72, .5], [2, 75, 1.5]], [36, [0, 74, 1], [1, 70, 1], [2.5, 67, 1]], [44, [0, 68, 1], [1.5, 72, .5], [2, 75, 1.5]], [43, [0, 74, 2.5]],
  [36, [0, 75, .5], [.5, 74, .5], [1, 72, 1], [2.5, 79, 1]], [41, [0, 77, 1], [1.5, 72, .5], [2, 68, 1.5]], [46, [0, 74, 1], [1, 77, 1], [2.5, 74, 1]], [36, [0, 72, 2.5]],
  [44, [1, 75, 1], [2, 80, 1], [3, 79, 1]], [46, [0, 77, 2], [2.5, 74, 1]], [39, [0, 79, 1], [1.5, 75, .5], [2, 70, 1.5]], [39, [1, 67, 1], [2, 70, 1], [3, 75, 1]],
  [41, [0, 72, 1], [1, 77, 1], [2, 80, 1.5]], [43, [0, 79, 1], [1.5, 74, .5], [2, 71, 1.5]], [36, [0, 72, 1], [1, 75, 1], [2.5, 79, 1]], [43, [1, 74, 1.5], [3, 71, 1]],
  [36, [0, 72, 1.5]], [44, [1, 75, 1], [2.5, 72, 1]], [46, [0, 74, 1], [2, 70, 1.5]], [36, [0, 67, 2.5]]
];
const MADEN_DAMLA = [1.25, 2.75, 3.5, 0.75, 3.25];
function madenMuzigi() {
  return olculerdenParca(MADEN_OLCULER, 0.68, 4, 1.15, function (ekle, satir, i) {
    const kok = satir[0];
    ekle(0, kok, 1.8, 0.2, 'tel');
    ekle(2, kok + 7, 1.4, 0.13, 'tel');
    ekle(0, kok + 24, 4.1, 0.02, 'yay');
    [[1, 520], [2.5, 700], [3, 520]].forEach(function (a) { ekle(a[0], 0, .14, 0.085, 'tahta', { frekans: a[1] }); });
    const f = [1500, 1850, 1250, 2100][i % 4];
    ekle(MADEN_DAMLA[i % 5], 0, .13, 0.05, undefined, { frekans: f, son: f * 1.45, giris: 0.004 });
    if (i % 4 === 3) ekle(3.5, 0, .45, 0.03, 'kutu', { frekans: 2350 }); // kazma çınlaması
    satir.slice(1).forEach(function (n) { ekle(n[0], n[1], n[2] + .25, 0.19, 'kalimba'); });
  });
}

// Gökyüzü: süzülen flüt, arp ve hafif esinti (Re majör).
const GOK_AKORLAR = { D: [50, 66, 69, 74], A: [45, 64, 69, 73], Bm: [47, 66, 71, 74], G: [43, 67, 71, 74], Em: [40, 67, 71, 76], Fsm: [42, 66, 69, 73] };
const GOK_OLCULER = [
  ['D', [0, 78, 2], [2, 81, 1]], ['G', [0, 83, 3]], ['D', [0, 81, 1], [1, 78, 1], [2, 74, 1]], ['A', [0, 76, 3]],
  ['Bm', [0, 78, 1.5], [1.5, 79, .5], [2, 81, 1]], ['G', [0, 86, 2], [2, 83, 1]], ['Em', [0, 79, 2], [2, 83, 1]], ['A', [0, 81, 3]],
  ['G', [0, 83, 1], [1, 86, 2]], ['A', [0, 85, 2], [2, 81, 1]], ['Fsm', [0, 81, 1], [1, 85, 2]], ['Bm', [0, 83, 3]],
  ['Em', [0, 79, 1], [1, 83, 1], [2, 88, 1]], ['A', [0, 85, 2], [2, 76, 1]], ['D', [0, 78, 3]], ['D', [1, 74, 1], [2, 76, 1]],
  ['G', [0, 79, 2], [2, 74, 1]], ['D', [0, 78, 2], [2, 81, 1]], ['Em', [0, 79, 1], [1, 76, 1], [2, 71, 1]], ['A', [0, 73, 2], [2, 76, 1]],
  ['Bm', [0, 78, 2], [2, 74, 1]], ['G', [0, 71, 1], [1, 74, 1], [2, 79, 1]], ['A', [0, 81, 2], [2, 73, 1]], ['D', [0, 74, 2.5]]
];
function gokMuzigi() {
  return olculerdenParca(GOK_OLCULER, 0.68, 3, 0.65, function (ekle, satir, i) {
    const a = GOK_AKORLAR[satir[0]];
    ekle(0, a[0], 3.3, 0.13, 'yay');
    [a[1], a[2]].forEach(function (no) { ekle(0, no, 3.4, 0.022, 'yay'); });
    [1, 2, 3, 2, 3, 1].forEach(function (k, s) { ekle(s * .5, a[k] + (s === 4 ? 12 : 0), 1.4, 0.055, 'kalimba'); });
    if (i % 4 === 0) ekle(.5, 0, 9, 0.05, 'dalga'); // esinti
    satir.slice(1).forEach(function (n) { ekle(n[0], n[1], n[2] + .25, 0.11, 'flut'); });
  });
}

// Gri Kale: ağırbaşlı ama ürkütmeyen marş (Mi minör, sonunda Sol majöre açılır); korno, davul, çan.
const KALE_AKORLAR = { Em: [40, 59, 64, 67], C: [36, 60, 64, 67], G: [43, 59, 62, 67], D: [38, 57, 62, 66], Am: [45, 60, 64, 69], Bm: [47, 59, 62, 66] };
const KALE_OLCULER = [
  ['Em', [0, 64, 2], [2, 67, 1], [3, 71, 1]], ['C', [0, 72, 2.5], [3, 67, 1]], ['G', [0, 71, 2], [2, 74, 2]], ['D', [0, 69, 3.5]],
  ['Em', [0, 71, 1.5], [1.5, 72, .5], [2, 74, 2]], ['Am', [0, 76, 2], [2, 72, 2]], ['Bm', [0, 74, 1], [1, 71, 1], [2, 66, 2]], ['Em', [0, 64, 3.5]],
  ['C', [0, 76, 2], [2, 79, 2]], ['D', [0, 78, 2.5], [3, 74, 1]], ['Bm', [0, 74, 1.5], [1.5, 76, .5], [2, 78, 2]], ['Em', [0, 76, 3.5]],
  ['Am', [0, 72, 1], [1, 76, 1], [2, 81, 2]], ['D', [0, 78, 2], [2, 74, 2]], ['G', [0, 79, 3.5]], ['D', [0, 74, 1.5], [2, 66, 2]],
  ['G', [0, 67, 1.5], [1.5, 71, .5], [2, 74, 2]], ['C', [0, 76, 2], [2, 72, 2]], ['D', [0, 74, 1], [1, 69, 1], [2, 66, 2]], ['Em', [0, 67, 2], [2, 71, 1.5]]
];
function kaleMuzigi() {
  return olculerdenParca(KALE_OLCULER, 0.75, 4, 0.93, function (ekle, satir, i) {
    const a = KALE_AKORLAR[satir[0]];
    ekle(0, a[0], 2, 0.2, 'tel');
    ekle(2, a[0] + 7, 1.6, 0.13, 'tel');
    a.slice(1).forEach(function (no) { ekle(0, no, 4.1, 0.026, 'yay'); });
    ekle(0, 0, .6, 0.18, 'dum');
    ekle(2, 0, .45, 0.1, 'dum');
    if (i % 2) [3, 3.5].forEach(function (s) { ekle(s, 0, .3, 0.07, 'dum'); });
    if (i % 4 === 0) ekle(0, a[2] + 12, 4, 0.04, 'kutu'); // uzak çan
    satir.slice(1).forEach(function (n) { ekle(n[0], n[1], n[2] + .15, 0.12, 'korno'); });
  });
}

const MUZIKLER = { atolye: muzikListesi, liman: limanMuzigi, orman: ormanMuzigi, col: colMuzigi, gece: geceMuzigi,
  ari: ariMuzigi, sualti: sualtiMuzigi, seker: sekerMuzigi, maden: madenMuzigi, gok: gokMuzigi, kale: kaleMuzigi };
function muzikSec(yer) { return Object.prototype.hasOwnProperty.call(MUZIKLER, yer) ? yer : 'atolye'; }

// Üflemeli ve yaylıların tınısı: birkaç uyumlu ses; bir kez kurulup saklanır.
const TINILAR = {
  akordeon: [0, 1, 0.55, 0.38, 0.18, 0.12, 0.07], duduk: [0, 1, 0.5, 0.15], tel: [0, 1, 0.45, 0.25, 0.12, 0.06],
  ney: [0, 1, 0.12, 0.2, 0.04], flut: [0, 1, 0.18, 0.05], saks: [0, 1, 0.7, 0.45, 0.25, 0.12, 0.05],
  org: [0, 1, 0.3, 0.1, 0.05], yay: [0, 1, 0.35, 0.18, 0.08], korno: [0, 1, 0.75, 0.5, 0.3, 0.15, 0.08]
};
function tini(duzen, ad) {
  duzen.tinilar = duzen.tinilar || {};
  if (!duzen.tinilar[ad]) {
    const guc = TINILAR[ad];
    duzen.tinilar[ad] = duzen.baglam.createPeriodicWave(new Float32Array(guc.length), new Float32Array(guc));
  }
  return duzen.tinilar[ad];
}

// Bir notayı çalgısıyla çalar. Her zarf sıfırdan başlayıp sıfırda biter: "tık" olmaz.
function calgiCal(duzen, hedef, t, n) {
  if (!n.calgi) { notaCal(duzen, hedef, t, n); return; }
  const baglam = duzen.baglam, bitis = t + n.sure;
  if (n.calgi === 'kalimba' || n.calgi === 'tahta') {
    const tahta = n.calgi === 'tahta';
    notaCal(duzen, hedef, t, { frekans: n.frekans, son: tahta ? n.frekans * 0.75 : 0, sure: n.sure, ses: n.ses, giris: 0.005 });
    notaCal(duzen, hedef, t, { frekans: n.frekans * (tahta ? 2.7 : 5.4), sure: tahta ? 0.04 : 0.09, ses: n.ses * 0.22, giris: 0.004 });
    return;
  }
  if (n.calgi === 'kutu') { // müzik kutusu ve çan: ana ses, üstünde kısa bir çınlama
    notaCal(duzen, hedef, t, { frekans: n.frekans, sure: n.sure, ses: n.ses, giris: 0.004 });
    notaCal(duzen, hedef, t, { frekans: n.frekans * 3.01, sure: n.sure * 0.3, ses: n.ses * 0.18, giris: 0.003 });
    return;
  }
  if (n.calgi === 'dum') { // davul: aşağı kayan tok ses ve telefonda duyulsun diye kısa bir tık
    notaCal(duzen, hedef, t, { frekans: 150, son: 62, sure: n.sure, ses: n.ses, giris: 0.006 });
    notaCal(duzen, hedef, t, { frekans: 330, son: 180, tur: 'triangle', sure: 0.07, ses: n.ses * 0.5, giris: 0.004 });
    return;
  }
  const zarf = kazancKur(baglam, 0, hedef);
  zarf.gain.setValueAtTime(0, t);
  if (n.calgi === 'fis') { // fırça ve zil: süzülmüş kısa hışırtı
    const kaynak = baglam.createBufferSource(), suzgec = baglam.createBiquadFilter();
    kaynak.buffer = duzen.hisirti;
    suzgec.type = 'bandpass';
    suzgec.Q.value = 0.9;
    suzgec.frequency.value = n.hz;
    zarf.gain.linearRampToValueAtTime(n.ses, t + Math.min(0.03, n.sure * 0.3));
    zarf.gain.linearRampToValueAtTime(0, bitis);
    kaynak.connect(suzgec);
    suzgec.connect(zarf);
    kaynak.start(t, (t * 7) % 0.5); // hep aynı parça duyulmasın
    kaynak.stop(bitis + 0.02);
    return;
  }
  if (n.calgi === 'dalga') { // hışırtı: açılıp kapanan alçak geçiren süzgeç
    const kaynak = baglam.createBufferSource(), suzgec = baglam.createBiquadFilter();
    kaynak.buffer = duzen.hisirti;
    kaynak.loop = true;
    suzgec.type = 'lowpass';
    suzgec.frequency.setValueAtTime(220, t);
    suzgec.frequency.linearRampToValueAtTime(900, t + n.sure * 0.5);
    suzgec.frequency.linearRampToValueAtTime(220, bitis);
    zarf.gain.linearRampToValueAtTime(n.ses, t + n.sure * 0.5);
    zarf.gain.linearRampToValueAtTime(0, bitis);
    kaynak.connect(suzgec);
    suzgec.connect(zarf);
    kaynak.start(t);
    kaynak.stop(bitis + 0.02);
    return;
  }
  const duduk = n.calgi === 'duduk', tel = n.calgi === 'tel';
  // Nefesliler ve yaylılar yumuşak başlar; tel (çekilen) hemen vurup söner.
  const yumusak = { ney: 0.12, flut: 0.08, saks: 0.09, org: 0.03, yay: n.sure * 0.3, korno: 0.11 }[n.calgi];
  const giris = duduk ? n.sure * 0.4 : Math.min(tel ? 0.008 : yumusak || n.giris, n.sure * 0.45);
  zarf.gain.linearRampToValueAtTime(n.ses, t + giris);
  if (tel) zarf.gain.exponentialRampToValueAtTime(n.ses * 0.05, bitis);
  else zarf.gain.linearRampToValueAtTime(n.ses * 0.75, t + n.sure * 0.7);
  zarf.gain.linearRampToValueAtTime(0, bitis + (tel ? 0.02 : 0));
  // İki dil hafif akortsuz: akordeonun dalgalanması. Yeni çalgılarda fark daha az, telde tek ses.
  const kaymalar = tel ? [0] : duduk ? [-2, 2] : n.calgi === 'akordeon' ? [-6, 6] : n.calgi === 'yay' ? [-5, 5] : [0];
  kaymalar.forEach(function (kayma) {
    const kaynak = baglam.createOscillator();
    kaynak.setPeriodicWave(tini(duzen, n.calgi));
    kaynak.frequency.setValueAtTime(n.frekans, t);
    kaynak.detune.setValueAtTime(kayma, t);
    if (n.calgi === 'ney' || n.calgi === 'saks' || n.calgi === 'flut') { // nefesin titremesi, biraz sonra başlar
      const titrek = baglam.createOscillator(), derinlik = kazancKur(baglam, 0, kaynak.detune);
      titrek.frequency.value = n.calgi === 'ney' ? 5.2 : 4.6;
      derinlik.gain.setValueAtTime(0, t);
      derinlik.gain.linearRampToValueAtTime(n.calgi === 'ney' ? 22 : 12, t + n.sure * 0.6);
      titrek.connect(derinlik);
      titrek.start(t);
      titrek.stop(bitis + 0.02);
    }
    kaynak.connect(zarf);
    kaynak.start(t);
    kaynak.stop(bitis + 0.05);
  });
}

// ---- Oyunun kullandığı kısım ----

const Ses = (function () {
  const parcalar = {}; // yer -> nota listesi (ilk gerektiğinde kurulur)
  let yerAdi = 'atolye';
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

  // gecikme: yer değişirken eskisi sönene kadar beklenir, sonra aynı sürede açılır.
  function muzikBaslat(gecikme) {
    clearTimeout(muzikBekliyor);
    muzikBekliyor = null;
    if (calan || !(duzeyler.muzik > 0) || document.hidden) return;
    const kazanc = kazancKur(duzen.baglam, 0, duzen.kisma);
    const simdi = duzen.baglam.currentTime;
    if (gecikme) {
      kazanc.gain.setValueAtTime(0, simdi + gecikme);
      kazanc.gain.linearRampToValueAtTime(1, simdi + 2 * gecikme);
    } else kazanc.gain.setTargetAtTime(1, simdi, 0.2);
    parcalar[yerAdi] = parcalar[yerAdi] || MUZIKLER[yerAdi]();
    calan = { kazanc: kazanc, parca: parcalar[yerAdi], basla: simdi + (gecikme || 0.1), sira: 0 };
    calan.zamanlayici = setInterval(muzikPlanla, 100);
    muzikPlanla();
  }

  // Notaları biraz önceden sıraya koyar; sayfa takılsa bile ritim bozulmaz.
  function muzikPlanla() {
    const simdi = duzen.baglam.currentTime, parca = calan.parca;
    while (true) {
      const n = parca.notalar[calan.sira];
      let an = calan.basla + n.t;
      if (an > simdi + 0.4) return;
      if (an < simdi - 0.05) { // geç kaldıysak birikenleri topluca çalma, ileri kaydır
        calan.basla += simdi - an;
        an = simdi;
      }
      calgiCal(duzen, calan.kazanc, an, n);
      calan.sira++;
      if (calan.sira === parca.notalar.length) {
        calan.sira = 0;
        calan.basla += parca.uzunluk;
      }
    }
  }

  // sure: verilirse o sürede düz bir inişle söner (yer değişimi).
  function muzikDurdur(sure) {
    if (!calan) return;
    const eski = calan.kazanc, simdi = duzen.baglam.currentTime;
    clearInterval(calan.zamanlayici);
    calan = null;
    if (sure) {
      const deger = eski.gain.value;
      eski.gain.cancelScheduledValues(simdi);
      eski.gain.setValueAtTime(deger, simdi);
      eski.gain.linearRampToValueAtTime(0, simdi + sure);
    } else eski.gain.setTargetAtTime(0, simdi, 0.04);
    setTimeout(function () { eski.disconnect(); }, 800);
  }

  // Ekran ya da bölüm değişince. Aynı yerde (level değişse de) parça baştan başlamaz.
  function yer(id) {
    const ad = muzikSec(id);
    if (ad === yerAdi) return;
    yerAdi = ad;
    if (!calan) return; // henüz çalmıyor: açılınca bu yerinkiyle başlar
    muzikDurdur(GECIS_SURESI / 2);
    muzikBaslat(GECIS_SURESI / 2);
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
    if (!EFEKTLER[ad]) return;
    const t = duzen.baglam.currentTime + (gecikme || 0);
    if (ad === 'engel') {
      if (t - sonEngel < ENGEL_ARASI) return;
      sonEngel = t;
    }
    const sonuc = EFEKTLER[ad](duzen, t, deger);
    if (ad === 'kayma') kaymayiKes = sonuc;
    if (ad === 'fanfar' || ad === 'altinFanfar') fanfariKes = sonuc;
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
    yer: yer,
    calanYer: function () { return calan ? yerAdi : null; },
    durum: function () { return kurulus ? duzen.baglam.state : 'yok'; }
  };
})();
