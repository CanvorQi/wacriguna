import * as C from './config.js';
import * as G from './game.js';
import { t } from './i18n.js';
import { getSettings } from './audio.js';

const $ = id => document.getElementById(id);

export const ic = name => `<i class="ic ic-${name}"></i>`;

export function fmt(n) {
  n = Math.floor(n);
  if (Math.abs(n) >= 10000) return Math.floor(n / 1000) + 'K';
  if (Math.abs(n) >= 1000) return (n / 1000).toFixed(1) + 'K';
  return String(n);
}

function fmtDelta(n) {
  const v = Math.abs(n) < 10 ? Math.round(n * 10) / 10 : Math.round(n);
  return (v > 0 ? '+' : '') + v;
}

function costHTML(cost, c) {
  return Object.entries(cost)
    .map(([k, v]) => `<span class="cost ${c.res[k] < v ? 'short' : ''}">${ic(k)}${fmt(v)}</span>`)
    .join('');
}

function ownerName(state, owner) {
  if (owner < 0) return t('neutral');
  return G.countryName(state.countries[owner], t);
}

// ---------- HUD ----------

export function renderHUD(state) {
  const me = state.countries[G.PLAYER];
  const inc = me.income;
  const tot = G.countryTotals(state, G.PLAYER);
  const items = C.RESOURCES.map(r => {
    const d = inc[r];
    return `<div class="res" title="${t('res.' + r)}">${ic(r)}<b>${fmt(me.res[r])}</b><small class="${d < 0 ? 'neg' : 'pos'}">${fmtDelta(d)}</small></div>`;
  });
  items.push(`<div class="res" title="${t('res.pop')}">${ic('pop')}<b>${fmt(tot.pop)}</b></div>`);
  items.push(`<div class="res" title="${t('res.soldiers')}">${ic('soldiers')}<b>${fmt(tot.soldiers)}</b></div>`);
  items.push(`<div class="res" title="${t('res.land')}">${ic('land')}<b>${tot.land}</b></div>`);
  if (me.penalty > 0) items.push(`<div class="res penalty" title="${t('toast.capitalLost', { n: me.penalty })}">−30% · ${me.penalty}</div>`);
  $('resources').innerHTML = items.join('');

  const d = state.day;
  $('date').textContent = t('date', { m: Math.floor(d / 28) + 1, w: Math.floor((d % 28) / 7) + 1, d: (d % 7) + 1 });
  document.querySelectorAll('[data-action="speed"]').forEach(b => b.classList.toggle('active', Number(b.dataset.arg) === state.speed));
}

// ---------- tile panel ----------

