// Everything the TV can ask for. [text, fewest players, m] where m = 1 means you can't do it without moving the phone.
// House law: any age, any living room. No stairs, no running, no climbing, no throwing, no hitting.
export const BEDTIME = [
  ['Trade places with the person across from you', 3, 1], ['Swap spots with somebody', 2, 1], ['Stand on one leg', 2, 0], ['Touch something blue', 2, 1], ['Touch something older than you', 2, 1],
  ['Everybody get lower than the coffee table', 2, 1], ['Spin around once, slowly', 2, 1], ['Balance the phone flat on your open hand', 2, 0], ['Sit on the floor. No hands', 2, 1], ['Now stand up. No hands', 2, 1],
  ['Touch a wall with your elbow', 2, 1], ['Hold your monster above your head', 2, 1], ['Walk backwards to where you started', 2, 1], ['Tiptoe three steps toward the TV', 2, 1], ['Bow to the person on your left', 2, 1],
  ['Pass your monster behind your back', 2, 1], ['Put one knee on the floor', 2, 1], ['Touch something soft with your nose', 2, 1], ['Walk like a very old crab', 2, 1], ['Stand back to back with somebody', 2, 1],
  ['Touch your own ankle', 2, 1], ['Hold your monster like a tray of soup', 2, 0], ['Moonwalk. Badly is fine', 2, 1], ['Hide behind somebody', 2, 1], ['Everybody touch the same piece of furniture', 2, 1],
  ['Do one slow squat', 2, 1], ['Swap your monster to the other hand', 2, 1], ['Close your eyes and point at the TV', 2, 1], ['Touch something that plugs in', 2, 1], ['Walk in a small circle, like a dog before bed', 2, 1],
  ['Stand as tall as you possibly can', 2, 1], ['Shake hands with somebody. Gently', 2, 1], ['Hold your monster under your chin', 2, 1], ['Touch something red', 2, 1], ['Everybody squeeze into one corner', 2, 1],
  ['Show your monster the ceiling', 2, 1], ['Show your monster to the window', 2, 1], ['Put your free hand on your head', 2, 0], ['Line up from shortest to tallest', 3, 1], ['Line up by age. No talking', 3, 1],
  ['Stand between two other people', 3, 1], ['Make a circle and take one step left', 3, 1], ['Go around the person closest to you', 2, 1], ['Step over something flat on the floor', 2, 1], ['Lean on something like you own the place', 2, 1],
  ['Wave to your monster with your foot', 2, 0], ['Touch your elbow to your knee', 2, 1], ['Pretend the floor is wet. Cross the room', 2, 1],
];
export const JOINED = [
  ['Walk together to the other side of the room', 2, 1], ['Turn around once, together', 2, 1], ['Sit down together', 2, 1], ['Stand up together. No free hands', 2, 1], ['Touch the TV stand. Not the TV', 2, 1],
  ['Stand on one leg each', 2, 0], ['Take four steps backwards', 2, 1], ['Bow to the room', 2, 1], ['Touch something green together', 2, 1], ['Squeeze through a gap together', 2, 1],
  ['Walk like you just stole a lamp', 2, 1], ['Go around the biggest chair', 2, 1], ['Everybody touch the floor', 2, 1], ['Kick an imaginary ball, very slowly', 2, 1], ['Swap elbows. Careful', 2, 1],
  ['Sidestep like crabs in love', 2, 1], ['Do one slow squat together', 2, 1], ['Touch a door together', 2, 1], ['Walk five steps in step. Left first', 2, 1], ['Look behind you, all together', 2, 1],
  ['Hum the same note until this is over', 2, 0], ['Touch something wooden together', 2, 1], ['Walk past the other team without looking', 4, 1], ['Go steal the other team\'s spot', 4, 1], ['Bow to the other team', 4, 1],
  ['Get closer to the other team than you want to', 4, 1], ['Circle the other team once', 4, 1], ['Lean left. Lean right', 2, 1], ['Touch your outside knees', 2, 1], ['Hold your monsters up high', 2, 1],
  ['Hold your monsters down low', 2, 1], ['Put the monsters side by side', 2, 1], ['Introduce your monsters to each other', 2, 1], ['Slow dance', 2, 1], ['Walk to the brightest spot in the room', 2, 1],
  ['Walk to the darkest spot in the room', 2, 1], ['Touch something square together', 2, 1], ['Three tiny steps, one big one', 2, 1], ['Pretend you are one wide person', 2, 1], ['Strut like you are in a perfume commercial', 2, 1],
  ['Tiptoe toward the kitchen, then change your mind', 2, 1], ['Back up until you touch furniture', 2, 1], ['Give the couch a gentle pat each', 2, 1], ['Look at a picture on the wall like experts', 2, 1],
];
export const ALARM = [
  ['Swap spots with somebody', 2, 1], ['Touch the floor', 2, 1], ['Point at the oldest thing here', 2, 1], ['Turn all the way around', 2, 1], ['Two steps back', 2, 1], ['Two steps forward', 2, 1], ['One leg', 2, 0], ['Other leg', 2, 0],
  ['Monster over your head', 2, 1], ['Monster by your knees', 2, 1], ['Monster behind your back', 2, 1], ['Other hand', 2, 1], ['Touch something yellow', 2, 1], ['Touch something cold', 2, 1], ['Touch something fluffy', 2, 1],
  ['Get small', 2, 1], ['Get tall', 2, 1], ['Kneel', 2, 1], ['Face the back wall', 2, 1], ['Face the TV', 2, 1], ['Stand next to the tallest person', 3, 1], ['Stand next to the quietest person', 3, 1], ['Everybody into the middle', 2, 1],
  ['Everybody away from the middle', 2, 1], ['Touch a wall', 2, 1], ['Touch a cushion with your foot', 2, 1], ['Walk like a penguin', 2, 1], ['Walk like a spy', 2, 1], ['Walk like your knees are new', 2, 1], ['Curtsy', 2, 1],
  ['Balance it on your palm', 2, 0], ['Balance it on the back of your hand', 2, 0], ['Look under something', 2, 1], ['Look at your own back', 2, 1], ['High five somebody. Softly', 2, 1], ['Pinkies up', 2, 0],
  ['Hide your monster from the TV', 2, 1], ['Show the TV your monster', 2, 1], ['Lean until it gets weird', 2, 1], ['Rock your monster like a baby', 2, 1], ['Touch your nose with your thumb', 2, 0], ['Touch something with a zipper', 2, 1], ['Walk sideways', 2, 1], ['Sit, then stand', 2, 1],
];
export const MINGLE = [
  ['Everybody wander. Look innocent', 2, 1], ['Go stand next to somebody new', 3, 1], ['Everybody swap spots', 2, 1], ['Walk past somebody and whistle', 2, 1], ['Get closer together', 2, 1], ['Face somebody. Smile', 2, 0],
  ['Everybody look at the ceiling', 2, 0], ['Take the best seat in the room', 2, 1], ['Everybody shuffle to the left', 2, 1], ['Compliment a monster', 2, 0], ['Lean in. Whisper something', 2, 1], ['Pace like a worried dad', 2, 1],
];
/** [what the phone says, what the TV says if it worked, fewest players]. {T} is the target. */
export const MISSIONS = [
  ['Make {T} laugh', 'made {T} laugh'], ['Get {T} to look behind them', 'made {T} look behind them'], ['Sneeze very loudly next to {T}', 'sneezed on purpose near {T}'], ['Start a pointless argument with {T} about soup', 'argued with {T} about soup'],
  ['Ask {T} for a high five', 'high fived {T}'], ['Tell {T} there is something on their shirt', 'invented a stain on {T}'], ['Ask {T} what time it is, twice', 'asked {T} the time, twice'], ['Yawn at {T} until they yawn', 'yawned at {T}'],
  ['Stare at {T} without blinking', 'stared at {T} until it hurt'], ['Tell {T} their shoelace is undone', 'lied about the shoelaces of {T}'], ['Gasp and point behind {T}', 'gasped at nothing behind {T}'], ['Do your best impression of {T}', 'did an impression of {T}'],
  ['Copy everything {T} does', 'copied {T}'], ['Ask {T} to hold something for you', 'handed {T} something'], ['Sing at {T}. Any song, badly', 'sang at {T}'], ['Tell {T} the worst joke you know', 'told {T} a terrible joke'],
  ['Whisper so quietly that {T} has to lean in', 'made {T} lean in'], ['Ask {T} to show you a dance move', 'got {T} to dance'], ['Drop something soft near {T} and say oh no', 'dropped something near {T}'], ['Walk slowly toward {T} without a word', 'walked at {T} in silence'],
  ['Offer {T} a snack that does not exist', 'offered {T} an imaginary snack'], ['Bark once near {T}', 'barked at {T}'], ['Ask {T} to pick something up for you', 'made {T} bend down'], ['Tell {T} the TV said their name', 'told {T} the TV said their name'],
  ['Challenge {T} to stand on one leg', 'got {T} onto one leg'], ['Explain gravity to {T}. Get it wrong', 'explained gravity to {T}'], ['Make {T} wave at you', 'made {T} wave'], ['Compliment {T} until it gets strange', 'over complimented {T}'],
  ['Ask {T} to spell giraffe', 'made {T} spell giraffe'], ['Tell {T} there is a spider. Point at the ceiling', 'invented a spider for {T}'], ['Laugh at nothing right next to {T}', 'laughed at nothing beside {T}'], ['Introduce yourself to {T} as if you never met', 'met {T} for the first time'],
  ['Ask {T} to come and look at something', 'lured {T} across the room'], ['Clap once behind {T}', 'clapped behind {T}'], ['Tell {T} their monster looks awake', 'made {T} doubt their monster'], ['Hum near {T} and deny it', 'hummed and denied it to {T}'],
  ['Make {T} say the word potato', 'made {T} say potato'], ['Bow deeply to {T} and wait for a bow back', 'made {T} bow'], ['Ask {T} which way is north', 'made {T} point north'], ['Tell {T} you know what they did', 'accused {T} of something'],
  ['Do a very slow lunge while looking at {T}', 'lunged slowly at {T}'], ['Ask {T} to swap places with you', 'swapped places with {T}'], ['Pretend to trip near {T}. Do not really trip', 'pretended to trip near {T}'], ['Make a phone ringing noise near {T}', 'rang like a phone near {T}'],
  ['Get someone else to laugh at {T}', 'got a laugh out of {T}', 3], ['Say {T} is your favorite, loudly', 'picked {T} as a favorite', 3], ['Whisper to somebody else while looking at {T}', 'whispered about {T}', 3],
];
export const fits = (pool, n, at = 1) => pool.filter((c) => (c[at] || 2) <= n);
export const WOKE = ['{P}, what did you do?', '{P}, it was asleep. You had one job.', 'Everybody look at {P}.', '{P}, that is not how babies work.', '{P} has the hands of a washing machine.', 'Thank you, {P}. Thank you so much.', '{P}, apologize to it.', '{P}, put it back. Quietly.', '{P} walks like a dropped dresser.', 'We were all so happy, {P}.', '{P}, it is looking right at you.', 'Nice and gentle, we said. {P} said no.'];
export const LAZY = ['{P} did not even move. {M} is suspicious.', '{P} is a statue. {M} finds that creepy.', '{M} noticed {P} doing nothing.', '{P}, that was a command, not a rumor.'];
export const LEFT = ['{P} left {M} alone. It noticed.', '{P} put the phone away. {M} did not like that.'];
