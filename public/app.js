import { newGame, validGame, validScore, completedRounds, isComplete, totals, ranking, extremes, nextCell, firstEmpty } from './model.js';
const $ = s => document.querySelector(s);
const app = $('#app');
const KEY = 'beverbende.v1';
const colors = ['#ffe245', '#94dced', '#f9b47d', '#c2dda0', '#d7c1eb', '#f3b5c2'];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let state = { version: 1, view: 'setup', count: 3, names: ['', '', '', '', '', ''], game: null };
let storageOK = true;
try {
  const saved = JSON.parse(localStorage.getItem(KEY));
  if (saved?.version === 1) {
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
  $('#save-status').textContent = storageOK ? (state.game ? '✓ Spel bewaard op dit toestel' : 'Jouw bende. Jouw scorebord.') : 'Opslaan lukt niet. Houd de app open om je spel te behouden.';
  $('#save-status').classList.toggle('storage-warning', !storageOK);
}
const avatar = (p, text = p + 1) => `<span class="avatar" style="--player-color:${colors[p]}">${esc(text)}</span>`;
function navigate(view) { state.view = view; save(); render(); window.scrollTo({ top: 0, behavior: 'instant' }); }
function render() {
  if (state.view === 'setup') renderSetup();
  else if (state.view === 'results' && state.game && isComplete(state.game)) renderResults();
  else if (state.game) renderGame();
  else { state.view = 'setup'; renderSetup(); }
  updateStatus();
}
function renderSetup() {
  app.innerHTML = `<div class="setup-layout"><section class="intro" aria-label="Beverbende scorebord"><p class="eyebrow">Kleine bevers. Grote plannen.</p><h1 class="logo-title">BEVERBENDE</h1><p class="intro-tagline">Zes rondes.<br>Eén gezellige bende.</p><img class="scene" src="./assets/beavers.svg" alt="Twee vrolijke oranje bevers in een groen landschap"><span class="intro-note">Wie scoort het minst?</span></section><form class="card setup-card" id="setup-form"><div class="section-heading"><div><h1>Verzamel je bende.</h1><p>Geef iedereen een plek aan tafel.</p></div><span class="pill">6 rondes</span></div>${state.game ? '<button type="button" class="button resume-button" id="resume">Hervat je scorebord</button>' : ''}<label class="field-label" id="count-label">Hoeveel spelers doen mee?</label><div class="player-count" role="group" aria-labelledby="count-label">${[2,3,4,5,6].map(n => `<button type="button" class="count-button" data-count="${n}" aria-label="${n} spelers" aria-pressed="${state.count === n}">${n}</button>`).join('')}</div><span class="field-label">Wie speelt er mee?</span><div class="players">${Array.from({length:state.count}, (_,p) => `<label class="player-field">${avatar(p)}<span class="sr-only">Naam speler ${p + 1}</span><input name="player-${p}" data-player="${p}" aria-label="Naam speler ${p + 1}" placeholder="Speler ${p + 1}" value="${esc(state.names[p])}" maxlength="24" required autocomplete="off" enterkeyhint="${p === state.count - 1 ? 'go' : 'next'}"></label>`).join('')}</div><p class="error" id="form-error" role="alert" hidden></p><button class="button primary start-button" type="submit"><span class="play-icon">▶</span> Play · start het spel</button><p class="form-note">De laagste score wint. Veel beverplezier!</p></form></div>`;
  app.querySelectorAll('[data-count]').forEach(b => b.addEventListener('click', () => { state.count = Number(b.dataset.count); save(); renderSetup(); app.querySelector(`[data-count="${state.count}"]`).focus(); }));
  app.querySelectorAll('[data-player]').forEach(input => {
    input.addEventListener('input', () => { state.names[Number(input.dataset.player)] = input.value; save(); });
    input.addEventListener('keydown', e => { if (e.key === 'Enter' && Number(input.dataset.player) < state.count - 1) { e.preventDefault(); app.querySelector(`[data-player="${Number(input.dataset.player) + 1}"]`).focus(); } });
  });
  $('#resume')?.addEventListener('click', () => navigate(isComplete(state.game) ? 'results' : 'game'));
  $('#setup-form').addEventListener('submit', e => {
    e.preventDefault();
    const names = state.names.slice(0, state.count).map(n => n.trim());
    if (names.some(n => !n)) { $('#form-error').textContent = 'Geef elke speler een naam.'; $('#form-error').hidden = false; return; }
    if (new Set(names.map(n => n.toLocaleLowerCase('nl'))).size !== names.length) { $('#form-error').textContent = 'Kies verschillende namen, zodat je iedereen herkent.'; $('#form-error').hidden = false; return; }
    if (state.game && !window.confirm('Je huidige scorebord vervangen door dit nieuwe spel?')) return;
    state.game = newGame(names); navigate('game');
  });
}
function renderGame() {
  const g = state.game, done = completedRounds(g), final = isComplete(g), sums = totals(g), next = firstEmpty(g);
  app.innerHTML = `<section><div class="page-heading"><div><p class="eyebrow">${g.names.length} spelers · 6 rondes</p><h1>Laat die bevers maar komen.</h1><p>Tik op een vakje en vul de score in.</p></div><button class="button secondary" id="new-game">Nieuw spel</button></div><div class="card game-card"><div class="game-status"><strong>${final ? 'Alle scores zijn binnen!' : `${done} van 6 rondes klaar`}</strong><div class="round-dots" aria-label="${done} van 6 rondes volledig ingevuld">${g.scores.map((row,r) => `<span class="round-dot ${row.every(s => s !== null) ? 'done' : next?.r === r ? 'current' : ''}" aria-hidden="true">${row.every(s => s !== null) ? '✓' : r + 1}</span>`).join('')}</div></div>${g.names.length > 3 ? '<p class="scroll-note">Schuif de tabel opzij om alle spelers te zien.</p>' : ''}<div class="table-scroll"><table style="min-width:${66 + g.names.length * 82}px"><caption class="sr-only">Scores per speler voor zes rondes. De laagste totaalscore wint.</caption><thead><tr><th scope="col">RONDE</th>${g.names.map((n,p) => `<th scope="col">${avatar(p)}${esc(n)}</th>`).join('')}</tr></thead><tbody>${g.scores.map((row,r) => `<tr><th scope="row">Ronde ${r+1}</th>${row.map((s,p) => `<td><button class="score-cell ${s === null ? 'empty' : 'filled'} ${next?.r === r && next?.p === p ? 'next' : ''}" data-r="${r}" data-p="${p}" aria-label="${esc(g.names[p])}, ronde ${r+1}, ${s === null ? 'score invullen' : `${s} punten, wijzigen`}">${s === null ? '+' : s}</button></td>`).join('')}</tr>`).join('')}</tbody><tfoot class="${final ? 'final' : ''}"><tr><th scope="row">Totaal<small>${final ? 'FINAAL' : 'TUSSENSTAND'}</small></th>${sums.map(s => `<td><strong>${s}</strong><small>${final ? 'FINAAL' : 'VOORLOPIG'}</small></td>`).join('')}</tr></tfoot></table></div></div><div class="game-bottom"><p>${final ? 'De laagste score wint. Bij gelijkspel deel je de plaats.' : 'Foutje gemaakt? Tik op een score om die te wijzigen.'}</p><button class="button primary" id="game-action">${final ? 'Bekijk resultaten' : 'Vul scores in'}</button></div></section>`;
  app.querySelectorAll('[data-r]').forEach(b => b.addEventListener('click', () => openScore(Number(b.dataset.r), Number(b.dataset.p))));
  $('#game-action').addEventListener('click', () => final ? navigate('results') : openScore(next.r, next.p));
  $('#new-game').addEventListener('click', () => $('#reset-dialog').showModal());
}
function highlight(title, entries, kind) {
  const entry = c => `${esc(c.name)} · ronde ${c.r + 1}`;
  return `<section class="card highlight ${kind}"><div class="highlight-top"><h2>${title}</h2><span class="highlight-score">${entries[0].score}</span></div><p>${entry(entries[0])}${entries.length > 1 ? ` · +${entries.length - 1} gedeeld` : ''}</p>${entries.length > 1 ? `<details><summary>Alle gedeelde rondes</summary><ul>${entries.map(c => `<li>${entry(c)}</li>`).join('')}</ul></details>` : ''}</section>`;
}
function renderResults() {
  const g = state.game, ranks = ranking(g), winners = ranks.filter(p => p.rank === 1), stats = extremes(g);
  app.innerHTML = `<section><div class="card results-banner"><div><p class="eyebrow">Alle 6 rondes gespeeld</p><h1>${winners.length > 1 ? 'Samen op kop!' : 'Bevergoed gespeeld,'}<br><span class="winner-name">${winners.map(p => esc(p.name)).join(' & ')}${winners.length === 1 ? '!' : ''}</span></h1><p>${winners.length > 1 ? 'Gedeelde winst' : 'De winnaar'} met ${ranks[0].score} punten.</p></div><img src="./assets/beavers.svg" alt="Feestende bevers"></div><div class="results-grid"><section class="card ranking-card"><div class="section-heading"><h2>De eindstand</h2><span class="pill">Laagste wint</span></div>${ranks.map(p => `<div class="rank-row ${p.rank === 1 ? 'winner' : ''}"><span class="rank-number" aria-label="Plaats ${p.rank}">${p.rank === 1 ? '♛' : p.rank + '.'}</span>${avatar(p.p)}<span class="rank-name">${esc(p.name)}</span><span class="rank-score">${p.score}<small>punten</small></span></div>`).join('')}</section><div class="highlights">${highlight('Beste individuele ronde', stats.best, 'best')}${highlight('Slechtste individuele ronde', stats.worst, 'worst')}</div></div><div class="results-actions"><button class="button secondary" id="back-scores">Bekijk scorebord</button><button class="button primary" id="play-again">Nog een potje</button></div></section>`;
  $('#back-scores').addEventListener('click', () => navigate('game'));
  $('#play-again').addEventListener('click', () => $('#reset-dialog').showModal());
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
function commitScore() {
  if (!active || !/^-?\d+$/.test(buffer) || !validScore(Number(buffer))) return;
  const {r,p} = active;
  const wasComplete = isComplete(state.game);
  state.game.scores[r][p] = Number(buffer); save();
  if (isComplete(state.game) && (!wasComplete || (r === 5 && p === state.game.names.length-1))) { scoreDialog.close(); navigate('results'); return; }
  const next = nextCell(state.game, r, p);
  renderGame();
  if (next) openScore(next.r, next.p); else scoreDialog.close();
}
$('#score-enter').addEventListener('click', commitScore);
$('.keypad').addEventListener('click', e => { const b = e.target.closest('[data-key]'); if (b) key(b.dataset.key); });
$('#clear-score').addEventListener('click', () => { if (!active) return; state.game.scores[active.r][active.p] = null; save(); scoreDialog.close(); renderGame(); });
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
$('#home-link').addEventListener('click', e => { e.preventDefault(); navigate('setup'); });
$('[id="confirm-reset"]').addEventListener('click', () => { $('#reset-dialog').close(); navigate('setup'); });
document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => document.getElementById(b.dataset.close).close()));
render();
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).then(() => {
    $('#offline-status').textContent = '✓ Klaar voor offlinegebruik. Je kunt ook zonder internet spelen.';
  }).catch(() => { $('#offline-status').textContent = 'Offlinegebruik is nog niet beschikbaar. Open de app opnieuw met internet.'; });
} else $('#offline-status').textContent = 'Deze browser ondersteunt offlinegebruik niet.';
