const DICT = {
  tr: {
    'menu.new': 'Yeni Oyun',
    'menu.continue': 'Devam Et',
    'menu.howto': 'Nasıl Oynanır',
    'menu.credits': 'Emeği Geçenler',
    'menu.lang': 'Dil: Türkçe',
    'menu.install': 'Uygulamayı Yükle',
    'menu.back': 'Geri',

    'setup.title': 'Yeni Oyun',
    'setup.size': 'Harita',
    'setup.enemies': 'Düşman Sayısı',
    'setup.difficulty': 'Zorluk',
    'setup.detail': 'Arazi Detayı',
    'setup.color': 'Bayrak Rengi',
    'setup.conquest': 'Toprak Zaferi (%60)',
    'setup.start': 'Başla',
    'size.0': 'Küçük', 'size.1': 'Normal', 'size.2': 'Büyük',
    'diff.0': 'Kolay', 'diff.1': 'Normal', 'diff.2': 'Zor',
    'detail.0': 'Geniş', 'detail.1': 'Normal', 'detail.2': 'Detaylı',
    'on': 'Açık', 'off': 'Kapalı',

    'res.wood': 'Odun', 'res.stone': 'Taş', 'res.iron': 'Demir', 'res.food': 'Yiyecek',
    'res.gold': 'Altın', 'res.research': 'Araştırma', 'res.pop': 'Nüfus', 'res.land': 'Toprak',
    'res.soldiers': 'Asker', 'perDay': '/gün',

    'terrain.plain': 'Ova', 'terrain.forest': 'Orman', 'terrain.mountain': 'Dağ', 'terrain.sea': 'Deniz',

    'bld.home': 'Ev', 'bld.research': 'Araştırma Binası', 'bld.castle': 'Kale', 'bld.barracks': 'Kışla',
    'bld.home.desc': '+5 nüfus kapasitesi',
    'bld.research.desc': '+1.5 araştırma/gün',
    'bld.castle.desc': '+%15 savunma',
    'bld.barracks.desc': 'Asker eğitimi, seviye başına 10 asker',

    'tech.axe': 'Balta', 'tech.pickaxe': 'Kazma', 'tech.hoe': 'Çapa', 'tech.sword': 'Kılıç', 'tech.shield': 'Kalkan',
    'tech.axe.desc': '+%10 odun', 'tech.pickaxe.desc': '+%10 taş ve demir', 'tech.hoe.desc': '+%10 yiyecek',
    'tech.sword.desc': '+%10 saldırı', 'tech.shield.desc': '+%10 savunma',

    'pers.aggressive': 'Saldırgan', 'pers.builder': 'Kurucu', 'pers.expander': 'Yayılmacı',

    'date': 'Ay {m} · Hafta {w} · Gün {d}',
    'you': 'Sen',
    'neutral': 'Sahipsiz',
    'capital': 'Başkent',
    'level': 'Sv.',
    'max': 'MAKS',
    'pop': 'Nüfus',
    'soldiers': 'Asker',
    'defense': 'Savunma',
    'yield': 'Günlük üretim',
    'owner': 'Sahibi',

    'act.conquer': 'Fethet',
    'act.upgrade': 'Yükselt',
    'act.build': 'Kur',
    'act.train': 'Eğit',
    'act.disband': 'Terhis Et',
    'act.research': 'Araştır',
    'act.move': 'Taşı',
    'act.attack': 'Saldır',
    'act.cancel': 'Vazgeç',
    'act.close': 'Kapat',
    'act.tech': 'Araştırmalar',

    'hint.notAdjacent': 'Fethetmek için bu kare topraklarına komşu olmalı.',
    'hint.enemy': 'Saldırmak için askeri olan komşu kareni seç, sonra bu kareye dokun.',
    'hint.sea': 'Denize yerleşilemez.',
    'hint.move': 'Askerlerini taşımak veya saldırmak için parlayan komşu karelerden birine dokun.',
    'hint.noBarracks': 'Asker eğitmek için Kışla kur.',

    'move.title': 'Asker Gönder',
    'move.power': 'Güç: {a} – {d}',
    'move.win': 'Kazanma ihtimali yüksek',
    'move.lose': 'Kaybedersin',
    'move.amount': 'Miktar',

    'research.title': 'Araştırmalar',
    'research.points': 'Araştırma puanı: {n}',

    'pause.title': 'Duraklatıldı',
    'pause.resume': 'Devam Et',
    'pause.save': 'Kaydet',
    'pause.saved': 'Oyun kaydedildi',
    'pause.music': 'Müzik',
    'pause.sfx': 'Efektler',
    'pause.mainMenu': 'Ana Menü',

    'end.victory': 'Zafer!',
    'end.defeat': 'Yenilgi',
    'end.victory.text': 'Wacriguna artık senin.',
    'end.defeat.text': 'Krallığın tarihe karıştı.',
    'end.days': 'Geçen gün: {n}',
    'end.tiles': 'Ele geçirilen toprak: {n}',
    'end.battles': 'Kazanılan savaş: {n}',
    'end.newGame': 'Yeni Oyun',

    'toast.attacked.lost': '{e} saldırdı, X:{x} Y:{y} düştü!',
    'toast.attacked.held': '{e} saldırısı X:{x} Y:{y} karesinde püskürtüldü.',
    'toast.attack.won': 'X:{x} Y:{y} ele geçirildi!',
    'toast.attack.lost': 'Saldırı başarısız oldu.',
    'toast.capitalLost': 'Başkent düştü! {n} gün boyunca üretim -%30.',
    'toast.enemyCapital': '{e} başkentini kaybetti.',
    'toast.eliminated': '{e} yok edildi.',
    'toast.starving': 'Yiyecek bitti, nüfus azalıyor!',
    'toast.desert': 'Altın bitti, askerler kaçıyor!',
    'toast.notEnough': 'Yeterli kaynak yok.',
    'toast.update': 'Yeni sürüm hazır. Uygulamayı yeniden aç.',
    'toast.offline': 'Çevrimdışı oynamaya hazır.',

    'tut.1': 'Bu senin başkentin. Bir kareye dokunarak bilgilerini ve yapabileceklerini gör.',
    'tut.2': 'Topraklarına komşu sahipsiz kareleri kaynak harcayarak fethet. Her yeni kare biraz daha pahalıdır.',
    'tut.3': 'Ev nüfusu, nüfus da üretimi artırır. Kışla asker, Kale savunma, Araştırma binası teknoloji sağlar.',
    'tut.4': 'Askeri olan karene dokun, sonra parlayan komşu kareye dokun: kendi karene taşırsın, düşmana saldırırsın.',
    'tut.5': 'Üstteki düğmelerle zamanı durdur veya hızlandır. Yiyecek ve altının eksiye düşmesin. İyi şanslar!',
    'tut.next': 'İleri',
    'tut.skip': 'Geç',
    'tut.done': 'Başla',

    'howto.text': '<p>Wacriguna gerçek zamanlı bir strateji oyunudur. Amacın tüm rakip krallıkları yok etmek ya da başkentlerini ele geçirmek.</p><p><b>Ekonomi:</b> Her kare her gün kaynak üretir. Nüfus arttıkça üretim artar. Herkes yiyecek yer, askerler altın ister.</p><p><b>Savaş:</b> Saldırı gücü = asker × kılıç bonusu. Savunma = (asker + nüfusun %10\'u milis) × (kale + kalkan + arazi bonusu). Orman +%10, dağ +%25 savunma verir.</p><p><b>Başkent:</b> Başkentin düşerse 10 gün üretimin %30 azalır ve başkent en kalabalık karene taşınır.</p><p><b>PC:</b> WASD/oklar kaydırır, tekerlek yakınlaştırır, Boşluk duraklatır, 1-3 hız, Esc menü.<br><b>Mobil:</b> Sürükleyerek kaydır, iki parmakla yakınlaştır.</p>',
    'credits.text': '<p><b>Wacriguna</b> – orijinal Unity oyununun web remake\'i.</p><p>Font: Pixelify Sans (SIL Open Font License).</p><p>Sesler: freesound.org – breviceps, magmisoundtracks ve diğerleri. Ayrıntılar README dosyasında.</p>',
  },

  en: {
    'menu.new': 'New Game',
    'menu.continue': 'Continue',
    'menu.howto': 'How to Play',
    'menu.credits': 'Credits',
    'menu.lang': 'Language: English',
    'menu.install': 'Install App',
    'menu.back': 'Back',

    'setup.title': 'New Game',
    'setup.size': 'Map',
    'setup.enemies': 'Enemies',
    'setup.difficulty': 'Difficulty',
    'setup.detail': 'Terrain Detail',
    'setup.color': 'Flag Color',
    'setup.conquest': 'Land Victory (60%)',
    'setup.start': 'Start',
    'size.0': 'Small', 'size.1': 'Normal', 'size.2': 'Big',
    'diff.0': 'Easy', 'diff.1': 'Normal', 'diff.2': 'Hard',
    'detail.0': 'Broad', 'detail.1': 'Normal', 'detail.2': 'Detailed',
    'on': 'On', 'off': 'Off',

    'res.wood': 'Wood', 'res.stone': 'Stone', 'res.iron': 'Iron', 'res.food': 'Food',
    'res.gold': 'Gold', 'res.research': 'Research', 'res.pop': 'Population', 'res.land': 'Land',
    'res.soldiers': 'Soldiers', 'perDay': '/day',

    'terrain.plain': 'Plain', 'terrain.forest': 'Forest', 'terrain.mountain': 'Mountain', 'terrain.sea': 'Sea',

    'bld.home': 'Home', 'bld.research': 'Research Hall', 'bld.castle': 'Castle', 'bld.barracks': 'Barracks',
    'bld.home.desc': '+5 population capacity',
    'bld.research.desc': '+1.5 research/day',
    'bld.castle.desc': '+15% defense',
    'bld.barracks.desc': 'Trains soldiers, 10 per level',

    'tech.axe': 'Axe', 'tech.pickaxe': 'Pickaxe', 'tech.hoe': 'Hoe', 'tech.sword': 'Sword', 'tech.shield': 'Shield',
    'tech.axe.desc': '+10% wood', 'tech.pickaxe.desc': '+10% stone and iron', 'tech.hoe.desc': '+10% food',
    'tech.sword.desc': '+10% attack', 'tech.shield.desc': '+10% defense',

    'pers.aggressive': 'Aggressive', 'pers.builder': 'Builder', 'pers.expander': 'Expander',

    'date': 'Month {m} · Week {w} · Day {d}',
    'you': 'You',
    'neutral': 'Unclaimed',
    'capital': 'Capital',
    'level': 'Lv.',
    'max': 'MAX',
    'pop': 'Population',
    'soldiers': 'Soldiers',
    'defense': 'Defense',
    'yield': 'Daily yield',
    'owner': 'Owner',

    'act.conquer': 'Conquer',
    'act.upgrade': 'Upgrade',
    'act.build': 'Build',
    'act.train': 'Train',
    'act.disband': 'Disband',
    'act.research': 'Research',
    'act.move': 'Move',
    'act.attack': 'Attack',
    'act.cancel': 'Cancel',
    'act.close': 'Close',
    'act.tech': 'Research',

    'hint.notAdjacent': 'This tile must border your land to be conquered.',
    'hint.enemy': 'To attack, select a neighbouring tile of yours with soldiers, then tap this tile.',
    'hint.sea': 'The sea cannot be settled.',
    'hint.move': 'Tap a highlighted neighbouring tile to move your soldiers or attack.',
    'hint.noBarracks': 'Build Barracks to train soldiers.',

    'move.title': 'Send Soldiers',
    'move.power': 'Power: {a} – {d}',
    'move.win': 'Likely victory',
    'move.lose': 'You will lose',
    'move.amount': 'Amount',

    'research.title': 'Research',
    'research.points': 'Research points: {n}',

    'pause.title': 'Paused',
    'pause.resume': 'Resume',
    'pause.save': 'Save',
    'pause.saved': 'Game saved',
    'pause.music': 'Music',
    'pause.sfx': 'Sound effects',
    'pause.mainMenu': 'Main Menu',

    'end.victory': 'Victory!',
    'end.defeat': 'Defeat',
    'end.victory.text': 'Wacriguna is yours.',
    'end.defeat.text': 'Your kingdom has fallen into history.',
    'end.days': 'Days passed: {n}',
    'end.tiles': 'Land conquered: {n}',
    'end.battles': 'Battles won: {n}',
    'end.newGame': 'New Game',

    'toast.attacked.lost': '{e} attacked, X:{x} Y:{y} has fallen!',
    'toast.attacked.held': '{e} attack repelled at X:{x} Y:{y}.',
    'toast.attack.won': 'X:{x} Y:{y} captured!',
    'toast.attack.lost': 'The attack failed.',
    'toast.capitalLost': 'Capital lost! Production -30% for {n} days.',
    'toast.enemyCapital': '{e} lost its capital.',
    'toast.eliminated': '{e} has been destroyed.',
    'toast.starving': 'Out of food, population is shrinking!',
    'toast.desert': 'Out of gold, soldiers are deserting!',
    'toast.notEnough': 'Not enough resources.',
    'toast.update': 'A new version is ready. Reopen the app.',
    'toast.offline': 'Ready to play offline.',

    'tut.1': 'This is your capital. Tap any tile to see its details and what you can do.',
    'tut.2': 'Conquer unclaimed tiles next to your land by spending resources. Each new tile costs a bit more.',
    'tut.3': 'Homes raise population, and population raises production. Barracks train soldiers, Castles defend, Research Halls unlock tech.',
    'tut.4': 'Tap a tile with soldiers, then tap a highlighted neighbour: your own tile to move, an enemy tile to attack.',
    'tut.5': 'Use the buttons at the top to pause or speed up time. Keep food and gold above zero. Good luck!',
    'tut.next': 'Next',
    'tut.skip': 'Skip',
    'tut.done': 'Play',

    'howto.text': '<p>Wacriguna is a real-time strategy game. Destroy every rival kingdom or capture their capitals.</p><p><b>Economy:</b> Every tile produces resources each day. More population means more production. Everyone eats food and soldiers need gold.</p><p><b>War:</b> Attack = soldiers × sword bonus. Defense = (soldiers + 10% of population as militia) × (castle + shield + terrain bonus). Forest gives +10%, mountain +25% defense.</p><p><b>Capital:</b> If your capital falls, production drops 30% for 10 days and the capital moves to your most populous tile.</p><p><b>PC:</b> WASD/arrows pan, wheel zooms, Space pauses, 1-3 set speed, Esc opens the menu.<br><b>Mobile:</b> Drag to pan, pinch to zoom.</p>',
    'credits.text': '<p><b>Wacriguna</b> – a web remake of the original Unity game.</p><p>Font: Pixelify Sans (SIL Open Font License).</p><p>Sounds: freesound.org – breviceps, magmisoundtracks and others. See the README for details.</p>',
  },
};

const LANG_KEY = 'wacriguna.lang';
let lang = localStorage.getItem(LANG_KEY) || ((navigator.language || '').toLowerCase().startsWith('tr') ? 'tr' : 'en');

export function getLang() { return lang; }

export function setLang(l) {
  lang = l;
  localStorage.setItem(LANG_KEY, l);
  document.documentElement.lang = l;
  applyStatic();
}

export function t(key, params) {
  let s = DICT[lang][key] ?? DICT.en[key] ?? key;
  if (params) for (const k in params) s = s.replaceAll('{' + k + '}', params[k]);
  return s;
}

export function applyStatic(root = document) {
  root.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-html]').forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
}

document.documentElement.lang = lang;
