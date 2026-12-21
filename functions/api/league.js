import { cleanName, founders, nameKey, validName } from '../../public/league.js';
import { validGame, isComplete, totals } from '../../public/model.js';

const initialized = new WeakSet();
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;

function json(data, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

function insertProfile(db, name) {
  return db.prepare('INSERT OR IGNORE INTO profiles (key, name) VALUES (?, ?)').bind(nameKey(name), name);
}

async function setup(db) {
  if (initialized.has(db)) return;
  await db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS profiles (key TEXT PRIMARY KEY, name TEXT NOT NULL)'),
    db.prepare(`CREATE TABLE IF NOT EXISTS games (
      id TEXT PRIMARY KEY, owner TEXT NOT NULL, revision INTEGER NOT NULL,
      players TEXT NOT NULL, scores TEXT
    )`),
    ...founders.map(name => insertProfile(db, name)),
  ]);
  initialized.add(db);
}

async function readLeague(db) {
  const [profiles, games] = await db.batch([
    db.prepare('SELECT name FROM profiles ORDER BY rowid'),
    db.prepare('SELECT id, revision, players, scores FROM games WHERE scores IS NOT NULL ORDER BY rowid'),
  ]);
  return json({
    profiles: profiles.results.map(row => row.name),
    matches: games.results.map(row => ({
      id: row.id, revision: row.revision, players: JSON.parse(row.players), totals: JSON.parse(row.scores),
    })),
  });
}

async function write(db, body) {
  if (body?.type === 'profile') {
    const name = cleanName(body.name);
    if (!validName(name)) return json({ error: 'Ongeldige naam.' }, 400);
    await insertProfile(db, name).run();
    return json({ saved: true });
  }
  const game = body?.game;
  if (body?.type !== 'game' || !validGame(game) ||
      !uuid.test(String(game.id)) || !uuid.test(String(game.owner)) ||
      typeof game.id !== 'string' || typeof game.owner !== 'string' ||
      !Number.isSafeInteger(game.revision) || game.revision < 1) {
    return json({ error: 'Ongeldig spel.' }, 400);
  }
  const names = game.names.map(cleanName);
  const keys = names.map(nameKey);
  if (!names.every(validName) || new Set(keys).size !== names.length) {
    return json({ error: 'Ongeldige spelers.' }, 400);
  }
  // Corrections keep the original position in the Elo history. An empty
  // cell withdraws the result and leaves a revision barrier for late retries.
  const scores = isComplete(game) ? JSON.stringify(totals(game)) : null;
  const statements = names.map(name => insertProfile(db, name));
  statements.push(db.prepare(`INSERT INTO games (id, owner, revision, players, scores)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET scores = excluded.scores, revision = excluded.revision
      WHERE games.owner = excluded.owner AND games.players = excluded.players
        AND games.revision < excluded.revision`)
    .bind(game.id, game.owner, game.revision, JSON.stringify(keys), scores));
  statements.push(db.prepare('SELECT revision FROM games WHERE id = ? AND owner = ? AND players = ?')
    .bind(game.id, game.owner, JSON.stringify(keys)));
  const result = await db.batch(statements);
  if (!result.at(-1).results.length) return json({ error: 'Geen toegang tot dit spel.' }, 409);
  return json({ saved: true });
}

export async function onRequest({ request, env }) {
  if (!env.DB) return json({ error: 'Geen verbinding met de ranglijst.' }, 503);
  try {
    if (request.method === 'GET') {
      await setup(env.DB);
      return await readLeague(env.DB);
    }
    if (request.method !== 'POST') return json({ error: 'Ongeldige methode.' }, 405);
    const origin = request.headers.get('Origin');
    if (origin && new URL(origin).host !== new URL(request.url).host) return json({}, 403);
    if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json') return json({}, 415);
    if (Number(request.headers.get('Content-Length')) > 8192) return json({}, 413);
    const text = await request.text();
    if (text.length > 8192) return json({}, 413);
    let body;
    try { body = JSON.parse(text); } catch { return json({}, 400); }
    await setup(env.DB);
    return await write(env.DB, body);
  } catch {
    return json({ error: 'Synchroniseren is tijdelijk niet mogelijk.' }, 503);
  }
}
