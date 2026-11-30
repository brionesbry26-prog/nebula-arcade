# Nebula Arcade

Free arcade and slot-style games **for entertainment only**. Players use free coins that have no cash value:
nothing can be bought, won or cashed out. No build step and no dependencies.

## Run

```
python -m http.server 8765
```

Then open http://localhost:8765 (the lobby).

## Games

| Game | Page | Play style |
|---|---|---|
| Gumdrop Galaxy | `play.html?g=gumdrop` | 6×6 line-up pays (4+ in a row or column), Rainbow wilds, Planet Free Spins (4 → 10, 5+ → 12, +5 retrigger), Orbit multiplier, Super Buy |
| Meteor Plinko | `plinko.html` | Drop meteors through 8/12/16 rows of pegs, 3 risk levels |
| Comet Hi-Lo | `hilo.html` | Higher-or-lower card ladder with cash-out and skips |
| Comet Cherries | `play.html?g=comet` | 5×3, 20 lines, cascades, framed symbols turn wild and collect multipliers |
| Frosty Fortune | `play.html?g=frosty` | 15 lines, expanding multiplier wilds, Blizzard / Glacier modes |
| Moonlit Mochi | `play.html?g=mochi` | 6×5 pays anywhere, lantern multipliers, growing round multiplier, ante |
| Pixel Reef | `play.html?g=reef` | 7×7 cluster pays, doubling Coral Spots |
| Neon Nectar | `play.html?g=nectar` | Classic 3×3, doubling wilds, saved Nectar Meter → Happy Hour |
| Volcano Vault | `play.html?g=volcano` | 20 lines, Lava Lock hold-and-respin, MINI–GRAND jackpots |
| Cloud Garden | `play.html?g=garden` | 6 shifting reels (up to 117,649 ways), climbing multiplier |

## Structure

- `index.html`, `lobby.js`, `lobby.css` — lobby, with a one-time "entertainment only" notice.
- `arcade/base.css` — shared design tokens and components (top bar, buttons, dialogs, cards).
- `wallet.js`, `wallet.css` — one free-coin wallet shared by every page (localStorage, synced across tabs). New players start with 10,000 coins; there is no manual top-up. When a player has fewer than 100 coins, or not enough for the bet they want, the coin window unlocks a rewarded ad.
- `arcade/shell.js`, `arcade/shell.css` — the slot game screen. `arcade/slotkit.js` — shared engine helpers.
- `games/*.js` — pure game engines (slots return animation events; `plinko.js`, `hilo.js` are the maths for the two arcade games).
- `arcade/common.js`, `arcade/mini.css`, `arcade/plinko-ui.js`, `arcade/hilo-ui.js` — the two non-slot games.
- `arcade/gate.js` — 18+ age gate, cookie consent banner and Privacy / Cookie settings links on every page. `privacy.html` — privacy policy (fill in the [bracketed] parts before publishing).
- `arcade/ads.js` — rewarded ads ("watch an ad for coins": 5,000 coins, 20 per day, 20 s apart). The provider is a labelled `demo` placeholder; replace `showDemo()` with your ad network's rewarded-ad call once its policy allows casino-style games.
- `arcade/sound.js` — every sound effect and the background music are generated in the browser with Web Audio; no audio files.

Everything is saved per game in localStorage (`arcade.game.<id>`): bet, mode, ante, speed, sound, music, meters,
history and any unfinished feature or round, which resumes on the next visit.

Script and style links carry `?v=N`; bump it after editing so browsers don't serve cached copies.

## Tests

```
node tests/gumdrop.test.js      # Gumdrop rules: 10/12 awards, retrigger, line-up wins, buys
node tests/mini.test.js         # Plinko tables and Hi-Lo odds
node tests/arcade.sim.js 20000  # simulate every slot engine and print return-to-player
```
