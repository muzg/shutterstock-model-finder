// ==UserScript==
// @name         Model Finder for Shutterstock (unofficial)
// @namespace    muzg.model-finder
// @version      1.6.0
// @description  Keyword search inside a Shutterstock model page. Generated from extension/content.js — do not edit by hand.
// @match        https://www.shutterstock.com/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

// Model Finder for Shutterstock — content script (v1.6.0)
// Keyword search inside a Shutterstock model page (/search/models/{ID}),
// including pages that list several models at once.
//
// UI language: English by default, Polish when the browser language is Polish.
// Diagnostics: open DevTools (F12) → Console, look for [SMF] entries.
// Usage counters: click the version number in the panel (stored locally only).
//
// Unofficial tool. Not affiliated with or endorsed by Shutterstock, Inc.

(function () {
  'use strict';

  const VERSION = '1.6.0';
  const log = (...a) => console.log('%c[SMF]', 'color:#4af', ...a);

  // ---------- i18n ----------
  const STRINGS = {
    en: {
      tipModels: 'Unticking a model filters instantly (no scan, no requests). ' +
        'Ticking a model that was not scanned yet needs another Scan — ' +
        'only the missing pages are fetched, nothing is downloaded twice.',
      tipPages: 'Upper limit of pages fetched per model. Scanning stops by itself ' +
        'at the end of a model\'s gallery and resumes where it left off.',
      tipFast: '0.35 s pause between pages instead of a random 1.2–3 s. ' +
        'Faster, but more likely to trigger a captcha check.',
      modelsCount: n => `${n} models`,
      model: id => `model ${id}`,
      models: 'models',
      placeholder: 'keywords, e.g. juice',
      pagesPerModel: 'pages/model:',
      orientAll: 'orientation: all',
      orientH: 'horizontal',
      orientV: 'vertical',
      orientS: 'square',
      fast: 'fast mode',
      scan: 'Scan',
      statsTitle: 'click: usage stats',
      scanning: (m, p, max, n) => `Model ${m}: page ${p}/${max}\u2026\nCollected so far: ${n} images`,
      fetchError: 'Fetch error: ',
      summary: (v, n, info) => `Hits: ${v} / ${n}\nScanned: ${info}`,
      pagesShort: 'p',
      hits: (v, n) => `Hits: ${v} / ${n}`,
      close: 'Close \u2715',
      copy: 'Copy links',
      copied: n => `Copied ${n} \u2713`,
      csv: 'Save CSV (link + description)',
      saved: n => `Saved ${n} \u2713`,
      noHits: 'No results.'
    },
    pl: {
      tipModels: 'Odznaczenie modela filtruje od ręki (bez skanu i bez requestów). ' +
        'Zaznaczenie modela, którego nie było przy skanie, wymaga kliknięcia Skanuj — ' +
        'dociągane są TYLKO brakujące strony, nic nie pobiera się drugi raz.',
      tipPages: 'Górny limit stron pobieranych dla każdego modela. Skan sam kończy się ' +
        'na ostatniej stronie galerii i wznawia tam, gdzie skończył.',
      tipFast: '0,35 s przerwy między stronami zamiast losowych 1,2–3 s. ' +
        'Szybciej, ale większa szansa na weryfikację captcha.',
      modelsCount: n => `${n} modeli`,
      model: id => `model ${id}`,
      models: 'modele',
      placeholder: 'słowa kluczowe, np. juice',
      pagesPerModel: 'stron/model:',
      orientAll: 'orientacja: wszystkie',
      orientH: 'poziome',
      orientV: 'pionowe',
      orientS: 'kwadratowe',
      fast: 'tryb szybki',
      scan: 'Skanuj',
      statsTitle: 'kliknij: statystyka użycia',
      scanning: (m, p, max, n) => `Model ${m}: strona ${p}/${max}\u2026\nZebrano łącznie: ${n} zdjęć`,
      fetchError: 'Błąd pobierania: ',
      summary: (v, n, info) => `Trafień: ${v} / ${n}\nSkan: ${info}`,
      pagesShort: 'str',
      hits: (v, n) => `Trafień: ${v} / ${n}`,
      close: 'Zamknij \u2715',
      copy: 'Kopiuj linki',
      copied: n => `Skopiowano ${n} \u2713`,
      csv: 'Zapisz CSV (link + opis)',
      saved: n => `Zapisano ${n} \u2713`,
      noHits: 'Brak trafień.'
    }
  };
  const LANG = (navigator.language || 'en').toLowerCase().startsWith('pl') ? 'pl' : 'en';
  const T = STRINGS[LANG];

  // ---------- local usage counters (never sent anywhere) ----------
  const STATS_KEY = 'smf-stats';
  function bump(event) {
    try {
      const s = JSON.parse(localStorage.getItem(STATS_KEY) || '{}');
      s.version = VERSION;
      s.firstUse = s.firstUse || new Date().toISOString();
      s.counts = s.counts || {};
      s.counts[event] = (s.counts[event] || 0) + 1;
      localStorage.setItem(STATS_KEY, JSON.stringify(s));
    } catch (e) { /* private mode etc. — ignore */ }
  }
  function dumpStats() {
    const s = localStorage.getItem(STATS_KEY) || '{}';
    log('usage stats:', JSON.parse(s));
    try { navigator.clipboard.writeText(s); } catch (e) { /* ignore */ }
  }

  // ---------- graphics ----------
  const LOGO = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" width="26" height="26" style="vertical-align:-6px;margin-right:6px"><path fill-rule="evenodd" fill="#fff" d="M156.216,40.922 L119.071,3.780 C117.276,1.985 117.543,-0.000 119.482,0.724 C126.888,3.514 135.097,9.066 143.013,16.982 C150.933,24.902 156.481,33.106 159.272,40.512 C160.000,42.455 157.998,42.705 156.216,40.922 ZM149.595,59.259 C149.840,62.295 146.175,63.830 143.984,61.640 L98.340,15.998 C96.145,13.803 97.684,10.142 100.717,10.383 C112.285,11.347 123.807,16.723 133.531,26.446 C143.255,36.170 148.643,47.704 149.595,59.259 ZM102.455,38.225 C118.613,46.876 128.453,64.076 127.320,82.932 C126.764,92.197 123.478,100.781 118.268,107.892 L142.090,131.712 C143.955,133.577 143.955,136.601 142.090,138.467 L138.474,142.082 C136.609,143.947 133.584,143.947 131.719,142.082 L107.898,118.263 C101.064,123.268 92.860,126.501 83.977,127.237 C56.398,129.525 32.927,107.757 32.590,80.685 C32.590,72.379 38.170,66.185 47.851,62.903 C46.469,59.858 45.685,56.384 45.685,52.626 L45.685,47.635 C45.685,34.923 54.468,25.336 66.114,25.336 C77.761,25.336 86.544,34.923 86.544,47.635 L86.544,52.626 C86.544,56.395 85.756,59.878 84.366,62.928 C93.132,65.873 99.640,71.457 99.640,80.687 L99.640,87.221 C99.640,89.859 97.502,91.997 94.864,91.997 L89.750,91.997 C87.113,91.997 84.974,89.859 84.974,87.221 L84.974,80.687 C84.974,77.967 76.908,74.924 66.114,74.924 C55.321,74.924 47.256,77.917 47.256,80.594 C47.492,99.610 64.463,114.900 84.082,112.485 C98.927,110.659 110.851,98.671 112.527,83.810 C114.053,70.278 107.360,57.733 95.976,51.398 C93.881,50.233 92.990,47.687 93.885,45.463 L95.810,40.682 C96.865,38.063 99.966,36.893 102.455,38.225 ZM60.351,52.626 C60.351,56.302 62.154,60.259 66.114,60.259 C70.074,60.259 71.877,56.302 71.877,52.626 L71.877,47.635 C71.877,43.959 70.074,40.002 66.114,40.002 C62.154,40.002 60.351,43.959 60.351,47.635 L60.351,52.626 ZM59.298,149.586 C47.730,148.621 36.208,143.246 26.484,133.522 C16.760,123.799 11.371,112.265 10.420,100.710 C10.175,97.673 13.835,96.134 16.030,98.329 L61.675,143.971 C63.870,146.166 62.335,149.830 59.298,149.586 ZM40.513,159.273 C33.107,156.482 24.899,150.929 16.983,143.014 C9.067,135.098 3.514,126.890 0.723,119.485 C-0.000,117.545 1.997,117.292 3.780,119.074 L40.924,156.217 C42.719,158.012 42.457,160.000 40.513,159.273 Z"/></svg>`;
  const INFO = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 17 17" width="15" height="15"><path fill-rule="evenodd" fill="#fff" d="M8.567,2.454 C10.861,2.454 12.981,3.678 14.128,5.664 C15.275,7.651 15.275,10.099 14.128,12.086 C12.981,14.073 10.861,15.297 8.567,15.297 C6.273,15.297 4.153,14.073 3.006,12.086 C1.859,10.099 1.859,7.651 3.006,5.664 C4.153,3.678 6.273,2.454 8.567,2.454 ZM8.567,16.779 C11.391,16.779 13.1000,15.272 15.412,12.827 C16.823,10.382 16.823,7.369 15.412,4.923 C13.1000,2.478 11.391,0.972 8.567,0.972 C5.743,0.972 3.134,2.478 1.722,4.923 C0.310,7.369 0.310,10.382 1.722,12.827 C3.134,15.272 5.743,16.779 8.567,16.779 ZM7.332,11.345 C6.921,11.345 6.591,11.675 6.591,12.086 C6.591,12.497 6.921,12.827 7.332,12.827 L9.802,12.827 C10.212,12.827 10.543,12.497 10.543,12.086 C10.543,11.675 10.212,11.345 9.802,11.345 L9.555,11.345 L9.555,8.628 C9.555,8.218 9.225,7.887 8.814,7.887 L7.332,7.887 C6.921,7.887 6.591,8.218 6.591,8.628 C6.591,9.039 6.921,9.369 7.332,9.369 L8.073,9.369 L8.073,11.345 L7.332,11.345 ZM8.567,6.899 C9.113,6.899 9.555,6.457 9.555,5.911 C9.555,5.366 9.113,4.923 8.567,4.923 C8.021,4.923 7.579,5.366 7.579,5.911 C7.579,6.457 8.021,6.899 8.567,6.899 Z"/></svg>`;

  const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const info = tip => `<button type="button" class="smf-info" data-tip="${esc(tip)}">${INFO}</button>`;

  // ---------- page detection (Shutterstock is an SPA) ----------
  let currentKey = null;

  function modelIdsFromUrl() {
    const m = decodeURIComponent(location.pathname).match(/models\/([\d,]+)/);
    return m ? m[1].split(',').filter(Boolean) : [];
  }

  setInterval(() => {
    const ids = modelIdsFromUrl();
    const key = ids.join(',') || null;
    if (key !== currentKey) {
      currentKey = key;
      teardown();
      if (key) init(ids);
    }
  }, 800);

  function teardown() {
    ['smf', 'smf-overlay', 'smf-style'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.remove();
    });
  }

  function init(modelIds) {
    log('start, models:', modelIds.join(', '), '| lang:', LANG);

    const prefix = location.pathname.split('/search/models/')[0]; // '' or a locale prefix like '/pl'
    const multi = modelIds.length > 1;

    const cache = new Map();          // key -> {href, thumb, alt, models:Set, aspect}
    const scannedByModel = {};        // modelId -> last scanned page
    modelIds.forEach(id => (scannedByModel[id] = 0));

    // ---------- UI ----------
    const style = document.createElement('style');
    style.id = 'smf-style';
    style.textContent = `
      #smf{position:fixed;bottom:16px;right:16px;z-index:99999;background:#181818;color:#eee;
           font:13px system-ui;border:1px solid #333;border-radius:10px;padding:12px;width:320px;
           box-shadow:0 6px 24px rgba(0,0,0,.5)}
      #smf input,#smf button,#smf select{font:inherit;border-radius:6px;border:1px solid #444}
      #smf input[type=text]{width:100%;padding:7px;background:#222;color:#eee;margin-bottom:8px;box-sizing:border-box}
      #smf select{background:#222;color:#eee;padding:6px}
      #smf .row{display:flex;gap:8px;align-items:center;margin-bottom:8px;flex-wrap:wrap}
      #smf label{display:flex;gap:5px;align-items:center;cursor:pointer;color:#ccc;font-size:12px}
      #smf button{background:#2d6cdf;color:#fff;border:0;padding:7px 12px;cursor:pointer}
      #smf button:disabled{opacity:.5}
      #smf .smf-info{background:none !important;border:0 !important;padding:2px !important;
           cursor:pointer;opacity:.55;margin-left:auto;line-height:0}
      #smf .smf-info:hover{opacity:1}
      #smf #smf-tip{position:absolute;right:10px;max-width:280px;background:#0c2137;color:#cde;
           border:1px solid #2d6cdf;border-radius:8px;padding:9px 11px;font-size:12px;line-height:1.45;
           box-shadow:0 4px 16px rgba(0,0,0,.6);display:none;z-index:2}
      #smf .smf-ver{cursor:pointer}
      #smf #smf-models{max-height:110px;overflow:auto;background:#101010;border-radius:6px;
           padding:6px 8px;margin-bottom:8px;display:flex;flex-direction:column;gap:3px}
      #smf #smf-status{color:#9ab;font-size:12px;min-height:16px;white-space:pre-line}
      #smf-overlay{position:fixed;inset:0;z-index:99998;background:rgba(10,10,10,.96);overflow:auto;padding:60px 20px 20px;display:none}
      #smf-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px}
      #smf-grid a{display:block;background:#1c1c1c;border-radius:8px;overflow:hidden;color:#aaa;text-decoration:none}
      #smf-grid img{width:100%;display:block}
      #smf-grid span{display:block;font:11px/1.3 system-ui;padding:6px 8px}
      #smf-grid a:hover{outline:2px solid #4af}
      #smf-grid .mtag{color:#6a9;font-size:10px}
      #smf-close{position:fixed;top:14px;right:20px;z-index:99999;background:#c33;color:#fff;border:0;
                 padding:8px 14px;border-radius:6px;cursor:pointer;font:13px system-ui}
      #smf-topbar{position:fixed;top:14px;left:24px;z-index:99999;display:flex;gap:10px;align-items:center;
                  color:#9ab;font:14px system-ui}
      #smf-topbar button{background:#2d6cdf;color:#fff;border:0;padding:7px 12px;border-radius:6px;
                cursor:pointer;font:13px system-ui}
      #smf-topbar button.ok{background:#2a8f4a}`;
    document.head.appendChild(style);

    const modelChecks = multi
      ? `<div id="smf-models">${modelIds.map(id =>
          `<label><input type="checkbox" class="smf-m" value="${id}" checked> ${T.model(id)}</label>`).join('')}
         </div>
         <div class="row" style="margin-top:-4px">
           <small style="color:#889">${T.models}</small>${info(T.tipModels)}
         </div>`
      : '';

    const box = document.createElement('div');
    box.id = 'smf';
    box.innerHTML = `
      <div class="row" style="margin-bottom:10px">
        ${LOGO}<b>Model Finder <span class="smf-ver" title="${esc(T.statsTitle)}">v${VERSION}</span></b>
        <small style="color:#889">&middot; ${multi ? T.modelsCount(modelIds.length) : T.model(modelIds[0])}</small>
      </div>
      <div id="smf-tip"></div>
      <input type="text" id="smf-q" placeholder="${esc(T.placeholder)}">
      ${modelChecks}
      <div class="row">
        ${T.pagesPerModel} <input type="number" id="smf-pages" value="20" min="1" max="100" style="width:58px;background:#222;color:#eee;padding:5px">
        ${info(T.tipPages)}
      </div>
      <div class="row">
        <select id="smf-orient">
          <option value="all">${T.orientAll}</option>
          <option value="h">${T.orientH}</option>
          <option value="v">${T.orientV}</option>
          <option value="s">${T.orientS}</option>
        </select>
      </div>
      <div class="row">
        <label><input type="checkbox" id="smf-fast"> ${T.fast}</label>
        ${info(T.tipFast)}
        <button id="smf-go">${T.scan}</button>
      </div>
      <div id="smf-status"></div>`;
    document.body.appendChild(box);

    const overlay = document.createElement('div');
    overlay.id = 'smf-overlay';
    overlay.innerHTML = `
      <button id="smf-close">${T.close}</button>
      <div id="smf-topbar">
        <span id="smf-count"></span>
        <button id="smf-copy">${T.copy}</button>
        <button id="smf-csv">${T.csv}</button>
      </div>
      <div id="smf-grid"></div>`;
    document.body.appendChild(overlay);

    const $ = id => document.getElementById(id);
    const status = t => ($('smf-status').textContent = t);
    const selectedModels = () => multi
      ? [...document.querySelectorAll('.smf-m:checked')].map(c => c.value)
      : [...modelIds];

    // ---------- click-to-open help popovers ----------
    const tipBox = $('smf-tip');
    box.addEventListener('click', e => {
      const btn = e.target.closest('.smf-info');
      if (!btn) return;
      e.stopPropagation();
      const same = tipBox.style.display === 'block' && tipBox.dataset.for === btn.dataset.tip;
      if (same) { tipBox.style.display = 'none'; return; }
      tipBox.textContent = btn.dataset.tip;
      tipBox.dataset.for = btn.dataset.tip;
      const bR = box.getBoundingClientRect(), iR = btn.getBoundingClientRect();
      tipBox.style.display = 'block';
      // above the icon; below it if there is no room at the top of the panel
      let top = iR.top - bR.top - tipBox.offsetHeight - 8;
      if (top < 4) top = iR.bottom - bR.top + 8;
      tipBox.style.top = top + 'px';
      bump('tipOpen');
    });
    document.addEventListener('click', e => {
      if (!e.target.closest('#smf')) tipBox.style.display = 'none';
    });

    // ---------- parser A: <img> elements in the DOM ----------
    function parseDom(doc) {
      const out = [];
      doc.querySelectorAll('a[href*="image-photo"] img, a[href*="image-illustration"] img, a[href*="image-vector"] img')
        .forEach(img => {
          const a = img.closest('a');
          let src = img.getAttribute('src') || img.getAttribute('data-src') || '';
          if (!src) {
            const ss = img.getAttribute('srcset') || img.getAttribute('data-srcset') || '';
            src = ss.split(',')[0].trim().split(' ')[0] || '';
          }
          const alt = (img.getAttribute('alt') || '').trim();
          if (a && src) out.push({ href: a.href, thumb: src, alt: alt.toLowerCase(), aspect: null });
        });
      return out;
    }

    // ---------- parser B: embedded JSON (__NEXT_DATA__ and similar) ----------
    function parseJson(doc) {
      const out = [];
      doc.querySelectorAll('script#__NEXT_DATA__, script[type="application/json"]').forEach(s => {
        let data;
        try { data = JSON.parse(s.textContent); } catch (e) { return; }
        (function walk(o, depth) {
          if (!o || typeof o !== 'object' || depth > 25) return;
          const desc = typeof o.alt === 'string' ? o.alt
                     : typeof o.description === 'string' ? o.description : null;
          if (desc && desc.length > 5) {
            let thumb = '';
            (function findUrl(x, d) {
              if (thumb || !x || typeof x !== 'object' || d > 6) return;
              for (const k in x) {
                const v = x[k];
                if (typeof v === 'string' && /^https?:\/\/[^"']*shutterstock\.com\/[^"']*\.(jpe?g|png|webp)/i.test(v)) { thumb = v; return; }
                if (v && typeof v === 'object') findUrl(v, d + 1);
              }
            })(o, 0);
            let aspect = null;
            if (typeof o.aspect === 'number' && o.aspect > 0.05) aspect = o.aspect;
            else if (typeof o.width === 'number' && typeof o.height === 'number' && o.height > 10)
              aspect = o.width / o.height;
            const id = o.id || o.imageId || o.image_id || '';
            if (thumb) {
              const href = id ? `${location.origin}/image-photo/${id}` : thumb;
              out.push({ href, thumb, alt: desc.toLowerCase(), aspect });
            }
          }
          for (const k in o) walk(o[k], depth + 1);
        })(data, 0);
      });
      return out;
    }

    function harvest(doc, label, modelId) {
      const a = parseDom(doc), b = parseJson(doc);
      const raw = a.length + b.length;
      let added = 0;
      [...a, ...b].forEach(it => {
        if (!it.alt) return;
        const key = it.href + '|' + it.thumb;
        const existing = cache.get(key);
        if (existing) {
          existing.models.add(modelId);
          if (existing.aspect == null && it.aspect != null) existing.aspect = it.aspect;
        } else {
          cache.set(key, { ...it, models: new Set([modelId]) });
          added++;
        }
      });
      log(`${label}: DOM=${a.length}, JSON=${b.length}, new=${added}`);
      return { raw, added };
    }

    // ---------- scanning ----------
    async function scan(maxPages) {
      const fast = $('smf-fast').checked;
      const delay = () => new Promise(r =>
        setTimeout(r, fast ? 350 : 1200 + Math.random() * 1800));
      const parser = new DOMParser();

      // single model: the page already on screen is harvested from the live DOM for free
      if (!multi && scannedByModel[modelIds[0]] === 0) {
        harvest(document, 'current page (live DOM)', modelIds[0]);
        scannedByModel[modelIds[0]] = 1;
      }

      for (const model of selectedModels()) {
        for (let p = scannedByModel[model] + 1; p <= maxPages; p++) {
          status(T.scanning(model, p, maxPages, cache.size));
          const url = `${location.origin}${prefix}/search/models/${model}?page=${p}`;
          try {
            const res = await fetch(url, { credentials: 'include' });
            const htmlText = await res.text();
            log(`model ${model} p${p}: HTTP ${res.status}, ${Math.round(htmlText.length / 1024)} KB`);
            const { raw } = harvest(parser.parseFromString(htmlText, 'text/html'), `model ${model} / page ${p}`, model);
            scannedByModel[model] = p;
            if (raw === 0) { log(`model ${model}: end of gallery (page ${p})`); break; }
          } catch (e) { log('fetch error:', e); status(T.fetchError + e.message); return; }
          await delay();
        }
      }
    }

    // ---------- rendering ----------
    const orientOk = (aspect, mode) => {
      if (mode === 'all' || aspect == null) return true; // unknown → measured on thumbnail load
      if (mode === 'h') return aspect > 1.1;
      if (mode === 'v') return aspect < 0.9;
      return aspect >= 0.9 && aspect <= 1.1;             // square
    };

    let visibleCount = 0;
    const updateCount = () => ($('smf-count').textContent = T.hits(visibleCount, cache.size));

    function render() {
      const words = $('smf-q').value.toLowerCase().split(/\s+/).filter(Boolean);
      const orient = $('smf-orient').value;
      const models = new Set(selectedModels());
      const grid = $('smf-grid');
      grid.innerHTML = '';
      visibleCount = 0;

      for (const item of cache.values()) {
        if (![...item.models].some(m => models.has(m))) continue;
        if (words.length && !words.every(w => item.alt.includes(w))) continue;
        if (!orientOk(item.aspect, orient)) continue;

        const a = document.createElement('a');
        a.href = item.href; a.target = '_blank'; a.title = item.alt;
        a.dataset.alt = item.alt;
        a.dataset.models = [...item.models].join(' ');
        const mtag = multi ? `<span class="mtag">${[...item.models].join(', ')}</span>` : '';
        a.innerHTML = `<img loading="lazy"><span>${esc(item.alt.slice(0, 90))}${mtag}</span>`;
        const img = a.querySelector('img');
        if (item.aspect == null && orient !== 'all') {
          img.addEventListener('load', () => {
            item.aspect = img.naturalWidth / img.naturalHeight;
            if (!orientOk(item.aspect, orient)) { a.remove(); visibleCount--; updateCount(); }
          }, { once: true });
        }
        img.src = item.thumb;
        grid.appendChild(a);
        visibleCount++;
      }
      if (!visibleCount) grid.innerHTML = `<p style="color:#888;font:14px system-ui">${T.noHits}</p>`;
      overlay.style.display = 'block';
      updateCount();
      const scanInfo = selectedModels().map(m => `${m}:${scannedByModel[m]}${T.pagesShort}`).join(' ');
      status(T.summary(visibleCount, cache.size, scanInfo));
    }

    // ---------- export ----------
    const visibleAnchors = () => [...$('smf-grid').querySelectorAll('a[href]')];

    function flashOk(btn, txt) {
      const old = btn.textContent;
      btn.textContent = txt;
      btn.classList.add('ok');
      setTimeout(() => { btn.textContent = old; btn.classList.remove('ok'); }, 2000);
    }

    async function copyVisibleLinks() {
      const links = visibleAnchors().map(a => a.href);
      if (!links.length) return;
      const text = links.join('\n');
      try { await navigator.clipboard.writeText(text); }
      catch (e) {
        const ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        document.execCommand('copy'); ta.remove();
      }
      flashOk($('smf-copy'), T.copied(links.length));
      bump('copyLinks');
    }

    function saveCsv() {
      const rows = visibleAnchors().map(a => [a.href, a.dataset.alt || '', a.dataset.models || '']);
      if (!rows.length) return;
      const q = v => `"${String(v).replace(/"/g, '""')}"`;
      const csv = '\uFEFF' +                       // BOM so Excel reads UTF-8 correctly
        'url,description,models\n' +
        rows.map(r => r.map(q).join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      const term = ($('smf-q').value.trim() || 'all').replace(/\s+/g, '-').slice(0, 30);
      a.download = `smf_${selectedModels().join('-')}_${term}.csv`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      flashOk($('smf-csv'), T.saved(rows.length));
      bump('saveCsv');
    }

    // ---------- events ----------
    $('smf-go').addEventListener('click', async () => {
      $('smf-go').disabled = true;
      bump('scan');
      await scan(parseInt($('smf-pages').value, 10) || 20);
      render();
      $('smf-go').disabled = false;
    });
    $('smf-q').addEventListener('keydown', e => { if (e.key === 'Enter') $('smf-go').click(); });
    const rerender = () => { if (Object.values(scannedByModel).some(v => v > 0)) render(); };
    $('smf-q').addEventListener('input', rerender);
    $('smf-orient').addEventListener('change', rerender);
    document.querySelectorAll('.smf-m').forEach(c => c.addEventListener('change', rerender));
    $('smf-close').addEventListener('click', () => { overlay.style.display = 'none'; });
    $('smf-copy').addEventListener('click', copyVisibleLinks);
    $('smf-csv').addEventListener('click', saveCsv);
    box.querySelector('.smf-ver').addEventListener('click', dumpStats);
  }
})();