export function renderPanel(state, view) {
  const panel = $('panel');
  if (view.selected < 0) { panel.hidden = true; return; }
  panel.hidden = false;

  const idx = view.selected;
  const tile = state.tiles[idx];
  const me = state.countries[G.PLAYER];
  const owner = tile.owner >= 0 ? state.countries[tile.owner] : null;
  const mine = tile.owner === G.PLAYER;

  let html = `<header class="panel-head">
    <div><h3>${t('terrain.' + tile.type)} <span class="coord">X:${tile.x} Y:${tile.y}</span></h3>
    <div class="owner">${owner ? `<span class="dot" style="background:${owner.color}"></span>` : ''}${ownerName(state, tile.owner)}
      ${owner && owner.personality ? `<span class="tag">${t('pers.' + owner.personality)}</span>` : ''}
      ${tile.capital ? `<span class="tag gold">${t('capital')}</span>` : ''}</div></div>
    <button class="x" data-action="panel-close" aria-label="${t('act.close')}">✕</button>
  </header>`;

  if (tile.type === 'sea') {
    panel.innerHTML = html + `<p class="hint">${t('hint.sea')}</p>`;
    return;
  }

  const y = G.tileYield(state, tile);
  html += `<div class="stats">
    <div>${ic('pop')}<span>${t('pop')}</span><b>${Math.floor(tile.pop)}/${G.popCap(tile)}</b></div>
    <div>${ic('soldiers')}<span>${t('soldiers')}</span><b>${tile.owner >= 0 ? tile.soldiers : 0}</b></div>
    <div>${ic('shield')}<span>${t('defense')}</span><b>${Math.round(G.defensePower(state, tile))}</b></div>
  </div>
  <div class="yields" title="${t('yield')}">${['wood', 'stone', 'iron', 'food', 'gold', 'research']
    .map(r => `<span>${ic(r)}${fmtDelta(y[r])}</span>`).join('')}</div>`;

  if (tile.owner === -1) {
    if (G.canConquer(state, G.PLAYER, idx)) {
      const cost = G.conquerCostFor(state, G.PLAYER);
      html += `<button class="btn primary wide" data-action="conquer" ${G.canAfford(me, cost) ? '' : 'disabled'}>
        ${t('act.conquer')}<span class="costs">${costHTML(cost, me)}</span></button>`;
    } else {
      html += `<p class="hint">${t('hint.notAdjacent')}</p>`;
    }
  } else if (!mine) {
    html += `<div class="levels">${C.BUILDINGS.map(k => `<span>${ic('bld-' + k)}${tile[k]}</span>`).join('')}</div>`;
    html += `<p class="hint">${t('hint.enemy')}</p>`;
  } else {
    html += '<div class="buildings">';
    for (const k of C.BUILDINGS) {
      const lv = tile[k];
      const maxed = lv >= C.MAX_LEVEL;
      const cost = maxed ? null : C.buildCost(k, lv);
      html += `<div class="bld">
        ${ic('bld-' + k)}
        <div class="bld-info"><b>${t('bld.' + k)}</b> <span class="lv">${t('level')} ${lv}/${C.MAX_LEVEL}</span><small>${t('bld.' + k + '.desc')}</small></div>
        ${maxed ? `<span class="max">${t('max')}</span>` :
          `<button class="btn" data-action="upgrade" data-arg="${k}" ${G.canAfford(me, cost) ? '' : 'disabled'}>
            ${lv ? t('act.upgrade') : t('act.build')}<span class="costs">${costHTML(cost, me)}</span></button>`}
      </div>`;
    }
    html += '</div>';

    const maxT = G.maxTrain(state, G.PLAYER, idx);
    html += '<div class="army">';
    if (tile.barracks <= 0) {
      html += `<p class="hint">${t('hint.noBarracks')}</p>`;
    } else {
      view.trainN = Math.max(1, Math.min(view.trainN, Math.max(1, maxT)));
      html += `<div class="slider-row">
        <input type="range" min="1" max="${Math.max(1, maxT)}" value="${view.trainN}" data-bind="trainN" ${maxT ? '' : 'disabled'}>
        <button class="btn" data-action="train" ${maxT ? '' : 'disabled'}>${t('act.train')} <b data-live="trainN">${view.trainN}</b>
          <span class="costs" data-live="trainCost">${costHTML(C.costOf(C.SOLDIER_COST, view.trainN), me)}</span></button>
      </div>`;
    }
    if (tile.soldiers > 0) {
      view.disbandN = Math.max(1, Math.min(view.disbandN, tile.soldiers));
      html += `<div class="slider-row">
        <input type="range" min="1" max="${tile.soldiers}" value="${view.disbandN}" data-bind="disbandN">
        <button class="btn ghost" data-action="disband">${t('act.disband')} <b data-live="disbandN">${view.disbandN}</b></button>
      </div>`;
      if (view.targets.length) html += `<p class="hint">${t('hint.move')}</p>`;
    }
    html += '</div>';
  }

  panel.innerHTML = html;
}

export function updateLive(state, view) {
  const me = state && state.countries[G.PLAYER];
  document.querySelectorAll('[data-live]').forEach(el => {
    const k = el.dataset.live;
    if (k === 'trainCost') el.innerHTML = costHTML(C.costOf(C.SOLDIER_COST, view.trainN), me);
    else if (k === 'movePower') el.innerHTML = movePowerHTML(state, view);
    else if (k === 'enemies') el.textContent = view.setup.enemies;
    else if (view[k] !== undefined) el.textContent = view[k];
  });
}

