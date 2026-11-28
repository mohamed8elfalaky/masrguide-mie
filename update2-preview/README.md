# MasrGuide Update 2 — static preview (NOT the live app)

**معاينة — Preview • نسخة تجريبية — ليست النسخة الحية**

This folder is a self-contained static build of MasrGuide Update 2 Preview 1, for review only. It is not the live app and it never talks to the live backend.

## How to serve it

Serve this folder from a subpath, e.g. `/update2-preview/`:

```sh
# from the folder that contains update2-preview/
python3 -m http.server 8000
# then open http://localhost:8000/update2-preview/
```

All paths inside are relative, so it works under any subpath. No build step, no server-side code.

## What is different from the live app

1. **Preview label** — a fixed amber bar at the top of every page reads "معاينة — Preview • نسخة تجريبية — ليست النسخة الحية". It is always visible and never covers the chatbot button (bottom-left) or the gold pill (bottom-right).
2. **Stub sign-in only** — the whole-site sign-in gate is ON by default. Sign in with the test account link on the sign-in screen (localStorage session only). There is **no Firebase config, no Firestore call, no key** in this folder: `firebase-config.js` is not included and the app never imports the Firebase SDKs.
3. **No service worker** — `sw.js` is not included and nothing registers one, so this preview can never take over another page on the same domain.
4. **Chatbot button unchanged** — the 56px bottom-left button is byte-identical to the live site.
5. **No manifest** — `manifest.json` is not included (it would advertise this preview as an installable app). The app icon links still work.

## Contents

- `index.html`, `app.js`, `styles.css` — the app (Preview 1)
- `data-v2.js`, `i18n-v2.js`, `nearby-services.js` — bundled place/service/language data
- `get-there.js`, `restaurants.js`, `towns.js` — Update 2 datasets, lazy-loaded by relative path
- `icons/icon.svg` — app icon (SVG). Note: the live site's PNG icons
  could not be pushed here — the available GitHub tools only accept
  UTF-8 text, so binary PNGs cannot be uploaded through them. This
  SVG is the same pyramid logo, and the icon links in `index.html`
  point to it.

## What it cannot do

No real sign-in (Google is a preview stub), no Firestore reads/writes, no admin, no real payments. Data is the bundled Preview 1 snapshot. The hero photo loads from Unsplash and needs internet; everything else is local.
