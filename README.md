# F•R•I•E•N•D•S Snake — PWA

A Friends-themed Snake game with background music, obstacles, and power-ups (Coffee = +5, Pivot Boost = speed, Smelly Cat = obstacle shield). Installable as a PWA and works offline.

## Run locally
1. Serve the folder over HTTP (needed for service worker). For example with Python:
   ```bash
   python3 -m http.server 5173
   ```
2. Open http://localhost:5173 in your browser.
3. Click **Music ♫** to start the background music (browsers block autoplay).
4. Use your browser’s menu to **Install App**.

## Deploy
Upload the folder to any static host (GitHub Pages, Netlify, Vercel, Firebase Hosting, etc.). Ensure files are served from the site root so `start_url: "."` works.

## Files
- index.html — layout and service worker registration
- styles.css — UI styles
- game.js — game logic
- sw.js — offline caching
- manifest.webmanifest — PWA manifest
- icons/ — PWA icons (maskable + regular)
- assets/coffee-bg.png — background
- assets/background_music.wav — loopable lo-fi tone
- assets/power.wav — short chime
