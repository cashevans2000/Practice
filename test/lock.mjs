import { open, unlink, stat, utimes } from 'node:fs/promises';
/** One browser run at a time on this machine, shared with test/shots.mjs. Returns a function that cleans up and lets the next one in. */
export async function lock(cleanup) {
  const LOCK = '/tmp/junk-shots.lock';
  for (;;) { try { await (await open(LOCK, 'wx')).close(); break; } catch { try { if (Date.now() - (await stat(LOCK)).mtimeMs > 8 * 60e3) await unlink(LOCK); } catch { /* gone */ } await new Promise((r) => setTimeout(r, 500)); } }
  const beat = setInterval(() => { const t = new Date(); utimes(LOCK, t, t).catch(() => {}); }, 60e3);
  let over = false;
  const done = async () => { if (over) return; over = true; clearInterval(beat); await cleanup(); await unlink(LOCK).catch(() => {}); };
  for (const s of ['SIGINT', 'SIGTERM']) process.on(s, async () => { await done(); process.exit(1); });
  return done;
}
