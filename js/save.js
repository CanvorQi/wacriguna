const SAVE_KEY = 'wacriguna.save.v1';
const TUTORIAL_KEY = 'wacriguna.tutorial';

export function saveGame(state) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const state = JSON.parse(raw);
    return state && state.v === 1 && !state.over ? state : null;
  } catch {
    return null;
  }
}

export function hasSave() {
  return loadGame() !== null;
}

export function clearSave() {
  localStorage.removeItem(SAVE_KEY);
}

export function tutorialDone() {
  return localStorage.getItem(TUTORIAL_KEY) === '1';
}

export function setTutorialDone() {
  localStorage.setItem(TUTORIAL_KEY, '1');
}
