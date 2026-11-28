import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, validGame, validScore, totals, isComplete, ranking, extremes, nextCell, completedRounds } from '../public/model.js';

test('empty cells do not count as played rounds; zero does', () => {
  const g = newGame(['Jul', 'Sam']);
  assert.deepEqual(totals(g), [0, 0]); assert.equal(isComplete(g), false);
  g.scores[0] = [0, 0]; assert.equal(completedRounds(g), 1);
  g.scores = Array.from({ length: 6 }, () => [0, 0]); assert.equal(isComplete(g), true);
  g.scores[5][1] = null; assert.equal(isComplete(g), false);
});
test('six rounds sum, rank low first and retain tied ranks', () => {
  const g = newGame(['Jul', 'Sam', 'Noor']);
  g.scores = [[1, 3, -1], [2, 0, 2], [3, 3, 3], [0, 0, 0], [1, 1, 1], [2, 2, 0]];
  assert.deepEqual(totals(g), [9, 9, 5]);
  assert.deepEqual(ranking(g).map(p => [p.name, p.rank]), [['Noor', 1], ['Jul', 2], ['Sam', 2]]);
  assert.equal(extremes(g).best[0].name, 'Noor'); assert.equal(extremes(g).best[0].score, -1);
  assert.equal(extremes(g).worst.length, 4);
});
test('next field proceeds through players, rounds, then any skipped cells', () => {
  const g = newGame(['A', 'B', 'C']);
  assert.deepEqual(nextCell(g, 0, 0), { r: 0, p: 1 });
  assert.deepEqual(nextCell(g, 0, 2), { r: 1, p: 0 });
  g.scores = Array.from({ length: 6 }, () => [1, 2, 3]);
  assert.equal(nextCell(g, 5, 2), null);
  g.scores[2][1] = null; assert.deepEqual(nextCell(g, 5, 2), { r: 2, p: 1 });
});
test('saved state validation rejects malformed scores and dimensions', () => {
  assert.equal(validGame(newGame(['A', 'B'])), true);
  for (const bad of [null, {}, { names: ['A'], scores: [] }, { names: ['A','B'], scores: [[1,2]] }]) assert.equal(validGame(bad), false);
  const g = newGame(['A','B']); g.scores[0][0] = '0'; assert.equal(validGame(g), false);
  assert.equal(validScore(0), true); assert.equal(validScore(-9999), true); assert.equal(validScore(10000), false); assert.equal(validScore(1.1), false);
});
test('editing recalculates totals and all tied extreme rounds are represented', () => {
  const g = newGame(['A','B']); g.scores = Array.from({ length: 6 }, () => [0,0]);
  assert.equal(extremes(g).best.length, 12); assert.deepEqual(ranking(g).map(p => p.rank), [1,1]);
  g.scores[5][0] = 20; assert.equal(ranking(g)[0].name, 'B'); assert.deepEqual(totals(g), [20,0]);
  assert.equal(extremes(g).worst[0].r, 5);
});
