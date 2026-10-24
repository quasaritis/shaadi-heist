# Shaadi Heist — The Great Gulab Jamun Robbery

A browser party game for 2–6 cousins. Pinky Didi is getting married, Bade Mama has declared every gulab jamun "reserved for the baraatis", and you and your cousins have sworn to raid the dessert counter together. Every one of you is lying.

**Play:** https://shaadi-heist.vercel.app

## How it plays

- Grab jamuns at the mithai counter. They stack on your plate, and every jamun slows you down.
- Eat them at the four hideouts. Only eaten jamuns count.
- Stay out of the aunties' sight. Get caught and she asks about your marriage, your package, your weight — mash Space to make excuses while she eats your plate.
- Bade Mama guards the counter with a sweeping gaze.
- Minty Jamun at the end of the buffet is worth 3, but you get dizzy, slow to 30%, and every aunty comes for you. Get seen sipping and she calls your mummy.
- Shove cousins to spill their plates. Snitch to send an aunty after the fullest plate.
- Shaadi chaos every 25 seconds: power cuts, the baraat horse, the family photo, the buffet opening, Rishta Aunty.
- Optional: add your own face from your phone camera and it goes on your character.

## Tech

Plain HTML, CSS and JavaScript on a canvas, no build step.

- `js/net.js` — networking over Supabase Realtime broadcast (host-authoritative), plus round logging
- `js/game.js` — simulation, client state, input
- `js/render.js` — the wedding hall, characters, lighting, particles
- `js/ui.js` — HUD, screens, lobby, face capture, boot

Open `index.html?local=1` in two tabs of the same browser to test multiplayer without a network.

### Round log

The host saves one row per finished round to the `shaadi_plays` table in Supabase: room code, player names, scores and winner. The public key can only insert rows, never read them. Face photos are never stored.

## Fonts

Baloo 2, Kalam and Yatra One, under the SIL Open Font License (see `fonts/`).
