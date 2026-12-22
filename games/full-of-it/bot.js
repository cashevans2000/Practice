import { FACTS } from './content.js';

const LIES = [
  'geese', 'soup', 'a retired magician', 'butter', 'wet socks', 'moonlight', 'tiny hats', 'a jealous baker', 'gravel', 'old candles', 'bagpipes', 'mustard', 'left-handed monks', 'pudding', 'wool', 'a very calm horse',
  'thunder', 'ladders', 'dried plums', 'a trombone', 'cheese', 'two confused otters', 'fog', 'beetles', 'hot gravy', 'someone\'s uncle', 'lava', 'marbles', 'a lost king', 'cabbage', 'whistling', 'goat milk', 'a broken clock',
  'frozen peas', 'SHOUTING', 'the mayor\'s wig', 'doorknobs', 'a duke named Gary', 'pickled eggs', 'jelly', 'three nervous swans', 'violin strings', 'paper boats', 'volcano dust',
];
const POPULAR = ['a goose', 'the goose', 'Geese!']; // the same lie from several people
const LONG = ['an extremely suspicious velvet armchair!!', 'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW', 'seventeen wheelbarrows of warm rice pudd.'];

let phoneLeak = null;
const keysOf = (o) => Object.keys(o).sort().join();

/** Called for each new phone view. Return the input to send, or null. */
export default function bot(v, { phase, rand }) {
  if (phase === 'lie') {
    if ('options' in v || 'a' in v || 'decoys' in v) phoneLeak = 'a phone got the answers while people were still lying';
    if (v.done) return null;
    const r = rand(20);
    const lie = r === 0 ? LONG[rand(LONG.length)] : r < 4 ? POPULAR[rand(POPULAR.length)] : LIES[rand(LIES.length)];
    // Now and then, blurt out the truth first. The server must refuse it.
    const f = rand(8) === 0 && FACTS.find((x) => x.q === v.q);
    return f ? [{ text: f.a }, { text: lie }] : { text: lie };
  }
  if (phase === 'pick') {
    if (v.options.some((o) => keysOf(o) !== 't' && keysOf(o) !== 'mine,t')) phoneLeak = 'a phone got extra facts about an option: ' + JSON.stringify(v.options);
    const open = v.options.map((o, i) => i).filter((i) => !v.options[i].mine);
    if (v.pick === null) return { pick: open[rand(open.length)] };
    const others = open.filter((i) => i !== v.pick);
    if (v.like === null && others.length && rand(3)) return { like: others[rand(others.length)] };
  }
  return null;
}

/** The TV must never know more than the room does. Also reports anything a phone was told too early. */
export function check(v, phase) {
  if (phoneLeak) return phoneLeak;
  if (phase === 'lie' && keysOf(v) !== 'doneIds,ids,mult,n,of,q') return 'extra data while people are lying: ' + keysOf(v);
  if (phase === 'pick') {
    if (keysOf(v) !== 'closing,doneIds,ids,mult,n,of,options,q') return 'extra data while people are picking: ' + keysOf(v);
    if (v.options.some((o) => keysOf(o) !== 't')) return 'an option says more than its text';
    if (v.options.length < 5) return 'only ' + v.options.length + ' options';
  }
  if (phase === 'reveal') {
    if (keysOf(v) !== 'm,mult,n,of,q') return 'extra data in the reveal: ' + keysOf(v);
    const m = v.m;
    if (!m.open && m.kind === 'lie' && keysOf(m) !== 'crowd,i,kind,open,picks,t') return 'the author is known before the flip: ' + keysOf(m);
    if (!m.open && m.kind === 'truth' && keysOf(m) !== 'i,kind,open') return 'the truth is known before the crack: ' + keysOf(m);
  }
  return null;
}
export function crowdBot(v, { phase, rand }) { return phase === 'pick' && v.pick === null ? { pick: rand(v.options.length) } : null; }
