// key | what the host says. One host per game. Lines never contain names: the TV shows those.
export const ED = `
cw_how|[excited] CART WARS! Two of you, one shopping cart, one wheel each. So TALK to each other! Ram them off the roof, and hit shove TOGETHER to become a rocket!
cw_r0|Round one! The roof! Mind the fans!
cw_r1|Round two! Somebody broke the freezer! It is all ice, and the chicken does NOT brake!
cw_r2|Round three! Checkout! The floor moves, and it is raining groceries!
cw_hit0|And they are OVER the edge!
cw_hit1|Clean up on aisle PAVEMENT!
cw_hit2|EVICTED!
cw_hit3|Somebody took out the TRASH!
cw_hit4|Ohhh! Returned without a receipt!
cw_hit5|Goodbye forever! See you in two seconds!
cw_self0|[laughs] Nobody even TOUCHED them!
cw_self1|They forgot about the edge. The EDGE!
cw_self2|Checked out early!
cw_self3|All by themselves! So independent!
cw_chicken|The chicken takes another one!
cw_goosefall|It cannot drive! It is a GOOSE!
cw_roof|The roof left without them!
cw_hen0|[screams] CHICKEN!
cw_hen1|[gasps] CHICKEN! CHICKEN!
cw_goosewarn|[nervous] Uh oh. A goose is looking at somebody.
cw_goose|[shouting] GOOSE AT THE WHEEL! Your levers are backwards!
cw_mean0|The roof is falling off!
cw_mean1|The ice is cracking!
cw_mean2|The belts went BACKWARDS!
cw_rocket|ROCKET CART!`;
export const ED2 = `
cw_coupon|[mischievously] Ooh. ONE of you has a secret coupon. You get paid every time your OWN cart falls off. Look at your phone, and keep that face still.
cw_time|And that is TIME! Look what you did to my store!
cw_none|[sarcastic] Nobody dumped anybody. Embarrassing.
cw_who|[dramatically] Who... had... the coupon?
cw_rat|[shouting] THERE is your RAT!
cw_caught|And their partner KNEW it! BUSTED!
cw_away|They got away with it! Disgusting! [laughs] I love it!
cw_useless|Had the coupon. Never fell off once. USELESS!
cw_wrong|Wrong rat! That poor gremlin was innocent!
win0|[excited] We have a WINNER! And several losers!
win1|Winner! Everybody else, think about what you did!
win2|Give it up for THAT one! Look at that little face!
tie|It is a TIE! Nobody is happy!`;
export const GILES = `
dw_how|[tired] Good evening. This is your captain. Your phone gives you an order. Shout it. If you hear something that is on YOUR phone, do it. Quickly. And one of you may be paid to sink us. [sighs] Lovely.
dw_f1|Flight one. Peek at your phone. And for heaven's sake, hide it.
dw_f2|Flight two. Yes, we are doing this again. Peek at your phone.
dw_f3|Final flight. Points count double. Do try to live.
dw_ow|Ow.
dw_gulls|[shouting] Seagulls! Everybody, tap like mad!
dw_zap|[shouting] Lightning! Nobody touch ANYTHING!
dw_leak|[surprised] A hole! Thumbs on it, all of you!
dw_custard|Custard. [sighs] Why is it always custard. Wipe it off.
dw_evgood|Everybody did it. Incredible.
dw_evbad|Some of you did NOT do it. We all saw.
dw_land|Still flying. Somehow.
dw_crash|And that would be the ground.
dw_argue|Whose fault was THAT? Argue.
dw_vote|Who is the Sinker? Vote. Be cruel.
dw_blame|Overboard it goes. It was hideous anyway.
dw_split|You cannot agree on anything. Shocking.
dw_was|[slowly] And the Sinker was...
dw_nobody|Nobody. You are all simply BAD at this.
dw_that|[sarcastic] That one. I never liked that one.
dw_win|We have a winner. I am as surprised as you are.`;
export const GRAN = `
dwi_how|[whispers] Shhh. Your phone is a sleeping monster. Do what I say, but move it gently. Too fast, and it wakes up... [laughs] SCREAMING.
dwi_meet|[warmly] Meet your baby. Isn't it horrible.
dwi_house|House rules, sweeties. Clear some floor. Hold on to your phone. And no shoving. I am watching.
dwi_prac1|Practice. Hold it still.
dwi_prac2|Now walk around. Gently.
dwi_tempo|Good hands. Now listen. Fast music, you can move. Slow music, you CREEP.
dwi_r1|Round one. Bedtime. Do what I say, and do NOT wake the baby.
dwi_r2|Round two. Babysitters. Hook elbows, and do not let go. If one wakes up, rock it back to sleep. Slowly.
dwi_r2b|New partners! Hook elbows.
dwi_r3|[mischievously] Round three. Sabotage. Your phone has a secret mission. Wake up somebody ELSE'S monster. No shoving, dear.
dwi_r4|Last round. The alarm. When I go dark, you freeze. Last one asleep wins big.
dwi_freeze|[shouting] FREEZE!
dwi_woke0|[gasps] What did you DO?
dwi_woke1|It was ASLEEP. You had one job.
dwi_woke2|That is not how babies work, dear.
dwi_woke3|Hands like a washing machine, that one.
dwi_woke4|[sarcastic] Thank you. Thank you SO much.
dwi_woke5|[sighs] And we were all so happy.
dwi_rock|Rock it! Slow and smooth.
dwi_late|Too late. Think about what you did.
dwi_claim|[laughs] Somebody did that on PURPOSE.
dwi_care0|Careful.
dwi_care1|[nervous] It is stirring.
dwi_care2|Slower. SLOWER.
dwi_dark0|As you were.
dwi_dark1|I saw that.
dwi_bell|[shouting] The alarm! Keep it asleep!
dwi_again|That was pathetic. Everybody back in. Slower this time.
dwi_done|And that is bedtime. Look at the scores.
dwi_win|[laughs] We have a winner. Grandma's favorite.`;

