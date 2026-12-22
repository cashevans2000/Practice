// The ground: four places, seven layers deep, baked into strips. All stupid details live here.
import { f, s, o, INK } from './art.js';
const say = (c, t, x, y, px, col) => { c.fillStyle = col || INK; c.font = px + 'px "Bagel Fat One", sans-serif'; c.textAlign = 'center'; c.fillText(t, x, y); };
export const PROPS = {
  tree(c) { f(c, '#7A4A2A', 'M-9 0H9V-70H-9Z'); o(c, '#3F7F36', 0, -118, 52, 58); o(c, '#569A45', -14, -132, 32, 34); },
  pine(c) { f(c, '#6B4530', 'M-8 0H8V-30H-8Z'); f(c, '#2F6B66', 'M0-190L56-90H26L70-24H-70L-26-90H-56Z'); f(c, '#F3F8FC', 'M0-190L31-134L12-142L0-128L-14-144L-31-134Z'); },
  house(c) { f(c, '#F4E3C1', 'M-70 0H70V-90H-70Z'); f(c, '#C6493A', 'M-88-84L0-150L88-84Z'); f(c, '#7A4A2A', 'M-16 0H16V-52H-16Z'); f(c, '#6FB7D6', 'M-54-70H-28V-42H-54ZM28-70H54V-42H28Z'); f(c, '#9B382C', 'M40-140H58V-104H40Z'); },
  barn(c) { f(c, '#B53A2E', 'M-90 0V-86L-60-140H60L90-86V0Z'); f(c, '#FFF3DC', 'M-36 0V-70H36V0H26L0-32L-26 0Z'); say(c, 'Turnips', 0, -92, 32, '#FFF3DC'); },
  windmill(c, t) { f(c, '#F4E3C1', 'M-34 0L-20-150H20L34 0Z'); f(c, '#7A4A2A', 'M-26-146L0-184L26-146Z'); c.save(); c.translate(0, -146); c.rotate((t || 0) * 0.9); for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); f(c, '#FFF8EA', 'M6-6H100V-34H22Z'); s(c, '#7A4A2A', 5, 'M0 0H102'); } c.restore(); },
  cow(c, t) { const b = Math.abs(Math.sin((t || 0) * 2.6)), y = -46 - b * 130, sq = b < 0.15 ? 1 - (0.15 - b) * 2 : 1; s(c, '#3A4A66', 7, 'M-84 0L-70-44M84 0L70-44M0 0V-38'); s(c, INK, 9, `M-92-46Q0 ${-46 + (b < 0.2 ? 24 : 0)} 92-46`); c.save(); c.translate(0, y); c.rotate(Math.sin((t || 0) * 1.3) * 0.25); c.scale(1 + (1 - sq) * 0.6, sq); f(c, '#FFF8EA', 'M-60-66C-60-88 50-90 56-70V-30C40-18-40-18-58-30Z'); o(c, INK, -26, -62, 18, 13); o(c, INK, 22, -44, 15, 11); s(c, '#FFF8EA', 12, 'M-46-26L-56-2M-20-24L-22 0M20-24L24 0M44-28L56-4'); o(c, '#FFF8EA', 70, -84, 23, 20); o(c, '#F5A9B8', 82, -76, 13, 11); o(c, INK, 66, -92, 4); o(c, INK, 82, -92, 4); f(c, '#C9A777', 'M54-100L46-116L62-106ZM80-104L92-116L90-98Z'); s(c, INK, 4, 'M-58-60Q-80-70-78-48'); c.restore(); },
  picnic(c) { f(c, '#E4572E', 'M-100 0L-70-26H84L104 0Z'); f(c, '#FFF3DC', 'M-62 0L-48-26H-14L-20 0ZM22 0L18-26H50L60 0Z'); f(c, '#A36A2B', 'M-40-20H4V-52H-40Z'); s(c, '#7A4A2A', 5, 'M-36-52Q-18-82 0-52'); f(c, '#F2B632', 'M26-16L62-34L66-16Z'); o(c, '#E8A07A', 86, -44, 17); f(c, '#5B7FDB', 'M68-6L74-30H100L106-6Z'); s(c, INK, 4, 'M80-40l3 2M92-40l3-2M82-34q6-6 10 0'); },
  sign(c, t, txt) { txt = txt || 'The ground is great'; const w = txt.length * 13 + 46; f(c, '#7A4A2A', 'M-60 0H-48V-60H-60ZM48 0H60V-60H48Z'); c.fillStyle = '#FFF3DC'; c.fillRect(-w / 2, -112, w, 58); say(c, txt, 0, -73, 27); },
  sheep(c) { for (let i = 0; i < 3; i++) { const y = -26 - i * 44, d = i % 2 ? 8 : -6; o(c, '#FFFDF5', d, y, 40, 25); o(c, '#FFFDF5', d - 20, y - 12, 18); o(c, '#FFFDF5', d + 16, y - 13, 19); o(c, INK, d + (i % 2 ? -40 : 40), y - 6, 13, 11); o(c, '#fff', d + (i % 2 ? -43 : 43), y - 9, 3.4); } s(c, INK, 6, 'M-24-8V0M12-8V0'); },
  hay(c) { o(c, '#D9A62E', 0, -40, 42); s(c, '#A97A17', 5, 'M-20-40a20 20 0 1 1 20 20M-32-40'); },
  brolly(c) { f(c, '#8A5A2E', 'M-4 0H4V-130H-4Z'); f(c, '#E4572E', 'M-78-104C-70-160 70-160 78-104Z'); f(c, '#FFF3DC', 'M-44-104C-40-140-18-146 0-146C-14-130-16-116-16-104ZM16-104C16-116 14-130 0-146C18-146 40-140 44-104Z'); f(c, '#17A398', 'M20 0L34-16H112L104 0Z'); o(c, '#E8A07A', 96, -28, 14); s(c, '#E8A07A', 13, 'M40-20H86'); },
  palm(c) { s(c, '#9B6A3A', 16, 'M0 0Q14-70-6-140'); s(c, '#3F9A55', 15, 'M-6-142Q-50-170-78-128M-6-142Q-30-196-66-190M-6-142Q24-196 60-182M-6-142Q46-160 70-116'); o(c, '#7A4A2A', 2, -132, 9); },
  boat(c, t) { c.save(); c.rotate(Math.sin((t || 0) * 1.4) * 0.05); f(c, '#C6493A', 'M-80-30H84L60 4H-58Z'); f(c, '#FFF3DC', 'M-4-38V-150L70-44Z'); f(c, '#F2B632', 'M-12-38V-126L-60-44Z'); f(c, '#7A4A2A', 'M-10-30H-3V-154H-10Z'); c.restore(); },
  shark(c, t) { const x = Math.sin((t || 0) * 0.8) * 40; c.save(); c.translate(x, 0); f(c, '#5F7288', 'M-34 4C-24-20-6-60 22-66C14-40 22-14 34 4Z'); f(c, '#E4572E', 'M-6-60L20-96L42-66Z'); o(c, '#FFF3DC', 19, -95, 8); f(c, '#CFE8EE', 'M-70 6C-40-6 40-6 74 6Z'); c.restore(); },
  light(c) { f(c, '#FFF3DC', 'M-26 0L-16-170H16L26 0Z'); f(c, '#C6493A', 'M-23-46L-20-84H20L23-46ZM-18-124L-16-156H16L18-124Z'); f(c, '#F7D774', 'M-16-200H16V-170H-16Z'); f(c, INK, 'M-22-198L0-220L22-198Z'); },
  tower(c) { f(c, '#2C2F55', 'M-60 0V-300H60V0Z'); for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { c.fillStyle = (x * 7 + y * 5) % 3 ? '#F7D774' : '#454A7A'; c.fillRect(-48 + x * 26, -284 + y * 34, 16, 20); } },
  flat(c) { f(c, '#4A3560', 'M-90 0V-170H90V0Z'); for (let y = 0; y < 4; y++) for (let x = 0; x < 5; x++) { c.fillStyle = (x * 3 + y * 7) % 4 ? '#FFB45E' : '#6A4F85'; c.fillRect(-76 + x * 33, -152 + y * 38, 20, 24); } f(c, '#17A398', 'M-70-170H40V-184H-70Z'); o(c, '#E8A07A', -20, -192, 10); s(c, '#E8A07A', 8, 'M-6-188H20'); f(c, '#7A5A9A', 'M56-170H80V-206H56Z'); },
  bill(c) { f(c, '#22223F', 'M-90 0H-78V-90H-90ZM78 0H90V-90H78Z'); f(c, '#F2436B', 'M-150-210H150V-84H-150Z'); f(c, '#FFF3DC', 'M-138-198H138V-96H-138Z'); say(c, 'The Ground', 0, -150, 40, '#B01C42'); say(c, 'Everyone ends up here', 0, -114, 22); },
  lampp(c) { f(c, '#22223F', 'M-4 0H4V-140H-4Z'); f(c, '#F7D774', 'M-22-138H22L14-168H-14Z'); },
  igloo(c) { f(c, '#EAF4FA', 'M-90 0C-90-120 90-120 90 0Z'); s(c, '#B5CFDF', 5, 'M-84-34H84M-64-66H64M-30-66V-34M34-66V-34M0-88V-66'); f(c, '#3A5573', 'M-28 0C-28-54 28-54 28 0Z'); c.save(); c.translate(0, -112); c.fillStyle = '#E4572E'; c.fillRect(-62, -20, 124, 32); say(c, 'No rooms', 0, 5, 25, '#FFF3DC'); c.restore(); },
  snowman(c) { f(c, '#E86A92', 'M-90 0L-80-18H92L84 0Z'); o(c, '#fff', -48, -38, 26); o(c, '#fff', -4, -40, 33); o(c, '#fff', 44, -42, 26); f(c, '#F0642F', 'M-50-58L-54-84L-42-60Z'); f(c, INK, 'M-68-50H-34V-40H-68Z'); s(c, '#7A4A2A', 5, 'M6-70L20-104M60-60L84-84'); f(c, '#F2B632', 'M10-104H32L26-126H16Z'); },
  penguins(c) { for (let i = 0; i < 5; i++) { c.save(); c.translate(-96 + i * 48, 0); c.rotate(i === 3 ? 0.5 : 0); o(c, '#232B45', 0, -34, 18, 34); o(c, '#fff', 0, -28, 11, 25); o(c, '#fff', -5, -54, 4); o(c, '#fff', 5, -54, 4); f(c, '#F0942F', 'M-5-48L0-38L5-48ZM-14 0H-2V-5H-14ZM2 0H14V-5H2Z'); c.restore(); } },
  skier(c) { o(c, '#fff', 0, 0, 64, 20); s(c, '#2B5F9E', 15, 'M-10-6L-18-62M10-6L20-58'); s(c, '#E4572E', 8, 'M-52-74L22-56M0-40L66-72'); o(c, '#fff', 0, 6, 74, 16); },
  cabin(c) { f(c, '#7A4A2A', 'M-74 0H74V-76H-74Z'); f(c, '#F3F8FC', 'M-96-70L0-140L96-70L84-60L0-118L-84-60Z'); f(c, '#5E3720', 'M-84-60L0-118L84-60V-72H-74Z'); f(c, '#F7D774', 'M-50-56H-20V-28H-50Z'); f(c, '#3E2414', 'M10 0H42V-54H10Z'); },
};
export const Z = [14, 8, 5, 3.2, 2, 1.35, 0.95], LW = 2600;
export const LOOK = {
  farm: { sky: ['#7CCBE8', '#9ADAE8', '#C4EBE2', '#E9F5D8'], cloud: '#FFFFFF', orb: ['#FFD94F', 1500, 190, 78], land: ['#A9D7B4', '#93CB8C', '#7DBD69', '#8FC24F', '#6EAA42', '#5B9639', '#4A8332'], amp: [26, 40, 60, 60, 46, 34, 20],
    set: [['tree*7'], ['tree*6', 'house*2'], ['tree*4', 'barn', 'windmill', 'sheep'], ['house', 'tree*3', 'cow', 'hay*3', 'windmill'], ['barn', 'sheep', 'picnic', 'tree*2', 'hay*2'], ['cow', 'tree', 'sign', 'sheep', 'hay'], ['picnic', 'sign:Free landings']] },
  sea: { sky: ['#5E93A8', '#77A9B5', '#99C1C0', '#C3D8C9'], cloud: '#DCE7E6', orb: null, land: ['#6FA9B2', '#4F98A8', '#3A879B', '#2C768D', '#256A80', '#E9CF94', '#DDBB74'], wave: 5, amp: [6, 10, 14, 18, 20, 36, 20],
    set: [['boat*3'], ['boat*3', 'light'], ['shark', 'boat*2', 'light'], ['boat', 'shark*2'], ['shark', 'boat', 'sign:Mind the shark'], ['brolly*2', 'palm*2', 'cow', 'sign'], ['brolly', 'picnic', 'sign:Dry land! Try it!']] },
  town: { sky: ['#1E2250', '#2B2C66', '#443A7D', '#6A4C92'], cloud: '#4A4585', orb: ['#FFF1C2', 1480, 180, 66], stars: 1, land: ['#4B4584', '#3E3B74', '#353364', '#2D2C57', '#27264B', '#212040', '#1A1A35'], amp: [14, 14, 12, 12, 10, 8, 6],
    set: [['tower*9'], ['tower*6', 'flat*4'], ['tower*4', 'flat*4'], ['tower*2', 'flat*3', 'bill'], ['flat*2', 'lampp*3', 'bill', 'cow'], ['lampp*2', 'flat', 'bill', 'picnic'], ['sign:Ground floor', 'lampp', 'lampp']] },
  snow: { sky: ['#6D9CCB', '#8FB8DB', '#B7D4E8', '#DDEBF1'], cloud: '#F4F9FC', orb: ['#FFF6D8', 1500, 210, 56], land: ['#A5BFD9', '#B7CFE4', '#C8DCEB', '#D7E7F1', '#E3EFF6', '#EDF5F9', '#F7FBFD'], amp: [150, 110, 80, 64, 46, 34, 20],
    set: [['pine*4'], ['pine*8'], ['pine*6', 'cabin'], ['cabin', 'pine*3', 'igloo', 'penguins'], ['skier', 'igloo', 'pine*3', 'snowman'], ['penguins', 'sign', 'cow', 'pine', 'skier'], ['snowman', 'sign:Soft-ish snow']] },
};
export const ridge = (i, x, amp) => { const w = (x / LW) * Math.PI * 2; return (Math.sin(w * (2 + (i % 3)) + i * 1.7) * 0.6 + Math.sin(w * (5 + (i % 2) * 2) + i) * 0.4) * amp; };
/** One strip per layer, plus the props that move and must be drawn live. */
export function bake(id, k) {
  const L = LOOK[id]; let seed = id.length * 97 + id.charCodeAt(0); const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Z.map((z, i) => {
    const sc = 1.25 / z, amp = L.amp[i], up = Math.ceil(330 * sc + amp + 8), cv = document.createElement('canvas'), H = up + amp + 6; cv.width = Math.ceil(LW * k); cv.height = Math.ceil(H * k); const c = cv.getContext('2d'); c.scale(k, k); const alive = [];
    const list = []; L.set[i].forEach((q) => { const m = q.split('*'), [n, txt] = m[0].split(':'); for (let j = 0; j < Number(m[1] || 1); j++) list.push([n, txt]); }); const cell = LW / list.length;
    list.sort(() => rnd() - 0.5).forEach(([n, txt], j) => { const x = Math.max(200 * sc, Math.min(LW - 200 * sc, cell * (j + 0.5) + (rnd() - 0.5) * cell * 0.4)), y = up + ridge(i, x, amp) + 6 * sc, q = { n, x, y: y - up, sc: sc * (0.85 + rnd() * 0.3), txt }; if (/cow|windmill|shark|boat/.test(n) && z < 6) return alive.push(q); c.save(); c.translate(x, y); c.scale(q.sc, q.sc); PROPS[n](c, 0, txt); c.restore(); });
    c.fillStyle = L.land[i]; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= LW; x += 20) c.lineTo(x, up + ridge(i, x, amp)); c.lineTo(LW, H); c.fill();
    if (i > 2 && !(L.wave > i)) { c.fillStyle = 'rgba(255,255,255,.13)'; for (let j = 0; j < 26; j++) { const x = rnd() * (LW - 80), y = up + ridge(i, x, amp) + 6 + rnd() * amp; c.fillRect(x, y, 60 * sc + 8, 6 * sc + 2); } }
    return { cv, up, H, alive, z, col: L.land[i], amp, i };
  });
}
