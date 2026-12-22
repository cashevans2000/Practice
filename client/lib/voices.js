// Recorded hosts. /voices/index.json says where each line sits inside each host's file:
// {files: {ed: 'ed.mp3'}, clips: {cw_hen0: ['ed', start, seconds]}, text: {'touch a wall': 'cmd12'}}. No file? Everything falls back to the browser voice.
let index = null; const buffers = {}, loading = {}, lastPick = {};
export const plain = (t) => String(t == null ? '' : t).toLowerCase().replace(/[^a-z0-9 ]+/g, '').replace(/\s+/g, ' ').trim();
const ready = typeof fetch === 'function' ? fetch('/voices/index.json').then((r) => (r.ok ? r.json() : null)).then((j) => { index = j; return j; }).catch(() => null) : Promise.resolve(null);
/** Fetches and decodes the hosts' files, one after the other. */
export async function load(ctx) {
  await ready; if (!index || loading.all) return; loading.all = true;
  for (const f in index.files) try { const b = await (await fetch('/voices/' + index.files[f])).arrayBuffer(); buffers[f] = await new Promise((ok, no) => { const p = ctx.decodeAudioData(b, ok, no); if (p && p.then) p.then(ok, no); }); } catch (e) { /* that host stays quiet, the browser voice steps in */ }
}
/** key can be a clip, or the start of a numbered group ('cw_hit' -> cw_hit0, cw_hit1...). Never the same one twice in a row. */
export function find(keys, text, names) {
  if (!index) return null;
  // A line with somebody's own name in it beats the general one, most of the time.
  if (names && names.length) { const mine = []; [].concat(keys || []).forEach((k) => names.forEach((n) => { const id = k + '_' + plain(n).split(' ')[0]; if (index.clips[id] && buffers[index.clips[id][0]]) mine.push(id); })); if (mine.length && (names.always || Math.random() < 0.6)) { const k = mine[Math.floor(Math.random() * mine.length)], [f, at, len] = index.clips[k]; return { key: k, buffer: buffers[f], at, len }; } }
  const all = Object.keys(index.clips), pool = [];
  [].concat(keys || []).forEach((k) => { if (index.clips[k]) pool.push(k); else all.forEach((c) => { if (c.indexOf(k) === 0 && /^\d+$/.test(c.slice(k.length))) pool.push(c); }); });
  if (!pool.length && text) { const k = index.text[plain(text)]; if (k) pool.push(k); }
  const good = pool.filter((k) => buffers[index.clips[k][0]]); if (!good.length) return null;
  const id = good[0], fresh = good.length > 1 ? good.filter((k) => k !== lastPick[id]) : good, k = fresh[Math.floor(Math.random() * fresh.length)]; lastPick[id] = k;
  const [f, at, len] = index.clips[k]; return { key: k, buffer: buffers[f], at, len };
}
