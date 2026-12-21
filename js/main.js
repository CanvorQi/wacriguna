import * as C from './config.js';
import * as G from './game.js';
import * as UI from './ui.js';
import * as Audio from './audio.js';
import * as Save from './save.js';
import { runAI } from './ai.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { t, setLang, getLang, applyStatic } from './i18n.js';

const canvas = document.getElementById('map');
let renderer, input;
let state = null;
let demo = null;
let demoTimer = 0;
let lastSpeed = 1;
let sliderActive = false;
let installPrompt = null;
let lastWarn = { starving: -99, desert: -99 };

const view = {
  selected: -1, targets: [], hover: -1,
  trainN: 1, disbandN: 1,
  moveFrom: -1, moveTo: -1, moveN: 1,
  modal: null, tut: 0,
  setup: { size: 1, enemies: 3, difficulty: 1, detail: 1, color: 5, conquest: true },
};

// ---------- game flow ----------

function startGame(s) {
  state = s;
  lastWarn = { starving: -99, desert: -99 };
  resetSelection();
  UI.closeModal();
  view.modal = null;
  UI.showScreen('game');
  renderer.resize();
  renderer.cam.zoom = canvas.clientWidth < 700 ? 1.6 : 2.2;
  renderer.centerOn(state, state.countries[G.PLAYER].capital);
  Audio.playMusic('war');
  view.tut = Save.tutorialDone() ? 0 : 1;
  UI.renderTutorial(view.tut);
  refresh();
}

function toMenu() {
  if (state && !state.over) Save.saveGame(state);
  state = null;
  resetSelection();
  UI.closeModal();
  view.modal = null;
  UI.renderTutorial(0);
  UI.showScreen('menu');
  UI.renderMenu(Save.hasSave(), !!installPrompt);
  Audio.playMusic('menu');
}

function newDemo() {
  demo = G.newGame({ size: 1, enemies: 5, difficulty: 2, detail: 1, color: 0, conquest: false });
  demo.countries[G.PLAYER].isPlayer = false;
  demo.countries[G.PLAYER].personality = 'expander';
  demo.countries[G.PLAYER].name = '';
  demo.day = 30;
  renderer.cam.zoom = 1.4;
  renderer.cam.x = 0;
  renderer.cam.y = demo.size * 16;
}

function resetSelection() {
  view.selected = -1;
  view.targets = [];
  view.trainN = 1;
  view.disbandN = 1;
}

function refresh() {
  if (!state) return;
  if (view.selected >= 0) {
    const tile = state.tiles[view.selected];
    view.targets = tile.owner === G.PLAYER ? G.moveTargets(state, view.selected) : [];
  }
  UI.renderHUD(state);
  if (!sliderActive) {
    UI.renderPanel(state, view);
    if (view.modal === 'research') UI.openResearch(state);
  }
}

function paused() {
  return !state || state.over || state.speed === 0 || UI.modalOpen();
}

function tick(dt) {
  if (paused()) return;
  state.dayTimer += dt * C.SPEEDS[state.speed];
  let steps = 0;
  while (state.dayTimer >= C.DAY_SECONDS && steps < 4) {
    state.dayTimer -= C.DAY_SECONDS;
    G.tickDay(state);
    runAI(state);
    G.checkEnd(state);
    steps++;
    if (state.over) break;
  }
  if (!steps) return;
  refresh();
  if (state.over) {
    Save.clearSave();
    view.modal = 'end';
    UI.openEnd(state);
  } else {
    Save.saveGame(state);
  }
}

function tickDemo(dt) {
  demoTimer += dt;
  if (demoTimer < 1.2) return;
  demoTimer = 0;
  G.tickDay(demo);
  runAI(demo);
  if (demo.over || demo.day > 400) newDemo();
}

let prev = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - prev) / 1000);
  prev = now;
  if (state) {
    input.update(dt);
    tick(dt);
  } else if (demo) {
    tickDemo(dt);
    renderer.cam.x = Math.sin(now / 9000) * demo.size * 14;
    renderer.cam.y = demo.size * 16 + Math.cos(now / 11000) * demo.size * 6;
  }
  renderer.draw(state || demo, state ? view : { selected: -1, targets: [], hover: -1 });
  requestAnimationFrame(frame);
}

// ---------- game events ----------

function cname(cid) {
  const c = state.countries[cid];
  return `<b style="color:${c.color}">${G.countryName(c, t)}</b>`;
}

