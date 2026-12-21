import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, extname } from 'node:path';
import { localDatabase } from './local-db.mjs';
import { onRequest } from './functions/api/league.js';

const root = fileURLToPath(new URL('./public/', import.meta.url));
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
};
const DB = localDatabase(process.env.BEVER_DB || 'beverbende.local.sqlite');
const port = Number(process.env.BEVER_PORT || 4173);
createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://' + req.headers.host);
    const path = decodeURIComponent(url.pathname);
    if (path === '/api/league') {
      const options = { method: req.method, headers: req.headers };
      if (req.method === 'POST') {
        options.body = '';
        for await (const chunk of req) {
          options.body += chunk;
          if (options.body.length > 8192) return res.writeHead(413).end();
        }
      }
      const response = await onRequest({ request: new Request(url, options), env: { DB } });
      res.writeHead(response.status, Object.fromEntries(response.headers)).end(await response.text());
      return;
    }
    const file = resolve(root, '.' + (path === '/' ? '/index.html' : path));
    if (!file.startsWith(root)) return res.writeHead(403).end();
    const content = await readFile(file);
    res.writeHead(200, {
      'Content-Type': types[extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
    }).end(content);
  } catch { res.writeHead(404).end('Niet gevonden'); }
}).listen(port, '127.0.0.1', () => console.log('Beverbende: http://127.0.0.1:' + port));
