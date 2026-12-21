const SETTINGS_KEY = 'wacriguna.audio';
const settings = Object.assign({ music: true, sfx: true }, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}'));

const tracks = {
  menu: new Audio('assets/audio/menu.mp3'),
  war: new Audio('assets/audio/war.mp3'),
};
for (const a of Object.values(tracks)) { a.loop = true; a.volume = 0.45; a.preload = 'none'; }

const SFX = { click: 'assets/audio/click.wav', march: 'assets/audio/march.wav', walk: 'assets/audio/walk.wav' };
const sfxPool = {};
for (const k in SFX) { sfxPool[k] = new Audio(SFX[k]); sfxPool[k].preload = 'auto'; }

let current = null;
let unlocked = false;

export function unlock() {
  if (unlocked) return;
  unlocked = true;
  if (current && settings.music) tracks[current].play().catch(() => {});
}

export function playMusic(name) {
  if (current === name) return;
  if (current) tracks[current].pause();
  current = name;
  if (!name) return;
  tracks[name].currentTime = 0;
  if (settings.music && unlocked) tracks[name].play().catch(() => {});
}

export function sfx(name, volume = 0.6) {
  if (!settings.sfx || !unlocked) return;
  const a = sfxPool[name].cloneNode();
  a.volume = volume;
  a.play().catch(() => {});
}

export function getSettings() { return { ...settings }; }

export function setSetting(key, value) {
  settings[key] = value;
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  if (key === 'music' && current) {
    if (value && unlocked) tracks[current].play().catch(() => {});
    else tracks[current].pause();
  }
}

export function suspend(paused) {
  if (!current) return;
  if (paused) tracks[current].pause();
  else if (settings.music && unlocked) tracks[current].play().catch(() => {});
}
