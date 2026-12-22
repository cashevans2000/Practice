// The whole game without a single picture. env: players, after, now, rand, pick, shuffle, ui, fx, on(event, data), countdown(fn, from), finish(rows, title)
import { deal, what, the, SETS, THEMES, TREASURES, SPARES, PLACES } from './pool.js';
export const TUNE = {
  flights: [ // per: controls on a phone. dur: seconds for an order, at the start and at the end. gap: rest between orders.
    { len: 62, per: 3, dur: [14, 11], gap: [1.8, 1.1], events: [30] },
    { len: 66, per: 4, dur: [12.5, 9.5], gap: [1.5, 0.8], events: [20, 45] },
    { len: 70, per: 4, dur: [11.2, 8.4], gap: [1.2, 0.6], events: [18, 46] },
  ],
  start: 60, none: 0.25, 
  // how fast we sink, by players (3 to 8) and flight. Fitted with robots: honest crews land alive about 7 times in 10, with a Sinker about half
  sink: { fair: [[1.35, 1.4, 1.53], [1.42, 1.56, 1.59], [1.5, 1.55, 1.7], [1.5, 1.6, 1.7], [1.55, 1.6, 1.7], [1.6, 1.62, 1.78]], evil: [[0.73, 0.76, 0.8], [1.02, 0.99, 1.07], [1.17, 1.17, 1.2], [1.28, 1.3, 1.43], [1.32, 1.33, 1.5], [1.36, 1.4, 1.5]] }, lift: [2.5, 2.7, 2.9], miss: 4.4, back: 3.2, rope: 4.5, team: 4, slacker: 2.8, cool: 14, first: 9,
};
const EVENTS = ['gulls', 'zap', 'leak', 'custard'];
export const EV_FAIL = { gulls: 'fed the gulls', zap: 'touched the lightning', leak: 'let the leak win', custard: 'sat there covered in custard' };
const mix = (a, b, k) => a + (b - a) * k, isInt = (n) => typeof n === 'number' && n === Math.floor(n);
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : n + ' times');

