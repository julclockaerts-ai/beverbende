import test from 'node:test';
import assert from 'node:assert/strict';
import { localDatabase } from '../local-db.mjs';
import { onRequest } from '../functions/api/league.js';
import { newGame } from '../public/model.js';

test('offline results survive a reload, another tab refreshing, and a lost acknowledgement', async t => {
  const values = {};
  const storage = Object.create({
    getItem: key => values[key] ?? null,
    setItem(key, value) { values[key] = value; this[key] = value; },
    removeItem(key) { delete values[key]; delete this[key]; },
  });
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  });
  const env = { DB: localDatabase() };
  let online = false;
  let lostResponse = true;
  t.mock.method(globalThis, 'fetch', async (path, options) => {
    if (!online) throw new Error('Offline');
    const request = new Request(new URL(path, 'https://example.com/'), options);
    const response = await onRequest({ env, request });
    if (options.method === 'POST' && lostResponse) {
      lostResponse = false;
      throw new Error('Server response lost');
    }
    return response;
  });

  const otherTab = await import('../public/sync.js?other');
  const app = await import('../public/sync.js?first');
  const game = { ...newGame(['Jul','Amélie']), id: crypto.randomUUID(), owner: crypto.randomUUID(), revision: 1 };
  game.scores = Array.from({ length: 6 }, () => [2,0]);
  app.queueResult(game);
  game.scores[0][1] = 15;
  game.revision++;
  app.queueResult(game);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(app.league().people.get('jul').wins, 4);
  online = true;
  await otherTab.sync();
  const reopened = await import('../public/sync.js?reopened');
  await reopened.sync();
  assert.match(reopened.syncMessage(), /Op dit toestel/);
  const retry = await import('../public/sync.js?retry');
  await retry.sync();
  assert.equal(retry.syncMessage(), 'Ranglijst bijgewerkt');
  assert.equal(retry.league().games.length, 1);
  assert.equal(retry.league().people.get('jul').wins, 4);
  assert.equal(retry.league().people.get('jul').played, 9);
  assert.equal(Object.keys(storage).length, 1);
});
