# Update 2 — publish plan (F) — FILE ONLY, NOT APPLIED

**Status: PLAN for the owner's approval. Nothing here has been applied to
`masrguide` or `masrguide-admin`. Do NOT publish anything without the
owner's explicit yes to each push.**

Source of truth for the preview: `masrguide-mie`, branch `preview-update2`
(folder `update2-preview/` + `update2-admin-preview/` + the branch-root
files `update2-preview-auth-setup.md`, `update2-preview-rules-diff.md`,
`update2-preview-rules-proposed.rules`). The preview is a static, stub-only
build: no Firebase writes, no live repos touched.

Live heads this plan starts from (verified 2026-11-29 via the GitHub API):
- `masrguide` (public site): **`f1090283`** — "Card photos
  (owner-approved): safari -> Wadi El Gemal, sports -> Big Brother Island
  diver; data-v2.js?v=3.5, SW cache v2-13" (2026-11-28T22:50:12Z).
  The older heads `d020147` (gold pill + iPhone fixes) and `e03a0548` are
  now behind it.
- `masrguide-admin`: **`750c49a7`** — "Update README to enhance security
  by omitting email" (the head is 2 commits ahead of `e9508bae`: the card
  photos seed `186364e6` + this README change).

---

## (1) Every file to change, and what changes in each

### A. `masrguide` (public site) — start: `f1090283`

