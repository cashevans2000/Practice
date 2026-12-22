// The phone's motion sensors. iPhones (iOS 13+) ask the person first and only allow it from a tap on a secure (https) page.
const g = [0, 0, 0]; let seen = 0, live = false, primed = false; const subs = [];
function onMotion(e) {
  const a = e.accelerationIncludingGravity; if (!a || a.x == null) return;
  seen = Date.now(); live = true;
  const v = [a.x, a.y, a.z];
  if (!primed) { primed = true; g[0] = v[0]; g[1] = v[1]; g[2] = v[2]; }
  for (let i = 0; i < 3; i++) g[i] += (v[i] - g[i]) * 0.12;
  const l = e.acceleration && e.acceleration.x != null ? [e.acceleration.x, e.acceleration.y, e.acceleration.z] : [v[0] - g[0], v[1] - g[1], v[2] - g[2]];
  const shake = Math.sqrt(l[0] * l[0] + l[1] * l[1] + l[2] * l[2]), n = Math.sqrt(g[0] * g[0] + g[1] * g[1] + g[2] * g[2]) || 1;
  const m = { shake, up: [g[0] / n, g[1] / n, g[2] / n] };
  subs.slice().forEach((f) => f(m));
}
export const motion = {
  /** Call from a tap. Resolves true when the phone really sends motion, false when it can't (then use your no-sensor fallback). */
  async ask() {
    try { const D = window.DeviceMotionEvent; if (!D) return false; if (D.requestPermission && (await D.requestPermission()) !== 'granted') return false; } catch (e) { return false; }
    if (!motion.on) { motion.on = true; window.addEventListener('devicemotion', onMotion); }
    for (let i = 0; i < 15; i++) { if (live) return true; await new Promise((r) => setTimeout(r, 100)); }
    return false;
  },
  /** fn({shake: m/s² of movement without gravity, up: [x,y,z] which way is up}) about 60 times a second. Returns an unsubscribe. */
  watch(fn) { subs.push(fn); return () => { const i = subs.indexOf(fn); if (i >= 0) subs.splice(i, 1); }; },
  /** True when readings arrived in the last second. */
  get alive() { return Date.now() - seen < 1000; },
};
