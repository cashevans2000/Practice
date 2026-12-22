/** Follows the server's clock through a phase. v = {secs, left, full} (left and full in real ms). now() = game seconds since the phase began. */
export function clockOf(v) {
  let end = Date.now() + v.left, held = null;
  const { secs, full } = v;
  return {
    now: () => (held != null ? held : Math.max(0, Math.min(secs, secs * (1 - (end - Date.now()) / full)))),
    /** Call on every update. Small differences are just the network, so only a pause or a reconnect moves the clock. */
    sync(n, paused) {
      if (paused) { held = secs * (1 - n.left / full); return; }
      const e = Date.now() + n.left;
      if (held != null || Math.abs(e - end) > 450) end = e;
      held = null;
    },
    /** Game seconds -> real ms (they only differ in tests). */
    ms: (s) => (s / secs) * full,
  };
}
/** Runs fn every frame until the scene is gone. Returns a stop function. */
export function loop(fn) {
  let on = true;
  const step = () => { if (!on) return; fn(); requestAnimationFrame(step); };
  requestAnimationFrame(step);
  return () => { on = false; };
}
