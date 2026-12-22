/**
 * The drawing format, shared by the server, the TV, the phone and the bots. No DOM in here.
 * A drawing is a list of strokes. A stroke is [color, size, x0, y0, x1, y1, ...], all integers.
 * The page is 0..1000 both ways. Strokes may run a little over the edge so lines can leave the page cleanly.
 */
export const LO = -40, HI = 1040;
export const MAX_POINTS = 5000, MAX_STROKES = 500; // worst case is about 50 KB of JSON
export const PAPER = '#FFFFFF';
export const SIZES = [9, 24, 54];   // pen widths, in page units
export const ERASERS = [28, 54, 80]; // the white one is fatter: it is for fingers in a hurry
export const PAIRS = [
  ['#1B1436', '#F04A2A'], ['#2F49D8', '#FFB01F'], ['#0C7C59', '#FF6FA8'], ['#7A2FBF', '#FF8A1F'], ['#B3123F', '#35B0E6'],
  ['#0B4F8A', '#F2643D'], ['#6B3E1D', '#5DB83C'], ['#123D3A', '#E8489B'], ['#3A2A8C', '#19B394'], ['#8A1C7C', '#F2AE00'],
];
export const inkOf = (pair, c) => (c === 2 ? PAPER : (PAIRS[pair] || PAIRS[0])[c]);
export const widthOf = (c, s) => (c === 2 ? ERASERS : SIZES)[s];
export const countPoints = (strokes) => { let n = 0; for (let i = 0; i < strokes.length; i++) n += (strokes[i].length - 2) / 2; return n; };

/** Hostile input in, clean strokes out. Bad strokes are dropped. Returns null if it is not a drawing at all. */
export function cleanStrokes(raw) {
  if (!Array.isArray(raw)) return null;
  const out = [];
  let points = 0;
  for (let i = 0; i < raw.length && i < MAX_STROKES * 2 && out.length < MAX_STROKES; i++) {
    const s = raw[i];
    if (!Array.isArray(s) || s.length < 4 || s.length % 2 || s.length > MAX_POINTS * 2 + 2) continue;
    if (s[0] !== 0 && s[0] !== 1 && s[0] !== 2) continue;
    if (s[1] !== 0 && s[1] !== 1 && s[1] !== 2) continue;
    let ok = true;
    for (let j = 2; j < s.length; j++) if (!Number.isInteger(s[j]) || s[j] < LO || s[j] > HI) { ok = false; break; }
    if (!ok) continue;
    const n = (s.length - 2) / 2;
    if (points + n > MAX_POINTS) break;
    points += n;
    out.push(s.slice());
  }
  return raw.length && !out.length ? null : out;
}

