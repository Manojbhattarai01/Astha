# Board Games — web game portal with admin panel

A PHP website that shows browser games in a grid. Visitors pick a game and play it on its own page.
Everything is managed from an admin panel: games (zip upload), AdSense ad blocks, header, footer,
homepage, contact and disclaimer. **No database needed**: data is stored in files in `data/`.

Developed by Manoj & Astha.

## Requirements
- Any normal PHP web hosting (cPanel, Hostinger, Namecheap, etc.) with **PHP 8.1+**
- PHP `zip` extension (enabled on almost all hosts), used for game uploads

## Install
1. Upload everything in this `board-games` folder to your domain's root folder (`public_html`).
   Use the root folder (not a sub-folder) so AdSense can find `ads.txt` at `yourdomain.com/ads.txt`.
2. Make the `data/`, `games/` and `uploads/` folders writable (permission 755, or 775 if saving fails).
3. Open `yourdomain.com/admin/` and sign in:
   - **Username:** `manoj`
   - **Password:** `12345`
4. Change the password straight away in **Login & Password**.

To try it on your own computer: `cd board-games && php -S localhost:8000`, then open http://localhost:8000.

## Admin panel
| Tab | What you can do |
|---|---|
| Dashboard | Stats and a clickable map of the homepage blocks |
| Games | Upload a game .zip, edit title/category/description/icon/colour/picture, reorder, hide, delete |
| Ads | Paste AdSense code into each block: header, footer, in-grid (every N games), game page top/side/bottom. Edit `ads.txt` |
| Site & Branding | Site name, tagline, logo, colours, dark/light theme, `<head>` code (AdSense auto-ads / verification) |
| Header | Header title, menu links, announcement bar, search box |
| Homepage | Hero banner text and button, grid title, category filter |
| Contact & Disclaimer | Contact text, email, phone, address, contact form, disclaimer text |
| Footer | About text, copyright line, developer credit, footer links |
| Messages | Messages sent from the contact form |
| Login & Password | Change username and password |

## Game zip format
Zip a folder that contains an `index.html` (any HTML5/JavaScript game):
```
my-game.zip
└── my-game/
    ├── index.html      ← required (start page)
    ├── thumbnail.png   ← optional, used as the card picture
    ├── js/ css/ assets/ …
```
After upload the game is live at `play.php?g=<name>` and appears in the homepage grid.
Server-side files (.php, .py, .htaccess …) inside a zip are skipped for safety.

Upload size limit: `.user.ini` and `.htaccess` raise it to 128 MB. If your host ignores them,
raise `upload_max_filesize` and `post_max_size` in the hosting control panel.

## Built-in games
Tic Tac Toe, Four in a Row, Reversi, Memory Match, Snakes & Ladders, Sliding Puzzle. They are in `games/`
and can be edited or deleted from the admin panel like any uploaded game.

## Files
- `index.php` homepage · `play.php` game page · `contact.php` contact form handler
- `inc/app.php` settings, storage, header/footer layout
- `admin/` admin panel · `assets/` CSS and JS
- `data/` settings, games list, admin login, messages (created automatically, blocked from the web)