| File (live size / version) | What changes | Notes |
|---|---|---|
| `index.html` (9,213 B) | Bump `?v=` for every changed bundle; add `<script src="auth.js">` before `app.js`; keep the `firebase-config.js?v=2.8` + `manifest.json` references (the preview removed them — the live file must NOT lose them) | The preview `index.html` is 9,840 B (it has the auth.js tag + the preview badge div); the live one must NOT get the badge div |
| `app.js` (282,240 B, `?v=3.9`) | The Update 2 app (preview: 395,202 B): getting-there, meals in plans/outings, seeded variety + per-user history + Regenerate, chatbot food/location, in-chat getting-there, the whole-site sign-in gate with REAL auth (`MGAuth`), the B3 upsert hook; the 3 `[PREVIEW BUILD]` deltas removed (see §3) | The preview `app.js` is based on the working copy that already includes live v3.9 + Preview 1–4. The exact merge onto `f1090283` must be verified at publish time — the card-photos commit did not touch `app.js`, so no conflict is expected. "?" if the merge shows a conflict |
| `auth.js` (NEW, 18,555 B) | New shared module `MGAuth` (B1–B3): admin check mirroring the live admin, real Google sign-in (flag ON in the live build), account upsert | Loaded by the user app and by the admin site (relative path) |
| `styles.css` (39,475 B, `?v=3.4`) | Update 2 styles (getting-there, meals, auth gate, Regenerate); the `#preview-badge` block + the 30 px body padding REMOVED (preview-only) | Preview `styles.css` is 43,602 B; the live version is the preview's styles minus the badge block |
| `i18n-v2.js` (145,835 B, `?v=3.5`) | NO CHANGE. The Update 2 strings (`auTitle`, `auGoogle`, `auTestUser`, …) live in `app.js` (`EXTRA_I18N`, ar+en only) — the preview `i18n-v2.js` is byte-identical to the live one | Follow-up (not Update 2): translate the Update 2 strings into the other 9 languages; today they fall back to English outside ar/en |
| `data-v2.js` (2,227,727 B, `?v=3.5`) | NO CHANGE expected (the card photos are already in it; Update 2 does not change place data). Verify at publish time — "?" if the data regen produces a different file | |
| `get-there.js` (NEW, 2,339,318 B) | New lazy-loaded bundle (getting-there data) | |
| `restaurants.js` (NEW, 820,731 B) | New lazy-loaded bundle (restaurants data) | |
| `towns.js` (NEW, 1,157,743 B) | New lazy-loaded bundle (towns data) | |
| `nearby-services.js` (1,078,681 B, `?v=3.2`) | NO CHANGE expected (preview file is byte-identical to live). Verify at publish time | |
| `firebase-config.js` (695 B, `?v=2.8`) | RESTORED (the preview removed the script tag). No content change | |
| `sw.js` (3,143 B) | RESTORED registration (the preview removed it). Cache version: bump if the bundles change — "?" (decide at publish time) | |
| `manifest.json` (591 B) | RESTORED (the preview removed it). No content change | |
| `data.js`, `services.js` (stale v1) + `public/data-v2.js` + `public/index.html` | OUT OF SCOPE for Update 2 (separate cleanup item, already blocked on the manager's live test). Do not touch them in the Update 2 publish | |

### B. `masrguide-admin` — start: `750c49a7`

| File (live size / version) | What changes | Notes |
|---|---|---|
| `app.js` (329,858 B, `?v=2.2`) | PORT the admin preview's features into the live admin app (do NOT copy the preview folder): Accounts list with the upserted accounts + block/allow (`mg_users`, `mg_accounts_v1` → Firestore), saved-trips list (admin sees saved trips only), local analytics → real Firestore counts, the `MGAuth` admin check + real Google sign-in | The admin preview (`update2-admin-preview/app.js`, 21,239 B) is a PROTOTYPE. The exact port (which live functions change) is "?" — it must be written and reviewed at publish time, with the owner's approval, not copied blindly |
| `index.html` (10,809 B) | Add the Accounts / saved-trips / analytics sections if the live admin does not already have them; load `auth.js` | "?" — the exact HTML changes depend on the port in `app.js` |
| `styles.css` (7,407 B) | Only the styles the new sections need (the preview's admin styles already match the live admin's variables) | "?" — minimal, if any |
| `seed-data.js` (2,879,921 B, `?v=2.5`) | Regen ONLY if Update 2 changes place data (it does not — the card photos already bumped it to v2.5). Verify at publish time — "?" | |
| `firebase-config.js` (1,083 B) | No change | |
| `rules/` | No change in the repo. The rules are published via the Rules API from `update2-preview-rules-proposed.rules`, not by committing to the repo. (Optionally save the proposed text into `rules/` for the record after publishing — owner decision) | |

---

## (2) What ships ENABLED, and what stays DISABLED / not included

### Ships ENABLED
- Whole-site sign-in gate (real Firebase Auth, email or Google; no guest
  browsing; shared trip links require sign-in).
- Getting-there (governorate → town → place, nearest hub, costs, parking).
- Meals inside plans and outings (breakfast/lunch/dinner, cuisine editable,
  brand dedupe, nearest restaurants + directions).
- Seeded variety + per-user history + the Regenerate / "Create again"
  button (a new create gives a different plan; a saved trip reopens
  identical; a share link shows the identical trip).
- Chatbot food/nearby + device location (tap only, manual fallback) and
  in-chat getting-there.
- Admin Accounts list (upserted accounts + block/allow), saved-trips list
  (admin sees saved trips only; trip creation needs no approval), local
  analytics (real Firestore counts in the live admin).
- Account upsert (`mg_users`) on sign-in/registration.
- The Firestore rules (E diff) + the shared `auth.js` module.

### Stays DISABLED behind a flag, or is simply NOT included
- **Payment mode stays FREE by default.** The paywall structure exists
  (plans, prices the owner sets, tickets/booking, paid-content
  permissions) but NO real payment gateway is wired and NO real money
  moves. Any real gateway needs the owner's separate approval.
- **InstaPay manual + cash: OFF by default.** The methods are
  configurable in admin (name, instructions, on/off) and all start OFF;
  the InstaPay address is empty until the owner adds it; a "دفعت" button
  registers a pending order the owner approves/rejects.
- **Paymob: slot EMPTY and CLOSED.** No keys, no subscription, no
  activation. The field is empty by design.
- **Partnerships: NOT built.** Listed only; nothing is built or wired.
- **Native apps: NOT built.** Listed only.
- **Firebase separation: NOT done.** MasrGuide stays on the shared
  `al-falaky-erp` project (see §6 for the quota risk). The separation
  proposal is a separate decision.
- **Booking system: NOT built.** (Phase 3/4 code-only items are not in
  Update 2.)
- **Business dashboard: only the code-only parts that exist ship.**
  What exists in the preview: a dashboard with counts (accounts, blocked,
  saved trips, total events) + a reports section (event counts, local
  only). What does NOT exist: revenue, subscriptions, orders, or any
  business reporting — those are NOT built and are not claimed.
- **MIE (MasrGuide Intelligence Engine): NOT added to the live app.**
  It stays a separate repo; nothing from it ships in Update 2.

---

## (3) The preview-only parts that must NOT ship — exactly how they are stripped

### The stub test-user login — removed
- Delete the test-account link (`auTestUser` / `MG_authTestUser()` — the
  "دخول تجريبي" link on the sign-in screen).
- Delete the localStorage stub session (`mg_preview_session`) and the
  `authPreviewSignIn` stub path (`authPreviewSession`,
  `authPreviewSignedIn`, `authPreviewGoogle` stub, `authPreviewTestUser`).
- Delete the `mg_preview_auth` flag and the `?preview-auth=1` path
  (`authPreviewFlag`, `authPreviewEnabled`).
- The sign-in screen then has ONLY the real paths: email/password and
  Google (via `MGAuth`).

### The Preview banner — removed
- Delete `#preview-badge` (the fixed amber bar) from the preview
  `index.html`, its CSS block from `styles.css`, and the 30 px body
  padding (`body{padding-top:30px}` in the preview styles).
- Same for the admin preview's `#preview-badge` (it is a prototype and
  is not shipped at all — its features are ported, see §1B).

