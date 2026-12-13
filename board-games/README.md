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
| Homepage | Hero banner text and button, grid title, category filter, intro text block |
| Pages | About Us, Contact Us, Privacy Policy, Terms and Conditions, Disclaimer (all editable, linked in the footer) and any new page you add |
| Contact details | Email, phone, address and contact form shown on the Contact page |
| Google / SEO | Step-by-step Google Search Console setup, sitemap link and an SEO checklist |
| Footer | About text, copyright line, developer credit, extra footer links |
| Messages | Messages sent from the contact form |
| Login & Password | Change username and password |

## SEO (Google)
- Every game has its own clean address, e.g. `yourdomain.com/game/tic-tac-toe`, with its own Google title,
  description, "How to play" text, share picture and structured data (schema.org `VideoGame`).
- Pages have clean addresses too: `/contact`, `/privacy-policy`, `/terms-and-conditions`, `/disclaimer`, `/about-us`.
- `yourdomain.com/sitemap.xml` lists every game and page and updates itself. `robots.txt` is generated too.
- Old links (`play.php?g=…`) redirect permanently to the clean address.
- Clean addresses need the `.htaccess` file (Apache or LiteSpeed hosting, which is most shared hosting).
  If your host doesn't support it, set **Site & Branding → Clean game links** to *Off*.
- See the **Google / SEO** tab in the admin panel for how to submit your site to Google Search Console.

## Fullscreen
The Fullscreen button uses real fullscreen where the browser allows it (Android, computers, iPad).
iPhone Safari doesn't allow web pages to go fullscreen, so there the game fills the whole screen instead;
tap ✕ or the back button to leave.

## Install as an app + offline play
Visitors can add the site to their phone's home screen and it opens like an app (no browser bar).
After the first visit, all games are saved on the device and keep working without internet.
- **iPhone/iPad (Safari):** Share → Add to Home Screen. The site shows this tip once.
- **Android (Chrome):** an "Install app" button appears in the menu, or ⋮ → Add to Home screen.
- Ads, the contact form and games that load things from other websites need internet.
- The site must use **https** (normal on all hosting with a free SSL certificate).
- Turn it off or change the app name in **Site & Branding**. Replace the PNGs in `assets/icons/` to change the app icon.
- The homepage shows **"✓ All N games work offline"** once everything is saved on the device (or a **Save now** button).
- Fonts and libraries that uploaded games load from other websites (CDNs) are saved too.
- Files: `manifest.php` (app details), `sw.php` (offline engine). If games add up to more than ~30 MB, the extra ones are saved the first time they are played.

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
and can be edited or deleted from the admin panel like any uploaded game. Each comes with "How to play" text
and a share picture (`cover.jpg`).

## Updating an existing site
Upload the new files over the old ones. The `data/` folder is not in the zip, so your settings, games, password
and messages are kept. Your old contact and disclaimer text moves onto the new Contact and Disclaimer pages automatically.

## Files
- `index.php` homepage · `play.php` game page · `page.php` info pages · `contact.php` contact form handler
- `sitemap.php`, `robots.php` (served as `/sitemap.xml` and `/robots.txt`)
- `inc/app.php` settings, storage, header/footer layout
- `admin/` admin panel · `assets/` CSS and JS
- `data/` settings, games list, admin login, messages (created automatically, blocked from the web)

## Push notifications

Admin → **🔔 Notifications**. Visitors tap **🔔 Get updates** in the menu (or say yes to the small pop-up) and allow notifications.
You then send a title, message and link to every subscribed device, or tick **Notify subscribers** when adding a game.
Standard Web Push with VAPID keys made automatically in `data/push_keys.php` — no Firebase needed. Needs PHP OpenSSL + cURL and HTTPS.
Works on Chrome, Edge, Firefox, Android, Mac Safari, and iPhone/iPad when the site is added to the home screen (iOS 16.4+).
Keep `data/push_keys.php` when moving servers, or visitors have to sign up again.
