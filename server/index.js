import http from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { WebSocketServer } from 'ws';
import { Room, send } from './room.js';
import { rand } from './util.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.resolve(ROOT, process.env.DIST || 'dist');
const PORT = Number(process.env.PORT || 3000);
const MAX_ROOMS = Number(process.env.MAX_ROOMS || 200);

// ---------- load games ----------
const only = process.env.ONLY_GAME ? process.env.ONLY_GAME.split(',') : null;
const found = [];
for (const d of await readdir(path.join(ROOT, 'games'))) {
  if (only && !only.includes(d)) continue;
  const f = path.join(ROOT, 'games', d, 'server.js');
  if (!existsSync(f)) continue;
  const G = (await import(pathToFileURL(f).href)).default;
  found.push(G);
}
found.sort((a, b) => a.meta.order - b.meta.order);
const registry = new Map(found.map((G) => [G.meta.id, G]));
const catalog = found.map((G) => G.meta);

// ---------- static files ----------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const cache = new Map();
async function file(name) {
  if (cache.has(name)) return cache.get(name);
  const full = path.join(DIST, name);
  if (!full.startsWith(DIST + path.sep)) return null;
  try {
    const body = await readFile(full);
    const type = TYPES[path.extname(full)] || 'application/octet-stream';
    const entry = { body, type, gz: /text|json|svg/.test(type) ? gzipSync(body) : null };
    cache.set(name, entry);
    return entry;
  } catch { return null; }
}
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    let p = decodeURIComponent(url.pathname);
    if (p === '/healthz') { res.writeHead(200, { 'content-type': 'text/plain' }); return res.end('ok'); }
    if (p === '/tv' || p === '/tv/') p = '/tv.html';
    else if (p === '/' || /^\/[a-zA-Z]{4}\/?$/.test(p)) p = '/index.html';
    const f = await file(p.slice(1));
    if (!f) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('Not found'); }
    const head = { 'content-type': f.type, 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'cache-control': /\.(woff2?)$/.test(p) ? 'public, max-age=31536000' : 'no-cache' };
    const gz = f.gz && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
    if (gz) { head['content-encoding'] = 'gzip'; head.vary = 'accept-encoding'; }
    res.writeHead(200, head);
    res.end(req.method === 'HEAD' ? undefined : gz ? f.gz : f.body);
  } catch { res.writeHead(400); res.end(); }
});

// ---------- rooms ----------
const rooms = new Map();
const LETTERS = 'BCDFGHJKLMNPQRSTVWXZ'; // no vowels, so codes never spell anything
function newCode() {
  for (;;) {
    let c = '';
    for (let i = 0; i < 4; i++) c += LETTERS[rand(LETTERS.length)];
    if (!rooms.has(c)) return c;
  }
}
function lanAddress() {
  const all = Object.values(networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal);
  return (all.find((i) => /^192\.168\./.test(i.address)) || all.find((i) => /^10\./.test(i.address)) || all[0] || {}).address;
}
/** The address phones should use. A TV opened on "localhost" gets this computer's Wi-Fi address instead. */
function joinHost(req) {
  if (process.env.PUBLIC_URL) return process.env.PUBLIC_URL.replace(/\/$/, '');
  const host = req.headers.host || 'localhost:' + PORT;
  const proto = (req.headers['x-forwarded-proto'] || '').split(',')[0].trim() || (req.socket.encrypted ? 'https' : 'http');
  if (/^(localhost|127\.|\[::1\])/.test(host)) { const ip = lanAddress(); if (ip) return `http://${ip}:${PORT}`; }
  return `${proto}://${host}`;
}

setInterval(() => {
  const now = Date.now();
  for (const r of rooms.values()) {
    const anyone = r.tvs.size || [...r.members.values()].some((m) => m.ws);
    if (now - r.touched > (anyone ? 3 * 3600e3 : 10 * 60e3)) { r.destroy(); rooms.delete(r.code); }
  }
}, 30000).unref();

// ---------- sockets ----------
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 160 * 1024 });
const joinFails = new Map(); // ip -> {n, at}: slows down people guessing codes
wss.on('connection', (ws, req) => {
  ws.alive = true;
  ws.tokens = 60;
  ws.last = Date.now();
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress;
  ws.on('pong', () => { ws.alive = true; });
  ws.on('error', () => {});
  ws.on('close', () => { if (ws.room) ws.room.drop(ws); });
  ws.on('message', (buf, bin) => {
    if (bin) return;
    const now = Date.now();
    ws.tokens = Math.min(60, ws.tokens + (now - ws.last) * 0.03); // 30 messages a second, bursts of 60
    ws.last = now;
    if (ws.tokens < 1) return;
    ws.tokens--;
    let m;
    try { m = JSON.parse(buf.toString()); } catch { return; }
    if (!m || typeof m !== 'object') return;
    if (m.t === 'ping') return send(ws, { t: 'pong' });
    if (ws.room) return ws.room.onMessage(ws, m);

    if (m.t === 'host') {
      let r = m.resume && rooms.get(String(m.resume.code));
      if (r && r.hostKey !== m.resume.key) r = null;
      if (r && m.resume.soft && r.tvs.size) r = null; // a second TV tab gets its own room; a reopened browser gets its old one
      if (!r) {
        if (rooms.size >= MAX_ROOMS) return send(ws, { t: 'err', error: 'busy', msg: 'Every room is in use right now. Try again in a few minutes.' });
        const code = newCode();
        r = new Room(code, registry);
        rooms.set(code, r);
      }
      r.joinHost = joinHost(req);
      ws.room = r;
      r.tvs.add(ws);
      r.touched = now;
      send(ws, { t: 'hosting', code: r.code, key: r.hostKey, catalog });
      if (r.paused && r.pausedBy === 'tv') r.resume();
      return r.sync();
    }
    if (m.t === 'join') {
      const f = joinFails.get(ip);
      if (f && f.n > 25 && now - f.at < 60000) return send(ws, { t: 'err', error: 'slow', msg: 'Too many tries. Wait a minute.' });
      const r = rooms.get(String(m.code || '').toUpperCase());
      if (!r) {
        const g = f && now - f.at < 60000 ? f : { n: 0, at: now };
        g.n++; joinFails.set(ip, g);
        if (joinFails.size > 5000) joinFails.clear();
        return send(ws, { t: 'err', error: 'code', msg: 'No room with that code. Check the TV.' });
      }
      send(ws, { t: 'catalog', catalog });
      const out = r.join(ws, m);
      if (out.error) return send(ws, { t: 'err', error: out.error, msg: out.msg });
      ws.room = r;
      r.touched = now;
    }
  });
});
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.alive) { ws.terminate(); continue; }
    ws.alive = false;
    ws.ping();
  }
}, 20000).unref();

process.on('uncaughtException', (e) => console.error('uncaught', e));
process.on('unhandledRejection', (e) => console.error('unhandled', e));

server.listen(PORT, '0.0.0.0', () => {
  const ip = lanAddress();
  console.log(`\n  Junk Drawer is running with ${catalog.length} game${catalog.length === 1 ? '' : 's'}.\n`);
  console.log(`  On the TV:     http://${ip || 'localhost'}:${PORT}/tv`);
  console.log(`  On this computer: http://localhost:${PORT}/tv`);
  console.log(`  Phones scan the code on the TV (same Wi-Fi).\n`);
});