### The `[PREVIEW BUILD]` app.js deltas (3) — removed / restored
- The gate flag (`let authPreviewFlag = true`, line 326 — the sign-in
  gate ON by default in the preview). In the live build the gate is ON
  because the RULES enforce it and the real-auth flag is ON (see below),
  not because of a preview default.
- The no-config branch (line 567, incl. the boot fix `lockKnown = true`
  in the no-config early-return branch of `initFirebase()`).
  **This fix is PREVIEW-ONLY and is NOT needed live.** Reason: the live
  site has `firebase-config.js`, so `initFirebase()` always receives a
  config and the no-config early-return branch never runs. The fix only
  matters when there is no config, which is the preview's condition. It
  is removed with the other preview deltas.
- The service-worker removal (line 6712 — `navigator.serviceWorker.register("sw.js")`
  was removed in the preview). RESTORED in the live build.
- The `firebase-config.js` script removal. RESTORED in the live build.
- The inline `controllerchange` script removal. RESTORED in the live build.

Note: the 4 `[PREVIEW update2]` markers in `app.js` are NOT all
preview-only — they mark Update 2 feature code that SHIPS (the
`EXTRA_I18N` auth strings, the sign-in gate itself, the B3 upsert hook,
the gate-before-first-paint call). Only the STUB parts inside them are
removed (the test-account stub, the localStorage stub session, the
`mg_preview_auth` flag); the features stay.

### Restored in the live build
- `firebase-config.js` (script tag in `index.html` + the file, `?v=2.8`).
- `sw.js` registration (`navigator.serviceWorker.register("sw.js")`).
- `manifest.json` (link in `index.html` + the file).

### The stub path is removed when the real-auth flag is ON
- `MGAuth.signInStub` returns `null` when the flag is ON (the stub cannot
  create a session). The admin preview hides the stub form and shows only
  the real Google button when the flag is ON.
- In the live build the flag is ON (`mg_auth_real` / the live equivalent).
  The gate then needs REAL sign-in (Firebase Auth, email or Google).
  There is no test account, no stub session, and no `?preview-auth=1`
  path in the shipped code.

---

## (4) Prerequisites the owner must do or approve first — in order

1. **Approve the preview** (this plan + the E rules diff + the preview
   itself). Reason: nothing ships without his yes; the preview is the
   only place Update 2 has been tested.
2. **Approve the E rules diff separately** (`update2-preview-rules-diff.md`).
   Reason: the rules are the server-side enforcement; publishing them is
   a separate, higher-risk step than shipping app code.
3. **Publish the Firestore rules** — the EXACT FULL rules text in
   `update2-preview-rules-proposed.rules` (branch root, derived from the
   deployed merged rules file with the E diff applied, 1,279 lines),
   via Cloud Shell + the Rules API (the same method used for ruleset
   `8f85e61c` on 2026-11-28). NEVER deploy rules from a local file by hand.
   Reason: the gate must be enforced BEFORE the app goes live, or the
   first live visitors could browse without signing in.
4. **Google provider — DONE.** Enabled by the owner in the Firebase
   console (2026-11-29). Email/Password already on. `github.io`
   authorized — DONE.
5. **Anonymous Auth console state** — confirm Anonymous is OFF in the
   Firebase console (Authentication → Sign-in method → Anonymous), or
   switch it OFF. Reason: the app never creates an anonymous session,
   but if the provider is ON a stray anonymous session could be created
   elsewhere; the rules (Change 1) block it, and switching it OFF
   removes the risk entirely.
6. **Verify the live `firebase-config.js`** is the current config for
   `al-falaky-erp` (both repos already have one; confirm it was not
   rotated). Reason: the real sign-in needs the config; a stale config
   breaks sign-in for everyone.
7. **Turn the real-auth flag ON in the live build + remove the stub**
   (§3). Reason: the flag is the single switch between the preview stub
   and the real sign-in; turning it on without removing the stub would
   leave a bypass in the shipped code.
8. **Owner's per-push approval** — each push (masrguide, then
   masrguide-admin) approved separately, with the full file contents or
   diff in chat (the approval card shows only the first 513 characters).
   Reason: the repos are public and a push is a deploy.

Order of the pushes: rules first (step 3), then `masrguide`, then
`masrguide-admin`. Reason: the rules enforce the gate, the public site
is what visitors see, and the admin site is what the owner uses to
manage the accounts the public site creates.

---

## (5) Rollback