G.onEvent(ev => {
  if (!state) return;
  const tile = i => state.tiles[i];
  switch (ev.type) {
    case 'move':
      if (ev.cid === G.PLAYER) {
        renderer.addArrow(state, ev.from, ev.to, '#ffffff');
        Audio.sfx('walk', 0.5);
      }
      break;
    case 'battle': {
      renderer.addArrow(state, ev.from, ev.to, state.countries[ev.attacker].color);
      renderer.addFlash(ev.to, '#ff3b30');
      const p = { x: tile(ev.to).x, y: tile(ev.to).y, e: cname(ev.attacker) };
      if (ev.attacker === G.PLAYER) {
        Audio.sfx('march', 0.5);
        UI.toast(ev.won ? t('toast.attack.won', p) : t('toast.attack.lost'), ev.to, ev.won ? 'good' : 'bad');
      } else if (ev.defender === G.PLAYER) {
        Audio.sfx('march', 0.35);
        UI.toast(ev.won ? t('toast.attacked.lost', p) : t('toast.attacked.held', p), ev.to, ev.won ? 'bad' : 'good');
      }
      break;
    }
    case 'capitalLost':
      if (ev.cid === G.PLAYER) UI.toast(t('toast.capitalLost', { n: C.CAPITAL_PENALTY_DAYS }), state.countries[G.PLAYER].capital, 'bad');
      else UI.toast(t('toast.enemyCapital', { e: cname(ev.cid) }), -1, 'good');
      break;
    case 'eliminated':
      if (ev.cid !== G.PLAYER) UI.toast(t('toast.eliminated', { e: cname(ev.cid) }), -1, 'good');
      break;
    case 'starving':
    case 'desert':
      if (ev.cid === G.PLAYER && state.day - lastWarn[ev.type] >= 5) {
        lastWarn[ev.type] = state.day;
        UI.toast(t('toast.' + ev.type), -1, 'bad');
      }
      break;
  }
});

// ---------- input ----------

function onTap(idx) {
  if (!state || state.over) return;
  if (idx >= 0 && view.targets.includes(idx)) {
    view.moveFrom = view.selected;
    view.moveTo = idx;
    view.modal = 'move';
    UI.openMove(state, view);
    Audio.sfx('click');
    return;
  }
  if (idx < 0 || idx === view.selected) {
    resetSelection();
  } else {
    view.selected = idx;
    view.trainN = 1;
    view.disbandN = 1;
    Audio.sfx('click', 0.4);
  }
  refresh();
}

function setSpeed(i) {
  if (!state) return;
  if (state.speed > 0) lastSpeed = state.speed;
  state.speed = i;
  UI.renderHUD(state);
}

function onKey(e) {
  if (!state) return;
  if (e.code === 'Space' || e.code === 'KeyT') {
    e.preventDefault();
    setSpeed(state.speed === 0 ? lastSpeed : 0);
  } else if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3') {
    setSpeed(Number(e.code.slice(-1)));
  } else if (e.code === 'Escape') {
    if (UI.modalOpen()) { if (view.modal !== 'end') closeModal(); }
    else if (view.selected >= 0) { resetSelection(); refresh(); }
    else { view.modal = 'pause'; UI.openPause(); }
  }
}

function closeModal() {
  UI.closeModal();
  view.modal = null;
  refresh();
}

function rerenderLanguage() {
  applyStatic();
  if (!state) {
    UI.renderMenu(Save.hasSave(), !!installPrompt);
    UI.renderSetup(view.setup);
    if (view.modal === 'howto') UI.openText('menu.howto', 'howto.text');
    return;
  }
  refresh();
  UI.renderTutorial(view.tut);
  if (view.modal === 'pause') UI.openPause();
}

