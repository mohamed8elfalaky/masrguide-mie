# Update 2 — publish bundle (Step 1 only)

**Status: BUNDLE ONLY. Nothing here has been published live.**
Built in `masrguide-mie` on branch `publish-update2` (new branch, not
`main`, not the live repos). The owner pushes each file set to the live
repos himself (Step 2+), after approving each push separately, and
publishes the rules himself in the console.

Live heads this bundle starts from:
- `masrguide` (public site): `f1090283`
- `masrguide-admin`: `750c49a7`
- Preview source: `preview-update2` at `2c075ab9` (geolocation `c5e8c728`
  + admin gate `2c075ab9`).

## Files

### masrguide/ (public site) — 8 files, 4,862,552 B

| File | Size | SHA-256 |
|---|---|---|
| masrguide/index.html | 9,251 B | cf9b6f7bd3ea816a0068bdf58142c2a335f83f57176becbe39b513375597d5cd |
| masrguide/app.js | 467,622 B | fc86312a8bc21db89a1a15125e8de22acef67a21865a254b548d28d9585bf152 |
| masrguide/auth.js | 21,879 B | 43bfceb09d7a21169bac2b821d34d0eef868067ced9d93352d9a211841fcf3b9 |
| masrguide/styles.css | 42,837 B | 811de5bd732abbc65ad9d43b0b5cd9ea59d027d7c8dbe96167832b652f23dea3 |
| masrguide/get-there.js | 2,339,318 B | 8b14e46e83a0b3d19f2a1109b2da8a5458567acdd722c8ad726d5cf921212be7 |
| masrguide/restaurants.js | 820,731 B | 2c4fbb00c399c25c2fae42dd34ce78796b693cccd357a468e09260789a8ac1db |
| masrguide/towns.js | 1,157,743 B | 3e635a17556746d32d3c6d562e39aa64abc6fa92d24765b5467300f3d8d3b478 |
| masrguide/sw.js | 3,171 B | 69b4a63a447bf2f4d73dfa4d943a7cfcab024cad25ab8886ef706fa8dd69c20f |

Notes: `app.js` is the Update 2 app with ALL stub/preview paths stripped
(no test-user login, no `mg_preview_session`, no `?preview-auth`, no
`[PREVIEW BUILD]` deltas, real sign-in ON, anonymous sign-in deleted);
`auth.js` is the shared `MGAuth` module with the real-auth flag ON
(email + Google on the user app); `styles.css` has no preview badge and
no 30px body padding; `sw.js` cache bumped `masrguide-v2-13` →
`masrguide-v2-14`; `index.html` loads `auth.js?v=1.0` before
`app.js?v=4.0`, keeps `firebase-config.js?v=2.8` + `manifest.json` +
service-worker registration, and has no badge div. Version bumps:
app.js 3.9→4.0, styles.css 3.4→3.5, auth.js new at 1.0. Unchanged
bundles kept their `?v=` (data/i18n 3.5, nearby 3.2, firebase-config 2.8).

### masrguide-admin/ (admin site) — 3 files, 357,877 B

| File | Size | SHA-256 |
|---|---|---|
| masrguide-admin/app.js | 339,292 B | cbe39c566318aedc2223ee10aae4e849f732368dc49258d0b15d2af01f77eff4 |
| masrguide-admin/index.html | 10,809 B | c54c0503741b5c7c7cb451c515d6428415339830b71975c828a937acba71622f |
| masrguide-admin/styles.css | 7,776 B | fec62e95fb424d697c31fb93c621b3d9f42f3188be6ed946b00a755d007ae2cf |

Notes: the admin preview features ported into the live admin app.js
(Accounts list with block/allow/delete on Firestore `mg_users`,
saved-trips list, real Firestore counts, `MGAuth` admin check,
email+password gate with forgot-password, NO Google on the admin gate).
The live admin already had the email+password gate and forgot-password,
so the gate was left untouched; `auth.js` is NOT loaded by the admin
(the live `checkAdmin`/`allowlistCheck` are the originals the preview
mirrors). `index.html` only got `?v=` bumps (app.js 2.2→2.3,
styles.css 1.3→1.4). `seed-data.js` needs NO regen (Update 2 changes no
place data; `?v=2.5` stays). `firebase-config.js` unchanged, not shipped.

### rules/ — 1 file, 70,320 B

| File | Size | SHA-256 |
|---|---|---|
| rules/update2-preview-rules-proposed.rules | 70,320 B (1,284 lines) | 17440e7bc54af2f45cd275c42866d8c2dcb05881220bae6b0dd5ed439b6cb04a |

Notes: the ONLY rules text in the bundle. NOT published — the owner
publishes it himself in the console (Cloud Shell + Rules API).

### Docs

| File | Purpose |
|---|---|
| ROLLBACK.md | Exact revert steps + previous heads (`f1090283` / `750c49a7`) + ruleset `8f85e61c-d89d-46a8-8bcf-2db786094c9c`. |
| MANIFEST.md | This file. |