The Update 2 publish commits have not been made yet. Call them **"the
Update 2 publish commits"** (one in `masrguide`, one in
`masrguide-admin`, each approved separately per §4 step 8).

### Exact revert procedure
1. `git revert` the Update 2 publish commit in `masrguide` (or reset the
   branch to the previous head). Redeploy Pages from the previous commit
   **`f1090283`** (card photos).
2. `git revert` the Update 2 publish commit in `masrguide-admin`.
   Redeploy Pages from the previous commit **`750c49a7`** (README security).
3. Restore the OLD rules: republish ruleset
   **`8f85e61c-d89d-46a8-8bcf-2db786094c9c`** via Cloud Shell + the Rules
   API, from the merged file `firestore-merged-20261128.rules`
   (1,253 lines). Do NOT restore rules from any other file.
4. Confirm the rollback with the test list below (all must pass).

### Test list to run after shipping (each with a pass criterion)
1. **Chatbot button unchanged.** Pass: measured 56×56 px, bottom-left
   (x=18), on every page including `#/planner`; the `.bot-fab` CSS is
   byte-identical to the pre-publish version.
2. **Sign-in gate — whole site blocked unless signed in.** Pass: a
   signed-out visitor sees the sign-in screen on every route, including
   a shared trip link (`#/trip-shared/...`); signing in with email or
   Google opens the app.
3. **Anonymous denied.** Pass: an anonymous session (created in the
   Rules Playground / a test) cannot read `mg_places` or any content
   (permission denied); the app never creates an anonymous session.
4. **Admin block/allow.** Pass: block a test account in the admin
   Accounts list → that account cannot read content (permission denied
   on the next read); allow it → reads succeed again.
5. **Trip reopen.** Pass: a created trip reopens identically from
   `#/trips` (same days, stops, meals, services); a co-creator opening
   the shared link sees the identical trip.
6. **Account upsert.** Pass: sign in as a new test user → the account
   appears in the admin Accounts list with role `user` and status
   `active`, with a last-login time.
7. **ERP regression** (Change 1 affects the shared `isSignedIn()`).
   Pass: sign in to the ERP as the owner and as an employee; the ERP
   dashboard loads and the employee's permitted actions work.
8. **Getting-there + meals.** Pass: a place page shows the getting-there
   answer; a 3-day trip shows breakfast/lunch/dinner with no repeated
   brand on consecutive meals.

---

## (6) Risks, in plain words

### Anonymous auth
If anonymous sign-in is left switched on, anyone can get a session
without an email or a password — no account, no verification. The new
rules (Change 1) block an anonymous session from reading anything, so
even if one is created it sees nothing. But the safest step is to switch
anonymous OFF in the Firebase console, so no anonymous session is
created in the first place. If anonymous stays ON *and* the rules are
not published, an anonymous visitor could still browse the whole site —
that is why the rules must be published before the app (see §4 step 3).

### Firestore quota (429)
MasrGuide and the ERP share one Firebase project and one free daily
quota (50,000 reads a day, 20,000 writes, 20,000 deletes). If the two
apps together read more than 50,000 documents in a day, Firebase answers
"429 — quota exhausted" and the apps stop loading data until the next
day (midnight). The whole-site gate adds reads: every sign-in checks the
account, every content read checks the gate (the account, the device,
and the access mode), and every trip read checks the trip's sharing
fields. So the quota is used faster than before. If the quota is hit,
the site shows an error and visitors cannot load places or trips until
the daily reset. The long-term fix is a SEPARATE Firebase project for
MasrGuide (the separation proposal, `firebase-separation-proposal.md` —
a new project, its own free quota, but every user resets their password
once). That needs the owner's separate approval; it is NOT part of
Update 2. Until then, the only mitigation is to watch the usage in the
Firebase console and, if the quota is hit repeatedly, approve the
separation.

---

## Assumptions (marked "?" — could not be verified)

- "?" The exact merge of the preview `app.js` onto live `f1090283`
  (no conflict is expected — the card-photos commit did not touch
  `app.js` — but it must be verified at publish time).
- "?" The exact port of the admin preview's features into the live
  `masrguide-admin` `app.js` (the preview is a prototype; the port must
  be written and reviewed, not copied).
- "?" Whether `seed-data.js` needs a regen for Update 2 (no place-data
  change is expected, but it must be verified).
- "?" The `sw.js` cache version bump (decide at publish time from the
  changed bundles).
- "?" Whether the ERP has any anonymous flow that Change 1 (`isSignedIn()`
  requiring a real provider) would break (none is documented; the ERP
  regression test in §5 is the check).
- "?" The exact live `?v=` numbers after the publish (they are bumped
  at publish time; the plan lists the current ones).
