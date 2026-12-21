import { founders, nameKey, resultOf, standings } from './league.js';

const storageKey = 'beverbende.league.v1';
const pendingPrefix = storageKey + '.queue.';
const data = { profiles: founders, matches: [], pending: [] };
let stored = true;
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (Array.isArray(saved?.profiles) && Array.isArray(saved.matches)) {
    data.profiles = saved.profiles;
    data.matches = saved.matches;
  }
  for (const key of Object.keys(localStorage).filter(key => key.startsWith(pendingPrefix)).sort()) {
    data.pending.push(JSON.parse(localStorage.getItem(key)));
  }
} catch { stored = false; }

let phase = 'loading';
let working = false;
let listener = () => {};

// A snapshot refresh in another tab must never erase an offline score.
function enqueue(entry) {
  const previous = data.pending.find(item => entry.game && item.game?.id === entry.game.id);
  entry.key = previous?.key ?? pendingPrefix + Date.now() + '.' + crypto.randomUUID();
  if (previous) data.pending[data.pending.indexOf(previous)] = entry;
  else data.pending.push(entry);
  try {
    localStorage.setItem(entry.key, JSON.stringify(entry));
  } catch { stored = false; }
  sync();
}

function acknowledge(sent, updated) {
  data.profiles = updated.profiles;
  data.matches = updated.matches;
  data.pending = data.pending.filter(entry => !sent.includes(entry));
  try {
    for (const entry of sent) {
      if (localStorage.getItem(entry.key) === JSON.stringify(entry)) localStorage.removeItem(entry.key);
    }
    localStorage.setItem(storageKey, JSON.stringify(updated));
    stored = true;
  } catch { stored = false; }
}

export function league() {
  const names = [...data.profiles];
  const matches = new Map(data.matches.map(m => [m.id, m]));
  for (const entry of data.pending) {
    if (entry.type === 'profile') names.push(entry.name);
    else {
      names.push(...entry.game.names);
      matches.set(entry.game.id, resultOf(entry.game));
    }
  }
  return standings(names, [...matches.values()]);
}

export function syncMessage() {
  if (!stored) return 'Opslag vol. Houd de app open tot de scores gedeeld zijn.';
  if (phase === 'rejected') return 'Delen mislukt. Controleer de spelersnamen en probeer opnieuw.';
  if (phase === 'offline') return data.pending.length
    ? 'Op dit toestel bewaard · delen zodra er verbinding is'
    : 'Offline · laatst bekende ranglijst';
  if (phase === 'loading') return data.pending.length ? 'Wijzigingen delen…' : 'Ranglijst ophalen…';
  return 'Ranglijst bijgewerkt';
}

export function queueProfile(name) {
  if (league().people.has(nameKey(name))) return;
  enqueue({ type: 'profile', name });
}

export function queueResult(game) {
  enqueue({ type: 'game', game: structuredClone(game) });
}

async function request(options) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const response = await fetch('./api/league', { ...options, cache: 'no-store', signal: controller.signal });
    if (!response.ok) {
      const error = new Error('Synchronisatie mislukt');
      error.rejected = [400, 409, 413].includes(response.status);
      throw error;
    }
    return await response.json();
  } finally { clearTimeout(timer); }
}

export async function sync() {
  if (working) return;
  working = true;
  phase = 'loading';
  listener(false);
  try {
    // Keep acknowledged records in the local overlay until a fresh snapshot
    // arrives. A score may have been corrected during either request.
    do {
      const sent = [...data.pending];
      for (const { key, ...entry } of sent) {
        const response = await request({
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(entry),
        });
        if (!response.saved) throw new Error('Geen ontvangstbevestiging');
      }
      const updated = await request();
      if (!Array.isArray(updated.profiles) || !Array.isArray(updated.matches)) throw new Error('Ongeldige ranglijst');
      acknowledge(sent, updated);
    } while (data.pending.length);
    phase = 'ready';
  } catch (error) {
    phase = error.rejected ? 'rejected' : 'offline';
  } finally {
    working = false;
    listener(true);
  }
}

export function watchLeague(onChange) {
  listener = onChange;
  window.addEventListener('online', sync);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') sync();
  });
  setInterval(() => {
    if (document.hidden || !navigator.onLine || phase === 'rejected') return;
    if (data.pending.length || location.hash === '#ranglijst') sync();
  }, 45000);
  sync();
}