export function createRules(env) {
  const { players, after, now, rand, pick, shuffle, on } = env, T = TUNE, chance = (p) => Math.random() < p;
  const P = {}, ids = players.map((p) => p.id), bag = shuffle(TREASURES), places = shuffle(PLACES);
  players.forEach((p, i) => { P[p.id] = { id: p.id, name: p.name, bot: p.bot, on: p.on !== false, score: 0, treasure: bag[i], lost: [], panel: [], ord: null, sum: { sank: 0, crash: 0, fooled: 0, caught: 0, wrong: 0, dead: 0, did: 0, slack: 0, nobody: 0 } }; });
  const G = { P, ids, phase: 'pack', fl: 0, alt: T.start, t: 0, len: 60, going: false, sinker: null, place: places[0], ev: null, clues: [], until: 0, crashed: false, theme: null, orders: [], fakes: [], result: null };
  let token = 0, next = null, uid = 1, evAt = [], glitchAt = 0, log = null;
  const live = () => ids.filter((id) => P[id].on), share = () => 4 / Math.max(3, live().length), F = () => T.flights[G.fl - 1];
  const all = () => ids.forEach(push);
  function to(phase, secs, then) { const k = ++token; G.phase = phase; G.until = now() + secs; next = then; all(); on('phase', phase); after(secs * 1000, () => { if (k === token) then(); }); }
  const hurry = (secs) => { const k = token, then = next; if (G.until - now() > secs) { G.until = now() + secs; after(secs * 1000, () => { if (k === token) then(); }); } };

  // ---------- what each phone sees ----------
  function push(id) {
    const p = P[id], left = Math.max(0, Math.round((G.until - now()) * 10) / 10); let s = { ph: G.phase, fl: G.fl, left };
    if (G.phase === 'pack') s.t = p.treasure;
    else if (G.phase === 'brief') { s.role = G.sinker === id ? 'sinker' : 'loyal'; s.t = p.treasure; s.seen = p.seen ? 1 : 0; }
    else if (G.phase === 'fly') {
      s.role = G.sinker === id ? 'sinker' : 'loyal'; s.go = G.going ? 1 : 0;
      s.panel = p.panel.map((c) => ({ i: c.id, k: c.k, n: c.lab, o: c.o, v: c.v, g: c.grease ? 1 : 0, w: c.lab !== c.n ? 1 : 0 }));
      const o = p.ord; s.ord = o ? { i: o.i, n: o.c.n, a: what(o.c, o.v), left: Math.max(0, Math.round(o.left * 10) / 10), tot: o.tot } : null;
      if (o && o.fake) s.ord.dot = 1; // only the Sinker ever has these
      s.cd = Math.max(0, Math.round((p.cool - G.t) * 10) / 10);
      if (G.ev) s.ev = { i: G.ev.i, k: G.ev.k, warn: Math.max(0, Math.round((G.ev.warn - G.ev.t) * 10) / 10), left: Math.max(0, Math.round((G.ev.warn + G.ev.dur - G.ev.t) * 10) / 10), x: G.ev.x };
      if (p.bot) s.heard = G.orders.concat(G.fakes).filter((q) => q.said && q.c.owner === id).map((q) => ({ i: q.i, c: p.panel.indexOf(q.c), v: q.v }));
    } else if (G.phase === 'argue') { s.ready = p.ready ? 1 : 0; s.hurt = G.crashed ? 1 : 0; }
    else if (G.phase === 'vote') { s.who = ids.filter((x) => x !== id); s.mine = p.vote || null; if (p.bot) s.sus = G.clues.map((c) => c.who).filter((x) => x && x !== id); }
    else if (G.phase === 'verdict') s.boot = G.result.out.indexOf(id) >= 0 ? p.treasure[1] : null;
    else if (G.phase === 'score') { s.got = p.got; s.why = p.why; s.score = p.score; s.rank = 1 + ids.filter((x) => P[x].score > p.score).length; }
    env.ui(id, s);
  }

  // ---------- flight ----------
  function brief() {
    G.fl++; const f = F(); G.place = places[(G.fl - 1) % places.length]; G.crashed = false; G.alt = T.start; G.t = 0; G.len = f.len; G.going = false; G.orders = []; G.fakes = []; G.ev = null; G.clues = []; G.result = null;
    const can = live(); G.sinker = null;
    if (!chance(T.none)) { const w = []; can.forEach((id) => { for (let i = 0; i < Math.max(1, 3 - P[id].sum.sank); i++) w.push(id); }); G.sinker = w.length ? pick(w) : null; }
    G.theme = G.fl === 3 ? pick(THEMES) : null;
    const per = f.per === 4 && ids.length >= 7 && G.fl < 3 ? 3 : f.per, d = deal(ids, per, G.theme, env);
    ids.forEach((id) => { const p = P[id]; p.panel = d[id].map((c) => ({ id: uid++, k: c.k, n: c.n, lab: c.n, o: c.o, v: SETS[c.k] ? rand(c.o.length) : 0, owner: id, ign: 0, boom: 0, idle: 0, slick: 0, grease: false })); p.ord = null; p.wait = 0.3 + rand(16) / 10; p.cool = T.first; p.seen = p.ready = false; p.vote = null; p.act = 0; p.s = { got: 0, done: 0, dead: 0, own: 0, slack: [], idle: 0, screws: 0 }; });
    evAt = f.events.map((x) => x + rand(7) - 3); G.last = null; glitchAt = 8 + rand(6); log = { ropes: [], fakes: 0, tricks: [0, 0, 0] };
    if (G.sinker) P[G.sinker].sum.sank++;
    to('brief', 14, board);
  }
  function board() { const k = ++token; G.phase = 'fly'; G.until = now() + 999; all(); on('phase', 'fly'); env.countdown(() => { if (k !== token) return; G.going = true; all(); on('off'); }, 4); }
  const gravity = () => { const k = Math.max(3, Math.min(8, live().length)) - 3; return T.sink[G.sinker ? 'evil' : 'fair'][k][G.fl - 1]; };
  const slow = () => Math.min(1, G.t / G.len);
  function busy(c) { return G.orders.some((o) => o.c === c) || G.fakes.some((o) => o.c === c); }
  function give(id) {
    const p = P[id], f = F(), evil = G.sinker === id; let c = [];
    const mine = chance(0.18); live().forEach((x) => { if (mine === (x === id)) c = c.concat(P[x].panel.filter((q) => !busy(q))); });
    if (!c.length) live().forEach((x) => { c = c.concat(P[x].panel.filter((q) => !busy(q) && (!evil || x !== id))); });
    if (!c.length) { p.wait = 1; return; }
    const fake = evil && !mine && (p.real >= 2 || chance(0.5)); if (evil) p.real = fake ? 0 : (p.real || 0) + 1;
    const q = fake ? pick(c.filter((x) => x.owner !== id).length ? c.filter((x) => x.owner !== id) : c) : pick(c); let v = 0; if (SETS[q.k]) { v = rand(q.o.length - 1); if (v >= q.v) v++; }
    const tot = mix(f.dur[0], f.dur[1], slow()), o = { i: uid++, c: q, v, id, left: tot, tot, fake, said: false, talk: 0.9 + rand(12) / 10, mum: false };
    p.ord = o; (fake ? G.fakes : G.orders).push(o); if (!fake) p.s.got++; else log.fakes++;
    push(id); on('order', { id, o });
  }
  function drop(o) { G.orders = G.orders.filter((x) => x !== o); G.fakes = G.fakes.filter((x) => x !== o); const p = P[o.id]; if (p.ord === o) p.ord = null; p.wait = mix(F().gap[0], F().gap[1], slow()) + rand(8) / 10; const w = P[o.c.owner]; if (w.bot && o.id !== w.id) push(w.id); }
  function move(d) { G.alt = Math.max(0, Math.min(100, G.alt + d)); if (G.alt <= 0 && G.going) crash(); }
  function act(p, i, v) {
    const c = p.panel[i]; if (!c) return; if (SETS[c.k]) { if (!isInt(v) || v < 0 || v >= c.o.length) return; } else v = 0;
    p.act = G.t;
    if (c.grease) { c.grease = false; env.fx(p.id, { slip: c.id, v: c.v }); push(p.id); return; }
    c.v = v; const hit = (o) => o.c === c && o.v === v, o = G.orders.filter(hit)[0], fk = G.fakes.filter(hit)[0];
    if (o) {
      P[o.id].s.done++; P[o.id].sum.did++; p.sum.did++; drop(o); env.fx(o.id, { done: 1 });
      if (G.t > 10 && chance(G.sinker ? 0.03 : 0.07)) boom(c); else { env.fx(p.id, { ok: c.id }); on('done', { id: o.id }); move(T.lift[G.fl - 1] * share()); }
      push(o.id); if (p.id !== o.id) push(p.id);
    } else if (fk) { drop(fk); env.fx(fk.id, { done: 1 }); boom(c); push(fk.id); push(p.id); }
    else { c.idle++; p.s.idle++; }
  }
  function boom(c) { c.boom++; env.fx(c.owner, { boom: c.id }); on('boom', { n: c.n }); move(-T.back * share()); }
  function missed(o) {
    const p = P[o.id]; drop(o); if (o.fake) { env.fx(o.id, { dead: 1 }); push(o.id); return; }
    p.s.dead++; p.sum.dead++; o.c.ign++; if (o.c.owner === o.id) p.s.own++;
    env.fx(o.id, { dead: 1 }); on('miss', { id: o.id, n: o.c.n }); push(o.id); move(-T.miss * share());
  }
  // The same three accidents happen by themselves and on purpose. Nothing says which.
  function accident(kind, by) {
    const v = live().filter((id) => id !== by), p = P[v.length ? pick(v) : ids[0]];
    if (kind === 0) { const wanted = p.panel.filter((c) => !c.grease), hot = wanted.filter(busy), c = pick(hot.length && chance(0.7) ? hot : wanted); if (!c) return; c.grease = true; c.slick++; env.fx(p.id, { grease: c.id }); push(p.id); }
    else if (kind === 1) { const c = shuffle(p.panel.filter((x) => x.lab === x.n)).slice(0, 2); if (c.length < 2) return; const f = G.fl; c[0].lab = c[1].n; c[1].lab = c[0].n; env.fx(p.id, { swap: [c[0].id, c[1].id] }); push(p.id); after(9000, () => { if (G.fl !== f) return; c.forEach((x) => { x.lab = x.n; }); if (G.phase === 'fly') push(p.id); }); }
    else { let idle = null; live().forEach((id) => { const g = G.t - P[id].act; if (g > 5 && (!idle || g > idle.g)) idle = { id, g }; }); log.ropes.push({ t: Math.round(G.t), idle }); on('rope'); move(-T.rope); }
  }
  function startEvent() {
    let k = pick(EVENTS.filter((e) => e !== G.last)); G.last = k; const dur = k === 'zap' ? 3.2 : 5.4;
    G.ev = { i: uid++, k, t: 0, warn: k === 'zap' ? 1.9 : 1.3, dur, x: rand(3), ok: {}, bad: {}, p: {} }; on('event', k); all();
  }
  function endEvent() {
    const e = G.ev, fail = live().filter((id) => (e.k === 'zap' ? e.bad[id] : !e.ok[id])); G.ev = null;
    fail.forEach((id) => { P[id].s.slack.push(e.k); P[id].sum.slack++; }); on('eventEnd', { k: e.k, fail, all: fail.length === live().length }); all();
    move(fail.length ? -Math.min(11, fail.length * T.slacker * share()) : T.team);
  }
  function sim(dt) {
    if (G.phase !== 'fly' || !G.going) return;
    if (G.ev) { const e = G.ev; e.t += dt; const L = live(); if (e.t >= e.warn + e.dur + 0.35 || (e.k !== 'zap' && L.length && L.every((id) => e.ok[id]))) endEvent(); return; }
    G.t += dt; move(-gravity() * (0.55 + 0.9 * G.alt / 100) * dt); if (!G.going) return;
    if (evAt.length && G.t > evAt[0] && G.t < G.len - 6) { evAt.shift(); startEvent(); return; }
    if (G.t > glitchAt && G.t < G.len - 4) { glitchAt = G.t + (G.sinker ? 15 : 8.5) + rand(5); accident(rand(3), null); if (!G.going) return; }
    for (const id of ids) {
      const p = P[id]; if (!p.on) continue; const o = p.ord;
      if (o) { o.left -= dt; if (!o.said && !o.mum && o.tot - o.left > o.talk) { o.said = true; on('say', { id, o }); if (P[o.c.owner].bot) push(o.c.owner); } if (o.left < -0.35) { missed(o); if (!G.going) return; } }
      else if ((p.wait -= dt) <= 0 && G.t < G.len - 5) give(id);
    }
    if (G.t >= G.len) { G.going = false; G.orders = []; G.fakes = []; ids.forEach((id) => { P[id].ord = null; }); to('land', 4.2, argue); }
  }
  function crash() { G.alt = 0; G.going = false; G.crashed = true; G.ev = null; G.orders = []; G.fakes = []; ids.forEach((id) => { P[id].ord = null; P[id].sum.crash++; }); to('crash', 7, argue); }

  // ---------- argument ----------
  function clues() {
    const out = [], kind = (x) => x.replace(/^.*?(ignored|backfired|rope went|Grease|orders died|kept playing|kept fiddling|own phone|got done).*$/i, '$1'), add = (w, who, text) => out.push({ w: w * (0.6 + Math.random() * 0.8), who, text }), nm = (id) => P[id].name;
    ids.forEach((id) => {
      const p = P[id], s = p.s;
      p.panel.forEach((c) => {
        if (c.ign) add(c.ign * 3 - 1, id, `${the(c.n)} was ignored ${times(c.ign)}. It is on ${nm(id)}'s phone.`);
        if (c.boom) add(5 + c.boom, id, `${the(c.n)} backfired${c.boom > 1 ? ' ' + times(c.boom) : ''}. ${nm(id)} was the one touching it.`);
        if (c.slick) add(3, id, `Grease on ${nm(id)}'s ${c.n.replace(/^The /, '')}. Grease does not walk.`);
        if (c.idle >= 4) add(2.5, id, `${nm(id)} kept playing with ${the(c.n).replace(/^The /, 'the ')}. Nobody asked.`);
      });
      if (s.dead >= 2) add(s.dead * 2, id, `${s.dead} of ${nm(id)}'s orders died. Did anybody hear a shout?`);
      if (s.own) add(5, id, `${nm(id)} missed an order for their own phone.`);
      if (s.got >= 5 && !s.dead) add(4, id, `Every single order ${nm(id)} had got done. Who does that?`);
      if (s.slack.length) add(4, id, `${nm(id)} ${EV_FAIL[s.slack[0]]}.`);
    });
    const fid = ids.filter((id) => P[id].s.screws >= 2); if (fid.length >= 2) add(6, fid[0], `${fid.length > 2 ? fid.length + ' people' : nm(fid[0]) + ' and ' + nm(fid[1])} kept fiddling with their screws.`);
    log.ropes.forEach((r) => add(6, r.idle ? r.idle.id : null, r.idle ? `A rope went at ${r.t} seconds. ${nm(r.idle.id)} had done nothing for ${Math.round(r.idle.g)} seconds.` : `A rope went at ${r.t} seconds. Everybody looked very busy.`));
    add(0.5, null, 'The balloon is made of curtains. Maybe it was that.');
    add(0.4, null, 'Everyone did their best, which is worrying.'); add(0.3, null, 'No other evidence. The gulls ate it.');
    const got = [], n = {}, seen = {}; out.sort((a, b) => b.w - a.w).forEach((c) => { if (got.length >= 4 || (c.who && (n[c.who] || 0) >= (got.length < 3 ? 1 : 2)) || seen[kind(c.text)] >= (kind(c.text) === 'ignored' ? 2 : 1)) return; seen[kind(c.text)] = (seen[kind(c.text)] || 0) + 1; n[c.who] = (n[c.who] || 0) + 1; got.push(c); });
    return got.map((c) => ({ who: c.who, text: c.text }));
  }
  function argue() { G.clues = clues(); to('argue', 25, () => to('vote', 13, verdict)); }
  function verdict() {
    const n = {}, votes = []; ids.forEach((id) => { const v = P[id].vote; if (v) { n[v] = (n[v] || 0) + 1; votes.push({ id, v }); } });
    const top = Math.max(0, ...Object.keys(n).map((k) => n[k])); let out = Object.keys(n).filter((k) => n[k] === top); const split = out.length > 1;
    if (out.indexOf('none') >= 0 || top < 2 || out.length > 2) out = [];
    G.result = { votes: shuffle(votes), n, out, nobody: n.none === top && top > 0 && !split, lost: {} };
    out.forEach((id) => { G.result.lost[id] = P[id].treasure; });
    to('verdict', 4.6 + votes.length * 0.45 + (out.length ? 4.2 : 1.2), truth);
  }
  function truth() {
    const r = G.result; r.out.forEach((id) => { const p = P[id]; p.lost.push(p.treasure); p.treasure = SPARES[Math.min(SPARES.length - 1, p.lost.length - 1)]; });
    r.sinker = G.sinker; r.fakes = log.fakes; r.tricks = log.tricks; points(); to('truth', 8.5, () => to('score', 8, () => (G.fl < 3 ? brief() : over())));
  }
  function points() {
    const x = G.fl === 3 ? 2 : 1, alt = Math.round(G.alt), s = G.sinker, per = ids.length <= 4 ? 12 : ids.length <= 6 ? 8 : 6;
    ids.forEach((id) => {
      const p = P[id], why = []; let got = 0; const add = (n, t) => { if (n > 0) { got += n * x; why.push([n * x, t]); } };
      if (id === s) {
        const fooled = ids.filter((q) => q !== s && P[q].on && P[q].vote !== s).length; p.sum.fooled += fooled;
        add(Math.round((100 - alt) / 3), G.crashed ? 'for the crash' : 'for sinking low'); add(fooled * per, 'for fooling ' + fooled);
      } else {
        if (G.crashed) add(Math.round(G.t / 4), 'for lasting ' + Math.round(G.t) + ' seconds'); else add(alt, 'for height');
        if (s && p.vote === s) { add(35, 'for catching ' + P[s].name); p.sum.caught++; }
        if (!s && p.vote === 'none') { add(40, 'for trusting everyone'); p.sum.nobody++; }
        if (G.result.out.indexOf(id) >= 0) { add(20, 'to say sorry'); p.sum.wrong++; }
      }
      p.got = got; p.why = why; p.score += got;
    });
  }
  function note(p) {
    const s = p.sum, lost = p.lost[0], c = [];
    if (s.sank && s.fooled >= s.sank * (live().length - 1)) c.push(`Sank us ${times(s.sank)} and nobody noticed.`);
    if (s.wrong >= 2) c.push(`Blamed for everything. Did none of it.`);
    if (s.wrong && lost) c.push(`Lost ${lost[1]} for no reason.`);
    if (s.caught >= 2) c.push(`Caught the Sinker ${times(s.caught)}.`);
    if (s.sank && lost) c.push(`Got caught. Lost ${lost[1]}.`);
    if (s.dead >= 9) c.push(`${s.dead} orders died in those hands.`);
    if (s.slack >= 2) c.push(`Useless in ${s.slack} emergencies.`);
    if (s.nobody) c.push('Said nobody did it. Was right.');
    if (s.sank) c.push(`Took the ground's money ${times(s.sank)}.`);
    if (s.caught) c.push('Smelled the Sinker.');
    c.push(`Got ${s.did} things done. Still sank.`.replace('Still sank', s.crash ? 'We still crashed' : 'Barely'));
    return c[0];
  }
  function over() { token++; G.phase = 'over'; env.finish(ids.map((id) => ({ id, score: P[id].score, note: note(P[id]) }))); }

  // ---------- phones talking ----------
  function input(id, d) {
    const p = P[id]; if (!p || !d || typeof d !== 'object') return;
    if (G.phase === 'brief') { if (d.peek === 1 && !p.seen) { p.seen = true; on('seen', id); if (live().every((x) => P[x].seen)) hurry(Math.max(1.2, G.until - now() - 9)); } }
    else if (G.phase === 'fly' && G.going) {
      if (G.ev) {
        const e = G.ev; if (d.e !== e.i || e.t < e.warn - 0.2) return;
        if (e.k === 'zap') { if (d.bad === 1 && e.t > e.warn + 0.3 && !e.bad[id]) { e.bad[id] = 1; on('slip', id); } }
        else if (typeof d.p === 'number' && d.p >= 0 && d.p <= 1) { e.p[id] = d.p; if (d.p >= 1 && !e.ok[id]) { e.ok[id] = 1; on('good', id); } }
      } else if (isInt(d.c)) act(p, d.c, d.v);
      else if (isInt(d.scr) && d.scr >= 0 && d.scr < 3) { p.s.screws++; if (G.t >= p.cool) { p.cool = G.t + T.cool; if (G.sinker === id) { log.tricks[d.scr]++; accident(d.scr, id); } if (G.going) push(id); } // everybody's screws recharge, only the Sinker's do anything
      }
      else if (isInt(d.mum) && p.bot && p.ord && p.ord.i === d.mum) p.ord.mum = true;
    } else if (G.phase === 'argue') { if (d.ready === 1 && !p.ready) { p.ready = true; push(id); on('ready', id); if (live().every((x) => P[x].ready)) hurry(0.8); } }
    else if (G.phase === 'vote') { if ((d.vote === 'none' || (P[d.vote] && d.vote !== id)) && !p.vote) { p.vote = d.vote; push(id); on('voted', id); if (live().every((x) => P[x].vote)) hurry(0.9); } }
  }
  function gone(id) { const p = P[id]; if (!p) return; p.on = false; G.orders.concat(G.fakes).forEach((o) => { if (o.id === id || o.c.owner === id) { drop(o); push(o.id); } }); on('gone', id); if (G.phase === 'vote' && live().length && live().every((x) => P[x].vote)) hurry(0.9); }
  function back(id) { const p = P[id]; if (!p) return; p.on = true; p.wait = 1; push(id); on('back', id); }
  return { G, sim, input, gone, back, push, start() { to('pack', 3.4 + ids.length * (ids.length > 5 ? 0.75 : 1), brief); } };
}
