BF SUMA TEAM HUB - installable app (about 40 KB)

WHAT IS IN THIS FOLDER
  index.html            the whole app (open it in any text editor to read or change it)
  manifest.webmanifest  the app name, colours and icons used when you install it
  sw.js                 lets the app open without internet
  icon-192.png, icon-512.png   the app icon

HOW TO INSTALL ON A PHONE OR LAPTOP
  1. Put this whole folder on a free web host (Netlify Drop, GitHub Pages or Cloudflare Pages all work).
  2. Open the link in Chrome, Edge or Safari.
  3. Choose "Install app" (laptop) or "Add to Home Screen" (phone).
  An app needs a web address to install. Opening index.html straight from a file works too, but it cannot be installed or used offline.

HOW TO CHANGE THINGS
  Open index.html in a text editor (Notepad, VS Code, TextEdit in plain-text mode).
  Search for "EASY SETTINGS". Just under it you will find:
    CATS      the wellness categories
    KW        words that suggest a category when you paste a client's message
    RED       words that suggest "Refer to doctor"
    PLATFORMS, SUPPLY_OPTIONS (how many days a product can last)
  Search for "LOOK AND FEEL" to change colours (the --accent line is the main green).
  Pipeline stages and reminder days are changed inside the app: Settings tab.
  After changing the file, upload it again to your host. To make phones pick up the change, also edit the version name in sw.js
  (change bfsuma-v1 to bfsuma-v2).

YOUR DATA
  Data is saved in this browser on this device only. Use Settings > Download backup now and then.
  Clearing browser data erases it, so keep a backup.
