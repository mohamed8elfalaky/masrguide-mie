// Synthetic, labeled, dialect-tagged corpus generator. Every row is SYNTHETIC (template x slot), never real user text.
// Usage: node gen_corpus.js OUTDIR TRAIN_N EVAL_N
// Train and eval use DISJOINT template sets AND disjoint slot values (places/govs/numbers) -> eval measures generalisation.
const fs = require('fs'), path = require('path');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'mie-data.json')));
let seed = 987654321; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 };
const pick = a => a[Math.floor(rnd() * a.length)];
const h = s => { let x = 7; for (const c of s) x = (x * 31 + c.charCodeAt(0)) >>> 0; return x };

// ---- dialect lexicons (component words). Franco-Arabic and mixed English included.
const D = {
  egyptian: { want: ['عايز', 'عاوز', 'نفسي', 'محتاج', 'ناوي', 'عايزين', 'عايزة'], go: ['اروح', 'اسافر', 'اطلع', 'انزل'], how: ['ازاي', 'إزاي', 'ازاي اقدر'], hm: ['بكام', 'كام', 'سعر', 'التمن'], wh: ['فين', 'فين ألاقي'], food: ['اكل', 'مطعم', 'اكلة حلوة', 'مكان ناكل فيه'], we: ['الجو', 'الطقس', 'الجو عامل ايه'], gr: ['ازيك', 'صباح الفل', 'اهلا', 'يا هلا', 'عامل ايه'], best: ['احسن', 'افضل', 'الأحلى'], and: ['ولا', 'ولا'], with: ['مع', 'انا و'], nearby: ['قريب', 'جنب', 'حوالين'], cheap: ['ارخص', 'اوفر', 'اقل'], plan: ['رتبلي', 'اعملي', 'جهزلي', 'ظبطلي'], day: ['يوم', 'ايام'], book: ['احجزلي', 'عايز احجز', 'حجز'] },
  gulf: { want: ['أبي', 'ابغى', 'أبغى', 'ودي', 'أحتاج', 'نبي'], go: ['أروح', 'أسافر', 'أطلع', 'أزور'], how: ['كيف', 'شلون', 'كيف اقدر'], hm: ['كم', 'بكم', 'شكثر', 'كم سعر'], wh: ['وين', 'وين الاقي'], food: ['اكل', 'مطعم', 'عشا', 'مكان نتعشى فيه'], we: ['الجو', 'الطقس', 'شلون الجو'], gr: ['هلا', 'السلام عليكم', 'شلونك', 'مرحبا', 'هلا والله'], best: ['أحسن', 'أفضل', 'الأحلى'], and: ['ولا', 'او'], with: ['مع', 'انا و'], nearby: ['قريب', 'جنب', 'حول'], cheap: ['ارخص', 'اوفر', 'اقل'], plan: ['رتب لي', 'سوي لي', 'جهز لي'], day: ['يوم', 'ايام'], book: ['احجز لي', 'أبي احجز', 'حجز'] },
  levant: { want: ['بدي', 'بدّي', 'حابب', 'نفسي', 'بدنا', 'بحب'], go: ['روح', 'سافر', 'اطلع', 'زور'], how: ['كيف', 'شو الطريقة', 'كيف بقدر'], hm: ['قديش', 'كم', 'بكم', 'قديش سعر'], wh: ['وين', 'وين لاقي'], food: ['اكل', 'مطعم', 'مطعم منيح', 'مكان ناكل فيه'], we: ['الطقس', 'الجو', 'كيف الجو'], gr: ['مرحبا', 'كيفك', 'هلا', 'اهلين', 'شو الاخبار'], best: ['احسن', 'افضل', 'الاحلى'], and: ['ولا', 'او'], with: ['مع', 'انا و'], nearby: ['قريب', 'جنب', 'حوالين'], cheap: ['ارخص', 'اوفر', 'اقل'], plan: ['رتبلي', 'جهزلي', 'خطط لي'], day: ['يوم', 'ايام'], book: ['احجزلي', 'بدي احجز', 'حجز'] },
  maghreb: { want: ['بغيت', 'نبغي', 'خاصني', 'نحب', 'بغينا', 'نحتاج'], go: ['نمشي', 'نسافر', 'نروح', 'نزور'], how: ['كيفاش', 'كيف', 'كيفاش نوصل'], hm: ['شحال', 'بشحال', 'قداش', 'بقداش'], wh: ['فين', 'فاين', 'فين نلقى'], food: ['ماكلة', 'مطعم', 'مطعم مزيان', 'فين ناكل'], we: ['الطقس', 'الجو', 'كيفاش الجو'], gr: ['لاباس', 'السلام', 'اهلا', 'صباح الخير', 'كيف داير'], best: ['احسن', 'افضل', 'الاحسن'], and: ['ولا', 'ولا'], with: ['مع', 'انا و'], nearby: ['قريب', 'حدا', 'حدّا'], cheap: ['ارخص', 'اقل', 'ابسط'], plan: ['دير لي', 'خطط لي', 'جهز لي'], day: ['نهار', 'ايام'], book: ['حجز لي', 'بغيت نحجز', 'حجز'] },
  sudanese: { want: ['عايز', 'داير', 'محتاج', 'عايزين', 'عايزة', 'دايرين'], go: ['امشي', 'اسافر', 'اروح', 'اشوف'], how: ['كيف', 'ازاي', 'كيف اقدر'], hm: ['بكم', 'كم', 'بي كم', 'سعر'], wh: ['وين', 'وين الاقي'], food: ['اكل', 'مطعم', 'مطعم كويس', 'مكان نتغدى فيه'], we: ['الجو', 'الطقس', 'الجو كيف'], gr: ['سلام', 'كيفك', 'اهلا', 'ازيك', 'يا هلا'], best: ['احسن', 'افضل', 'الاحلى'], and: ['ولا', 'او'], with: ['مع', 'انا و'], nearby: ['قريب', 'جنب', 'حوالي'], cheap: ['ارخص', 'اقل', 'اوفر'], plan: ['رتب لي', 'سوي لي', 'جهز لي'], day: ['يوم', 'ايام'], book: ['احجز لي', 'داير احجز', 'حجز'] },
  iraqi: { want: ['اريد', 'أريد', 'اشتهي', 'ابي', 'نريد', 'احتاج'], go: ['اروح', 'اسافر', 'اگعد', 'اطلع'], how: ['شلون', 'شلون اگدر', 'شلون اوصل'], hm: ['شكد', 'بيش', 'شكد سعر', 'بكم'], wh: ['وين', 'وين الگي', 'ويني'], food: ['اكل', 'مطعم', 'مطعم زين', 'مكان ناكل بي'], we: ['الجو', 'الطقس', 'شلون الجو'], gr: ['هلا', 'شلونك', 'شخبارك', 'مرحبا', 'هلا بيك'], best: ['احسن', 'افضل', 'الاحلى'], and: ['لو', 'او'], with: ['وياي', 'انا و'], nearby: ['گريب', 'قريب', 'جنب'], cheap: ['ارخص', 'اقل', 'اوفر'], plan: ['رتبلي', 'سويلي', 'جهزلي'], day: ['يوم', 'ايام'], book: ['احجزلي', 'اريد احجز', 'حجز'] },
  franco: { want: ['3ayez', '3awez', 'badi', 'abi', 'bghit', 'nheb', '3ayza', 'bdi', 'ureed'], go: ['arooh', 'asafer', 'rouh', 'nemchi', 'atla3', 'aroh'], how: ['ezay', 'kayf', 'kifash', 'shlon', 'kif', 'ezzay'], hm: ['bikam', 'addesh', 'sh7al', 'kam', 'bkam', 'bish'], wh: ['fen', 'wen', 'fayn', 'wayn'], food: ['akl', 'restaurant', 'mat3am', 'makla', '2akl'], we: ['el gaw', 'el taqs', 'weather', 'el jaw'], gr: ['ezayak', 'ahlan', 'salam', 'marhaba', '3amel eh', 'hala'], best: ['a7sen', 'afdal', 'a7la', 'ahsan'], and: ['wala', 'ow', 'walla'], with: ['ma3', 'ana w'], nearby: ['2oreeb', 'gamb', 'qareeb'], cheap: ['arkhas', 'awfar', 'a2al'], plan: ['rattebli', 'gahezli', 'plan'], day: ['youm', 'ayam'], book: ['e7gezli', 'badi a7gez', 'book'] },
  mixed_en: { want: ['عايز', 'i want', 'محتاج', 'i need', 'نفسي', 'بدي', 'ابغى', 'looking for'], go: ['اروح', 'go', 'اسافر', 'travel', 'اطلع', 'visit'], how: ['how', 'ازاي', 'how do i', 'كيف', 'how can i'], hm: ['how much', 'بكام', 'price', 'كم', 'cost'], wh: ['where', 'فين', 'وين', 'where can i find'], food: ['food', 'اكل', 'restaurant', 'مطعم', 'place to eat'], we: ['weather', 'الجو', 'الطقس', 'temperature'], gr: ['hi', 'hello', 'ازيك', 'hey', 'مرحبا', 'سلام'], best: ['best', 'احسن', 'better', 'افضل'], and: ['or', 'ولا', 'vs'], with: ['with', 'مع', 'انا و'], nearby: ['near', 'قريب', 'close to', 'جنب'], cheap: ['cheaper', 'ارخص', 'less expensive', 'اقل'], plan: ['plan', 'رتبلي', 'organize', 'جهزلي'], day: ['days', 'ايام', 'day', 'يوم'], book: ['book', 'احجزلي', 'reserve', 'حجز'] },
};
const DIALECTS = Object.keys(D);
// ---- templates: split by index parity (train: even, eval: odd) so eval structures are never seen in training.
// slots: {W}{G}{H}{HM}{WH}{F}{WE}{GR}{BEST}{AND}{WITH}{NEAR}{CHEAP}{PLAN}{DAY}{BOOK} dialect words; {X}{Y} place/gov; {N} days; {B} money; {PP} people; {CAT} category; {FD} cuisine
const T = {
  plan_trip: ['{W} {G} {X} {N}', '{PLAN} رحلة {X} {N} {B}', '{W} اعمل خطة {X} {N}', '{W} رحلة {WITH} {PP} {X}', '{PLAN} برنامج {N} في {X} ب {B}', '{X} {N} {B} {PLAN}', '{W} اقضي {N} في {X}', 'plan {N} in {X} for {PP}', '{W} اتفسح {X} {PP}', '{N} {X} {B} خطة', '{PLAN} خطة سفر {X} {PP} {N}', '{W} {G} {X} و {Y} {N}', '{X} {CAT} {N} {PLAN}', 'trip {X} {N} {B}', '{W} رحلة {CAT} {X}', '{PLAN} {N} {X} {PP}'],
  edit_plan: ['{CHEAP} {PLAN}', 'غير اليوم {DAYN} {CHEAP}', 'خليها {CHEAP}', '{CHEAP} شوية', 'شيل {X} من الخطة', 'ضيف {X} لليوم {DAYN}', 'بدل {X} ب {Y}', 'عدل الخطة {CHEAP}', 'خلي الخطة {N}', 'make it {CHEAP}', 'اليوم {DAYN} {CHEAP}', 'غير الخطة {X}', 'قلل الميزانية', 'زود يوم', 'ازاي {CHEAP} الخطة', 'remove {X} from plan'],
  discover: ['{W} اعرف اماكن {CAT} في {X}', '{WH} اماكن {CAT} {X}', 'اقتراحات {CAT} في {X}', '{BEST} اماكن في {X}', 'ايه في {X}', 'things to do in {X}', '{W} اشوف {CAT} {X}', 'اماكن {CAT} {NEAR} {X}', 'ورجيني {X}', '{WH} اماكن حلوة في {X}', 'what to see in {X}', '{X} فيها ايه', '{BEST} {CAT} في {X}', 'show me {CAT} in {X}', 'سياحة {CAT} {X}', '{W} حاجات اعملها في {X}'],
  compare: ['{X} {AND} {Y} {BEST}', '{BEST} {X} {AND} {Y}', 'قارن بين {X} و {Y}', '{X} vs {Y}', 'ايه الفرق بين {X} و {Y}', 'اروح {X} {AND} {Y}', '{W} اعرف {BEST} {X} {AND} {Y}', '{X} ولا {Y} ارخص', 'compare {X} and {Y}', '{X} {AND} {Y} {N}', '{G} {X} {AND} {Y}', 'مقارنة {X} {Y}', '{X} {AND} {Y} للعيلة', '{BEST} للسياحة {X} {AND} {Y}', '{X} or {Y} {BEST}', '{X} {AND} {Y} {B}'],
  get_there: ['{H} اوصل {X}', '{H} {G} {X} من {Y}', '{W} {G} {X} من {Y}', 'من {Y} ل {X}', '{H} اروح {X}', 'طريق {X} من {Y}', 'انا من {Y} {W} {G} {X}', '{WH} موقف {X}', 'how to get to {X} from {Y}', '{HM} الطريق من {Y} ل {X}', 'مواصلات {X} من {Y}', 'اركب منين {X}', '{H} اوصل {X} بالقطر', 'i am from {Y} want to go {X}', '{G} {X} من {Y} بالميكروباص', '{WH} محطة {X}'],
  food: ['{WH} {F} {NEAR} {X}', '{W} {F} {FD} في {X}', '{BEST} {F} {NEAR} {X}', 'restaurants near {X}', '{F} {FD} {NEAR} {X}', '{WH} اكل {FD}', '{W} اكل {FD} {NEAR} {X}', 'where to eat in {X}', '{F} رخيص {X}', '{BEST} مطعم {FD} في {X}', '{W} اتغدى {NEAR} {X}', 'good {FD} food in {X}', '{F} {X}', '{W} {F} {FD}', 'best {FD} {X}', '{WH} {F} حلو {NEAR} {X}'],
  budget: ['{HM} الرحلة {X}', 'ميزانيتي {B} {X}', '{B} تكفي {X}', '{HM} تكلفة {N} في {X}', 'how much for {N} in {X}', '{HM} {X} {PP}', '{B} {X} {N} كفاية', 'تكلفة رحلة {X}', 'budget {B} for {X}', '{HM} {X} {N}', 'عندي {B} {W} {G} {X}', 'هل {B} كفاية', 'التكلفة {PP} {N} {X}', '{HM} الاقامة {X}', 'cost of {X} trip', '{B} {N} {X} هتكفي'],
  place_info: ['{HM} تذكرة {X}', 'مواعيد {X}', '{X} مفتوح امتى', 'ايه هو {X}', 'tell me about {X}', '{HM} الدخول {X}', 'معلومات عن {X}', 'ساعات العمل {X}', 'how much is the ticket {X}', '{X} يستاهل', 'opening hours {X}', 'تاريخ {X}', 'is {X} worth it', '{X} فيه ايه', '{HM} تذكرة {X} للطلبة', 'what is {X}'],
  nearby_help: ['{WH} صيدلية {NEAR} {X}', '{WH} دكتور {NEAR} {X}', 'atm {NEAR} {X}', '{WH} مستشفى {NEAR} {X}', 'pharmacy near {X}', '{WH} بنك {NEAR} {X}', 'محتاج دكتور {NEAR} {X}', '{WH} ماكينة فلوس {X}', 'hospital near {X}', '{WH} بنزينة {NEAR} {X}', '{WH} تاكسي {NEAR} {X}', 'need a doctor near {X}', '{WH} صراف {X}', 'gas station near {X}', '{WH} دورة مياه {NEAR} {X}', '{WH} شرطة {NEAR} {X}'],
  weather: ['{WE} في {X}', '{WE} {X} بكرة', 'weather in {X}', '{WE} {X} النهاردة', 'هتمطر في {X}', '{WE} حر في {X}', '{X} {WE}', 'is it hot in {X}', '{WE} {X} الاسبوع الجاي', 'temperature {X}', '{WE} في {X} في الشتا', 'will it rain in {X}', '{WE} {X} في الصيف', '{WE} ايه في {X}', 'درجة الحرارة {X}', '{WE} هناك'],
  greet_help: ['{GR}', '{GR} انت مين', 'تقدر تعمل ايه', '{GR} ممكن مساعدة', 'what can you do', 'help', '{GR} {W} مساعدة', 'ايه خدماتك', 'hello how are you', 'مساعدة', '{GR} ازاي استخدمك', 'انت بتعمل ايه', '{GR} يا بوت', 'who are you', '{GR} {W} اسأل', 'ممكن تساعدني'],
  booking: ['{BOOK} تذكرة {X}', '{BOOK} فندق {X}', '{BOOK} رحلة {X}', '{W} احجز {X}', 'book a ticket {X}', '{BOOK} طاولة {NEAR} {X}', '{BOOK} سفاري {X}', '{W} احجز جولة {X}', 'reserve a hotel {X}', '{BOOK} {N} {X}', '{BOOK} قطر {X}', '{W} احجز مرشد {X}', 'book tour {X} {PP}', '{BOOK} تذكرة قطر {Y} {X}', '{BOOK} رحلة نيلية {X}', '{W} احجز تذاكر {X} {PP}'],
  activities: ['{W} اغطس في {X}', 'فيه سفاري في {X}', '{W} رحلة بالونات {X}', 'diving in {X}', 'فيه رحلات نيلية {X}', '{W} فلوكة {X}', 'water sports {X}', 'منطاد {X}', '{WH} جت سكي {X}', 'snorkeling {X}', 'رياضات مائية {X}', '{W} سفاري صحرا {X}', '{WH} غطس {X}', 'nile cruise {X}', 'رحلة مراكب {X}', 'camel ride {X}'],
  other: ['مين احسن لاعب كورة', 'ايه اخبار الكورة', 'اكتبلي كود بايثون', 'what is the capital of france', 'سعر الدولار النهاردة', 'اشتري موبايل', 'who won the match', 'احسن موبايل', 'احكيلي نكتة', 'solve 2+2', 'ترجم لي جملة', 'اخبار السياسة', 'احسن لابتوب', 'مين رئيس امريكا', 'tell me a joke', 'وصفة كيكة'],
};
// ---- slots. Disjoint value pools for train vs eval (by hash parity of the value).
const govN = [], placeN = [];
data.govs.forEach(g => { govN.push(g.ar, g.ar.replace(/^ال/, ''), g.en); g.cities.forEach(c => { govN.push(c.ar); govN.push(c.en) }) });
data.places.forEach(p => { if (p.name.ar) placeN.push(p.name.ar); if (p.name.en) placeN.push(p.name.en) });
const FRANCO_PL = ['el qahera', 'masr', 'aswan', 'luxor', 'el iskandariya', 'sharm', 'dahab', 'hurghada', 'siwa', 'fayoum', 'el ahram', 'karnak', 'el matahaf', 'el gouna', 'marsa alam', 'taba', 'nuweiba', 'el 3alamein'];
const allX = Array.from(new Set(govN.concat(placeN).concat(FRANCO_PL))).filter(s => s && s.length > 1);
const poolOf = par => allX.filter(s => h(s) % 2 === par);
const XP = [poolOf(0), poolOf(1)];
const DAYSW = [['يومين', '3 ايام', 'تلات ايام', '4 ايام', 'اسبوع', 'weekend', '2 days', 'يوم واحد', 'خمس ايام'], ['ثلاثة ايام', '٣ أيام', 'four days', 'a week', 'يومين اتنين', '6 ايام', 'one day', 'اسبوعين', 'ليلتين']];
const MONEYW = [['3000 جنيه', '5k', '2000 EGP', '1500 جنيه', '4 الاف جنيه', '800 LE', '2500 جنيه', '10 الاف جنيه'], ['٣٥٠٠ جنيه', '6k', '1000 egp', '7 الاف جنيه', '1200 جنيه', '9000 جنيه', '500 جنيه', '4500 LE']];
const PEOPLEW = [['3 اشخاص', 'اصحابي', 'عيلتي', '4 افراد', 'انا ومراتي', 'my friends', '2 people'], ['خمس اشخاص', 'اولادي', 'صحابي', '6 افراد', 'اسرتي', 'my family', '7 people']];
const CATW = [['تاريخية', 'دينية', 'ترفيهية', 'historical', 'beach', 'سفاري', 'اثرية'], ['ثقافية', 'علاجية', 'رياضية', 'museums', 'desert', 'طبيعية', 'religious']];
const FDW = [['كشري', 'مشويات', 'سمك', 'pizza', 'فراخ', 'egyptian', 'burger'], ['فول وطعمية', 'seafood', 'شاورما', 'kebab', 'حواوشي', 'italian', 'مندي']];
const PRE = ['', '', '', '', 'لو سمحت ', 'يا باشا ', 'ممكن ', 'please ', 'يا غالي ', 'طيب ', 'يعني ', 'hey ', 'اخوي ', 'يا حبيبي '];
const POST = ['', '', '', '', ' لو سمحت', ' please', ' يا ريس', ' بسرعة', ' ؟', '?', ' من فضلك', ' thanks'];
function typo(s) { return s.split(' ').map(w => { if (w.length > 4 && rnd() < 0.1) { const i = 1 + Math.floor(rnd() * (w.length - 2)); const t = rnd(); return t < 0.4 ? w.slice(0, i) + w.slice(i + 1) : t < 0.7 ? w.slice(0, i) + w[i] + w[i] + w.slice(i + 1) : w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2) } return w }).join(' ') }
function fill(tpl, dia, par) {
  const L = D[dia]; let y = pick(XP[par]); let x = pick(XP[par]); if (x === y) y = pick(XP[par]);
  const map = { W: () => pick(L.want), G: () => pick(L.go), H: () => pick(L.how), HM: () => pick(L.hm), WH: () => pick(L.wh), F: () => pick(L.food), WE: () => pick(L.we), GR: () => pick(L.gr), BEST: () => pick(L.best), AND: () => pick(L.and), WITH: () => pick(L.with), NEAR: () => pick(L.nearby), CHEAP: () => pick(L.cheap), PLAN: () => pick(L.plan), BOOK: () => pick(L.book), N: () => pick(DAYSW[par]), B: () => pick(MONEYW[par]), PP: () => pick(PEOPLEW[par]), CAT: () => pick(CATW[par]), FD: () => pick(FDW[par]), DAYN: () => String(1 + Math.floor(rnd() * 5)), X: () => x, Y: () => y };
  let s = tpl.replace(/\{([A-Z]+)\}/g, (_, k) => map[k] ? map[k]() : '');
  s = s.replace(/\s+/g, ' ').trim();
  if (rnd() < 0.5) s = pick(PRE) + s + pick(POST);
  if (rnd() < 0.2) s = typo(s);
  return s.trim();
}
const [, , OUT = '/tmp/corpus', TN = '500000', EN = '10000'] = process.argv; fs.mkdirSync(OUT, { recursive: true });
const classes = Object.keys(T);
function build(n, par, split) {
  const seen = new Set(), rows = []; let tries = 0, cap = n * 12;
  // balanced across dialect x intent; templates restricted to this split's parity
  const cells = []; DIALECTS.forEach(d => classes.forEach(c => cells.push([d, c])));
  const per = Math.ceil(n / cells.length);
  cells.forEach(([d, c]) => {
    const tpls = T[c].filter((_, i) => i % 2 === par); let got = 0, tr = 0;
    while (got < per && tr < per * 40) { tr++; const tpl = pick(tpls); const t = fill(tpl, d, par); if (!t || seen.has(t)) continue; seen.add(t); rows.push([t, c, d, split, T[c].indexOf(tpl)]); got++ }
  });
  return { rows, seen };
}
const tr = build(parseInt(TN), 0, 'train'), ev = build(parseInt(EN), 1, 'eval');
// exact-duplicate guard between train and eval
const evRows = ev.rows.filter(r => !tr.seen.has(r[0]));
const csv = r => JSON.stringify(r[0]) + ',' + r[1] + ',' + r[2] + ',' + r[3] + ',synthetic_template';
const hdr = 'text,intent,dialect,split,source\n';
fs.writeFileSync(path.join(OUT, 'train.csv'), hdr + tr.rows.map(csv).join('\n') + '\n');
fs.writeFileSync(path.join(OUT, 'eval.csv'), hdr + evRows.map(csv).join('\n') + '\n');
console.log('train', tr.rows.length, 'eval', evRows.length, 'dropped-overlap', ev.rows.length - evRows.length);
const byD = {}; tr.rows.forEach(r => byD[r[2]] = (byD[r[2]] || 0) + 1); console.log('train by dialect', JSON.stringify(byD));
const byDe = {}; evRows.forEach(r => byDe[r[2]] = (byDe[r[2]] || 0) + 1); console.log('eval by dialect', JSON.stringify(byDe));
