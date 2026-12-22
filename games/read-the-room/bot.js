/** Called for each new phone view. Return the input to send, or null. */
export default function bot(v, { phase, rand }) {
  if (phase !== 'answer' || v.done) return null;
  if (v.kind === 'yesno') return { yes: rand(2) === 0, guess: rand(v.ids.length + 1) };
  return { pick: v.ids[rand(v.ids.length)] };
}
/** While people answer, the TV may only know who is done, never what they said. */
export function check(v, phase) { return phase === 'answer' && /"(yes|guess|pick|votes|answers|result)":/.test(JSON.stringify(v)) ? 'answers are on the TV too early' : null; }
