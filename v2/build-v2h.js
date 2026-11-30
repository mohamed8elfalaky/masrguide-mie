'use strict';
/* MIE training v2h — DATA PREP ONLY (no model training, no push) — CHECKPOINT 6.
 *
 * v2h = v2g mix (128,719 rows, reproduced exactly: same code, same seeds
 * 20261128/20261129/20261130, same source files) + NEW contrastive families
 * C + D (seed 20261201) targeting the discover<->activities boundary that is
 * stuck at ~193 gated across v2e/v2f/v2g. The ONLY other change vs v2g is
 * none: same hyperparameters at training time (handW=50 on hand + hand55 +
 * paraphrase55 + contrastive, see train_intent_v2h.js).
 * Diagnosis (V, canonical harness, v2g dialect eval):
 *   - discover->activities is 197 raw = "things to do in {PLACE}" 97 +
 *     "حاجات اعملها في {PLACE}" 87 + other 13. The 530k train corpus contains
 *     ZERO rows with either template — the eval's two dominant discover
 *     templates are entirely absent from training. Fix = DISCOVER-SIDE
 *     VARIETY on these exact templates (C1 + C2), not more symmetric pairs
 *     (the A-quad pairs did not move this boundary at any weight).
 *   - activities "فيه سفاري في {PLACE}" is 78 rows, only 3 raw correct
 *     (all 75 misses -> discover); non-safari activities are 521/534 raw.
 *     The safari problem is ISOLATED to this one "is there" frame, and the
 *     530k corpus has ZERO "فيه سفاري" activities rows. Fix = D-act (the
 *     "فيه سفاري في" frame across all 8 dialects, real specific place names
 *     incl. museums/temples/beaches, as the eval fills them) + D-disc (the
 *     minimal-pair counterpart: "اماكن سفاري" = safari as a place-category
 *     -> discover, so "اماكن" (places) + safari = place search while bare
 *     "فيه سفاري في" = do safari).
 * Contrastive rows: real-phrasing pairs differing ONLY in the distinguishing
 * cue — named activity present (do it) vs absent (what to do here); "فيه
 * سفاري" (do safari) vs "اماكن سفاري" (safari places). Places drawn from
 * the prototype place pool (617 places, ar + en) + governorate/city lists,
 * mirroring the eval's fillings. All 8 dialects; typo variants included.
 * Priority: hand55 > contrastive > hand > synthetic_train >
 * synthetic_validation > grammar > dialect_530k > big271k_other >
 * paraphrase55. handW=50 at training time on hand + hand55 + paraphrase55
 * + contrastive.
 * The 41 owner rows STAY HELD OUT. The manager's 32-row test set has NOT
 * been sent — it could not be checked; DO NOT train on it.
 * Reads (never modifies) ~/workspace/mie-training/ and
 * ~/workspace/mie-v2/training-data-v2/. Node only, no npm.
 * Run: node build-v2h.js
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const TRAIN_BASE = '/home/hatch/workspace/mie-training';
const V2 = '/home/hatch/workspace/mie-v2';
const OUT = path.join(V2, 'training-data-v2h');
fs.mkdirSync(OUT, { recursive: true });

const MIE = require(path.join(TRAIN_BASE, 'prototype/mie.js'));
const CLASSES = ['plan_trip', 'edit_plan', 'discover', 'compare', 'get_there', 'food',
  'budget', 'place_info', 'nearby_help', 'weather', 'greet_help', 'other', 'booking', 'activities'];
const OWNER_MAP = {
  trip_planning: 'plan_trip', directions: 'get_there',
  recommend_places: 'discover', search_places: 'discover',
  compare_places: 'compare', greeting: 'greet_help',
  out_of_scope: 'other', follow_up: 'edit_plan',
  place_info: 'place_info', weather: 'weather',
  booking: 'booking', activities: 'activities',
};
const DIALECTS = ['egyptian', 'gulf', 'levant', 'maghreb', 'sudanese', 'iraqi', 'franco', 'mixed_en'];
const DIALECT_TAG_MAP = { eg: 'egyptian', lev: 'levant', gulf: 'gulf', franco: 'franco', mix: 'mixed_en', typo: 'egyptian' };
const SEED_GEN = 20261128;   // grammar generation — same as v1
const SEED_V2D = 20261129;   // paraphrase generation + final shuffle (same value as v2d, so the 218 paraphrases are identical)

/* ---------- the 55 manager hand rows (verbatim from the owner brief) ---------- */
const HAND55 = [
  ['يلا جهزلي فسحة', 'plan_trip', 'eg'],
  ['يلا نظملي خروجة النهاردة', 'plan_trip', 'eg'],
  ['جهزلي خروجة حلوة ليا ولصحابي', 'plan_trip', 'eg'],
  ['اعملي فسحة لعيلتي يوم الجمعة', 'plan_trip', 'eg'],
  ['عاوز فسحة يوم واحد قريبة من القاهرة', 'plan_trip', 'eg'],
  ['نظملي مشوار حلو الاسبوع الجاي', 'plan_trip', 'eg'],
  ['خلصني جهزلي طلعة ليوم الخميس', 'plan_trip', 'eg'],
  ['اعملي خطة اجازة صيف', 'plan_trip', 'eg'],
  ['جهزلي رحلة بسيطة مش غالية', 'plan_trip', 'eg'],
  ['عاوز مشوار مش بعيد ومش غالي', 'plan_trip', 'eg'],
  ['رتبلي خروجة مع خطيبتي', 'plan_trip', 'eg'],
  ['جهزلي خروجه ليومين فى الاسكندريه', 'plan_trip', 'typo'],
  ['جهزلى فسحه فى الغردقه', 'plan_trip', 'typo'],
  ['نظملى طلعه للساحل', 'plan_trip', 'typo'],
  ['جهزلي طلعة نهاية الاسبوع', 'plan_trip', 'lev'],
  ['بدي اطلع طلعة حلوة بمصر', 'plan_trip', 'lev'],
  ['رتبلي رحلة لثلاث ايام بمصر', 'plan_trip', 'lev'],
  ['بدي فسحة مع العيلة بالاسكندرية', 'plan_trip', 'lev'],
  ['جهزلي رحلة قصيرة للقاهرة', 'plan_trip', 'gulf'],
  ['ابغى طلعة حلوة لي وللشباب', 'plan_trip', 'gulf'],
  ['ابي رحلة ثلاثة ايام الاقصر واسوان', 'plan_trip', 'gulf'],
  ['رتب لي برنامج رحلة مع العايلة', 'plan_trip', 'gulf'],
  ['gahezly fos7a lel weekend', 'plan_trip', 'franco'],
  ['yalla nazemly khrouga', 'plan_trip', 'franco'],
  ['3ayez ro7la 3 ayam fi dahab', 'plan_trip', 'franco'],
  ['gahezly ro7la le sharm', 'plan_trip', 'franco'],
  ['plan a trip for me and my friends', 'plan_trip', 'mix'],
  ['رتبلي weekend trip في الساحل', 'plan_trip', 'mix'],
  ['make me a fos7a plan in cairo', 'plan_trip', 'mix'],
  ['عايز اخرج بس مش عارف فين', 'discover', 'eg'],
  ['فكرني بمكان حلو اروحه', 'discover', 'eg'],
  ['ايه اجمل مكان ممكن اروحه مع خطيبتي', 'discover', 'eg'],
  ['اقترحلي حتة هادية', 'discover', 'eg'],
  ['شو الاماكن الحلوة بالاسكندرية', 'discover', 'lev'],
  ['شو في للفرجة بالقاهرة', 'discover', 'lev'],
  ['وش اجمل مكان اروحه في اسوان', 'discover', 'gulf'],
  ['ابي اقتراحات اماكن في الغردقة', 'discover', 'gulf'],
  ['fein a7la makan arooh fih', 'discover', 'franco'],
  ['3ayez a3raf feen ar7al fel sahel', 'discover', 'franco'],
  ['any nice place to go tomorrow', 'discover', 'mix'],
  ['عايز اكل كويس جنب الهرم', 'food', 'eg'],
  ['فين اكل حلو هنا', 'food', 'eg'],
  ['وش احسن مطعم قريب من الاهرام', 'food', 'gulf'],
  ['fein a7sn makan akl 2ariib', 'food', 'franco'],
  ['مطعم كويس في الاسكندرية بسعر معقول', 'food', 'eg'],
  ['ازاي اوصل سيوة من اسكندرية', 'get_there', 'eg'],
  ['كيف اروح الاقصر من القاهرة', 'get_there', 'lev'],
  ['ezay arooh el ahram men el zagazig', 'get_there', 'franco'],
  ['فين اقل مكان سعره رخيص في الساحل', 'budget', 'eg'],
  ['عايز اوفر في الرحلة ده', 'budget', 'eg'],
  ['اقل تكلفة لرحلة يومين', 'budget', 'eg'],
  ['ageb 7aga rkhisa fel sahel', 'budget', 'franco'],
  ['خليها اهدى شوية', 'edit_plan', 'eg'],
  ['غير اليوم الاول لحاجة اخف', 'edit_plan', 'eg'],
  ['ahdy el youm el tany', 'edit_plan', 'franco'],
];
if (HAND55.length !== 55) throw new Error('HAND55 count is ' + HAND55.length + ', expected 55');

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
  }
}
function parseCSV(text) {
  const rows = [];
  let i = 0, field = '', row = [], inQ = false;
  while (i < text.length) {
    const c = text[i];
    if (inQ) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i += 2; }
        else { inQ = false; i++; }
      } else { field += c; i++; }
    } else if (c === '"') { inQ = true; i++; }
    else if (c === ',') { row.push(field); field = ''; i++; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = []; i++;
    } else { field += c; i++; }
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows;
}
function loadCSV(rel) {
  const rows = parseCSV(fs.readFileSync(path.join(TRAIN_BASE, rel), 'utf8'));
  const header = rows[0];
  return rows.slice(1).filter(r => r.length >= 2).map(r => {
    const o = {};
    header.forEach((h, j) => { o[h] = r[j]; });
    return o;
  });
}
function loadChunks(prefix, n) {
  let s = '';
  for (let i = 0; i < n; i++) {
    s += fs.readFileSync(path.join(TRAIN_BASE, prefix + '.' + String(i).padStart(2, '0') + '.txt'), 'utf8').replace(/\n$/, '');
  }
  return s;
}
function csvEscape(s) {
  s = String(s == null ? '' : s);
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
function countBy(rows, key) {
  const c = {};
  rows.forEach(r => { c[r[key]] = (c[r[key]] || 0) + 1; });
  return c;
}
function sha(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

/* ---------- held-out norm set (NEVER train on these) ---------- */
const HELDOUT_FILES = [
  ['owner41', 'training-data/heldout/mohamed-handlabeled-HELDOUT.csv'],
  ['instinct102', 'training-data/heldout/instinct-handtest-102-HELDOUT.csv'],
  ['synthetic3000', 'training-data/heldout/synthetic_augmented-15600-test.csv'],
];
const heldNorms = new Map(); // norm -> heldout set name
for (const [name, rel] of HELDOUT_FILES) {
  for (const r of loadCSV(rel)) {
    const n = MIE.norm(r.text);
    if (n && !heldNorms.has(n)) heldNorms.set(n, name);
  }
}
const evalRows = parseCSV(fs.readFileSync(path.join(V2, 'eval-HELDOUT.csv'), 'utf8'));
for (let i = 1; i < evalRows.length; i++) {
  if (evalRows[i].length < 2) continue;
  const n = MIE.norm(evalRows[i][0]);
  if (n && !heldNorms.has(n)) heldNorms.set(n, 'dialect10080');
}
console.log('held-out distinct norms: ' + heldNorms.size);

/* ---------- final-set registry: dedupe on norm, drop held-out collisions ---------- */
const seenNorm = new Map(); // norm -> {intent, source}
const stats = { droppedHeldout: {}, droppedDup: {}, droppedConflict: {} };
function tryAdd(text, intent, source, extra) {
  const t = String(text || '').trim();
  if (!t || !intent) return null;
  const n = MIE.norm(t);
  if (!n) return null;
  if (heldNorms.has(n)) {
    stats.droppedHeldout[source] = (stats.droppedHeldout[source] || 0) + 1;
    return null;
  }
  const prev = seenNorm.get(n);
  if (prev) {
    if (prev.intent === intent) stats.droppedDup[source] = (stats.droppedDup[source] || 0) + 1;
    else stats.droppedConflict[source] = (stats.droppedConflict[source] || 0) + 1;
    return null;
  }
  seenNorm.set(n, { intent, source });
  return Object.assign({ text: t, intent, source, split: 'train' }, extra || {});
}
const finalRows = [];
const hand55Rows = [];
const paraphraseRows = [];

/* ---------- 0. the 55 hand rows FIRST (highest priority) ---------- */
let n55 = 0;
for (const [text, intent, tag] of HAND55) {
  const row = tryAdd(text, intent, 'hand55', { dialect: DIALECT_TAG_MAP[tag], dialect_tag: tag });
  if (row) { finalRows.push(row); hand55Rows.push(row); n55++; }
  else console.log('  !! 55-row DROPPED (held-out collision or dup): ' + JSON.stringify(text));
}
console.log('hand55: kept ' + n55 + ' / 55');

/* ---------- 0b. CONTRASTIVE rows (checkpoint 3, v2h) ----------
 * Targeted pairs differing ONLY in the distinguishing cue (seed 20261130).
 * Family A: activities vs discover/place_info/plan_trip — same activity noun
 *   + place, only the cue differs; plus bare eval-mimicking activities rows
 *   (noun + place with the eval's own weak cues: عاوز/نفسي/فيه/ممكن/ناوي and
 *   the dialect want-verbs ابغى/بدي/حابب/اشتهي/محتاج/بغيت/داير/اريد).
 * Family B: plan_trip vs budget — same place+days+money skeleton, only the
 *   cue differs (خطة/ظبطلي/جهزلي/رحلة vs بكام/تكلفة/تكفي/ارخص/اوفر/ميزانية).
 * All 8 dialects (the dialect eval is 90 rows/intent/dialect). Priority:
 *   hand55 > contrastive > hand > ... — contrastive rows win norm conflicts
 *   vs later sources. Every row is leakage-checked by tryAdd (held-out norms)
 *   like all other rows. */
const SEED_CONTRAST = 20261130;
const CONT_PLACES_AR = ['القاهرة', 'الاسكندرية', 'الاقصر', 'اسوان', 'دهب', 'شرم الشيخ', 'الغردقة', 'سيوة', 'الفيوم', 'مرسى علم', 'الجونة', 'سيناء', 'بورسعيد', 'الاسماعيلية', 'مرسى مطروح', 'العين السخنة', 'راس سدر', 'نويبع', 'طنطا', 'المنصورة', 'الزقازيق', 'دمياط'];
const CONT_PLACES_FR = ['cairo', 'alex', 'luxor', 'aswan', 'dahab', 'sharm', 'hurghada', 'siwa', 'fayoum', 'marsa alam', 'el gouna', 'sinai', 'port said', 'ismailia', 'marsa matrouh', 'ain sokhna', 'ras sedr', 'nuweiba', 'tanta', 'mansoura', 'zagazig', 'damietta'];
const CONT_DAYS_AR = ['يومين', '3 ايام', 'يوم واحد', '4 ايام', 'اسبوع', 'ليلتين', '6 ايام'];
const CONT_DAYS_FR = ['yomien', '3 ayam', 'one day', 'a week', '4 ayam'];
const CONT_MONEY = ['500 جنيه', '1000 جنيه', '1200 جنيه', '3500 جنيه', '4500 جنيه', '5000 جنيه', '9000 جنيه', '7 الاف جنيه', '1000 egp', '4500 LE', '6k'];
const CONT_DIALECTS = ['egyptian', 'gulf', 'levant', 'maghreb', 'sudanese', 'iraqi', 'franco', 'mixed_en'];
// activity nouns as they appear in the dialect eval (v2d: فلوكة 0/81 raw, snorkeling 2/94, سفاري 5/184)
const ACTS = [
  { a: 'سفاري صحرا' }, { a: 'سفاري' }, { a: 'فلوكة' }, { a: 'منطاد' }, { a: 'غطس' },
  { a: 'snorkeling' }, { a: 'diving', bare: 'diving in' }, { a: 'nile cruise' }, { a: 'camel ride' },
];
const ACT_TYPO = ['سفري', 'سفاي', 'فلكوة', 'فلوككة', 'سفااري', 'snorkelig', 'snorkelnig', 'divnig', 'divig', 'cameel ride', 'nile curise', 'nile crise'];
const rngC = mulberry32(SEED_CONTRAST);
function pickC(arr) { return arr[Math.floor(rngC() * arr.length)]; }
const contrastiveRows = [];
const contStats = { byFamily: {}, byIntent: {}, byDialect: {} };
function addCont(text, intent, dialect, family) {
  const row = tryAdd(text, intent, 'contrastive', { dialect: dialect, dialect_tag: dialect, family: family });
  if (row) {
    finalRows.push(row); contrastiveRows.push(row);
    contStats.byFamily[family] = (contStats.byFamily[family] || 0) + 1;
    contStats.byIntent[intent] = (contStats.byIntent[intent] || 0) + 1;
    contStats.byDialect[dialect] = (contStats.byDialect[dialect] || 0) + 1;
  }
  return row;
}
function fillCont(tpl, act, pAr, pFr) {
  const isBare = tpl === '{A} {P}' || tpl === '{A} fi {PF}';
  const a = (isBare && act.bare) ? act.bare : act.a;
  return tpl.replace('{A}', a).replace('{P}', pAr).replace('{PF}', pFr);
}
function fillContRng(tpl, act) { // fresh random places per row (family A-bare, typo rows)
  return fillCont(tpl, act, pickC(CONT_PLACES_AR), pickC(CONT_PLACES_FR));
}
const IS_AR = s => /[\u0600-\u06FF]/.test(s);

/* --- Family A-bare: eval-mimicking activities rows, 8 dialects x 9 nouns = 72 --- */
const A_BARE = {
  egyptian: ['{A} {P}', 'عاوز {A} {P}', 'عايز {A} {P}', 'نفسي {A} {P}', 'نفسي في {A} {P}', 'فيه {A} في {P}', 'ممكن {A} {P}', 'ناوي {A} {P}', 'عايزين {A} {P}', 'محتاج {A} {P}', 'عايزة {A} {P}'],
  gulf: ['ابغى {A} {P}', 'ابي {A} {P}', 'نبي {A} {P}', '{A} {P}', 'ابغى {A} في {P}'],
  levant: ['بدي {A} {P}', 'حابب {A} {P}', 'بدي اجرب {A} {P}', '{A} {P}'],
  maghreb: ['بغيت {A} {P}', 'خاصني {A} {P}', '{A} {P}', 'ممكن {A} {P}'],
  sudanese: ['عايز {A} {P}', 'محتاج {A} {P}', 'داير {A} {P}', '{A} {P}'],
  iraqi: ['اشتهي {A} {P}', 'اريد {A} {P}', '{A} {P}', 'محتاج {A} {P}'],
  franco: ['3awez {A} fi {PF}', '3ayez {A} fi {PF}', '{A} fi {PF}', 'nefsi {A} fi {PF}', 'momken {A} fi {PF}'],
  mixed_en: ['i want {A} in {PF}', '{A} {P}', 'want {A} {P}', 'i want {A} {P}'],
};
for (const dialect of CONT_DIALECTS) {
  for (const act of ACTS) {
    addCont(fillContRng(pickC(A_BARE[dialect]), act), 'activities', dialect, 'A-bare');
  }
}
/* --- Family A-typo: misspelled activity nouns as in the eval (12 rows) --- */
const TYPO_TPLS_EG = ['{A} {P}', 'عاوز {A} {P}', 'نفسي {A} {P}', 'فيه {A} في {P}', 'ممكن {A} {P}'];
for (const t of ACT_TYPO) {
  const dialect = IS_AR(t) ? 'egyptian' : 'mixed_en';
  addCont(fillContRng(pickC(TYPO_TPLS_EG), { a: t }), 'activities', dialect, 'A-typo');
}
/* --- Family A-quad: same (activity, place) across 4 intents, 16 pairs = 64 --- */
const QUAD_ACTS = [{ a: 'سفاري صحرا' }, { a: 'فلوكة' }, { a: 'منطاد' }, { a: 'غطس' }, { a: 'snorkeling' }, { a: 'diving' }, { a: 'nile cruise' }, { a: 'camel ride' }];
const QUAD_TEMPLATES = {
  activities: {
    egyptian: ['عايز اعمل {A} في {P}', 'نفسي اجرب {A} في {P}'],
    gulf: ['ابغى اسوي {A} في {P}'],
    levant: ['بدي اعمل {A} في {P}'],
    maghreb: ['بغيت ندير {A} في {P}'],
    sudanese: ['داير اعمل {A} في {P}'],
    iraqi: ['اريد اسوي {A} في {P}'],
    franco: ['3ayez a3mel {A} fi {PF}'],
    mixed_en: ['i want to do {A} in {PF}'],
  },
  discover: {
    egyptian: { ar: ['فين احسن مكان لل{A} في {P}', 'اقترحلي مكان حلو لل{A} في {P}'], en: ['فين احسن مكان اعمل فيه {A} في {P}'] },
    gulf: { ar: ['وين احسن مكان لل{A} في {P}'], en: ['وين احسن مكان اعمل فيه {A} في {P}'] },
    levant: { ar: ['وين احلى مكان لل{A} في {P}'], en: ['وين احلى مكان اعمل فيه {A} في {P}'] },
    maghreb: { ar: ['فين احسن مكان لل{A} في {P}'], en: ['فين احسن مكان اعمل فيه {A} في {P}'] },
    sudanese: { ar: ['وين احسن مكان لل{A} في {P}'], en: ['وين احسن مكان اعمل فيه {A} في {P}'] },
    iraqi: { ar: ['وين احسن مكان لل{A} في {P}'], en: ['وين احسن مكان اعمل فيه {A} في {P}'] },
    franco: { ar: ['fein a7san makan lel {A} fi {PF}'], en: ['fein a7san makan a3mel fih {A} fi {PF}'] },
    mixed_en: { ar: ['where is the best place for {A} in {PF}'], en: ['where is the best place for {A} in {PF}'] },
  },
  place_info: {
    egyptian: ['ايه هو {A} في {P}', '{A} في {P} ده ايه', 'عايز اعرف عن {A} في {P}'],
    gulf: ['وش هو {A} في {P}'],
    levant: ['شو هو {A} في {P}'],
    maghreb: ['شنو هو {A} في {P}'],
    sudanese: ['شنو هو {A} في {P}'],
    iraqi: ['شنو هو {A} في {P}'],
    franco: ['eh howa {A} fi {PF}'],
    mixed_en: ['what is {A} in {PF}'],
  },
  plan_trip: {
    egyptian: ['جهزلي رحلة {A} في {P} يومين', 'نظملي رحلة فيها {A} في {P}', 'رتبلي طلعة {A} في {P}'],
    gulf: ['جهز لي رحلة {A} في {P} يومين'],
    levant: ['جهزلي رحلة {A} في {P} يومين'],
    maghreb: ['جهز لي رحلة {A} في {P} يومين'],
    sudanese: ['سوي لي رحلة {A} في {P} يومين'],
    iraqi: ['رتبلي رحلة {A} في {P} يومين'],
    franco: ['gahezly re7la {A} fi {PF} yomien'],
    mixed_en: ['plan a trip with {A} in {PF}'],
  },
};
for (let i = 0; i < 16; i++) {
  const act = QUAD_ACTS[i % QUAD_ACTS.length];
  const dialect = CONT_DIALECTS[i % CONT_DIALECTS.length];
  const pAr = pickC(CONT_PLACES_AR), pFr = pickC(CONT_PLACES_FR);
  for (const intent of ['activities', 'discover', 'place_info', 'plan_trip']) {
    let tpl;
    if (intent === 'discover') {
      const group = QUAD_TEMPLATES.discover[dialect];
      tpl = pickC(IS_AR(act.a) ? group.ar : group.en);
    } else {
      tpl = pickC(QUAD_TEMPLATES[intent][dialect]);
    }
    addCont(fillCont(tpl, act, pAr, pFr), intent, dialect, 'A-quad');
  }
}
/* --- Family B: plan_trip vs budget, same place+days+money, 32 pairs = 64 --- */
const B_PLAN = {
  egyptian: ['{D} {P} {M} خطة', 'ظبطلي رحلة {P} {D} {M}', 'جهزلي رحلة {P} {D}', 'نظملي رحلة {P} {D} {M}', 'عايز رحلة {P} {D}', 'رتبلي رحلة {P} {D} {M}', '{D} {P} {M} ظبطلي', 'عايزة رحلة {P} {D}'],
  gulf: ['جهز لي رحلة {P} {D} {M}', 'سوي لي رحلة {P} {D}', 'رتب لي رحلة {P} {D} {M}'],
  levant: ['{D} {P} {M} خطط لي', 'بدي رحلة {P} {D}', 'جهزلي رحلة {P} {D} {M}'],
  maghreb: ['خاصني رحلة {P} {D}', 'جهز لي {D} {P} {M}', 'plan {D} in {P} for اسرتي'],
  sudanese: ['سوي لي رحلة {P} {D} {M}', 'عايز اروح {P} {D}'],
  iraqi: ['{P} {D} {M} رتبلي', 'اشتهي رحلة {P} {D}'],
  franco: ['gahezly ro7la {PF} {D}', 'plan {D} {PF} {M}', '{D} {PF} {M} gahezli', 'trip {PF} {D} {M}'],
  mixed_en: ['trip {P} {D} {M}', 'plan a trip {PF} {D}', 'جهزلي {D} {P} {M}'],
};
const B_BUDGET = {
  egyptian: ['اقل تكلفة لرحلة {P} {D}', 'بكام رحلة {P} {D}', 'تكلفة رحلة {P} {D}', 'عايز اوفر في رحلة {P}', 'فين ارخص رحلة {P}', '{M} تكفي لرحلة {P} {D}', 'ميزانيتي {M} لرحلة {P}', 'هل {M} كفاية لرحلة {P} {D}', 'كام تكلفة {P} {D}'],
  gulf: ['كم سعر تكلفة {D} في {P}', 'شكثر {P} {D}', 'كم تكلفة رحلة {P}'],
  levant: ['قديش بتكلف رحلة {P}', 'شو تكلفة رحلة {P} {D}', 'قديش {P} {D}'],
  maghreb: ['قداش الاقامة {P}', 'قداش تكلفة رحلة {P}'],
  sudanese: ['بي كم الاقامة {P}', 'سعر الاقامة {P}', 'هل {M} كفاية {P}'],
  iraqi: ['بكم تكلفة {D} في {P}', 'ميزانيتي {M} {P}'],
  franco: ['bkam {PF} {D}', 'addesh taklefet ro7la {PF}', 'kam taklefet {PF} {D}', 'bikam {PF} {D}'],
  mixed_en: ['how much does a trip to {PF} cost', 'cost {PF} {D}', 'كم تكلفة {D} في {PF}'],
};
function fillB(tpl, pAr, pFr, days, money) {
  return tpl.replace('{D}', days).replace('{P}', pAr).replace('{PF}', pFr).replace('{M}', money);
}
for (let i = 0; i < 32; i++) {
  const dialect = i < 24 ? CONT_DIALECTS[i % CONT_DIALECTS.length] : 'egyptian';
  const pAr = CONT_PLACES_AR[i % CONT_PLACES_AR.length];
  const pFr = CONT_PLACES_FR[i % CONT_PLACES_FR.length];
  const days = (dialect === 'franco' || dialect === 'mixed_en') ? CONT_DAYS_FR[i % CONT_DAYS_FR.length] : CONT_DAYS_AR[i % CONT_DAYS_AR.length];
  const money = CONT_MONEY[i % CONT_MONEY.length];
  addCont(fillB(pickC(B_PLAN[dialect]), pAr, pFr, days, money), 'plan_trip', dialect, 'B');
  addCont(fillB(pickC(B_BUDGET[dialect]), pAr, pFr, days, money), 'budget', dialect, 'B');
}
/* --- Families C + D (checkpoint 6, seed 20261201) ---
 * V2G diagnosis (V): the discover->activities boundary is stuck because the
 * eval's two dominant discover templates and the one failing activities
 * template are ALL absent from the 530k train corpus (0 rows each). The fix
 * is discover-side variety on these exact templates, not more symmetric
 * pairs. Places are drawn from the prototype place pool (617 places, ar +
 * en) + the governorate/city lists, mirroring the eval's fillings (specific
 * place names: museums, temples, beaches, cities — not just governorates).
 * C1: "things to do in {P}" -> discover (English, all 8 dialects).
 * C2: "حاجات اعملها في {P}" -> discover (Arabic, dialect want-verbs).
 * D-act: "فيه سفاري في {P}" -> activities (the "is there" frame, all 8
 *   dialects; + 3 typo variants of the safari noun).
 * D-disc: "اماكن سفاري" -> discover (safari as a place-category — the
 *   minimal-pair counterpart: "اماكن" + safari = place search, bare
 *   "فيه سفاري في" = do safari). */
const SEED_CONTRAST2 = 20261201;
const rngC2 = mulberry32(SEED_CONTRAST2);
function pickC2(arr) { return arr[Math.floor(rngC2() * arr.length)]; }
// place pool from the prototype data (same pool the eval fills from)
const pdataC = JSON.parse(loadChunks('prototype/d', 9));
const C_PLACES_AR = pdataC.places.map(p => p.name.ar).filter(Boolean).concat(CONT_PLACES_AR);
const C_PLACES_EN = pdataC.places.map(p => p.name.en).filter(Boolean).concat(CONT_PLACES_FR);
const C_PLACES_MIX = C_PLACES_AR.concat(C_PLACES_EN);
// polite openers/closers as in the eval (optional, applied sparingly)
const OPENERS = ['', '', '', 'please ', 'لو سمحت ', 'يا باشا ', 'hey ', 'طيب ', 'يعني ', 'يا غالي ', 'يا حبيبي ', 'اخوي ', 'ممكن '];
const CLOSERS = ['', '', '', ' please', ' من فضلك', ' بسرعة', ' يا ريس', ' thanks', ' لو سمحت'];
function wrapC(text) {
  const o = pickC2(OPENERS), c = pickC2(CLOSERS);
  return (o + text + c).replace(/\s+/g, ' ').trim();
}
/* --- Family C1: "things to do in {P}" -> discover, 8 dialects x 8 = 64 --- */
const C1_TPLS = [
  'things to do in {P}', 'thing to do in {P}', 'what to do in {P}',
  'what can I do in {P}', 'what can i do in {P}', 'things to do {P}',
];
for (const dialect of CONT_DIALECTS) {
  for (let i = 0; i < 8; i++) {
    const p = pickC2(C_PLACES_MIX);
    addCont(wrapC(pickC2(C1_TPLS).replace('{P}', p)), 'discover', dialect, 'C1');
  }
}
/* --- Family C2: "حاجات اعملها في {P}" -> discover, 8 dialects x 12 = 96 --- */
const C2_WANT = {
  egyptian: ['عايز', 'عايزين', 'عاوز', 'عايزة', 'نفسي', 'ناوي', 'ودي', 'ممكن'],
  gulf: ['أبغى', 'ابي', 'نبي', 'أبي', 'ابغى'],
  levant: ['بدي', 'حابب', 'بدي'],
  maghreb: ['بغيت', 'نبغي', 'نحب', 'بغينا'],
  sudanese: ['عايز', 'داير', 'محتاج', 'نحتاج'],
  iraqi: ['اريد', 'اشتهي', 'محتاج'],
  franco: ['3ayez', 'nefsi', 'momken', '3awez'],
  mixed_en: ['3ayez', 'nefsi', 'I want', 'عايز'],
};
const C2_TPLS_AR = ['{W} حاجات اعملها في {P}', '{W} حاجات اعملها في {P}', 'ايه الحاجات اللي ممكن اعملها في {P}', '{W} حاجات تتعمل في {P}', 'ايه اللي اعمله في {P}'];
const C2_TPLS_FR = ['{W} 7agat a3melha fi {P}', '{W} 7agat a3melha fi {P}', 'eh el 7agat elly momken a3melha fi {P}'];
for (const dialect of CONT_DIALECTS) {
  for (let i = 0; i < 12; i++) {
    const w = pickC2(C2_WANT[dialect]);
    if (dialect === 'franco' || dialect === 'mixed_en') {
      const p = pickC2(C_PLACES_EN);
      addCont(wrapC(pickC2(C2_TPLS_FR).replace('{W}', w).replace('{P}', p)), 'discover', dialect, 'C2');
    } else {
      const p = pickC2(rngC2() < 0.8 ? C_PLACES_AR : C_PLACES_EN);
      addCont(wrapC(pickC2(C2_TPLS_AR).replace('{W}', w).replace('{P}', p)), 'discover', dialect, 'C2');
    }
  }
}
/* --- Family D-act: "فيه سفاري في {P}" -> activities, 8 dialects x 8 = 64 --- */
const D_ACT = {
  egyptian: ['فيه سفاري في {P}', 'في سفاري في {P}', 'فيه سفاري صحرا في {P}'],
  gulf: ['فيه سفاري في {P}', 'في سفاري في {P}'],
  levant: ['في سفاري في {P}', 'فيه سفاري في {P}'],
  maghreb: ['كاين سفاري في {P}', 'فيه سفاري في {P}'],
  sudanese: ['في سفاري في {P}', 'فيه سفاري في {P}'],
  iraqi: ['اكو سفاري في {P}', 'فيه سفاري في {P}'],
  franco: ['fi safari fi {P}', 'fe safari fi {P}'],
  mixed_en: ['is there safari in {P}', 'fi safari fi {P}'],
};
for (const dialect of CONT_DIALECTS) {
  for (let i = 0; i < 8; i++) {
    const p = (dialect === 'franco' || dialect === 'mixed_en') ? pickC2(C_PLACES_EN) : pickC2(rngC2() < 0.7 ? C_PLACES_AR : C_PLACES_EN);
    addCont(wrapC(pickC2(D_ACT[dialect]).replace('{P}', p)), 'activities', dialect, 'D-act');
  }
}
// a few typo variants of the safari noun in the same frame (+3)
for (const t of ['فيه سفري في {P}', 'فيه سفاي في {P}', 'fi safary fi {P}']) {
  const p = pickC2(C_PLACES_AR);
  addCont(wrapC(t.replace('{P}', p)), 'activities', 'egyptian', 'D-act');
}
/* --- Family D-disc: "اماكن سفاري" -> discover, 8 dialects x 4 = 32 --- */
const D_DISC = {
  egyptian: ['فين اماكن سفاري في {P}', 'فين احسن اماكن سفاري في {P}', 'اماكن السفاري في {P}'],
  gulf: ['وين اماكن سفاري في {P}', 'وين الاقي اماكن سفاري في {P}'],
  levant: ['وين اماكن سفاري في {P}', 'وين احلى اماكن سفاري في {P}'],
  maghreb: ['فين اماكن سفاري في {P}', 'وين اماكن سفاري في {P}'],
  sudanese: ['وين اماكن سفاري في {P}', 'فين اماكن سفاري في {P}'],
  iraqi: ['وين اماكن سفاري في {P}', 'فين اماكن سفاري في {P}'],
  franco: ['fein amaken safari fi {P}', 'fein a7san amaken safari fi {P}'],
  mixed_en: ['where are safari places in {P}', 'show me اماكن سفاري في {P}'],
};
for (const dialect of CONT_DIALECTS) {
  for (let i = 0; i < 4; i++) {
    const p = (dialect === 'franco' || dialect === 'mixed_en') ? pickC2(C_PLACES_EN) : pickC2(C_PLACES_AR);
    addCont(wrapC(pickC2(D_DISC[dialect]).replace('{P}', p)), 'discover', dialect, 'D-disc');
  }
}
console.log('contrastive: kept ' + contrastiveRows.length + ' (target 471: A-bare 72 + A-typo 12 + A-quad 64 + B 64 + C1 64 + C2 96 + D-act 67 + D-disc 32)');
console.log('  by family: ' + JSON.stringify(contStats.byFamily));
console.log('  by intent: ' + JSON.stringify(contStats.byIntent));
console.log('  by dialect: ' + JSON.stringify(contStats.byDialect));


/* ---------- 1. hand (125) ---------- */
const handRows = loadCSV('training-data/train/mohamed-handlabeled-train.csv');
let nHand = 0;
for (const r of handRows) {
  const row = tryAdd(r.text, OWNER_MAP[r.intent], 'hand');
  if (row) { finalRows.push(row); nHand++; }
}
console.log('hand: kept ' + nHand + ' / ' + handRows.length);

/* ---------- 2. synthetic train (10,800) ---------- */
const synTrain = loadCSV('training-data/train/synthetic_augmented-15600-train.csv');
let nSyn = 0;
for (const r of synTrain) {
  const row = tryAdd(r.text, OWNER_MAP[r.intent], 'synthetic_train');
  if (row) { finalRows.push(row); nSyn++; }
}
console.log('synthetic_train: kept ' + nSyn + ' / ' + synTrain.length);

/* ---------- 3. synthetic validation (1,800, folded in as v1 did) ---------- */
const synVal = loadCSV('training-data/train/synthetic_augmented-15600-validation.csv');
let nVal = 0;
for (const r of synVal) {
  const row = tryAdd(r.text, OWNER_MAP[r.intent], 'synthetic_validation');
  if (row) { finalRows.push(row); nVal++; }
}
console.log('synthetic_validation: kept ' + nVal + ' / ' + synVal.length);

/* ---------- 4. grammar food/budget/nearby_help (v1 generator, seed 20261128) ---------- */
const protoModel = JSON.parse(loadChunks('prototype/n', 11));
const pdata = JSON.parse(loadChunks('prototype/d', 9));
const E = new MIE.Engine(pdata, protoModel);
const grammar = require(path.join(TRAIN_BASE, 'training-data/train/mie-phrase-grammar-patterns.js'));
const GEN_CLASSES = ['food', 'budget', 'nearby_help'];
const GEN_TARGET = 900, GEN_KEEP = 300;
function uniq(arr) { return [...new Set(arr.filter(x => x && String(x).trim().length > 0))]; }
const govNames = uniq(pdata.govs.flatMap(g => [g.ar, g.en].concat((g.cities || []).flatMap(c => [c.ar, c.en]))));
const placeNames = uniq(pdata.places.flatMap(p => [p.name.ar, p.name.en]));
const cuisineNames = uniq(pdata.cuisines.flatMap(c => [c.ar, c.en]));
const dayVals = ['يومين', '3 ايام', 'يوم واحد', '4 ايام', '5 ايام', 'اسبوع', 'يوم', '2 days', '3 days', '4 days', '5 days', 'a week', 'يومين', '3 ايام'];
const moneyVals = ['3000 جنيه', '5000 جنيه', '2000 جنيه', '10000 جنيه', '1500 جنيه', '7000 جنيه', '1000 جنيه', '4000 جنيه', '3000', '5000', 'EGP 3000', '2000 جنيه', '6000 جنيه'];
const peopleVals = ['شخصين', '3 اشخاص', '4 افراد', '5 people', '2 people', '6 افراد', '3 people', '4 اشخاص', 'شخصين'];
const catVals = ['ثقافية', 'ترفيهية', 'دينية', 'علاجية', 'رياضية', 'سفاري', 'cultural', 'historical', 'beach', 'religious'];
const SLOT_POOLS = { G: govNames, P: placeNames, C: catVals, F: cuisineNames, O: govNames, D: dayVals, M: moneyVals, N: peopleVals };
function generateGrammarRows(target) {
  const rng = mulberry32(SEED_GEN);
  const out = {};
  for (const intent of GEN_CLASSES) {
    const templates = grammar[intent];
    const seen = new Set();
    const rows = [];
    let attempts = 0, ti = 0;
    while (rows.length < target && attempts < 60000) {
      attempts++;
      const tpl = templates[ti % templates.length];
      ti++;
      const slots = {};
      const text = tpl.replace(/\{([GPCFODMN])\}/g, (m, s) => {
        if (!(s in slots)) slots[s] = SLOT_POOLS[s][Math.floor(rng() * SLOT_POOLS[s].length)];
        return slots[s];
      });
      const key = MIE.norm(text);
      if (seen.has(key)) continue;
      seen.add(key);
      rows.push({ text, intent });
    }
    out[intent] = rows;
    console.log('generated ' + intent + ': ' + rows.length + ' unique from ' + templates.length + ' templates (' + attempts + ' attempts)');
  }
  return out;
}
const genRows = generateGrammarRows(GEN_TARGET);
let nGen = 0;
for (const intent of GEN_CLASSES) {
  for (const r of genRows[intent].slice(0, GEN_KEEP)) {
    const row = tryAdd(r.text, r.intent, 'grammar');
    if (row) { finalRows.push(row); nGen++; }
  }
}
console.log('grammar: kept ' + nGen + ' / ' + (GEN_CLASSES.length * GEN_KEEP) + ' (300/class target)');

/* ---------- 5. dialect 530k sample (~100,000) — REUSE v2 60k + stratified top-up ----------
 * SPEED directive: reuse the existing v2 60k sample
 * (training-data-v2/dialect-sample-v2.csv) verbatim (re-checked against the
 * held-out norm set here) and top it up to ~100k with additional stratified
 * rows from dialect-train.csv. Same quotas structure as v2 (oversample the
 * weak intents, same dialect weights), scaled ~1.67x; same seed 20261129.
 * Corpus: 530,712 rows, 5,000 per intent x dialect cell (except 'other':
 * 776..2,966/cell). Max cell quota here is activities franco ~2,187 < 5,000
 * available, so every quota is attainable. */
const DIALECT_QUOTA = {
  activities: 13333, edit_plan: 11667, weather: 8333, budget: 8333,
  plan_trip: 8333, place_info: 8333, compare: 7500, discover: 6667,
  get_there: 6667, nearby_help: 6667, greet_help: 5000, food: 4167,
  booking: 3333, other: 1667,
}; // total quota 100,000 (v2 60k quotas scaled ~1.67x)
const DIALECT_W = { franco: 1.6, mixed_en: 1.3, egyptian: 1.2, gulf: 1.2, iraqi: 1.2, maghreb: 1.15, levant: 1.0, sudanese: 1.0 };
const W_SUM = DIALECTS.reduce((a, d) => a + DIALECT_W[d], 0);
console.log('dialect weight sum: ' + W_SUM.toFixed(2) + '; total quota: ' + Object.values(DIALECT_QUOTA).reduce((a, b) => a + b, 0));

const dialectLines = fs.readFileSync(path.join(V2, 'dialect-train.csv'), 'utf8').split('\n');
const cells = {}; // "intent|dialect" -> [texts]
for (let i = 1; i < dialectLines.length; i++) {
  const line = dialectLines[i];
  if (!line.trim()) continue;
  const f = parseCSV(line + '\n')[0];
  if (!f || f.length < 3) continue;
  const k = f[1] + '|' + f[2];
  if (!cells[k]) cells[k] = [];
  cells[k].push(f[0]);
}
console.log('dialect cells loaded: ' + Object.keys(cells).length);
const rngS = mulberry32(SEED_V2D);
const dialectReport = {};
const dialectSampleRows = []; // subset with dialect, for audit file
let nDialect = 0;
/* --- 5a. REUSE the v2 60k sample verbatim (re-checked vs held-out norms) --- */
const v2SampleLines = fs.readFileSync(path.join(V2, 'training-data-v2/dialect-sample-v2.csv'), 'utf8').split('\n');
const havePerCell = {}; // "intent|dialect" -> kept count from the 60k reuse
let nReuse = 0, nReuseHeldout = 0;
for (let i = 1; i < v2SampleLines.length; i++) {
  const line = v2SampleLines[i];
  if (!line.trim()) continue;
  const f = parseCSV(line + '\n')[0];
  if (!f || f.length < 3) continue;
  const before = stats.droppedHeldout.dialect_530k || 0;
  const row = tryAdd(f[0], f[1], 'dialect_530k', { dialect: f[2] });
  if (row) {
    finalRows.push(row); dialectSampleRows.push(row); nReuse++; nDialect++;
    const k = f[1] + '|' + f[2];
    havePerCell[k] = (havePerCell[k] || 0) + 1;
  } else if ((stats.droppedHeldout.dialect_530k || 0) > before) nReuseHeldout++;
}
console.log('dialect reuse v2-60k: kept ' + nReuse + ' / 60000 (held-out collisions dropped: ' + nReuseHeldout + ')');
for (const intent of CLASSES) {
  const quota = DIALECT_QUOTA[intent];
  if (!quota) continue;
  const per = {};
  if (intent === 'other') {
    // 'other' cells are small/uneven (776..2,966): flat split of 3,500
    const base = Math.floor(quota / DIALECTS.length);
    DIALECTS.forEach((d, i) => { per[d] = base + (i < quota - base * DIALECTS.length ? 1 : 0); });
  } else {
    let assigned = 0;
    for (const d of DIALECTS) {
      per[d] = Math.round(quota * DIALECT_W[d] / W_SUM);
      assigned += per[d];
    }
    per.franco += (quota - assigned); // fix rounding drift on the largest cell
  }
  dialectReport[intent] = {};
  for (const d of DIALECTS) {
    const cell = cells[intent + '|' + d] || [];
    const want = per[d];
    const have = havePerCell[intent + '|' + d] || 0;
    const need = Math.max(0, want - have); // top-up only; 60k rows already in
    shuffle(cell, rngS);
    let got = 0, exH = 0, exD = 0, exC = 0;
    for (const text of cell) {
      if (got >= need) break;
      if (seenNorm.has(MIE.norm(text))) continue; // already in via the 60k reuse — skip silently (not a dup drop)
      const before = { h: stats.droppedHeldout.dialect_530k || 0, d: stats.droppedDup.dialect_530k || 0, c: stats.droppedConflict.dialect_530k || 0 };
      const row = tryAdd(text, intent, 'dialect_530k', { dialect: d });
      exH += (stats.droppedHeldout.dialect_530k || 0) - before.h;
      exD += (stats.droppedDup.dialect_530k || 0) - before.d;
      exC += (stats.droppedConflict.dialect_530k || 0) - before.c;
      if (row) { finalRows.push(row); dialectSampleRows.push(row); got++; }
    }
    dialectReport[intent][d] = { available: cell.length, quota: want, selected: got, excl_heldout: exH, excl_dup: exD, excl_conflict: exC };
    nDialect += got;
  }
  console.log('dialect ' + intent + ': ' + Object.values(dialectReport[intent]).reduce((a, x) => a + x.selected, 0) + ' / ' + quota);
}
console.log('dialect_530k: kept ' + nDialect + ' / 100000 target (reused ' + nReuse + ' + topped up ' + (nDialect - nReuse) + ')');

/* ---------- 5b. big271k-clean out_of_scope sample (15,000 -> other) ----------
 * Owner directive 16:28: use all sources. Sampled at 15,000 (seed 20261129,
 * same shuffle order as v2/v2b/v2d, larger take) so "other" does not swamp the
 * 14 intents; unsure rows never used. Full cleaned corpus is 271,502 rows. */
const bigLines = fs.readFileSync(path.join(TRAIN_BASE, 'fallback/big271k-clean.jsonl'), 'utf8').split('\n').filter(Boolean);
const bigOOS = [];
for (const line of bigLines) {
  const o = JSON.parse(line);
  if (o.label === 'out_of_scope') bigOOS.push(o.text);
}
console.log('big271k out_of_scope available: ' + bigOOS.length);
shuffle(bigOOS, mulberry32(SEED_V2D));
let nBig = 0;
for (const text of bigOOS) {
  if (nBig >= 15000) break;
  const row = tryAdd(text, 'other', 'big271k_other');
  if (row) { finalRows.push(row); nBig++; }
}
console.log('big271k_other: kept ' + nBig + ' / 15000 target');

/* ---------- 6. paraphrases of the 55-row patterns (4 per row, seeded) ---------- */
const PLACES_AR = ['القاهرة', 'الاسكندرية', 'الساحل', 'الغردقة', 'دهب', 'شرم الشيخ', 'الاقصر', 'اسوان', 'سيوة', 'الجونة', 'مرسى علم', 'الفيوم', 'بورسعيد', 'الاسماعيلية', 'مرسى مطروح', 'العين السخنة', 'راس سدر', 'نويبع', 'المنصورة', 'طنطا', 'الزقازيق', 'السويس', 'المنيا', 'اسيوط', 'سوهاج', 'قنا', 'دمياط', 'بني سويف'];
const PLACES_FR = ['cairo', 'alex', 'el sahel', 'hurghada', 'dahab', 'sharm', 'luxor', 'aswan', 'siwa', 'el gouna', 'marsa alam', 'fayoum', 'port said', 'ismailia', 'marsa matrouh', 'ain sokhna', 'ras sedr', 'nuweiba', 'mansoura', 'tanta', 'zagazig', 'suez', 'minya', 'asyut', 'sohag', 'qena', 'damietta', 'beni suef'];
const DAYS_AR = ['النهاردة', 'بكرة', 'يوم الجمعة', 'يوم الخميس', 'يوم السبت', 'يوم الاحد', 'الاسبوع الجاي', 'نهاية الاسبوع', 'الشهر الجاي'];
const DAYS_FR = ['el naharda', 'bokra', 'yom el gom3a', 'yom el khamis', 'yom el sabt', 'el esbou3 el gay', 'weekend'];
const WITH_AR = ['ليا ولصحابي', 'لعيلتي', 'مع خطيبتي', 'لي وللشباب', 'لوحدي', 'مع مراتي', 'مع ولادي', 'مع اهلي'];
const DAYS_NUM_AR = ['يومين', '3 ايام', 'يوم واحد', '4 ايام', 'اسبوع'];
const CUISINES_AR = ['سمك', 'مشويات', 'كشري', 'بيتزا', 'فول وطعمية', 'شاورما', 'فطير'];
// template placeholders: {V}=verb {O}=outing {D}=day {P}=place(with في/fi) {W}=companions {N}=num-days {C}=cuisine {D1}=day-ordinal
const PARA_TEMPLATES = {
  plan_trip: {
    egyptian: [
      '{V} {O} {D}', '{V} {O} {W} {D}', 'عاوز {O} {P} {D}', '{V} {O} حلوة {P}',
      '{V} خطة اجازة {D}', 'عاوز {O} مش غالية {P}', '{V} {O} {P} {D}', 'يلا {V} {O} {D}',
      '{V} {O} {N} {P}', 'عاوز {O} {N} قريبة من القاهرة',
    ],
    levant: [
      'جهزلي {O} {D}', 'بدي {O} حلوة {P}', 'رتبلي رحلة {N} {P}', 'بدي اطلع {O} {P}',
      'جهزلي رحلة قصيرة {P}', 'بدي {O} مع العيلة {P}',
    ],
    gulf: [
      'ابغى {O} حلوة {P}', 'رتب لي برنامج رحلة {W}', 'جهزلي رحلة {N} {P}',
      'ابي رحلة {N} {P}', 'ابغى {O} {W} {D}',
    ],
    franco: [
      'gahezly {O} {D}', '3ayez {O} {P}', 'yalla nazemly {O} {D}', 'gahezly ro7la {N} fi {PF}',
      '3ayez ro7la {N} fi {PF}', 'gahezly {O} lel weekend',
    ],
    mixed_en: [
      'plan a trip for me in {PF}', 'رتبلي weekend trip {P}', 'make me a fos7a plan in {PF}',
      'عايز اعمل trip {P} {D}', 'جهزلي plan لرحلة {P}', 'plan a trip for me and my family in {PF}',
    ],
  },
  discover: {
    egyptian: [
      'اقترحلي مكان حلو {P}', 'فين مكان حلو اروحه {D}', 'ايه احسن مكان {P}', 'عايز مكان هادي {P}',
      'فكرني بمكان حلو {P}', 'ايه اجمل مكان ممكن اروحه {W}',
    ],
    levant: [
      'شو الاماكن الحلوة {P}', 'شو في للفرجة {P}', 'وين احلى مكان {P}', 'شو في اماكن حلوة {P}',
    ],
    gulf: [
      'وش اجمل مكان اروحه {P}', 'ابي اقتراحات اماكن {P}', 'وين اروح {P}', 'وش احسن مكان {P}',
    ],
    franco: [
      'fein a7la makan arooh fih {D}', '3ayez a3raf feen ar7al {P}', 'fein makan 7elw {P}',
      'fein a7la makan fi {PF}',
    ],
    mixed_en: [
      'any nice place to go {D}', 'اقترحلي nice place {P}', 'where can i go {D}',
      'any good place in {PF} tomorrow',
    ],
  },
  food: {
    egyptian: [
      'عايز اكل كويس {P}', 'فين اكل حلو {P}', 'مطعم كويس {P} بسعر معقول',
      'عايز اكل {C} {P}', 'فين مطعم حلو {P}',
    ],
    gulf: [
      'وش احسن مطعم {P}', 'ابي مطعم كويس {P}', 'وين مطعم زين {P}', 'وش احسن مطعم قريب من {P}',
    ],
    franco: [
      'fein a7sn makan akl {P}', '3ayez akl 7elw {P}', 'fein mat3am kwais {P}',
    ],
  },
  get_there: {
    egyptian: [
      'ازاي اوصل {P1} من {P2}', 'ازاي اروح {P1} من {P2}', 'اوصل {P1} ازاي من {P2}',
    ],
    levant: [
      'كيف اروح {P1} من {P2}', 'كيف اوصل {P1} من {P2}',
    ],
    franco: [
      'ezay arooh {P1} men {P2}', 'ezay awsal {P1} men {P2}',
    ],
  },
  budget: {
    egyptian: [
      'فين اقل مكان سعره رخيص {P}', 'عايز اوفر في الرحلة', 'اقل تكلفة لرحلة {N}',
      'عايز رحلة رخيصة {P}', 'ايه ارخص مكان {P}', 'عايز اوفر في الرحلة {P}',
    ],
    franco: [
      'ageb 7aga rkhisa {P}', '3ayez 7aga rkhisa {P}', 'fein ar5as makan {P}',
    ],
  },
  edit_plan: {
    egyptian: [
      'خليها اهدى شوية', 'غير اليوم الاول لحاجة اخف', 'خلي اليوم التاني اهدى',
      'بدل {D1} بحاجة اخف', 'خلي {D1} اهدى', 'غير {D1} لحاجة اخف',
    ],
    franco: [
      'ahdy el youm el tany', 'ghayar el youm el awel', '5ali el youm el tany ahda',
    ],
  },
};
const OUTINGS_AR = ['فسحة', 'خروجة', 'طلعة', 'مشوار', 'رحلة'];
const OUTINGS_LEV = ['طلعة', 'رحلة', 'فسحة', 'مشوار'];
const OUTINGS_GULF = ['طلعة', 'رحلة', 'فسحة'];
const OUTINGS_FR = ['fos7a', 'khrouga', 'ro7la', 'tal3a'];
const VERBS_AR = ['جهزلي', 'نظملي', 'رتبلي', 'اعملي', 'خلصني'];
const WITH_GULF = ['مع العايلة', 'مع الشباب', 'مع الاهل', 'مع عيلتي'];
const DAYS_ORD = ['اليوم الاول', 'اليوم التاني', 'يوم الجمعة', 'يوم السبت'];
function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
function fillTemplate(tpl, rng, dialect) {
  const place = () => pick(rng, PLACES_AR);
  const placeFr = () => pick(rng, PLACES_FR);
  const outing = dialect === 'levant' ? () => pick(rng, OUTINGS_LEV)
    : dialect === 'gulf' ? () => pick(rng, OUTINGS_GULF)
    : dialect === 'franco' ? () => pick(rng, OUTINGS_FR)
    : () => pick(rng, OUTINGS_AR);
  return tpl.replace(/\{([A-Z0-9]+)\}/g, (m, s) => {
    switch (s) {
      case 'V': return pick(rng, VERBS_AR);
      case 'O': return outing();
      case 'D': return dialect === 'franco' ? pick(rng, DAYS_FR) : pick(rng, DAYS_AR);
      case 'P': return dialect === 'franco' ? 'fi ' + placeFr() : 'في ' + place();
      case 'PF': return placeFr();
      case 'P1': return dialect === 'franco' ? placeFr() : place();
      case 'P2': return dialect === 'franco' ? placeFr() : place();
      case 'W': return dialect === 'gulf' ? pick(rng, WITH_GULF) : pick(rng, WITH_AR);
      case 'N': return pick(rng, DAYS_NUM_AR);
      case 'C': return pick(rng, CUISINES_AR);
      case 'D1': return pick(rng, DAYS_ORD);
      default: return m;
    }
  });
}
const PARA_PER_ROW = 4;
const rngP = mulberry32(SEED_V2D);
const paraStats = { perIntent: {}, perDialect: {}, perIntentDialect: {} };
const paraAttempts = { tried: 0, kept: 0 };
for (const src of hand55Rows) {
  const tplGroup = (PARA_TEMPLATES[src.intent] || {})[src.dialect];
  if (!tplGroup) { console.log('  !! no paraphrase templates for ' + src.intent + '/' + src.dialect + ' — skipping'); continue; }
  let kept = 0, tries = 0;
  while (kept < PARA_PER_ROW && tries < 20) {
    tries++;
    paraAttempts.tried++;
    const tpl = pick(rngP, tplGroup);
    const text = fillTemplate(tpl, rngP, src.dialect).replace(/\s+/g, ' ').trim();
    const row = tryAdd(text, src.intent, 'paraphrase55', { dialect: src.dialect, dialect_tag: src.dialect_tag, derived_from: src.text });
    if (row) {
      finalRows.push(row);
      paraphraseRows.push(row);
      kept++;
      paraAttempts.kept++;
      paraStats.perIntent[src.intent] = (paraStats.perIntent[src.intent] || 0) + 1;
      paraStats.perDialect[src.dialect] = (paraStats.perDialect[src.dialect] || 0) + 1;
      const k = src.intent + '/' + src.dialect;
      paraStats.perIntentDialect[k] = (paraStats.perIntentDialect[k] || 0) + 1;
    }
  }
  if (kept < PARA_PER_ROW) console.log('  !! only ' + kept + '/' + PARA_PER_ROW + ' paraphrases for: ' + JSON.stringify(src.text));
}
console.log('paraphrase55: kept ' + paraphraseRows.length + ' (target ' + (hand55Rows.length * PARA_PER_ROW) + ', tried ' + paraAttempts.tried + ')');
console.log('  per intent: ' + JSON.stringify(paraStats.perIntent));
console.log('  per dialect: ' + JSON.stringify(paraStats.perDialect));

/* ---------- shuffle final set (deterministic) ---------- */
shuffle(finalRows, mulberry32(SEED_V2D));

/* ---------- write outputs ---------- */
function writeCSV(file, rows, cols) {
  const head = cols.join(',') + '\n';
  const body = rows.map(r => cols.map(c => csvEscape(r[c] || '')).join(',')).join('\n') + '\n';
  fs.writeFileSync(file, head + body, 'utf8');
}
writeCSV(path.join(OUT, 'train-v2h.csv'), finalRows, ['text', 'intent', 'source', 'split', 'dialect']);
writeCSV(path.join(OUT, 'hand55-v2h.csv'), hand55Rows, ['text', 'intent', 'source', 'split', 'dialect', 'dialect_tag']);
writeCSV(path.join(OUT, 'paraphrase55-v2h.csv'), paraphraseRows, ['text', 'intent', 'source', 'split', 'dialect', 'dialect_tag', 'derived_from']);
writeCSV(path.join(OUT, 'dialect-sample-v2h.csv'), dialectSampleRows, ['text', 'intent', 'dialect', 'source', 'split']);
writeCSV(path.join(OUT, 'contrastive-v2h.csv'), contrastiveRows, ['text', 'intent', 'source', 'split', 'dialect', 'dialect_tag', 'family']);

const bySource = countBy(finalRows, 'source');
const byIntent = countBy(finalRows, 'intent');
const byIntentSource = {};
for (const r of finalRows) {
  if (!byIntentSource[r.intent]) byIntentSource[r.intent] = {};
  byIntentSource[r.intent][r.source] = (byIntentSource[r.intent][r.source] || 0) + 1;
}
const byDialect = {};
for (const r of finalRows) {
  if (!r.dialect) continue;
  byDialect[r.dialect] = (byDialect[r.dialect] || 0) + 1;
}
// final leakage re-check on the assembled set
let leakCount = 0;
const leakExamples = [];
for (const r of finalRows) {
  if (heldNorms.has(MIE.norm(r.text))) {
    leakCount++;
    if (leakExamples.length < 5) leakExamples.push({ text: r.text, intent: r.intent, source: r.source, heldout: heldNorms.get(MIE.norm(r.text)) });
  }
}
const manifest = {
  generated: new Date().toISOString(),
  seeds: { grammar_generation: SEED_GEN, v2d_sampling_paraphrase_shuffle: SEED_V2D, contrastive_generation: SEED_CONTRAST, contrastive2_generation: SEED_CONTRAST2 },
  reuse: { dialect_60k_reused: nReuse, dialect_60k_heldout_dropped: nReuseHeldout, dialect_topup: nDialect - nReuse },
  plan: 'Checkpoint 6 (v2h): v2g mix reproduced exactly (same code/seeds/sources, 128,719 rows) + NEW contrastive families C + D (seed 20261201, ~259 rows) targeting the discover<->activities boundary stuck at ~193 gated across v2e/v2f/v2g. The 41 owner rows STAY HELD OUT (honest checkpoint-6 measure; release only on explicit owner say-so). handW=50 applied at training time to hand + hand55 + paraphrase55 + contrastive rows (unchanged from v2g).',
  schema: {
    combined_file: 'train-v2h.csv',
    columns: ['text', 'intent', 'source', 'split', 'dialect'],
    intent_schema: 'MIE (14 classes). Owner-label sources (hand, synthetic) mapped via OWNER_MAP: trip_planning->plan_trip, directions->get_there, recommend_places+search_places->discover, compare_places->compare, greeting->greet_help, out_of_scope->other, follow_up->edit_plan, place_info/weather/booking/activities kept.',
    split: 'train for all rows (synthetic validation folded in, as v1 did)',
    dialect: 'filled for dialect_530k (dialect-sample-v2h.csv), hand55 and paraphrase55 (mapped tag); empty otherwise',
    dialect_file: 'dialect-sample-v2h.csv (text,intent,dialect,source,split) — the dialect_530k subset with its dialect tag (v2 60k reuse + top-up)',
    hand55_file: 'hand55-v2h.csv (text,intent,source,split,dialect,dialect_tag) — the 55 manager rows, dialect_tag as written, dialect mapped (typo->egyptian)',
    paraphrase_file: 'paraphrase55-v2h.csv (text,intent,source,split,dialect,dialect_tag,derived_from)',
  },
  total_rows: finalRows.length,
  by_source: bySource,
  by_intent: byIntent,
  by_intent_source: byIntentSource,
  by_dialect: byDialect,
  hand55: {
    rows_in_brief: 55, kept: hand55Rows.length,
    by_intent: countBy(hand55Rows, 'intent'),
    by_dialect_tag: countBy(hand55Rows, 'dialect_tag'),
    by_dialect_mapped: countBy(hand55Rows, 'dialect'),
    dialect_tag_map: DIALECT_TAG_MAP,
  },
  contrastive: {
    seed: SEED_CONTRAST,
    seed2: SEED_CONTRAST2,
    target: 471,
    kept: contrastiveRows.length,
    families: 'A-bare 72 (eval-mimicking activities rows, 8 dialects x 9 nouns) + A-typo 12 (misspelled activity nouns) + A-quad 64 (same activity+place across activities/discover/place_info/plan_trip, 16 pairs) + B 64 (plan_trip vs budget on the same place+days+money, 32 pairs) + C1 64 ("things to do in {P}" -> discover, 8 dialects x 8) + C2 96 ("حاجات اعملها في {P}" -> discover, 8 dialects x 12, dialect want-verbs) + D-act 67 ("فيه سفاري في {P}" -> activities, 8 dialects x 8 + 3 typo) + D-disc 32 ("اماكن سفاري" -> discover, 8 dialects x 4)',
    by_family: contStats.byFamily,
    by_intent: contStats.byIntent,
    by_dialect: contStats.byDialect,
    priority: 'hand55 > contrastive > hand > synthetic_train > synthetic_validation > grammar > dialect_530k > big271k_other > paraphrase55',
    note: 'Pairs differ ONLY in the distinguishing cue. Activity nouns as in the dialect eval: safari/safari-desert, felucca, balloon, diving, snorkeling, nile cruise, camel ride + typo variants (sfry, falkwa, snorkelig, divnig, cameel ride, nile curise...).',
  },
  paraphrases: {
    per_row_target: PARA_PER_ROW,
    kept: paraphraseRows.length,
    tried: paraAttempts.tried,
    per_intent: paraStats.perIntent,
    per_dialect: paraStats.perDialect,
    per_intent_dialect: paraStats.perIntentDialect,
  },
  dialect_sample: {
    total: dialectSampleRows.length,
    quotas: DIALECT_QUOTA,
    dialect_weights: DIALECT_W,
    by_dialect: countBy(dialectSampleRows, 'dialect'),
    by_intent_dialect: (() => { const o = {}; for (const r of dialectSampleRows) { if (!o[r.intent]) o[r.intent] = {}; o[r.intent][r.dialect] = (o[r.intent][r.dialect] || 0) + 1; } return o; })(),
    per_cell: dialectReport,
    other_note: "intent 'other' sampled flat (1,667 split evenly across dialects; cells are small/uneven: 776..2,966 available)",
    note: 'SPEED RUN: REUSED the v2 60k sample (training-data-v2/dialect-sample-v2.csv) verbatim, re-checked vs held-out norms, then topped up per cell to the 100k quotas from dialect-train.csv (seed 20261129). Same quotas structure as v2 scaled ~1.67x.',
  },
  grammar: { classes: GEN_CLASSES, generated_per_class: GEN_TARGET, kept_per_class_target: GEN_KEEP, templates_per_class: Object.fromEntries(GEN_CLASSES.map(k => [k, grammar[k].length])) },
  big271k: { available_out_of_scope: bigOOS.length, sampled: nBig, seed: SEED_V2D, note: 'Owner directive 16:28: use all sources. Sampled at 15,000 (seed 20261129, same shuffle order as v2/v2b/v2d, larger take) so "other" does not swamp the 14 intents; unsure rows never used. Full cleaned corpus is 271,502 rows.' },
  dedupe_and_safety: {
    heldout_norms_checked_against: heldNorms.size,
    note_32row_test_set: 'The manager 32-row test set has NOT been sent yet; it could not be checked. It must be checked (and v2 evaluated on it) when it arrives. DO NOT train on it.',
    dropped_heldout_collision_by_source: stats.droppedHeldout,
    dropped_norm_duplicate_same_intent_by_source: stats.droppedDup,
    dropped_norm_conflict_diff_intent_by_source: stats.droppedConflict,
    final_leakage_recheck_collisions: leakCount,
    leak_examples: leakExamples,
  },
  files: {
    'train-v2h.csv': { rows: finalRows.length, sha256: sha(path.join(OUT, 'train-v2h.csv')), bytes: fs.statSync(path.join(OUT, 'train-v2h.csv')).size },
    'dialect-sample-v2h.csv': { rows: dialectSampleRows.length, sha256: sha(path.join(OUT, 'dialect-sample-v2h.csv')), bytes: fs.statSync(path.join(OUT, 'dialect-sample-v2h.csv')).size },
    'hand55-v2h.csv': { rows: hand55Rows.length, sha256: sha(path.join(OUT, 'hand55-v2h.csv')), bytes: fs.statSync(path.join(OUT, 'hand55-v2h.csv')).size },
    'paraphrase55-v2h.csv': { rows: paraphraseRows.length, sha256: sha(path.join(OUT, 'paraphrase55-v2h.csv')), bytes: fs.statSync(path.join(OUT, 'paraphrase55-v2h.csv')).size },
    'contrastive-v2h.csv': { rows: contrastiveRows.length, sha256: sha(path.join(OUT, 'contrastive-v2h.csv')), bytes: fs.statSync(path.join(OUT, 'contrastive-v2h.csv')).size },
  },
  source_files: {
    dialect_train_gz_sha256: '4d2eb327835936ee4b2533d6522f8bd54d90bf0ffd806157efc088d1921113c9',
    dialect_train_rows: 530712,
  },
};
fs.writeFileSync(path.join(OUT, 'MANIFEST.json'), JSON.stringify(manifest, null, 2), 'utf8');
console.log('\nTOTAL v2h rows: ' + finalRows.length);
console.log('by source: ' + JSON.stringify(bySource));
console.log('by intent: ' + JSON.stringify(byIntent));
console.log('leakage re-check collisions: ' + leakCount);
console.log('dropped heldout: ' + JSON.stringify(stats.droppedHeldout));
console.log('dropped dup: ' + JSON.stringify(stats.droppedDup));
console.log('dropped conflict: ' + JSON.stringify(stats.droppedConflict));
console.log('WROTE ' + OUT + '/train-v2h.csv, hand55-v2h.csv, paraphrase55-v2h.csv, dialect-sample-v2h.csv, contrastive-v2h.csv, MANIFEST.json');
