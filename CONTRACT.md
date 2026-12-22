# Junk Drawer: how to build a game

One TV page (`/tv`) shows the show. Up to 10 phones (`/CODE`) are controllers. 3+ players, plus an audience. The **server owns all state**; screens only draw views and send inputs. Reference game: `games/read-the-room/` (read all of it first), then `server/game.js`, `client/lib/ui.js`, `client/lib/scenes.js`, `client/css/*.css`.

## Files of a game: `games/<id>/`
- `server.js`: `export default class X extends Game` with `static meta = {id, order, title, tagline, min, max, minutes, color, howTo: [3 short lines]}`. id = folder name.
- `content.js`: prompts etc. `tv.js` + `tv.css`, `phone.js` + `phone.css`: default export maps **phase name -> scene**. `phone.js` may also export `crowd = {phase: scene}` for the audience.
- `bot.js`: default `(view, {phase, me, rand(n), players}) => input | [inputs] | null` plays the phone view. Optional `check(tvView, phase) => 'reason' | null` returns a reason if a secret (who wrote it, which one is true, who the impostor is) is in the TV view before its reveal. Optional `crowdBot(view, {phase, rand})`.
The game is picked up automatically; no registry to edit.

## Server
`setPhase(name, {seconds | hold, then})`: seconds shows a countdown on every screen, hold does not. `then` runs once on timeout, `advance()`, or VIP skip. Every phase needs a `then` and a time, so a game can never hang. `after(s, fn)` for steps inside a phase. `allIn(ids, done)` ignores people who left; call it after each input AND in `presence()`. `award`, `clearGains`, `board()`, `draw(deck, list, n)` (no repeats across games), `text(str, max)` (cleans + family filter), `fx(name, data)` to TV, `fxTo(id, ...)` to a phone, `finish(awards)`.
- Inputs are hostile: check phase, types, ranges, ownership, duplicates. Never use a client string as an object key unless it is a known id (`this.has(id)`).
- If you refuse a typed answer (duplicate, matches the truth), tell that phone: `this.fxTo(p.id, 'reject', {msg})`, and in the scene `ctx.on('reject', d => entry.error(d.msg))`.
- Views: never put secrets in `tv()` or in another player's `phone()` before they are revealed. Someone WILL open dev tools. Shuffle options on the server and send opaque indexes.
- `phone()` should set `done: true` once that player has nothing left to do in this phase. Players who did not answer in time must not break anything: use a funny fallback answer or skip them, never blank cards.
- Works for every count from meta.min to 10, odd and even. Scale reveal time to the amount of text.

## Scenes
`(root, view, ctx) => update(view) | {update, destroy} | nothing`. Rebuilt only on a new phase, so inputs keep focus; `update` is called on every sync within a phase. Refresh or reconnect mid-phase must draw correctly from the view alone.
ctx: `h, ui, avatar, player(id) {name, avatar}, metaOf, room, after(ms, fn), on(fxName, fn)`. TV also: `sfx(name), music(name), say(text), hush()`. Phone also: `me {id, role, vip}, send(data), buzz(ms)`.
sfx: join submit tick timeup reveal vote point win whoosh buzz ding drumroll pop boing zap powerdown. music: lobby think vote tense results none. `say` returns a Promise that resolves when the line ends (instantly if narration is off, so never depend on it for timing).
Player text goes through `h()` children only. `html:` is for your own SVG.

## Old screens matter (2018 TVs, iPhones on iOS 12)
JS syntax is compiled down, but APIs and CSS are not. **Do not use:** flex `gap` (use margins or grid with `grid-gap`), `aspect-ratio`, `inset`, `clamp()/min()/max()` in CSS, `:is/:where/:has`, `dvh`, container queries, `color-mix`, CSS nesting, backdrop-filter; `Array.at/flat`, `replaceAll`, `structuredClone`, `ResizeObserver`, `replaceChildren`, `Object.fromEntries`, PointerEvents without a touch/mouse fallback. Animate only `transform` and `opacity`.

## TV layout
Stage is exactly 96rem x 54rem at any resolution. Keep 2.5rem from the edges (TVs crop). The engine draws the timer at top right (keep a 9rem x 9rem corner clear in timed phases) and the room code at bottom left. Read from a couch: nothing under 1.4rem, main text 3rem+. Fill the screen; no big dead areas. Long player text: use `ui.fit(el, maxRem, minRem)`. Test with the longest allowed answer and a 12-letter name.

## Phone layout
1rem = 16px, 320 to 430px wide, one-handed. Tap targets 48px+. The thing to tap must be visible without scrolling on a 375x667 screen, even with the keyboard for text entry (keep the prompt short above the box). Always say what is happening: "Locked in", "Look at the TV".

## The look: junk drawer
Flat loud color per game (set `--bg` and `--fg` on `body[data-game="<id>"]`), thick ink outlines (#1B1436), white die-cut sticker edges, googly eyes. Display face Bowlby One, body Bricolage Grotesque. Each game has its own **material** from the drawer (see your brief) and that is where its personality lives. No gradients, no soft shadows, no hard offset shadows, no emoji, no all-caps labels, no generic rounded-card grids.
Reveals are the show: build suspense, stagger, land the joke big, credit the author, then points. Motion has a purpose.

## Voice
Funny, warm, a little unhinged; PG-13 at most, family-safe content. Plain short words. No em dashes. No references to real living people or brands, no meanness about bodies, race, religion, sexuality, disability, tragedy. Original content only: do not copy prompts, names, or rules text from any commercial party game.

## Test
- `node test/bots.mjs <id> --port <yours>`: 7 nasty full games. Must pass.
- `node test/shots.mjs <id> --port <yours+50> --scale 3 [--at 1200,5000] [--players 8]`: real TV + phone, picture of each phase in `shots/<id>/`. LOOK at the pictures (make contact sheets with PIL to save time) and fix what is ugly, empty, cut off, or confusing. It waits for a lock shared by all agents, so batch your fixes and run it a handful of times, not dozens. `--scale 3` runs the clock 3x fast, so ms in client animations look slow relative to it; use `--scale 1.5` when judging timing.
Only edit files you own. If shared code blocks you, work around it in your folder and report it.
