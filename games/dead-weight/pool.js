// Everything with a silly name. Kinds: hold, pump, crank, chain (just do it) and lever, dial, switch (put it on a setting).
const L = (k, s) => s.split('|').map((x) => { const [n, o] = x.split(':'); return { k, n: n.trim(), o: o ? o.split(',').map((y) => y.trim()) : null }; });
export const POOL = [].concat(
  L('hold', "Soup valve|Uncle's elbow|Emergency butter|Nervous button|The soft bit|Whale whistle|Grandma's doorbell|Sausage alarm|Big wet nose|Panic cushion|Toast pedal|Left nostril|Goose button|Damp sock|Ham sensor"),
  L('lever', 'The wet lever:Dry,Damp,Soaked|Goose throttle:Walk,Jog,Honk|Cheese lever:Mild,Strong,Illegal|Gravity stick:Less,Some,Too much|Attitude lever:Nice,Rude,Teenager|Sock tension:Loose,Snug,Ow|Bravery stick:Brave,Fine,Crying|Nap lever:Awake,Drowsy,Gone|Gossip lever:Whisper,Chat,Tell all|Beard height:Chin,Knee,Floor|Trouser lever:Up,Halfway,Down|Uncle volume:Quiet,Loud,Singing|Soup lever:Cold,Warm,Lava|Speed of cow:Slow,Cow,Fast cow'),
  L('crank', "Goose crank|Spaghetti winder|Worm winch|Moustache curler|Pudding mixer|Bee grinder|Sock mangle|Cloud whisk|Egg persuader|Yodel handle|Ham spinner|Rumour mill|Soup crank|Granny's mangle"),
  L('pump', 'Custard pump|Bagpipe bag|Frog inflator|Angry accordion|Mayonnaise pump|Foot bellows|Whoopee tank|Pigeon pump|Hiccup pump|Fog squeezer|Jelly plunger|Goose pump|Sock inflator|Soup pump'),
  L('dial', 'Mood dial:Fine,Grumpy,Feral,Dad|Weather knob:Drizzle,Soup,Frogs,Hot|Day picker:Monday,Friday,Lunch,Never|Smell selector:Feet,Onion,Dog,Church|Egg timer:Raw,Runny,Hard,Brick|Accent knob:Posh,Pirate,Robot,Cow|Salt dial:None,Pinch,Lots,Ocean|Dance dial:Waltz,Wiggle,Worm,Stop|Excuse wheel:Traffic,Dog,Flu,Aliens|Sauce selector:Brown,Red,Beige,Blue|Compass:Up,Left,Home,Oops|Goose dial:Calm,Tense,Bitey,Loose|Sock selector:Left,Right,Odd,Wet|Soup dial:Pea,Leek,Mud,Shoe'),
  L('switch', 'Common sense:On,Off|Backup goose:Asleep,Awake|Big fan:In,Out|Fish mode:Fish,No fish|Politeness:Please,Shove|Left shoe:On,Off|The other lights:On,Off|Trapdoor:Open,Shut|Hot tub:Calm,Bubbly|Landing gear:Legs,Wheels|Seatbelts:Hug,No hug|Autopilot:Barry,Not Barry|Sock drawer:Open,Shut|Soup lid:On,Off'),
  L('chain', "Toilet chain|Ship's bell|Emergency beard|Ham bell|Curtain cord|Loose thread|Goat tail|Dinner gong|Fake parachute|Lamp string|Rope of regret|Goose bell|Sock line|Soup chain"),
);
export const SETS = { lever: 1, dial: 1, switch: 1 };
const DO = { hold: 'Hold it', pump: 'Pump it', crank: 'Crank it', chain: 'Pull it' };
export const what = (c, v) => (SETS[c.k] ? 'to ' + c.o[v] : DO[c.k]);
export const the = (n) => (/^(The |Uncle's|Grandma's|Granny's|Common|Uncle v|Politeness|Seatbelts)/.test(n) ? n : 'The ' + n);
export const THEMES = ['Goose', 'Sock', 'Soup'];
export const TREASURES = [['tub', 'a full bathtub'], ['spoons', '87 spoons'], ['goose', 'a stuffed goose'], ['piano', 'half a piano'], ['lamp', 'a haunted lamp'], ['cheese', 'a very old cheese'], ['gnome', 'a gnome called Derek'], ['tuba', 'a tuba full of soup'], ['cactus', 'a cactus in a wig'], ['trophy', 'a trophy for losing'], ['fridge', 'a fridge with one egg'], ['ham', 'a framed photo of a ham'], ['seat', 'a gold toilet seat'], ['disco', 'a disco ball with a face']];
export const SPARES = [['sock', 'a wet sock'], ['sock', 'the other wet sock'], ['sock', 'a sock they borrowed']];
export const PLACES = [
  { id: 'farm', name: 'Turnip County', sky: 'Lovely weather. Terrible balloon.' },
  { id: 'sea', name: 'The Rude Seaside', sky: 'Sideways rain with gulls in it.' },
  { id: 'town', name: 'Downtown Wobble', sky: 'Night. Fog. Nobody packed a torch.' },
  { id: 'snow', name: 'Mount Ouch', sky: 'Snowing. The burner is sulking.' },
];
let worn = {}, wear = 0; // names used lately, so the next game feels new
/** One panel per player: `per` controls each, all kinds mixed, no name twice. */
export function deal(ids, per, theme, { shuffle }) {
  const free = shuffle(POOL).sort((a, b) => (worn[a.n] || 0) - (worn[b.n] || 0));
  if (theme) free.sort((a, b) => (b.n.toLowerCase().indexOf(theme.toLowerCase()) >= 0) - (a.n.toLowerCase().indexOf(theme.toLowerCase()) >= 0));
  const out = {}; ids.forEach((id) => { out[id] = []; });
  let themed = 0;
  for (let r = 0; r < per; r++) shuffle(ids).forEach((id) => {
    const mine = out[id].map((c) => c.k), sets = mine.filter((k) => SETS[k]).length, left = per - r;
    let i = free.findIndex((c) => mine.indexOf(c.k) < 0 && (sets < 1 && left <= 1 ? SETS[c.k] : sets >= 2 && !SETS[c.k] ? true : sets < 2) && !(theme && themed >= 5 && c.n.toLowerCase().indexOf(theme.toLowerCase()) >= 0));
    if (i < 0) i = 0;
    const c = free.splice(i, 1)[0]; if (theme && c.n.toLowerCase().indexOf(theme.toLowerCase()) >= 0) themed++;
    worn[c.n] = ++wear; out[id].push(c);
  });
  ids.forEach((id) => { out[id] = shuffle(out[id]); });
  return out;
}
