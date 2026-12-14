BF SUMA TEAM HUB - installable app (about 100 KB, no build step)

FILES
  index.html           the page shell (no code inside, so the security policy can block injected code)
  styles.css           colours and layout (search "LOOK AND FEEL"; --accent is the main green)
  storage.js           saves data on the device (two copies), backups, import checks
  backup.js            backup schedule, share sheet, password lock, Wi-Fi preference
  app.js               the app (search "EASY SETTINGS" for categories, keywords, platforms)
  install.js           install button (Android) and Add to Home Screen steps (iPhone)
  whatsnew.js          the New button and update pop-up (add a line at the top of LOG for each update)
  help.js              first-run tour and press-and-hold help (search "ONBOARDING AND HELP")
  early.js             applies saved text size, contrast, theme and lock state before the page is drawn
  display.js           Settings > Display (text size, high contrast, light/dark) and the first-run size question
  lock.js              app lock: PIN, fingerprint or face, auto-lock, forgot-PIN erase
  refresh.js           pull down to refresh (installed app on a touch screen)
  logo-word.png, logo-mark.png   header logo (the lettering takes the theme colour)
  pwa.js, sw.js        install and offline support
  manifest.webmanifest, icon-192.png, icon-512.png   app name and icons
  vercel.json          security headers applied by Vercel (do not delete)
  scripts/security-check.mjs   run: node scripts/security-check.mjs
  .github/workflows/release.yml  checks every push, builds a release zip when you push a tag like v1.0.0
  SECURITY.md, .gitignore

INSTALL: open your Vercel link in Chrome, Edge or Safari, then "Install app" or "Add to Home Screen".

AFTER YOU CHANGE ANY FILE
  1. Edit the version in sw.js (bfsuma-v14 -> bfsuma-v15) so phones pick up the change.
  2. Run: node scripts/security-check.mjs
  3. git add -A, git commit, git push.
  If you add a new file, also add its name to the list at the top of sw.js.

YOUR DATA
  Saved on this device only, in two places in the browser. Download a backup now and then (Settings tab).
  Backup files contain client names, phones and health notes. Never commit them to GitHub.
  On iPhone, install the app to the Home Screen so Safari does not clear its data after 7 days unused.


NEW IN 1.5.0: Caption library (top of the Posts tab). Captions are saved automatically, counted when used, starred, searched,
and copied or shared. 'Post to Status' copies the caption and opens WhatsApp; WhatsApp does not let any app post a Status for you.
Captions are included in backups.
