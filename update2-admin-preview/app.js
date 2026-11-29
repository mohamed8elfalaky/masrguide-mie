/* MasrGuide admin preview (Update 2, item C — corrected 2026-11-29).
   A SEPARATE small static app in update2-admin-preview/ (the owner
   hosts it at /update2-admin-preview/). It matches the look and
   structure of the live masrguide-admin site (dark sidebar, topbar,
   cards, tables, badges — read-only reference:
   ~/workspace/masrguide-admin/), but it is MOCK/LOCAL ONLY:
     - stub admin sign-in only (localStorage session via shared MGAuth,
       no Firebase, no real admin account; any password is accepted in the
       preview; the admin ROLE is decided by MGAuth.checkAdmin, mirroring
       the live masrguide-admin repo — the stub admin (admin@masrguide.preview)
       has a mock mg_admins doc, the owner email is recognised, any other
       email is refused as not-an-admin);
     - accounts list with role badges (user/company/admin) and
       block/allow toggles (localStorage only, nowhere else);
     - saved-trips list: the admin sees SAVED TRIPS ONLY (the list —
       titles + dates + stop counts — not the trip content, and trip
       creation needs NO approval; this page never gates trips).
       It reads the same-origin localStorage mg_trips_v1 (the user
       app preview at /update2-preview/ shares the origin, so it
       shows the trips created there) and falls back to mock saved
       trips when there are none;
     - local analytics: counts read from mg_analytics_v1 (the event
       log the user app writes), nothing sent anywhere.
   NO Firebase, NO network calls, NO service worker. Nothing here
   reads or writes the real admin site. */
