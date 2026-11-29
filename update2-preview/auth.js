/* MGAuth — shared auth module for the Update 2 previews (user app + admin preview).
   Loaded by update2-preview/ (as auth.js) and by update2-admin-preview/
   (as ../update2-preview/auth.js — same origin, sibling folders on Pages).
   Track B owns this file; Track A (user app) only CALLS it, never edits it.

   ADMIN IDENTIFICATION — mirrors the live masrguide-admin repo EXACTLY.
   Source: masrguide-admin, app.js, main branch (head e9508bae; the live file
   was fetched and verified byte-identical, 329,858 bytes, 2026-11-29).
     OWNER_EMAIL  app.js line 13: var OWNER_EMAIL = window.MG_OWNER_EMAIL || 'mo.elfalaky7@gmail.com';
     OWNER_UID    app.js line 24: var OWNER_UID = 'rKUGHi6NZpRoKDBTPqeZamu8uWF2';
     COLLS.admins app.js line 18: admins:'mg_admins';  COLLS.users app.js line 18: users:'mg_users'
     allowlistCheck  app.js line 663 (pure decision)
     checkAdmin      app.js line 766 (owner branch + mg_admins/{uid} doc read)
   Do NOT change these values and do NOT invent another email list. The owner
   branch is email (lowercased) === OWNER_EMAIL OR uid === OWNER_UID; a staff
   member needs a mg_admins/{uid} doc whose email field equals the Auth email,
   not revoked, and email verified; a bare Auth account with no mg_admins doc
   gets NOTHING (role null, not an admin).

   REAL-AUTH FLAG — OFF by default. OFF: stub sign-in only (localStorage),
   no Firebase import, no Firebase calls. ON (B2): real Firebase Auth
   (Google popup/redirect + email/password); the stub path is unreachable
   when ON. Turn ON only via ?auth=real in the URL or localStorage
   mg_auth_real === '1'. The hosted preview keeps it OFF.
   B2 adds the real sign-in (Firebase Auth, Google popup + redirect
   fallback, email/password, anonymous never allowed, blocked accounts
   denied). The Firebase SDK is loaded ONLY when the flag is ON, by
   dynamic import from the gstatic CDN (firebasejs/10.12.2, the same
   version the live masrguide-admin site uses). The config comes ONLY from
   window.MG_FIREBASE_CONFIG when the flag is ON; if it is missing, the
   sign-in fails with a clear error and NEVER falls back to the stub.

   PREVIEW ONLY. Never ships to the live sites as-is (see the publish plan). */
