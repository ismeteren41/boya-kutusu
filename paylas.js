// Arkadaşa gönderme. İzleme yok, dışarı istek yok: cihazın kendi paylaşım menüsü ya da kopyalama.

// Dosyadan açılınca paylaşılacak bir adres yoktur.
function paylasimVar() {
  return typeof location !== 'undefined' && /^https?:$/.test(location.protocol);
}

function oyunAdresi(adres) {
  return String(adres).split(/[?#]/)[0].replace(/index\.html$/, '');
}

function paylas(dugme, yazi) {
  const adres = oyunAdresi(location.href);
  const tam = yazi + ' ' + adres;
  const kopyala = function () {
    const oldu = function () {
      dugme.textContent = '✓ ' + metin('kopyalandi');
      clearTimeout(dugme.geriAlma);
      dugme.geriAlma = setTimeout(function () {
        dugme.textContent = metin(dugme.id === 'skorDugmesi' ? 'skorPaylas' : 'gonder');
      }, 2500);
    };
    const eskiYol = function () { // güvenli olmayan adreste (yerel ağ) pano API'si yoktur
      const alan = document.createElement('textarea');
      alan.value = tam;
      alan.setAttribute('readonly', '');
      alan.style.cssText = 'position:fixed;left:-999px';
      document.body.appendChild(alan);
      alan.select();
      let tamamMi = false;
      try { tamamMi = document.execCommand('copy'); } catch (hata) { /* aşağıda elle */ }
      alan.remove();
      if (tamamMi) oldu();
      else window.prompt(metin('kopyalaElle'), tam);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(tam).then(oldu, eskiYol);
    } else eskiYol();
  };
  if (navigator.share) {
    navigator.share({ title: OYUN_ADI, text: yazi, url: adres }).catch(function (hata) {
      if (hata.name !== 'AbortError') kopyala(); // vazgeçtiyse bir şey yapma
    });
  } else kopyala();
}

if (typeof document !== 'undefined' && document.getElementById('paylasDugmesi')) {
  const davet = document.getElementById('paylasDugmesi');
  davet.hidden = !paylasimVar();
  davet.addEventListener('click', function () { paylas(davet, metin('davetYazisi')); });
  const skor = document.getElementById('skorDugmesi');
  skor.addEventListener('click', function () {
    paylas(skor, mod === 'zor' ? metin('zorSkor', { n: sira + 1, h: sonuc3.hamle, tur: metin(zorTur.ad) })
      : metin('skorYazisi', { yer: metin('yer' + (yerSirasi(sira) + 1)), n: levelSirasi(sira) + 1, h: sonuc3.hamle }));
  });
}
