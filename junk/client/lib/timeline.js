/**
 * When each person is revealed on the results screen, from last place to first. The TV and the phones share it,
 * so a phone never gives away the winner before the TV does.
 * Returns {top, rest, at: {id: ms}, drum, win, end, flat}. flat: nobody scored, so nobody won.
 */
export function podium(board, awards = 0) {
  const flat = !board.some((r) => r.rank === 1 && r.score > 0);
  const top = flat ? [] : board.filter((r) => r.rank <= 3);
  const rest = flat ? board.slice() : board.filter((r) => r.rank > 3);
  const at = {};
  let t = 900;
  for (let i = rest.length - 1; i >= 0; i--) { at[rest[i].id] = t; t += flat ? 160 : 420; }
  if (rest.length) t += 500;
  [3, 2].forEach((k) => { const g = top.filter((r) => r.rank === k); if (g.length) { g.forEach((r) => { at[r.id] = t; }); t += 1500; } });
  const drum = t;
  if (!flat) t += 1900;
  const win = t;
  top.forEach((r) => { if (r.rank === 1) at[r.id] = win; });
  const awardsAt = win + (flat ? 900 : 2600);
  return { top, rest, at, drum, win, awardsAt, end: awardsAt + awards * 1500 + 400, flat };
}
/** 1 -> "1st" */
export function nth(n) { return n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'); }
/** ["Al","Bo","Cy"] -> "Al, Bo and Cy" */
export function list(names) { return names.length < 2 ? names.join('') : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1]; }
