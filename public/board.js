import { duel, nameKey, cleanName, validName } from './league.js';
import { league, queueProfile, sync } from './sync.js';

const $ = selector => document.querySelector(selector);
const percentage = new Intl.NumberFormat('nl-BE', { maximumFractionDigits: 1 });
let left = 'jul';
let right = 'amelie';

export const escapeText = text => String(text).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));

export function portrait(player) {
  const color = [...player.key].reduce((sum, char) => sum + char.codePointAt(0), 0) % 6;
  return `<span aria-hidden="true" class="portrait tone-${color}">${escapeText([...player.name][0].toUpperCase())}</span>`;
}

function playerRows(board) {
  let place = 0;
  return board.map((player, index) => {
    if (!index || board[index - 1].elo !== player.elo || !board[index - 1].played) place = index + 1;
    const played = player.played > 0;
    return `<tr class="${place === 1 && played ? 'leader' : ''}">
      <th scope="row">
        <button class="player-link" data-player-key="${escapeText(player.key)}" aria-label="Vergelijk ${escapeText(player.name)} met een andere speler">
          <span class="place">${played ? place : '–'}</span>
          ${portrait(player)}<span>${escapeText(player.name)}</span>
        </button>
      </th>
      <td>${player.played}</td>
      <td>${player.wins}</td>
      <td>${played ? percentage.format(player.percent) + '%' : '–'}</td>
      <td><b>${player.elo}</b></td>
    </tr>`;
  }).join('');
}

function picker(board, selected, other, side) {
  const player = board.find(p => p.key === selected);
  const options = board.map(p => `<option value="${escapeText(p.key)}"
    ${p.key === selected ? 'selected' : ''} ${p.key === other ? 'disabled' : ''}>${escapeText(p.name)}</option>`);
  return `<label class="picker">${portrait(player)}
    <select id="${side}" aria-label="${side === 'left' ? 'Eerste speler' : 'Tweede speler'}">${options.join('')}</select>
  </label>`;
}

function showDuel({ board, games, people }) {
  const stats = duel(games, left, right);
  const a = people.get(left);
  const b = people.get(right);
  const row = game => `<li><b>${game.first}</b><span>${game.count} spelers</span><b>${game.second}</b></li>`;
  const details = $('#duel details')?.open;
  const title = stats.played === 0 ? 'Nog geen spel samen' :
    `${stats.played} ${stats.played === 1 ? 'spel' : 'spellen'} samen · ${stats.draws} gelijk`;
  $('#duel').innerHTML = `
    <h2>Onderlinge stand</h2>
    <div class="versus">
      ${picker(board, left, right, 'left')}
      <strong>${stats.wins} <span>–</span> ${stats.losses}</strong>
      ${picker(board, right, left, 'right')}
    </div>
    <p>${title}</p>
    ${stats.recent.length ? `<details ${details ? 'open' : ''}>
      <summary>Laatste uitslagen</summary>
      <p>Strafpunten per spel · laagste score wint</p>
      <ul><li><b>${escapeText(a.name)}</b><b>${escapeText(b.name)}</b></li>
        ${stats.recent.slice(0, 10).map(row).join('')}
      </ul>
    </details>` : ''}
    ${stats.seeded ? '<p class="baseline">Beginstand na 8 spellen · Jul 3 – 5 Amélie</p>' : ''}
  `;
  for (const id of ['left', 'right']) {
    $('#' + id).onchange = event => {
      if (id === 'left') left = event.target.value;
      else right = event.target.value;
      showDuel(league());
      $('#' + id).focus({ preventScroll: true });
    };
  }
}

export function refreshBoard() {
  const data = league();
  $('#rankings').innerHTML = playerRows(data.board);
  $('#profile-count').textContent = data.board.length + ' spelers';
  if (!document.activeElement?.matches('#duel select')) showDuel(data);
}

export function renderBoard() {
  $('#app').innerHTML = `
    <section class="league-page">
      <div class="board-title">
        <div><h1>Ranglijst</h1><p id="profile-count"></p></div>
        <button class="button primary" id="add-player">+ Profiel</button>
      </div>
      <div class="card leaderboard">
        <table aria-label="Spelers gerangschikt op Elo-punten">
          <thead><tr><th>Speler</th><th>Spellen</th><th aria-label="Gewonnen">Winst</th><th>Win%</th><th>Elo</th></tr></thead>
          <tbody id="rankings"></tbody>
        </table>
      </div>
      <section id="duel" class="card"></section>
      <details class="rules">
        <summary>Hoe werken de punten?</summary>
        <p>Je begint met 1.000 Elo. Bij gelijke sterkte krijg je voor een gewonnen duel 16 punten en verliest je tegenstander er 16. Win je van iemand die 200 punten hoger staat, dan krijg je er ongeveer 24.</p>
        <p>Bij meer spelers vergelijken we je met elke tegenstander en nemen we het gemiddelde. De onderlinge stand telt ook die ontmoetingen. Bij evenveel strafpunten krijgt ieder een half punt voor de Elo-berekening.</p>
        <p>Win% is het aantal keren dat je alleen eerste werd, gedeeld door alle gespeelde spellen. Gedeelde eerste plaatsen tellen als gelijkspel. Profielen zonder spel staan onderaan.</p>
        <p>De eerste acht duels van Jul en Amélie zijn samen verwerkt. Zo starten ze met 968 en 1.032 punten.</p>
      </details>
      <button id="refresh-board" class="text-button">Ranglijst vernieuwen</button>
    </section>`;
  refreshBoard();
  $('#rankings').onclick = event => {
    const button = event.target.closest('[data-player-key]');
    if (!button) return;
    const key = button.dataset.playerKey;
    if (key === right) right = left;
    left = key;
    showDuel(league());
    $('#duel').scrollIntoView({ block: 'nearest' });
  };
  $('#add-player').onclick = () => {
    $('#profile-error').hidden = true;
    $('#profile-form').reset();
    $('#profile-dialog').showModal();
  };
  $('#refresh-board').onclick = sync;
}

$('#profile-form').onsubmit = event => {
  event.preventDefault();
  const name = cleanName($('#profile-name').value);
  const key = nameKey(name);
  if (!validName(name) || league().people.has(key)) {
    $('#profile-error').textContent = validName(name) ? 'Deze speler bestaat al.' : 'Vul een geldige naam in.';
    $('#profile-error').hidden = false;
    return;
  }
  queueProfile(name);
  left = key;
  $('#profile-dialog').close();
  refreshBoard();
};
