import { escapeText as esc, portrait, renderBoard, refreshBoard } from './board.js';
import { nameKey, validName, cleanName, duel } from './league.js';
import { league, sync, syncMessage, queueResult, queueProfile, watchLeague } from './sync.js';
import { newGame, validGame, validScore, completedRounds, isComplete, totals, ranking, extremes, nextCell, firstEmpty } from './model.js';
const $ = s => document.querySelector(s);
const app = $('#app');
const KEY = 'beverbende.v1';
const colors = ['#ffe245', '#94dced', '#f9b47d', '#c2dda0', '#d7c1eb', '#f3b5c2'];
let state = { version: 1, view: 'setup', shared: true, count: 2, names: ['', '', '', '', '', ''], game: null };
let storageOK = true;
try {
  const saved = JSON.parse(localStorage.getItem(KEY));
  if (saved?.version === 1) {
    state.shared = saved.shared !== false;
    if (Number.isInteger(saved.count) && saved.count >= 2 && saved.count <= 6) state.count = saved.count;
    if (Array.isArray(saved.names) && saved.names.length === 6 && saved.names.every(n => typeof n === 'string' && n.length <= 24)) state.names = saved.names;
    if (validGame(saved.game)) { state.game = saved.game; state.view = ['setup', 'game', 'results'].includes(saved.view) ? saved.view : 'game'; }
    if (state.view === 'results' && !isComplete(state.game)) state.view = 'game';
  }
} catch { storageOK = false; }
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); storageOK = true; } catch { storageOK = false; }
  updateStatus();
}
function updateStatus() {
  $('#sync-status').textContent = syncMessage();
  $('#save-status').textContent = storageOK ? (state.game && !onBoard() ? 'Spel bewaard op dit toestel' : '') : 'Opslaan lukt niet. Houd de app open om je spel te behouden.';
  $('#save-status').classList.toggle('storage-warning', !storageOK);
}
const avatar = (p, text = p + 1) => `<span class="avatar" style="--player-color:${colors[p]}">${esc(text)}</span>`;
function navigate(view) { state.view = view; save(); render(); window.scrollTo({ top: 0, behavior: 'instant' }); }
function onBoard() { return location.hash === '#ranglijst'; }
function render() {
  $('#league-tab').setAttribute('aria-current', onBoard() ? 'page' : 'false');
  $('#play-tab').setAttribute('aria-current', onBoard() ? 'false' : 'page');
  document.title = onBoard() ? 'Beverbende · Ranglijst' : 'Beverbende · Spelen';
  if (onBoard()) {
    renderBoard();
    updateStatus();
    return;
  }
  if (state.view === 'setup') renderSetup();
  else if (state.view === 'results' && state.game && isComplete(state.game)) renderResults();
  else if (state.game) renderGame();
  else { state.view = 'setup'; renderSetup(); }
  updateStatus();
}
function showProfiles() {
  const choices = $('#choices');
  if (!choices) return;
  const { people, board } = league();
  const names = state.names.slice(0, state.count).map(nameKey);
  choices.innerHTML = board.map(p => `
    <button type="button" class="quick-profile" data-key="${esc(p.key)}" aria-pressed="${names.includes(p.key)}">
      ${portrait(p)}${esc(p.name)}
    </button>`).join('');
  choices.onclick = event => {
    const key = event.target.closest('button')?.dataset.key;
    if (!key) return;
    const inputs = [...app.querySelectorAll('[data-player]')];
    const used = names.indexOf(key);
    const empty = names.indexOf('');
    const index = used >= 0 ? used : empty >= 0 ? empty : selectedSlot;
    state.names[index] = used >= 0 ? '' : people.get(key).name;
    inputs[index].value = state.names[index];
    selectedSlot = (index + 1) % state.count;
    save();
    showProfiles();
  };
}

let selectedSlot = 0;
function startGame(names, shared) {
  const game = newGame(names);
  state.names.splice(0, names.length, ...names);
  state.count = names.length;
  state.shared = shared;
  if (shared) {
    game.id = crypto.randomUUID();
    game.owner = crypto.randomUUID();
    game.revision = 0;
    names.forEach(queueProfile);
  }
  state.game = game;
  navigate('game');
}

