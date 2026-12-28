// Ekrandaki bütün yazılar burada. Bütün dillerde aynı anahtarlar olmalı (test.html denetler).
// {n} gibi parçalar yazı gösterilirken doldurulur.

// tr ve en burada, öteki diller diller.js içinde.
const DIL_ADLARI = {
  tr: 'Türkçe', en: 'English', es: 'Español', pt: 'Português', fr: 'Français', de: 'Deutsch',
  it: 'Italiano', ru: 'Русский', zh: '简体中文', ja: '日本語', ko: '한국어'
};
// <html lang> için tam kod gerekenler.
const DIL_KODLARI = { pt: 'pt-BR', zh: 'zh-Hans' };

const METINLER = {
  tr: {
    baslik: 'Boya Kutusu', baslik1: 'Boya', baslik2: 'Kutusu',
    oyna: 'Oyna', devam: 'Devam et', bolumler: 'Bölümler', dolap: 'Dolap',
    dolapSayi: 'Dolap {n}/{toplam}', nasil: 'Nasıl oynanır', ayarlar: 'Ayarlar',
    alistirma: 'Alıştırma',
    menu: 'Menü', geri: 'Geri', dilSec: 'Dil',
    bolumNo: 'Bölüm {n}', 
    kalanEtiket: 'hamlen kaldı', kalanKacti: 'yıldız gitti', 
    sayacEtiket: 'Boya tüpü, 10 yeni karede 1 hamle daha', sayacIlk: 'Yeni! Tüp her 10 karede dolar, sana +1 hamle verir.',
    oyunAlani: 'Oyun alanı',
    geriAl: 'Geri al', bastan: 'Baştan', muzik: 'Müzik', efektler: 'Ses efektleri',
    ipucu: 'Kaydır ya da oklara bas, duvara kadar gider.',
    yetenek: 'İleri Görüş', yetenekYok: 'önce küreyi al', yetenekHazir: 'hazır', yetenekDusunuyor: 'düşünüyor…', yetenekBitti: 'kullanıldı', yetenekObur: 'öbür küreyi al', yetenekAcik: 'ipucu açık',
    kureIlk: 'Yerdeki küreyi al, sana en iyi hamleyi göstersin.',
    kureAlindi: 'Küre cebinde! Takılırsan F’ye bas.',
    yon_sag: 'Sağa git.', yon_sol: 'Sola git.', yon_yukari: 'Yukarı git.', yon_asagi: 'Aşağı git.',
    ipucuIyi: '{n} hamlede biter, 3 yıldız hâlâ olur.',
    ipucuGec: 'En az {n} hamle daha var. 3 yıldız için geri al.',
    odulAcik: 'En çok {h} hamlede bitir, {renk} senin.', odulSende: '{renk} zaten rafında.',
    odulKacti: '{h} hamle bitti. 3 yıldız için baştan!',
    tamam: 'Boyandı!', tamamUc: 'Üç yıldız!', sonTamam: 'Son kutu da bitti. Atölye tertemiz!',
    hepsiSende: 'Bütün boyalar senin oldu!', kusursuz: 'Kusursuz!',
    artanHak: '{n} hamle de arttı.', tamSinirda: 'Tam sınırda!', sinirAsildi: '3 yıldıza {n} hamle fazla geldi.',
    renkSende: 'Bu boya zaten rafında.',
    yildizEtiket: '3 üzerinden {n} yıldız', bitisYazi: '{n} hamlede bitti.',
    tekrar: 'Tekrar oyna', sonraki: 'Sonraki bölüm', basaDon: 'Başa dön',
    yeniRenk: 'Yeni boya, {renk}!', hemenKullan: 'Bunu sür',
    kullaniliyor: 'Sürüldü', dolabaGit: 'Rafa bak',
    ucYildizIcin: '{h} hamlede bitirirsen {renk} senin olur.',
    ucYildizSende: '3 yıldız {h} hamlede. Boyası zaten sende.',
    bolumEtiket: 'Bölüm {n}', bolumYildiz: 'tamamlandı, {n} yıldız', bolumOdul: 'ödül bekliyor: {renk}',
    secili: 'Seçili', sec: 'Seç', kilitli: 'Kilitli',
    kilitNasil: "Bölüm {n}'{ek} 3 yıldızla bitir", onizleme: 'Önizleme: {renk}',
    muzikSesi: 'Müzik sesi', efektSesi: 'Efekt sesi', yuzde: '%{n}',
    ayarIpucu: 'M müziği, E sesleri susturur.',
    atla: 'Atla', ileri: 'İleri',
    ipucuDokun: 'Parmağını kaldırmadan sür, kare duvara kadar gider.',
    kureAlindiDokun: 'Küre cebinde! Takılırsan İleri Görüş’e dokun.',
    ayarIpucuDokun: 'Oyunun üstündeki düğmeler de susturur.',
    ogr1Dokun: 'Parmağınla bir yöne sür. Kare duvara kadar gider.',
    ogr4GeriDokun: 'Şimdi Geri al ya da Baştan’a dokun.',
    ogr5HazirDokun: 'Küre cebinde. İleri Görüş’e dokun.',
    titresim: 'Titreşim', acik: 'Açık', kapali: 'Kapalı',
    gonder: 'Arkadaşına gönder', skorPaylas: 'Skorunu paylaş',
    kopyalandi: 'Bağlantı kopyalandı', kopyalaElle: 'Bağlantıyı buradan kopyala:',
    davetYazisi: 'Boya Kutusu. Kareyi kaydır, kutuyu boya!',
    skorYazisi: 'Boya Kutusu’nda {n}. bölümü {h} hamlede 3 yıldızla boyadım ★★★', oyunaBasla: 'Oyuna başla', adim: 'Alıştırma {n}/{toplam}',
    ogr1: 'Oka bas ya da parmağınla sür. Kare duvara kadar gider.',
    ogr1Engel: 'Orası duvar, başka yöne!',
    ogr1Tamam: 'Gördün mü, duvara kadar kaydı.',
    ogr2: 'Geçtiğin yer boyanır. Hepsini boya!',
    ogrKalan: 'Güzel! Boyanmamış {n} kare var.',
    ogr2Tamam: 'Her yer boya oldu. Bölüm böyle biter.',
    ogr3: 'İçerideki duvarlar işine yarar, kare onlarda durur.',
    ogr3Durdu: 'Duvar seni tuttu, yeni yol açıldı. Kalan {n} kare.',
    ogr3Tamam: 'Süper! Duvarı durak yaptın.',
    ogr4: 'Yanlış hamle dert değil. Bir hamle yap.',
    ogr4Geri: 'Şimdi Geri al ya da Baştan’a bas. Z ile R de olur.',
    ogr4Hedef: '{h} hamlede bitirirsen 3 yıldız. Üç yıldız yeni boya demek.',
    ogr4Tamam: 'Güzel! Her 10 yeni kare de +1 hamle verir.',
    ogr5: 'Yerdeki küreyi al, üstünden geçmen yeter.',
    ogr5Hazir: 'Küre cebinde. İleri Görüş’e bas ya da F.',
    ogr5Ok: 'Ok yolu gösteriyor. Hadi boya!',
    ogr5Tamam: 'Hazırsın! Her küre bir kez gösterir.',
    zorDugme: 'Challenge', zorDonusYok: 'Dönüş Yok', zorKural: 'Boya kurur, duvar olur. Geri al yok.',
    zorIlk: 'Boyadığın yer hemen kurur ve duvar olur. Geri al yok, yalnız Baştan. Kendini sıkıştırma!', anladim: 'Anladım',
    zorIpucu: 'Boyan duvar olacak, yolunu iyi seç.', zorSikisti: 'Yol kalmadı! Baştan dene.', zorListe: 'Listeye dön',
    zorSonTamam: 'Bu kutular da bitti. Usta işi!', zorSkor: 'Boya Kutusu, {tur} {n}: {h} hamlede 3 yıldız ★★★',
    sekmeRenk: 'Renk', sekmeSekil: 'Şekil', sekmeYuz: 'Yüz', sekmeGozluk: 'Gözlük', karistir: 'Karıştır',
    s_kare: 'Köşeli', s_yuvarlak: 'Yuvarlak', y_klasik: 'Klasik', y_iri: 'İri gözlü', y_uykulu: 'Uykulu', y_tek: 'Tek gözlü', y_cilli: 'Çilli', y_biyik: 'Bıyıklı',
    g_yok: 'Gözlüksüz', g_yuvarlak: 'Yuvarlak cam', g_okuma: 'Okuma gözlüğü', g_kare: 'Kalın çerçeve', g_kedi: 'Kedi gözü', g_gunes: 'Güneş gözlüğü', g_kalp: 'Kalpli', g_pilot: 'Pilot', g_yildiz: 'Yıldızlı', g_yuzucu: 'Yüzücü', g_monokl: 'Tek cam', g_ucBoyut: 'Üç boyut', g_panjur: 'Panjur', g_vizor: 'Vizör', g_disli: 'Dişli', g_korsan: 'Korsan bandı', g_piksel: 'Piksel',
    kilit2: "Bölüm {n}'{ek} 2 yıldızla bitir", kilitZor: '{tur} {n}: 3 yıldızla bitir', yeniGozluk: 'Yeni gözlük!', tak: 'Tak', takili: 'Takıldı',
    sifirla: 'İlerlemeyi sıfırla', sifirla1: 'Yıldızların ve dolaptaki seçimlerin silinecek.', sifirla2: 'Son soru: silinsin mi? Geri gelmez.', vazgec: 'Vazgeç', devamEt: 'Devam', evetSil: 'Evet, sil', sifirlandi: 'Sıfırlandı.', renkKoru: 'Renk körü desteği',
    renk0: 'Gelincik Kırmızısı', renk1: 'Deniz Mavisi', renk2: 'Çimen Yeşili', renk3: 'Mandalina',
    renk4: 'Üzüm Moru', renk5: 'Bal Sarısı', renk6: 'Turkuaz', renk7: 'Şeker Pembesi',
    renk8: 'Kakao', renk9: 'Gök Mavisi', renk10: 'Fıstık Yeşili'
  },
  en: {
    baslik: 'Paint Box', baslik1: 'Paint', baslik2: 'Box',
    oyna: 'Play', devam: 'Continue', bolumler: 'Levels', dolap: 'Wardrobe',
    dolapSayi: 'Wardrobe {n}/{toplam}', nasil: 'How to play', ayarlar: 'Settings',
    alistirma: 'Practice',
    menu: 'Menu', geri: 'Back', dilSec: 'Language',
    bolumNo: 'Level {n}', 
    kalanEtiket: 'moves left', kalanKacti: 'star lost', 
    sayacEtiket: 'Paint tube, 10 new tiles give 1 more move', sayacIlk: 'New! The tube fills every 10 tiles and gives you +1 move.',
    oyunAlani: 'Game board',
    geriAl: 'Undo', bastan: 'Restart', muzik: 'Music', efektler: 'Sound effects',
    ipucu: 'Swipe or use the arrows. It slides to the wall.',
    yetenek: 'Foresight', yetenekYok: 'get the orb first', yetenekHazir: 'ready', yetenekDusunuyor: 'thinking…', yetenekBitti: 'used', yetenekObur: 'get the other orb', yetenekAcik: 'hint shown',
    kureIlk: 'Grab the orb and it will show your best move.',
    kureAlindi: 'Orb pocketed! Stuck? Press F.',
    yon_sag: 'Go right.', yon_sol: 'Go left.', yon_yukari: 'Go up.', yon_asagi: 'Go down.',
    ipucuIyi: 'Done in {n} moves. 3 stars still on.',
    ipucuGec: 'At least {n} more moves. Undo for 3 stars.',
    odulAcik: 'Finish in {h} moves and {renk} is yours.', odulSende: '{renk} is already on your shelf.',
    odulKacti: 'All {h} moves used. Start over for 3 stars!',
    tamam: 'Painted!', tamamUc: 'Three stars!', sonTamam: 'Last box done. The workshop is spotless!',
    hepsiSende: 'Every paint is yours now!', kusursuz: 'Flawless!',
    artanHak: '{n} to spare.', tamSinirda: 'Only just!', sinirAsildi: 'Over by {n} for 3 stars.',
    renkSende: 'This paint is already on your shelf.',
    yildizEtiket: '{n} out of 3 stars', bitisYazi: 'Done in {n} moves.',
    tekrar: 'Play again', sonraki: 'Next level', basaDon: 'Back to start',
    yeniRenk: 'New paint, {renk}!', hemenKullan: 'Use this one',
    kullaniliyor: 'On now', dolabaGit: 'See the shelf',
    ucYildizIcin: 'Finish in {h} moves and {renk} is yours.',
    ucYildizSende: '3 stars take {h} moves. You already own this paint.',
    bolumEtiket: 'Level {n}', bolumYildiz: 'completed, {n} stars', bolumOdul: 'reward waiting: {renk}',
    secili: 'Selected', sec: 'Select', kilitli: 'Locked',
    kilitNasil: 'Finish level {n} with 3 stars', onizleme: 'Preview: {renk}',
    muzikSesi: 'Music volume', efektSesi: 'Effects volume', yuzde: '{n}%',
    ayarIpucu: 'M mutes music, E mutes sounds.',
    atla: 'Skip', ileri: 'Next',
    ipucuDokun: 'Keep your finger down and steer. It slides to the wall.',
    kureAlindiDokun: 'Orb pocketed! Stuck? Tap Foresight.',
    ayarIpucuDokun: 'The buttons above the board mute them too.',
    ogr1Dokun: 'Swipe any way. The square slides to the wall.',
    ogr4GeriDokun: 'Now tap Undo or Restart.',
    ogr5HazirDokun: 'Orb pocketed. Tap Foresight.',
    titresim: 'Vibration', acik: 'On', kapali: 'Off',
    gonder: 'Send to a friend', skorPaylas: 'Share your score',
    kopyalandi: 'Link copied', kopyalaElle: 'Copy the link from here:',
    davetYazisi: 'Paint Box. Slide the square, paint the box!',
    skorYazisi: 'I painted Paint Box level {n} with 3 stars in {h} moves ★★★', oyunaBasla: 'Start playing', adim: 'Practice {n}/{toplam}',
    ogr1: 'Press an arrow or swipe. The square slides to the wall.',
    ogr1Engel: 'That is a wall. Try another way!',
    ogr1Tamam: 'See? Straight to the wall.',
    ogr2: 'It paints wherever it goes. Paint it all!',
    ogrKalan: 'Nice! Unpainted tiles left {n}',
    ogr2Tamam: 'All painted. That finishes a level.',
    ogr3: 'Inner walls help, the square stops on them.',
    ogr3Durdu: 'The wall caught you and opened a new way. {n} to go.',
    ogr3Tamam: 'Great! You used a wall as a stop.',
    ogr4: 'Wrong moves are fine. Make one move.',
    ogr4Geri: 'Now try Undo or Restart. Z and R work too.',
    ogr4Hedef: 'Finish in {h} moves for 3 stars. Three stars win a new paint.',
    ogr4Tamam: 'Nice! Every 10 new tiles also give +1 move.',
    ogr5: 'Grab the orb, just pass over it.',
    ogr5Hazir: 'Orb pocketed. Press Foresight or F.',
    ogr5Ok: 'The arrow shows the way. Go paint!',
    ogr5Tamam: 'You are set! Each orb shows once.',
    zorDugme: 'Challenge', zorDonusYok: 'No Way Back', zorKural: 'Paint dries into walls. No undo.',
    zorIlk: 'Your paint dries at once and turns into a wall. No undo, only Restart. Don’t box yourself in!', anladim: 'Got it',
    zorIpucu: 'Your trail becomes a wall. Choose well.', zorSikisti: 'Boxed in! Hit Restart.', zorListe: 'Back to list',
    zorSonTamam: 'Those boxes are done too. Masterful!', zorSkor: 'Paint Box, {tur} {n}: 3 stars in {h} moves ★★★',
    sekmeRenk: 'Paint', sekmeSekil: 'Shape', sekmeYuz: 'Face', sekmeGozluk: 'Glasses', karistir: 'Shuffle',
    s_kare: 'Square', s_yuvarlak: 'Round', y_klasik: 'Classic', y_iri: 'Big eyes', y_uykulu: 'Sleepy', y_tek: 'Cyclops', y_cilli: 'Freckles', y_biyik: 'Moustache',
    g_yok: 'No glasses', g_yuvarlak: 'Round rims', g_okuma: 'Half-moons', g_kare: 'Thick frames', g_kedi: 'Cat eyes', g_gunes: 'Shades', g_kalp: 'Hearts', g_pilot: 'Aviators', g_yildiz: 'Stars', g_yuzucu: 'Swim goggles', g_monokl: 'Monocle', g_ucBoyut: '3D glasses', g_panjur: 'Shutters', g_vizor: 'Visor', g_disli: 'Cogwheels', g_korsan: 'Eyepatch', g_piksel: 'Pixels',
    kilit2: 'Finish level {n} with 2 stars', kilitZor: '{tur} {n}: finish with 3 stars', yeniGozluk: 'New glasses!', tak: 'Wear', takili: 'Wearing',
    sifirla: 'Reset progress', sifirla1: 'Your stars and wardrobe picks will be erased.', sifirla2: 'Last check: erase it? No way back.', vazgec: 'Cancel', devamEt: 'Continue', evetSil: 'Yes, erase', sifirlandi: 'Reset done.', renkKoru: 'Colour-blind aid',
    renk0: 'Poppy Red', renk1: 'Sea Blue', renk2: 'Grass Green', renk3: 'Tangerine',
    renk4: 'Grape Purple', renk5: 'Honey Yellow', renk6: 'Turquoise', renk7: 'Candy Pink',
    renk8: 'Cocoa', renk9: 'Sky Blue', renk10: 'Pistachio'
  }
};

// "Bölüm 4'ü", "Bölüm 6'yı": Türkçede ek sayının okunuşuna göre değişir.
const BOLUM_EKLERI = ['i', 'yi', 'ü', 'ü', 'i', 'yı', 'yi', 'i', 'u', 'u'];

let dil = 'tr';
// Ana işaretçisi parmak olan cihaz: tuş yerine kaydırma anlatılır.
let dokunmatik = typeof window !== 'undefined' && !!window.matchMedia &&
  window.matchMedia('(pointer: coarse)').matches;

// Tarayıcının dili varsa o, yoksa İngilizce.
function ilkDil(tarayiciDili) {
  const kisa = String(tarayiciDili || '').toLowerCase().split(/[-_]/)[0];
  return Object.prototype.hasOwnProperty.call(DIL_ADLARI, kisa) ? kisa : 'en';
}

function metin(anahtar, degerler) {
  const dokun = anahtar + 'Dokun';
  return METINLER[dil][dokunmatik && METINLER[dil][dokun] ? dokun : anahtar].replace(/\{(\w+)\}/g, function (tam, ad) {
    return degerler && ad in degerler ? degerler[ad] : tam;
  });
}