**Total bundle: 12 files + 2 docs, ~5.30 MB.**

## Rules confirmation (verified, not published)

- ERP section, lines 1–755: **byte-identical** to
  `firestore-merged-20261128.rules` (755 lines / 41,343 B, sha256
  `5757342118327d94d5e5d7f05602d01be7d80deed1c4439347e6141df70ef1e4`;
  `cmp` silent, exit 0).
- MasrGuide section, lines 756+: deployed 498 lines → proposed 529
  lines; net **+31** (58 added, 27 removed, 27 hunks). Every hunk maps
  to an E-diff change; nothing else differs. The scoped
  `isMgRealSignedIn()` helper carries the provider check
  (`in ['password', 'google.com']`); the shared `isSignedIn()` is
  unchanged (line 32, both files) — the check lives in the scoped
  helper, so the ERP is unaffected. Also present: `mayReadContent()` +
  `isAccountBlocked()`, `mg_trips` co-creator/shared read, `mg_users`
  self-update + blocked/status owner-only, `mg_admins` list via
  `isAllowlisted()` (line 848).
- Rules text only — no keys, passwords, or Firebase config.

## Test results (stub/unit, on the assembled bundle)

- `node --check`: **7/7 PASS** (user app.js, auth.js, get-there.js,
  restaurants.js, towns.js, sw.js; admin app.js).
- Forbidden markers: all stub/preview markers are **0** in the bundle
  (`mg_preview_session`, `preview-auth`, `[PREVIEW BUILD]`,
  `authPreview*`, `AUTH_PREVIEW`, `signInAnonymously`,
  `preview-badge`, `mg_preview_auth`). Five literal Arabic hits are
  ordinary pre-existing admin UI strings, not preview scaffolding:
  "لا توجد كلمة مرور تجريبية" (no demo password, ×2) and "معاينة"
  (preview before saving / photo-credits preview / preview, ×3).
  The `preview: "update2"` tag inside `tripExportJSON` (×1) is a
  written-only export marker, never validated on import.
- User-app jsdom: **32/32 PASS** — gate renders (email + password,
  Google + Register, no test-user link), gate ON, `isRealAuth() === true`,
  `signInStub()` returns null, stubbed sign-in opens the app (617 places
  / 464 services), chatbot button 56×56 bottom-left, getting-there
  answer renders, meals variety works, sign-out returns to the gate,
  zero window errors.
- Admin jsdom: **35/35 PASS** — login view signed out, email + password
  only (no Google), forgot-password calls `sendPasswordResetEmail`,
  wrong password rejected generically, owner sign-in opens the shell,
  dashboard counts, Accounts list (block/allow/delete, owner row has no
  buttons), saved-trips list, zero window errors.
- Cross-file consistency: **6/6 PASS** — index.html loads auth.js
  before app.js, `?v=` values match, sw.js SHELL matches index.html
  (cache `masrguide-v2-14`), admin `?v=` bumps, rules sha256 matches,
  ROLLBACK.md present with the correct heads and ruleset. (The
  service-worker `register()` call lives in app.js, not index.html —
  that is where the live version has it; registration runs via the
  loaded app.js.)
- No secrets: **0** — no `AIza` literal, no `apiKey` literal value, no
  password literal, no `admin123`. Owner email + UID appear only as
  identification constants / rules comments, as expected.

Not tested live: no real Firebase sign-in, no real Firestore write, no
real-device test was done from this VM. The owner/manager should run
the plan §4/§5 checks (gate, anonymous denied, admin block/allow, trip
reopen, account upsert, ERP regression, getting-there + meals) on the
staged publish.

## Open decisions / notes for the owner (not blockers for the bundle)

1. **Admin Google in the plan is stale.** The publish plan (§1B, §3)
   says the admin gets "real Google sign-in." The owner's later
   decision (2026-11-29 13:04, commit `2c075ab9`) is email + password
   only, NO Google on the admin gate — and this bundle follows that
   decision. The plan's §1B admin row and §3 Google wording need
   correcting before owner approval.
2. **OG meta (item D) not in the bundle.** The preview index.html adds
   Open Graph meta and swaps the png icons for `icon.svg`. This bundle
   starts from the live index.html and keeps the live icons, so the OG
   meta is NOT included. Add it before the live push if wanted.
3. **`mg_admins` invite self-claim still present** (as deployed). The
   owner still has to choose keep (a) or remove (b) — the bundle keeps
   it as-is.
4. **Reload gate flash.** Signed-in state is in-memory only, so on
   reload the gate renders first and `MGAuth.resumeRealSession()` then
   signs a persisted Firebase session straight in — a brief gate flash
   is possible (same as preview real mode).
5. **`auth.js` is not loaded by the admin.** The live admin's
   `checkAdmin`/`allowlistCheck` are the originals the preview mirrors,
   so loading the shared `auth.js` would duplicate the live Firebase
   init for zero benefit.