function renderSetup() {
  selectedSlot = 0;
  const resume = state.game ? `<button type="button" class="button resume-button" id="resume">
    ${isComplete(state.game) ? 'Bekijk vorige uitslag' : 'Verder spelen'} · ${state.game.names.map(esc).join(' &amp; ')}
  </button>` : '';
  const countButtons = [2,3,4,5,6].map(n => `
    <button type="button" class="count-button" data-count="${n}" aria-label="${n} spelers" aria-pressed="${state.count === n}">${n}</button>`);
  const fields = state.names.slice(0, state.count).map((name, p) => `
    <label class="player-field">${avatar(p)}
      <input name="player-${p}" data-player="${p}" aria-label="Naam speler ${p+1}" placeholder="Speler ${p+1}"
        value="${esc(name)}" maxlength="24" required autocomplete="off" enterkeyhint="${p === state.count-1 ? 'go' : 'next'}">
    </label>`);
  app.innerHTML = `<div class="setup-layout">
    <section class="intro" aria-label="Beverbende scorebord">
      <h1 class="logo-title">BEVERBENDE</h1>
      <p class="intro-tagline">6 rondes · laagste score wint</p>
      <img class="scene" src="./assets/beavers.svg" alt="">
    </section>
    <form class="card setup-card" id="setup-form">
      <h2>Nieuw spel</h2>${resume}
      <span class="field-label" id="count-label">Aantal spelers</span>
      <div class="player-count" role="group" aria-labelledby="count-label">${countButtons.join('')}</div>
      <span class="field-label">Kies een profiel of vul een naam in</span>
      <div id="choices"></div>
      <div class="players">${fields.join('')}</div>
      <label class="share-choice"><input type="checkbox" id="share" ${state.shared ? 'checked' : ''}>Meetellen voor de ranglijst</label>
      <p id="share-note"></p>
      <p class="error" id="form-error" role="alert" hidden></p>
      <button class="button primary start-button" type="submit"><span class="play-icon">▶</span> Play</button>
    </form>
  </div>`;
  showProfiles();
  function note() {
    $('#share-note').textContent = state.shared
      ? 'Namen en uitslagen zijn zichtbaar voor iedereen met de link.'
      : 'Alleen op dit toestel. Dit spel telt niet mee.';
  }
  note();
  $('#share').onchange = e => { state.shared = e.target.checked; note(); save(); };
  app.querySelectorAll('[data-count]').forEach(button => {
    button.onclick = () => {
      state.count = Number(button.dataset.count);
      save();
      renderSetup();
      app.querySelector(`[data-count="${state.count}"]`).focus({ preventScroll: true });
    };
  });
  app.querySelectorAll('[data-player]').forEach(input => {
    const index = Number(input.dataset.player);
    input.onfocus = () => { selectedSlot = index; };
    input.oninput = () => {
      state.names[index] = input.value;
      save();
      showProfiles();
    };
    input.onkeydown = e => {
      if (e.key === 'Enter' && index < state.count - 1) {
        e.preventDefault();
        app.querySelector(`[data-player="${index+1}"]`).focus();
      }
    };
  });
  if ($('#resume')) $('#resume').onclick = () => navigate(isComplete(state.game) ? 'results' : 'game');
  $('#setup-form').onsubmit = e => {
    e.preventDefault();
    const { people } = league();
    const names = state.names.slice(0, state.count).map(cleanName);
    const keys = names.map(nameKey);
    if (!names.every(validName) || new Set(keys).size !== names.length) {
      $('#form-error').textContent = 'Kies voor elke speler een andere naam.';
      $('#form-error').hidden = false;
      return;
    }
    startGame(names.map((name,i) => people.get(keys[i])?.name ?? name), state.shared);
  };
}

function resultDetails() {
  const block = $('#match-details');
  if (!block) return;
  const game = state.game;
  if (!game.id) {
    block.textContent = 'Lokaal spel · telt niet mee voor de ranglijst';
    return;
  }
  const { games, people } = league();
  const result = games.find(match => match.id === game.id);
  if (!result) return;
  const details = result.players.map((key, index) => {
    const player = people.get(key);
    const change = result.changes[index];
    return `<span>${esc(player.name)} <b>${change >= 0 ? '+' : ''}${change} Elo</b></span>`;
  });
  if (result.players.length === 2) {
    const [a,b] = result.players;
    const { wins, losses } = duel(games, a, b);
    details.unshift(`<strong>${esc(people.get(a).name)} ${wins} – ${losses} ${esc(people.get(b).name)}</strong>`);
  }
  block.innerHTML = details.join('');
}

