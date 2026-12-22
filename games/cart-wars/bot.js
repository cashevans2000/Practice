// A robot with one lever. It looks at the TV (fx.see, a few times a second) and gets it wrong like a person does.
const wrap = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }, cl = (v) => (v < -1 ? -1 : v > 1 ? 1 : v);
export default function bot({ rand, after, send }) {
  const f = () => rand(1000) / 1000, skill = 0.65 + f() * 0.35;
  let s = {}, see = null, t = 0, wob = 0, wobT = 0, brave = 1, gooseT = 0, rat = null, last = {}, shoveT = 1;
  const lever = (k, v) => { v = Math.round(cl(v) * 10) / 10; if (last[k] === v) return; last[k] = v; send({ [k]: v }); };
  return {
    ui(n) { if (n.p !== s.p) { last = {}; rat = n.p === 'go' && n.call && f() < 0.4 ? 22 + f() * 30 : null; } s = n; },
    fx(d) { if (d.see) { const v = d.see; after(130, () => { see = v; }); } if (d.mate && f() < 0.86) after(130 + rand(380), () => send({ s: 1 })); },
    tick(dt) {
      if (s.p !== 'go' || !see) return;
      if (rat != null && (rat -= dt) < 0) { rat = null; send({ rat: 1 }); }
      if ((wobT -= dt) < 0) { wobT = 0.5 + f(); wob = (f() - 0.5) * (1.5 - skill) * 1.5; brave = f() < 0.72 * skill + 0.2 ? 1 : 0; }
      gooseT = s.goose ? gooseT + dt : 0; shoveT -= dt;
      if ((t -= dt) > 0) return; t = 0.11;
      const me = see.carts[see.me]; if (!me || !me[5]) return;
      let tx = 0, tz = 0, bd = 1e9, prey = null;
      see.carts.forEach((c, i) => { if (i === see.me || !c[5]) return; const d = Math.hypot(c[0] - me[0], c[1] - me[1]) + (c[6] ? 6 : 0); if (d < bd) { bd = d; prey = c; } });
      if (prey) { tx = prey[0] + prey[3] * 0.25; tz = prey[1] + prey[4] * 0.25; }
      const ahead = see.ice ? 0.85 : 0.5, px = me[0] + me[3] * ahead, pz = me[1] + me[4] * ahead, edge = Math.abs(px) > see.hx - 0.9 || Math.abs(pz) > see.hz - 0.9;
      if (edge && brave) { tx = 0; tz = 0; }
      see.hens.forEach((o) => { if (Math.abs(o[1] - me[1]) < 3 && (me[0] - o[0]) * o[2] > -1 && brave) { tx = me[0]; tz = me[1] > o[1] ? see.hz : -see.hz; if (Math.abs(o[1]) > 0.5) tz = o[1] > 0 ? -see.hz * 0.6 : see.hz * 0.6; } });
      if (s.card === 2 && see.t % 16 > 9) { const ex = see.hx - Math.abs(me[0]), ez = see.hz - Math.abs(me[1]); if (ex < ez) { tx = (me[0] > 0 ? 1 : -1) * 30; tz = me[1]; } else { tz = (me[1] > 0 ? 1 : -1) * 30; tx = me[0]; } }
      const e = wrap(Math.atan2(tz - me[1], tx - me[0]) - me[2] + wob), back = Math.abs(e) > 2.3 && edge, turn = back ? cl(wrap(e + Math.PI) * 1.1) : cl(e * 1.15), go = back ? -0.9 : Math.max(0.12, Math.cos(e)) * (edge && Math.abs(e) > 1 ? 0 : 1);
      let L = cl(go + turn), R = cl(go - turn); if (gooseT > 0.9) { L = -L; R = -R; }
      if (s.side !== 'R') lever('l', L); if (s.side !== 'L') lever('r', R);
      if (prey && shoveT < 0 && !s.cool && Math.abs(e) < 0.33 && bd < 5.5 && !edge) { shoveT = 1.5 + f() * 3; if (f() < 0.7) send({ s: 1 }); }
    },
  };
}
