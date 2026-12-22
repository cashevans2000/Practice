// Storage can be blocked (private mode, old TVs). Fall back to memory so nothing breaks.
const mem = {};
function area(name) {
  let s = null;
  try { s = window[name]; s.setItem('lrr_t', '1'); s.removeItem('lrr_t'); } catch (e) { s = null; }
  return {
    get(k) { try { const v = s ? s.getItem('lrr_' + k) : mem[k]; return v ? JSON.parse(v) : null; } catch (e) { return null; } },
    set(k, v) { try { if (s) s.setItem('lrr_' + k, JSON.stringify(v)); else mem[k] = JSON.stringify(v); } catch (e) { /* full or blocked */ } },
    del(k) { try { if (s) s.removeItem('lrr_' + k); delete mem[k]; } catch (e) { /* blocked */ } },
  };
}
export const local = area('localStorage');
export const session = area('sessionStorage');
