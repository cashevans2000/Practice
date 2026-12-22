// Rooms under abuse: node test/server.mjs [port]
import { spawn } from 'node:child_process'; import WebSocket from 'ws'; import assert from 'node:assert';
const port = process.argv[2] || 4300, wait = (ms) => new Promise((r) => setTimeout(r, ms));
const srv = spawn('node', ['server/index.js'], { env: { ...process.env, PORT: port } }); let err = ''; srv.stderr.on('data', (d) => { err += d; }); await wait(600);
const C = async (hello) => { const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`), c = { ws, log: [], send: (o) => ws.send(typeof o === 'string' ? o : JSON.stringify(o)), last: (t) => c.log.filter((m) => m.t === t).pop() }; ws.on('message', (b) => c.log.push(JSON.parse(b))); ws.on('error', () => {}); await new Promise((r) => ws.on('open', r)); if (hello) c.send(hello); await wait(60); return c; };
const tv = await C({ t: 'host' }), { code, key } = tv.last('hosting');
const P = []; for (let i = 0; i < 8; i++) P.push(await C({ t: 'join', code: code.toLowerCase(), name: i < 2 ? 'Same Name' : 'P' + i, look: 3 }));
const pl = tv.last('players').players; assert.equal(pl.length, 8); assert.equal(new Set(pl.map((p) => p.look)).size, 8, 'every gremlin once'); assert.equal(new Set(pl.map((p) => p.name)).size, 8, 'names differ');
assert.equal((await C({ t: 'join', code, name: 'Ninth' })).last('err').error, 'full'); assert.equal((await C({ t: 'join', code: 'ZZZZ', name: 'x' })).last('err').error, 'code');
tv.send({ t: 'stage', s: { stage: 'play', run: 5, game: 'x', ids: pl.map((p) => p.id) } }); tv.send({ t: 'ui', id: pl[0].id, s: { secret: 1 }, run: 5 }); await wait(80);
assert.deepEqual(P[0].last('ui').s, { secret: 1 }); assert(!P[1].last('ui'), 'secrets stay on one phone');
const tok = P[0].last('you').token; P[0].ws.terminate(); await wait(80); assert.equal(tv.last('players').players[0].on, false); assert.equal(tv.last('players').vip, pl[1].id, 'next person takes over');
const back = await C({ t: 'join', code, token: tok, name: 'whatever' }); assert.equal(back.last('you').id, pl[0].id); assert.deepEqual(back.last('ui').s, { secret: 1 }, 'phone redraws after reconnect');
const n = tv.log.length; P[1].send({ t: 'ui', id: '*', s: 1 }); P[1].send({ t: 'stage', s: { stage: 'end' } }); P[1].send('{bad'); P[1].send('null'); P[1].send({ t: 'in', d: { a: 'x'.repeat(5000) } }); P[1].send({ t: 'look', look: 99 }); await wait(80); assert.equal(tv.log.length, n, 'phones cannot act as the TV');
for (let i = 0; i < 2000; i++) P[2].send({ t: 'in', d: i }); await wait(200); assert(tv.log.filter((m) => m.t === 'in').length < 220, 'flood is limited');
P[3].send({ t: 'in', d: { hi: 1 } }); await wait(50); assert(tv.log.some((m) => m.t === 'in' && m.d && m.d.hi), 'others still work');
tv.ws.terminate(); await wait(80); assert.equal(back.last('room').tv, false); const thief = await C({ t: 'host', resume: { code, key: 'nope' } }); assert.notEqual(thief.last('hosting').code, code); const tv2 = await C({ t: 'host', resume: { code, key } }); assert.equal(tv2.last('hosting').code, code); assert.equal(back.last('room').tv, true);
const r = await fetch(`http://127.0.0.1:${port}/..%2f..%2fpackage.json`); assert.equal(r.status, 404); assert.equal((await fetch(`http://127.0.0.1:${port}/healthz`)).status, 200);
assert.equal(err, ''); console.log('server: all good'); srv.kill(); process.exit(0);
