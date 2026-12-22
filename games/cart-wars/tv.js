import './tv.css';
import { makeWorld } from './world.js';
import { makeScene, TEAMS } from './scene.js';
import { makeSounds } from './sounds.js';

const ROUNDS = [
  { name: 'The roof', rule: 'Ram them over the edge. Mind the fans.', mean: 'The roof is falling off!' },
  { name: 'The freezer broke', rule: 'Everything is ice. The chicken does not brake.', mean: 'The ice is cracking!' },
  { name: 'Checkout', rule: 'The floor moves. Groceries fall. Look up.', mean: 'The belts went backwards!' },
];
const DUMP = 3, SELF = -1, COUPON = 4, MAXC = 3;
const HIT = [(a, b) => `${a} dumped ${b}`, (a, b) => `${a} threw out ${b}`, (a, b) => `${a} evicted ${b}`, (a, b) => `${b} got binned by ${a}`, (a, b) => `${a} took out the trash: ${b}`];
const ALONE = [(b) => `${b} forgot about the edge`, (b) => `${b} drove off. Nobody touched them.`, (b) => `${b} checked out early`, (b) => `${b} did that all alone`];
const WHY = { chicken: (b) => `The chicken got ${b}`, goose: (b) => `The goose cannot drive. Bye, ${b}`, roof: (b) => `The roof left without ${b}` };

