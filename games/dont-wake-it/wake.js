// How asleep is it? The same sums run in every phone and in every robot.
// Everything is in m/s2 without gravity. A hand trembles at 0.3 to 0.8, a careful walk is 1 to 2.5, a jolt is 6 or more.
export const LIMIT = { still: 0.95, slow: 1.5, mid: 2.6, fast: 4.6 };
const SMOOTH = 0.16, GRACE = 1.6, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export function mind() {
  const m = { w: 0, s: 0, lim: LIMIT.mid, eff: LIMIT.mid, floor: 0.25, gain: 1, grace: GRACE, idle: 0, jolt: 0, sum: 0, time: 0, moved: 0, rock: 0, cal: null, lonely: false };
  /** A new sensor reading. */
  m.feel = (shake, dt) => { m.s += (Math.min(shake, 25) - m.s) * (1 - Math.exp(-dt / SMOOTH)); if (shake > m.jolt) m.jolt = Math.min(shake, 40); };
  /** Movement after this phone's own noise and springiness are taken out. */
  m.level = () => Math.max(0, m.s - Math.max(0, m.floor - 0.25)) * m.gain;
  m.fresh = () => { m.w = 0; m.grace = GRACE; m.idle = 0; m.rock = 0; m.moved = 0; m.eff = m.lim; };
  /** One step. Returns true at the moment it wakes. */
  m.tick = (dt, live, sensor) => {
    const v = m.level();
    if (m.lim > m.eff) m.eff = m.lim; else m.eff = Math.max(m.lim, m.eff - dt * 6.5); // stricter comes in over about half a second
    if (m.cal) m.cal.push(m.s);
    if (v > 0.75) m.moved += dt;
    if (live) { m.sum += v * dt; m.time += dt; }
    m.idle = sensor && m.s < 0.07 ? m.idle + dt : 0; m.lonely = m.idle > 5; // nobody is this calm: it is lying on a table
    if (m.grace > 0) { m.grace -= dt; m.w = Math.max(0, m.w - dt * 0.2); return false; }
    const over = (v - m.eff) / m.eff;
    if (over > 0) m.w += Math.min(2.2, 0.25 + over * 0.8) * dt; else if (m.lonely) m.w += 0.12 * dt; else m.w -= (0.06 + 0.3 * -over) * dt;
    m.w = clamp(m.w, 0, 1);
    return m.w >= 1;
  };
  /** Rocking it back to sleep: slow and smooth, by moving or by tilting. 0 to 1. */
  m.sway = (dt, tilt) => {
    const v = m.level();
    if (v > 4.4) m.rock -= dt * 0.5; else if (v < 3.4 && (v > 0.6 || (tilt > 0.15 && tilt < 2.2))) m.rock += dt / 2.4; else m.rock -= dt * 0.08;
    return (m.rock = clamp(m.rock, 0, 1));
  };
  m.practice = () => { m.cal = []; };
  /** The practice tells us how noisy this phone is and how this person walks. */
  m.learn = () => {
    const a = (m.cal || []).sort((x, y) => x - y); m.cal = null; if (a.length < 40) return;
    m.floor = clamp(a[Math.floor(a.length * 0.15)], 0.05, 1.3);
    const walk = a[Math.floor(a.length * 0.7)] - Math.max(0, m.floor - 0.25);
    m.gain = walk < 0.7 ? 1 : clamp(1.6 / walk, 0.78, 1.2);
  };
  return m;
}
