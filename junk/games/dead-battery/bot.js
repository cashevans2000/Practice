// Robots do not know the answers, so they guess. They do play every mini-game for real.
const seen = {}; // the wire order each robot has watched
let leaked = null;

/** Nobody may learn the right answer before the reveal. */
function peek(v, phase) {
  if (phase !== 'category' && phase !== 'question' && phase !== 'race') return null;
  const s = JSON.stringify(v);
  if (phase === 'race' ? 'yes' in v : /"right"/.test(s)) return 'the right answer is in the view during ' + phase;
  if (phase === 'category' && ('q' in v || 'opts' in v)) return 'the question is in the view before it starts';
  if ('crowd' in v && v.crowd) return 'crowd votes shown before the reveal';
  return null;
}

export default function bot(v, { phase, me, rand }) {
  leaked = leaked || peek(v, phase);
  if ((phase === 'question' && v.done && v.haunts) || phase === 'lights' || phase === 'scores') return v.haunts && v.haunts.length && !v.haunt ? { haunt: v.haunts[rand(v.haunts.length)] } : null;
  if (phase === 'question') return v.done ? null : { pick: rand(4) };
  if ((phase === 'warmup' || phase === 'mini') && !v.inMini) return v.canBet && !v.bet ? { bet: v.who.length > 1 ? v.who[rand(v.who.length)] : rand(2) ? 'yes' : 'no' } : null;
  if (phase === 'race') return v.done ? null : { yes: rand(2) === 0 };
  if (phase !== 'mini' || v.done || !v.run) return null;
  const s = v.shared, r = v.run;
  switch (v.mini.id) {
    case 'pump': return { taps: 3 + rand(5) };
    case 'hold': return r.holding ? { up: true } : { down: true };
    case 'wires': {
      if (s.seq) { seen[me] = s.seq; return null; }
      const order = seen[me] || [];
      return { wire: rand(8) && order[r.p] != null ? order[r.p] : rand(4) };
    }
    case 'odd': return { grid: r.g, cell: rand(5) ? s.grids[r.g].at : rand(16) };
    case 'cut': return r.cuts.length && rand(3) === 0 ? { stop: true } : { cut: rand(5) };
    case 'green': return { at: v.t };
    case 'math': return { sum: r.marks.length, opt: rand(3) };
    case 'torch': return { fuse: rand(5) };
    default: return null;
  }
}
export function check(v, phase) { return leaked || peek(v, phase); }
export function crowdBot(v, { phase, rand }) {
  leaked = leaked || peek(v, phase);
  if (v.done) return null;
  return phase === 'question' ? { pick: rand(4) } : phase === 'race' ? { yes: rand(2) === 0 } : null;
}