function renderGame() {
  const g = state.game, done = completedRounds(g), final = isComplete(g), sums = totals(g), next = firstEmpty(g);
  app.innerHTML = `<section><div class="page-heading"><div><p class="eyebrow">${g.names.length} spelers · 6 rondes</p><h1>Scorebord</h1><p>${g.id ? 'Telt mee voor de ranglijst' : 'Lokaal spel'}</p></div><button class="button secondary" id="new-game">Nieuw spel</button></div><div class="card game-card"><div class="game-status"><strong>${final ? 'Alle scores zijn binnen!' : `${done} van 6 rondes klaar`}</strong><div class="round-dots" aria-label="${done} van 6 rondes volledig ingevuld">${g.scores.map((row,r) => `<span class="round-dot ${row.every(s => s !== null) ? 'done' : next?.r === r ? 'current' : ''}" aria-hidden="true">${row.every(s => s !== null) ? '✓' : r + 1}</span>`).join('')}</div></div>${g.names.length > 3 ? '<p class="scroll-note">Schuif de tabel opzij om alle spelers te zien.</p>' : ''}<div class="table-scroll"><table style="min-width:${66 + g.names.length * 82}px"><caption class="sr-only">Scores per speler voor zes rondes. De laagste totaalscore wint.</caption><thead><tr><th scope="col">RONDE</th>${g.names.map((n,p) => `<th scope="col">${avatar(p)}${esc(n)}</th>`).join('')}</tr></thead><tbody>${g.scores.map((row,r) => `<tr><th scope="row">Ronde ${r+1}</th>${row.map((s,p) => `<td><button class="score-cell ${s === null ? 'empty' : 'filled'} ${next?.r === r && next?.p === p ? 'next' : ''}" data-r="${r}" data-p="${p}" aria-label="${esc(g.names[p])}, ronde ${r+1}, ${s === null ? 'score invullen' : `${s} punten, wijzigen`}">${s === null ? '+' : s}</button></td>`).join('')}</tr>`).join('')}</tbody><tfoot class="${final ? 'final' : ''}"><tr><th scope="row">Totaal<small>${final ? 'FINAAL' : 'TUSSENSTAND'}</small></th>${sums.map(s => `<td><strong>${s}</strong><small>${final ? 'FINAAL' : 'VOORLOPIG'}</small></td>`).join('')}</tr></tfoot></table></div></div><div class="game-bottom"><p>${final ? 'De laagste score wint. Bij gelijkspel deel je de plaats.' : 'Foutje gemaakt? Tik op een score om die te wijzigen.'}</p><button class="button primary" id="game-action">${final ? 'Bekijk resultaten' : 'Vul scores in'}</button></div></section>`;
  app.querySelectorAll('[data-r]').forEach(b => b.addEventListener('click', () => openScore(Number(b.dataset.r), Number(b.dataset.p))));
  $('#game-action').addEventListener('click', () => final ? navigate('results') : openScore(next.r, next.p));
  $('#new-game').onclick = () => navigate('setup');
}
function highlight(title, entries, kind) {
  const entry = c => `${esc(c.name)} · ronde ${c.r + 1}`;
  return `<section class="card highlight ${kind}"><div class="highlight-top"><h2>${title}</h2><span class="highlight-score">${entries[0].score}</span></div><p>${entry(entries[0])}${entries.length > 1 ? ` · +${entries.length - 1} gedeeld` : ''}</p>${entries.length > 1 ? `<details><summary>Alle gedeelde rondes</summary><ul>${entries.map(c => `<li>${entry(c)}</li>`).join('')}</ul></details>` : ''}</section>`;
}
function renderResults() {
  const g = state.game, ranks = ranking(g), winners = ranks.filter(p => p.rank === 1), stats = extremes(g);
  app.innerHTML = `<section><div class="card results-banner"><div><p class="eyebrow">Alle 6 rondes gespeeld</p><h1>${winners.length > 1 ? 'Samen op kop!' : 'Bevergoed gespeeld,'}<br><span class="winner-name">${winners.map(p => esc(p.name)).join(' & ')}${winners.length === 1 ? '!' : ''}</span></h1><p>${winners.length > 1 ? 'Gedeelde winst' : 'De winnaar'} met ${ranks[0].score} punten.</p></div><img src="./assets/beavers.svg" alt="Feestende bevers"></div><div class="results-grid"><section class="card ranking-card"><div class="section-heading"><h2>De eindstand</h2><span class="pill">Laagste wint</span></div>${ranks.map(p => `<div class="rank-row ${p.rank === 1 ? 'winner' : ''}"><span class="rank-number" aria-label="Plaats ${p.rank}">${p.rank === 1 ? '♛' : p.rank + '.'}</span>${avatar(p.p)}<span class="rank-name">${esc(p.name)}</span><span class="rank-score">${p.score}<small>punten</small></span></div>`).join('')}</section><div class="highlights">${highlight('Beste individuele ronde', stats.best, 'best')}${highlight('Slechtste individuele ronde', stats.worst, 'worst')}</div></div><div id="match-details"></div><div class="results-actions"><button class="button secondary" id="back-scores">Bekijk scorebord</button><button class="button primary" id="play-again">Nog een potje</button></div></section>`;
  $('#back-scores').addEventListener('click', () => navigate('game'));
  $('#play-again').onclick = () => startGame(g.names, Boolean(g.id));
  resultDetails();
}
let active = null, buffer = '', replace = true;
const scoreDialog = $('#score-dialog');
function openScore(r, p) {
  active = { r, p }; buffer = state.game.scores[r][p]?.toString() ?? ''; replace = true;
  $('#score-round').textContent = `Ronde ${r+1} · speler ${p+1} van ${state.game.names.length}`;
  $('#score-title').textContent = state.game.names[p];
  updateDisplay();
  if (!scoreDialog.open) scoreDialog.showModal();
  scoreDialog.focus({ preventScroll: true });
}
function updateDisplay() {
  $('#score-value').textContent = buffer || '—';
  $('#score-value').classList.toggle('blank', !buffer);
  const ready = /^-?\d+$/.test(buffer) && validScore(Number(buffer));
  $('#score-enter').disabled = !ready;
  if (!active) return;
  const { r, p } = active;
  const remaining = state.game.scores.flat().filter(v => v === null).length;
  const finishing = (state.game.scores[r][p] === null && remaining === 1) || (isComplete(state.game) && r === 5 && p === state.game.names.length - 1);
  $('#score-enter').innerHTML = `${finishing ? 'Bekijk resultaten' : p === state.game.names.length - 1 ? (r === 5 ? 'Verder' : 'Volgende ronde') : 'Volgende speler'} <span>↵</span>`;
}
function key(k) {
  if (k === 'back') { buffer = buffer.slice(0, -1); replace = false; }
  else if (k === 'sign') { buffer = buffer.startsWith('-') ? buffer.slice(1) : '-' + buffer; replace = false; }
  else if (/^\d$/.test(k)) {
    if (replace) { buffer = ''; replace = false; }
    if (buffer.replace('-', '').length >= 4) return;
    if (buffer === '0') buffer = '';
    if (buffer === '-0') buffer = '-';
    buffer += k;
  }
  updateDisplay();
}
function saveScore(value) {
  const { r, p } = active;
  const game = state.game;
  if (game.scores[r][p] === value) return;
  const wasComplete = isComplete(game);
  game.scores[r][p] = value;
  if (game.id && (wasComplete || isComplete(game))) {
    game.revision++;
    queueResult(game);
  }
  save();
}