// ---------- modals ----------

export function openModal(html, cls = '') {
  $('modal-box').className = 'modal-box ' + cls;
  $('modal-box').innerHTML = html;
  $('modal').hidden = false;
}

export function closeModal() {
  $('modal').hidden = true;
  $('modal-box').innerHTML = '';
}

export function modalOpen() {
  return !$('modal').hidden;
}

function movePowerHTML(state, view) {
  const to = state.tiles[view.moveTo];
  if (to.owner === G.PLAYER) return '';
  const a = G.attackPower(state, G.PLAYER, view.moveN);
  const d = G.defensePower(state, to);
  return `${t('move.power', { a: Math.round(a), d: Math.round(d) })} · <b class="${a > d ? 'pos' : 'neg'}">${a > d ? t('move.win') : t('move.lose')}</b>`;
}

export function openMove(state, view) {
  const from = state.tiles[view.moveFrom], to = state.tiles[view.moveTo];
  const attack = to.owner !== G.PLAYER;
  view.moveN = from.soldiers;
  openModal(`<h2>${t('move.title')}</h2>
    <p class="sub">X:${from.x} Y:${from.y} → X:${to.x} Y:${to.y} · ${ownerName(state, to.owner)}</p>
    <div class="slider-row big">
      <input type="range" min="1" max="${from.soldiers}" value="${view.moveN}" data-bind="moveN">
      <span>${ic('soldiers')}<b data-live="moveN">${view.moveN}</b></span>
    </div>
    <p class="power" data-live="movePower">${movePowerHTML(state, view)}</p>
    <div class="row">
      <button class="btn ghost" data-action="modal-close">${t('act.cancel')}</button>
      <button class="btn ${attack ? 'danger' : 'primary'}" data-action="move-confirm">${attack ? t('act.attack') : t('act.move')}</button>
    </div>`);
}

export function openResearch(state) {
  const me = state.countries[G.PLAYER];
  const rows = C.TECHS.map(k => {
    const lv = me.tech[k];
    const maxed = lv >= C.MAX_LEVEL;
    const cost = maxed ? null : C.techCost(k, lv);
    return `<div class="bld">${ic(k)}
      <div class="bld-info"><b>${t('tech.' + k)}</b> <span class="lv">${t('level')} ${lv}/${C.MAX_LEVEL}</span><small>${t('tech.' + k + '.desc')}</small></div>
      ${maxed ? `<span class="max">${t('max')}</span>` :
        `<button class="btn" data-action="tech" data-arg="${k}" ${G.canAfford(me, cost) ? '' : 'disabled'}>${t('act.research')}<span class="costs">${costHTML(cost, me)}</span></button>`}
    </div>`;
  }).join('');
  openModal(`<h2>${t('research.title')}</h2>
    <p class="sub">${ic('research')} ${t('research.points', { n: fmt(me.res.research) })} <small class="pos">${fmtDelta(me.income.research)}${t('perDay')}</small></p>
    <div class="buildings">${rows}</div>
    <div class="row"><button class="btn" data-action="modal-close">${t('act.close')}</button></div>`, 'research');
}

export function openPause() {
  const s = getSettings();
  openModal(`<h2>${t('pause.title')}</h2>
    <div class="col">
      <button class="btn primary" data-action="modal-close">${t('pause.resume')}</button>
      <button class="btn" data-action="save">${t('pause.save')}</button>
      <button class="btn" data-action="lang-toggle">${t('menu.lang')}</button>
      <button class="btn" data-action="music-toggle">${t('pause.music')}: ${s.music ? t('on') : t('off')}</button>
      <button class="btn" data-action="sfx-toggle">${t('pause.sfx')}: ${s.sfx ? t('on') : t('off')}</button>
      <button class="btn" data-action="howto">${t('menu.howto')}</button>
      <button class="btn ghost" data-action="main-menu">${t('pause.mainMenu')}</button>
    </div>`, 'pause');
}

