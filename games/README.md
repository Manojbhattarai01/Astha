# Board & card games for the browser

Sixteen single-player browser games: you play against computer opponents (or solo). Most are inspired by the mechanics of a tabletop game, with original names, boards, cards and art. Traditional public-domain games (Bagh Chal, Mahjong Solitaire, Carrom) keep their names.

| Folder | Game | Plays like | Opponents |
|---|---|---|---|
| `estate-empire/` | **Estate Empire** | property trading (Monopoly-style) | 1–3 bots |
| `hex-harvest/` | **Hex Harvest** | hex island settling (Catan-style) | 1–3 bots |
| `color-clash/` | **Color Clash** | color/number shedding cards (Uno-style) | 3 bots |
| `rail-rivals/` | **Rail Rivals** | route-claiming railway (Ticket to Ride-style) | 1–3 bots |
| `manor-mystery/` | **Manor Mystery** | whodunit deduction (Cluedo-style) | 3 bots |
| `magnet-stones/` | **Magnet Stones** | magnetic stone dexterity (Kluster-style) | 1–3 bots |
| `letter-grid/` | **Letter Grid** | crossword tile word game (Scrabble-style) | 1 bot (easy/normal/hard) |
| `rummy-tiles/` | **Rummy Tiles** | number-tile rummy (Rummikub-style) | 1–3 bots |
| `five-chips/` | **Five Chips** | card-and-chip five-in-a-row (Sequence-style) | 1 bot |
| `bagh-chal/` | **Bagh Chal** | traditional tigers & goats (Nepal) | AI (3 levels) or 2 players |
| `mahjong/` | **Mahjong Solitaire** | tile-matching solitaire | solo |
| `shade-guess/` | **Shade Guess** | one-word colour clues (Hues and Cues-style) | 2 bots |
| `chai-stall/` | **Chai Stall** | tea-making set collection (Chai-style) | 1 bot |
| `carrom/` | **Carrom** | traditional flick-and-pocket board, real physics | 1 bot (3 levels) |
| `tower-tumble/` | **Tower Tumble** | block pulling tower, real physics (Jenga-style) | 1–3 bots |
| `critter-stack/` | **Critter Stack** | animal stacking, real physics (Animal Upon Animal-style) | 1–3 bots |

## Playing

Open `index.html` in any folder, or open `games/index.html` to see all of them. The games need no server, internet or install, and they work on desktop and mobile.

Ready-made downloads are in `zips/`, one zip per game. Unzip one and open its `index.html`.

The word list in `letter-grid/words.js` is the MIT-licensed [`word-list`](https://github.com/sindresorhus/word-list) package by Sindre Sorhus.

Carrom, Tower Tumble and Critter Stack use [Matter.js](https://brm.io/matter-js/) 0.19.0 (MIT), bundled as `matter.min.js` in each folder.
