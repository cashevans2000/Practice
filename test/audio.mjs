// Draws every tune and effect in a real browser and measures it: node test/audio.mjs
import { build } from 'esbuild'; import { launch } from './browser.mjs';
const r = await build({ stdin: { contents: "import * as I from './client/lib/audio/synth.js'; import {drawLoop} from './client/lib/audio/loops.js'; import {SONGS} from './client/lib/audio/songs.js'; import {EFFECTS,renderEffect} from './client/lib/audio/effects.js'; window.A={I,drawLoop,SONGS,EFFECTS,renderEffect};", resolveDir: '.' }, bundle: true, write: false, format: 'iife' });
const b = await launch(), p = await b.newPage(); await p.goto('about:blank'); await p.addScriptTag({ content: r.outputFiles[0].text });
const out = await p.evaluate(async () => {
  const M = (ds) => { let pk = 0, s = 0, n = 0, loud = 0; for (const d of ds) { const w = 2400; for (let i = 0; i < d.length; i += w) { let e = 0; const m = Math.min(w, d.length - i); for (let k = 0; k < m; k++) { const x = d[i + k]; if (!(Math.abs(x) >= 0)) return { bad: 'not a number' }; pk = Math.max(pk, Math.abs(x)); e += x * x; } s += e; n += m; loud = Math.max(loud, Math.sqrt(e / m)); } } const db = (x) => +(20 * Math.log10(x || 1e-9)).toFixed(1); return { peak: +pk.toFixed(2), rms: db(Math.sqrt(s / n)), loudest: db(loud) }; };
  const o = {}; for (const n in A.SONGS) { const d = await A.drawLoop(n, 24000); o['tune ' + n] = M([d.L, d.R]); } for (const n in A.EFFECTS) o['sfx ' + n] = M([(await A.renderEffect(n, 0, 44100)).getChannelData(0)]); return o;
});
for (const k in out) console.log(k.padEnd(16), JSON.stringify(out[k])); await b.close();
