import { totals, isComplete } from './model.js';

export const founders = ['Jul', 'Amélie'];
const initialWins = [3, 5];
const initialPlayed = initialWins[0] + initialWins[1];
const K = 32;

export function cleanName(name) {
  return typeof name === 'string' ? name.normalize('NFC').trim().replace(/\s+/gu, ' ') : '';
}

export function nameKey(name) {
  return cleanName(name).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

export function validName(name) {
  return name.length <= 24 && nameKey(name).length > 0 && !/[\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(name);
}

export function resultOf(game) {
  return {
    id: game.id, revision: game.revision,
    players: game.names.map(nameKey),
    totals: isComplete(game) ? totals(game) : null,
  };
}

// A match counts once in the standings. Elo averages pairwise outcomes
// against the opponents' pre-match ratings so larger tables have the same K.
export function standings(profiles, matches) {
  const people = new Map();
  function add(name) {
    const key = nameKey(name);
    if (!people.has(key)) {
      people.set(key, { key, name, played: 0, wins: 0, draws: 0, elo: 1000 });
    }
    return people.get(key);
  }
  // One rating period for the 8 historical games, whose order is unknown.
  founders.forEach((name, i) => {
    const player = add(name);
    player.played = initialPlayed;
    player.wins = initialWins[i];
    player.elo += K * (player.wins - player.played / 2);
  });
  profiles.forEach(add);
  const games = [];
  for (const match of matches) {
    if (!match.totals) continue;
    const scores = match.totals;
    const players = match.players.map(key => people.get(key));
    const lowest = Math.min(...scores);
    const shared = scores.filter(score => score === lowest).length > 1;
    const deltas = players.map((player, i) => {
      let difference = 0;
      players.forEach((opponent, j) => {
        if (i === j) return;
        const expected = 1 / (1 + 10 ** ((opponent.elo - player.elo) / 400));
        const actual = scores[i] === scores[j] ? 0.5 : Number(scores[i] < scores[j]);
        difference += actual - expected;
      });
      return K * difference / (players.length - 1);
    });
    const changes = players.map((player, i) => {
      const previous = Math.round(player.elo);
      player.played++;
      if (scores[i] === lowest) {
        if (shared) player.draws++;
        else player.wins++;
      }
      player.elo += deltas[i];
      return Math.round(player.elo) - previous;
    });
    games.push({ ...match, changes });
  }
  const board = [...people.values()];
  for (const player of board) {
    player.elo = Math.round(player.elo);
    player.percent = player.played ? 100 * player.wins / player.played : 0;
  }
  board.sort((a, b) => Number(!!b.played) - Number(!!a.played) ||
    b.elo - a.elo || b.wins - a.wins || a.name.localeCompare(b.name, 'nl'));
  return { board, people, games };
}

export function duel(games, left, right) {
  const keys = founders.map(nameKey);
  const seeded = left !== right && keys.includes(left) && keys.includes(right);
  let wins = seeded ? initialWins[keys.indexOf(left)] : 0;
  let losses = seeded ? initialPlayed - wins : 0;
  let draws = 0;
  const recent = [];
  for (const game of games) {
    const a = game.players.indexOf(left);
    const b = game.players.indexOf(right);
    if (a < 0 || b < 0) continue;
    const first = game.totals[a];
    const second = game.totals[b];
    if (first === second) draws++;
    else if (first < second) wins++;
    else losses++;
    recent.push({ first, second, count: game.players.length });
  }
  return { wins, losses, draws, recent: recent.reverse(), seeded, played: wins + losses + draws };
}
