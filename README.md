# German learning apps

This repository holds two German learning apps.

## Brezel (current app)

Brezel is a short daily German course for beginners (level A1). It covers reading, writing, listening and speaking, with streaks, points and daily reminders. It needs no build step, no add-ons and no account.

- **Live site:** <https://duogerman.mjr.here.now/>
- **Source:** the `site/` folder. This is the same code as the live site.

### How to run it on your own computer

1. Install Python 3 if you do not have it (Macs usually have it already).
2. Open a terminal in this folder and type:

   ```bash
   python3 serve.py
   ```

3. Open <http://localhost:8791> in Chrome, Edge or Safari.
4. To stop it, press Ctrl and C together in the terminal.

To use another port, add it at the end, for example `python3 serve.py 8800`.

Please use `serve.py` rather than opening `index.html` directly. Speaking practice and reminders only work from a proper web address.

### Where things are

| Path | What it holds |
|---|---|
| `site/index.html` | The page and its icons. |
| `site/css/styles.css` | The look of the app. |
| `site/js/data.js` | Lessons, words and sentences. Add new lessons here. |
| `site/js/app.js` | How the app works: lessons, speech, rewards and reminders. |
| `site/sw.js`, `site/manifest.webmanifest` | Lets the app be installed and work offline. Change `CACHE` in `sw.js` whenever files change. |
| `site/brand/` | Brand colours, fonts (keep `OFL.txt`), logo and icons. |
| `serve.py` | Small local web server for `site/`. |

Progress is saved in the browser, so it does not move between devices or web addresses.

## SpeakGerman (older app)

An earlier course of 30 lessons (levels A1 to B1). Its files are `index.html`, `lessons/`, `speakgerman.js`, `speakgerman.css` and `generate_lessons.py` at the top of this repository. It also runs as a Claude artifact.
