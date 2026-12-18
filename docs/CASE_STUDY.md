# Case study: Model Finder for Shutterstock

**Role:** concept, UX, visual identity, team testing: Adam ([muzg](https://www.behance.net/muzg)), graphic designer at an agency
**Timeline:** built in July 2026; tested by the agency team until December 2026, when it was released publicly
**Outcome:** an in-house browser extension that turns a 50–100-page manual browse into one background scan followed by instant filtering

---

## 1. Context

A large part of agency design work is **series**: a key visual adapted to a dozen responsive formats, a landing page with several hero variants, a storyboard that sketches a future video shot by shot. Stock photography holds these together only if the shots look like they belong to one shoot. In practice that means the same person, light, styling and tone throughout.

Shutterstock helps with this in two ways:

- **Contributor search.** You can search within one photographer's portfolio, keywords included. This keeps tone and lighting consistent.
- **Model pages** (`/search/models/{ID}`). These list every image linked to one model release, so the same person appears in all of them.

The second one is the stronger tool for consistency, and it has a gap.

## 2. The problem

A model page can only be **paged through**. You can't search within it. Popular stock models often have 50, 100 or more pages of results. Finding a specific shot of a person you've already chosen ("same woman, drinking juice, horizontal") meant opening page after page and scanning thumbnails by eye.

It got worse with **several models**. Shutterstock accepts URLs that list multiple model IDs (`/search/models/111,222,333`), which is handy when you cast a couple or a group. But the combined list doesn't show which image belongs to which model, and you can't narrow it back down.

The real problem wasn't "search is slow". It was that **a filter designers need in their daily work didn't exist in the interface**, and the workaround was brute force.

## 3. Landscape: what's possible

Before writing anything, we mapped the options.

| Option | Finding | Verdict |
|---|---|---|
| **URL parameters** on model pages | `page`, `sort`, `orientation`, `image_type` work. No keyword parameter within a model. Sorting by newest groups shots from the same session, which is a useful trick on its own. | Helps a little, doesn't solve it |
| **Reverse image search** | Often surfaces shots from the same session and allows keywords on top. Not limited to one model. | A good complement, not a solution |
| **Official Shutterstock API** | `images/search` combines `model` (repeatable) with `query`, `orientation` and more. Search endpoints work with a free developer token. | Solves it, but needs a token and a script |
| **Other stock sites** | Adobe Stock's API has a "same model as this media" parameter, but since late 2024 API access is limited to enterprise customers. Getty/iStock offer no public model filter. | Shutterstock was the only one where this was practical |
| **Browser-side tool** | Runs on the page the designer is already on, uses their own session, no tokens or setup. | Best fit for daily use |

**Decision:** build two things. The browser tool is the primary product, because it fits the existing workflow with zero setup. The API script is a "proper" alternative for anyone who wants full keyword search and no page fetching.

## 4. How it evolved

The tool went through six internal versions over a few days in early July 2026. Each one answered something real use had uncovered.

### v1.0: the proof of concept that didn't work
A userscript fetched model pages in the background and filtered thumbnails by their `alt` text. It installed and validated fine, and it **returned nothing**. The search term "juice" found nothing, even though such a photo existed.

**Lesson:** the page you see is not the page `fetch()` gets. Shutterstock renders its result grid with JavaScript, and in the raw HTML the data sits in embedded JSON.

### v1.1: two parsers and diagnostics
- Parser A reads `<img>` elements, including `data-src` and `srcset`.
- Parser B walks the embedded JSON (`__NEXT_DATA__`) and pulls out descriptions and thumbnail URLs.
- The page already on screen is always harvested from the live DOM, so you never get zero results.
- Every request is logged with an `[SMF]` prefix: HTTP status, response size, items found per parser.

It worked on the first try. Diagnostics were built in *before* anything else broke, so later problems could be fixed from a pasted log instead of guesswork.

**New finding:** fast scanning triggered a **"are you human?" check**. The fix was pacing, not evasion: random 1.2–3 s pauses that look like a person browsing.

### v1.2: from a script to an extension
The aim was to share it with the team, so it became a Manifest V3 extension for Chrome, Edge, Chromium and Firefox, installed without any store:

- Chromium: *Load unpacked* from a shared folder, so one update reaches everyone.
- Firefox: free, unlisted self-signing on addons.mozilla.org.

Shutterstock is a single-page app, so a content script injected once would miss navigation. A small URL watcher mounts and removes the panel as you move between pages.

### v1.3: the features the team asked for
- **Orientation filter.** Read from JSON when it's there, otherwise measured from the thumbnail as it loads.
- **Fast mode toggle.** For people who accept the captcha risk.
- **Multi-model.** The key design question was how to narrow a mixed list. The answer: **scan each model separately in the background and tag every image with its model(s)**. After that, narrowing to one, two or three models is pure local filtering. Images shared by several models (couples, groups) get every tag that applies.

### v1.4–1.5: fewer support questions
The goal shifted from "does it work" to "can someone come back to it after a month without asking". That brought:
- **Help popovers** on the three settings people misread: models, pages and fast mode. In v1.5 they open on click, not hover.
- **Copy links** and **Save CSV (link + description)** to hand selections to clients or storyboards.
- **Branding:** a custom mark (a magnifier over a person, inside "signal" arcs).
- **Local usage counters** to see which features people actually use, without any analytics backend.

While writing the help copy, the designer's own reading of the model checkboxes turned out to be the reverse of how they work: unticking needs no new scan, while ticking an unscanned model does. A help text that said the opposite would have trained the whole team wrong. Writing UI copy turned out to be a way of testing the design.

### v1.6: public release
The team testing period ended with **no issues reported and no new requests**. The tool was translated to English (with Polish picked automatically for the original team), given icons, documented, and released under MIT.

## 5. Key decisions

**Scan once, filter many times.** Fetching is slow and noticed by the site. Filtering is instant and invisible. So the design pays the network cost once and makes every later question free: keywords, orientation and model selection are all local.

**Diagnostics before you need them.** One console line per request turned "it doesn't work" into a specific failure: HTTP status, response size, which parser found what.

**Pacing over evasion.** The tool behaves like a patient person, not a crawler. Speed is opt-in and labelled as a risk.

**Don't duplicate the platform.** An "author mode" was considered and dropped, because Shutterstock already offers keyword search within a contributor's portfolio.

**Ship in batches.** After v1.5 all fixes went into one later release instead of a stream of small updates that everyone would have to reinstall.

## 6. Things we learned along the way

- **A "model" is a release, not a person.** A model page lists only the assets linked to one release ID. The same person often has several IDs: per shoot, and separately for video. This explains why some model galleries look thin, and it's why multi-model URLs matter.
- **Labels make promises.** "Page 1/20" made a user think 20 pages would be fetched, when 20 is only the ceiling and scanning stops at the end of the gallery. The logic was right; the interface described it imprecisely. The fix (show the real page count) is on the roadmap.
- **The landscape decides the scope.** Extending the tool to other stock sites looked natural, but none of them exposes model-level filtering in a usable way, so the tool stays focused on one site.

## 7. Results

- A model with 50–100+ pages is scanned once, in the background, at a pace that avoids captcha checks. After that, any keyword, orientation or model combination appears instantly.
- Multi-model castings can be narrowed back to individual people, which the site itself can't do.
- Selections leave the tool as links or a CSV, ready for a client email or a storyboard.
- It has been in use by the agency team since July 2026, with no issues reported during testing.

## 8. What's next

- Show the real page count while scanning, and per-model page counts next to the checkboxes
- Support video model pages (different link format, video thumbnails, duration filter)

---

*Concept, UX, visual identity and testing: Adam (muzg). Code developed iteratively with Claude (Anthropic).*