function commitScore() {
  if (!active || !/^-?\d+$/.test(buffer) || !validScore(Number(buffer))) return;
  const {r,p} = active;
  const wasComplete = isComplete(state.game);
  saveScore(Number(buffer));
  if (isComplete(state.game) && (!wasComplete || (r === 5 && p === state.game.names.length-1))) { scoreDialog.close(); navigate('results'); return; }
  const next = nextCell(state.game, r, p);
  renderGame();
  if (next) openScore(next.r, next.p); else scoreDialog.close();
}
$('#score-enter').addEventListener('click', commitScore);
$('.keypad').addEventListener('click', e => { const b = e.target.closest('[data-key]'); if (b) key(b.dataset.key); });
$('#clear-score').addEventListener('click', () => { if (!active) return; saveScore(null); scoreDialog.close(); renderGame(); });
scoreDialog.addEventListener('keydown', e => {
  if (/^\d$/.test(e.key)) { e.preventDefault(); key(e.key); }
  else if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); key('back'); }
  else if (e.key === '-' || e.key === '+') { e.preventDefault(); key('sign'); }
  else if (e.key === 'Enter') { e.preventDefault(); commitScore(); }
});
scoreDialog.addEventListener('close', () => {
  if (state.view === 'game' && active) app.querySelector(`[data-r="${active.r}"][data-p="${active.p}"]`)?.focus({ preventScroll: true });
});
$('#help-button').addEventListener('click', () => $('#help-dialog').showModal());
$('#home-link').onclick = e => {
  e.preventDefault();
  history.replaceState(null, '', '#spelen');
  navigate('setup');
};
window.addEventListener('hashchange', () => {
  document.querySelectorAll('dialog[open]').forEach(dialog => dialog.close());
  render();
  window.scrollTo(0, 0);
  sync();
});
watchLeague(changed => {
  updateStatus();
  if (!changed) return;
  if (onBoard() && $('#rankings')) refreshBoard();
  if (!onBoard() && state.view === 'setup') showProfiles();
  if (!onBoard() && state.view === 'results') resultDetails();
});
document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => document.getElementById(b.dataset.close).close()));
render();
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).then(() => {
    $('#offline-status').textContent = '✓ Klaar voor offlinegebruik. Je kunt ook zonder internet spelen.';
  }).catch(() => { $('#offline-status').textContent = 'Offlinegebruik is nog niet beschikbaar. Open de app opnieuw met internet.'; });
} else $('#offline-status').textContent = 'Deze browser ondersteunt offlinegebruik niet.';
