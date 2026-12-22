// Jokes the robots tell, so test pictures look like a real game. A few are exactly 60 characters.
const JOKES = [
  'Smells like Tuesday', 'My uncle Rick in a wetsuit', 'Now with 40 percent more elbows', 'Please stop licking the exhibits', 'We lost the other half', 'Sir, this is a library',
  'Wet Larry', 'It was already like that', 'The Crunch Committee', 'Ask about our free bees', 'Too many geese', 'He knows what he did', 'Technically soup', 'Ma\'am, that is a ferret',
  'Grandpa found the trampoline', 'Yell first, ask questions never', 'No refunds, no survivors, no ranch', 'Sorry in advance about the horse', 'Do not make eye contact with Kevin', 'Big Spoon Energy',
  'I can explain the canoe', 'Slightly used birthday cake', 'Mostly sand', 'Just walk it off, champ', 'Free hugs, mandatory', 'This one time it bit back', 'Legally, a sandwich', 'Oops, all raisins',
  'The Duke of Hazard Pay', 'I thought it was decaf', 'Five stars, would fall in again', 'Now you owe me a goat', 'Dad\'s "special" chili', 'It has your eyes', 'Shhh. It can smell Wi-Fi.', 'Nana\'s knife drawer',
  'We ran out of floor', 'Bring your own bucket', 'Hold my juice box and watch this', 'You are the lifeguard now', 'Nobody move, I dropped my sandwich', 'Unlimited shrimp was a mistake',
  'The raccoon is my emergency contact and he is not picking up', 'I read the instructions afterward, like a responsible adult.', 'We only have one parachute, so let us talk about birthdays.',
  'My cousin did this once and now he is not allowed in Denmark', 'One single wet sock slapping a gymnasium floor until the end', 'WWWWWWWWWW WWWWWWWWWW WWWWWWWWWW WWWWWWWWWW WWWWWWWWWW WWWWW',
  'Turns out you can return a swan, but they do want a reason.', 'Congratulations on your new knees', 'That is not the hot tub', 'I am the snack', 'Left at the big sad cow', 'Honk if you are me',
];
const env = typeof process !== 'undefined' && process.env ? process.env : {};
let last = -1, bag = [];
function joke(rand) {
  if (env.CLAPBACK_JINX || rand(14) === 0) return 'Raccoons, obviously'; // now and then two robots think alike
  if (!bag.length) bag = JOKES.map((_, i) => i);
  let i = rand(bag.length);
  if (bag[i] === last) i = (i + 1) % bag.length;
  last = bag.splice(i, 1)[0];
  return JOKES[last].slice(0, 60);
}

/** Called for each new phone view. Return the input to send, or null. */
export default function bot(v, { phase, rand }) {
  if (v.done) return null;
  if (phase === 'write' || phase === 'fwrite') {
    if (rand(9) === 0) return { safety: true, slot: v.slot };
    const text = phase === 'fwrite' && env.CLAPBACK_JINX ? 'Raccoon number ' + rand(9999) : joke(rand);
    return [{ draft: text.slice(0, 8), slot: v.slot }, { text, slot: v.slot }];
  }
  if (phase === 'vote') return v.open ? { vote: env.CLAPBACK_SWEEP ? 0 : rand(2) } : null;
  if (phase === 'fvote') {
    const ok = v.slips.map((_, i) => i).filter((i) => i !== v.wrote);
    const votes = [0, 0, 0].map(() => ok[Math.min(rand(ok.length), rand(ok.length))]);
    return [{ votes: votes.slice(0, 1) }, { votes, send: true }];
  }
  return null;
}
export function crowdBot(v, { phase, rand }) {
  if (v.done) return null;
  if (phase === 'vote') return v.open ? { vote: rand(2) } : null;
  if (phase === 'fvote') return { vote: rand(v.slips.length) };
  return null;
}

/** Until votes are counted, the TV may show answers but nothing that points at a person. */
export function check(v, phase) {
  if (phase === 'write' && /slips|prompt|text/.test(JSON.stringify(v))) return 'answers or prompts shown while people are still writing';
  if (phase === 'fwrite' && /slips|text/.test(JSON.stringify(v))) return 'final answers shown while people are still writing';
  if (phase === 'vote') {
    const { slips, prompt, ...rest } = v;
    if (/"p\d+"/.test(JSON.stringify(rest))) return 'a player id is in the vote view (it names voters or authors)';
  }
  if (phase === 'vote' || phase === 'fvote') {
    if (v.result) return 'the result is in the view before the reveal';
    if (v.slips.some((s) => Object.keys(s).join() !== 'text')) return 'an answer carries more than its text: ' + Object.keys(v.slips[0]).join();
  }
  return null;
}