(function(global){
"use strict";

/* ---------- Constants: mirror the live masrguide-admin repo exactly ---------- */
var OWNER_EMAIL = (global.MG_OWNER_EMAIL || "mo.elfalaky7@gmail.com");
var OWNER_UID = "rKUGHi6NZpRoKDBTPqeZamu8uWF2";
var COLLS = { admins: "mg_admins", users: "mg_users" };

/* ---------- Real-auth flag (OFF by default) ---------- */
var REAL_FLAG_KEY = "mg_auth_real";
function isRealAuth(){
  try{
    if(new URLSearchParams(global.location.search).get("auth") === "real") return true;
    return global.localStorage.getItem(REAL_FLAG_KEY) === "1";
  }catch(e){ return false; }
}

/* ---------- allowlistCheck(user, adminDoc) — pure decision ----------
   Mirrors the live masrguide-admin repo exactly (app.js, function
   allowlistCheck, line 663). user = {email, emailVerified}; adminDoc = the
   mg_admins/{uid} doc data (or null). Returns {ok, reason?, role?}. */
function allowlistCheck(user, adminDoc){
  if(!user || !adminDoc) return { ok:false, reason:"no-doc" };
  if(adminDoc.email !== user.email) return { ok:false, reason:"email-mismatch" };
  if(adminDoc.revoked === true) return { ok:false, reason:"revoked" };
  if(user.emailVerified === false) return { ok:false, reason:"unverified" };
  return { ok:true, role: adminDoc.role || "staff" };
}

/* ---------- checkAdmin(user, getAdminDoc) — the full admin decision ----------
   Mirrors the live masrguide-admin repo exactly (app.js, function checkAdmin,
   line 766). user = {uid, email, emailVerified}; getAdminDoc = function(uid)
   returning a Promise that resolves to the mg_admins/{uid} doc data, or null
   when the doc does not exist. In real mode (B2) getAdminDoc reads Firestore;
   in the preview it reads a local mock store (or returns null).
   Returns a Promise resolving to one of:
     {role:"owner", isOwner:true}                       (owner by email or UID)
     {role:"owner", isOwner:true, unverified:true}      (owner, email unverified)
     {role:"staff", isOwner:false, perms, data}         (role from the doc, default "staff")
     {role:null, isOwner:false, noDoc:true}             (no mg_admins doc — not an admin)
     {role:null, isOwner:false, reason}                (email-mismatch / revoked / unverified)
     {role:null, isOwner:false, error}                 (doc read error) */
function checkAdmin(user, getAdminDoc){
  var email = (user && user.email ? String(user.email) : "").toLowerCase();
  if(email === String(OWNER_EMAIL).toLowerCase() || (user && user.uid === OWNER_UID)){
    if(user.emailVerified === false) return Promise.resolve({ role:"owner", isOwner:true, unverified:true });
    return Promise.resolve({ role:"owner", isOwner:true });
  }
  if(typeof getAdminDoc !== "function") return Promise.resolve({ role:null, isOwner:false, noDoc:true });
  return Promise.resolve().then(function(){ return getAdminDoc(user.uid); }).then(function(doc){
    if(!doc) return { role:null, isOwner:false, noDoc:true };
    var check = allowlistCheck(user, doc);
    if(!check.ok) return { role:null, isOwner:false, reason:check.reason };
    return { role: check.role, isOwner:false, perms: doc.permissions || {}, data: doc };
  }).catch(function(err){
    return { role:null, isOwner:false, error: (err && err.code) || "read-error" };
  });
}

/* ---------- Stub session (flag OFF) — localStorage only, no Firebase ----------
   The stub UID is deterministic: "stub:" + the lowercased email. It is NOT a
   Firebase UID; it only identifies the preview session (and the B3 account
   upsert) on this device. A stub user is never an admin by itself — the admin
   check (checkAdmin above) still decides the role; the preview supplies the
   mg_admins doc via a local mock provider (admin preview) or none (user app). */
var STUB_SESSION_KEY = "mg_auth_stub_session";
function stubUid(email){ return "stub:" + String(email || "").trim().toLowerCase(); }
function stubSession(){
  try{
    var raw = global.localStorage.getItem(STUB_SESSION_KEY);
    if(!raw) return null;
    var s = JSON.parse(raw);
    if(!s || typeof s.email !== "string" || !s.email) return null;
    if(s.provider !== "email" && s.provider !== "google") return null;
    return s;
  }catch(e){ return null; }
}
function signInStub(email, provider){
  if(isRealAuth()) return null; /* the stub path is REMOVED when the flag is ON */
  email = String(email || "").trim().toLowerCase();
  if(!email || email.indexOf("@") < 0) return null;
  var s = { uid: stubUid(email), email: email, provider: provider || "email",
    emailVerified: true, at: Date.now() };
  try{ global.localStorage.setItem(STUB_SESSION_KEY, JSON.stringify(s)); }catch(e){}
  return s;
}
function signOutStub(){
  try{ global.localStorage.removeItem(STUB_SESSION_KEY); }catch(e){}
}
function currentUser(){
  if(isRealAuth()) return null; /* real mode (B2) keeps its own Firebase user */
  return stubSession();
}

/* ---------- Real Firebase Auth (B2) — ONLY when the flag is ON ----------
   The Firebase SDK (app + auth + firestore, firebasejs/10.12.2 — the same
   version the live masrguide-admin site uses) is loaded by dynamic import
   from the gstatic CDN ONLY when isRealAuth() is true. When the flag is OFF
   none of this runs and no Firebase call is made. The config comes ONLY from
   window.MG_FIREBASE_CONFIG; if the flag is ON and the config is missing, the
   sign-in FAILS with a clear error and NEVER falls back to the stub.
   Anonymous auth is never allowed: a user with no 'password'/'google.com'
   provider is signed out and rejected. A blocked account (mg_users doc with
   blocked === true or status === 'blocked'; a missing doc = not blocked) is
   signed out and rejected at sign-in. */
var FB_SDK_VERSION = "10.12.2";
var FB_BASE = "https://www.gstatic.com/firebasejs/" + FB_SDK_VERSION + "/";
var fbPromise = null; /* cached {app, auth, db, appMod, authMod, fsMod} once loaded */
var fbMock = null; /* TEST SEAM ONLY: inject a mock Firebase SDK (no network). Null in production. */
function __setFirebaseMock(mock){ fbMock = mock; fbPromise = null; }
function firebaseConfig(){
  var cfg = global.MG_FIREBASE_CONFIG || null;
  if(!cfg || typeof cfg !== "object" || !cfg.apiKey || !cfg.projectId) return null;
  return cfg;
}
function loadFirebase(){
  if(!isRealAuth()) return Promise.reject(new Error("MGAuth: real auth is OFF (flag mg_auth_real is not '1' and ?auth=real is not set)."));
  var cfg = firebaseConfig();
  if(!cfg) return Promise.reject(new Error("MGAuth: real auth is ON but window.MG_FIREBASE_CONFIG is missing (no apiKey/projectId). Add the Firebase web config — never fall back to the stub."));
  if(fbPromise) return fbPromise;
  if(fbMock){
    fbPromise = Promise.resolve().then(function(){ return fbMock(cfg); });
    return fbPromise;
  }
  fbPromise = Promise.all([
    import(FB_BASE + "firebase-app.js"),
    import(FB_BASE + "firebase-auth.js"),
    import(FB_BASE + "firebase-firestore.js")
  ]).then(function(mods){
    var appMod = mods[0], authMod = mods[1], fsMod = mods[2];
    var app;
    try{ app = appMod.initializeApp(cfg); }
    catch(e){ app = appMod.getApp(); }
    var auth = authMod.getAuth(app);
    var db;
    try{ db = fsMod.initializeFirestore(app, { experimentalAutoDetectLongPolling: true }); }
    catch(e){ db = fsMod.getFirestore(app); }
    return { app: app, auth: auth, db: db, appMod: appMod, authMod: authMod, fsMod: fsMod };
  }).catch(function(err){
    fbPromise = null;
    throw new Error("MGAuth: failed to load the Firebase SDK: " + (err && err.message ? err.message : String(err)));
  });
  return fbPromise;
}
function userProviders(user){
  var out = [];
  var list = (user && user.providerData) || [];
  for(var i = 0; i < list.length; i++){ if(list[i] && list[i].providerId) out.push(list[i].providerId); }
  return out;
}
function isAnonymousUser(user){
  if(!user) return true;
  if(user.isAnonymous === true) return true;
  var provs = userProviders(user);
  if(provs.length === 0) return true;
  return provs.indexOf("password") < 0 && provs.indexOf("google.com") < 0;
}
function getAdminDocFromFirestore(fb, uid){
  return fb.fsMod.getDoc(fb.fsMod.doc(fb.db, COLLS.admins, uid)).then(function(snap){
    return snap.exists() ? (snap.data() || {}) : null;
  });
}
function getUserDocFromFirestore(fb, uid){
  return fb.fsMod.getDoc(fb.fsMod.doc(fb.db, COLLS.users, uid)).then(function(snap){
    return snap.exists() ? (snap.data() || {}) : null;
  });
}
function isBlockedUserDoc(doc){
  if(!doc) return false; /* a missing mg_users doc = not blocked */
  return doc.blocked === true || doc.status === "blocked";
}
function afterRealSignIn(fb, user){
  /* Anonymous users are never allowed: sign them out and reject. */
  if(isAnonymousUser(user)){
    return fb.authMod.signOut(fb.auth).then(function(){
      throw new Error("MGAuth: anonymous sign-in is not allowed (sign in with email or Google).");
    });
  }
  /* Admin check mirrors the live repo (checkAdmin, mg_admins/{uid}). */
  return checkAdmin(
    { uid: user.uid, email: user.email, emailVerified: user.emailVerified },
    function(uid){ return getAdminDocFromFirestore(fb, uid); }
  ).then(function(adminRes){
    /* Blocked accounts are denied at sign-in (mg_users doc). */
    return getUserDocFromFirestore(fb, user.uid).then(function(userDoc){
      if(isBlockedUserDoc(userDoc)){
        return fb.authMod.signOut(fb.auth).then(function(){
          throw new Error("MGAuth: this account is blocked (contact the admin).");
        });
      }
      return { user: user, admin: adminRes };
    });
  });
}
function signInWithGoogle(){
  if(!isRealAuth()) return Promise.reject(new Error("MGAuth: real auth is OFF — Google sign-in is not available in this preview (stub only)."));
  return loadFirebase().then(function(fb){
    var provider = new fb.authMod.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    return fb.authMod.signInWithPopup(fb.auth, provider).then(function(cred){
      return afterRealSignIn(fb, cred.user);
    }).catch(function(err){
      /* Popup blocked/closed: fall back to redirect (the result is picked up
         on the next page load by getRedirectResult). */
      if(err && (err.code === "auth/popup-blocked" || err.code === "auth/popup-closed-by-user" || err.code === "auth/cancelled-popup-request")){
        return fb.authMod.signInWithRedirect(fb.auth, provider);
      }
      throw err;
    });
  });
}
function signInWithEmail(email, password){
  if(!isRealAuth()) return Promise.reject(new Error("MGAuth: real auth is OFF — email sign-in is not available in this preview (stub only)."));
  return loadFirebase().then(function(fb){
    return fb.authMod.signInWithEmailAndPassword(fb.auth, String(email || ""), String(password || "")).then(function(cred){
      return afterRealSignIn(fb, cred.user);
    });
  });
}
function signUpWithEmail(email, password){
  /* [PREVIEW update2 real-auth] Create an account with email + password
     (createUserWithEmailAndPassword), then the same post-sign-in checks as
     sign-in: anonymous is never allowed, the admin check runs, a blocked
     account is denied. The caller upserts the account record. */
  if(!isRealAuth()) return Promise.reject(new Error("MGAuth: real auth is OFF — account creation is not available in this preview (stub only)."));
  return loadFirebase().then(function(fb){
    return fb.authMod.createUserWithEmailAndPassword(fb.auth, String(email || ""), String(password || "")).then(function(cred){
      return afterRealSignIn(fb, cred.user);
    });
  });
}
function signOut(){
  if(!isRealAuth()){ signOutStub(); return Promise.resolve(); }
  return loadFirebase().then(function(fb){
    return fb.authMod.signOut(fb.auth).then(function(){ signOutStub(); });
  }).catch(function(){
    /* If Firebase is unreachable, still clear the local stub session. */
    signOutStub();
    return Promise.resolve();
  });
}
function getRedirectResult(){
  if(!isRealAuth()) return Promise.resolve(null);
  return loadFirebase().then(function(fb){
    return fb.authMod.getRedirectResult(fb.auth).then(function(res){
      if(!res || !res.user) return null;
      return afterRealSignIn(fb, res.user);
    });
  });
}
function resumeRealSession(){
  /* [PREVIEW update2 real-auth] Pick up a real sign-in that already
     happened: a redirect result (the Google popup fell back to redirect and
     the page reloaded) or a persisted Firebase session (the page reloaded
     after a real sign-in but the preview session is gone). Returns
     {user, admin} or null. Never creates a user, never signs in
     anonymously, and never falls back to the stub. */
  if(!isRealAuth()) return Promise.resolve(null);
  return getRedirectResult().then(function(res){
    if(res && res.user) return res;
    return loadFirebase().then(function(fb){
      return new Promise(function(resolve){
        var done = false;
        function finish(user){
          if(done) return; done = true; clearTimeout(to); try{ off(); }catch(e){}
          if(user && !isAnonymousUser(user)){ afterRealSignIn(fb, user).then(resolve, function(){ resolve(null); }); }
          else resolve(null);
        }
        var to = setTimeout(function(){ finish(fb.auth.currentUser || null); }, 3000);
        var off = function(){};
        try{ off = fb.authMod.onAuthStateChanged(fb.auth, finish); }catch(e){ finish(fb.auth.currentUser || null); }
      });
    });
  }).catch(function(){ return null; });
}
function onAuthStateChanged(cb){
  if(!isRealAuth()){ try{ cb(currentUser()); }catch(e){} return function(){}; }
  var off = function(){};
  loadFirebase().then(function(fb){
    off = fb.authMod.onAuthStateChanged(fb.auth, function(user){ cb(user || null); });
  }).catch(function(){ try{ cb(null); }catch(e){} });
  return function(){ try{ off(); }catch(e){} };
}

/* ---------- Account upsert (B3) ----------
   On sign-in/registration the app upserts an account record
   {uid, name, email, role, status, createdAt, lastLoginAt} to the store the
   admin reads. PREVIEW: the LOCAL MOCK store (localStorage mg_accounts_v1),
   keyed by uid — the admin preview's Accounts list reads it. REAL (flag ON):
   also Firestore mg_users/{uid} (read first so createdAt is preserved, then
   set on first sign-in / update lastLoginAt after). The local upsert always
   runs (it is the preview path and a local cache in real mode); a Firestore
   failure never fails the sign-in (it is logged and the local record stands).
   Rules: role defaults to 'user' and status to 'active' on FIRST upsert;
   createdAt is set once and never overwritten; lastLoginAt is updated on
   every sign-in; role/status are NOT overwritten by later sign-ins (the
   admin controls them). name comes from user.displayName || user.name ||
   the email prefix. */
var ACCOUNTS_KEY = "mg_accounts_v1";
function accountRecord(user){
  var email = String(user && user.email ? user.email : "").trim().toLowerCase();
  var name = String((user && (user.displayName || user.name)) || "").trim()
    || (email.indexOf("@") > 0 ? email.slice(0, email.indexOf("@")) : "");
  return {
    uid: String(user && user.uid ? user.uid : stubUid(email)),
    name: name, email: email,
    role: (user && user.role) || "user",
    status: (user && user.status) || "active",
    createdAt: Date.now(), lastLoginAt: Date.now()
  };
}
function localAccounts(){
  try{ var v = JSON.parse(global.localStorage.getItem(ACCOUNTS_KEY)); return (v && typeof v === "object") ? v : {}; }catch(e){ return {}; }
}
function localUpsert(record){
  var all = localAccounts();
  var prev = all[record.uid];
  if(prev){
    /* Keep createdAt + role + status; refresh name/email/lastLoginAt. */
    record.createdAt = prev.createdAt;
    record.role = prev.role;
    record.status = prev.status;
    if(!record.name) record.name = prev.name || "";
  }
  all[record.uid] = record;
  try{ global.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(all)); }catch(e){}
  return record;
}
function getLocalAccounts(){
  var all = localAccounts();
  return Object.keys(all).map(function(k){ return all[k]; });
}
function upsertAccount(user){
  var record = accountRecord(user);
  record = localUpsert(record);
  if(!isRealAuth()) return Promise.resolve(record);
  /* Real mode: also Firestore mg_users/{uid}. Read first so createdAt is
     preserved; a failure here never fails the sign-in. */
  return loadFirebase().then(function(fb){
    return fb.fsMod.getDoc(fb.fsMod.doc(fb.db, COLLS.users, record.uid)).then(function(snap){
      var now = fb.fsMod.serverTimestamp ? fb.fsMod.serverTimestamp() : new Date();
      if(snap.exists()){
        return fb.fsMod.updateDoc(fb.fsMod.doc(fb.db, COLLS.users, record.uid), { lastLoginAt: now });
      }
      var data = { uid: record.uid, name: record.name, email: record.email,
        role: record.role, status: record.status, createdAt: now, lastLoginAt: now };
      return fb.fsMod.setDoc(fb.fsMod.doc(fb.db, COLLS.users, record.uid), data);
    });
  }).then(function(){ return record; }).catch(function(err){
    try{ if(global.console && global.console.warn) global.console.warn("MGAuth.upsertAccount (Firestore) failed:", err); }catch(e){}
    return record;
  });
}

/* Delete a registered account (admin Delete, Update 2 Preview 4).
   Removes the record from the LOCAL mock store (localStorage
   mg_accounts_v1) and, in REAL mode only, deletes the Firestore
   mg_users/{uid} doc. The Auth user and the mg_admins grant (if any)
   are NOT removed here — deleting those is a separate admin action
   (the Auth user needs the Firebase console / Admin SDK). A Firestore
   failure never fails the local delete (it is logged and the local
   record stands deleted). Returns a Promise<boolean>: true when the
   account was removed from at least one store. */
function deleteAccount(uid){
  uid = String(uid || "");
  if(!uid) return Promise.resolve(false);
  var all = localAccounts();
  var hadLocal = !!all[uid];
  if(hadLocal){
    delete all[uid];
    try{ global.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(all)); }catch(e){}
  }
  if(!isRealAuth()) return Promise.resolve(hadLocal);
  return loadFirebase().then(function(fb){
    return fb.fsMod.deleteDoc(fb.fsMod.doc(fb.db, COLLS.users, uid));
  }).then(function(){ return true; }).catch(function(err){
    try{ if(global.console && global.console.warn) global.console.warn("MGAuth.deleteAccount (Firestore) failed:", err); }catch(e){}
    return hadLocal;
  });
}

