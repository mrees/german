# SpeakGerman

A Duolingo-style course of 30 ten-minute German lessons (levels A1 to B1), with audio, grammar notes, exercises, pronunciation checks and conversation practice.

- **Use the app:** it is published as a Claude artifact, where progress is saved to your Claude account.
- `index.html` — home page and lesson list
- `lessons/` — lessons 1 to 30
- `speakgerman.js` / `speakgerman.css` — shared engine and styles
- `generate_lessons.py` — builds the lesson pages

Outside Claude (for example on GitHub Pages) the app still works: progress is kept in the browser, and speech uses the browser's own voice and microphone (Chrome or Edge).
