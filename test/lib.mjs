import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const rnd = (n) => Math.floor(Math.random() * n);

export async function startServer({ port, scale = 1, only, dist }) {
  const env = { ...process.env, PORT: String(port), TIME_SCALE: String(scale) };
  if (only) env.ONLY_GAME = only;
  if (dist) env.DIST = dist;
  const p = spawn('node', ['server/index.js'], { cwd: ROOT, env });
  let log = '', err = '';
  p.stdout.on('data', (d) => { log += d; });
  p.stderr.on('data', (d) => { err += d; });
  for (let i = 0; i < 100 && !log.includes('Phones scan'); i++) { if (p.exitCode != null) throw new Error('server died:\n' + err); await wait(50); }
  return { stop: () => p.kill(), errors: () => err };
}
export function client(port, hello, onMsg) {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`);
  const c = { ws, state: null, send: (o) => { if (ws.readyState === 1) ws.send(JSON.stringify(o)); }, close: () => ws.close() };
  ws.on('open', () => c.send(hello));
  ws.on('message', (b) => { const m = JSON.parse(b); if (m.t === 's') c.state = m; if (m.t === 'you') c.you = m; if (m.t === 'hosting') c.hosting = m; if (m.t === 'err') c.err = m; if (onMsg) onMsg(m, c); });
  ws.on('error', () => {});
  return c;
}
export async function until(f, ms = 5000, what = 'condition') { const t = Date.now(); while (Date.now() - t < ms) { const v = f(); if (v) return v; await wait(10); } throw new Error('timed out waiting for ' + what); }

/** A phone run by a game's bot.js. */
export function botPhone(port, code, name, bot, { delay = [20, 120], silent = false, avatar, token } = {}) {
  let busy = '';
  const c = client(port, { t: 'join', code, name, avatar, token }, (m) => {
    if (m.t !== 's' || silent) return;
    act();
  });
  function act() {
    const g = c.state && c.state.game;
    if (!g || g.crowd || c.state.room.paused) return;
    const sig = g.key + JSON.stringify(g.v);
    if (busy === sig) return;
    busy = sig;
    setTimeout(() => {
      const now = c.state && c.state.game;
      if (!now || now.key !== g.key) return;
      const d = bot(now.v, { phase: now.phase, me: c.you.id, rand: rnd, players: c.state.room.players });
      if (d) for (const x of Array.isArray(d) ? d : [d]) c.send({ t: 'in', k: now.key, d: x });
    }, delay[0] + rnd(delay[1] - delay[0]));
  }
  return c;
}
