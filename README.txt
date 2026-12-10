BF SUMA TEAM HUB - installable app (about 90 KB)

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
  Data is saved on this device only. It is kept in two places inside the browser (localStorage and IndexedDB).
  If the browser clears one of them, the other brings your records back automatically.
  The app also asks the browser to protect the data from automatic clean-up.
  Important: on iPhone, Safari can delete a website's data after about 7 days of not opening it. An app added to the
  Home Screen is not affected, so install it. On every device, download a backup now and then (Settings tab).
  The Today screen reminds you if you have not made a backup in 14 days.
  Clearing browser data on purpose, or losing the phone, erases the records. Only a backup file protects against that.

TOUR AND HELP
  A short tour opens the first time the app is used on a device with no clients. Replay it from the ? button at the top
  or from Settings > Help. Press and hold almost any button for 1.5 seconds to see what it does.
  To change the hold time or the help wording, search for "ONBOARDING AND HELP" in index.html.
