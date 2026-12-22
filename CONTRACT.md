# Living Room Riot: how to build a game

One TV page (`/tv`, really a laptop on HDMI) and one phone per person. **The TV page runs the whole game**; phones are controllers. The server only passes messages. Read `games/demo/*` (tiny, complete), `client/lib/dom.js`, and skim `client/tv/main.js` (`play()` builds ctx) and `client/phone/main.js` (`play()`).

## Files: `games/<id>/` (only touch your own folder)
- `meta.js`: `{ id, order, title, tagline, color, ink, min, max, howTo: [3 short lines], motion?: true }`. `motion: true` makes the phone ask for sensor permission on the "Got it" tap.
- `tv.js` + `tv.css`: `export default start(ctx) -> { input(id, data), gone(id), back(id), resize?(), destroy() }`
- `phone.js` + `phone.css`: `export default start(ctx) -> { ui(state), fx(data), destroy? }`
- `bot.js`: `export default ({me, players, rand, pick, after, send}) -> { ui(state), fx(data), tick(dt) }`, a robot that plays through exactly what a phone sees. Needed for tests, and people can add robots to fill seats, so make it play at a believable human level.
Split big files however you like. Prefix every CSS class with your game's letters. Scope nothing to body or html.

## TV ctx
`root` (a 96rem x 54rem box, whatever the screen), `players` [{id, name, look, color, on, bot}] (fixed for the whole game), `player(id)`, DOM: `h put clear press fitLine calm clamp`, `gremlin(look, sizeRem, mood)`, `gremlinSvg`, `gremlinCanvas(look, mood, px)` (Promise of a canvas, for textures).
Time: `loop(sim(dt, t), draw(dt, t))`, `after(ms, fn)`, `every(ms, fn)`, `now()`. **Never use setTimeout, setInterval, Date.now, performance.now, requestAnimationFrame or CSS animations for anything that matters to the game**: ctx time is what makes pause and the tests work. dt is at most 1/60; put rendering in `draw`, not `sim`. (CSS transitions for polish are fine.)
Phones: `ui(id | '*', state)` = what that phone should show now. It is remembered and re-sent after a reconnect, so a phone must be able to draw itself from the latest state alone. Send it when something changes, at most ~8 times a second, small. `fx(id | '*', data)` = one-off (buzz, flash), may be lost.
`countdown(fn)`, `sfx(name)`: join submit tick timeup reveal vote point win whoosh buzz ding drumroll pop boing zap powerdown. `music(name)`: lobby think vote tense results none. `say(text)` narrator (never wait on it for timing). `audioOut()` -> {ctx, out} or null: play your own WebAudio sounds into `out`; `ctx.synth` has instruments and `client/lib/audio/effects.js` shows how to use them.
Finish with `end([{id, score, note}], title?)`: include every player; score is a number, highest wins; note is one funny specific line about what THAT person did, under 60 characters. The engine shows the podium.

## Phone ctx
`root, me {id, name, look, color}, players, player(id), h put clear press fitLine calm clamp, gremlin..., send(data), buzz(ms), after, background(color), sfx, say, audioOut, synth, motion, hasMotion`. `press(el, {down, move, up})` is a proper multi-touch hold. Send on change; for sticks and levers at most 20 times a second. Rate limit is 70 messages a second.
The phone page above your root has a 44px bar. Area is about 375 x 620. 1rem = 16px here. No scrolling during action.

## Hard rules
- **Phones include old iPhones (iOS 12) that can't update.** In phone.js/phone.css do not use: flex `gap`, `aspect-ratio`, `inset`, `clamp()/min()/max()` in CSS, `:has/:is`, `dvh`, container queries, `color-mix`, CSS nesting, PointerEvents, `Array.at/flat`, `replaceAll`, `structuredClone`, `ResizeObserver`, `replaceChildren`. Syntax is compiled, APIs are not. iPhones have no vibration: never rely on buzz alone.
- `input()` data comes from the internet: check type, range and phase. Ignore junk.
- Someone closes their phone mid-game (`gone`): the game must keep moving, and `back` must work. A game can NEVER get stuck: every wait has a time limit.
- Secrets go only to the phone they belong to, never onto the TV before the reveal, and never into another phone's ui.
- Phones are 50 to 150 ms behind. Be generous with timing windows.
- Safe for a family in one room with an uncle in it. Swearing-adjacent and rude is fine; nothing sexual, no real people, no brands. Original content only, nothing copied from an existing game.
- Clean up in destroy: three.js renderer dispose, listeners, audio nodes.

## Look
A 70s living room getting wrecked, flat bold color. Fonts: `var(--display)` (Bagel Fat One) and `var(--body)` (Onest). Your game has its own palette and world. The furry gremlins (`client/lib/gremlins.js`) are the players everywhere: big, expressive, moods changing all the time. No gradients on UI, no drop shadows, no outlines, no emoji, no all-caps labels, no rounded-card grids, no neon-on-black. TV text at least 1.6rem, important text 3rem+; people are 3 meters away. Keep 2rem off the edges and the bottom left 14rem x 4rem free (join code). Phone tap targets 56px+.
Game feel is the whole point: squash, shake, slow motion on the big moment, particles, a sound for everything, a clear "who did that to whom".
Words: short, plain, funny because they are specific. No em dashes. Say names out loud ("Cash sank us").

## Test
`node test/play.mjs <id> --port <yours> --players 4 --phone --every 5` plays a whole game with robots plus one real idle phone and makes contact sheets in `shots/<id>/sheet*.jpg`: LOOK at them with Read. `--every 1 --from 20 --to 30` zooms in on a stretch. Then `--every 0 --counts <min>,3,4,5,8` must say "all good". Browser runs share a lock, so batch your fixes. Swiftshader is slow with 3D; `draw` is only called when needed there.
