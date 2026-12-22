import { createRequire } from 'node:module';
let pw; for (const base of ['/opt/npm-tools/node_modules/', new URL('../node_modules/', import.meta.url).pathname]) { try { pw = createRequire(base)('playwright'); break; } catch { /* next */ } }
export const launch = () => pw.chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--mute-audio', '--no-proxy-server', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
