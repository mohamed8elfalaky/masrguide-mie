# MasrGuide admin preview (Update 2, Preview 4 — corrected)

A SEPARATE admin preview in its own folder (`update2-admin-preview/`,
hosted at `/update2-admin-preview/`). It matches the look and structure
of the live `masrguide-admin` site (dark sidebar, topbar, cards, tables,
badges) but is MOCK/LOCAL ONLY:

- Stub admin sign-in only (localStorage session `mg_auth_stub_session`
  via the shared `MGAuth` module in `../update2-preview/auth.js`, no
  Firebase, no real admin account). The admin ROLE is decided by
  `MGAuth.checkAdmin`, which mirrors the live `masrguide-admin` repo
  exactly (owner by email/UID, staff by an `mg_admins/{uid}` doc): the
  stub admin (`admin@masrguide.preview`) has a mock `mg_admins` doc with
  role `admin`, the owner email is recognised, and any other email is
  refused as not-an-admin. The old session key `mg_admin_preview_session`
  is no longer used.
- Accounts list (5 mock accounts) with role badges (user/company/admin)
- Accounts list (5 mock accounts) with role badges (user/company/admin)
  and block/allow toggles persisted in localStorage (`admin_preview_v1`).
  PLUS upserted accounts (B3): every sign-in — from the user app preview
  or from this page — is recorded by `MGAuth.upsertAccount` into the local
  store `mg_accounts_v1` as `{uid, name, email, role, status, createdAt,
  lastLoginAt}` (role defaults to `user`, status to `active`; `createdAt`
  is set once, `lastLoginAt` on every sign-in; role/status are never
  overwritten by a later sign-in). Upserted accounts appear in this list
  with a "مسجَّل • Registered" badge, a last-login date, and working
  block/allow (which flips `status` in `mg_accounts_v1`). Real Firestore
  collection: `mg_users` (same document shape; the rules are in
  `update2-preview-rules-diff.md`, file only, not published).
- Saved-trips list: reads the same-origin localStorage `mg_trips_v1`
  (the user app preview at `/update2-preview/` shares the origin, so it
  shows the trips created there); falls back to mock saved trips when
  there are none. The admin sees the LIST only — not trip content, and
  trip creation needs no approval.
- Local analytics: counts read from `mg_analytics_v1` (written by the
  user app preview), nothing sent anywhere.

No Firebase, no network calls, no service worker. Nothing here touches
the real admin site. The user app preview (`update2-preview/`) keeps NO
admin entry points.