export default function start(ctx) {
  const { h, root, players } = ctx, N = players.length, calm = ctx.calm();
  const P = {}; players.forEach((p) => { P[p.id] = { score: 0, dumps: 0, falls: 0, self: 0, hops: 0, rockets: 0, goose: 0, on: p.on !== false, card: 0, called: false, note: '' }; });
  const view = h('div.cw-view'), tags = h('div.cw-tags'), hud = h('div.cw-hud'), clock = h('div.cw-clock'), call = h('div.cw-call'), over = h('div.cw-over');
  root.appendChild(view); [tags, hud, clock, call, over].forEach((e) => root.appendChild(e));
  let scene = null, dead = false, w = null, pairs = [], phase = 'team', round = -1, slow = 0, slowWait = 0, seeT = 0, callT = 0, tagEls = [], scoreEls = {}, rat = null, pot = 0, order = ctx.shuffle(players.map((p) => p.id)), pick = -1, last = -1;
  const snd = makeSounds(ctx), name = (id) => ctx.player(id).name, both = (ids) => (ids[0] === ids[1] ? [ids[0]] : ids).map(name).join(' and ');
  makeScene(ctx, view).then((s) => { if (dead) return s.destroy(); scene = s; if (w) s.level(w, pairs); }).catch((e) => console.error(e));

  // ---------- who rides with whom: everyone meets everyone before anyone repeats ----------
  function pairUp(r) {
    if (N === 2) return order.map((id) => ({ home: [id, id] }));
    const a = order.slice(); if (a.length % 2) a.push(null); const m = a.length, rest = a.slice(1), out = [];
    for (let i = 0; i < r % (m - 1); i++) rest.unshift(rest.pop());
    const ring = [a[0]].concat(rest); for (let i = 0; i < m / 2; i++) { let p = [ring[i], ring[m - 1 - i]]; if (r % 2 !== i % 2) p.reverse(); if (p[0] == null) p = [p[1], p[1]]; if (p[1] == null) p = [p[0], p[0]]; out.push({ home: p }); }
    return ctx.shuffle(out);
  }
  /** If a phone goes dark, the partner gets both wheels until it comes back. */
  function seats() { pairs.forEach((t) => { const [a, b] = t.home; t.pids = a === b || P[a].on === P[b].on ? [a, b] : P[a].on ? [a, a] : [b, b]; const c = w && w.carts[pairs.indexOf(t)]; if (c && c.pids.join() !== t.pids.join()) { c.pids = t.pids; c.solo = t.pids[0] === t.pids[1]; c.L = c.R = 0; c.press = null; } }); }
  const teamOf = (id) => { for (let i = 0; i < pairs.length; i++) if (pairs[i].home.indexOf(id) >= 0) return i; return 0; };
  const mateOf = (id) => { const t = pairs[teamOf(id)].home; return t[0] === t[1] ? null : t[0] === id ? t[1] : t[0]; };

  // ---------- phones ----------
  const sent = {};
  function sync() {
    players.forEach((p) => {
      const q = P[p.id], ti = teamOf(p.id), t = pairs[ti], c = w && w.carts[ti], solo = t.pids[0] === t.pids[1], mate = mateOf(p.id);
      const s = { p: phase, r: round, team: ti, side: solo ? 'B' : t.pids[0] === p.id ? 'L' : 'R', mate, away: !!mate && !P[mate].on, score: q.score, down: !!c && c.state !== 'on', cool: !!c && c.cool > 0, goose: !!(w && w.goose && w.goose.on && w.goose.c === c), card: q.card, worth: mate ? COUPON : COUPON / 2, call: q.card > 0 && !!mate, called: q.called };
      const j = JSON.stringify(s); if (sent[p.id] !== j) { sent[p.id] = j; ctx.ui(p.id, s); }
    });
  }

  // ---------- words on the TV ----------
  const pop = (el, from = 'scale(.5)', ms = 280) => { if (el.animate && !calm) el.animate([{ transform: from }, { transform: 'none' }], { duration: ms, easing: 'cubic-bezier(.2,1.6,.4,1)' }); };
  const heads = (ids, size, mood) => ids.filter((x, i) => ids.indexOf(x) === i).map((id) => ctx.gremlin(ctx.player(id).look, size, mood));
  /** The big line at the bottom. rank: a more important line is not pushed away by a small one. */
  let callRank = 0;
  function shout(text, team, { rank = 1, stay = 2.4, win, lose, say, cue, names } = {}) {
    if (callT > 0 && rank < callRank) return; callRank = rank; callT = stay;
    const t = h('b', text), row = h('div.cw-line', { style: { background: team == null ? (lose ? '#2B1B2E' : '#FFD02B') : TEAMS[team], color: team == null && !lose ? '#2A1410' : '#fff' } }, win ? heads(win, 5, 'happy') : null, t, lose ? heads(lose, 5, 'shock') : null); t.className = text.length > (win && lose ? 19 : win || lose ? 26 : 32) ? 'cw-long' : ''; ctx.put(call, row); pop(row, 'translateY(4rem) scale(.7)'); if (say !== false) ctx.cue(cue, text, { names });
  }
  function drawHud() {
    scoreEls = {}; const big = pairs.length < 3;
    ctx.put(hud, pairs.map((t, i) => h('div.cw-team', { class: big ? 'cw-big' : '', style: { background: TEAMS[i] } }, t.home.filter((x, k) => t.home.indexOf(x) === k).map((id) => { const s = h('span.cw-sc', String(P[id].score)), f = ctx.gremlin(ctx.player(id).look, big ? 5 : 3.9); scoreEls[id] = { s, f }; return h('div.cw-who', f, h('div', ctx.fitLine(h('div.cw-nm', name(id))), s)); }))));
    tagEls = pairs.map((t, i) => h('div.cw-tag', { style: { background: TEAMS[i] } }, (t.home[0] === t.home[1] ? [t.home[0]] : t.home).map(name).join(' + '))); ctx.put(tags, tagEls);
  }
  function give(id, n) { const q = P[id]; q.score += n; const e = scoreEls[id]; if (!e) return; e.s.textContent = q.score; pop(e.s, n > 0 ? 'scale(2)' : 'scale(.5)', 400); e.f.mood(n > 0 ? 'happy' : 'sad'); ctx.after(1500, () => e.f.mood('normal')); const f = h('div.cw-plus', (n > 0 ? '+' : '') + n); e.s.parentNode.appendChild(f); if (f.animate) f.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(2.4rem)' }], { duration: 900, easing: 'ease-out' }); ctx.after(1100, () => { if (f.parentNode) f.parentNode.removeChild(f); }); }

  // ---------- a round ----------
  function next() {
    round++; phase = 'team'; players.forEach((p) => { P[p.id].card = 0; }); pairs = pairUp(round).slice(0, 4); pairs.forEach((t) => { t.pids = t.home; });
    w = makeWorld({ carts: pairs.map((t) => ({ pids: t.home })), round, say: event, lead: () => { let b = 0, bs = -1e9; pairs.forEach((t, i) => { const s = P[t.home[0]].score + P[t.home[1]].score + Math.random(); if (s > bs) { bs = s; b = i; } }); return b; } });
    seats(); drawHud(); hud.classList.add('hide'); tags.classList.add('hide'); clock.classList.add('hide'); if (scene) scene.level(w, pairs); sync(); ctx.music('think');
    const R = ROUNDS[round], size = N > 6 ? 9.5 : N > 4 ? 11.5 : 15;
    const cols = pairs.map((t, i) => h('div.cw-col', { style: { background: TEAMS[i] } }, h('div.cw-pair', (t.home[0] === t.home[1] ? [t.home[0]] : t.home).map((id, k) => h('div.cw-pal', ctx.gremlin(ctx.player(id).look, t.home[0] === t.home[1] ? size * 1.15 : size, k ? 'happy' : 'normal'), ctx.fitLine(h('div.cw-name', name(id))), h('div.cw-side', t.home[0] === t.home[1] ? 'Both wheels' : k ? 'Right wheel' : 'Left wheel')))), i ? h('div.cw-vs', 'vs') : null));
    const foot = h('div.cw-foot', h('h1', 'Round ' + (round + 1) + ': ' + R.name.charAt(0).toLowerCase() + R.name.slice(1)), h('p', R.rule)); ctx.put(over, h('div.cw-cols', cols), foot); over.className = 'cw-over' + (pairs.length > 2 ? ' cw-n' + pairs.length : '');
    cols.forEach((c, i) => { if (c.animate && !calm) c.animate([{ transform: `translateY(${i % 2 ? 60 : -60}rem)` }, { transform: 'none' }], { duration: 480 + i * 90, easing: 'cubic-bezier(.2,1.2,.4,1)' }); }); ctx.sfx('boing');
    ctx.cue('cw_r' + round, pairs.map((t) => both(t.home)).join(', versus ') + '. ' + R.name + '.');
    const twist = round === 2 && pairs.some((t) => t.home[0] !== t.home[1]); ctx.after(5600, twist ? coupon : ready);
  }
  function coupon() {
    phase = 'card'; const live = players.filter((p) => P[p.id].on); rat = ctx.pick(live.length ? live : players).id; pot = 0; players.forEach((p) => { P[p.id].card = p.id === rat ? 2 : 1; }); sync(); ctx.music('vote'); ctx.sfx('reveal');
    ctx.put(over, h('div.cw-secret', h('div.cw-ticket', h('b', 'Coupon'), h('span', '1 per roof')), h('div', h('h1', 'One of you has the coupon'), h('p', 'They get big points every time their own cart falls off.'), h('p', 'Think your partner is the rat? Hit the button. You get one try.'), h('p.cw-look', 'Look at your phone. Keep your face still.')))); pop(over.firstChild.firstChild, 'rotate(-40deg) scale(.2)', 500);
    ctx.cue('cw_coupon', 'One of you has the secret coupon. They get points for falling off. Look at your phone, and keep your face still.'); ctx.after(9000, ready);
  }
  function ready() {
    phase = 'set'; sync(); drawHud(); ctx.clear(over); over.className = 'cw-over hide'; [hud, tags].forEach((e) => e.classList.remove('hide')); ctx.sfx('whoosh'); if (scene) scene.level(w, pairs);
    ctx.countdown(() => { phase = 'go'; clock.classList.remove('hide'); sync(); ctx.music('tense'); });
  }
  function endRound() {
    phase = 'rest'; sync(); ctx.music('none'); ctx.sfx('timeup'); const best = pairs.map((t, i) => ({ i, d: t.dumps || 0, f: w.carts[i].falls })).sort((a, b) => b.d - a.d || a.f - b.f)[0]; callT = 0;
    ctx.after(900, () => { shout(best.d ? `${both(pairs[best.i].home)} dumped the most: ${best.d}` : 'Nobody dumped anybody. Embarrassing.', best.d ? best.i : null, { cue: best.d ? 'cw_time' : 'cw_none', rank: 9, stay: 4, win: best.d ? pairs[best.i].home : null }); });
    ctx.after(5000, () => { callT = 0; ctx.clear(call); if (round < 2) next(); else if (rat) reveal(); else finish(); });
  }

  // ---------- things that happen on the roof ----------
  function event(n, d) {
    if (scene) scene.on(n, d); snd.on(n, d); const c = d.c, home = c && pairs[c.i].home;
    if (n === 'wait') { const m = c.pids[0] === d.pid ? c.pids[1] : c.pids[0]; ctx.fx(m, { mate: 1 }); ctx.fx(d.pid, { mine: 1 }); }
    else if (n === 'rocket') { home.forEach((id) => { P[id].rockets++; ctx.fx(id, { rocket: 1 }); }); if (callT <= 0) ctx.cue('cw_rocket', '', { quiet: true }); }
    else if (n === 'hop') { P[d.pid].hops++; home.forEach((id) => ctx.fx(id, { hop: 1 })); }
    else if (n === 'hit' && d.p > 7) { [d.a, d.b].forEach((q) => pairs[q.i].home.forEach((id) => ctx.fx(id, { hit: 1 }))); if (d.p > 11) slow = Math.max(slow, 0.1); }
    else if (n === 'fall' && phase === 'go') {
      home.forEach((id, i) => { if (i && home[0] === id) return; P[id].falls++; ctx.fx(id, { fall: 1 }); }); if (home.indexOf(rat) >= 0) pot = Math.min(MAXC, pot + 1);
      const us = both(home), pickLine = (a) => { let k = ctx.rand(a.length); if (k === last) k = (k + 1) % a.length; last = k; return a[k]; };
      if (d.by != null && d.by !== c.i) { const t = pairs[d.by]; t.dumps = (t.dumps || 0) + 1; t.home.forEach((id, i) => { if (i && t.home[0] === id) return; P[id].dumps++; give(id, DUMP); ctx.fx(id, { win: 1 }); }); shout(pickLine(HIT)(both(t.home), us), d.by, { cue: ['cw_hit', 'cw_fall'], names: home.map(name), rank: 3, win: t.home, lose: home }); ctx.sfx('point'); }
      else { home.forEach((id, i) => { if (i && home[0] === id) return; P[id].self++; give(id, SELF); if (d.why === 'goose') P[id].goose++; }); shout(WHY[d.why] ? WHY[d.why](us) : pickLine(ALONE)(us), null, { cue: { chicken: 'cw_chicken', goose: 'cw_goosefall', roof: 'cw_roof' }[d.why] || ['cw_self', 'cw_fall'], names: home.map(name), rank: 2, lose: home }); }
      if (slowWait <= 0) { slow = 0.95; slowWait = N > 4 ? 7 : 4; }
    }
    else if (n === 'goosewarn') shout(`A goose is looking at ${both(home)}`, null, { cue: 'cw_goosewarn', rank: 3, stay: 1.6 });
    else if (n === 'goose') { shout('Goose at the wheel! Levers are backwards', c.i, { cue: 'cw_goose', rank: 5, stay: 3.4, lose: home }); home.forEach((id) => ctx.fx(id, { goose: 1 })); }
    else if (n === 'gooseoff') { if (callRank === 5) callT = 0.2; }
    else if (n === 'henwarn') shout('Chicken!', null, { cue: 'cw_hen', rank: 2, stay: 1.5 });
    else if (n === 'flat') { shout(`${both(home)} got flattened`, null, { rank: 2, stay: 1.8, lose: home, say: false }); home.forEach((id) => ctx.fx(id, { hit: 1 })); }
    else if (n === 'mean') shout(ROUNDS[round].mean, null, { cue: 'cw_mean' + round, rank: 4, stay: 2.6 });
    else if (n === 'time') endRound();
    if (['rocket', 'hop', 'ready', 'fall', 'back', 'land', 'goose', 'gooseoff'].indexOf(n) >= 0) sync();
  }

  // ---------- who was the rat ----------
  function reveal() {
    phase = 'reveal'; sync(); hud.classList.add('hide'); tags.classList.add('hide'); clock.classList.add('hide'); over.className = 'cw-over'; ctx.music('none');
    const faces = players.map((p) => { const g = ctx.gremlin(p.look, N > 5 ? 9 : 14, 'normal'); return h('div.cw-sus', g, ctx.fitLine(h('div.cw-name', p.name))); }), title = h('h1', 'Who had the coupon?'), sub = h('p', ''); ctx.put(over, h('div.cw-trial', title, h('div.cw-row', faces), sub)); ctx.cue('cw_who', 'Who had the coupon?');
    let i = ctx.rand(N), k = 0; const goal = players.map((p) => p.id).indexOf(rat), steps = 14 + ((goal - i - 14) % N + N) % N; ctx.after(1500, () => { ctx.sfx('drumroll'); hop(); });
    const mood = (j, m) => faces[j].firstChild.mood(m);
    function hop() { faces.forEach((f, j) => { f.classList.toggle('on', j === i); mood(j, j === i ? 'shock' : 'normal'); }); ctx.sfx('tick'); if (k++ >= steps) return ctx.after(700, show); i = (i + 1) % N; ctx.after(70 + Math.pow(k / steps, 3) * 330, hop); }
    function show() {
      const q = P[rat], mate = mateOf(rat), caught = mate && P[mate].called, gain = pot * (mate ? COUPON : COUPON / 2), prize = Math.max(gain, COUPON);
      faces.forEach((f, j) => { f.classList.toggle('on', j === goal); f.classList.toggle('off', j !== goal); mood(j, j === goal ? 'happy' : 'mad'); }); title.textContent = `${name(rat)} is the rat`; pop(title); ctx.sfx('reveal'); ctx.cue('cw_rat', title.textContent + '!', { names: [name(rat)], always: true });
      sub.textContent = pot ? `Fell off ${pot === 1 ? 'once' : pot === MAXC ? 'at least ' + pot + ' times' : pot + ' times'} with the coupon. Worth ${gain} points.` : 'Had the coupon and never fell off once. Useless.';
      ctx.after(3400, () => {
        if (caught) { P[mate].score += prize; P[mate].note = `Caught ${name(rat)} with the coupon`; q.note = `Was the rat and ${name(mate)} knew it`; mood(goal, 'dead'); const m = players.map((p) => p.id).indexOf(mate); faces[m].className = 'cw-sus on'; mood(m, 'happy'); title.textContent = `${name(mate)} knew it`; sub.textContent = `${name(mate)} called it and takes ${prize} points.`; ctx.sfx('win'); }
        else { q.score += gain; if (pot) q.note = `Secret rat. Threw ${mate ? name(mate) : 'the cart'} off the roof on purpose`.slice(0, 59); title.textContent = pot ? `${name(rat)} keeps ${gain} points` : `${name(rat)} gets nothing`; sub.textContent = mate ? `${name(mate)} never said a word.` : 'Nobody was there to stop it.'; ctx.sfx(pot ? 'win' : 'powerdown'); }
        pop(title); ctx.cue(caught ? 'cw_caught' : pot ? 'cw_away' : 'cw_useless', title.textContent + '. ' + sub.textContent);
        const wrong = players.filter((p) => P[p.id].called && !(caught && p.id === mate));
        ctx.after(3800, () => { if (!wrong.length) return finish(); wrong.forEach((p) => { P[p.id].score -= COUPON; P[p.id].note = P[p.id].note || `Called ${name(mateOf(p.id))} a rat. ${name(mateOf(p.id))} was not a rat.`; }); faces.forEach((f, j) => { const bad = wrong.some((p) => p.id === players[j].id); f.className = 'cw-sus ' + (bad ? 'on' : 'off'); mood(j, bad ? 'sad' : 'normal'); }); title.textContent = 'Wrong rat'; sub.textContent = wrong.map((p) => p.name).join(' and ') + ` blamed an innocent partner. Minus ${COUPON}.`; pop(title); ctx.sfx('buzz'); ctx.cue('cw_wrong', sub.textContent); ctx.after(3600, finish); });
      });
    }
  }
  function finish() {
    const used = {}, top = (k) => Math.max(...players.map((p) => P[p.id][k])), s = (n, a) => n + ' ' + a + (n === 1 ? '' : 's');
    ctx.end(players.map((p) => { const q = P[p.id]; let n = q.note; if (!n) n = q.dumps && q.dumps === top('dumps') ? `Dumped ${s(q.dumps, 'cart')}. A menace.` : q.goose && !used.g && (used.g = 1) ? 'Let a goose drive. Into the parking lot.' : q.self > 2 && q.self === top('self') && !used.s && (used.s = 1) ? `Drove off the roof ${q.self} times without any help` : q.hops > 3 && q.hops === top('hops') ? `Did ${q.hops} sad little hops alone` : !q.falls ? 'Never fell off. Suspicious.' : q.dumps ? `Dumped ${s(q.dumps, 'cart')}, fell off ${s(q.falls, 'time')}` : `Fell off ${s(q.falls, 'time')}. Hit the ground every time.`; return { id: p.id, score: q.score, note: n }; }));
  }

  // ---------- the clock ----------
  ctx.loop((dt) => {
    slow = Math.max(0, slow - dt); slowWait = Math.max(0, slowWait - dt); if (callT > 0 && (callT -= dt) <= 0) { callRank = 0; ctx.clear(call); }
    if (!w) return; const ts = slow > 0 ? 0.28 : 1;
    if (phase === 'go' || phase === 'rest') {
      w.carts.forEach((c) => { if (c.pids.every((id) => !P[id].on)) { c.L = 0.35 + Math.sin(w.t * 0.7) * 0.4; c.R = 0.35 - Math.sin(w.t * 0.7) * 0.4; } });
      w.step(dt * ts);
      if ((seeT -= dt) < 0) { seeT = 0.12; players.forEach((p) => { if (p.bot) ctx.fx(p.id, { see: w.see(p.id) }); }); }
    }
    if (phase === 'go') { const s = Math.ceil(w.left); if (s !== pick) { pick = s; clock.textContent = s; clock.classList.toggle('cw-late', s <= 20); if (s <= 5) { pop(clock, 'scale(1.6)'); ctx.sfx('tick'); } } }
  }, (dt) => {
    if (!w || !scene) return; if (!over.classList.contains('hide') && phase !== 'set') { snd.roll(w.carts, true); return; }
    scene.draw(dt, w, slow > 0 ? 0.28 : 1); snd.roll(w.carts, phase !== 'go' || slow > 0.2);
    w.carts.forEach((c, i) => { const e = tagEls[i], a = scene.at(c.x, c.y + 3.4, c.z), hide = c.state === 'fall' && c.st > 0.5; e.style.opacity = hide ? 0 : 1; e.style.transform = `translate(${Math.max(9, Math.min(87, a.x * 96))}rem,${Math.max(12.6, Math.min(50, a.y * 54))}rem) translate(-50%,-100%)`; });
  });
  next();

  const num = (v) => typeof v === 'number' && isFinite(v) ? ctx.clamp(v, -1, 1) : null;
  return {
    input(id, d) {
      if (!d || typeof d !== 'object' || !P[id] || !w) return; const c = w.cartOf(id);
      if (c) for (const k of ['l', 'r']) { const v = num(d[k]); if (v != null && c.pids[k === 'l' ? 0 : 1] === id) w.lever(id, k, v); }
      if (phase !== 'go') return;
      if (d.s === 1) w.shove(id);
      if (d.rat === 1 && P[id].card && !P[id].called && mateOf(id)) { P[id].called = true; sync(); shout(`${name(id)} says ${name(mateOf(id))} is the rat!`, teamOf(id), { rank: 6, stay: 3 }); ctx.sfx('vote'); }
    },
    gone(id) { P[id].on = false; seats(); if (w) w.lever(id, 'l', 0); sync(); if (scoreEls[id]) scoreEls[id].f.mood('asleep'); },
    back(id) { P[id].on = true; seats(); sent[id] = ''; sync(); if (scoreEls[id]) scoreEls[id].f.mood('normal'); },
    resize() { if (scene) scene.size(); },
    destroy() { dead = true; snd.destroy(); if (scene) scene.destroy(); scene = null; },
    get dbg() { return { w, P, phase, scene, rat }; },
  };
}
