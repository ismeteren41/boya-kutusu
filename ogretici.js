// Alıştırma: kendi küçük haritalarında 4 adım. Bölüm sayılmaz, yıldız saklanmaz.

const OGRETICI_ADIMLARI = [
  { enAz: 1, harita: ['######', '#B...#', '######'] },
  { enAz: 3, harita: ['#####', '#B..#', '###.#', '#...#', '#####'] },
  { enAz: 5, harita: ['######', '#B...#', '#..#.#', '#..#.#', '######'] },
  { enAz: 4, harita: ['######', '#B...#', '#.##.#', '#....#', '######'] },
  // 5. adım: küre ve İleri Görüş. kureler: [sütun, satır] listesi
  { enAz: 5, harita: ['######', '#B...#', '#..#.#', '#..#.#', '######'], kureler: [[1, 3]] }
];

const Ogretici = (function () {
  let adim = 0;
  let yazi = 'ogr1';     // gösterilen yazının anahtarı (dil değişince yeniden çevrilir)
  let bitti = false;     // bu adım tamamlandı mı
  let geriDendi = false; // 4. adımda geri al / baştan kullanıldı mı
  let menudenGeldi = false;

  function basla(menuden) {
    menudenGeldi = menuden;
    adimAc(0);
  }

  function adimAc(yeni) {
    adim = yeni;
    yazi = 'ogr' + (adim + 1);
    bitti = false;
    geriDendi = false;
    tahtaAc(OGRETICI_ADIMLARI[adim], 'ogretici');
    ciz();
  }

  // Her başarılı hamleden sonra oyuncunun yaptığına göre konuşur.
  function hamle() {
    const boyandi = kazandiMi(bolum, durum);
    if (adim === 0) bitti = true;
    else if (adim === 3 && !geriDendi) yazi = 'ogr4Geri';
    else if (boyandi) bitti = true;
    else if (adim === 3) yazi = 'ogr4Hedef';
    else if (adim === 4) yazi = durum.kullanilan ? 'ogrKalan' : durum.kureler.length ? 'ogr5Hazir' : 'ogr5';
    else if (adim === 2 && icDuvaraDayandi()) yazi = 'ogr3Durdu';
    else yazi = 'ogrKalan';
    if (bitti) {
      yazi = 'ogr' + (adim + 1) + 'Tamam';
      Ses.cal('bitis', 3, 0.15);
    }
    ciz();
    if (bitti) $('ileriDugmesi').focus();
  }

  // Karenin gittiği yönde, kutunun kenarında olmayan bir duvar mı var?
  function icDuvaraDayandi() {
    const x = durum.konum % bolum.en + YONLER[bakis].x;
    const y = Math.floor(durum.konum / bolum.en) + YONLER[bakis].y;
    return x > 0 && y > 0 && x < bolum.en - 1 && y < bolum.boy - 1;
  }

  function engel() {
    if (adim === 0 && !bitti) { yazi = 'ogr1Engel'; ciz(); }
  }

  function ipucuGeldi() {
    if (adim !== 4) return;
    yazi = 'ogr5Ok';
    ciz();
  }

  function geriAlindi() {
    // Küre adımında geri al ya da baştan sonrası küreye göre yeniden söylenir.
    if (adim === 4 && !bitti) { yazi = durum.kureler.length ? 'ogr5Hazir' : 'ogr5'; ciz(); }
    if (adim !== 3 || bitti) return;
    // Hiç hamle yapmadan basmak sayılmaz.
    if (yazi === 'ogr4') return;
    geriDendi = true;
    yazi = 'ogr4Hedef';
    ciz();
  }

  function ciz() {
    $('adimYazisi').textContent = metin('adim', { n: adim + 1, toplam: OGRETICI_ADIMLARI.length });
    $('ogreticiYazi').textContent = metin(yazi, {
      n: bolum.zemin.length - durum.boyali.size, h: OGRETICI_ADIMLARI[adim].enAz
    });
    const son = adim === OGRETICI_ADIMLARI.length - 1;
    $('ileriDugmesi').textContent = metin(son ? 'oyunaBasla' : 'ileri');
    $('ileriDugmesi').hidden = !bitti;
    $('atlaDugmesi').hidden = bitti && son;
  }

  // "Atla" ya da son adım: bir daha kendiliğinden açılmaz.
  function kapat(atlandi) {
    kayit.ogretici = true;
    kayitYaz();
    if (atlandi && menudenGeldi) ekranAc('menu');
    else bolumeGit(kayit.son);
  }

  function ileri() {
    if (adim < OGRETICI_ADIMLARI.length - 1) {
      adimAc(adim + 1);
      $('sahne').focus();
    } else kapat(false);
  }

  return {
    basla: basla, ileri: ileri, kapat: kapat, hamle: hamle, engel: engel,
    geriAlindi: geriAlindi, ipucuGeldi: ipucuGeldi, ciz: ciz,
    bitti: function () { return bitti; }
  };
})();
