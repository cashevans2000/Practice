// A robot of ordinary talent. It only knows what its own phone shows, plus `heard`: what people shouted at it.
export default ({ me, rand, pick, send }) => {
  let s = {}, T = 0, seen = {}, todo = [], busy = 0, jobs = [], evDone = 0, voted = 0, trick = 0, fidget = 6 + rand(30), key = '';
  const r = (a, b) => a + (b - a) * rand(1000) / 1000, later = (d, fn) => jobs.push({ at: T + d, fn });
  const evil = () => s.role === 'sinker';
  function operate(j) {
    const c = s.panel && s.panel[j.c]; if (!c) return; let v = j.v;
    if (c.o && r(0, 1) < 0.07 && !j.again) { v = rand(c.o.length); if (v !== j.v) { j.again = 1; j.at = T + r(1, 2); todo.push(j); } }
    j.last = T; send({ c: j.c, v }); last = j;
  }
  let last = null;
  return {
    ui(n) {
      const k = n.ph + n.fl; if (k !== key) { key = k; todo = []; jobs = []; voted = 0; busy = 0; trick = T + 11 + r(0, 6); if (n.ph === 'brief') later(r(2, 4.5), () => send({ peek: 1 })); if (n.ph === 'argue') later(r(14, 24), () => send({ ready: 1 })); }
      s = n;
      if (s.ph === 'vote' && !voted) { voted = 1; later(r(2, 7), () => { const sus = s.sus || []; send({ vote: r(0, 1) < 0.22 ? 'none' : sus.length && r(0, 1) < 0.7 ? pick(sus) : pick(s.who) }); }); }
      if (s.ph !== 'fly') return;
      if (s.ord && evil() && !s.ord.dot && !seen['o' + s.ord.i]) { seen['o' + s.ord.i] = 1; if (r(0, 1) < 0.4) send({ mum: s.ord.i }); } // says nothing, looks innocent
      (s.heard || []).forEach((h) => { if (seen[h.i]) return; seen[h.i] = 1; if (r(0, 1) < (evil() ? 0.3 : 0.08)) return; const c = s.panel[h.c]; todo.push({ i: h.i, c: h.c, v: h.v, at: T + r(1.2, 4.2) + (c && c.w ? r(1, 5) : 0) }); });
      if (s.ev && s.ev.i !== evDone) {
        evDone = s.ev.i; const e = s.ev, ok = r(0, 1) < (evil() ? 0.7 : 0.9);
        if (e.k === 'zap') { if (!ok) later(e.warn + r(0.6, 2.5), () => send({ e: e.i, bad: 1 })); }
        else { const d = e.warn + r(2.2, 4.4); for (let i = 1; i < 5; i++) later(e.warn + (d - e.warn) * i / 5, () => send({ e: e.i, p: i / 5 })); if (ok) later(d, () => send({ e: e.i, p: 1 })); }
      }
    },
    fx(d) { if (d && d.slip && last && T - last.last < 0.5) { last.at = T + r(0.7, 1.8); todo.push(last); } },
    tick(dt) {
      T += dt; for (let i = jobs.length - 1; i >= 0; i--) if (jobs[i].at <= T) jobs.splice(i, 1)[0].fn();
      if (s.ph !== 'fly' || !s.go || s.ev) return;
      if (T > busy) { let b = -1; todo.forEach((j, i) => { if (j.at <= T && (b < 0 || j.at < todo[b].at)) b = i; }); if (b >= 0) { const j = todo.splice(b, 1)[0]; if ((s.heard || []).some((h) => h.i === j.i) || r(0, 1) < 0.3) { busy = T + r(0.7, 2.2); later(busy - T - 0.05, () => operate(j)); } } }
      if (evil() && T > trick && s.cd <= 0.1) { trick = T + 14.5 + r(0, 8); send({ scr: pick([0, 1, 2, 2]) }); }
      if (!evil() && (fidget -= dt) < 0) { fidget = r(14, 60); send({ scr: rand(3) }); }
    },
  };
};
