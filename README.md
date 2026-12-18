<p align="center">
  <img src="assets/icon.svg" width="96" alt="Model Finder logo">
</p>

<h1 align="center">Model Finder for Shutterstock</h1>

<p align="center">
  Keyword search <b>inside a single model's portfolio</b> on Shutterstock — the filter the site itself doesn't offer.<br>
  <sub>Unofficial browser extension · Chrome / Edge / Chromium / Firefox · userscript variant included</sub>
</p>

---

## Why

When you build a key visual in several formats, or a storyboard for a future video, you usually need **several shots of the same person** so the series stays consistent. Shutterstock has model pages for that (`/search/models/{ID}`), but you can only page through them — there is no way to search *within* a model by keyword. With 50 or 100+ result pages, finding "the same woman, but drinking juice, horizontal" means clicking through every page.

Model Finder scans a model's pages in the background once, keeps everything in memory, and lets you filter the whole set instantly by description, orientation and model.

## Features

- **Keyword search within a model page.** All words must match (AND), case-insensitive, matched against the image description.
- **Scan once, filter many times.** After one scan, changing the keywords, orientation or models filters instantly with no new requests.
- **Several models at once.** Works with URLs that list multiple model IDs (`/search/models/111,222,333`). Each model is scanned separately, every image is tagged with the model(s) it belongs to, and checkboxes narrow the results locally.
- **Orientation filter.** Horizontal, vertical or square (aspect ratio 0.9–1.1).
- **Polite pacing by default.** It waits a random 1.2–3 s between pages to avoid captcha checks. An optional *fast mode* waits 0.35 s.
- **Resumable scanning.** It stops by itself at the end of a gallery and continues where it left off if you raise the page limit.
- **Export.** *Copy links* puts the URLs of the visible results on the clipboard. *Save CSV* writes `url, description, models` with a UTF-8 BOM so Excel opens it cleanly.
- **Built-in help.** Click the ⓘ icons for short explanations.
- **English and Polish UI**, picked from the browser language.
- **Diagnostics.** Every request is logged to the console with an `[SMF]` prefix.

## Installation

The extension is not published in any store. Pick one of these:

### Chrome, Edge, Brave, other Chromium browsers

1. Download the repo (or the zip from `dist/`) and unpack it.
2. Open `chrome://extensions` (Edge: `edge://extensions`).
3. Turn on **Developer mode**.
4. Click **Load unpacked** and select the `extension/` folder.

To update, replace the files and click the reload icon on the extension card.
**Team tip:** keep the `extension/` folder on a shared drive and have everyone load it from there. Updating it once then updates it for everyone, after a reload.

### Firefox

- **For testing (until restart):** go to `about:debugging` → *This Firefox* → *Load Temporary Add-on* → select `extension/manifest.json`.
- **Permanently:** upload the zip from `dist/` to [addons.mozilla.org](https://addons.mozilla.org/developers/) as **"On your own" (unlisted)**. Mozilla signs it for free and gives you an `.xpi` you can share. It is never listed publicly.

### Userscript (Tampermonkey / Violentmonkey)

Install `userscript/model-finder.user.js`. This file is generated from the same source as the extension.

## Usage

1. Open a model page, e.g. `https://www.shutterstock.com/search/models/21319867`.
2. A panel appears in the bottom-right corner. Set **pages/model**. This is an *upper limit*: scanning stops at the end of each gallery, so a high value costs nothing.
3. Click **Scan**. A grid of results opens when the scan finishes.
4. Type keywords, change orientation, tick or untick models. The results update as you type.
5. **Copy links** or **Save CSV** to hand your selection to a client or put it in a storyboard.

> Unticking a model only filters, with no requests. Ticking a model that hasn't been scanned yet needs another **Scan**, which fetches only the missing pages.

## API variant (optional)

`api/model_search.py` does the same through the **official Shutterstock API**. It needs a free developer token. It searches the full keyword metadata, not just descriptions, and scrapes nothing:

```bash
export SHUTTERSTOCK_TOKEN="v2/..."
python3 api/model_search.py --model 21319867 --query "coffee laptop" --orientation horizontal
```

The output is a local HTML contact sheet. It needs only the Python standard library.

## Privacy

- The extension only runs on `www.shutterstock.com` and only requests Shutterstock pages, with your existing session.
- **Nothing is sent anywhere else.** Scan results live in the tab's memory and are gone when you close it.
- Simple usage counters (scans, help opened, links copied, CSV saved) are kept in `localStorage` on your machine. Click the version number in the panel to see them. They never leave your browser unless you paste them somewhere yourself.

## Limitations

- **It depends on Shutterstock's front end.** A redesign can break the parsing. When that happens, the `[SMF]` console logs show which step failed.
- **It matches descriptions, not hidden keywords.** If a word isn't in the visible description, it won't be found. The API variant searches keywords.
- **Images only.** Video model pages (`/video/search/models/…`) are not supported yet. See [Roadmap](#roadmap).
- **A model page is a model release.** Shutterstock shows only the assets that are linked to a given release ID. The same person can have several IDs, for example one per shoot or a separate one for video. Combine them in one multi-model URL.
- **Fair use.** Automated page fetching is a grey area under most sites' terms. Keep the default pacing, scan what you need, and don't turn it into a crawler.

## Roadmap

- Real page count in the status line ("page 2/6" instead of "2/20") and per-model page counts next to the checkboxes
- Clearer status messages at the start of a scan
- Video model pages (`/video/clip-…` links, video thumbnails, duration filter)

## Documentation

- [Case study](docs/CASE_STUDY.md): the problem, the options considered, and how the tool evolved
- [Methodology](docs/METHODOLOGY.md): how it works technically and how it was developed
- [Changelog](CHANGELOG.md)

## Building

```bash
./scripts/build.sh
```

This regenerates `userscript/model-finder.user.js` and `dist/model-finder-extension-<version>.zip` from `extension/`.

## Credits

Concept, UX, visual identity and testing by **Adam ([muzg](https://www.behance.net/muzg))**. The code was developed iteratively with Claude (Anthropic).

## Disclaimer

This is an independent, unofficial tool. It is **not affiliated with, endorsed by, or sponsored by Shutterstock, Inc.** "Shutterstock" is a trademark of its owner and is used here only to describe what the tool works with. Use it in line with Shutterstock's terms of service and your licence.

## License

[MIT](LICENSE)
