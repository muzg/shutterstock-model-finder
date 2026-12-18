#!/usr/bin/env bash
# Builds release artefacts from extension/content.js:
#   dist/model-finder-extension-<version>.zip   (Chrome/Edge/Chromium "Load unpacked" or Firefox AMO upload)
#   userscript/model-finder.user.js             (Tampermonkey / Violentmonkey)
set -euo pipefail
cd "$(dirname "$0")/.."

VERSION=$(grep -o '"version": *"[^"]*"' extension/manifest.json | sed 's/.*"\([^"]*\)"$/\1/')
mkdir -p dist userscript

cat > userscript/model-finder.user.js <<EOF
// ==UserScript==
// @name         Model Finder for Shutterstock (unofficial)
// @namespace    muzg.model-finder
// @version      ${VERSION}
// @description  Keyword search inside a Shutterstock model page. Generated from extension/content.js — do not edit by hand.
// @match        https://www.shutterstock.com/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

EOF
cat extension/content.js >> userscript/model-finder.user.js

rm -f "dist/model-finder-extension-${VERSION}.zip"
(cd extension && zip -qr "../dist/model-finder-extension-${VERSION}.zip" .)

echo "Built v${VERSION}:"
ls -1 dist/ userscript/
