import './tv.css';
import { litter } from './monster.js';
import { LIMIT } from './wake.js';
import { makeScene } from './scene.js';
import * as Z from './sound.js';
import { BEDTIME, JOINED, ALARM, MINGLE, MISSIONS, WOKE, LAZY, LEFT, fits } from './pools.js';

const TEAMS = ['#F2436B', '#1FC7B0', '#FFD02B', '#B58CFF'];
const ROUNDS = [null,
  { name: 'Bedtime', rules: ['Carry your monster. Do what I say.', 'Wake it up and you lose 20 points.'], talk: 'Round one. Bedtime. Do what I say, and do not wake the baby.', len: 50 },
  { name: 'Babysitters', rules: ['Hook elbows and stay hooked. Phones in your outside hands.', 'If one wakes, your team has 6 seconds to rock it back.'], talk: 'Round two. Babysitters. Hook elbows with your team, and do not let go. If one wakes up, rock it back to sleep, slowly.', len: 36 },
  { name: 'Sabotage', rules: ['Your phone has a secret mission. Wake somebody else.', 'No shoving. No touching their phone.'], talk: 'Round three. Sabotage. Your phone has a secret mission. Wake up somebody else\'s monster. No shoving, and no touching their phone.', len: 55 },
  { name: 'The Alarm', rules: ['Everything at once. When the TV goes dark, freeze.', 'Last monster asleep gets 150 points.'], talk: 'Last round. The alarm. When I go dark, you freeze. The last monster asleep wins big.', len: 52 }];

