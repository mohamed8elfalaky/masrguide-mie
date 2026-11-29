# Update 2 — Firestore rules diff (E) — FILE ONLY, NOT PUBLISHED

**Status: DRAFT for the owner's approval. Nothing here has been published.
Do NOT publish these rules without the owner's explicit yes.**

Source: the deployed merged rules file
`~/workspace/masrguide-admin/rules/firestore-merged-20261128.rules`
(1,253 lines, 68,359 bytes), published 2026-11-28 05:31 as ruleset
`8f85e61c-d89d-46a8-8bcf-2db786094c9c`. Every "current" quote below is
copied verbatim from that file (line numbers given). The full proposed
rules text — this diff applied to that file — is
`update2-preview-rules-proposed.rules` in the same branch root.

Purpose: the whole-site sign-in gate (no guest browsing at all) + the
anonymous-auth fix + co-creator trip sharing + the `mg_users` account
rules the B3 upsert needs + the `mg_admins` list rule (Change 6). The
app's sign-in screen alone blocks nothing on the server; these rules are
the enforcement.

---

## Change 1 — NEW MasrGuide-only helper `isMgRealSignedIn()` (anonymous-auth fix, SCOPED)

**The shared `isSignedIn()` is UNCHANGED** (file line 31 stays
`return request.auth != null;`). Instead, a NEW MasrGuide-only helper
is added in the MasrGuide section (right after the section header,
before `isMgOwner()`):

**Proposed (new helper):**
```js
    // Real sign-in ONLY for MasrGuide: email/password or Google. An
    // anonymous session (sign_in_provider 'anonymous') is NOT a signed-in
    // user for any MasrGuide gate. The shared isSignedIn() is UNCHANGED
    // (the ERP keeps it) — this helper is MasrGuide-only.
    function isMgRealSignedIn() {
      return request.auth != null
        && request.auth.token.firebase.sign_in_provider in ['password', 'google.com'];
    }
```

Why: today `request.auth != null` is true for an anonymous user, so an
anonymous session passes every gate that calls `isSignedIn()` — including
the whole-site gate. Every MasrGuide call site (see below) now uses
`isMgRealSignedIn()` instead, so an anonymous user passes NOTHING in
MasrGuide.

**Scoping — every MasrGuide call site switches (27 sites):**
`isSignedIn()` is replaced by `isMgRealSignedIn()` at ALL 27 code call
sites in the MasrGuide section (file lines 756+): the helpers
`isMgOwner()`, `isAllowlisted()`, `isStaffWith()`, `isDeviceBlocked()`,
`hasValidSession()`, and the match rules for `mg_admins`, `mg_invites`,
`mg_subscriptions`, `mg_trips`, `mg_users`, `mg_audit`, `mg_devices`,
`mg_access_sessions`, `mg_code_uses` (plus `isAccountBlocked()` /
`mayReadContent()` in Change 2). The public-by-design rules with NO
sign-in check (`mg_settings` read, `mg_access_codes` get, `mg_invites`
get, `mg_ratings` / `mg_bookings` / `mg_ad_stats` create) are unchanged.

**ERP position — read this:** the ERP is NOT affected by this diff.
`isSignedIn()` and every ERP collection rule (file lines 1–755) are
byte-identical to the deployed rules — verified by diff (the ERP
section of the proposed file is identical to the deployed file). NO
ERP regression test is needed for THIS diff, so the publish plan's
ERP test step (section 5) does not apply to it. (If the shared
`isSignedIn()` is ever changed in a future diff, an ERP regression
test becomes REQUIRED before publishing — sign in to the ERP as the
owner and as an employee.)

## Change 2 — `mayReadContent()` gains `isMgRealSignedIn()` + `isAccountBlocked()`

**File lines 795–813** (current). `isDeviceBlocked()` (795), `accessMode()`
(800) and `hasValidSession()` (804) are UNCHANGED. `mayReadContent()`
(810–813) is:
```js
    function mayReadContent() {
      return !isDeviceBlocked()
        && (accessMode() == 'public' || accessMode() == null || hasValidSession());
    }
```

**Proposed** — add a new helper before `mayReadContent()`, then change it:
```js
    // A blocked account (mg_users doc) cannot read content. A missing doc =
    // not blocked, so existing accounts are not locked out. Both the
    // 'blocked' flag and the 'status' field are honoured (the B3 account
    // record uses 'status'; the earlier draft used 'blocked').
    function userDoc() {
      return get(/databases/$(database)/documents/mg_users/$(request.auth.uid));
    }
    function isAccountBlocked() {
      return isMgRealSignedIn()
        && exists(/databases/$(database)/documents/mg_users/$(request.auth.uid))
        && (userDoc().data.blocked == true || userDoc().data.status == 'blocked');
    }
    function mayReadContent() {
      return isMgRealSignedIn()
        && !isAccountBlocked()
        && !isDeviceBlocked()
        && (accessMode() == 'public' || accessMode() == null || hasValidSession());
    }
```

