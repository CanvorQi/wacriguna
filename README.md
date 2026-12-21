# Wacriguna

İzometrik, gerçek zamanlı bir strateji oyunu. Topraklarını genişlet, krallığını kur, rakip krallıkları yık.
Orijinal Unity oyununun mobil ve PC'de çalışan web remake'i. Uygulama olarak yüklenebilir (PWA) ve internetsiz oynanabilir.

*An isometric real-time strategy game. Expand your land, build your kingdom, crush rival kingdoms.
A web remake of the original Unity game that runs on mobile and PC, installs as an app (PWA) and works offline.*

## Oynanış / Gameplay

- **Harita:** Perlin noise ile her oyunda yeni bir dünya. Ova, orman, dağ ve deniz.
- **Ekonomi:** Her kare her gün odun, taş, demir, yiyecek ve altın üretir. Nüfus arttıkça üretim artar. Herkes yiyecek yer, askerler altın ister.
- **Binalar:** Ev (nüfus), Araştırma Binası, Kale (+%15 savunma), Kışla (asker). Her biri 10 seviye.
- **Araştırma:** Balta, Kazma, Çapa üretimi; Kılıç saldırıyı, Kalkan savunmayı artırır.
- **Savaş:** Saldırı = asker × kılıç bonusu. Savunma = (asker + nüfusun %10'u milis) × (kale + kalkan + arazi bonusu).
- **Başkent:** Başkent düşerse 10 gün boyunca üretim -%30 olur, başkent en kalabalık kareye taşınır.
- **Yapay zekâ:** Saldırgan, Kurucu ve Yayılmacı kişilikler. Oyuncuyla aynı kurallarla oynar.
- **Zafer:** Tüm rakipleri yok et, tüm başkentlerini al ya da (açıksa) haritanın %60'ını ele geçir.

### Kontroller / Controls

| | PC | Mobil / Mobile |
|---|---|---|
| Kaydır / Pan | WASD, oklar / arrows, sürükle / drag | Sürükle / drag |
| Yakınlaştır / Zoom | Tekerlek / wheel, `+` `-` | İki parmak / pinch |
| Seç / Select | Tıkla / click | Dokun / tap |
| Asker gönder / Send troops | Askerli kareyi seç → parlayan komşuya tıkla | Aynısı / same |
| Duraklat / Pause | `Boşluk` / `Space`, `T` | ❚❚ |
| Hız / Speed | `1` `2` `3` | 1x 2x 4x |
| Menü / Menu | `Esc` | ☰ |

## Çalıştırma / Running locally

Build adımı veya bağımlılık yok. ES modülleri `file://` üzerinden çalışmadığı için herhangi bir statik sunucu yeterli:

*No build step and no dependencies. ES modules don't load over `file://`, so use any static server:*

```sh
npx serve .
# veya / or
python -m http.server 8080
```

## GitHub Pages'te yayınlama / Deploying to GitHub Pages

1. Depoyu GitHub'a gönder. / Push the repository to GitHub.
2. **Settings → Pages → Build and deployment → Source: Deploy from a branch**, branch `main`, klasör / folder `/ (root)`.
3. Birkaç dakika sonra oyun `https://<kullanıcı>.github.io/<depo>/` adresinde açılır. / The game will be live at that URL in a few minutes.

Tüm yollar göreli olduğu için alt dizinde sorunsuz çalışır. / All paths are relative, so it works from a sub-path.

### Güncelleme yayınlarken / When releasing an update

`sw.js` içindeki `VERSION` değerini artır (örn. `wacriguna-v2`). Aksi halde oyuncular önbellekteki eski sürümü görmeye devam eder.
Yeni dosya eklediysen `CORE` listesine de ekle.

*Bump `VERSION` in `sw.js` (e.g. `wacriguna-v2`), otherwise players keep the cached old version. Add any new files to the `CORE` list.*

## Proje yapısı / Project structure

```
index.html        giriş sayfası / entry page
manifest.json     PWA manifest
sw.js             service worker (çevrimdışı önbellek / offline cache)
css/style.css
js/
  main.js         açılış, oyun döngüsü, olaylar / boot, game loop, events
  config.js       tüm denge değerleri / all balance numbers
  game.js         kurallar ve simülasyon / rules and simulation
  ai.js           yapay zekâ / AI
  map.js          harita üretimi / map generation
  noise.js        tohumlu RNG + Perlin / seeded RNG + Perlin
  render.js       canvas çizimi / canvas rendering
  input.js        fare, dokunma, klavye / mouse, touch, keyboard
  ui.js           HUD, paneller, pencereler / HUD, panels, dialogs
  audio.js        müzik ve efektler / music and sfx
  save.js         localStorage kayıt / save
  i18n.js         Türkçe / English
assets/
```

Denge ayarları için sadece `js/config.js` dosyasını düzenlemen yeterli.
*To rebalance the game, edit `js/config.js` only.*

## Emeği geçenler / Credits

- Oyun tasarımı, piksel sanatı ve orijinal Unity sürümü: Wacriguna geliştiricisi.
- Font: [Pixelify Sans](https://fonts.google.com/specimen/Pixelify+Sans), SIL Open Font License 1.1 (`assets/fonts/PixelifySans-OFL.txt`).
- Sesler / Sounds (freesound.org):
  - `click.wav` – [448080 "wet click"](https://freesound.org/s/448080/) by breviceps
  - `war.mp3` – [507206 "sad war music 01"](https://freesound.org/s/507206/) by magmisoundtracks
  - `menu.mp3`, `march.wav`, `walk.wav` – kaynak eklenecek / source to be added

> Yayınlamadan önce her ses dosyasının lisansını kontrol et ve gerekiyorsa atıf ekle.
> *Check each sound's license before publishing and add attribution where required.*
