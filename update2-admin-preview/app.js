/* MasrGuide admin preview (Update 2, item C — corrected 2026-11-29).
   A SEPARATE small static app in update2-admin-preview/ (the owner
   hosts it at /update2-admin-preview/). It matches the look and
   structure of the live masrguide-admin site (dark sidebar, topbar,
   cards, tables, badges — read-only reference:
   ~/workspace/masrguide-admin/), but it is MOCK/LOCAL ONLY:
     - stub admin sign-in only (localStorage session, no Firebase,
       no real admin account; any password is accepted in the preview);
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
var SESSION_KEY = "mg_admin_preview_session";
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

/* ---------- stub admin session ---------- */
function session(){ return lsGet(SESSION_KEY, null); }
function isSignedIn(){ var s = session(); return !!(s && s.email); }
function signIn(email){
  email = String(email || "").trim();
  if(!email || email.indexOf("@") < 0) return false;
  lsSet(SESSION_KEY, { email: email, at: Date.now() });
  render();
  return true;
}
function signOut(){ try{ localStorage.removeItem(SESSION_KEY); }catch(e){} render(); }

/* ---------- accounts (mock + local overrides) ---------- */
function overrides(){ return lsGet(ACCOUNTS_KEY, {}) || {}; }
function accounts(){
  var ov = overrides();
  return MOCK_ACCOUNTS.map(function(a){
    return { id: a.id, name: a.name, email: a.email, role: a.role,
      blocked: (a.id in ov) ? !!ov[a.id] : !!a.blocked };
  });
}
function toggleBlock(id){
  var cur = accounts().find(function(a){ return a.id === id; });
  if(!cur) return false;
  var ov = overrides();
  ov[id] = !cur.blocked;
  lsSet(ACCOUNTS_KEY, ov);
  renderUsers();
  renderDashboard();
  return true;
}
function roleLabel(role){
  return role === "company" ? "شركة • Company" : role === "admin" ? "إداري • Admin" : "مستخدم • User";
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
  $("#sec-users").innerHTML =
    '<div class="card"><h3>الحسابات • Accounts (' + acc.length + ')</h3>'
    + '<p class="muted small">حسابات تجريبية محلية — ليست حسابات حقيقية، والحظر هنا لا يؤثر على أي حساب فعلي.</p>'
    + '<div class="table-wrap"><table><tr><th>الاسم • Name</th><th>البريد • Email</th><th>الدور • Role</th><th>الحالة • Status</th><th>إجراء • Action</th></tr>'
    + acc.map(function(a){
        return '<tr><td>' + esc(a.name) + '</td><td dir="ltr">' + esc(a.email) + '</td>'
          + '<td><span class="badge role-' + esc(a.role) + '">' + esc(roleLabel(a.role)) + '</span></td>'
          + '<td>' + (a.blocked ? '<span class="badge bad">⛔ محظور • Blocked</span>' : '<span class="badge ok">✓ نشط • Active</span>') + '</td>'
          + '<td><button class="btn small ' + (a.blocked ? 'primary' : 'danger') + '" data-ap-toggle="' + esc(a.id) + '">'
          + (a.blocked ? 'إلغاء الحظر • Allow' : 'حظر • Block') + '</button></td></tr>';
      }).join("") + '</table></div></div>';
  document.querySelectorAll("[data-ap-toggle]").forEach(function(b){
    b.onclick = function(){
      if(toggleBlock(b.getAttribute("data-ap-toggle"))) toast("تم الحفظ محلياً • Saved locally");
    };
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
  $("#login-view").hidden = isSignedIn();
  $("#app-view").hidden = !isSignedIn();
  if(!isSignedIn()) return;
  $("#user-email").textContent = s.email;
  showSection(currentSec);
}
function boot(){
  $("#btn-login").addEventListener("click", function(){
    var email = $("#login-email").value;
    if(!signIn(email)){
      var m = $("#login-msg"); m.textContent = "أدخل بريداً صحيحاً • Enter a valid email."; m.hidden = false;
    }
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
  accounts: accounts, toggleBlock: toggleBlock, savedTrips: savedTrips,
  analyticsCounts: analyticsCounts, signIn: signIn, signOut: signOut,
  isSignedIn: isSignedIn, showSection: showSection,
  keys: { session: SESSION_KEY, accounts: ACCOUNTS_KEY, trips: TRIPS_KEY, analytics: ANALYTICS_KEY }
};
})();
