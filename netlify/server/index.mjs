// One server for localhost and Netlify: static files (local only; Netlify's CDN serves them first) plus WebSockets.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, normalize, extname } from 'node:path';
import { WebSocketServer } from 'ws';
import { createHub } from '../../src/hub.mjs';
import { openStore } from '../../src/store.mjs';

const root = join(import.meta.dirname, '../..');
const publicDir = join(root, 'public');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml' };

const store = await openStore(process.env.PM_DATA_DIR || join(root, '.data'));
const hub = createHub(store);

const server = createServer(async (req, res) => {
  try {
    let path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (path === '/') path = '/index.html';
    const body = await readFile(join(publicDir, path));
    res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream', 'cache-control': 'no-cache' });
    res.end(body);
  } catch {
    res.writeHead(404).end('Not found');
  }
});

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 32 * 1024 });
wss.on('connection', (ws, req) => hub.connect(ws, req.headers['x-nf-client-connection-ip'] ?? req.socket.remoteAddress));

try {
  const { onShutdown, getWebSockets } = await import('@netlify/server');
  onShutdown(async () => {
    await hub.flush();
    for (const s of getWebSockets()) s.close(1012, 'Server restarting');
  });
} catch {
  // not running on Netlify
}

const port = process.env.PORT || 8888;
server.listen(port, () => console.log(`PictureMee running at http://localhost:${port} (store: ${store.kind})`));
