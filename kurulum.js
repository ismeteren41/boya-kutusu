// Telefona kurulma ve internetsiz açılma: yalnız web adresinden açılınca.
// Dosyadan açılınca tarayıcı ikisine de izin vermez ve konsola hata yazar.

(function () {
  if (!/^https?:$/.test(location.protocol)) return;
  const bag = document.createElement('link');
  bag.rel = 'manifest';
  bag.href = 'manifest.webmanifest';
  document.head.appendChild(bag);
  if (!('serviceWorker' in navigator)) return;
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('sw.js').catch(function () { /* oyun onsuz da çalışır */ });
  });
})();