const actions = {
  'menu-new'() {
    state = null;
    UI.closeModal();
    view.modal = null;
    UI.renderTutorial(0);
    UI.renderSetup(view.setup);
    UI.showScreen('setup');
    Audio.playMusic('menu');
  },
  'menu-continue'() {
    const s = Save.loadGame();
    if (s) startGame(s);
  },
  'menu-back'() { UI.showScreen('menu'); },
  howto() { view.modal = view.modal === 'pause' ? 'pause-howto' : 'howto'; UI.openText('menu.howto', 'howto.text'); },
  credits() { view.modal = 'credits'; UI.openText('menu.credits', 'credits.text'); },
  'lang-toggle'() { setLang(getLang() === 'tr' ? 'en' : 'tr'); rerenderLanguage(); },
  async install() {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice;
    installPrompt = null;
    UI.renderMenu(Save.hasSave(), false);
  },

  'setup-cycle'(field) {
    const s = view.setup;
    if (field === 'conquest') s.conquest = !s.conquest;
    else s[field] = (s[field] + 1) % 3;
    UI.renderSetup(s);
  },
  'setup-color'(i) { view.setup.color = Number(i); UI.renderSetup(view.setup); },
  'setup-start'() {
    Save.clearSave();
    startGame(G.newGame({ ...view.setup }));
  },

  speed(i) { setSpeed(Number(i)); },
  'research-open'() { view.modal = 'research'; UI.openResearch(state); },
  'pause-open'() { view.modal = 'pause'; UI.openPause(); },
  'modal-close'() {
    if (view.modal === 'pause-howto') { view.modal = 'pause'; UI.openPause(); return; }
    closeModal();
  },
  save() { Save.saveGame(state); UI.toast(t('pause.saved'), -1, 'good'); },
  'music-toggle'() { Audio.setSetting('music', !Audio.getSettings().music); UI.openPause(); },
  'sfx-toggle'() { Audio.setSetting('sfx', !Audio.getSettings().sfx); UI.openPause(); },
  'main-menu'() { toMenu(); },

  'panel-close'() { resetSelection(); refresh(); },
  conquer() {
    if (!G.conquer(state, G.PLAYER, view.selected)) UI.toast(t('toast.notEnough'), -1, 'bad');
    refresh();
  },
  upgrade(kind) {
    if (!G.upgrade(state, G.PLAYER, view.selected, kind)) UI.toast(t('toast.notEnough'), -1, 'bad');
    refresh();
  },
  train() {
    if (!G.train(state, G.PLAYER, view.selected, view.trainN)) UI.toast(t('toast.notEnough'), -1, 'bad');
    refresh();
  },
  disband() {
    G.disband(state, G.PLAYER, view.selected, view.disbandN);
    refresh();
  },
  tech(kind) {
    if (!G.research(state, G.PLAYER, kind)) UI.toast(t('toast.notEnough'), -1, 'bad');
    UI.openResearch(state);
    UI.renderHUD(state);
  },
  'move-confirm'() {
    G.send(state, G.PLAYER, view.moveFrom, view.moveTo, view.moveN);
    closeModal();
    if (G.checkEnd(state)) { Save.clearSave(); view.modal = 'end'; UI.openEnd(state); }
  },
  goto(idx) {
    if (!state) return;
    renderer.centerOn(state, Number(idx));
    view.selected = Number(idx);
    refresh();
  },

  'tut-next'() {
    view.tut++;
    if (view.tut > 5) { view.tut = 0; Save.setTutorialDone(); }
    if (view.tut === 2 && state) renderer.centerOn(state, state.countries[G.PLAYER].capital);
    UI.renderTutorial(view.tut);
  },
  'tut-skip'() { view.tut = 0; Save.setTutorialDone(); UI.renderTutorial(0); },
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-action]');
  if (!el || el.disabled) return;
  if (el.blur) el.blur();
  Audio.unlock();
  const fn = actions[el.dataset.action];
  if (!fn) return;
  if (el.dataset.action !== 'goto') Audio.sfx('click', 0.4);
  fn(el.dataset.arg);
});

document.addEventListener('input', e => {
  const bind = e.target.dataset && e.target.dataset.bind;
  if (!bind) return;
  const v = Number(e.target.value);
  if (bind.startsWith('setup.')) view.setup[bind.slice(6)] = v;
  else view[bind] = v;
  UI.updateLive(state, view);
});

document.addEventListener('pointerdown', e => {
  Audio.unlock();
  if (e.target.matches && e.target.matches('input[type=range]')) sliderActive = true;
});
document.addEventListener('pointerup', () => {
  if (sliderActive) { sliderActive = false; refresh(); }
});

document.getElementById('modal').addEventListener('click', e => {
  if (e.target.id === 'modal' && view.modal !== 'end') actions['modal-close']();
});

document.addEventListener('visibilitychange', () => {
  Audio.suspend(document.hidden);
  if (!document.hidden || !state || state.over) return;
  Save.saveGame(state);
  if (!UI.modalOpen()) { view.modal = 'pause'; UI.openPause(); }
});

window.addEventListener('resize', () => renderer && renderer.resize());

window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  installPrompt = e;
  if (!state) UI.renderMenu(Save.hasSave(), true);
});

// ---------- boot ----------

async function boot() {
  await document.fonts.load('16px pixelify').catch(() => {});
  renderer = await createRenderer(canvas);
  input = createInput(canvas, renderer, {
    getState: () => state,
    onTap,
    onHover: i => { view.hover = i; },
    onKey,
  });
  applyStatic();
  newDemo();
  UI.renderMenu(Save.hasSave(), false);
  UI.showScreen('menu');
  Audio.playMusic('menu');
  document.body.classList.add('ready');
  requestAnimationFrame(frame);

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('./sw.js').then(reg => {
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        w && w.addEventListener('statechange', () => {
          if (w.state !== 'installed') return;
          UI.toast(t(hadController ? 'toast.update' : 'toast.offline'), -1, 'good');
        });
      });
    }).catch(() => {});
  }
}

boot();
