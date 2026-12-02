D&D CONCENTRATION MANAGER — INSTALLATION

WHAT'S INCLUDED
- index.html, styles.css, app.js: the app
- manifest.webmanifest: installable app metadata
- sw.js: offline caching
- icons/: app icons

IMPORTANT
This is a Progressive Web App (PWA). To install it on an iPhone, it must be hosted on an HTTPS website. Opening index.html directly from the ZIP will let you preview it on a computer, but service-worker/offline installation requires hosting.

EASIEST FREE HOSTING: GITHUB PAGES
1. On a computer, sign in or create an account at https://github.com
2. Create a new public repository, for example: dnd-concentration-manager
3. Upload the CONTENTS of this folder (not the outer folder itself) to the repository.
4. In the repository, open Settings → Pages.
5. Under Build and deployment, choose "Deploy from a branch".
6. Choose branch "main" and folder "/ (root)", then Save.
7. Wait for GitHub Pages to publish. Your app address will look like:
   https://YOUR-USERNAME.github.io/dnd-concentration-manager/

INSTALL ON IPHONE
1. Open the published HTTPS app address in Safari (not an in-app browser).
2. Tap the Share button (square with upward arrow).
3. Scroll and choose "Add to Home Screen".
4. Name it "Concentration" and tap Add.
5. Open it from the new Home Screen icon.

USAGE
- Add each spell with its duration.
- One combat round is six seconds; one minute equals ten rounds.
- Tap Next Round once when the next combat round begins. All active spells advance together.
- End spell manually if concentration is broken.
- Data is saved in local storage on that device/browser.

NOTES
- The app works offline after it has been loaded online once and its service worker has cached the files.
- Data is stored locally on the device and is not synced between devices.
- If you clear Safari website data or remove the app's site data, the saved encounter may be erased.
- Very long spell durations use a progress bar instead of hundreds of tiny dots.
