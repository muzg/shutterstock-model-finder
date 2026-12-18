# Changelog

## 1.6.0 — first public release (December 2026)

- English UI, with Polish picked automatically from the browser language
- All code comments and docs translated to English
- Image descriptions are now HTML-escaped when shown in the results grid
- "pages/model" help text now says it is an upper limit and scanning stops at the end of a gallery
- Extension icons (16/32/48/128)
- Userscript generated from the extension source by `scripts/build.sh`
- API script accepts several model IDs (`--model 111,222`)
- A/B variant marker removed from the usage counters; the counters stay local
- CSV usage event renamed `copyCsv` → `saveCsv`

## 1.5 — internal (July 2026)

- Help popovers open on click instead of hover, so they work on touch screens and stay open while you read
- **Save CSV (link + description)** export with a UTF-8 BOM for Excel
- Local usage counters in `localStorage`; click the version number to dump them

## 1.4 — internal

- **Copy links** of the visible (filtered) results to the clipboard
- Help tooltips for models, pages and fast mode
- Logo and info icon

## 1.3 — internal

- Orientation filter: horizontal, vertical, square
- Fast mode toggle that turns off the randomised pacing
- Multi-model URLs: each model is scanned separately, results are tagged per model and filtered with checkboxes

## 1.2 — internal

- Packaged as a Manifest V3 extension for Chrome, Edge, Chromium and Firefox
- SPA navigation watcher, so the panel appears and disappears without a page reload
- Randomised 1.2–3 s pacing between requests

## 1.1 — internal (userscript)

- Second parser for embedded JSON (`__NEXT_DATA__`), alongside DOM `<img>` parsing
- The page on screen is always harvested from the live DOM
- Locale path prefixes are kept (`/pl/search/models/…`)
- `[SMF]` console diagnostics

## 1.0 — internal (userscript)

- First proof of concept: background page fetching and local filtering. It returned no results because the result grid was not in the fetched HTML.