var MGAuth = {
  OWNER_EMAIL: OWNER_EMAIL, OWNER_UID: OWNER_UID, COLLS: COLLS,
  REAL_FLAG_KEY: REAL_FLAG_KEY, STUB_SESSION_KEY: STUB_SESSION_KEY,
  FB_SDK_VERSION: FB_SDK_VERSION,
  isRealAuth: isRealAuth,
  allowlistCheck: allowlistCheck, checkAdmin: checkAdmin,
  stubUid: stubUid, stubSession: stubSession,
  signInStub: signInStub, signOutStub: signOutStub, currentUser: currentUser,
  loadFirebase: loadFirebase, firebaseConfig: firebaseConfig,
  isAnonymousUser: isAnonymousUser, userProviders: userProviders, isBlockedUserDoc: isBlockedUserDoc,
  signInWithGoogle: signInWithGoogle, signInWithEmail: signInWithEmail, signUpWithEmail: signUpWithEmail, signOut: signOut,
  getRedirectResult: getRedirectResult, resumeRealSession: resumeRealSession, onAuthStateChanged: onAuthStateChanged,
  ACCOUNTS_KEY: ACCOUNTS_KEY, upsertAccount: upsertAccount, deleteAccount: deleteAccount, getLocalAccounts: getLocalAccounts,
  __setFirebaseMock: __setFirebaseMock
};

global.MGAuth = MGAuth;
if(typeof module !== "undefined" && module.exports) module.exports = MGAuth;
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
