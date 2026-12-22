/** A WebSocket that keeps coming back. onOpen fires on every (re)connect; send your hello there. */
export function connect({ onOpen, onMessage, onStatus }) {
  let ws = null, tries = 0, dead = false, timer = 0, lastSeen = 0;
  const url = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/junk/ws';
  function open() {
    clearTimeout(timer);
    if (dead) return;
    const me = new WebSocket(url);
    ws = me;
    const giveUp = setTimeout(() => { if (me.readyState === 0) me.close(); }, 8000);
    me.onopen = () => { if (ws !== me) return; clearTimeout(giveUp); tries = 0; lastSeen = Date.now(); onStatus(true); onOpen(); };
    me.onmessage = (e) => { if (ws !== me) return; lastSeen = Date.now(); let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (m.t !== 'pong') onMessage(m); };
    me.onclose = () => { clearTimeout(giveUp); if (ws !== me) return; ws = null; if (dead) return; onStatus(false); timer = setTimeout(open, Math.min(4000, 250 * Math.pow(1.7, tries++))); };
  }
  const poke = () => {
    if (dead || document.hidden) return;
    if (!ws || ws.readyState > 1) { tries = 0; open(); } else if (ws.readyState === 1) send({ t: 'ping' });
  };
  document.addEventListener('visibilitychange', poke);
  window.addEventListener('online', poke);
  window.addEventListener('pageshow', poke);
  setInterval(() => {
    if (dead || !ws || ws.readyState !== 1) return;
    // Phones waking from sleep can hold a socket that looks open but is dead.
    if (Date.now() - lastSeen > 25000) { const old = ws; ws = null; try { old.close(); } catch (e) { /* gone */ } onStatus(false); open(); } else send({ t: 'ping' });
  }, 9000);
  function send(o) { if (ws && ws.readyState === 1) { ws.send(JSON.stringify(o)); return true; } return false; }
  open();
  return { send, stop() { dead = true; clearTimeout(timer); if (ws) ws.close(); } };
}
