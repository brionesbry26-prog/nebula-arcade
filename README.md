# Nebula Arcade

Free arcade and slot-style games **for entertainment only**. Players use free coins that have no cash value:
nothing can be bought, won or cashed out. No build step and no dependencies.

## Run

```
python -m http.server 8765
```

Then open http://localhost:8765 (the lobby).

## Games (30)

**Slots with their own engines** (`play.html?g=<id>`): Gumdrop Galaxy (6×6 line-up pays), Comet Cherries (framed wilds),
Frosty Fortune (expanding multiplier wilds, 2 modes), Moonlit Mochi (pays anywhere, lanterns), Pixel Reef (cluster pays, Coral Spots),
Neon Nectar (3×3 classic, Nectar Meter), Volcano Vault (hold & respin), Cloud Garden (shifting ways).

**Slots built with the slot factory** (`games/factory.js` + `games/catalog.js`, also on `play.html?g=<id>`):

| Game | id | Signature mechanic |
|---|---|---|
| Lucky Clover | clover | 20 lines, sticky wilds in Free Spins |
| Sun Scroll | scroll | 10 lines, expanding symbol in Free Spins |
| Dragon Pearls | pearls | Pearl hold & respin with 4 jackpots |
| Dusty Trail | trail | Walking wilds with free respins |
| Mystery Mine | mine | 243 ways, mystery boxes |
| Arctic Aurora | aurora | 5×4, 1,024 ways, multiplier wilds |
| Jungle Bloom | bloom | 6×6 cluster pays, cascade multiplier |
| Storm Striker | storm | 25 lines, lightning multipliers |
| Carnival Wheel | carnival | Prize wheel bonus |
| Gold Rush Rails | rails | Coin collector |
| Retro Sevens | retro | 3×3 classic with a multiplier reel |
| Pirate Cove | pirate | Random wild reels in Free Spins |
| Star Scatter | starburst | Pays anywhere, scatter respin |
| Twin Gems | twins | Twin linked reels |
| Orbit Orbs | orbit | Pays anywhere, cascades, orb multipliers |

**Arcade games**: Meteor Plinko (`plinko.html`), Comet Hi-Lo (`hilo.html`), and on `arcade.html?g=<id>`:
Gem Mines (`mines`), Cosmic Keno (`keno`), Lucky Wheel (`wheel`), Scratch Star (`scratch`), Neon Dice (`dice`).

## Structure

- `index.html`, `lobby.js`, `lobby.css` — lobby, with a one-time "entertainment only" notice.
- `arcade/base.css` — shared design tokens and components (top bar, buttons, dialogs, cards).
- `wallet.js`, `wallet.css` — one free-coin wallet shared by every page (localStorage, synced across tabs). New players start with 10,000 coins; there is no manual top-up. When a player has fewer than 100 coins, or not enough for the bet they want, the coin window unlocks a rewarded ad.
- `arcade/shell.js`, `arcade/shell.css` — the slot game screen. `arcade/slotkit.js` — shared engine helpers.
- `games/*.js` — pure game engines (slots return animation events; `plinko.js`, `hilo.js` are the maths for the two arcade games).
- `arcade/common.js`, `arcade/mini.css`, `arcade/plinko-ui.js`, `arcade/hilo-ui.js` — the two non-slot games.
- `arcade/gate.js` — one-time welcome note, cookie consent banner and Privacy / Cookie settings links on every page. `privacy.html` — privacy policy (fill in the [bracketed] parts before publishing).
- `arcade/ads.js` — rewarded ads ("watch an ad for coins": 5,000 coins, 20 per day, 20 s apart). The provider is a labelled `demo` placeholder; replace `showDemo()` with your ad network's rewarded-ad call once its policy allows casino-style games.
- `arcade/sound.js` — every sound is generated in the browser with Web Audio (clay-pot percussion, marimba, ceramic coin clinks, ringing bells for bonuses, mellow music); no audio files.
- `games/arcade-math.js`, `arcade/minigames.js`, `arcade/minigames.css`, `arcade.html` — the five arcade games on `arcade.html`.

Everything is saved per game in localStorage (`arcade.game.<id>`): bet, mode, ante, speed, sound, music, meters,
history and any unfinished feature or round, which resumes on the next visit.

Script and style links carry `?v=N`; bump it after editing so browsers don't serve cached copies.

## Tests

```
node tests/gumdrop.test.js      # Gumdrop rules: 10/12 awards, retrigger, line-up wins, buys
node tests/mini.test.js         # Plinko tables and Hi-Lo odds
node tests/arcade.sim.js 20000  # simulate the hand-written slot engines
node tests/factory.test.js      # every factory slot + arcade-game maths
node tests/tune-catalog.js      # re-tune factory slots (feature frequency, pays, buy price)
```
