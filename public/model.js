export const ROUNDS = 6;
export const validScore = v => Number.isInteger(v) && v >= -9999 && v <= 9999;
export function newGame(names) {
  if (names.length < 2 || names.length > 6 || names.some(n => !n.trim() || n.trim().length > 24)) throw new Error('Geef 2 tot 6 spelers een naam.');
  return { names: names.map(n => n.trim()), scores: Array.from({ length: ROUNDS }, () => names.map(() => null)) };
}
export function validGame(g) {
  return !!g && Array.isArray(g.names) && g.names.length >= 2 && g.names.length <= 6 && g.names.every(n => typeof n === 'string' && n.trim().length > 0 && n.length <= 24) && Array.isArray(g.scores) && g.scores.length === ROUNDS && g.scores.every(r => Array.isArray(r) && r.length === g.names.length && r.every(s => s === null || validScore(s)));
}
export const completedRounds = g => g.scores.filter(r => r.every(s => s !== null)).length;
export const isComplete = g => completedRounds(g) === ROUNDS;
export const totals = g => g.names.map((_, p) => g.scores.reduce((sum, row) => sum + (row[p] ?? 0), 0));
export function ranking(g) {
  const sums = totals(g);
  const sorted = g.names.map((name, p) => ({ name, p, score: sums[p] })).sort((a, b) => a.score - b.score);
  return sorted.map((player, i) => ({ ...player, rank: i > 0 && player.score === sorted[i - 1].score ? sorted.findIndex(x => x.score === player.score) + 1 : i + 1 }));
}
export function extremes(g) {
  const cells = g.scores.flatMap((row, r) => row.map((score, p) => ({ score, r, p, name: g.names[p] }))).filter(c => c.score !== null);
  if (!cells.length) return { best: [], worst: [] };
  const low = Math.min(...cells.map(c => c.score)), high = Math.max(...cells.map(c => c.score));
  return { best: cells.filter(c => c.score === low), worst: cells.filter(c => c.score === high) };
}
export function nextCell(g, r, p) {
  if (p + 1 < g.names.length) return { r, p: p + 1 };
  if (r + 1 < ROUNDS) return { r: r + 1, p: 0 };
  return firstEmpty(g);
}
export function firstEmpty(g) {
  for (let r = 0; r < ROUNDS; r++) for (let p = 0; p < g.names.length; p++) if (g.scores[r][p] === null) return { r, p };
  return null;
}