export default function start(ctx) {
  const { root, players, pick, shuffle, rand, clamp, now, after } = ctx, n = players.length, P = {}, babies = litter(n), tune = Z.lullaby(ctx);
  players.forEach((p, i) => { P[p.id] = { id: p.id, p, baby: babies[i], w: 0, st: 'rest', e: 0, pts: 0, jolt: 0, calm: 0, wakes: [], kills: 0, rooster: 0, soothe: 0, last: 0, hid: 0, team: 0, k: 0, heckAt: 0, warned: 0, goneAt: -99, pitch: 95 + rand(120) }; });
  const S = makeScene(ctx, P), all = players.map((p) => P[p.id]), nm = (s) => s.p.name, mon = (s) => s.baby.name;
  const G = { r: 0, screen: 'meet', live: false, tempo: 'mid', cmd: 0, mv: 0, teams: null, note: '', heat: 0 };
  let job = null, talkAt = -9, claimN = 0, missionN = 0, over = false; const boos = [], decks = {};
  const next = (ms, fn) => { if (job) job(); job = after(ms, fn); };
  const talk = (t, key, who) => { talkAt = now(); ctx.cue(key, t, { names: who ? [nm(who)] : null }); tune.duck(0.7 + t.length * 0.062); };
  const sayName = (t, s) => t.replace(/\{P\}/g, nm(s)).replace(/\{M\}/g, mon(s));
  const list = (a) => (a.length < 2 ? a[0] || 'Nobody' : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
  const deal = (key, pool) => { if (!decks[key] || !decks[key].length) decks[key] = shuffle(fits(pool, n, pool === MISSIONS ? 2 : 1)); return decks[key].pop(); };

  // ---------- what each phone knows ----------
  function sync(s) {
    const u = { p: G.screen, st: s.st, e: s.e, b: { n: mon(s), d: s.baby.dna, f: s.pitch }, L: G.screen === 'prac' ? 1.9 : LIMIT[G.tempo], T: G.tempo, c: G.cmd, mv: G.mv, r: G.r, x: s.x || G.note, pts: s.pts, hk: G.live && s.st === 'out' ? 1 : 0 };
    if (G.teams) u.tm = { c: TEAMS[s.team], n: G.teams[s.team].filter((i) => i !== s.id).map((i) => nm(P[i])) };
    if (s.st === 'live' && G.r === 3 && s.mission) u.ms = { i: s.mission.i, t: s.mission.text };
    if (s.cl) u.cl = { i: s.cl.i, n: mon(s.cl.v) };
    const j = JSON.stringify(u); if (j !== s.sent) { s.sent = j; ctx.ui(s.id, u); }
  }
  const syncAll = () => all.forEach(sync);
  const alive = (s) => s.st === 'live' || s.st === 'rock' || (s.st === 'gone' && now() - s.goneAt < 8);
  const living = () => all.filter(alive);
  const teamsUp = () => G.teams.filter((g) => g.some((i) => alive(P[i])));

  // ---------- before the first round ----------
  S.place(players.map((p) => [p.id]));
  function meet() {
    G.screen = 'meet'; S.banner('title', 'Your phone is a sleeping monster', ['Meet your baby. Do not wake it.'], false); talk('Your phone is a sleeping monster. Do not wake it.', 'dwi_meet'); tune.play('slow'); S.tempo('slow'); syncAll();
    const gap = n > 5 ? 750 : 1350;
    all.forEach((s, i) => after(2300 + i * gap, () => { S.drop(s.id); if (gap > 1000) talk(`${nm(s)} got ${mon(s)}.`); }));
    next(2300 + n * gap + 1500, house);
  }
  function house() { S.banner('title', 'House rules', ['Clear some floor. Move the drinks.', 'Hold on to your phone. No shoving.'], false); talk('House rules. Clear some floor, hold on to your phone, and no shoving. The babies are watching.', 'dwi_house'); next(7000, practice1); }
  function practice1() {
    G.screen = 'prac'; G.note = 'still'; all.forEach((s) => { if (s.st !== 'gone') s.st = 'prac'; s.e++; }); S.tempo('mid'); tune.play('mid'); syncAll();
    S.banner('cmd', 'Practice. Hold it still', null, false); talk('Practice. Hold it still.', 'dwi_prac1'); S.bar(1);
    next(2000, () => { G.note = 'walk'; syncAll(); S.banner('cmd', 'Now walk around, gently', null, false); talk('Now walk around. Gently.', 'dwi_prac2'); G.prac = 4; next(4300, practice2); });
  }
  function practice2() {
    G.prac = 0; const top = all.slice().sort((a, b) => b.w - a.w)[0], t = top.w > 0.2 ? `${mon(top)} almost got up. Easy, ${nm(top)}.` : 'Not one of them noticed you.';
    G.screen = 'rest'; G.note = ''; all.forEach((s) => { if (s.st !== 'gone') s.st = 'rest'; s.e++; s.w = 0; }); syncAll();
    S.banner('title', 'Good hands', [t, 'Fast music: move. Slow music: creep.'], false); talk(`${t} Fast music means you can move. Slow music means creep.`, 'dwi_tempo'); next(6500, () => intro(1));
  }

  // ---------- a round ----------
  function makeTeams(heat) {
    const ids = all.filter((s) => s.st !== 'gone').map((s) => s.id), pool = ids.length > 1 ? ids : all.map((s) => s.id);
    if (heat === 1 || !G.order || G.order.length !== pool.length) G.order = shuffle(pool); else { const o = G.order; G.order = [o[0]].concat(o.slice(2), [o[1]]); } // new partners
    const g = [], o = G.order; for (let i = 0; i < o.length; i += 2) g.push(o.slice(i, i + 2)); if (o.length > 3 && o.length % 2) { const last = g.pop(); g[g.length - 1].push(last[0]); }
    const rest = all.filter((s) => o.indexOf(s.id) < 0).map((s) => s.id); if (rest.length) g[g.length - 1] = g[g.length - 1].concat(rest);
    G.teams = g; g.forEach((t, i) => t.forEach((id) => { P[id].team = i; })); S.place(g, TEAMS);
  }
  function intro(r, heat = 1) {
    const R = ROUNDS[r]; G.r = r; G.heat = heat; G.encore = false; G.screen = 'rest'; G.live = false; S.points(false); S.sign(false); S.tempo('slow'); tune.stop(); ctx.sfx('whoosh');
    all.forEach((s) => { s.mood = null; s.fade = false; s.w = 0; if (s.st !== 'gone') s.st = 'rest'; s.x = ''; s.mission = null; });
    if (r === 2) {
      makeTeams(heat); const lines = G.teams.slice(0, 4).map((t) => (t.length > 1 ? list(t.map((i) => nm(P[i]))) : nm(P[t[0]]) + ' and a cushion'));
      all.forEach((s) => { const m = G.teams[s.team].filter((i) => i !== s.id).map((i) => nm(P[i])); s.x = m.length ? `Hook elbows with ${list(m)}. Phone in your outside hand.` : 'Hook elbows with a cushion. It is your partner now.'; });
      if (heat === 1) { S.banner('title', R.name, R.rules, false); talk(R.talk, 'dwi_r' + r); next(9500, () => { S.banner('title', 'Hook elbows', [lines.join('.  ') + '.'], false); talk('Hook elbows. ' + lines.join('. ') + '.'); next(5500, () => ctx.countdown(begin)); }); }
      else { S.banner('title', n > 2 ? 'New partners' : 'Other elbows', [lines.join('.  ') + '.'], false); talk((n > 2 ? 'New partners. ' : 'Other elbows. ') + lines.join('. ') + '. Hook elbows.', 'dwi_r2b'); next(6500, () => ctx.countdown(begin)); }
    } else {
      G.teams = null; S.place(players.map((p) => [p.id])); all.forEach((s) => { s.x = r === 3 ? 'You are about to get a secret mission.' : 'Stand up. Get ready.'; });
      S.banner('title', R.name, R.rules, false); talk(R.talk, 'dwi_r' + r); next(9500, () => ctx.countdown(begin));
    }
    syncAll();
  }
  function begin() {
    const R = ROUNDS[G.r]; G.live = true; G.screen = 'play'; G.t = 0; G.left = G.len = R.len; G.n = 0; G.ending = 0; G.final = 0; G.outs = []; G.cT = 0.2; G.warn = 0; G.tT = G.r === 4 ? 4 : 7; G.bT = 9; G.dark = 0; G.text = ''; G.doneCmds = 0; boos.length = 0;
    all.forEach((s) => { s.w = 0; s.e++; s.fade = false; s.mood = null; s.k = 0; s.cl = null; s.mission = null; s.hid = 0; s.last = now(); s.x = ''; s.done = 0; if (s.st !== 'gone') s.st = 'live'; });
    S.sign(true); setTempo('mid'); if (G.r === 3) { G.chain = shuffle(all.map((s) => s.id)); retarget(); } syncAll();
  }
  function setTempo(k) { G.tempo = k; S.tempo(k); if (k === 'still') tune.stop(); else tune.play(k); syncAll(); }
  function command() {
    if (G.text) {
      G.doneCmds++; living().forEach((s) => { if (s.st === 'live' && G.r !== 3) { s.pts += 10; s.done++; S.pop(s.id, '+10'); } }); if (G.r !== 3) ctx.sfx('point');
    }
    const fast = Math.min(1, G.n / 7), c = G.r === 1 ? deal('b', BEDTIME) : G.r === 2 ? deal('j', JOINED) : G.r === 3 ? deal('m', MINGLE) : deal('a', ALARM);
    G.n++; G.cmd++; G.mv = G.r === 3 ? 0 : c[2]; G.text = c[0]; G.cT = G.cLen = G.r === 1 ? 7.6 - fast * 2.4 : G.r === 2 ? 7.4 - fast : G.r === 3 ? 12 : 6 - fast * 1.4;
    show(); talk(c[0] + '.'); syncAll();
  }
  function show() { if (G.r === 3) S.banner('cmd', G.text, ['And do your secret mission. Trust nobody.']); else S.banner('cmd', G.text); }

  // ---------- waking up ----------
  function boo(s, a, b, sec = 2.4, spoken, key) { boos.push({ s, a, b, sec, key, spoken: spoken || a + ' ' + b }); }
  function wake(s, why) {
    if (!G.live || s.st !== 'live' || (G.r > 2 && n > 1 && living().length < 2)) return; const at = Math.max(1, Math.round(G.t)); s.wakes.push(at); s.w = 1; S.burst(s.id); S.shake(1); tune.fx((c, o, t) => Z.scream(c, o, t, 0.5, s.pitch * 1.6)); ctx.sfx('zap');
    if (G.r === 2) {
      const T = G.teams[s.team]; s.st = 'rock'; s.k = 0; s.rockEnd = now() + 6.6; s.rockAt = now();
      boo(s, `${mon(s)} is awake.`, T.length > 1 ? `${list(T.map((i) => nm(P[i])))}, rock it. Slow and smooth.` : `${nm(s)}, rock it. Slow and smooth.`, 1.7, null, 'dwi_rock'); syncAll(); return;
    }
    s.st = 'out'; if (G.outs.indexOf(s) < 0) G.outs.push(s); if (G.r === 1) { s.backAt = now() + 8; s.pts = Math.max(0, s.pts - 20); S.pop(s.id, '-20', '#FF8FB1'); } all.forEach((q) => { if (q !== s && q.st === 'live') q.w = Math.min(q.w, 0.9); });
    boo(s, `${mon(s)} is awake.`, sayName(why || pick(WOKE), s), 2.4, null, 'dwi_woke');
    if (G.r === 3) { const hunter = all.filter((q) => q.st === 'live' && q.mission && q.mission.v === s)[0]; if (hunter) hunter.cl = { i: ++claimN, v: s, did: hunter.mission.did, until: now() + 7.5 }; retarget(); }
    syncAll();
  }
  function soothed(s) { s.st = 'live'; s.e++; s.w = 0.3; const sec = Math.round((now() - s.rockAt) * 10) / 10; s.soothe = s.soothe ? Math.min(s.soothe, sec) : sec; S.say(`${mon(s)} is asleep again. Nice rocking, ${nm(s)}.`); ctx.sfx('ding'); S.pop(s.id, 'Phew', '#B9DB4B'); if (G.text) show(); syncAll(); }
  function teamOut(s) { const T = G.teams[s.team]; T.forEach((i) => { const q = P[i]; if (alive(q)) { if (q.st !== 'gone') q.st = 'out'; q.w = 1; q.rockEnd = 0; if (q !== s) q.wakes.push(Math.max(1, Math.round(G.t))); G.outs.push(q); S.burst(i); } }); boo(s, 'Too late.', `${list(T.map((i) => nm(P[i])))}: out. Both of you, think about it.`.replace('Both', T.length === 2 ? 'Both' : 'All'), 2.2, `Too late. ${list(T.map((i) => nm(P[i])))}, you are out.`, 'dwi_late'); if (G.text) show(); syncAll(); }
  function retarget() {
    const up = G.chain.map((i) => P[i]).filter((s) => s.st === 'live'); up.forEach((s, i) => { const v = up[(i + 1) % up.length]; if (v === s) { s.mission = null; return; } if (!s.mission || s.mission.v !== v) mission(s, v); });
  }
  function mission(s, v) { const c = deal('s', MISSIONS), f = (t) => t.replace(/\{T\}/g, nm(v)); s.mission = { i: ++missionN, v, text: f(c[0]), did: f(c[1]), at: now() }; }
  function claim(s) { const c = s.cl; if (!c || now() > c.until) return; s.cl = null; s.kills++; s.pts += 50; S.pop(s.id, '+50'); s.mood = 'happy'; after(3000, () => { s.mood = null; }); boo(c.v, `${nm(s)} did it.`, `${nm(s)} ${c.did}. That is 50 points.`, 3.2, null, 'dwi_claim'); ctx.sfx('reveal'); sync(s); }
  function heckle(s, k) {
    if (!G.live || s.st !== 'out' || G.dark > 0 || G.final || S.booing || boos.length || now() < s.heckAt || now() < (G.pestAt || 0)) return; s.heckAt = now() + 7.5; G.pestAt = now() + 4; s.rooster++;
    if (k === 2) { S.dark(true, 'Freeze!', ''); talk('Freeze!', 'dwi_freeze'); after(1100, () => { if (G.dark > 0 || !G.live) return; S.dark(false); S.say(`Fake freeze. That was ${nm(s)}.`); }); return; }
    S.pest(k, k === 0 ? `Sent by ${nm(s)}` : `${nm(s)} is upset`); S.shake(0.35); tune.fx((c, o, t) => (k === 0 ? Z.rooster(c, o, t, 0.8) : Z.babyCry(c, o, t, 0.8)));
  }

  // ---------- the clock of a round ----------
  function sim(dt) {
    tune.tick(dt); S.sim(dt);
    if (G.prac > 0) { G.prac -= dt; S.bar(G.prac / 4); }
    if (!S.booing && boos.length) { const b = boos.shift(); S.boo(b.s.id, b.a, b.b, b.sec); talk(b.spoken, b.key, b.s); if (boos.length > 2) boos.length = 2; }
    if (!G.live) return; const t = now(); G.t += dt;
    all.forEach((s) => {
      if (s.st === 'live' && s.w > 0.74 && t - s.warned > 9 && t - talkAt > 2.6 && G.dark <= 0) { s.warned = t; talk(pick([`Careful, ${nm(s)}.`, `${mon(s)} is stirring.`, `${nm(s)}. Slower.`]), 'dwi_care', s); }
      if (s.st === 'live' && ((s.hid && t - s.hid > 3) || t - s.last > 12) && !s.p.bot) wake(s, pick(LEFT));
      if (G.r === 1 && s.st === 'out' && t > (s.backAt || 0) && !S.booing) { s.st = 'live'; s.e++; s.w = 0; s.last = t; s.hid = 0; S.say(`${mon(s)} fell asleep again. ${nm(s)} is back in.`); ctx.sfx('ding'); sync(s); }
      if (s.st === 'rock') { if (s.k >= 1) soothed(s); else if (t > s.rockEnd) teamOut(s); }
      if (s.st === 'gone' && s.goneAt > 0 && t - s.goneAt > 8) { s.goneAt = -99; if (G.r === 3) retarget(); syncAll(); }
      if (s.cl && t > s.cl.until) { s.cl = null; sync(s); }
      if (s.st === 'live' && s.mission && t - s.mission.at > 22) { mission(s, s.mission.v); sync(s); }
    });
    const up = living(), rocking = up.filter((s) => s.st === 'rock')[0], few = G.r === 2 ? teamsUp().length <= (G.teams.length > 1 ? 1 : 0) && !rocking : G.r === 1 ? !all.some((s) => s.st !== 'gone' || alive(s)) : up.length <= 1;
    if (G.ending || (few && !up.some((s) => s.cl))) { if (!S.booing && !boos.length && (G.ending += dt) > 1.1) finish(); return; }
    if (S.booing || boos.length) return; // everybody is laughing: hold the clock
    if (rocking) { const k = clamp((rocking.rockEnd - t) / 6, 0, 1); if (G.rock !== rocking) { G.rock = rocking; S.banner('rock', `Rock ${mon(rocking)} to sleep`, ['Slow and smooth. Everybody else, look away.'], false); } S.bar(k); return; } G.rock = null;
    G.left -= dt; S.clock(clamp(G.left / G.len, 0, 1));
    if (G.final > 0) { if ((G.bellT -= dt) <= 0) { G.bellT = 0.75; S.shake(0.5); tune.fx((c, o, a) => Z.bell(c, o, a, 0.5)); } G.final -= dt; S.bar(G.final / 5); if (G.final <= 0) G.ending = 0.01; return; }
    if (G.left <= 0 && G.dark <= 0) {
      if (G.r !== 4) { ctx.sfx('timeup'); G.ending = 0.01; return; }
      G.final = 5; G.bellT = 0; G.text = ''; G.mv = 0; G.cmd++; setTempo('slow'); tune.stop(); S.banner('rock', 'The alarm!', ['Five seconds. Keep it asleep.']); talk('The alarm! Keep it asleep!', 'dwi_bell'); return;
    }
    // speed changes: half a second of warning, then the new limit
    if (G.dark > 0) { if ((G.dark -= dt) <= 0) { S.dark(false); setTempo(pick(['mid', 'fast'])); G.tT = 4 + rand(3); G.bT = 8 + rand(4); if (G.text) show(); talk(pick(['As you were.', 'Carry on.', 'I saw that.']), 'dwi_dark'); } return; }
    if (G.warn > 0) { if ((G.warn -= dt) <= 0) { if (G.to === 'still') { setTempo('still'); S.dark(true, 'Freeze', 'Not one twitch'); G.dark = 2.6 + rand(13) / 10; } else setTempo(G.to); } }
    else if (G.r === 4 && (G.bT -= dt) <= 0) change('still');
    else if ((G.tT -= dt) <= 0) { const o = (G.r === 3 ? ['slow', 'mid', 'mid', 'fast'] : ['slow', 'slow', 'mid', 'fast', 'fast']).filter((k) => k !== G.tempo); change(pick(o)); G.tT = G.r === 4 ? 3.8 + rand(25) / 10 : 6.5 + rand(50) / 10; }
    if ((G.cT -= dt) <= 0) command(); S.bar(G.cT / G.cLen);
    G.rankT = (G.rankT || 0) - dt; if (G.rankT <= 0) { G.rankT = 0.6; const top = up.filter((s) => s.w > 0.15).sort((a, b) => b.w - a.w).slice(0, 2).map((s) => `${mon(s)} (${nm(s)})`); let line = 'Nearly awake: ' + top.join(', then '); if (line.length > 50) line = 'Nearly awake: ' + top[0]; const rest = `Still asleep: ${list(up.map(mon))}`; S.rank(top.length ? line : up.length === n ? 'All asleep. For now.' : rest.length < 48 ? rest : `${up.length} still asleep. ${n - up.length} screaming.`); }
  }
  function change(to) { G.to = to; G.warn = 0.55; S.warn(to); tune.warn(to); if (to === 'still') { S.shake(0.4); ctx.sfx('powerdown'); } }

  // ---------- after a round ----------
  function finish() {
    G.live = false; S.dark(false); S.calm(); S.sign(false); tune.stop(); const up = living().filter((s) => G.r !== 1 || G.outs.indexOf(s) < 0), r = G.r, secs = Math.round(G.t); G.text = '';
    if (r > 2 && !G.encore && secs < 17 && G.outs.length) { // over before it started: once more, everybody in
      G.encore = true; const e = secs; S.banner('title', 'Again', [`That was ${e} seconds. ${e} seconds.`, 'Everybody back in. Slower this time.'], false); talk(`That was ${e} seconds. Everybody back in. Slower this time.`, 'dwi_again'); G.screen = 'rest';
      all.forEach((s) => { if (s.st !== 'gone') s.st = 'rest'; s.w = 0; s.e++; s.x = 'You get another go.'; s.cl = null; }); syncAll(); next(5500, () => { ctx.countdown(begin); }); return;
    }
    const give = (s, k) => { s.pts += k; S.pop(s.id, '+' + k); }; let head, sub;
    if (r === 4) {
      up.forEach((s) => give(s, up.length > 1 ? 100 : 150)); const o = G.outs.slice().reverse(); if (up.length < 2 && o[0] && n > 2) give(o[0], 70); if (up.length < 2 && o[1] && n > 3) give(o[1], 30);
      head = up.length ? `${list(up.slice(0, 3).map(nm))} ${up.length > 1 ? 'survive' : 'survives'}` : 'Nobody survives'; sub = up.length === 1 ? `${mon(up[0])} slept through the whole thing.` : up.length ? 'They share the big points.' : 'Every single one is awake.';
    } else if (r === 2) { up.forEach((s) => give(s, 40)); const w = teamsUp().map((g) => list(g.map((i) => nm(P[i])))); head = w.length === 1 ? w[0] : w.length ? 'Good babysitting' : 'Terrible babysitting'; sub = w.length === 1 ? 'Best babysitters in the building.' : w.length ? 'More than one team made it.' : 'You will not be asked again.'; }
    else { up.forEach((s) => give(s, 40)); head = up.length === n ? 'All still asleep' : up.length ? `${list(up.slice(0, 3).map(mon))} slept` : 'Nobody slept'; const f = G.outs[0]; sub = f ? `${nm(f)} cracked first, after ${r === 1 ? f.wakes[0] : f.wakes[f.wakes.length - 1]} seconds.` : 'Suspiciously good.'; if (r === 3) { const k = all.slice().sort((a, b) => b.kills - a.kills)[0]; if (k.kills) sub = `${nm(k)} woke ${k.kills} on purpose. Watch ${nm(k)}.`; } }
    all.forEach((s) => { s.mood = up.indexOf(s) >= 0 ? 'happy' : null; s.fade = true; s.w = 0; s.e++; if (s.st !== 'gone') s.st = 'rest'; s.cl = null; s.mission = null; s.x = ''; }); G.screen = 'rest'; G.teams = r === 2 ? G.teams : null;
    ctx.sfx(up.length ? 'win' : 'powerdown'); const best = Math.max(...all.map((s) => s.pts)), lead = all.filter((s) => s.pts === best).map(nm), l2 = lead.length > 2 ? 'It is close.' : `${list(lead)} ${lead.length > 1 ? 'lead' : 'leads'} with ${best}.`;
    S.tempo('mid'); S.banner('title', head, [sub, l2], false); talk(`${head}. ${sub} ${l2}`, 'dwi_done'); S.points(true); syncAll();
    next(r === 4 ? 6500 : 7500, r === 4 ? done : r === 2 && G.heat === 1 ? () => intro(2, 2) : () => intro(r + 1));
  }
  function done() {
    if (over) return; over = true; tune.stop(); const note = {}, free = () => all.filter((s) => !note[s.id]);
    const best = (f, txt, ok, dir = -1) => { const a = free().filter(ok).sort((x, y) => dir * (f(x) - f(y)))[0]; if (a) note[a.id] = txt(a); };
    best((s) => s.kills, (s) => `Woke ${s.kills} other monster${s.kills > 1 ? 's' : ''} on purpose`, (s) => s.kills > 0);
    best((s) => s.jolt, (s) => `Biggest jolt: ${s.jolt.toFixed(1)}. What was that?`, (s) => s.jolt > 5);
    best((s) => s.calm, (s) => `Calmest hands: ${s.calm.toFixed(2)} on the wobble scale`, (s) => s.calm > 0, 1);
    best((s) => s.wakes.length, (s) => `Never woke ${mon(s)}. Not once.`, (s) => !s.wakes.length);
    best((s) => Math.min(...s.wakes), (s) => `Woke ${mon(s)} after ${Math.min(...s.wakes)} seconds`, (s) => s.wakes.length > 0, 1);
    best((s) => s.soothe, (s) => `Rocked ${mon(s)} to sleep in ${s.soothe} seconds`, (s) => s.soothe > 0, 1);
    best((s) => s.rooster, (s) => `Annoyed everybody ${s.rooster} times`, (s) => s.rooster > 2);
    free().forEach((s) => { note[s.id] = s.wakes.length ? `Woke ${mon(s)} ${s.wakes.length} time${s.wakes.length > 1 ? 's' : ''}, once at ${s.wakes[0]} s` : `${mon(s)} would like to stay`; });
    ctx.end(all.map((s) => ({ id: s.id, score: s.pts, note: note[s.id].slice(0, 59) })));
  }

  const num = (v) => typeof v === 'number' && isFinite(v);
  ctx.loop(sim, (dt, t) => S.draw(dt, t, tune.beat, !!tune.mode())); ctx.music('none'); meet();
  return {
    input(id, d) {
      const s = P[id]; if (!s || !d || typeof d !== 'object') return; s.last = now();
      if (num(d.j)) s.jolt = Math.max(s.jolt, clamp(d.j, 0, 40)); if (num(d.a) && d.a > 0) s.calm = clamp(d.a, 0, 40);
      if (d.hid === 1) s.hid = s.hid || now(); else if (d.hid === 0) s.hid = 0;
      if (num(d.w) && d.e === s.e && (s.st === 'live' || s.st === 'prac')) s.w = clamp(d.w, 0, 0.99);
      if (num(d.k) && d.e === s.e && s.st === 'rock' && now() - s.rockAt > 0.8) s.k = clamp(d.k, 0, 1);
      if (d.woke === 1 && d.e === s.e) wake(s);
      if (d.lazy === 1 && G.live && s.st === 'live' && G.r !== 3) S.say(sayName(pick(LAZY), s));
      if (d.me === 1) claim(s);
      if (d.skip === 1 && G.live && s.st === 'live' && s.mission && now() - s.mission.at > 2) { mission(s, s.mission.v); sync(s); }
      if (d.heck === 0 || d.heck === 1 || d.heck === 2) heckle(s, d.heck);
    },
    gone(id) { const s = P[id]; if (!s || s.st === 'gone') return; s.was = s.st; s.st = 'gone'; s.goneAt = s.was === 'out' ? -99 : now(); s.w = 0; if (G.live) S.say(`${nm(s)} vanished. ${mon(s)} is alone.`); },
    back(id) { const s = P[id]; if (!s || s.st !== 'gone') return; s.e++; s.last = now(); s.hid = 0; s.st = G.live ? (s.was === 'out' ? 'out' : 'live') : G.screen === 'prac' ? 'prac' : 'rest'; if (G.live && G.r === 3 && s.st === 'live') retarget(); sync(s); },
    destroy() { tune.destroy(); if (job) job(); },
  };
}
