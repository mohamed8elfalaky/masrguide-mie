# MasrGuide admin preview (Update 2, Preview 4 — corrected)

A SEPARATE admin preview in its own folder (`update2-admin-preview/`,
hosted at `/update2-admin-preview/`). It matches the look and structure
of the live `masrguide-admin` site (dark sidebar, topbar, cards, tables,
badges) but is MOCK/LOCAL ONLY:

- Stub admin sign-in only (localStorage session `mg_admin_preview_session`,
  no Firebase, no real admin account).
- Accounts list (5 mock accounts) with role badges (user/company/admin)
  and block/allow toggles persisted in localStorage (`admin_preview_v1`).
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
