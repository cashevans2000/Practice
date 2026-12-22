// The server only knows rooms and who is in them. The TV page runs the games; phones talk to it through here.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { randomBytes, randomInt } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { WebSocketServer } from 'ws';
import * as junk from '../junk/server/index.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.resolve(ROOT, process.env.DIST || 'dist');
const PORT = Number(process.env.PORT || 3000);
const MAX_ROOMS = 200, MAX_PLAYERS = 8, LOOKS = 8;

// ---------- files ----------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json' };
const cache = new Map();
async function file(name) {
  if (cache.has(name)) return cache.get(name);
  const full = path.join(DIST, name);
  if (!full.startsWith(DIST + path.sep)) return null;
  try {
    const body = await readFile(full), type = TYPES[path.extname(full)] || 'application/octet-stream';
    const e = { body, type, gz: /text|json|svg/.test(type) ? gzipSync(body) : null };
    cache.set(name, e); return e;
  } catch { return null; }
}
const server = http.createServer(async (req, res) => {
  if (/^\/junk(\/|$|\?)/.test(req.url)) return junk.handle(req, res);
  try {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p === '/healthz') { res.writeHead(200); return res.end('ok'); }
    if (p === '/tv' || p === '/tv/') p = '/tv.html'; else if (p === '/' || /^\/[a-zA-Z]{4}\/?$/.test(p)) p = '/index.html';
    const f = await file(p.slice(1));
    if (!f) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('Not found'); }
    const head = { 'content-type': f.type, 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'cache-control': /woff2?$/.test(p) ? 'public, max-age=31536000' : 'no-cache' };
    const gz = f.gz && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
    if (gz) { head['content-encoding'] = 'gzip'; head.vary = 'accept-encoding'; }
    res.writeHead(200, head); res.end(req.method === 'HEAD' ? undefined : gz ? f.gz : f.body);
  } catch { res.writeHead(400); res.end(); }
});

// ---------- rooms ----------
const send = (ws, o) => { if (ws && ws.readyState === 1) ws.send(typeof o === 'string' ? o : JSON.stringify(o)); };
const key = () => randomBytes(15).toString('base64url');
const rooms = new Map();
const LETTERS = 'BCDFGHJKLMNPQRSTVWXZ';
const newCode = () => { for (;;) { let c = ''; for (let i = 0; i < 4; i++) c += LETTERS[randomInt(LETTERS.length)]; if (!rooms.has(c)) return c; } };
const cleanName = (s) => Array.from(String(s || '').slice(0, 80).normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, ' ').replace(/\s+/g, ' ').trim()).slice(0, 12).join('').trim();

class Room {
  constructor(code) { this.code = code; this.key = key(); this.tv = null; this.players = new Map(); this.stage = { stage: 'lobby', run: 0 }; this.ui = new Map(); this.uiAll = null; this.touched = Date.now(); this.n = 0; }
  list() { return [...this.players.values()].map((p) => ({ id: p.id, name: p.name, look: p.look, on: !!p.ws })); }
  vip() { const l = this.list(); return (l.find((p) => p.on) || l[0] || {}).id; }
  tell() {
    const players = this.list(), vip = this.vip();
    send(this.tv, { t: 'players', players, vip });
    const m = JSON.stringify({ t: 'room', players, vip, tv: !!this.tv, stage: this.stage });
    for (const p of this.players.values()) send(p.ws, m);
  }
  fromTv(m) {
    const p = m.id === '*' ? null : this.players.get(String(m.id));
    if (m.t === 'stage' && m.s && typeof m.s === 'object') { if (m.s.run !== this.stage.run) this.ui.clear(); this.stage = m.s; this.tell(); }
    else if (m.t === 'ui' && p) { const s = JSON.stringify({ t: 'ui', s: m.s, run: m.run }); this.ui.set(p.id, s); send(p.ws, s); }
    else if (m.t === 'fx') { const s = JSON.stringify({ t: 'fx', d: m.d }); if (p) send(p.ws, s); else if (m.id === '*') for (const q of this.players.values()) send(q.ws, s); }
    else if (m.t === 'kick' && p) { send(p.ws, { t: 'err', error: 'kicked', msg: 'You got booted off the couch.' }); const w = p.ws; p.ws = null; this.players.delete(p.id); if (w) w.close(); this.tell(); }
  }
  join(ws, m) {
    let p = typeof m.token === 'string' ? [...this.players.values()].find((q) => q.token === m.token) : null;
    if (!p) {
      const name = cleanName(m.name);
      if (!name) return { error: 'name', msg: 'You need a name.' };
      if (this.players.size >= MAX_PLAYERS) { // someone who left makes room
        const gone = [...this.players.values()].find((q) => !q.ws);
        if (!gone) return { error: 'full', msg: 'The couch is full. Eight people max.' };
        this.players.delete(gone.id);
      }
      const taken = new Set([...this.players.values()].map((q) => q.look));
      let look = Number.isInteger(m.look) && m.look >= 0 && m.look < LOOKS ? m.look : 0;
      while (taken.has(look)) look = (look + 1) % LOOKS;
      let nm = name; const names = new Set([...this.players.values()].map((q) => q.name.toLowerCase()));
      for (let i = 2; names.has(nm.toLowerCase()); i++) nm = name.slice(0, 10) + ' ' + i;
      p = { id: 'p' + ++this.n, token: key(), name: nm, look, ws: null };
      this.players.set(p.id, p);
    } else if (p.ws && p.ws !== ws) { const old = p.ws; p.ws = null; send(old, { t: 'err', error: 'moved', msg: 'You opened this somewhere else.' }); old.close(); }
    p.ws = ws; ws.pid = p.id;
    send(ws, { t: 'you', id: p.id, token: p.token, code: this.code, look: p.look, name: p.name });
    this.tell();
    if (this.ui.has(p.id)) send(ws, this.ui.get(p.id));
    return {};
  }
  fromPhone(ws, m) {
    const p = this.players.get(ws.pid); if (!p || p.ws !== ws) return;
    if (m.t === 'in') send(this.tv, { t: 'in', id: p.id, d: m.d, run: m.run });
    else if (m.t === 'cmd') send(this.tv, { t: 'cmd', id: p.id, c: m.c });
    else if (m.t === 'look' && Number.isInteger(m.look) && m.look >= 0 && m.look < LOOKS && ![...this.players.values()].some((q) => q.look === m.look)) { p.look = m.look; this.tell(); }
    else if (m.t === 'leave') { this.players.delete(p.id); p.ws = null; ws.close(); this.tell(); }
  }
  drop(ws) {
    if (this.tv === ws) { this.tv = null; this.tell(); return; }
    const p = this.players.get(ws.pid); if (p && p.ws === ws) { p.ws = null; this.tell(); }
  }
}
setInterval(() => { const now = Date.now(); for (const r of rooms.values()) { const any = r.tv || [...r.players.values()].some((p) => p.ws); if (now - r.touched > (any ? 4 * 3600e3 : 15 * 60e3)) { for (const p of r.players.values()) if (p.ws) p.ws.close(); if (r.tv) r.tv.close(); rooms.delete(r.code); } } }, 30000).unref();

