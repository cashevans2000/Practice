// A robot with hands. It walks, wobbles and panics through the same sums as a real phone.
import { mind } from './wake.js';
export default ({ me, rand, pick, after, send }) => {
  const m = mind(), R = () => Math.random(), nerves = 0.25 + R() * 0.6; let s = {}, t = 0, out = 0, cmd = 0, burst = 0, lvl = 0.5, know = 2.6, lag = 0, slip = 0, epoch = -1, heck = 3 + R() * 6, tilt = 0, claimed = 0, bad = 0;
  return {
    ui(n) {
      const old = s; s = n; if (n.e !== epoch) { epoch = n.e; m.fresh(); }
      if (n.L !== old.L) { m.lim = n.L; lag = 0.25 + R() * 0.35 + nerves * 0.35; }
      if (n.c !== cmd) { cmd = n.c; burst = 1.4 + R() * 2.4; if (n.mv && R() < 0.06) burst = 0; }
      if (n.st === 'rock' && old.st !== 'rock') { m.rock = 0; bad = R() < 0.4 ? 1 : 0; }
      if (n.cl && n.cl.i !== claimed) { claimed = n.cl.i; if (R() < 0.85) after(900 + rand(1500), () => send({ me: 1 })); }
    },
    fx() {},
    tick(dt) {
      t += dt; const live = s.st === 'live'; if ((lag -= dt) < 0) know = m.lim;
      burst -= dt; slip -= dt; if (live && R() < dt * (s.r === 3 ? 0.11 : 0.07) * (0.5 + nerves * 1.6)) slip = 0.2 + R() * 0.35;
      const go = burst > 0 && s.st !== 'rest', want = slip > 0 ? 4 + R() * 5 : go ? know * (0.55 + nerves * 0.55) : 0.35 + nerves * 0.35;
      lvl += (want - lvl) * Math.min(1, dt * 5); if (s.st === 'rock') lvl = bad ? 0.4 : 1.7;
      m.feel(lvl * (0.55 + R() * 0.9), dt);
      const woke = m.tick(dt, live, true); if (s.st === 'rock') { m.sway(dt, 0); }
      if (live && woke && epoch === s.e) { send({ woke: 1, e: epoch, j: m.jolt }); return; }
      if ((out -= dt) < 0) { out = 0.12; if (s.st === 'live' || s.st === 'prac' || s.st === 'rock') send({ w: Math.round((s.st === 'prac' ? Math.min(0.9, m.w) : m.w) * 100) / 100, e: s.e, j: Math.round(m.jolt * 10) / 10, a: m.time ? Math.round(m.sum / m.time * 100) / 100 : 0, k: Math.round(m.rock * 100) / 100 }); }
      if (s.st === 'out' && s.hk && (heck -= dt) < 0) { heck = 9 + R() * 12; send({ heck: rand(3) }); }
    },
  };
};
