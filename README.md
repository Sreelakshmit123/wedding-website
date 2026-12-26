# Sreelakshmi & Ramjith — Digital Wedding Invitation

A mobile-first, luxury Kerala traditional-meets-modern romantic wedding invitation website crafted for **Sreelakshmi & Ramjith** (April 11, 2027 • MP Auditorium, Kodathipadi, Mannarkkad, Kerala).

## Features
- **Interactive 3D Envelope Opening Screen** with embossed champagne-gold `S&R` wax seal, rising inner card, and smooth dissolve transition.
- **Soft Background Music** (built-in soothing pentatonic Web Audio ambient melody — plays only after visitor interaction) with a persistent floating mute/unmute button.
- **Hero & Main Invitation Card** with bespoke watercolor floral garland, Kasavu-inspired double gold borders, and Save-the-Date card strip.
- **Live Countdown Timer** counting down in real time to **April 11, 2027 at 10:15 AM IST**.
- **Wedding Details Arch Card** with Date, Muhurtham (`10:15 AM – 11:15 AM`), Venue, Location, and a working **Save to Calendar (`.ics`)** download button.
- **Location & Directions Card** with a custom Kerala wedding pavilion watercolor illustration, direct **Open in Google Maps** button, and **Copy Address** button.
- **Final Message & Footer** featuring a traditional Kerala `nilavilakku` illustration, **Share Invitation** (native mobile share sheet for WhatsApp), and **Replay Envelope Opening** button.
- **Floating Flower Petals & Smooth Scroll Effects** (lightweight canvas petals, scroll reveals, subtle parallax, and full `prefers-reduced-motion` support).

## Running Locally
```bash
npm install
npm run dev
```

## Production Build
```bash
npm run build
```
The production-ready static files are generated inside the `dist/` folder — ready to deploy directly to **Vercel**, **Netlify**, **Cloudflare Pages**, or **GitHub Pages**.

## Easy Customization
- **Replace illustrations:** Swap the files in `src/assets/`:
  - `floral-garland.jpg` (hero top watercolor arch)
  - `venue-vignette.jpg` (venue pavilion vignette)
  - `nilavilakku.jpg` (closing Kerala lamp illustration)
- **Use your own music track (MP3):**
  1. Place your MP3 file at `public/music.mp3`.
  2. In `src/js/audio.js`, set `const CUSTOM_AUDIO_URL = './music.mp3';`.
- **Update wedding details / Maps URL:** Edit the `WEDDING` config object at the top of `src/js/app.js` and the matching text inside `index.html`.
