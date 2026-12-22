// node test/bots.mjs <gameId|all> [--port 4100]
// Plays whole games with robot players at 25x speed, in several nasty situations.
import { readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { ROOT, startServer, client, botPhone, until, wait, rnd } from './lib.mjs';
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const which = process.argv[2] || 'all';
const PORT = Number(arg('port', 4100));
const ids = which === 'all' ? (await readdir(path.join(ROOT, 'games'))).filter((d) => existsSync(path.join(ROOT, 'games', d, 'server.js'))) : [which];
let failed = 0;

const JUNK = [{}, { yes: 'x' }, { pick: '__proto__' }, { text: 5 }, { text: '' }, { text: 'A'.repeat(5000) }, { text: '<img src=x onerror=alert(1)>' }, { choice: -1 }, { choice: 1e9 }, { choice: NaN }, { guess: 1.5 }, { vote: 'constructor' }, { vote: null }, { strokes: 'nope' }, { strokes: [[1e9, 'x']] }, { strokes: Array(9000).fill([1, 2, 3]) }, { id: 'p1' }, { taps: 1e12 }, { done: true }, { answer: [] }];

async function play(id, G, bot, label, n, opts = {}) {
  const scale = opts.scale || 25;
  const srv = await startServer({ port: PORT, scale, only: id });
  const phases = new Set();
  let leak = null, bytes = 0;
  const t0 = Date.now();
  const stop = [];
  try {
    const tv = client(PORT, { t: 'host' }, (m) => {
      if (m.t !== 's' || !m.game) return;
      phases.add(m.game.phase);
      bytes = Math.max(bytes, JSON.stringify(m).length);
      if (bot.check && !leak) leak = bot.check(m.game.v, m.game.phase) || null;
    });
    stop.push(tv);
    const code = (await until(() => tv.hosting, 3000, 'room')).code;
    const b = [];
    for (let i = 0; i < n; i++) { const c = botPhone(PORT, code, 'Bot ' + (i + 1), bot.default, { silent: opts.silent }); b.push(c); stop.push(c); await until(() => c.you, 3000, 'join'); }
    b[0].send({ t: 'cmd', a: 'start' });
    await until(() => tv.state && tv.state.room.stage === 'intro', 3000, 'intro');
    b[0].send({ t: 'cmd', a: 'skip' });
    let timers = [];
    if (opts.fuzz) timers.push(setInterval(() => { const c = b[rnd(n)]; const g = c.state && c.state.game; if (g) c.send({ t: 'in', k: g.key, d: JUNK[rnd(JUNK.length)] }); }, 15));
    if (opts.flaky) timers.push(setInterval(async () => { const i = 1 + rnd(n - 1); const c = b[i]; if (!c.you) return; const tok = c.you.token; c.close(); await wait(rnd(1500)); b[i] = botPhone(PORT, code, 'x', bot.default, { token: tok }); stop.push(b[i]); }, 700));
    if (opts.quit) setTimeout(() => { b[n - 1].close(); b[n - 2].send({ t: 'leave' }); }, 900);
    if (opts.skip) timers.push(setInterval(() => b[0].send({ t: 'cmd', a: 'skip' }), 60));
    if (opts.crowd) { for (let i = 0; i < 3; i++) stop.push(client(PORT, { t: 'join', code, name: 'Aud' + i }, (m, c) => { if (m.t === 's' && m.game && bot.crowdBot) { const d = bot.crowdBot(m.game.v, { phase: m.game.phase, rand: rnd }); if (d) c.send({ t: 'in', k: m.game.key, d }); } })); }
    if (opts.pause) setTimeout(async () => { b[0].send({ t: 'cmd', a: 'pause' }); await wait(1000); b[0].send({ t: 'cmd', a: 'resume' }); }, 700);
    const last = await until(() => { if (tv.state.room.stage === 'lobby') throw new Error('fell back to lobby (the game crashed)'); return tv.state.room.stage === 'results' && tv.state.room.results; }, 90000, 'results (last phase ' + [...phases].pop() + ')');
    timers.forEach(clearInterval);
    if (last.board.some((r) => !Number.isFinite(r.score))) throw new Error('bad score ' + JSON.stringify(last.board));
    if (leak) throw new Error('secret leaked to the TV: ' + leak);
    if (/crashed|view error|uncaught|unhandled/.test(srv.errors())) throw new Error('server errors:\n' + srv.errors().slice(0, 1500));
    console.log(`  ok   ${label.padEnd(30)} ${((Date.now() - t0) * scale / 60000).toFixed(1)} game-min, top ${last.board[0].score}, biggest TV message ${(bytes / 1024).toFixed(0)} KB, phases: ${[...phases].join(' ')}`);
  } catch (e) { failed++; console.log(`  FAIL ${label}: ${e.message}\n${srv.errors().slice(0, 1500)}`); }
  stop.forEach((c) => c.close());
  srv.stop();
  await wait(60);
}

for (const id of ids) {
  const G = (await import(path.join(ROOT, 'games', id, 'server.js'))).default;
  const bot = await import(path.join(ROOT, 'games', id, 'bot.js'));
  console.log(id);
  await play(id, G, bot, 'fewest players', G.meta.min);
  await play(id, G, bot, 'full room + audience + pause', G.meta.max, { crowd: true, pause: true });
  await play(id, G, bot, 'nobody answers', G.meta.min + 1, { silent: true });
  await play(id, G, bot, 'phones dropping constantly', 6, { flaky: true });
  await play(id, G, bot, 'two people leave', Math.max(5, G.meta.min + 2), { quit: true });
  await play(id, G, bot, 'garbage input', 5, { fuzz: true });
  await play(id, G, bot, 'skipping everything', 5, { skip: true });
}
console.log(failed ? `\n${failed} FAILED` : '\nAll good.');
process.exit(failed ? 1 : 0);
