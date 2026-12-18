#!/usr/bin/env python3
"""
Model Finder — API variant.

Searches the official Shutterstock API for images featuring one or more
models (by model release ID), optionally narrowed by keywords, and writes
a local HTML contact sheet with thumbnails linking to each image page.

Unlike the browser extension, this searches the full keyword metadata of
each image (not just the visible description) and does not scrape pages.

Usage:
    export SHUTTERSTOCK_TOKEN="v2/xxxxxxxx..."   # shutterstock.com/account/developers
    python3 model_search.py --model 21319867 --query "laptop office" --pages 5
    python3 model_search.py --model 21319867                        # whole catalogue
    python3 model_search.py --model 20110945,20110939 --orientation horizontal

Output: model_<ids>_<query>.html — open it in a browser.

Requires only the Python 3 standard library.
"""

import argparse
import html
import json
import os
import sys
import time
import urllib.parse
import urllib.request

API = "https://api.shutterstock.com/v2/images/search"


def fetch_page(token: str, params: dict) -> dict:
    qs = urllib.parse.urlencode(params, doseq=True)
    req = urllib.request.Request(
        f"{API}?{qs}",
        headers={"Authorization": f"Bearer {token}", "Accept": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def main():
    ap = argparse.ArgumentParser(description="Search Shutterstock images by model ID + keywords.")
    ap.add_argument("--model", required=True, help="model ID, or several separated by commas")
    ap.add_argument("--query", default="", help="keywords (optional)")
    ap.add_argument("--pages", type=int, default=3, help="number of result pages to fetch")
    ap.add_argument("--per-page", type=int, default=100, help="results per page")
    ap.add_argument("--sort", default="popular", choices=["popular", "newest", "relevance", "random"])
    ap.add_argument("--orientation", default="", choices=["", "horizontal", "vertical"])
    ap.add_argument("--image-type", default="photo")
    args = ap.parse_args()

    token = os.environ.get("SHUTTERSTOCK_TOKEN")
    if not token:
        sys.exit("Missing token. Set the SHUTTERSTOCK_TOKEN environment variable.")

    models = [m.strip() for m in args.model.split(",") if m.strip()]
    base = {
        "model": models,               # repeated parameter: model=1&model=2
        "per_page": args.per_page,
        "sort": args.sort,
        "image_type": args.image_type,
        "view": "minimal",
    }
    if args.query:
        base["query"] = args.query
    if args.orientation:
        base["orientation"] = args.orientation

    items, total = [], None
    for page in range(1, args.pages + 1):
        data = fetch_page(token, {**base, "page": page})
        total = data.get("total_count", 0)
        batch = data.get("data", [])
        items += batch
        print(f"page {page}: +{len(batch)} (total {len(items)} / {total})")
        if len(batch) < args.per_page:
            break
        time.sleep(0.4)  # be polite to the rate limit

    cards = []
    for it in items:
        pid = it["id"]
        desc = html.escape(it.get("description", ""))
        assets = it.get("assets", {})
        thumb = (assets.get("huge_thumb") or assets.get("preview") or {}).get("url", "")
        url = f"https://www.shutterstock.com/image-photo/{pid}"
        cards.append(
            f'<a class="c" href="{url}" target="_blank" title="{desc}">'
            f'<img loading="lazy" src="{thumb}"><span>{desc[:90]}</span></a>'
        )

    q = args.query or "all"
    out = f"model_{'-'.join(models)}_{q.replace(' ', '-')}.html"
    with open(out, "w", encoding="utf-8") as f:
        f.write(f"""<!doctype html><meta charset="utf-8">
<title>model {html.escape(', '.join(models))} — {html.escape(q)}</title>
<style>
 body{{font:13px system-ui;background:#111;color:#ddd;margin:16px}}
 .grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px}}
 .c{{display:block;color:#bbb;text-decoration:none;background:#1b1b1b;border-radius:8px;overflow:hidden}}
 .c img{{width:100%;display:block}}
 .c span{{display:block;padding:6px 8px;font-size:11px;line-height:1.3}}
 .c:hover{{outline:2px solid #4af}}
 input{{width:340px;padding:8px;margin-bottom:14px;background:#222;color:#eee;border:1px solid #444;border-radius:6px}}
</style>
<h2>model {html.escape(', '.join(models))} — "{html.escape(q)}" — {len(items)} of {total} results</h2>
<input id="f" placeholder="filter locally by description…" oninput="
 const v=this.value.toLowerCase().split(/\\s+/).filter(Boolean);
 document.querySelectorAll('.c').forEach(c=>{{
   const t=c.title.toLowerCase();
   c.style.display=v.every(w=>t.includes(w))?'':'none';
 }})">
<div class="grid">{''.join(cards)}</div>""")
    print(f"\nSaved: {out} — open it in a browser.")


if __name__ == "__main__":
    main()
