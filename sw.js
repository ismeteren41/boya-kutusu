// İnternetsiz oynama. Önce ağ denenir (yeni sürüm hemen ulaşsın), olmazsa saklanan kopya.

const SURUM = '21d75d4e0036'; // paketle.ps1 içerik özetini yazar
const ON_EK = 'boyakutusu-';
const DEPO = ON_EK + SURUM;
const BEKLEME = 4000; // çok yavaş ağda saklanan kopyaya geçme süresi (ms)
const DOSYALAR = ['./', 'index.html', 'stil.css', 'kurallar.js', 'bolumler.js', 'zorluk.js', 'dil.js', 'diller.js', 'dolap.js',
  'basarim.js', 'istatistik.js', 'kayit.js', 'ses.js', 'ipucu.js', 'cizim.js', 'temalar.js', 'susler.js', 'yuz.js', 'kutlama.js', 'altin.js', 'paylas.js', 'oyun.js', 'yetenek.js',
  'ogretici.js', 'ekranlar.js', 'kurulum.js', 'manifest.webmanifest', 'favicon.png',
  'apple-touch-icon.png', 'ikon-192.png', 'ikon-512.png', 'ikon-maskable-512.png'];

self.addEventListener('install', function (olay) {
  olay.waitUntil(caches.open(DEPO).then(function (depo) {
    // 'reload': tarayıcının eski kopyası depoya girmesin.
    return depo.addAll(DOSYALAR.map(function (d) { return new Request(d, { cache: 'reload' }); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (olay) {
  olay.waitUntil(caches.keys().then(function (adlar) {
    return Promise.all(adlar.filter(function (ad) { return ad.startsWith(ON_EK) && ad !== DEPO; })
      .map(function (ad) { return caches.delete(ad); }));
  }).then(function () { return self.clients.claim(); }));
});

// Sayfaya giden yanıta "her seferinde sor" denir: yoksa tarayıcı, sunucunun önbellek
// süresine bakıp eski betiği bize hiç sormadan yeniden kullanabilir.
function taze(yanit) {
  if (!yanit || !yanit.ok) return yanit;
  const basliklar = new Headers(yanit.headers);
  basliklar.set('Cache-Control', 'no-cache');
  return new Response(yanit.body, { status: yanit.status, statusText: yanit.statusText, headers: basliklar });
}

self.addEventListener('fetch', function (olay) {
  const istek = olay.request;
  if (istek.method !== 'GET' || !istek.url.startsWith(self.registration.scope)) return;
  olay.respondWith(caches.open(DEPO).then(function (depo) {
    const sakli = function () {
      return depo.match(istek, { ignoreSearch: true }).then(function (yanit) {
        return yanit || (istek.mode === 'navigate' ? depo.match('index.html') : undefined);
      });
    };
    // 'no-cache': sunucuya "değişti mi" diye sorulur.
    const agdan = fetch(istek.url, { cache: 'no-cache', credentials: 'same-origin' }).then(function (yanit) {
      if (!yanit.ok) return sakli().then(function (eski) { return eski || yanit; });
      olay.waitUntil(depo.put(istek.url.split('?')[0], yanit.clone()));
      return yanit;
    });
    const gecikti = new Promise(function (coz) { setTimeout(coz, BEKLEME); }).then(sakli);
    return Promise.race([agdan, gecikti.then(function (yanit) { return yanit || agdan; })])
      .catch(function () { return sakli().then(function (yanit) { return yanit || Response.error(); }); })
      .then(taze);
  }));
});