/** Ramer-Douglas-Peucker on a flat [x,y,...] list, then puts points back so no gap is over `gap`. Returns integers. */
export function simplify(p, eps = 1.3, gap = 30) {
  const n = p.length / 2;
  if (n < 2) return p.map(Math.round);
  const keep = new Array(n).fill(false);
  keep[0] = keep[n - 1] = true;
  const stack = [[0, n - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const ax = p[a * 2], ay = p[a * 2 + 1], dx = p[b * 2] - ax, dy = p[b * 2 + 1] - ay, dd = dx * dx + dy * dy;
    let far = -1, best = eps * eps;
    for (let i = a + 1; i < b; i++) {
      const px = p[i * 2] - ax, py = p[i * 2 + 1] - ay;
      const t = dd ? Math.max(0, Math.min(1, (px * dx + py * dy) / dd)) : 0;
      const ex = px - t * dx, ey = py - t * dy, d = ex * ex + ey * ey;
      if (d > best) { best = d; far = i; }
    }
    if (far > 0) { keep[far] = true; stack.push([a, far], [far, b]); }
  }
  const out = [];
  let lx = 0, ly = 0;
  for (let i = 0; i < n; i++) {
    const x = p[i * 2], y = p[i * 2 + 1];
    if (!keep[i] && i + 1 < n) { const nx = p[i * 2 + 2] - lx, ny = p[i * 2 + 3] - ly; if (nx * nx + ny * ny > gap * gap) keep[i] = true; }
    if (!keep[i]) continue;
    lx = x; ly = y;
    const rx = Math.round(x), ry = Math.round(y), m = out.length;
    if (!m || out[m - 2] !== rx || out[m - 1] !== ry || i === n - 1 && m === 2) out.push(rx, ry);
  }
  return out;
}

/** A lighter copy for thumbnails. */
export function lite(strokes, eps, maxPoints) {
  let out = strokes;
  for (let k = 0; k < 5; k++) {
    out = strokes.map((s) => [s[0], s[1]].concat(simplify(s.slice(2), eps, 60 + eps * 6)));
    if (countPoints(out) <= maxPoints) break;
    eps *= 1.7;
  }
  return out;
}

/**
 * Walk one stroke as smooth quadratic curves. Gentle bends are rounded through the midpoints, real corners stay sharp.
 * to = {move(x,y), line(x,y), quad(cx,cy,x,y)}
 */
export function walk(s, to) {
  const n = (s.length - 2) / 2;
  to.move(s[2], s[3]);
  for (let i = 1; i < n - 1; i++) {
    const k = 2 + i * 2, x = s[k], y = s[k + 1];
    let ax = s[k - 2] - x, ay = s[k - 1] - y, bx = s[k + 2] - x, by = s[k + 3] - y;
    const la = Math.sqrt(ax * ax + ay * ay) || 1, lb = Math.sqrt(bx * bx + by * by) || 1;
    ax /= la; ay /= la; bx /= lb; by /= lb;
    const straight = -(ax * bx + ay * by); // 1 = dead straight, -1 = right back again
    const soft = Math.max(0, Math.min(1, (straight - 0.17) / 0.47));
    const ma = Math.min(la / 2, 4 + soft * la / 2), mb = Math.min(lb / 2, 4 + soft * lb / 2);
    to.line(x + ax * ma, y + ay * ma);
    to.quad(x, y, x + bx * mb, y + by * mb);
  }
  if (n > 1) to.line(s[s.length - 2], s[s.length - 1]);
}

/** Paint one stroke on a 2d canvas context whose scale is already page units. */
export function paint(g, s, pair) {
  const w = widthOf(s[0], s[1]), c = inkOf(pair, s[0]);
  let dot = true;
  for (let i = 4; i < s.length; i += 2) if (s[i] !== s[2] || s[i + 1] !== s[3]) { dot = false; break; }
  g.beginPath();
  if (dot) { g.fillStyle = c; g.arc(s[2], s[3], w / 2, 0, Math.PI * 2); g.fill(); return; }
  g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
  walk(s, { move: (x, y) => g.moveTo(x, y), line: (x, y) => g.lineTo(x, y), quad: (a, b, x, y) => g.quadraticCurveTo(a, b, x, y) });
  g.stroke();
}

/** The same curve as short straight steps, for the replay. Returns a flat [x,y,...] list. */
export function flatten(s) {
  const o = [];
  let cx = 0, cy = 0;
  const line = (x, y) => { const d = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)), k = Math.ceil(d / 12); const x0 = cx, y0 = cy; for (let i = 1; i <= k; i++) o.push(x0 + (x - x0) * i / k, y0 + (y - y0) * i / k); cx = x; cy = y; };
  walk(s, {
    move: (x, y) => { o.push(x, y); cx = x; cy = y; }, line,
    quad: (a, b, x, y) => { const x0 = cx, y0 = cy, d = Math.abs(a - x0) + Math.abs(b - y0) + Math.abs(x - a) + Math.abs(y - b), k = Math.max(2, Math.ceil(d / 10)); for (let i = 1; i <= k; i++) { const t = i / k, u = 1 - t; o.push(u * u * x0 + 2 * u * t * a + t * t * x, u * u * y0 + 2 * u * t * b + t * t * y); } cx = x; cy = y; },
  });
  if (o.length === 2) o.push(o[0], o[1]);
  return o;
}