import { BEDTIME, JOINED, ALARM, MINGLE } from '../games/dont-wake-it/pools.js';
/** Every command the TV can give in Don't Wake It, once each. Found by its text, so no keys to wire. */
export const COMMANDS = BEDTIME.concat(JOINED, ALARM, MINGLE).map((c) => c[0]).filter((t, i, a) => a.indexOf(t) === i);
// Personal ones: key_name, played when a player typed that first name.
export const ED_NAMES = `
cw_win_dax|[excited] DAX wins! Somebody check that cart for a motor!
cw_win_cash|[excited] CASH wins! And he is taking it all in coins!
cw_win_nash|[excited] NASH wins! That was reckless! That was Nash!
cw_win_brian|[excited] BRIAN wins! [laughs] BRIAN! Nobody had Brian!
cw_fall_dax|Dax is DOWN!
cw_fall_cash|There goes our Cash!
cw_fall_nash|Nash goes SPLASH!
cw_fall_brian|Bye bye, BRIAN!
cw_rat_dax|It was DAX! The whole time!
cw_rat_cash|It was CASH! Always follow the money!
cw_rat_nash|It was NASH! That little sneak!
cw_rat_brian|It was BRIAN! Sweet, innocent Brian!`;
export const GILES_NAMES = `
dw_that_dax|[sighs] Dax. Of course it was Dax.
dw_that_cash|Cash. Somebody paid him, and we named him Cash. The clues were there.
dw_that_nash|Nash. I knew. I said nothing, but I knew.
dw_that_brian|Brian. [disappointed] We trusted you, Brian.`;
export const GRAN_NAMES = `
dwi_woke_dax|DAX. What did Grandma say?
dwi_woke_cash|Cash! You cannot buy your way out of this.
dwi_woke_nash|Nash. GENTLE, Nash. Gentle.
dwi_woke_brian|[sighs] Brian. I am not angry, Brian. I am disappointed.
dwi_care_dax|Careful, Dax.
dwi_care_cash|Slow down, Cash.
dwi_care_nash|I see you, Nash.
dwi_care_brian|Easy, Brian.`;
