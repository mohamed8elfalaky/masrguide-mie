# Update 2 — real sign-in setup (Google, Firebase Auth)

The real sign-in code lives in the shared module `update2-preview/auth.js`
(`MGAuth`). It is OFF by default in the preview (flag `mg_auth_real` /
`?auth=real`). The stub sign-in is the only path while the flag is OFF.
When the flag is ON, the stub path is removed and sign-in is real Firebase
Auth (Google popup, redirect fallback, email/password).

## What is already DONE (owner, 2026-11-29)

1. **Google provider enabled** in the Firebase console (project
   `al-falaky-erp` → Authentication → Sign-in method → Google → Enabled).
2. **`github.io` authorized** as an authorized domain (same console page),
   so the hosted preview / Pages site can sign in with Google.

Nothing else on the Firebase side is done. No rules were published, no
project was created, no keys were added to any repo.

## What remains — in this exact order

### 1. Publish the Firestore rules (owner approval required)
Use the rules diff in `update2-preview-rules-diff.md` (branch root, B4),
applied to the deployed merged rules file, and publish the EXACT FULL
rules text in `update2-preview-rules-proposed.rules` (branch root, B4)
via Cloud Shell + the Rules API. Do NOT publish rules from a local file
and do NOT publish before the owner approves the diff.
Reason: the whole-site gate (signed-in only) and the anonymous-auth fix
(`sign_in_provider in ['password','google.com']`) are enforced by the
rules, not by the app. Without them, an anonymous or blocked account
could still read content even though the app refuses to sign it in.

### 2. Anonymous Auth console state (owner decision)
Decide in the Firebase console (Authentication → Sign-in method →
Anonymous) whether Anonymous stays OFF (recommended: OFF — the gate
requires email or Google only). If it is ON, the rules fix in step 1
still blocks anonymous reads, but the provider should be OFF so no
anonymous session is created at all.
Reason: the app never calls `signInAnonymously`, but a stray anonymous
session from another flow must not pass the gate.

### 3. Add the Firebase web config to the LIVE site only (never to the preview repo)
The live sites need `window.MG_FIREBASE_CONFIG` (apiKey, authDomain,
projectId, storageBucket, messagingSenderId, appId) — from the Firebase
console (Project settings → Your apps → Web app) — loaded via
`firebase-config.js` on the live sites. The preview NEVER gets a config
file and NEVER contains a key value: `auth.js` reads the config only
when the flag is ON, and if it is missing the sign-in fails with a clear
error and never falls back to the stub.
Reason: the config is not a secret, but it belongs to the live site only;
putting it in the preview repo would let anyone point a copy of the
preview at the project.

### 4. Turn the real-auth flag ON in the LIVE build only
In the live build (see the publish plan `update2-preview-publish-plan.md`,
section 3): remove the stub sign-in (test-account link, localStorage stub
session, `mg_preview_auth` flag / `?preview-auth=1` path), remove the
`[PREVIEW BUILD]` app.js deltas, and set the real-auth flag ON
(`mg_auth_real` / the live equivalent). The hosted preview keeps the flag
OFF and keeps the stub.
Reason: the flag is the single switch between the preview stub and the
real sign-in; turning it on live without removing the stub would leave a
bypass in the shipped code.

### 5. Test (owner, in order)
1. Sign in with Google as the owner (`mo.elfalaky7@gmail.com`) →
   admin (role `owner`); the admin site opens.
2. Sign in with Google as a non-admin account → signed in as a user,
   NOT an admin; the admin site refuses the account.
3. Block a test account in the admin Accounts list, then sign in with
   it → refused at sign-in ("this account is blocked").
4. Confirm no anonymous session can read content (sign out, try to open
   a trip link → the sign-in gate appears).
5. Confirm the stub login is gone from the live site (no test-account
   link, no `?preview-auth=1` path).

## How the admin check works (mirrors the live admin site)
`MGAuth.checkAdmin` mirrors `masrguide-admin` `app.js` `checkAdmin`
(line 766) + `allowlistCheck` (line 663) exactly:
- Owner: email (lowercased) === `mo.elfalaky7@gmail.com` OR UID ===
  `rKUGHi6NZpRoKDBTPqeZamu8uWF2` → role `owner`.
- Staff: a Firestore doc `mg_admins/{uid}` exists, its `email` field
  equals the Auth email, it is not `revoked`, and the email is verified
  → role from the doc (default `staff`), permissions from the doc.
- Anyone else (no `mg_admins` doc) → no role, not an admin.

## Files
- `update2-preview/auth.js` — the shared `MGAuth` module (B1 + B2).
- `update2-admin-preview/` — the admin preview; shows the real Google
  button only when the flag is ON, hides the stub form when ON.
- `update2-preview-rules-diff.md` + `update2-preview-rules-proposed.rules`
  — the rules (B4, file only, not published).
- `update2-preview-publish-plan.md` — the publish plan (B4).