Why: today `mayReadContent()` does not require a signed-in user at all —
when the access mode is `public` (the default) anyone can read content.
Adding `isMgRealSignedIn()` makes the WHOLE site require sign-in (the Update 2
gate). Adding `!isAccountBlocked()` makes a blocked account unable to
read anything, even if it is signed in. The owner and staff keep their
existing bypasses (`mg_places` read is `mayReadContent() || isMgOwner()
|| isStaffWith('places','view')`, line 866–867 — unchanged).

---

## Change 3 — `mg_trips` read extends to co-creators + shared users

**File lines 963–970** (current):
```js
    match /mg_trips/{tripId} {
      allow read: if isMgOwner()
        || (isSignedIn() && request.auth.uid == resource.data.userId);
      allow create: if isSignedIn()
        && request.resource.data.userId == request.auth.uid;
      allow update, delete: if isMgOwner()
        || (isSignedIn() && request.auth.uid == resource.data.userId);
    }
```

**Proposed** (read only; create/update/delete unchanged):
```js
    match /mg_trips/{tripId} {
      allow read: if isMgOwner()
        || (isMgRealSignedIn() && request.auth.uid == resource.data.userId)
        || (isMgRealSignedIn() && request.auth.uid in resource.data.get('coCreatorUids', []))
        || (isMgRealSignedIn() && request.auth.uid in resource.data.get('sharedWith', []));
      allow create: if isMgRealSignedIn()
        && request.resource.data.userId == request.auth.uid;
      allow update, delete: if isMgOwner()
        || (isMgRealSignedIn() && request.auth.uid == resource.data.userId);
    }
```

Why: a co-creator and a user the trip was shared with must see the
identical trip (Update 2, item A). `resource.data.get('coCreatorUids', [])`
returns `[]` when the field is missing, so old trips (without those
fields) keep working — the read does not error on a missing field.

---

## Change 4 — `mg_users`: self-update for the B3 upsert; `blocked`/`status` owner-only

**File lines 974–986** (current):
```js
    match /mg_users/{uid} {
      allow get: if isMgOwner() || isStaffWith('users', 'view')
        || (isSignedIn() && request.auth.uid == uid);
      allow list: if isMgOwner() || isStaffWith('users', 'view');
      allow create: if isSignedIn() && request.auth.uid == uid
        && (!('role' in request.resource.data)
            || request.resource.data.role == 'user');
      allow update: if isMgOwner()
        || (isStaffWith('users', 'edit')
            && (!('role' in resource.data) || resource.data.role == 'user')
            && request.resource.data.role == 'user');
      allow delete: if isMgOwner() || isStaffWith('users', 'delete');
    }
```

**Problem the current text has:** a regular user CANNOT update their own
`mg_users` doc at all (the update rule allows only the owner or staff).
The B3 account upsert (`MGAuth.upsertAccount`, Firestore `mg_users/{uid}`)
updates `lastLoginAt` on every sign-in — it would fail with "Missing or
insufficient permissions". And a staff user with `users.edit` CAN change
the `blocked`/`status` fields (block/unblock accounts), which must be
owner-only.

**Proposed:**
```js
    match /mg_users/{uid} {
      allow get: if isMgOwner() || isStaffWith('users', 'view')
        || (isMgRealSignedIn() && request.auth.uid == uid);
      allow list: if isMgOwner() || isStaffWith('users', 'view');
      allow create: if isMgRealSignedIn() && request.auth.uid == uid
        && (!('role' in request.resource.data)
            || request.resource.data.role == 'user')
        && (!('status' in request.resource.data)
            || request.resource.data.status == 'active')
        && (!('blocked' in request.resource.data)
            || request.resource.data.blocked == false);
      allow update: if isMgOwner()
        || (isMgRealSignedIn() && request.auth.uid == uid
            && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['lastLoginAt', 'name', 'email']))
        || (isStaffWith('users', 'edit')
            && (!('role' in resource.data) || resource.data.role == 'user')
            && request.resource.data.role == 'user'
            && !request.resource.data.diff(resource.data).affectedKeys().hasAny(['blocked', 'status']));
      allow delete: if isMgOwner() || isStaffWith('users', 'delete');
    }
```

