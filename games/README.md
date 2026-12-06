# Playful Games – 19 browser games

| Game | Modes | Zip |
|---|---|---|
| Guess the Person | vs Bot (3 levels), 2 players pass & play | `dist/guess-the-person.zip` |
| Petdoku | Endless levels 5×5→9×9, daily puzzle, unlockable pets | `dist/petdoku.zip` |
| Sudoku | Classic (4 levels + daily), Sudoku Duel vs Bot / 2 players | `dist/sudoku.zip` |
| Dominoes | Draw dominoes vs Bot (3 levels), 2 players pass & play | `dist/dominoes.zip` |
| Battleship | vs Computer (3 levels), 2 players pass & play, “hit = shoot again” rule | `dist/battleship.zip` |
| Word Guess | Daily, Unlimited, Race the Bot, 2-player secret words, hard mode | `dist/word-guess.zip` |
| Minesweeper | Classic (3 sizes), Mine Hunt duel vs Bot / 2 players | `dist/minesweeper.zip` |
| Chess | vs Computer (4 levels, plays as white/black), 2 players | `dist/chess.zip` |
| Dots and Boxes | vs Computer (3 levels), 2 players, 4 board sizes | `dist/dots-and-boxes.zip` |
| Checkers | American rules (forced jumps, multi-jumps, kings) vs Computer (3 levels), 2 players | `dist/checkers.zip` |
| Gomoku | Five in a row on 13×13 / 15×15, vs Computer (3 levels), 2 players | `dist/gomoku.zip` |
| Mancala | Kalah with 3–6 stones per pit, vs Computer (3 levels), 2 players | `dist/mancala.zip` |
| Nine Men's Morris | Place, move, fly, mills and captures, vs Computer (3 levels), 2 players | `dist/nine-mens-morris.zip` |
| Ludo | 2–4 players, vs Computer (3 levels) or pass & play, safe stars, captures | `dist/ludo.zip` |
| Crazy Eights | 2–4 players vs Computer (3 levels) or pass & play, classic/action rules, match to 100 | `dist/crazy-eights.zip` |
| Solitaire | Klondike, Draw 1 / Draw 3, drag or tap, undo, hints, auto-finish, Daily Deal | `dist/solitaire.zip` |
| Hangman | Solo across 12 categories with coins & hints, 2-player secret words | `dist/hangman.zip` |
| Word Search | 16 themes, 3 difficulties, Daily Puzzle, 2-player race | `dist/word-search.zip` |
| Water Sort | Endless solver-checked levels, Daily Puzzle, undo, extra tube, stars | `dist/water-sort.zip` |

Each zip is a self-contained static site: open `index.html`, or upload the folder to any static host.
No build tools or servers are needed to play. Every game has synthesized sound effects with a mute
button (remembered), works offline when served over https (service worker + web manifest), and ships
SEO metadata: title/description, Open Graph + Twitter cards with a 1200×630 image, JSON-LD
(VideoGame + FAQPage) and a crawlable how-to-play article.

## Rebuilding

```
node shots.js [slugs]    # PNG icons + og images (needs Playwright)
node covers.js [slugs]   # 1040x780 cover art -> covers/<slug>.png (run after build.js, then build again)
node build.js            # all games  ->  dist/<slug>/ and dist/<slug>.zip
BASE_URL=https://your.domain node build.js   # also adds canonical URLs + sitemap.xml
```

Source lives in `src/<slug>/` (`meta.json`, `page.html`, `info.html`, `game.css`, `game.js`, `logo.svg`);
shared sound/UI code in `_shared/`.
