import { build } from 'esbuild';
import { cp, mkdir, readdir, readFile, writeFile, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
// Old TVs (2018 Samsung/LG) and old iPhones (iOS 12) are supported on purpose.
const TARGET = ['es2017', 'chrome60', 'safari12'];

export async function buildAll({ out = process.env.DIST || 'dist', only = process.env.ONLY_GAME } = {}) {
  const dist = path.resolve(ROOT, '..', out, 'junk');
  await rm(dist, { recursive: true, force: true });
  await mkdir(dist, { recursive: true });
  const dirs = (await readdir(path.join(ROOT, 'games'))).filter((d) => existsSync(path.join(ROOT, 'games', d, 'server.js')) && (!only || only.split(',').includes(d))).sort();
  const games = (side) => ({
    name: 'games', setup(b) {
      b.onResolve({ filter: /^virtual:games$/ }, () => ({ path: side, namespace: 'games' }));
      b.onLoad({ filter: /.*/, namespace: 'games' }, () => ({
        resolveDir: ROOT, loader: 'js',
        contents: dirs.map((d, i) => `import * as g${i} from './games/${d}/${side}.js';`).join('\n') + `\nexport default {${dirs.map((d, i) => `${JSON.stringify(d)}: g${i}`).join(',')}};`,
      }));
    },
  });
  for (const side of ['tv', 'phone']) {
    await build({
      entryPoints: [path.join(ROOT, 'client', side, 'main.js')], outfile: path.join(dist, side + '.js'),
      bundle: true, minify: true, format: 'iife', target: TARGET, supported: { destructuring: true }, plugins: [games(side)], logLevel: 'error', legalComments: 'none',
      loader: { '.woff2': 'file', '.woff': 'file', '.svg': 'text' }, assetNames: 'fonts/[name]-[hash]', publicPath: '/junk/',
    });
  }
  await cp(path.join(ROOT, 'client', 'tv.html'), path.join(dist, 'tv.html'));
  await cp(path.join(ROOT, 'client', 'index.html'), path.join(dist, 'index.html'));
  if (existsSync(path.join(ROOT, 'client', 'static'))) await cp(path.join(ROOT, 'client', 'static'), dist, { recursive: true });
  return dirs;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await buildAll();