export function openText(titleKey, textKey) {
  openModal(`<h2>${t(titleKey)}</h2><div class="text">${t(textKey)}</div>
    <div class="row"><button class="btn" data-action="modal-close">${t('act.close')}</button></div>`, 'text');
}

export function openEnd(state) {
  const win = state.over === 'victory';
  openModal(`<h2 class="${win ? 'win' : 'lose'}">${t(win ? 'end.victory' : 'end.defeat')}</h2>
    <p class="sub">${t(win ? 'end.victory.text' : 'end.defeat.text')}</p>
    <ul class="end-stats">
      <li>${t('end.days', { n: state.day })}</li>
      <li>${t('end.tiles', { n: state.stats.tilesConquered })}</li>
      <li>${t('end.battles', { n: state.stats.battlesWon })}</li>
    </ul>
    <div class="row">
      <button class="btn ghost" data-action="main-menu">${t('pause.mainMenu')}</button>
      <button class="btn primary" data-action="menu-new">${t('end.newGame')}</button>
    </div>`, 'end');
}

// ---------- screens ----------

export function renderMenu(hasSave, canInstall) {
  $('menu-buttons').innerHTML = `
    ${hasSave ? `<button class="btn primary" data-action="menu-continue">${t('menu.continue')}</button>` : ''}
    <button class="btn ${hasSave ? '' : 'primary'}" data-action="menu-new">${t('menu.new')}</button>
    <button class="btn" data-action="howto">${t('menu.howto')}</button>
    <button class="btn" data-action="lang-toggle">${t('menu.lang')}</button>
    ${canInstall ? `<button class="btn" data-action="install">${t('menu.install')}</button>` : ''}
    <button class="btn ghost" data-action="credits">${t('menu.credits')}</button>`;
}

export function renderSetup(setup) {
  const cycle = (field, label, value) => `<div class="opt"><span>${t(label)}</span>
    <button class="btn" data-action="setup-cycle" data-arg="${field}">‹ ${value} ›</button></div>`;
  $('setup-body').innerHTML = `
    ${cycle('size', 'setup.size', t('size.' + setup.size))}
    <div class="opt"><span>${t('setup.enemies')}</span>
      <div class="slider-row"><input type="range" min="1" max="6" value="${setup.enemies}" data-bind="setup.enemies"><b data-live="enemies">${setup.enemies}</b></div></div>
    ${cycle('difficulty', 'setup.difficulty', t('diff.' + setup.difficulty))}
    ${cycle('detail', 'setup.detail', t('detail.' + setup.detail))}
    ${cycle('conquest', 'setup.conquest', setup.conquest ? t('on') : t('off'))}
    <div class="opt"><span>${t('setup.color')}</span><div class="swatches">
      ${C.COUNTRY_COLORS.map((c, i) => `<button class="swatch ${i === setup.color ? 'active' : ''}" style="background:${c}" data-action="setup-color" data-arg="${i}" aria-label="${c}"></button>`).join('')}
    </div></div>`;
}

export function showScreen(name) {
  for (const id of ['screen-menu', 'screen-setup']) $(id).hidden = id !== 'screen-' + name;
  $('hud').hidden = name !== 'game';
}

// ---------- toasts & tutorial ----------

export function toast(msg, idx = -1, kind = '') {
  const box = $('toasts');
  const el = document.createElement('button');
  el.className = 'toast ' + kind;
  el.innerHTML = msg;
  if (idx >= 0) { el.dataset.action = 'goto'; el.dataset.arg = idx; }
  box.prepend(el);
  while (box.children.length > 4) box.lastChild.remove();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, 4500);
}

export function renderTutorial(step) {
  const el = $('tutorial');
  if (step < 1 || step > 5) { el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = `<p>${t('tut.' + step)}</p><div class="row">
    <span class="steps">${step}/5</span>
    ${step < 5 ? `<button class="btn ghost" data-action="tut-skip">${t('tut.skip')}</button>` : ''}
    <button class="btn primary" data-action="tut-next">${step < 5 ? t('tut.next') : t('tut.done')}</button></div>`;
}
