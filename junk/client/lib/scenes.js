import { clear } from './ui.js';

/**
 * Runs a game's scenes. Each scene is (root, view, ctx) => update(view) | {update, destroy} | undefined.
 * A scene is rebuilt only when the phase key changes, so text boxes keep focus across syncs.
 */
export function sceneRunner(root, makeCtx) {
  let cur = null, sig = '';
  function stop() {
    if (!cur) return;
    cur.timers.forEach(clearTimeout);
    cur.offs = {};
    if (cur.destroy) try { cur.destroy(); } catch (e) { console.error(e); }
    cur = null;
  }
  return {
    /** env = {id, phase, key, v} */
    show(env, scenes) {
      const s = env.id + ':' + env.key + ':' + env.phase;
      if (cur && s === sig) { if (cur.update) try { cur.update(env.v); } catch (e) { console.error(e); } return false; }
      stop();
      sig = s;
      clear(root);
      root.className = 'scene g-' + env.id + ' phase-' + env.phase;
      const me = cur = { timers: [], offs: {} };
      const ctx = makeCtx({
        after: (ms, fn) => { const t = setTimeout(() => { if (cur === me) try { fn(); } catch (e) { console.error(e); } }, ms); me.timers.push(t); return t; },
        on: (name, fn) => { me.offs[name] = fn; },
      }, env);
      const f = scenes[env.phase] || scenes.fallback;
      if (!f) { console.warn('no scene for', env.id, env.phase); return true; }
      try {
        const r = f(root, env.v, ctx);
        if (typeof r === 'function') me.update = r; else if (r) { me.update = r.update; me.destroy = r.destroy; }
      } catch (e) { console.error('scene failed', env.id, env.phase, e); }
      return true;
    },
    fx(name, data) { if (cur && cur.offs[name]) { cur.offs[name](data); return true; } return false; },
    stop() { stop(); sig = ''; clear(root); root.className = 'scene'; },
  };
}
