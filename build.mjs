import { build } from 'esbuild';
import { cp, mkdir, readdir, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.dirname(fileURLToPath(import.meta.url));
/** DIST=dist-x builds somewhere else. ONLY_GAME=id leaves the other games out (a broken one can't block you). */
export async function buildAll({ out = process.env.DIST || 'dist', only = process.env.ONLY_GAME } = {}) {
  const dist = path.resolve(ROOT, out);
  await rm(dist, { recursive: true, force: true }); await mkdir(dist, { recursive: true });
  const dirs = (await readdir(path.join(ROOT, 'games'))).filter((d) => existsSync(path.join(ROOT, 'games', d, 'meta.js')) && (only ? only.split(',').includes(d) : d !== 'demo')).sort();
  const games = (side) => ({ name: 'games', setup(b) {
    b.onResolve({ filter: /^virtual:games$/ }, () => ({ path: side, namespace: 'games' }));
    b.onLoad({ filter: /.*/, namespace: 'games' }, () => ({ resolveDir: ROOT, loader: 'js', contents:
      dirs.map((d, i) => `import m${i} from './games/${d}/meta.js'; import g${i} from './games/${d}/${side}.js';` + (side === 'tv' ? `import b${i} from './games/${d}/bot.js';` : '')).join('\n')
      + `\nexport default [${dirs.map((d, i) => `{meta: m${i}, start: g${i}${side === 'tv' ? `, bot: b${i}` : ''}}`).join(',')}].sort((a, b) => a.meta.order - b.meta.order);` }));
  } });
  for (const side of ['tv', 'phone']) await build({
    entryPoints: [path.join(ROOT, 'client', side, 'main.js')], outfile: path.join(dist, side + '.js'), bundle: true, minify: true, format: 'iife',
    // Phones: iOS 12 and up. The TV page runs on a laptop or a recent TV.
    target: side === 'phone' ? ['es2017', 'chrome60', 'safari12'] : ['es2019', 'chrome70', 'safari13'], supported: { destructuring: true },
    plugins: [games(side)], logLevel: 'error', legalComments: 'none', loader: { '.woff2': 'file', '.woff': 'file', '.svg': 'text' }, assetNames: 'fonts/[name]-[hash]', publicPath: '/',
  });
  for (const f of ['tv.html', 'index.html']) await cp(path.join(ROOT, 'client', f), path.join(dist, f));
  await cp(path.join(ROOT, 'client', 'static'), dist, { recursive: true });
  return dirs;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log('built', (await buildAll()).join(', '));