function lan() { const all = Object.values(networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal); return (all.find((i) => /^192\.168\./.test(i.address)) || all.find((i) => /^10\./.test(i.address)) || all[0] || {}).address; }
function joinHost(req) {
  const host = req.headers.host || 'localhost:' + PORT, proto = (req.headers['x-forwarded-proto'] || '').split(',')[0].trim() || 'http';
  if (/^(localhost|127\.|\[::1\])/.test(host)) { const ip = lan(); if (ip) return `http://${ip}:${PORT}`; }
  return `${proto}://${host}`;
}

// ---------- sockets ----------
const wss = new WebSocketServer({ noServer: true, maxPayload: 48 * 1024 });
server.on('upgrade', (req, sock, head) => { const p = req.url.split('?')[0], to = p === '/ws' ? wss : p === '/junk/ws' ? junk.wss : null; sock.on('error', () => {}); if (!to) return sock.destroy(); to.handleUpgrade(req, sock, head, (ws) => to.emit('connection', ws, req)); });
const fails = new Map();
wss.on('connection', (ws, req) => {
  ws.alive = true; ws.tokens = 120; ws.last = Date.now();
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress;
  ws.on('pong', () => { ws.alive = true; }); ws.on('error', () => {}); ws.on('close', () => { if (ws.room) ws.room.drop(ws); });
  ws.on('message', (buf, bin) => {
    if (bin) return;
    const now = Date.now();
    const rate = ws.host ? 0.4 : 0.07; // phones: 70 messages a second. TV: 400.
    ws.tokens = Math.min(ws.host ? 800 : 140, ws.tokens + (now - ws.last) * rate); ws.last = now;
    if (ws.tokens < 1) return; ws.tokens--;
    if (!ws.host && ws.room && buf.length > 2048) return;
    let m; try { m = JSON.parse(buf.toString()); } catch { return; }
    if (!m || typeof m !== 'object') return;
    if (m.t === 'ping') return send(ws, { t: 'pong' });
    if (ws.room) { ws.room.touched = now; return ws.host ? ws.room.fromTv(m) : ws.room.fromPhone(ws, m); }
    if (m.t === 'host') {
      let r = m.resume && rooms.get(String(m.resume.code));
      if (r && (r.key !== m.resume.key || (m.resume.fresh && r.tv))) r = null;
      if (!r) { if (rooms.size >= MAX_ROOMS) return send(ws, { t: 'err', msg: 'Every couch is taken. Try again in a few minutes.' }); r = new Room(newCode()); rooms.set(r.code, r); }
      if (r.tv && r.tv !== ws) { const old = r.tv; r.tv = null; old.room = null; old.close(); }
      ws.room = r; ws.host = true; ws.tokens = 800; r.tv = ws; r.touched = now;
      send(ws, { t: 'hosting', code: r.code, key: r.key, url: joinHost(req) }); return r.tell();
    }
    if (m.t === 'join') {
      const f = fails.get(ip), hot = f && now - f.at < 60000;
      if (hot && f.n > 25) return send(ws, { t: 'err', error: 'slow', msg: 'Too many tries. Wait a minute.' });
      const r = rooms.get(String(m.code || '').toUpperCase());
      if (!r) { const g = hot ? f : { n: 0, at: now }; g.n++; fails.set(ip, g); if (fails.size > 5000) fails.clear(); return send(ws, { t: 'err', error: 'code', msg: 'No couch with that code. Check the TV.' }); }
      ws.room = r; const out = r.join(ws, m);
      if (out.error) { ws.room = null; return send(ws, { t: 'err', ...out }); }
      r.touched = now;
    }
  });
});
setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 15000).unref();
process.on('uncaughtException', (e) => console.error('uncaught', e)); process.on('unhandledRejection', (e) => console.error('unhandled', e));
server.listen(PORT, '0.0.0.0', () => console.log(`\n  Living Room Riot is running.\n  On the TV: http://${lan() || 'localhost'}:${PORT}/tv\n  On this computer: http://localhost:${PORT}/tv\n  Phones scan the code on the TV.\n`));
