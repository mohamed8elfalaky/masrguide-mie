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
   This file (B1) contains NO Firebase code at all — the real sign-in
   functions are added in B2. Anonymous auth is never allowed (B2).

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

/* ---------- Real sign-in (B2) — NOT in this build ----------
   signInWithGoogle / signInWithEmail / signOut are added in B2 (Firebase Auth,
   Google popup + redirect fallback, email/password, anonymous never allowed).
   They are intentionally absent here so that B1 makes ZERO Firebase calls and
   contains zero Firebase code. Calling them in B1 is a programming error. */
function realAuthNotReady(){
  return Promise.reject(new Error("MGAuth: real auth is not in this build (flag OFF, B1 stub-only)."));
}

var MGAuth = {
  OWNER_EMAIL: OWNER_EMAIL, OWNER_UID: OWNER_UID, COLLS: COLLS,
  REAL_FLAG_KEY: REAL_FLAG_KEY, STUB_SESSION_KEY: STUB_SESSION_KEY,
  isRealAuth: isRealAuth,
  allowlistCheck: allowlistCheck, checkAdmin: checkAdmin,
  stubUid: stubUid, stubSession: stubSession,
  signInStub: signInStub, signOutStub: signOutStub, currentUser: currentUser,
  /* B2 fills these in with the real Firebase implementation. */
  signInWithGoogle: realAuthNotReady, signInWithEmail: realAuthNotReady, signOut: realAuthNotReady
};

global.MGAuth = MGAuth;
if(typeof module !== "undefined" && module.exports) module.exports = MGAuth;
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
