// node games/ugly-art/pad-check.mjs [--port 4130]
// Draws on the real pad with fingers and a mouse, undoes, clears, refreshes, rotates, runs out of time,
// and checks that exactly the right strokes come out on the TV. Exits 1 if anything is off.
import { createRequire } from 'node:module';
import { open, unlink, stat, rm } from 'node:fs/promises';
import path from 'node:path';
import { ROOT, startServer, client, until, wait } from '../../test/lib.mjs';
import { buildAll } from '../../build.mjs';
import { countPoints } from './ink.js';
const { chromium } = createRequire('/opt/npm-tools/node_modules/')('playwright');
const i = process.argv.indexOf('--port');
const PORT = i > 0 ? Number(process.argv[i + 1]) : 4130;
const LOCK = '/tmp/junk-shots.lock'; // one browser at a time, shared with test/shots.mjs
for (;;) { try { await (await open(LOCK, 'wx')).close(); break; } catch { try { if (Date.now() - (await stat(LOCK)).mtimeMs > 8 * 60e3) await unlink(LOCK); } catch { /* gone */ } await wait(500); } }

let srv, browser, failed = 0;
const dist = 'dist-pad-' + PORT;
const ok = (yes, what, extra = '') => { if (!yes) failed++; console.log(`  ${yes ? 'ok  ' : 'FAIL'} ${what}${yes ? '' : '  ' + extra}`); };
try {
  await buildAll({ out: dist, only: 'ugly-art' });
  srv = await startServer({ port: PORT, only: 'ugly-art', dist });
  browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-gpu', '--mute-audio'] });
  const errors = [];
  const tv = client(PORT, { t: 'host' });
  const code = (await until(() => tv.hosting, 5000, 'room')).code;

  async function phone(name, { touch = true, noPointer = false } = {}) {
    const c = await browser.newContext({ viewport: { width: 375, height: 667 }, deviceScaleFactor: 2, hasTouch: touch, isMobile: touch });
    if (noPointer) await c.addInitScript(() => { delete window.PointerEvent; });
    const page = await c.newPage();
    page.on('pageerror', (e) => errors.push(name + ': ' + e.message));
    await page.goto(`http://127.0.0.1:${PORT}/${code}`);
    await page.fill('#name', name);
    await page.click('#join');
    await page.waitForFunction(() => window.__jd.state && window.__jd.state.me);
    const cdp = await c.newCDPSession(page);
    const box = () => page.locator('.ua-canvas').boundingBox();
    const at = async (x, y) => { const b = await box(); return { x: b.x + x * b.width, y: b.y + y * b.height }; };
    const send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    const p = {
      page, name, id: await page.evaluate(() => window.__jd.state.me.id), box, send, at,
      /** A finger stroke through points in 0..1. extra: a second finger that lands halfway. */
      async finger(pts, { extra = false, lift = true } = {}) {
        const q = []; for (const [x, y] of pts) q.push(await at(x, y));
        await send('touchStart', [{ ...q[0], id: 1 }]);
        for (let k = 1; k < q.length; k++) {
          const list = [{ ...q[k], id: 1 }];
          if (extra && k >= q.length / 2) list.push({ x: q[0].x + 60, y: q[0].y + 90 + k * 3, id: 2 });
          if (extra && k === Math.ceil(q.length / 2)) await send('touchStart', list); else await send('touchMove', list);
        }
        if (lift) await send('touchEnd', []);
        await wait(40);
      },
      async mouse(pts) { for (let k = 0; k < pts.length; k++) { const q = await at(...pts[k]); await page.mouse.move(q.x, q.y); if (!k) await page.mouse.down(); } await page.mouse.up(); await wait(40); },
      hist: () => page.evaluate(() => { const s = JSON.parse(sessionStorage.getItem('jd_ugly_pad') || 'null'); return s ? s.hist : []; }),
      async count() { const l = await p.hist(); return l.slice(l.lastIndexOf(0) + 1).length; },
      ink: () => page.evaluate(() => { const c = document.querySelector('.ua-canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let k = 0; k < d.length; k += 4) if (d[k] + d[k + 1] + d[k + 2] < 700) n++; return n; }),
      tap: (label) => page.locator(`[aria-label="${label}"]`).click(),
    };
    return p;
  }
  const arc = (cx, cy, r, n = 24) => Array.from({ length: n }, (_, k) => [cx + Math.cos(k / (n - 1) * 5.5) * r, cy + Math.sin(k / (n - 1) * 5.5) * r]);
  const seg = (x1, y1, x2, y2, n = 12) => Array.from({ length: n }, (_, k) => [x1 + (x2 - x1) * k / (n - 1), y1 + (y2 - y1) * k / (n - 1)]);

  const A = await phone('Finger'), B = await phone('Mouse', { touch: false }), C = await phone('Old iPhone', { noPointer: true });
  const start = async () => { await A.page.evaluate(() => window.__jd.send({ t: 'cmd', a: 'start' })); await until(() => tv.state.room.stage === 'intro', 5000, 'intro'); await A.page.evaluate(() => window.__jd.send({ t: 'cmd', a: 'skip' })); };
  await start();
  for (const p of [A, B, C]) await p.page.waitForSelector('.ua-canvas');
  await wait(700);

  console.log('finger (PointerEvents)');
  const b = await A.box();
  ok(b.width >= 300 && Math.abs(b.width - b.height) < 1, 'pad is big and square', JSON.stringify(b));
  const doneBox = await A.page.locator('.ua-done').boundingBox();
  ok(doneBox.y + doneBox.height <= 667, 'every tool fits on a 375x667 screen', JSON.stringify(doneBox));
  await A.finger(arc(0.5, 0.45, 0.25));
  ok(await A.count() === 1, 'one stroke per finger swipe', `got ${await A.count()}`);
  await A.finger(seg(0.1, 0.9, 0.9, 0.85), { extra: true });
  ok(await A.count() === 2, 'a second finger is ignored', `got ${await A.count()}`);
  const second = (await A.hist())[1];
  ok(second && second[second.length - 2] > 850 && second.slice(2).filter((_, k) => k % 2).every((y) => y > 800), 'the line did not jump to the second finger', JSON.stringify(second));
  await A.tap('Color 2'); await A.tap('Fat');
  await A.finger([[0.4, 0.4], [0.4, 0.4]]);
  const dot = (await A.hist())[2];
  ok(dot && dot[0] === 1 && dot[1] === 2 && dot.length <= 6, 'a tap makes a dot in the chosen color and size', JSON.stringify(dot));
  const scrolled = await A.page.evaluate(() => window.pageYOffset);
  ok(scrolled === 0, 'the page did not scroll', String(scrolled));
  const before = await A.ink();
  await A.tap('Undo');
  ok(await A.count() === 2 && await A.ink() < before, 'undo removes the last stroke');
  await A.tap('Clear the page');
  ok(await A.count() === 0 && await A.ink() === 0, 'clear wipes the page');
  await A.tap('Undo');
  ok(await A.count() === 2 && await A.ink() > 0, 'undo brings a cleared page back');
  await A.page.reload();
  await A.page.waitForSelector('.ua-canvas'); await wait(700);
  ok(await A.count() === 2 && await A.ink() > 0, 'a refresh keeps the drawing', `got ${await A.count()}`);
  await A.tap('Undo'); await A.tap('Undo'); await A.finger(arc(0.5, 0.45, 0.25)); await A.finger(seg(0.1, 0.9, 0.9, 0.85));
  await A.page.setViewportSize({ width: 667, height: 375 }); await wait(800);
  const w = await A.box(), wd = await A.page.locator('.ua-done').boundingBox();
  ok(w.height >= 220 && w.y + w.height <= 376 && wd.y + wd.height <= 376 && wd.x >= w.x + w.width, 'sideways: pad and tools both fit', JSON.stringify([w, wd]));
  ok(await A.count() === 2 && await A.ink() > 0, 'sideways: the drawing is still there');
  await A.finger(seg(0.2, 0.2, 0.8, 0.2));
  await A.page.setViewportSize({ width: 375, height: 667 }); await wait(800);
  ok(await A.count() === 3, 'drawing sideways works');

  console.log('mouse');
  await B.mouse(seg(0.1, 0.1, 0.9, 0.9)); await B.tap('Eraser'); await B.mouse(seg(0.1, 0.9, 0.9, 0.1)); await B.tap('Color 2'); await B.mouse(arc(0.5, 0.5, 0.3));
  await B.tap('Undo'); await B.mouse(arc(0.5, 0.5, 0.2));
  const m = await B.hist();
  ok(m.length === 3 && m[1][0] === 2 && m[2][0] === 1, 'three strokes, one of them eraser', JSON.stringify(m.map((s) => s.slice(0, 2))));
  await B.mouse([[0.5, 0.5], [0.8, 0.5], [1.2, 0.5], [1.2, 0.7], [0.7, 0.7]]);
  ok(await B.count() === 4 && (await B.hist())[3].slice(2).every((n) => n >= -40 && n <= 1040), 'leaving the page and coming back is one stroke');

  console.log('touch events only (iOS 12)');
  await C.finger(arc(0.5, 0.5, 0.3)); await C.finger(seg(0.2, 0.8, 0.8, 0.8), { extra: true });
  ok(await C.count() === 2, 'draws without PointerEvents', `got ${await C.count()}`);
  await wait(3200); // a draft goes out
  await C.page.evaluate(() => sessionStorage.clear());
  await C.page.reload();
  await C.page.waitForSelector('.ua-canvas'); await wait(900);
  ok(await C.ink() > 0, 'a phone that lost its storage gets its drawing back from the server');
  await C.finger(seg(0.2, 0.3, 0.8, 0.3));
  ok(await C.count() === 3, 'and can keep drawing on it', `got ${await C.count()}`);

  console.log('time runs out');
  await B.page.click('.ua-done');
  await until(() => tv.state.game.v.doneIds.length === 1, 3000, 'handing in');
  await A.finger(seg(0.3, 0.6, 0.7, 0.6), { lift: false }); // still drawing when the clock stops
  const want = { [A.id]: 4, [B.id]: 4, [C.id]: 3 };
  await A.page.evaluate(() => window.__jd.send({ t: 'cmd', a: 'skip' }));
  const got = {};
  await until(() => { const g = tv.state.game; if (g && g.v.piece) got[g.v.piece.by] = g.v.piece.strokes; return g && g.phase === 'title'; }, 6000, 'first drawing');
  for (let k = 0; k < 40 && Object.keys(got).length < 3; k++) { await A.page.evaluate(() => window.__jd.send({ t: 'cmd', a: 'skip' })); await wait(150); const g = tv.state.game; if (g && g.v.piece) got[g.v.piece.by] = g.v.piece.strokes; }
  for (const p of [A, B, C]) ok(got[p.id] && got[p.id].length === want[p.id], `${p.name}: ${want[p.id]} strokes reached the TV`, `got ${got[p.id] && got[p.id].length}`);
  const pts = countPoints(got[A.id] || []);
  ok(pts > 20 && pts < 200, 'lines are simplified but not mangled', `${pts} points`);
  ok(!errors.length, 'no errors in the browser', errors.join(' | '));
  ok(!srv.errors(), 'no errors on the server', srv.errors().slice(0, 600));
  tv.close();
} catch (e) { failed++; console.log('  FAIL ' + e.stack); } finally {
  try { await browser?.close(); } catch { /* */ }
  srv?.stop();
  await rm(path.join(ROOT, dist), { recursive: true, force: true });
  await unlink(LOCK).catch(() => {});
}
console.log(failed ? `\n${failed} FAILED` : '\nThe pad works.');
process.exit(failed ? 1 : 0);