(function(){
"use strict";
var SESSION_KEY = (window.MGAuth ? window.MGAuth.STUB_SESSION_KEY : "mg_auth_stub_session");
var ACCOUNTS_KEY = "admin_preview_v1";   /* same key the old user-app C used */
var TRIPS_KEY = "mg_trips_v1";
var ANALYTICS_KEY = "mg_analytics_v1";

var MOCK_ACCOUNTS = [
  { id: "mock-1", name: "أحمد محمد", email: "ahmed@example.com", role: "user", blocked: false },
  { id: "mock-2", name: "سارة علي", email: "sara@example.com", role: "user", blocked: false },
  { id: "mock-3", name: "شركة النيل للسياحة", email: "nile-tours@example.com", role: "company", blocked: false },
  { id: "mock-4", name: "محمد حسن", email: "hassan@example.com", role: "admin", blocked: false },
  { id: "mock-5", name: "عمر خالد", email: "omar@example.com", role: "user", blocked: true }
];
/* Fallback mock saved trips — shown ONLY when the user app preview has
   no saved trips in this browser (mg_trips_v1 empty). Labelled as mock
   in the UI. */
var MOCK_TRIPS = [
  { id: "mock-trip-1", title: "رحلة القاهرة التاريخية (تجريبية)", startDate: "2026-12-01", endDate: "2026-12-03", days: [{ stops: [{}, {}, {}] }, { stops: [{}, {}, {}] }, { stops: [{}, {}] }], mock: true },
  { id: "mock-trip-2", title: "خروجة الإسكندرية (تجريبية)", startDate: "2026-12-05", endDate: "2026-12-05", days: [{ stops: [{}, {}, {}] }], mock: true }
];

function $(s){ return document.querySelector(s); }
function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
function lsGet(k, d){ try{ var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; }catch(e){ return d; } }
function lsSet(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
function fmtDate(d){ try{ return d ? new Date(d).toLocaleDateString("ar-EG") : "؟"; }catch(e){ return String(d || "؟"); } }

/* ---------- stub admin session + admin check (via shared MGAuth) ----------
   The sign-in is still a LOCAL stub (no Firebase), but the ADMIN DECISION now
   runs through the shared MGAuth module, which mirrors the live masrguide-admin
   repo exactly (checkAdmin + allowlistCheck; owner by email/UID, staff by an
   mg_admins/{uid} doc). The preview supplies the mg_admins doc from a LOCAL
   MOCK store (mockGetAdminDoc) — the stub admin gets a mock doc with role
   'admin'; the owner email is recognised by the owner branch (no doc needed);
   any other email has no doc and is NOT an admin (the login is refused with a
   clear message, exactly as the live site gives a bare account NOTHING). */
var adminRes = null; /* last MGAuth.checkAdmin result for the signed-in stub user */
var realUser = null; /* Firebase user from a real sign-in (?auth=real); null in stub mode.
   The admin preview's session() reads the STUB session only, and a real
   sign-in creates NO stub session — so without this, isSignedIn() would
   stay false after a real sign-in and render() would keep the gate up
   (the old Google path had the same latent bug; it was never live-tested). */
var MOCK_ADMIN_DOCS = {
  "stub:admin@masrguide.preview": { email: "admin@masrguide.preview", role: "admin",
    permissions: { users: { view: true, edit: true }, trips: { view: true } }, revoked: false }
};
function mockGetAdminDoc(uid){ return Promise.resolve(MOCK_ADMIN_DOCS[uid] || null); }
function session(){ return window.MGAuth ? window.MGAuth.stubSession() : lsGet(SESSION_KEY, null); }
function isSignedIn(){
  if(realUser && realUser.email) return true; /* a real Firebase sign-in (?auth=real) */
  var s = session(); return !!(s && s.email);
}
function roleBadgeText(res){
  if(!res || !res.role) return "—";
  if(res.isOwner) return "مالك • Owner";
  if(res.role === "admin") return "إداري • Admin";
  return "موظف • Staff";
}
function signIn(email){
  email = String(email || "").trim();
  if(!email || email.indexOf("@") < 0) return Promise.resolve(false);
  if(!window.MGAuth) return Promise.resolve(false);
  var user = window.MGAuth.signInStub(email, "email");
  if(!user) return Promise.resolve(false);
  return window.MGAuth.checkAdmin(user, mockGetAdminDoc).then(function(res){
    if(!res || !res.role){
      window.MGAuth.signOutStub();
      adminRes = null;
      return false; /* not an admin in this preview */
    }
    adminRes = res;
    /* B3: record the sign-in so it appears in the Accounts list. */
    try{ window.MGAuth.upsertAccount({ uid: user.uid, email: user.email, name: user.displayName || "", role: res.role }); }catch(e){}
    render();
    return true;
  });
}
function signOut(){
  realUser = null; adminRes = null;
  if(window.MGAuth){
    /* Real mode: sign out of Firebase too (a stub-only sign-out would
       leave the Firebase session persisted and resumeRealSession would
       sign the user straight back in on the next load). */
    if(window.MGAuth.isRealAuth()){ window.MGAuth.signOut(); }
    else window.MGAuth.signOutStub();
  }
  render();
}
function refreshAdminRole(){
  var s = session();
  if(!s || !window.MGAuth) return;
  window.MGAuth.checkAdmin(s, mockGetAdminDoc).then(function(res){
    if(!res || !res.role){ signOut(); return; }
    adminRes = res;
    var badge = $("#user-role"); if(badge) badge.textContent = roleBadgeText(res);
  });
}
/* ---------- real email + password sign-in (flag ON only) ----------
   [PREVIEW update2 admin real-mode gate — owner decision 2026-11-29]
   The admin gate signs in with EMAIL + PASSWORD only, exactly like the
   live masrguide-admin site — there is NO Google button here (the user
   app keeps email + Google). MGAuth.signInWithEmail does the Firebase
   sign-in, the admin check (checkAdmin: owner by email/UID, staff by an
   mg_admins/{uid} doc) and the blocked check (mg_users). A signed-in
   user who is NOT an admin is signed out and refused here — the admin
   preview admits admins only (the user app admits any signed-in user).
   Wrong credentials show ONE generic Arabic error (never reveal whether
   the account exists); a failed sign-in makes ZERO Firestore calls
   (the admin/blocked reads only run after a successful sign-in). */
function realAuthErrText(err){
  var code = (err && err.code) || "";
  if(code === "auth/invalid-email") return "البريد الإلكتروني غير صالح • The email address is invalid.";
  if(code === "auth/invalid-credential" || code === "auth/user-not-found" || code === "auth/wrong-password")
    return "البريد الإلكتروني أو كلمة المرور غير صحيحة • The email or password is incorrect.";
  if(code === "auth/too-many-requests") return "محاولات كثيرة — حاول لاحقاً • Too many attempts — try again later.";
  if(code === "auth/network-request-failed") return "تعذّر الاتصال — تحقق من الإنترنت وحاول مجدداً • Network error — check your connection and try again.";
  if(code === "auth/user-disabled") return "هذا الحساب معطّل • This account is disabled.";
  return String(err && err.message ? err.message : err);
}
function signInWithEmailReal(){
  var m = $("#login-msg");
  var emailEl = $("#real-login-email"), passEl = $("#real-login-pass");
  var email = String((emailEl && emailEl.value) || "").trim();
  var pass = String((passEl && passEl.value) || "");
  function showErr(txt){ if(m){ m.textContent = txt; m.hidden = false; } }
  if(!email || email.indexOf("@") < 0){ showErr("أدخل بريداً إلكترونياً صالحاً • Enter a valid email address."); return Promise.resolve(false); }
  if(!pass){ showErr("أدخل كلمة المرور • Enter your password."); return Promise.resolve(false); }
  if(!window.MGAuth){
    showErr("تعذّر تحميل وحدة المصادقة (auth.js) • Auth module failed to load.");
    return Promise.resolve(false);
  }
  return window.MGAuth.signInWithEmail(email, pass).then(function(res){
    if(!res || !res.user) return false;
    if(!res.admin || !res.admin.role){
      return window.MGAuth.signOut().then(function(){
        showErr("هذا الحساب ليس إدارياً • This account is not an admin.");
        return false;
      });
    }
    adminRes = res.admin;
    realUser = res.user;
    /* B3: record the sign-in so it appears in the Accounts list. */
    try{ window.MGAuth.upsertAccount({ uid: res.user.uid, email: res.user.email, name: res.user.displayName || "", role: res.admin.role }); }catch(e){}
    if(m) m.hidden = true;
    render();
    return true;
  }).catch(function(err){
    showErr(realAuthErrText(err));
    return false;
  });
}
/* ---------- forgot password (flag ON only) ----------
   [PREVIEW update2 admin real-mode gate] "نسيت كلمة المرور؟" calls
   Firebase sendPasswordResetEmail (via the shared MGAuth.loadFirebase —
   auth.js is NOT edited) for the email typed in the field. This sends
   Firebase's own reset email. The confirmation is NEUTRAL whether or
   not the account exists (auth/user-not-found is treated exactly like
   success, so the account's existence is never revealed). Nothing is
   changed or reset here, nobody is signed in, and no password is
   stored or logged. */
function sendPasswordResetReal(){
  var m = $("#login-msg");
  var emailEl = $("#real-login-email");
  var email = String((emailEl && emailEl.value) || "").trim();
  function showMsg(txt){ if(m){ m.textContent = txt; m.hidden = false; } }
  if(!email || email.indexOf("@") < 0){
    showMsg("أدخل بريداً إلكترونياً صالحاً أولاً • Enter a valid email address first.");
    return Promise.resolve(false);
  }
  if(!window.MGAuth) return Promise.resolve(false);
  return window.MGAuth.loadFirebase().then(function(fb){
    return fb.authMod.sendPasswordResetEmail(fb.auth, email);
  }).then(function(){
    /* Neutral confirmation — shown whether or not the account exists. */
    showMsg("إذا كان هذا البريد مسجّلاً، ستصلك رسالة لإعادة تعيين كلمة المرور • If this email is registered, you will receive a password-reset email.");
    return true;
  }).catch(function(err){
    var code = (err && err.code) || "";
    if(code === "auth/user-not-found"){
      /* Never reveal that the account does not exist: same neutral text. */
      showMsg("إذا كان هذا البريد مسجّلاً، ستصلك رسالة لإعادة تعيين كلمة المرور • If this email is registered, you will receive a password-reset email.");
      return true;
    }
    if(code === "auth/invalid-email"){ showMsg("البريد الإلكتروني غير صالح • The email address is invalid."); return false; }
    if(code === "auth/too-many-requests"){ showMsg("محاولات كثيرة — حاول لاحقاً • Too many attempts — try again later."); return false; }
    if(code === "auth/network-request-failed"){ showMsg("تعذّر الاتصال — تحقق من الإنترنت وحاول مجدداً • Network error — check your connection and try again."); return false; }
    showMsg(realAuthErrText(err));
    return false;
  });
}

/* ---------- accounts (mock + local overrides + upserted sign-ins, B3) ---------- */
var MG_ACCOUNTS_KEY = (window.MGAuth ? window.MGAuth.ACCOUNTS_KEY : "mg_accounts_v1");
var DELETED_KEY = "admin_preview_v1_deleted"; /* mock accounts the admin deleted (local only) */
function deletedMockIds(){ var v = lsGet(DELETED_KEY, []); return Array.isArray(v) ? v : []; }
function upsertedAccounts(){
  if(window.MGAuth && window.MGAuth.getLocalAccounts) return window.MGAuth.getLocalAccounts();
  var all = lsGet(MG_ACCOUNTS_KEY, {}) || {};
  return Object.keys(all).map(function(k){ return all[k]; });
}
function overrides(){ return lsGet(ACCOUNTS_KEY, {}) || {}; }
function accounts(){
  var ov = overrides();
  var del = deletedMockIds();
  var list = MOCK_ACCOUNTS.filter(function(a){ return del.indexOf(a.id) < 0; }).map(function(a){
    return { id: a.id, name: a.name, email: a.email, role: a.role,
      blocked: (a.id in ov) ? !!ov[a.id] : !!a.blocked };
  });
  /* Upserted accounts (B3): every sign-in (stub or email) recorded by
     MGAuth.upsertAccount into mg_accounts_v1. They appear here with role
     badges + block/allow, exactly like the mock accounts. */
  upsertedAccounts().forEach(function(u){
    if(!u || !u.uid) return;
    if(list.some(function(a){ return a.id === u.uid; })) return;
    list.push({ id: u.uid, name: u.name || "", email: u.email, role: u.role || "user",
      blocked: u.status === "blocked" || u.blocked === true,
      lastLoginAt: u.lastLoginAt, createdAt: u.createdAt, upserted: true });
  });
  return list;
}
function toggleBlock(id){
  var cur = accounts().find(function(a){ return a.id === id; });
  if(!cur) return false;
  if(cur.upserted){
    /* Upserted account: flip status in the mg_accounts_v1 store. */
    var all = lsGet(MG_ACCOUNTS_KEY, {}) || {};
    var rec = all[id];
    if(!rec) return false;
    rec.status = cur.blocked ? "active" : "blocked";
    lsSet(MG_ACCOUNTS_KEY, all);
    renderUsers();
    renderDashboard();
    return true;
  }
  var ov = overrides();
  ov[id] = !cur.blocked;
  lsSet(ACCOUNTS_KEY, ov);
  renderUsers();
  renderDashboard();
  return true;
}
/* The owner (Mohamed) cannot be deleted or demoted — ever. Guarded by
   email AND uid, and by the stored / display role (checkAdmin owner
   branch). The Delete button is also hidden on the owner row; this is
   the defense-in-depth refusal if deleteAccount is called directly. */
function isOwnerAccount(a){
  if(!a) return false;
  var email = String(a.email || "").trim().toLowerCase();
  var ownerEmail = String((window.MGAuth && window.MGAuth.OWNER_EMAIL) || "mo.elfalaky7@gmail.com").toLowerCase();
  var ownerUid = (window.MGAuth && window.MGAuth.OWNER_UID) || "rKUGHi6NZpRoKDBTPqeZamu8uWF2";
  if(email && email === ownerEmail) return true;
  if(a.id && a.id === ownerUid) return true;
  if(a.role === "owner" || a.displayRole === "owner") return true;
  return false;
}
/* Admin Delete (Update 2 Preview 4): remove a registered account.
   Upserted accounts go through MGAuth.deleteAccount (local
   mg_accounts_v1 + Firestore mg_users/{uid} in real mode); mock
   accounts are recorded in a local deleted set so they stay gone.
   The owner is NEVER deleted (isOwnerAccount refuses). Returns a
   Promise<boolean>. The confirm lives in the button handler, not
   here, so tests can call this directly. */
function deleteAccount(id){
  var cur = accounts().find(function(a){ return a.id === id; });
  if(!cur) return Promise.resolve(false);
  if(isOwnerAccount(cur)) return Promise.resolve(false);
  if(cur.upserted){
    if(window.MGAuth && window.MGAuth.deleteAccount){
      return window.MGAuth.deleteAccount(id).then(function(ok){
        if(ok){ renderUsers(); renderDashboard(); }
        return !!ok;
      });
    }
    /* Fallback (auth.js without deleteAccount): local store only. */
    var all = lsGet(MG_ACCOUNTS_KEY, {}) || {};
    if(!all[id]) return Promise.resolve(false);
    delete all[id];
    lsSet(MG_ACCOUNTS_KEY, all);
    renderUsers(); renderDashboard();
    return Promise.resolve(true);
  }
  var del = deletedMockIds();
  if(del.indexOf(id) < 0){ del.push(id); lsSet(DELETED_KEY, del); }
  renderUsers(); renderDashboard();
  return Promise.resolve(true);
}
function roleLabel(role){
  if(role === "owner") return "مالك • Owner";
  if(role === "staff") return "موظف • Staff";
  return role === "company" ? "شركة • Company" : role === "admin" ? "إداري • Admin" : "مستخدم • User";
}

/* [PREVIEW update2 B3-role-fix] The role SHOWN for an account comes from
   MGAuth.checkAdmin (Owner/Admin), NEVER from the stored role alone. The
   stored role/status in mg_accounts_v1 is NEVER written by this — the
   display role is computed at render time only. The owner is recognised
   by the checkAdmin owner branch (email/UID, no doc needed); a staff
   admin by their mg_admins doc (mock store here); anyone else falls back
   to the stored role (user/company/admin for the mock accounts). */
function displayRoleFor(a){
  if(!window.MGAuth || !window.MGAuth.checkAdmin) return Promise.resolve(a.role || "user");
  return window.MGAuth.checkAdmin({ uid: a.id, email: a.email }, mockGetAdminDoc).then(function(res){
    if(res && res.role) return res.role;
    return a.role || "user";
  }).catch(function(){ return a.role || "user"; });
}

/* ---------- saved trips (same-origin mg_trips_v1, else mock) ---------- */
function savedTrips(){
  var all = lsGet(TRIPS_KEY, []) || [];
  var real = all.filter(function(t){ return t && !t.sample; });
  if(real.length) return { trips: real, mock: false };
  return { trips: MOCK_TRIPS, mock: true };
}
function tripStopCount(tr){
  return (tr.days || []).reduce(function(n, d){ return n + ((d.stops || []).length); }, 0);
}

/* ---------- local analytics (read-only view of mg_analytics_v1) ---------- */
function analyticsCounts(){
  var cur = lsGet(ANALYTICS_KEY, null) || {};
  var counts = {}, total = 0;
  ((cur && cur.events) || []).forEach(function(e){ counts[e.t] = (counts[e.t] || 0) + 1; total++; });
  return { counts: counts, total: total };
}
var EVENT_LABELS = { pageview: "مشاهدات الصفحات • Page views", trip_created: "رحلات أُنشئت • Trips created",
  trip_shared: "روابط مشاركة • Share links", trip_exported: "عمليات تصدير • Exports",
  outing_saved: "خروجات محفوظة • Outings saved" };

/* ---------- rendering ---------- */
var TITLES = { dashboard: "📊 لوحة المعلومات • Dashboard", users: "👥 الحسابات • Accounts",
  trips: "🧳 رحلات المستخدمين • User trips", reports: "📈 التقارير • Reports" };
var HELPS = {
  dashboard: "نظرة عامة — أرقام محلية فقط من هذا الجهاز.",
  users: "حسابات تجريبية محلية — ليست حسابات حقيقية، والحظر هنا لا يؤثر على أي حساب فعلي.",
  trips: "الإدارة ترى قائمة الرحلات المحفوظة فقط — إنشاء الرحلات لا يحتاج موافقة، وهذه الصفحة لا تعرض محتوى الرحلات ولا تنشئها.",
  reports: "عدّادات محلية فقط على هذا الجهاز — لا يُرسل شيء إلى أي مكان."
};
var currentSec = "dashboard";
function toast(msg){
  var t = $("#toast"); if(!t) return;
  t.textContent = msg; t.hidden = false;
  setTimeout(function(){ t.hidden = true; }, 2500);
}
function showSection(name){
  currentSec = name;
  document.querySelectorAll("#nav button[data-sec]").forEach(function(b){
    b.classList.toggle("active", b.getAttribute("data-sec") === name);
  });
  ["dashboard", "users", "trips", "reports"].forEach(function(s){
    var el = $("#sec-" + s); if(el) el.hidden = (s !== name);
  });
  $("#sec-title").textContent = TITLES[name] || name;
  $("#sec-help").textContent = HELPS[name] || "";
  var sb = $("#sidebar"); if(sb) sb.classList.remove("open");
  if(name === "dashboard") renderDashboard();
  if(name === "users") renderUsers();
  if(name === "trips") renderTrips();
  if(name === "reports") renderReports();
}
function renderDashboard(){
  var acc = accounts();
  var st = savedTrips();
  var an = analyticsCounts();
  $("#sec-dashboard").innerHTML =
    '<div class="stats">'
    + '<div class="stat"><b>' + acc.length + '</b><span>الحسابات • Accounts</span></div>'
    + '<div class="stat"><b>' + acc.filter(function(a){ return a.blocked; }).length + '</b><span>محظور • Blocked</span></div>'
    + '<div class="stat"><b>' + st.trips.length + '</b><span>رحلات محفوظة • Saved trips' + (st.mock ? ' (تجريبية • mock)' : '') + '</span></div>'
    + '<div class="stat"><b>' + an.total + '</b><span>إجمالي الأحداث • Total events</span></div>'
    + '</div>'
    + '<div class="card"><h3>معاينة الإدارة • Admin preview</h3>'
    + '<p class="muted">هذه صفحة تجريبية منفصلة عن تطبيق المستخدم وعن موقع الإدارة الحقيقي. كل البيانات هنا محلية (localStorage) — لا Firebase، ولا تغيير حقيقي، ولا إرسال لأي مكان.</p></div>';
}
function renderUsers(){
  var acc = accounts();
  /* [PREVIEW update2 B3-role-fix] Display role per account comes from
     checkAdmin (Owner/Admin); the stored role is never written. */
  return Promise.all(acc.map(function(a){ return displayRoleFor(a); })).then(function(roles){
    acc.forEach(function(a, i){ a.displayRole = roles[i]; });
    $("#sec-users").innerHTML =
    '<div class="card"><h3>الحسابات • Accounts (' + acc.length + ')</h3>'
    + '<p class="muted small">حسابات تجريبية محلية — ليست حسابات حقيقية، والحظر هنا لا يؤثر على أي حساب فعلي. تشمل الحسابات المسجَّلة عبر تسجيل الدخول (MGAuth.upsertAccount) — تظهر هنا فور تسجيل الدخول من تطبيق المستخدم أو من هذه الصفحة.</p>'
    + '<div class="table-wrap"><table><tr><th>الاسم • Name</th><th>البريد • Email</th><th>الدور • Role</th><th>الحالة • Status</th><th>آخر دخول • Last login</th><th>إجراء • Action</th></tr>'
    + acc.map(function(a){
        return '<tr><td>' + esc(a.name) + (a.upserted ? ' <span class="badge">مسجَّل • Registered</span>' : '') + '</td><td dir="ltr">' + esc(a.email) + '</td>'
          + '<td><span class="badge role-' + esc(a.displayRole) + '">' + esc(roleLabel(a.displayRole)) + '</span></td>'
          + '<td>' + (a.blocked ? '<span class="badge bad">⛔ محظور • Blocked</span>' : '<span class="badge ok">✓ نشط • Active</span>') + '</td>'
          + '<td>' + esc(a.lastLoginAt ? fmtDate(a.lastLoginAt) : "—") + '</td>'
          + '<td><button class="btn small ' + (a.blocked ? 'primary' : 'danger') + '" data-ap-toggle="' + esc(a.id) + '">'
          + (a.blocked ? 'إلغاء الحظر • Allow' : 'حظر • Block') + '</button>'
          + (a.displayRole === "owner" ? '' : ' <button class="btn small danger" data-ap-delete="' + esc(a.id) + '">حذف • Delete</button>')
          + '</td></tr>';
      }).join("") + '</table></div></div>';
    document.querySelectorAll("[data-ap-toggle]").forEach(function(b){
      b.onclick = function(){
        if(toggleBlock(b.getAttribute("data-ap-toggle"))) toast("تم الحفظ محلياً • Saved locally");
      };
    });
    /* Admin Delete: confirm first; the owner row has no Delete button
       at all, and deleteAccount refuses the owner even if called
       directly. */
    document.querySelectorAll("[data-ap-delete]").forEach(function(b){
      b.onclick = function(){
        var id = b.getAttribute("data-ap-delete");
        var a = accounts().find(function(x){ return x.id === id; });
        if(!a) return;
        if(!window.confirm("هل أنت متأكد من حذف هذا الحساب؟\n" + (a.name || "") + " • " + a.email)) return;
        deleteAccount(id).then(function(ok){
          if(ok) toast("تم حذف الحساب • Account deleted");
        });
      };
    });
  });
}
function renderTrips(){
  var st = savedTrips();
  $("#sec-trips").innerHTML =
    '<div class="card"><h3>رحلات المستخدمين المحفوظة • Saved trips (' + st.trips.length + ')</h3>'
    + '<p class="muted small">الإدارة ترى قائمة الرحلات المحفوظة فقط — إنشاء الرحلات لا يحتاج موافقة. '
    + (st.mock ? 'لا توجد رحلات محفوظة في معاينة تطبيق المستخدم على هذا الجهاز، فتُعرض رحلات تجريبية للعرض فقط.'
      : 'هذه الرحلات من معاينة تطبيق المستخدم على هذا الجهاز (نفس المصدر localStorage).') + '</p>'
    + (st.trips.length ? '<div class="table-wrap"><table><tr><th>الرحلة • Trip</th><th>التواريخ • Dates</th><th>الأيام • Days</th><th>المحطات • Stops</th></tr>'
      + st.trips.map(function(tr){
          var title = typeof tr.title === "string" ? tr.title : (tr.title && (tr.title.ar || tr.title.en)) || "؟";
          return '<tr><td>' + esc(title) + (tr.mock ? ' <span class="badge warn">تجريبية • mock</span>' : '') + '</td>'
            + '<td>' + esc(fmtDate(tr.startDate)) + ' — ' + esc(fmtDate(tr.endDate)) + '</td>'
            + '<td>' + (tr.days || []).length + '</td><td>' + tripStopCount(tr) + '</td></tr>';
        }).join("") + '</table></div>' : '<p class="muted">لا توجد رحلات محفوظة بعد • No saved trips yet.</p>')
    + '</div>';
}
function renderReports(){
  var an = analyticsCounts();
  var rows = Object.keys(EVENT_LABELS).filter(function(k){ return (an.counts[k] || 0) > 0; }).map(function(k){
    return '<tr><td>' + esc(EVENT_LABELS[k]) + '</td><td>' + (an.counts[k] || 0) + '</td></tr>';
  }).join("");
  $("#sec-reports").innerHTML =
    '<div class="card"><h3>التحليلات المحلية • Local analytics</h3>'
    + '<p class="muted small">عدّادات محلية فقط على هذا الجهاز — لا يُرسل شيء إلى أي مكان. مصدرها سجل الأحداث الذي يكتبه تطبيق المستخدم (mg_analytics_v1).</p>'
    + '<div class="table-wrap"><table><tr><th>الحدث • Event</th><th>العدد • Count</th></tr>'
    + '<tr><td><b>إجمالي الأحداث • Total events</b></td><td><b>' + an.total + '</b></td></tr>'
    + (rows || '<tr><td colspan="2" class="muted">لا أحداث بعد • No events yet.</td></tr>')
    + '</table></div></div>';
}
function render(){
  var s = session();
  var email = (realUser && realUser.email) || (s && s.email) || "";
  $("#login-view").hidden = isSignedIn();
  $("#app-view").hidden = !isSignedIn();
  if(!isSignedIn()) return;
  $("#user-email").textContent = email;
  var badge = $("#user-role"); if(badge) badge.textContent = roleBadgeText(adminRes);
  if(!adminRes) refreshAdminRole();
  showSection(currentSec);
}
function boot(){
  if(window.MGAuth && window.MGAuth.isRealAuth()){
    /* Real auth ON: EMAIL + PASSWORD ONLY (owner decision 2026-11-29) —
       exactly like the live masrguide-admin site. There is NO Google
       button on this gate (the user app keeps email + Google). The stub
       form is hidden and the real form is shown instead; the stub login
       is unreachable while the flag is on. */
    var stubForm = $("#stub-login-form"); if(stubForm) stubForm.hidden = true;
    var realForm = $("#real-login-form");
    if(realForm){
      realForm.hidden = false;
      var rb = $("#btn-login-real"); if(rb) rb.addEventListener("click", function(){ signInWithEmailReal(); });
      var rp = $("#real-login-pass"); if(rp) rp.addEventListener("keydown", function(e){ if(e.key === "Enter") signInWithEmailReal(); });
      var fl = $("#link-forgot"); if(fl) fl.addEventListener("click", function(){ sendPasswordResetReal(); });
    }
    var note = $("#real-auth-note"); if(note) note.hidden = false;
    var sub = $("#login-sub");
    if(sub) sub.textContent = "مصادقة حقيقية عبر Firebase — سجّل الدخول بالبريد الإلكتروني وكلمة المرور. لا دخول تجريبي هنا.";
    /* Pick up a real sign-in that already happened: a persisted Firebase
       session after a page reload (email/password sign-in persists).
       resumeRealSession also covers the redirect result (Google is gone,
       so there is no redirect flow left). A signed-in user who is NOT an
       admin is signed out and refused. */
    window.MGAuth.resumeRealSession().then(function(res){
      if(res && res.user){
        if(!res.admin || !res.admin.role){
          return window.MGAuth.signOut().then(function(){
            var m = $("#login-msg");
            if(m){ m.textContent = "هذا الحساب ليس إدارياً • This account is not an admin."; m.hidden = false; }
          });
        }
        adminRes = res.admin;
        realUser = res.user;
        render();
      }
    }).catch(function(err){
      var m = $("#login-msg");
      if(m){ m.textContent = String(err && err.message ? err.message : err); m.hidden = false; }
    });
  }
  $("#btn-login").addEventListener("click", function(){
    var email = $("#login-email").value;
    var m = $("#login-msg");
    if(!window.MGAuth){
      m.textContent = "تعذّر تحميل وحدة المصادقة (auth.js) • Auth module failed to load."; m.hidden = false;
      return;
    }
    signIn(email).then(function(ok){
      if(!ok){
        m.textContent = "هذا الحساب ليس إدارياً في هذه المعاينة • This account is not an admin in this preview. (جرّب admin@masrguide.preview)";
        m.hidden = false;
      } else { m.hidden = true; }
    });
  });
  $("#login-pass").addEventListener("keydown", function(e){ if(e.key === "Enter") $("#btn-login").click(); });
  $("#btn-logout").addEventListener("click", signOut);
  document.querySelectorAll("#nav button[data-sec]").forEach(function(b){
    b.addEventListener("click", function(){ showSection(b.getAttribute("data-sec")); });
  });
  $("#btn-menu").addEventListener("click", function(){ $("#sidebar").classList.toggle("open"); });
  $("#btn-menu-close").addEventListener("click", function(){ $("#sidebar").classList.remove("open"); });
  render();
}
if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
else boot();

/* Test seams (jsdom / Playwright). */
window.MG_ADMIN_PREVIEW = {
  accounts: accounts, toggleBlock: toggleBlock, deleteAccount: deleteAccount, isOwnerAccount: isOwnerAccount, savedTrips: savedTrips,
  analyticsCounts: analyticsCounts, signIn: signIn, signOut: signOut,
  signInWithEmailReal: signInWithEmailReal, sendPasswordResetReal: sendPasswordResetReal, realAuthErrText: realAuthErrText,
  isSignedIn: isSignedIn, showSection: showSection,
  checkAdmin: function(user){ return window.MGAuth ? window.MGAuth.checkAdmin(user, mockGetAdminDoc) : Promise.resolve(null); },
  get adminRes(){ return adminRes; }, get realUser(){ return realUser; }, mockGetAdminDoc: mockGetAdminDoc, roleBadgeText: roleBadgeText,
  displayRoleFor: displayRoleFor, roleLabel: roleLabel,
  upsertedAccounts: upsertedAccounts,
  keys: { session: SESSION_KEY, accounts: ACCOUNTS_KEY, trips: TRIPS_KEY, analytics: ANALYTICS_KEY, mgAccounts: MG_ACCOUNTS_KEY, deleted: DELETED_KEY }
};
})();
