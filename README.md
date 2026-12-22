# Living Room Riot
Nine party games for one TV and everybody's phones. One link, one code. 2 to 8 people. No app.

- **Cart Wars:** two people, one shopping cart, one wheel each.
- **Dead Weight:** shout orders to keep a balloon up. Somebody might be sinking it on purpose.
- **Don't Wake It:** your phone is a sleeping monster. Carry it around the room.
- **From the junk drawer (3+ people):** Clapback, Full of It, Ugly Art, Wrong Memo, Dead Battery, Read the Room. They live in `junk/` and open from the same couch.

**TV:** open `/tv`. **Phones:** scan the code on the TV. On the TV page, F is full screen and the space bar pauses.

- Online: deploy this folder to Render (`render.yaml` is included) or anything that runs Node. Phone motion sensors only work online (https).
- At home: install Node.js, then double-click `play-windows.bat` or `play-mac.command`. Same Wi-Fi for everyone.
- Making more games: read `CONTRACT.md`. Tests: `npm test`, `node test/drawer.mjs`.
