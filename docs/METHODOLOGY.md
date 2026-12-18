# Methodology

This document covers two things: **how the tool works** (technical methodology) and **how it was built** (process methodology). The second part is written to be reusable for any small tool built on top of someone else's website.

---

## Part 1: How it works

### Overview

```mermaid
flowchart LR
    A[Model page URL<br>/search/models/ID1,ID2] --> B[Detect model IDs]
    B --> C[Panel UI]
    C -- Scan --> D[For each selected model:<br>fetch ?page=1..N]
    D --> E[Parser A: DOM img]
    D --> F[Parser B: embedded JSON]
    E --> G[(In-memory cache<br>key = link + thumbnail<br>tags = model IDs)]
    F --> G
    G --> H[Filter: keywords AND<br>+ models + orientation]
    H --> I[Results grid]
    I --> J[Copy links / Save CSV]
```

### 1. Page detection

Shutterstock is a single-page app, so moving between pages often doesn't reload the document. The content script checks `location.pathname` every 800 ms and extracts model IDs with `/models\/([\d,]+)/`, after URL-decoding, since commas often arrive as `%2C`. When the ID set changes, the panel is torn down and rebuilt with a fresh cache. Locale prefixes (`/pl/search/models/…`) are kept for later requests.

### 2. Harvesting

Each result page is fetched with `fetch(url, {credentials: 'include'})`, so it uses the user's own session. The response is parsed with `DOMParser`. Two independent strategies run on every page, because the HTML received by `fetch()` differs from what the browser shows after JavaScript runs:

| Strategy | Source | Extracts |
|---|---|---|
| **A: DOM** | `<a href*="image-photo/illustration/vector"> <img>` | link, thumbnail (`src` → `data-src` → first `srcset` entry), `alt` |
| **B: JSON** | `script#__NEXT_DATA__`, `script[type="application/json"]` | recursive walk (max depth 25) for objects with `alt`/`description` (> 5 chars) plus a nested Shutterstock image URL; aspect ratio from `aspect` or `width/height` when present |

For a single model, the page currently on screen is also harvested from the live DOM before anything is fetched.

**Deduplication.** Each item's key is `link | thumbnail`. If an item already exists, the new model ID is added to its tag set and any missing aspect ratio is filled in.

**End of gallery.** A page where both parsers find nothing ends the scan for that model. Pages that contain only duplicates (shared with another model) do *not* end it. That matters for couples and groups.

**Resuming.** The last scanned page is stored per model. A new scan continues from there, so raising the limit or ticking a new model never fetches a page twice.

### 3. Pacing

| Mode | Delay between requests |
|---|---|
| Default | random 1.2–3.0 s |
| Fast (opt-in) | 0.35 s |

The default comes from real use: sub-second pacing triggered human-verification checks. The randomised delay matches normal browsing. Models are scanned one after another, never in parallel.

### 4. Filtering

All filtering is local and runs on every keystroke or setting change:

1. **Models:** the item has at least one tag among the ticked models.
2. **Keywords:** the query is lower-cased and split on whitespace; *every* word must appear in the description as a substring (AND).
3. **Orientation:** `aspect > 1.1` horizontal, `aspect < 0.9` vertical, `0.9–1.1` square.

If an item's aspect ratio is unknown, it is shown first and measured when its thumbnail loads (`naturalWidth / naturalHeight`). If it doesn't match, it is removed and the counter updated. The measurement is stored, so the next filter change is instant.

### 5. Export

Both exports use **what is visible in the grid**, after every filter including late orientation removals:

- **Copy links:** newline-separated URLs, via the Clipboard API, with a hidden `<textarea>` + `execCommand('copy')` fallback.
- **Save CSV:** columns `url, description, models`, RFC 4180 quoting, UTF-8 BOM for Excel. File name: `smf_<models>_<query>.csv`.

### 6. Local usage counters

`localStorage['smf-stats']` stores `{version, firstUse, counts: {scan, tipOpen, copyLinks, saveCsv}}`. Click the version number in the panel to print it to the console and copy it as JSON. Nothing is sent anywhere. It was added to see which features a small team actually used, as a usage signal rather than a statistical experiment.

### 7. Diagnostics

Every request logs one line, with the `[SMF]` prefix:

```
[SMF] model 21319867 p3: HTTP 200, 412 KB
[SMF] model 21319867 / page 3: DOM=0, JSON=100, new=100
[SMF] model 21319867: end of gallery (page 7)
```

How to read a failure:

| Symptom | Likely cause |
|---|---|
| HTTP 403/429, or a very small response | Bot protection. Slow down, solve the check in the tab, rescan. |
| HTTP 200, large response, `DOM=0, JSON=0` | Front-end redesign. The parsers need updating. |
| Items found, but a keyword doesn't match | The word isn't in the description. Use the API variant for full keywords. |
| Panel doesn't appear | URL isn't a `/search/models/` page, or the extension isn't loaded. |

### 8. API variant

`api/model_search.py` calls `GET /v2/images/search` with repeated `model` parameters plus optional `query`, `orientation`, `sort` and `image_type`, and writes a self-contained HTML contact sheet with a local description filter. Unlike the extension, it searches full keyword metadata and fetches no pages.

---

## Part 2: How it was built

The process repeated in a loop: **frame the problem → map the options → build the smallest probe → instrument it → test with real users → batch the fixes.**

### 1. Frame the problem as a missing filter
"Searching is slow" leads to speed optimisations. "The interface lacks a filter people need daily" leads to the actual product. The framing came from a concrete workflow: consistent shots for a responsive key visual or a storyboard.

### 2. Map the options before writing code
URL parameters, reverse image search, the official API, competitor platforms and browser-side tools were each checked against the same question: *does it combine "this model" with "these keywords"?* The map showed where the gap was real (the web UI), where it was already solved (the API), and where it wasn't worth chasing (other stock sites).

### 3. Build the smallest thing that tests the riskiest assumption
The first version was a small userscript. Its job was to test one assumption: *can a model's pages be fetched and filtered from the browser?* It failed in an informative way, because the fetched HTML had no thumbnails, and that failure shaped the dual-parser design.

### 4. Instrument early
Diagnostics went in at the second iteration, before there were any users. Every later problem report could then be answered from a pasted log.

### 5. Respect the platform
Pacing, sequential requests, the user's own session, no hidden endpoints, no evasion. When the site pushed back with a captcha, the response was to slow down. Features that duplicate what the platform already does well (contributor keyword search) were left out.

### 6. Let real use set the scope
Features came from people using it: orientation, a speed toggle, multiple models. Proposals without demand (author mode, other stock sites) were dropped after a check.

### 7. Design for coming back later
Once it worked, the goal became *fewer questions from someone opening it a month later*. Help text was kept short and tied to the three settings that were actually misread. Writing that copy exposed a misunderstanding of the model checkboxes before it reached the team.

### 8. Batch releases
After the team installed it, fixes were collected and shipped together instead of one by one. Every release to an unpacked extension costs each user a reinstall.

### 9. Release when the feedback goes quiet
The public release followed a test period with no reported issues. It added translation, documentation, a licence and a clear statement that the tool is unofficial.

---

## Known limitations

- Depends on Shutterstock's markup. A redesign can break the parsers (see the diagnostics table).
- Matches visible descriptions only. The API variant searches keywords.
- Image model pages only. Video pages use different links (`/video/clip-…`) and thumbnails.
- A model page reflects one model release ID, not a person.
