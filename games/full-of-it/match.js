import { looseKey } from '../../server/util.js';

const FILLER = new Set(['their', 'its', 'his', 'her', 'your', 'my', 'our', 'some', 'own', 'real', 'live']);
const single = (w) => {
  if (w.length < 4 || /ss$/.test(w)) return w;
  if (/ies$/.test(w) && w.length > 4) return w.slice(0, -3) + 'y';
  if (/(s|x|z|ch|sh)es$/.test(w)) return w.slice(0, -2);
  return w.replace(/s$/, '');
};
/** Comparison key: "Their own Wombats!" === "wombat". */
export function simple(s) {
  const words = looseKey(s).split(' ');
  const kept = words.filter((w) => !FILLER.has(w));
  return (kept.length ? kept : words).map(single).join(' ');
}
function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
/** Is this lie the truth, a typo of the truth, or the truth with extra words around it? */
export function tooTrue(lie, fact) {
  const l = simple(lie), flat = l.replace(/ /g, '');
  return [fact.a, ...fact.alts].some((t) => {
    const k = simple(t), kf = k.replace(/ /g, '');
    if (flat === kf) return true;
    const slack = kf.length >= 10 ? 2 : kf.length >= 6 ? 1 : 0;
    if (slack && l[0] === k[0] && Math.abs(flat.length - kf.length) <= slack && distance(flat, kf) <= slack) return true;
    return k.length >= 3 && l.split(' ').length <= k.split(' ').length + 3 && (' ' + l + ' ').includes(' ' + k + ' ');
  });
}
/** Make every option look typed by the same hand, so style never gives the truth away. */
export function tidy(text, q) {
  let t = text.replace(/[.!,;:]+$/, '').trim();
  if (/\b(a|an|the) ____/i.test(q)) t = t.replace(/^(a|an|the)\s+(?=\S)/i, '');
  if (t.length > 4 && t === t.toUpperCase()) t = t.toLowerCase();
  t = t || text;
  return t.charAt(0).toUpperCase() + t.slice(1);
}