Why, in plain words:
- A user can create/update ONLY their own doc (`request.auth.uid == uid`).
- On create they cannot set `role` to anything but `user`, `status` to
  anything but `active`, or `blocked` to `true` — so a new account cannot
  grant itself a role or block itself.
- On update they can change ONLY `lastLoginAt`, `name`, `email` (the
  upsert's fields) — never `role`, `status`, or `blocked`.
- Staff with `users.edit` can edit a public user's doc but CANNOT touch
  `blocked` or `status` — only the owner can block/allow an account.
- The owner can read all docs and update `status` (block/allow).

---

## Change 5 — Google provider (console, not rules)

No rules change. In the Firebase console (project `al-falaky-erp` →
Authentication → Sign-in method):
1. **Google → Enabled. DONE by the owner (2026-11-29).**
2. Email/Password → already on, no change.
3. Authorized domains → `github.io` added. **DONE by the owner (2026-11-29).**
4. Anonymous → leave OFF (recommended). If it is ON, Change 1 still
   blocks anonymous reads, but the provider should be OFF so no anonymous
   session is created at all.

---

## Change 6 — `mg_admins`: an admin can read the admin list; invite self-claim FLAGGED

**File lines 824–844** (current, deployed, verbatim):
```js
    match /mg_admins/{uid} {
      allow get: if isMgOwner() || (isSignedIn() && request.auth.uid == uid);
      allow list: if isMgOwner();
      allow create: if isMgOwner()
        || (isSignedIn() && request.auth.token.email_verified == true
            && request.auth.uid == uid
            && request.resource.data.email == request.auth.token.email
            && request.resource.data.role == 'staff'
            && request.resource.data.revoked == false
            && request.resource.data.keys().hasOnly(['email', 'role', 'permissions', 'revoked', 'invitedBy', 'createdAt', 'inviteId'])
            && exists(/databases/$(database)/documents/mg_invites/$(request.resource.data.inviteId))
            && get(/databases/$(database)/documents/mg_invites/$(request.resource.data.inviteId)).data.email == request.auth.token.email
            && get(/databases/$(database)/documents/mg_invites/$(request.resource.data.inviteId)).data.used == false
            && get(/databases/$(database)/documents/mg_invites/$(request.resource.data.inviteId)).data.expiresAt > request.time.toMillis());
      allow update: if isMgOwner()
        && uid != 'rKUGHi6NZpRoKDBTPqeZamu8uWF2'
        && request.resource.data.role == 'staff'
        && request.resource.data.email == resource.data.email;
      allow delete: if isMgOwner()
        && uid != 'rKUGHi6NZpRoKDBTPqeZamu8uWF2';
    }
```

**Requirement check (owner's (1)):**
- **"A user cannot create/claim an admin doc for themselves" — NOT enforced as written. FLAGGED (see the open question below).** The `allow create` rule DOES let a signed-in, email-verified user create their OWN doc (`request.auth.uid == uid`) with role `'staff'` — but ONLY with a valid owner-created invite: the invite doc must exist, its `email` must equal the caller's email, `used == false`, and `expiresAt` must be in the future. This is the designed staff-join path (the header comment, line 725, says "staff claim create ONLY via a valid invite"). A bare Auth account with no invite gets NOTHING.
- **"Only the owner (or an admin with the appropriate permission) can create/update" — enforced for update; create has the invite exception (flagged).** `allow update` is owner-only (and never the owner doc, role must stay `'staff'`, email unchanged) — no staff member can update any `mg_admins` doc. There is NO `'admins'` permission module in the deployed rules (`isStaffWith` is used with ads, categories, pages, photos, places, ratings, reports, requests, services, settings, sponsored, translations, users — never `'admins'`), so no staff has an "appropriate permission" for this collection today; owner-only update is the stricter, safer reading and is left unchanged.
- **"An admin can read the admin list" — NOT enforced. This is the change.** `allow list: if isMgOwner();` — a staff admin CANNOT list `mg_admins`. Only the owner can.
- **"The owner has full access" — enforced, with one deliberate exception.** The owner can get/list/create/update/delete — except the owner CANNOT update or delete the owner doc itself (`uid != 'rKUGHi6NZpRoKDBTPqeZamu8uWF2'`), so the owner can never demote or delete themselves. That protection is kept.

**Proposed** — one line changes (`allow list`); everything else in this block is unchanged (the `isSignedIn()` → `isMgRealSignedIn()` switch in `get` and `create` is Change 1, already in the proposed file):
```js
    match /mg_admins/{uid} {
      allow get: if isMgOwner() || (isMgRealSignedIn() && request.auth.uid == uid);
      allow list: if isAllowlisted();
      allow create: if isMgOwner()
        || (isMgRealSignedIn() && request.auth.token.email_verified == true
            && request.auth.uid == uid
            && request.resource.data.email == request.auth.token.email
            && request.resource.data.role == 'staff'
            && request.resource.data.revoked == false
            && request.resource.data.keys().hasOnly(['email', 'role', 'permissions', 'revoked', 'invitedBy', 'createdAt', 'inviteId'])
            && exists(/databases/$(database)/documents/mg_invites/$(request.resource.data.inviteId))
            && get(/databases/$(database)/documents/mg_invites/$(request.resource.data.inviteId)).data.email == request.auth.token.email
            && get(/databases/$(database)/documents/mg_invites/$(request.resource.data.inviteId)).data.used == false
            && get(/databases/$(database)/documents/mg_invites/$(request.resource.data.inviteId)).data.expiresAt > request.time.toMillis());
      allow update: if isMgOwner()
        && uid != 'rKUGHi6NZpRoKDBTPqeZamu8uWF2'
        && request.resource.data.role == 'staff'
        && request.resource.data.email == resource.data.email;
      allow delete: if isMgOwner()
        && uid != 'rKUGHi6NZpRoKDBTPqeZamu8uWF2';
    }
```

Why `isAllowlisted()` for the list: it is the existing helper for "owner, or a staff doc with matching email, verified email, not revoked" (Change 1 makes it use `isMgRealSignedIn()`, so an anonymous session passes nothing). A staff admin can now read the admin list; a bare Auth account (no `mg_admins` doc) still gets nothing. `get` stays owner-or-self (the admin check needs to read its own doc).

**⚠️ OPEN QUESTION — invite-based self-claim (owner decision, NOT decided here):**
The deployed `allow create` rule (quoted verbatim above) DOES allow a user to create their own `mg_admins` doc, provided they hold a valid owner-created invite (role `'staff'`, invite unused and unexpired, email matches). That conflicts with the strict wording "a user cannot create/claim an admin doc for themselves". Two options, owner to choose:
- **(a) KEEP the invite self-claim** — it is the designed staff-onboarding path: the owner creates the invite, the invitee claims it; without it, the owner must create every staff doc by hand and the invite flow in the admin app stops working. The `create` rule stays exactly as proposed above.
- **(b) REMOVE it** — `allow create: if isMgOwner();` only. Then no user can claim an admin doc at all, even with an invite; the owner creates every `mg_admins` doc. Staff onboarding becomes owner-only (manual).
No change to `create` is made in this diff until the owner chooses. If (b) is chosen, the proposed file must be updated to `allow create: if isMgOwner();` and the `mg_invites` claim flow becomes owner-only.

---

## Unchanged (cited so the owner can verify nothing else moved)

- `isSignedIn()` (line 31): UNCHANGED — `return request.auth != null;` (the ERP keeps it); the provider check lives in the new MasrGuide-only `isMgRealSignedIn()` (Change 1).
- `mg_settings` read (lines 898–899): `allow read: if true;` — the
  sign-in screen needs the access mode. No change.
- `mg_access_codes` get (lines 1034–1035): `allow get: if true;` — the
  doc id is the SHA-256 of the code. No change.
- `mg_places` read (lines 866–867): `allow read: if mayReadContent()
  || isMgOwner() || isStaffWith('places', 'view');` — no change (it
  inherits the new gate through `mayReadContent()`).
- `isMgOwner()` (lines 758–763), `staffDoc()` (766), `isAllowlisted()`
  (771), `isStaffWith()` (779), `isDeviceBlocked()` (795),
  `accessMode()` (800), `hasValidSession()` (804) — no change.
- The admin identification itself (owner by UID + email + verified, staff
  by `mg_admins` doc) is unchanged; the app's `checkAdmin` mirrors it.

---

## How to publish (owner approval required — NOT done here)

1. The owner approves this diff.
2. Publish `update2-preview-rules-proposed.rules` (the full rules text,
   this diff applied) via Cloud Shell + the Rules API
   (the same method used for ruleset `8f85e61c` on 2026-11-28).
   NEVER deploy rules from a local file by hand.
3. Test with the Rules Playground + a live sign-in (see the publish
   plan, section 5).
4. Rollback: republish the previous ruleset
   `8f85e61c-d89d-46a8-8bcf-2db786094c9c` from the merged file
   `firestore-merged-20261128.rules` via the same Cloud Shell + Rules API
   path.
