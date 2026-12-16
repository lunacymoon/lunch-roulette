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
- **Skip recent picks**: tapping "就吃這個！" ("Let's eat this!") logs the choice, and you can exclude anything eaten in the last N picks (the rule relaxes automatically if everything has been eaten recently)
- **Shareable links**: the option list is encoded after the `#` in the URL, so friends who open it get the same wheel, no backend needed
- **Autosave**: options, history, and settings live in the browser's `localStorage`
- **Polish**:
  - Traditional Chinese UI, mobile-first responsive layout
  - Follows the system light/dark preference (`prefers-color-scheme`)
  - Accessibility: every button is labeled, results are announced via `aria-live`, and it is fully keyboard-operable
  - Respects `prefers-reduced-motion`: shows the result immediately and skips the confetti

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

## 📁 Project structure

```
lunch-roulette/
├── index.html          # main page
├── tests.html          # in-browser test page
├── favicon.svg
├── css/style.css       # styles (incl. dark mode, reduced motion)
├── js/
│   ├── app.js          # UI and interaction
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
