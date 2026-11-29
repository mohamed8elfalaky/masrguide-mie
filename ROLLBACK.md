# Update 2 — rollback

**Status: BUNDLE ONLY (Step 1). Nothing here has been published live.**
This document lists the exact revert steps if the Update 2 live publish
(Step 2+, after the owner approves each push) ever needs to be undone.
If only this bundle needs to be discarded (before any live push), just
delete the `publish-update2` branch in `masrguide-mie` — nothing live
was touched by building it.

## Previous heads (revert targets)

- `masrguide` (public site): **`f1090283`** — "Card photos
  (owner-approved): safari -> Wadi El Gemal, sports -> Big Brother Island
  diver; data-v2.js?v=3.5, SW cache v2-13" (2026-11-28T22:50:12Z).
- `masrguide-admin`: **`750c49a7`** — "Update README to enhance security
  by omitting email".
- Firestore rules to restore: ruleset
  **`8f85e61c-d89d-46a8-8bcf-2db786094c9c`**, from the merged file
  `firestore-merged-20261128.rules` (1,253 lines). Do NOT restore rules
  from any other file.

## Exact revert procedure (after a live publish)

1. `masrguide`: `git revert` the Update 2 publish commit (or reset the
   branch to the previous head). Redeploy GitHub Pages from the previous
   commit **`f1090283`** (card photos).
2. `masrguide-admin`: `git revert` the Update 2 publish commit (or reset
   the branch to the previous head). Redeploy GitHub Pages from the
   previous commit **`750c49a7`** (README security).
3. Restore the OLD rules: republish ruleset
   **`8f85e61c-d89d-46a8-8bcf-2db786094c9c`** via Cloud Shell + the Rules
   API, from the merged file `firestore-merged-20261128.rules`
   (1,253 lines). Do NOT restore rules from any other file.
4. Confirm the rollback with the test list below (all must pass).

## Test list to run after a rollback (each with a pass criterion)

1. **Chatbot button unchanged.** Pass: measured 56×56 px, bottom-left
   (x=18), on every page including `#/planner`; the `.bot-fab` CSS is
   byte-identical to the pre-publish version.
2. **Sign-in gate — whole site blocked unless signed in.** Pass: a
   signed-out visitor sees the sign-in screen on every route, including
   a shared trip link (`#/trip-shared/...`); signing in with email or
   Google opens the app. (After a rollback to `f1090283`/`750c49a7`
   the gate is the pre-Update-2 behaviour; confirm the site loads as
   it did before Update 2.)
3. **Anonymous denied.** Pass: an anonymous session (created in the
   Rules Playground / a test) cannot read `mg_places` or any content
   (permission denied); the app never creates an anonymous session.
4. **Admin block/allow.** Pass: block a test account in the admin
   Accounts list → that account cannot read content (permission denied
   on the next read); allow it → reads succeed again. (After a rollback
   the Accounts list is the pre-Update-2 admin; confirm the admin loads.)
5. **Trip reopen.** Pass: a created trip reopens identically from
   `#/trips` (same days, stops, meals, services); a co-creator opening
   the shared link sees the identical trip.
6. **Account upsert.** Pass: sign in as a new test user → the account
   appears in the admin Accounts list with role `user` and status
   `active`, with a last-login time.
7. **ERP regression.** Pass: sign in to the ERP as the owner and as an
   employee; the ERP dashboard loads and the employee's permitted
   actions work.
8. **Getting-there + meals.** Pass: a place page shows the getting-there
   answer; a 3-day trip shows breakfast/lunch/dinner with no repeated
   brand on consecutive meals.

## What this bundle contains (for the revert)

- `masrguide/` — the Update 2 public-site files (index.html, app.js,
  auth.js, styles.css, get-there.js, restaurants.js, towns.js, sw.js).
- `masrguide-admin/` — the ported admin files (app.js, index.html,
  styles.css).
- `rules/update2-preview-rules-proposed.rules` — the proposed rules text
  (NOT published; the owner publishes it himself in the console).
- `MANIFEST.md` — the file list with sizes and SHA-256, plus the test
  results for this bundle.
