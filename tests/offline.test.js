import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile, access } from 'node:fs/promises';
const publicRoot = new URL('../public/', import.meta.url);

test('service worker precaches every required file and serves the app without network', async () => {
  const listeners = {}, store = new Map(), deleted = [];
  const cache = {
    async addAll(paths) { for (const path of paths) { const file = path === './' ? 'index.html' : path; await access(new URL(file, publicRoot)); store.set(path, { path }); } },
    async match(request) { return store.get(typeof request === 'string' ? request : request.path); }
  };
  const context = {
    self: { addEventListener: (name, fn) => listeners[name] = fn, location: { origin: 'https://beverbende.example' }, clients: { claim: async () => {} } },
    caches: { open: async () => cache, keys: async () => ['beverbende-v1', 'unrelated-app'], delete: async key => deleted.push(key) },
    URL, fetch: async () => { throw Error('Offline'); }
  };
  vm.runInNewContext(await readFile(new URL('sw.js', publicRoot), 'utf8'), context);
  let pending;
  listeners.install({ waitUntil: p => pending = p }); await pending;
  assert.ok(store.has('./assets/icon-180.png')); assert.ok(store.has('./app.js'));
  listeners.activate({ waitUntil: p => pending = p }); await pending;
  assert.deepEqual(deleted, ['beverbende-v1']);
  listeners.fetch({ request: { method: 'GET', url: 'https://beverbende.example/', mode: 'navigate', path: './' }, respondWith: p => pending = p });
  assert.equal((await pending).path, './');
  listeners.fetch({ request: { method: 'GET', url: 'https://beverbende.example/other', mode: 'navigate', path: './other' }, respondWith: p => pending = p });
  assert.equal((await pending).path, './index.html');
  const manifest = JSON.parse(await readFile(new URL('manifest.webmanifest', publicRoot), 'utf8'));
  for (const icon of manifest.icons) await access(new URL(icon.src, publicRoot));
});
