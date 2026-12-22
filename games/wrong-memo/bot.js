import { TEXT, NUMBER, PICK, CHOICE } from './content.js';

// Believable enough answers, by what the question is about. First match wins.
const LINES = [
  [/say|hear|excuse|reason/i, ['Oops', 'Wait, is this thing on?', 'I have never done this before', 'My dog is sick', 'Haha, yeah, totally', 'Sorry, traffic', 'So how much do you make, roughly speaking']],
  [/animal|dog|toddler/i, ['A goose', 'Bath time', 'An octopus', 'Skunk', 'A very confident parrot', 'The food here is terrible']],
  [/food|pizza|salad|soup|sandwich|break room|candle/i, ['Tacos', 'Olives', 'Raisins', 'My grandmother\'s lasagna, cold', 'Free donuts', 'Fish']],
  [/name/i, ['Gary', 'Bubbles', 'Captain Wet', 'The Unsinkable Mrs. Henderson the Third']],
  [/place|elevator|library/i, ['At a wedding', 'On the bus', 'Sing', 'Jump up and down', 'In the middle of a job interview, twice']],
  [/do |rule|skill|good at|job|practic/i, ['Take a nap', 'Eat something', 'Juggling', 'Lie on the floor and look at the ceiling', 'Free pizza', 'Scroll on my phone']],
  [/./, ['My phone', 'Tape', 'A broken lamp', 'Socks', 'Old batteries that might still work fine', 'Snacks', 'Parking', 'Keys']],
];

/** Called for each new phone view. Return the input to send, or null. */
export default function bot(v, { phase, rand, me }) {
  if (v.done || v.out) return null;
  if (phase === 'memo') {
    if (rand(25) === 0) return null; // somebody always forgets
    if (v.kind === 'text') { const l = LINES.find((x) => x[0].test(v.q))[1]; return { text: l[rand(l.length)] }; }
    if (v.kind === 'number') return { n: /1 to 10/.test(v.q) ? 1 + rand(10) : [2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 30, 60][rand(12)] };
    if (v.kind === 'pick') return { pick: v.ids[rand(v.ids.length)] };
    return { choice: rand(v.options.length) };
  }
  if (phase === 'discuss') return rand(3) ? { ready: true } : null;
  if (phase === 'vote') { const l = v.list.filter((x) => x.id !== me); return l.length ? { vote: l[rand(l.length)].id } : null; }
  return null;
}
export function crowdBot(v, { phase, rand }) {
  return (phase === 'discuss' || phase === 'vote') && !v.mine && v.list ? { vote: v.list[rand(v.list.length)].id } : null;
}

const ALL = [...TEXT, ...NUMBER, ...PICK, ...CHOICE];
/** A reason if the TV view gives the wrong memo away too early. */
export function check(v, phase) {
  if (phase === 'unmask' || phase === 'void') return null;
  const s = JSON.stringify(v);
  if (/"(odds?|wrong|caught|result)":/.test(s)) return 'a field that names the odd one during ' + phase;
  if (phase === 'memo' && ALL.some((p) => s.includes(p.real))) return 'the real question while people are still answering';
  if (ALL.some((p) => s.includes(p.wrong))) return 'the wrong question during ' + phase;
  return null;
}
