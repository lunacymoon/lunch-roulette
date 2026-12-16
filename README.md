# 🍱 Lunch Roulette: "What's for lunch today?"

The hardest question of every workday: what are we having for lunch? Let the wheel decide.

A lunch-picking wheel built with plain HTML, CSS, and vanilla JavaScript. No build step, no external dependencies; drop it on GitHub Pages and it just works.

**🔗 Live demo: <https://lunacymoon.github.io/lunch-roulette/>**

> 📸 Screenshot: _(coming soon)_ A screenshot can be added at `docs/screenshot.png` and referenced here.

## ✨ Features

- **Canvas wheel**: smooth ease-out deceleration, a pointer that ticks as it passes each slice, and confetti when a winner lands 🎉
- **Custom options**: add and remove options, or add several at once separated by commas (`,` or `、`), up to 40
- **Presets**: one-tap lists for bento boxes, noodles, hot pot, fast food, and brunch
- **Weights**: give each option a weight from ×1 to ×5; slice size and the displayed odds update to match
- **Skip recent picks**: tapping "Let's eat this!" logs the choice, and you can exclude anything eaten in the last N picks (the rule relaxes automatically if everything has been eaten recently)
- **Shareable links**: the option list is encoded after the `#` in the URL, so friends who open it get the same wheel, no backend needed
- **Autosave**: options, history, and settings live in the browser's `localStorage`
- **Two languages**: Traditional Chinese (zh-TW) and English, switchable from the header (see below)
- **Installable & offline**: a web app manifest plus a service worker, so you can add it to your home screen and it keeps working without a connection after the first visit
- **Polish**:
  - Mobile-first responsive layout
  - Follows the system light/dark preference (`prefers-color-scheme`)
  - Accessibility: every button is labeled, results are announced via `aria-live`, and it is fully keyboard-operable
  - Respects `prefers-reduced-motion`: shows the result immediately and skips the confetti

## 🌐 Language toggle

The UI is available in **Traditional Chinese (zh-TW)** and **English**. Use the `中文` / `English` buttons at the top of the page.

- **First visit:** the language follows your browser (`navigator.language`): anything starting with `zh` gets Traditional Chinese, everything else gets English.
- **Remembered:** your choice is saved in `localStorage` and reused next time.
- **URL override:** add `?lang=en` or `?lang=zh` to force a language, e.g. `https://lunacymoon.github.io/lunch-roulette/?lang=en`. Switching with the buttons updates the parameter too.
- **What gets translated:** every UI string, `aria-label`, the page title and meta description, and the share text. The built-in suggestions (the default wheel and the presets) are translated as long as you haven't edited the list. Options you type yourself stay exactly as you typed them.
- **Share links work across languages:** the options travel in the URL `#` as typed, so a wheel shared from the Chinese UI opens correctly for someone using English (each person sees the UI in their own language).

All strings live in one dictionary module, `js/i18n.js`. HTML elements reference keys with `data-i18n="key"` (text) or `data-i18n-attr="aria-label:key"` (attributes). To add or change a string, edit both the `zh-TW` and `en` entries; the tests fail if a key is missing from either language.

## 📲 Install as an app (PWA)

Lunch Roulette is a Progressive Web App:

- **Android / Chrome / Edge:** open the site and choose **Install app** (or **Add to Home screen**) from the browser menu or the install icon in the address bar.
- **iPhone / iPad (Safari):** tap **Share → Add to Home Screen**.

After the first load, the service worker (`sw.js`) caches the app shell, so the wheel opens and spins even offline. It fetches from the network first when you're online (so you always get the latest version) and falls back to the cache when you're not.

All paths in `manifest.webmanifest` and `sw.js` are relative, so it works unchanged under the GitHub Pages subpath `/lunch-roulette/`.

> **When you change any cached file** (HTML, CSS, JS, icons), bump `VERSION` in `sw.js`. Old caches are deleted automatically when the new service worker activates.

Service workers need HTTPS or `localhost`; on other plain-HTTP hosts the app still works, just without offline support.

## 🚀 Running locally

The app uses ES modules, so serve it over a local server (opening `index.html` directly from disk is blocked by the browser):

```bash
cd lunch-roulette
python3 -m http.server 8000
```

Then open <http://localhost:8000/>.

## 🧪 Tests

The core logic (weighted picking, recent-pick exclusion, URL encoding/decoding, wheel angle math) lives in the pure-function module `js/logic.js`, with no DOM dependency.

No Node.js required: with the local server running, open <http://localhost:8000/tests.html> to run the full suite in the browser and see the results.

The suite also covers i18n:

- every dictionary key exists in both languages, with no empty values and matching `{placeholders}`
- language detection (`?lang=` > saved choice > `navigator.language`)
- built-in suggestion lists line up between languages, and only unedited lists get translated
- `index.html` has no hard-coded text or `aria-label`s outside the dictionary
- an end-to-end check in a hidden iframe: `?lang=en` override, clicking the language buttons, the choice surviving a reload, and a share link opening in the other language (your saved options and language are restored afterwards)

## 📁 Project structure

```
lunch-roulette/
├── index.html          # main page
├── tests.html          # in-browser test page
├── manifest.webmanifest # PWA manifest
├── sw.js               # service worker (offline app shell)
├── favicon.svg
├── icons/              # app icons (SVG + PNG, incl. maskable and Apple touch icon)
├── css/style.css       # styles (incl. dark mode, reduced motion)
├── js/
│   ├── app.js          # UI and interaction
│   ├── i18n.js         # zh-TW / English dictionary and helpers
│   ├── logic.js        # pure, testable logic
│   ├── wheel.js        # Canvas wheel rendering
│   ├── confetti.js     # confetti effect
│   └── tests.js        # test cases
└── .github/workflows/pages.yml  # deploy to GitHub Pages
```

## 🌐 Deployment

Pushing to `main` triggers GitHub Actions (`.github/workflows/pages.yml`) to deploy to GitHub Pages.
On first use, go to the repo's **Settings → Pages** and set **Source** to **GitHub Actions**.

## 🔗 Share URL format

```
https://lunacymoon.github.io/lunch-roulette/#l=<encodeURIComponent("牛肉麵*2|水餃|拉麵")>
```

Options are separated by `|`, and `*N` sets the weight (defaults to 1 if omitted).

## 📄 License

[MIT](LICENSE) © 2026 lunacymoon
