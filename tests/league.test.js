import test from 'node:test';
import assert from 'node:assert/strict';
import { localDatabase } from '../local-db.mjs';
import { onRequest } from '../functions/api/league.js';
import { standings, duel } from '../public/league.js';
import { newGame } from '../public/model.js';

function setup() {
  const env = { DB: localDatabase() };
  const request = body => onRequest({
    env, request: new Request('https://example.com/api/league', body && {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    }),
  });
  return { request, read: async () => (await request()).json() };
}

test('the first eight games count only once, without fabricated round scores', async () => {
  const { request, read } = setup();
  await request({ type: 'profile', name: '  aMELIE  ' });
  const { profiles, matches } = await read();
  assert.deepEqual(profiles, ['Jul', 'Amélie']);
  assert.deepEqual(matches, []);
  const { board, games } = standings(profiles, matches);
  assert.deepEqual(board.map(p => [p.name, p.played, p.wins, p.percent, p.elo]), [
    ['Amélie', 8, 5, 62.5, 1032], ['Jul', 8, 3, 37.5, 968],
  ]);
  assert.equal(duel(games, 'jul', 'amelie').wins, 3);
  assert.equal(duel(games, 'amelie', 'jul').wins, 5);
});

test('underdog receives more, multiplayer ties and duels use the same end scores', () => {
  const win = opponents => standings(['Sam'], [{ players: opponents, totals: [1, 2] }]).games[0].changes[0];
  assert.ok(win(['sam','amelie']) > win(['sam','jul']));
  const { people, games } = standings(['Sam'], [{ players: ['jul','amelie','sam'], totals: [4, 3, 3] }]);
  assert.equal(people.get('sam').played, 1);
  assert.equal(people.get('sam').wins, 0);
  assert.equal(duel(games, 'sam', 'amelie').draws, 1);
  assert.equal(duel(games, 'jul', 'amelie').losses, 6);
  assert.equal(duel(games, 'sam', 'jul').wins, 1);
});

test('independent clients, offline retries, corrected and withdrawn games', async () => {
  const { read, request } = setup();
  const game = { ...newGame(['A','B']), owner: crypto.randomUUID(), id: crypto.randomUUID(), revision: 1 };
  game.scores = Array.from({ length: 6 }, () => [0,1]);
  const send = async patch => (await request({ type: 'game', game: { ...game, ...patch } })).status;
  assert.equal(await send(), 200);
  assert.equal(await send(), 200);
  assert.equal(await send({ owner: crypto.randomUUID(), revision: 10 }), 409);
  assert.equal(await send({ names: ['A','a'] }), 400);
  const initial = await read();
  assert.equal(initial.matches.length, 1);
  assert.equal(JSON.stringify(initial).includes(game.owner), false);
  assert.deepEqual(initial.matches[0].totals, [0,6]);
  game.scores[0][0] = 9;
  await send({ revision: 2 });
  assert.deepEqual((await read()).matches[0].totals, [9,6]);
  game.scores[0][0] = null;
  await send({ revision: 3 });
  game.scores[0][0] = 2;
  await send({ revision: 2 });
  assert.equal((await read()).matches.length, 0);
  await send({ revision: 4 });
  await send({ id: crypto.randomUUID(), owner: crypto.randomUUID() });
  const { profiles, matches } = await read();
  assert.equal(standings(profiles, matches).people.get('a').wins, 2);
});
