/* MasrGuide v2.1 | Smart Tourism Platform for Egypt — public site
   Data: Firestore (mg_*) first, bundled data-v2.js fallback (never blocks).
   Photos: verified Wikimedia photos (photos[]); author/license are stored
   in the data but are NEVER rendered on cards or galleries — attribution
   lives only on the Photo Credits page (#/credits).
   Design: warm sand/brown/gold home + trips screens, mobile-first, PWA.
   No admin dashboard here and no link to it anywhere: the admin is
   reachable only by its direct URL, never from this site. */
window.MG = (function(){
"use strict";
const $ = s => document.querySelector(s);
const LS = {
  get(k, d){ try{ const v = localStorage.getItem("mg_"+k); return v==null? d : JSON.parse(v); }catch(e){ return d; } },
  set(k, v){ try{ localStorage.setItem("mg_"+k, JSON.stringify(v)); }catch(e){} }
};
const esc = s => String(s==null?"":s).replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

/* ---------- extra UI strings not in i18n-v2.js (credits page, paywall) ---------- */
const EXTRA_I18N = {
  photoCredits:{ar:"حقوق الصور",en:"Photo credits",fr:"Crédits photos",de:"Bildnachweise",es:"Créditos de fotos",it:"Crediti fotografici",ru:"Авторство фото",zh:"图片来源",ja:"写真クレジット",tr:"Fotoğraf kredileri",pt:"Créditos das fotos"},
  creditsTitle:{ar:"حقوق الصور — إسناد المصورين",en:"Photo credits — photographer attribution",fr:"Crédits photos — attribution des photographes",de:"Bildnachweise — Nennung der Fotografen",es:"Créditos de fotos — atribución a los fotógrafos",it:"Crediti fotografici — attribuzione ai fotografi",ru:"Авторство фото — указание авторов",zh:"图片来源 — 摄影师署名",ja:"写真クレジット — 摄影者への帰属表示",tr:"Fotoğraf kredileri — fotoğrafçı atıfları",pt:"Créditos das fotos — atribuição aos fotógrafos"},
  creditsIntro:{ar:"الصور التالية مرخّصة برخص تتطلب الإسناد (CC-BY / CC-BY-SA)، ونذكر هنا المصوّر والمصدر والترخيص ورابط الصورة الأصلية. الصور برخص CC0 أو الملكية العامة لا تتطلب إسناداً ولا تظهر في هذه القائمة.",en:"The photos below are licensed under licences that require attribution (CC-BY / CC-BY-SA). We list the photographer, source, licence and a link to the original image. Photos under CC0 or Public Domain need no attribution and are not listed here.",fr:"Les photos ci-dessous sont sous des licences exigeant une attribution (CC-BY / CC-BY-SA). Nous indiquons le photographe, la source, la licence et un lien vers l'image originale. Les photos CC0 ou domaine public ne nécessitent pas d'attribution et ne figurent pas ici.",de:"Die folgenden Fotos stehen unter Lizenzen, die eine Namensnennung erfordern (CC-BY / CC-BY-SA). Wir nennen Fotograf, Quelle, Lizenz und einen Link zum Originalbild. Fotos unter CC0 oder Public Domain benötigen keine Nennung und sind hier nicht aufgeführt.",es:"Las fotos siguientes tienen licencias que exigen atribución (CC-BY / CC-BY-SA). Indicamos el fotógrafo, la fuente, la licencia y un enlace a la imagen original. Las fotos CC0 o de dominio público no requieren atribución y no aparecen aquí.",it:"Le foto seguenti sono sotto licenze che richiedono attribuzione (CC-BY / CC-BY-SA). Indichiamo il fotografo, la fonte, la licenza e un collegamento all'immagine originale. Le foto CC0 o di pubblico dominio non richiedono attribuzione e non sono elencate qui.",ru:"Фотографии ниже распространяются по лицензиям, требующим указания авторства (CC-BY / CC-BY-SA). Мы указываем фотографа, источник, лицензию и ссылку на оригинальное изображение. Фото CC0 или общественного достояния не требуют указания авторства и здесь не перечислены.",zh:"以下照片采用需要署名的许可协议（CC-BY / CC-BY-SA）。我们列出摄影师、来源、许可协议及原图链接。CC0 或公有领域照片无需署名，不在此列出。",ja:"以下の写真は、帰属表示が必要なライセンス（CC-BY / CC-BY-SA）の下で提供されています。撮影者、出典、ライセンス、原画像へのリンクを記載しています。CC0またはパブリックドメインの写真は帰属表示が不要のため、ここには掲載していません。",tr:"Aşağıdaki fotoğraflar atıf gerektiren lisanslar (CC-BY / CC-BY-SA) altındadır. Fotoğrafçıyı, kaynağı, lisansı ve orijinal görselin bağlantısını listeliyoruz. CC0 veya kamu malı fotoğraflar atıf gerektirmez ve burada listelenmez.",pt:"As fotos abaixo estão sob licenças que exigem atribuição (CC-BY / CC-BY-SA). Listamos o fotógrafo, a fonte, a licença e um link para a imagem original. Fotos CC0 ou de domínio público não exigem atribuição e não aparecem aqui."},
  creditsNone:{ar:"لا توجد حالياً صور تتطلب إسناداً.",en:"There are currently no photos that require attribution.",fr:"Aucune photo ne nécessite actuellement d'attribution.",de:"Derzeit gibt es keine Fotos, die eine Namensnennung erfordern.",es:"Actualmente no hay fotos que requieran atribución.",it:"Al momento non ci sono foto che richiedono attribuzione.",ru:"Сейчас нет фотографий, требующих указания авторства.",zh:"目前没有需要署名的照片。",ja:"現在、帰属表示が必要な写真はありません。",tr:"Şu anda atıf gerektiren fotoğraf yok.",pt:"Atualmente não há fotos que exijam atribuição."},
  creditsPhotographer:{ar:"المصوّر",en:"Photographer",fr:"Photographe",de:"Fotograf",es:"Fotógrafo",it:"Fotografo",ru:"Фотограф",zh:"摄影师",ja:"撮影者",tr:"Fotoğrafçı",pt:"Fotógrafo"},
  creditsLicense:{ar:"الترخيص",en:"License",fr:"Licence",de:"Lizenz",es:"Licencia",it:"Licenza",ru:"Лицензия",zh:"许可协议",ja:"ライセンス",tr:"Lisans",pt:"Licença"},
  creditsSource:{ar:"المصدر",en:"Source",fr:"Source",de:"Quelle",es:"Fuente",it:"Fonte",ru:"Источник",zh:"来源",ja:"出典",tr:"Kaynak",pt:"Fonte"},
  creditsOriginal:{ar:"الصورة الأصلية",en:"Original image",fr:"Image originale",de:"Originalbild",es:"Imagen original",it:"Immagine originale",ru:"Оригинальное изображение",zh:"原图",ja:"原画像",tr:"Orijinal görsel",pt:"Imagem original"},
  creditsPlace:{ar:"المكان",en:"Place",fr:"Lieu",de:"Ort",es:"Lugar",it:"Luogo",ru:"Место",zh:"地点",ja:"場所",tr:"Yer",pt:"Local"},
  paywallTitle:{ar:"خطط الاشتراك",en:"Subscription plans",fr:"Formules d'abonnement",de:"Abonnement-Pläne",es:"Planes de suscripción",it:"Piani di abbonamento",ru:"Планы подписки",zh:"订阅套餐",ja:"サブスクリプションプラン",tr:"Abonelik planları",pt:"Planos de assinatura"},
  paywallText:{ar:"بعض المحتوى المميز يتطلب اشتراكاً. اختر الخطة المناسبة لك.",en:"Some premium content requires a subscription. Choose the plan that suits you.",fr:"Certains contenus premium nécessitent un abonnement. Choisissez la formule qui vous convient.",de:"Einige Premium-Inhalte erfordern ein Abonnement. Wählen Sie den passenden Tarif.",es:"Algunos contenidos premium requieren suscripción. Elija el plan adecuado.",it:"Alcuni contenuti premium richiedono un abbonamento. Scegli il piano adatto a te.",ru:"Некоторый премиальный контент требует подписки. Выберите подходящий план.",zh:"部分高级内容需要订阅。请选择适合您的套餐。",ja:"一部のプレミアムコンテンツにはサブスクリプションが必要です。あなたに合ったプランをお選びください。",tr:"Bazı premium içerikler abonelik gerektirir. Size uygun planı seçin.",pt:"Alguns conteúdos premium exigem assinatura. Escolha o plano ideal para você."},
  plansTitle:{ar:"الخطط المتاحة",en:"Available plans",fr:"Formules disponibles",de:"Verfügbare Pläne",es:"Planes disponibles",it:"Piani disponibili",ru:"Доступные планы",zh:"可用套餐",ja:"利用可能なプラン",tr:"Mevcut planlar",pt:"Planos disponíveis"},
  subscribe:{ar:"اشترك",en:"Subscribe",fr:"S'abonner",de:"Abonnieren",es:"Suscribirse",it:"Iscriviti",ru:"Подписаться",zh:"订阅",ja:"登録する",tr:"Abone ol",pt:"Assinar"},
  viewAll:{ar:"عرض الكل",en:"View all",fr:"Tout voir",de:"Alle ansehen",es:"Ver todo",it:"Vedi tutto",ru:"Показать все",zh:"查看全部",ja:"すべて見る",tr:"Tümünü gör",pt:"Ver tudo"},
  galleryTitle:{ar:"صور المكان",en:"Place photos",fr:"Photos du lieu",de:"Fotos des Ortes",es:"Fotos del lugar",it:"Foto del luogo",ru:"Фото места",zh:"地点照片",ja:"場所の写真",tr:"Yer fotoğrafları",pt:"Fotos do local"},
  adSponsoredBy:{ar:"برعاية",en:"Sponsored by",fr:"Sponsorisé par",de:"Gesponsert von",es:"Patrocinado por",it:"Sponsorizzato da",ru:"При поддержке",zh:"赞助方",ja:"提供",tr:"Sponsor",pt:"Patrocinado por"},
  openInMaps:{ar:"افتح في الخرائط",en:"Open in Maps",fr:"Ouvrir dans Maps",de:"In Maps öffnen",es:"Abrir en Maps",it:"Apri in Maps",ru:"Открыть в Картах",zh:"在地图中打开",ja:"地図で開く",tr:"Haritalar'da aç",pt:"Abrir no Maps"},
  gateEnterCode:{ar:'أدخل الرمز أولاً.',en:'Enter the code first.'},
  gateWrong:{ar:'الرمز غير صحيح — حاول مجدداً.',en:'Wrong code — try again.'},
  gateRevoked:{ar:'هذا الكود ملغى.',en:'This code was revoked.'},
  gateExpired:{ar:'هذا الكود منتهي الصلاحية.',en:'This code has expired.'},
  gateUsedUp:{ar:'هذا الكود استُنفد أو مستخدم بالفعل.',en:'This code is used up or already consumed.'},
  gateClosed:{ar:'الموقع مغلق حالياً للمشتركين فقط.',en:'The site is currently closed to subscribers only.'},
  /* [FIX gate-anon-off] honest errors: never show gateUsedUp for a denied
     write or a failed sign-in. gateNoAuth names the real cause (Anonymous
     Auth OFF in the console) — a console step only the owner can do. */
  gateNoAuth:{ar:'تعذّر تسجيل الجلسة: الدخول المجهول (Anonymous) غير مفعّل في لوحة Firebase — فعّله من Authentication ← Sign-in method ثم أعد المحاولة. الكود نفسه صحيح.',en:'Could not record the session: Anonymous sign-in is disabled in the Firebase console — enable it under Authentication → Sign-in method, then try again. The code itself is valid.'},
  gateError:{ar:'تعذّر التحقق الآن — تحقق من الاتصال وحاول مجدداً.',en:'Could not verify right now — check your connection and try again.'},
  gateLocalNote:{ar:'ملحوظة: الدخول يعمل حالياً بجلسة محفوظة على هذا الجهاز فقط، لأن الدخول المجهول غير مفعّل في لوحة Firebase.',en:'Note: access currently works with a session stored on this device only, because Anonymous sign-in is disabled in the Firebase console.'},
  /* [FIX paid-mode] honest empty state + visible paid-mode badge; a plan
     with a null price or active=false is never shown as purchasable. */
  plansEmpty:{ar:'لا توجد خطط اشتراك متاحة حالياً — ستظهر هنا فور توفرها.',en:'No subscription plans are available yet — they will appear here as soon as they are published.'},
  paidModeBadge:{ar:'الوضع المدفوع مفعّل',en:'Paid mode is on'},
/* [PREVIEW update2] whole-site sign-in gate — EXTRA_I18N keys (ar+en only, au*).
   Anchor: insert BEFORE the line starting `  planNotAvailable:{ar:` in
   EXTRA_I18N (public/app.js, NOT i18n-v2.js — EXTRA_I18N lives in app.js).
   t() falls back to `en` for the other 9 languages. */
  auTitle:{ar:'تسجيل الدخول إلى MasrGuide',en:'Sign in to MasrGuide'},
  auSub:{ar:'سجّل الدخول لتصفح الموقع — لا يمكن التصفح كزائر.',en:'Sign in to browse the site — guest browsing is not available.'},
  auEmail:{ar:'البريد الإلكتروني',en:'Email'},
  auEmailPh:{ar:'name@example.com',en:'name@example.com'},
  auPassword:{ar:'كلمة المرور',en:'Password'},
  auSignIn:{ar:'تسجيل الدخول',en:'Sign in'},
  auGoogle:{ar:'المتابعة عبر Google (تجريبي — معاينة فقط)',en:'Continue with Google (preview stub)'},
  auTestUser:{ar:'المتابعة كمستخدم تجريبي',en:'Continue as test user'},
  auGoogleReal:{ar:'المتابعة عبر Google',en:'Continue with Google'},
  auRegister:{ar:'إنشاء حساب جديد',en:'Create a new account'},
  auRealNote:{ar:'تسجيل دخول حقيقي عبر Firebase — يُنشأ حسابك عند التسجيل لأول مرة.',en:'Real sign-in via Firebase — your account is created when you register for the first time.'},
  auEmailInUse:{ar:'هذا البريد مسجَّل بالفعل — جرّب تسجيل الدخول.',en:'This email is already registered — try signing in.'},
  auWrongCreds:{ar:'البريد أو كلمة المرور غير صحيحة.',en:'Wrong email or password.'},
  auAuthFailed:{ar:'تعذّر تسجيل الدخول — حاول مجدداً.',en:'Sign-in failed — try again.'},
  auNote:{ar:'معاينة فقط — لا يتم إنشاء حساب حقيقي ولا يُرسَل أي شيء إلى أي مكان.',en:'Preview only — no real account is created and nothing is sent anywhere.'},
  auBadEmail:{ar:'أدخل بريداً إلكترونياً صحيحاً.',en:'Enter a valid email address.'},
  auShortPass:{ar:'كلمة المرور 6 أحرف على الأقل.',en:'Password must be at least 6 characters.'},
  auAccountRow:{ar:'الحساب (معاينة)',en:'Account (preview)'},
  auSignOutBtn:{ar:'تسجيل الخروج',en:'Sign out'},
  gtTitle:{ar:'إزاي أوصل',en:'How to get there'},
  gtPageTitle:{ar:'إزاي أوصل',en:'How to get there'},
  gtBotPlan:{ar:'بجهز خطة',en:"I'm planning a trip"},
  gtBotGo:{ar:'عايز أروح مكان',en:'I want to go somewhere'},
  gtBotQMode:{ar:'عايز تجهز خطة ولا تروح مكان؟',en:'Do you want to plan a trip, or go somewhere?'},
  gtBotQPlace:{ar:'عايز تروح فين؟',en:'Where do you want to go?'},
  gtBotQGov:{ar:'إنت من محافظة إيه؟',en:'Which governorate are you travelling from?'},
  gtBotQTown:{ar:'إنت من مدينة / قرية إيه؟',en:'Which town or village are you from?'},
  gtLoading:{ar:'جارٍ تحميل بيانات الوصول…',en:'Loading travel data…'},
  gtNoData:{ar:'بيانات الوصول مش متاحة دلوقتي.',en:'Travel data is not available right now.'},
  gtChooseGov:{ar:'اختار المحافظة اللي هتتحرك منها',en:"Choose the governorate you're travelling from"},
  gtChooseTown:{ar:'اختار مدينتك / قريتك',en:'Choose your town / village'},
  gtSearchTown:{ar:'دوّر على مدينتك أو قريتك…',en:'Search for your town or village…'},
  gtTownUnverified:{ar:'غير مؤكد',en:'Unverified'},
  gtCapitalOption:{ar:'عاصمة المحافظة',en:'Governorate capital'},
  gtGovCaveat:{ar:'تصنيف المحافظة تقريبي قرب الحدود — قد تكون المدينة/القرية في محافظة مجاورة',en:'Governorate assignment is approximate near borders — your town or village may be in a neighbouring governorate'},
  gtChoosePlace:{ar:'اختار المكان اللي عايز تروحه',en:'Choose the place you want to go to'},
  gtSearchPlace:{ar:'دوّر على مكان…',en:'Search for a place…'},
  gtFrom:{ar:'من',en:'From'},
  gtDeparture:{ar:'أقرب نقطة انطلاق',en:'Nearest departure point'},
  gtCapitalFallback:{ar:'نقطة الانطلاق الاحتياطية: عاصمة المحافظة — لا توجد محطة مسجّلة باسم محدد',en:'Fallback departure point: the governorate capital — no named station is recorded'},
  gtVerified:{ar:'✓ متحقق',en:'✓ Verified'},
  gtUnverified:{ar:'غير مؤكد',en:'Unverified'},
  gtDirectDist:{ar:'مسافة مباشرة (تقريبية)',en:'Straight-line distance (approximate)'},
  gtDistance:{ar:'المسافة والمدة',en:'Distance and time'},
  gtFromCapital:{ar:'من عاصمة المحافظة',en:'from the governorate capital'},
  gtCapitalNote:{ar:'المسافة والمدة من عاصمة المحافظة (OSRM) — موقع مدينتك / قريتك لا يغيّر الرقم',en:'Distance and time are from the governorate capital (OSRM) — your town’s location does not change this figure'},
  gtApprox:{ar:'تقريبي',en:'approximate'},
  gtCosts:{ar:'التكلفة التقريبية',en:'Approximate cost'},
  gtCarFuel:{ar:'عربية (بنزين بس)',en:'Car (fuel only)'},
  gtBus:{ar:'أوتوبيس بين المحافظات',en:'Intercity bus'},
  gtMicrobus:{ar:'ميكروباص',en:'Microbus'},
  gtTrain:{ar:'قطار',en:'Train'},
  gtParking:{ar:'أقرب موقف',en:'Nearest parking'},
  gtNoParking:{ar:'لا يوجد موقف مسجّل في الخرائط خلال 5 كم — هذا يعني أنه غير مسجّل، وليس أنه غير موجود',en:'No parking is recorded on the maps within 5 km — that means it is unmapped, not that none exists'},
  gtFee:{ar:'الرسوم',en:'Fee'},
  gtCapacity:{ar:'السعة',en:'Capacity'},
  gtOsmAttr:{ar:'المدن والقرى والمحطات من OpenStreetMap',en:'Towns, villages and stations from OpenStreetMap'},
  gtOsmLicense:{ar:'رخصة ODbL',en:'ODbL licence'},
  gtSkip:{ar:'تخطي',en:'Skip'},
  gtNoHubs:{ar:'لا توجد نقطة انطلاق مسجّلة في محافظتك',en:'No departure point is recorded in your governorate'},
  gtMoreResults:{ar:'نتائج أكثر — ضيّق البحث',en:'More results — narrow your search'},
  gtRestart:{ar:'ابدأ من جديد',en:'Start over'},
  gtFuelBasis:{ar:'بنزين 92 بسعر 22.25 ج/لتر، استهلاك 8 لتر/100 كم، بدون رسوم',en:'92-octane fuel at 22.25 EGP/L, 8 L/100 km, tolls excluded'},
  gtLocalFaresNote:{ar:'أسعار الأوتوبيس والقطار والميكروباص داخل المحافظة غير مسجّلة في البيانات',en:'Bus, train and microbus fares inside the governorate are not in the data'},
  gtTaxi:{ar:'تاكسي / أوبر / GT',en:'Taxi / Uber / GT'},
  gtTaxiBasis:{ar:'تاكسي أبيض (القاهرة): 15 ج فتح عداد تشمل أول كم + 4 ج لكل كم إضافي، بدون انتظار (مصدر: قرار محافظة القاهرة، مارس 2026)',en:'White-taxi estimate (Cairo): 15 EGP flag-fall incl. first km + 4 EGP per extra km, excl. waiting (source: Cairo Governorate decision, Mar 2026)'},
  gtTaxiNoTariff:{ar:'تاكسي: ؟ — لا توجد تعريفة تاكسي منشورة لهذه المحافظة (تعريفة القاهرة فقط)',en:'Taxi: ? — No published taxi tariff for this governorate (Cairo tariff only)'},
  gtUberWhy:{ar:'أوبر: ؟ — سعر أوبر غير ثابت — يحدده التطبيق وقت الرحلة، ولا توجد تعريفة أساسية + سعر كم منشورة حاليًا',en:'Uber: ? — Uber price not fixed — set by the app per trip; no current published base fare + per-km tariff'},
  gtGtWhy:{ar:'GT: ؟ — لا توجد تعرفة منشورة',en:'GT: ? — No published GT tariff found'},
  mlTitle:{ar:"هتاكل هناك؟",en:"Eating there?"},
  mlNearPlace:{ar:"قرب {place}",en:"Near {place}"},
  mlBreakfast:{ar:"فطار",en:"Breakfast"},
  mlLunch:{ar:"غدا",en:"Lunch"},
  mlDinner:{ar:"عشا",en:"Dinner"},
  mlCuisine:{ar:"نوع الأكل",en:"Cuisine"},
  mlAnyCuisine:{ar:"أي نوع",en:"Any cuisine"},
  mlNoRestaurant:{ar:"لا يوجد مطعم مسجّل قريب",en:"No restaurant recorded nearby"},
  mlLoading:{ar:"جارٍ تحميل المطاعم…",en:"Loading restaurants…"},
  mlNoMatchCuisine:{ar:"لا يوجد مطعم بهذا النوع قريب — الأقرب بشكل عام:",en:"No restaurant of this cuisine nearby — nearest overall:"},
  mlBotFood:{ar:"عايز أكل قريب من مكان",en:"I want food near a place"},
  mlBotFoodQ:{ar:"اختار المكان:",en:"Choose the place:"},
  mlBotFoodTop:{ar:"أقرب ٣ مطاعم:",en:"3 nearest restaurants:"},
  mlBotFoodNone:{ar:"لا يوجد مطعم مسجّل قريب من هذا المكان.",en:"No restaurant recorded near this place."},
  mlBotFoodPlan:{ar:"نفس مطعم رحلتك المحفوظة",en:"Same as your saved trip"},
  mlBotFoodPlanCur:{ar:"مطعم خطتك الحالية",en:"Your current plan's restaurant"},
  mlLoadFailed:{ar:"تعذّر تحميل المطاعم — تحقق من الاتصال وحاول مرة أخرى.",en:"Could not load restaurants — check your connection and try again."},
  mlRetry:{ar:"↻ إعادة المحاولة",en:"↻ Retry"},
  mlFoodMore:{ar:"➕ خيارات أخرى",en:"➕ More options"},
  mlFoodNoMore:{ar:"لا توجد مطاعم أخرى قريبة مسجّلة.",en:"No more restaurants recorded nearby."},
  /* [Update 2 item 4 — device location] Food mode asks for GPS right
     away when the user enters the flow (owner 03:46); get-there asks
     only on its "use my location" tap. The position stays in the
     browser (never stored, never sent). */
  botUseLoc:{ar:"📍 استخدم موقعي",en:"📍 Use my location"},
  botLocPrompt:{ar:"بالضغط هنا سيطلب المتصفح موقع جهازك ليجد أقرب الأماكن إليك. موقعك يبقى في المتصفح فقط — لا يُحفظ ولا يُرسل لأي مكان.",en:"Tapping here asks the browser for your device location to find the nearest places. Your location stays in the browser only — it is never stored or sent anywhere."},
  botLocDenied:{ar:"موقع جهازك محظور. فعّل: الإعدادات > الخصوصية والأمان > خدمات الموقع، ثم اضبط Safari (أو الموقع) على «أثناء استخدام التطبيق» أو «اسأل»، ثم أعد تحميل الصفحة. أو اختر المكان يدوياً من القائمة.",en:"Your device location is blocked. Enable: Settings > Privacy & Security > Location Services, then set Safari Websites (or the site) to 'While Using the App' or 'Ask', then reload the page. Or pick the place manually from the list."},
  botLocUnavailable:{ar:"تعذّر على الجهاز تحديد موقعك. تأكد أن خدمات الموقع مفعّلة، وجرّب في مكان مفتوح أو على Wi-Fi، ثم حاول مرة أخرى. أو اختر المكان يدوياً من القائمة.",en:"The device could not get a position. Check Location Services is on, try outdoors or on Wi-Fi, then try again. Or pick the place manually from the list."},
  botLocTimeout:{ar:"استغرق تحديد الموقع وقتاً طويلاً. حاول مرة أخرى، أو اختر المكان يدوياً من القائمة.",en:"Getting your location took too long. Try again, or pick the place manually from the list."},
  botLocInApp:{ar:"يبدو أنك تفتح الصفحة من داخل تطبيق آخر (مثل واتساب) وقد يحظر تحديد الموقع. افتح الرابط في Safari (⋯ أو أيقونة المشاركة، ثم «فتح في Safari») وحاول مرة أخرى.",en:"It looks like you opened this page inside another app (such as WhatsApp), which may block location. Open the link in Safari (⋯ or the share icon, then 'Open in Safari') and try again."},
  botLocCode:{ar:"(رمز: {n})",en:"(code: {n})"},
  botLocOutside:{ar:"موقعك الحالي خارج مصر — سأستخدم الاختيار اليدوي بدلاً من ذلك.",en:"Your current location is outside Egypt — I will use the manual pick instead."},
  botLocUnsupported:{ar:"متصفحك لا يدعم تحديد الموقع — يمكنك اختيار المكان يدوياً من القائمة.",en:"Your browser does not support location — you can pick the place manually from the list."},
  botLocFrom:{ar:"من موقعك الحالي (تقريبي)",en:"From your current location (approximate)"},
  botLocAccuracy:{ar:"دقة الموقع: ± {m} م",en:"Location accuracy: ± {m} m"},
  botLocFoodNear:{ar:"أقرب المطاعم إلى موقعك",en:"Nearest restaurants to your location"},
  botLocAsking:{ar:"جارٍ تحديد موقعك…",en:"Locating your device…"},
  botLocApprox:{ar:"الموقع تقريبي",en:"Location approximate"},
  botLocNoTown:{ar:"تعذّر تحديد أقرب مدينة لموقعك — يمكنك اختيار المحافظة يدوياً.",en:"Could not find the nearest town to your location — you can pick the governorate manually."},
  botLocDistNote:{ar:"مسافة مباشرة من موقعك (تقريبي) — ليست مسافة قيادة",en:"Straight-line distance from your location (approximate) — not a driving distance"},
  /* [Update 2 item D] export + data sources (code-only). */
  exExportJSON:{ar:"⬇ تصدير JSON",en:"⬇ Export JSON"},
  exPrint:{ar:"🖨 طباعة",en:"🖨 Print"},
  exExported:{ar:"تم تصدير الرحلة",en:"Trip exported"},
  exImportBad:{ar:"ملف تصدير غير صالح",en:"Invalid export file"},
  srcTitle:{ar:"مصادر البيانات",en:"Data sources"},
  srcNote:{ar:"الأماكن والخدمات من بيانات MasrGuide المجمّعة محليًا؛ المدن والقرى والمحطات والمطاعم من OpenStreetMap (رخصة ODbL)؛ تقدير التاكسي من قرار محافظة القاهرة (مارس 2026) ويُعرض مع مصدره في كل إجابة؛ الأسعار والمواعيد غير المؤكدة تظهر «؟» ولا تُخترع.",en:"Places and services come from MasrGuide’s locally bundled data; towns, villages, stations and restaurants come from OpenStreetMap (ODbL licence); the taxi estimate comes from the Cairo Governorate decision (Mar 2026) and is shown with its source in every answer; unconfirmed prices and hours show “?” and are never invented."},
  planNotAvailable:{ar:'هذه الخطة غير متاحة للشراء حالياً.',en:'This plan is not available for purchase right now.'},
  /* [Variety — owner steering 2026-11-29, Regenerate restored 2026-11-29]
     The button is "إعادة الإنشاء / Regenerate": a REAL new plan — the
     per-user build counter advances, so the plan differs from the one
     just shown (checked against the user's history). bdRegenerate exists
     ONLY here (like bdEditInputs): the shipped i18n-v2.js still carries
     the old bdCreateAgain label, and t() checks it first, so that key
     cannot be reused for this button. History: the live site still has
     this button ("Create again", MG.buildAutoTrip(true), commit
     433864b); Preview 1 renamed it to "edit inputs" in commit 31a4b61b. */
  bdRegenerate:{ar:'🔄 إعادة الإنشاء',en:'🔄 Regenerate'},
  /* [Item 2 — short-outing create-again] Same label for the today + friends
     results ("🔀 أنشئ مرة أخرى"). NEW key on purpose: t() checks i18n-v2.js
     first and it still carries the old bdCreateAgain label ("أنشئ رحلة
     أخرى"), so that key cannot be reused. */
  tdAgain:{ar:'🔀 أنشئ مرة أخرى',en:'🔀 Create again'},
  /* [A0 shared variety] a widened plan includes places from nearby
     categories (not the exact type) — each such place shows its real
     category next to its name; this note says so once at the top. */
  bdAdjacentNote:{ar:'تشمل هذه الخطة أماكن من فئات قريبة (الفئة موضحة بجانب كل مكان).',en:'This plan includes places from nearby categories (each place shows its category).'},
  bdEditInputs:{ar:'عدّل المدخلات',en:'Edit inputs'},
  /* [Update 2 item A] saved-trip share link (local data only). */
  shTripShare:{ar:'🔗 مشاركة الرحلة',en:'🔗 Share trip'},
  shTripCopied:{ar:'تم نسخ رابط الرحلة ✓',en:'Trip link copied ✓'},
  shTripCopyManual:{ar:'انسخ الرابط يدويًا:',en:'Copy the link manually:'},
  shTripInvalid:{ar:'رابط مشاركة غير صالح',en:'Invalid share link'},
  shTripImported:{ar:'تم فتح الرحلة المشتركة',en:'Shared trip opened'}
};

/* ---------- i18n ---------- */
const I18N = window.MG_I18N || {};
const LANGS = window.MG_LANGS || [{code:"ar",name:"العربية",native:"العربية",dir:"rtl"},{code:"en",name:"English",native:"English",dir:"ltr"}];
const remoteI18n = {}; // lang -> {ui:{}, places:{id:{name,desc}}}
function langDef(code){ return LANGS.find(l=>l.code===code) || LANGS[0]; }
function t(k){
  const s = settings.ui && settings.ui[k];
  if(s && s[lang]) return s[lang];
  if(remoteI18n[lang] && remoteI18n[lang].ui && remoteI18n[lang].ui[k]) return remoteI18n[lang].ui[k];
  if(I18N[k] && I18N[k][lang]) return I18N[k][lang];
  if(EXTRA_I18N[k] && EXTRA_I18N[k][lang]) return EXTRA_I18N[k][lang];
  if(s && s.en) return s.en;
  if(I18N[k] && I18N[k].en) return I18N[k].en;
  if(EXTRA_I18N[k] && EXTRA_I18N[k].en) return EXTRA_I18N[k].en;
  return k;
}
/* Localised object with English fallback: {ar,en,...} -> current lang or en. */
function L(o){ return o ? (o[lang] || o.en || o.ar || "") : ""; }
/* Place text with remote translation override, then English fallback. */
function placeText(p, field){
  const tr = remoteI18n[lang] && remoteI18n[lang].places && remoteI18n[lang].places[p.id];
  if(tr && tr[field]) return tr[field];
  return L(p[field]);
}

/* ---------- state ---------- */
/* Site opens in Arabic (RTL) by default on first load; the language pill
   switches it and the choice persists in localStorage. */
let lang = LS.get("lang", "ar");
let places = [];
let services = [];
let nearbyOSM = {};   // mg_nearby_services: { placeId: [OSM service, ...] }
let categories = [];
let tripTypes = [];
let cityRoutes = {};
let packing = {};
let meta = { totalPlaces: 0, dataUpdated: "" };
let ads = [];          // mg_ads + mg_sponsored merged
let subPlans = [];     // mg_plans (paywall structure only)
let favs = new Set(LS.get("favs", []));
let ratings = LS.get("ratings", {});      // placeId -> [{stars, comment, at, remote?}]
let catClicks = LS.get("catClicks", {});
let bookings = LS.get("bookings", []);
let plans = LS.get("plans", []);
let tripSel = new Set(LS.get("tripSel", []));
let tripSelKeepForBuild = false;
/* [FIX determinism — owner report, Preview 4] bot handoff flag:
   botAddToPlanner() sets this so the NEXT build keeps the bot plan's
   places as seeds (an explicit user action: "add this plan to the
   planner"). The flag is consumed by buildAutoTrip(), NOT by
   renderPlanner(): one navigation can fire several hashchange events,
   and a flag consumed on open would be gone before the build runs.
   Any other planner open starts with an EMPTY picker — a plan must
   depend only on its inputs, never on leftover picks from earlier
   sessions or actions. */
let editingId = null;
let _rate = 5;
let _adSeen = new Set();

/* ---------- settings (DB-driven; bundled defaults are seed only) ---------- */
/* v2.2 hero photo: Giza pyramids + camel in the foreground (Unsplash,
   no attribution needed). An admin-set homepage.hero.image overrides it. */
const HERO_PHOTO_URL = "https://images.unsplash.com/photo-1707665472964-dc28345c5eb8?q=80&w=1200&auto=format&fit=crop";
const DEFAULT_SETTINGS = {
  siteName: "MasrGuide",
  logo: "",
  theme: { gold: "#c9a227", teal: "#0f766e" },
  paymentMode: "free",
  instapayHandle: "",
  appLock: {locked:false},
  paymentMethods: {methods: []},
  sections: { categories: true, featured: true, topRated: true, paywall: true },
  homepage: {
    sections: [
      { id: "hero", visible: true, order: 0 },
      { id: "categories", visible: true, order: 1 },
      { id: "featured", visible: true, order: 2 },
      { id: "places", visible: true, order: 3 },
      { id: "ads", visible: true, order: 5 },
      { id: "footer", visible: true, order: 6 }
    ],
    hero: {
      title: { ar: "اكتشف مصر بطريقتك الخاصة", en: "Discover Egypt your own way" },
      subtitle: { ar: "أماكن تستحق الزيارة، وتجارب لا تُنسى.", en: "Places worth visiting, experiences never to forget." },
      image: HERO_PHOTO_URL
    }
  },
  ui: {}
};
const LOGO_SVG = '<svg class="logo-mark" viewBox="0 0 64 64" aria-hidden="true"><circle cx="50" cy="13" r="4.5" fill="#e7c65a"/><polygon points="10,50 22,30 34,50" fill="#a8821f"/><polygon points="24,50 40,14 40,50" fill="#e7c65a"/><polygon points="40,14 56,50 40,50" fill="#c9a227"/><rect x="8" y="50" width="48" height="2.5" fill="#5b3a1e"/></svg>';
let settings = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));

/* ---------- [PATCH stage5d] device-access: gate state + helpers ---------- */
let gateState = 'open';        // 'open' | 'blocked' | 'gate'
let gatePending = true;        // true until gateCheck() has resolved (closes the hashchange race)
let gateInfo = {};             // { reason, mode, localOnly }
let gateUid = null;            // anonymous uid when available
let gateAuthed = false;

function gateDeviceId(){ return bookingDeviceId(); } // shared device id (booking patch, same localStorage key)
function gateParseUA(ua){
  ua = ua || '';
  const type = /iPad|Tablet/i.test(ua) ? 'tablet' : (/Mobi|Android|iPhone/i.test(ua) ? 'mobile' : 'desktop');
  let browser = 'other';
  if(/Edg\//i.test(ua)) browser = 'Edge';
  else if(/OPR\//i.test(ua)) browser = 'Opera';
  else if(/Chrome\//i.test(ua)) browser = 'Chrome';
  else if(/Firefox\//i.test(ua)) browser = 'Firefox';
  else if(/Safari\//i.test(ua)) browser = 'Safari';
  let os = 'other';
  if(/Windows/i.test(ua)) os = 'Windows';
  else if(/iPhone|iPad/i.test(ua)) os = 'iOS';
  else if(/Android/i.test(ua)) os = 'Android';
  else if(/Mac OS/i.test(ua)) os = 'macOS';
  else if(/Linux/i.test(ua)) os = 'Linux';
  return { deviceType: type, browser, os };
}
async function gateSha256(str){
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
  return Array.from(new Uint8Array(buf)).map(b=>('0'+b.toString(16)).slice(-2)).join('');
}
function gateEffectiveId(){ return gateUid || gateDeviceId(); }
/* [FIX gate-anon-off] A Firestore permission-denied error has code
   'permission-denied' and message 'Missing or insufficient permissions.' */
function gateIsDenied(e){
  return !!e && (e.code === 'permission-denied' || /permission|insufficient/i.test(String((e && e.message) || '')));
}
/* [FIX gate-anon-off] Device-local gate session, used ONLY when Anonymous
   Auth is OFF (no signed-in identity, so the rules deny every server-side
   marker/session write). The code/passcode was already validated read-only
   against its public doc before this session is granted, and gateCheck()
   re-validates the code doc on every boot, so an owner revocation still
   locks the device out. Never a substitute for a server session: the
   admin cannot see or revoke it, and single-use codes are NOT granted
   this way (their consumption cannot be recorded — fail closed). */
const GATE_LOCAL_KEY = 'mg_gate_local';
function gateReadLocalSession(){
  try{
    const raw = localStorage.getItem(GATE_LOCAL_KEY);
    if(!raw) return null;
    const s = JSON.parse(raw);
    if(!s || !s.mode || !s.expiresAt) return null;
    return s;
  }catch(e){ return null; }
}
function gateSaveLocalSession(mode, codeHash){
  try{ localStorage.setItem(GATE_LOCAL_KEY, JSON.stringify({ mode, codeHash: codeHash || null, createdAt: Date.now(), expiresAt: Date.now() + 30*86400000 })); }catch(e){}
}
function gateClearLocalSession(){ try{ localStorage.removeItem(GATE_LOCAL_KEY); }catch(e){} }

/* ---------- [PREVIEW update2] whole-site sign-in gate (preview stub) ----------
   PREVIEW ONLY — not real enforcement. Active ONLY when the preview flag is
   on (?preview-auth=1 in the URL, or localStorage mg_preview_auth === '1').
   When the flag is off, nothing below runs and behaviour is unchanged.
   The stub session lives ONLY in localStorage (mg_preview_session =
   {email, provider:'email'|'google', at}); there are NO Firebase Auth
   calls, NO Firestore reads/writes and NO network calls here. A REAL
   sign-in stores the same shape PLUS the Firebase uid ({..., uid}) —
   that uid is the marker authPreviewSession() trusts in real mode
   (?auth=real): a session without a real uid (any leftover stub session,
   including the test account) is treated as no session, so the gate
   shows. In stub mode the session works as before. The real
   enforcement is the Firestore rules (see preview-update2/
   rules-draft-for-approval.md) — this screen alone blocks nothing on the
   server. Order: lock splash -> access gate -> sign-in gate -> app.
   The chatbot button (.bot-fab) and mountBot() are NOT touched. */
const AUTH_PREVIEW_SESSION_KEY = 'mg_preview_session';
const AUTH_PREVIEW_FLAG_KEY = 'mg_preview_auth';
const AUTH_PREVIEW_TEST_EMAIL = 'test@masrguide.preview';
let authPreviewFlag = true; /* [PREVIEW BUILD] sign-in gate ON by default — no ?preview-auth=1 needed. Test-account stub only (localStorage); no Firebase. */
let authPreviewBooted = false; /* true once bootMain() has run its first paint */
let authPreviewReturnHash = '#/home';
function authPreviewEnabled(){
  if(authPreviewFlag) return true;
  try{
    if(new URLSearchParams(location.search).get('preview-auth') === '1') return true;
    return localStorage.getItem(AUTH_PREVIEW_FLAG_KEY) === '1';
  }catch(e){ return false; }
}
function authPreviewSession(){
  try{
    const raw = localStorage.getItem(AUTH_PREVIEW_SESSION_KEY);
    if(!raw) return null;
    const s = JSON.parse(raw);
    if(!s || typeof s.email !== 'string' || !s.email) return null;
    if(s.provider !== 'email' && s.provider !== 'google') return null;
    if(authPreviewRealMode()){
      /* [PREVIEW update2 stale-stub fix] Real mode: a leftover STUB session
         must NOT let a guest past the gate. A session counts as real only
         when it carries the Firebase uid of the user who signed in for
         real (authPreviewRealSignedIn stores it); stub sessions carry no
         uid (or a "stub:" uid), and the test account is never a real
         account — all of those are treated as NO session here, so the
         gate shows and the guest must sign in for real. Stub mode is
         unchanged: the stub session works there. */
      if(!s.uid || typeof s.uid !== 'string' || s.uid.indexOf('stub:') === 0) return null;
      if(s.email === AUTH_PREVIEW_TEST_EMAIL) return null;
    }
    return s;
  }catch(e){ return null; }
}
function authPreviewSignedIn(){ return !!authPreviewSession(); }
function authPreviewNeedsGate(){ return authPreviewEnabled() && !authPreviewSignedIn(); }
function authPreviewRememberReturn(){
  const h = location.hash || '#/home';
  authPreviewReturnHash = (h && h.indexOf('#/') === 0) ? h : '#/home';
}
function authPreviewAfterSignIn(){
  const target = authPreviewReturnHash || '#/home';
  if(location.hash !== target) location.hash = target;
  if(authPreviewBooted) route();
  else bootMain();
}
/* [PREVIEW update2 real-auth] Real mode is ON when the shared MGAuth flag is
   on (?auth=real or localStorage mg_auth_real === '1'). The flag OFF path is
   the stub gate, unchanged. */
function authPreviewRealMode(){
  try{ return !!(window.MGAuth && window.MGAuth.isRealAuth && window.MGAuth.isRealAuth()); }catch(e){ return false; }
}
function authRealErrText(err){
  const code = (err && err.code) || "";
  if(code === "auth/email-already-in-use") return t("auEmailInUse");
  if(code === "auth/wrong-password" || code === "auth/user-not-found" || code === "auth/invalid-credential" || code === "auth/invalid-email") return t("auWrongCreds");
  if(code === "auth/weak-password") return t("auShortPass");
  if(code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") return ""; /* user closed the popup: no error */
  if(code === "auth/popup-blocked") return t("auAuthFailed");
  return (err && err.message) ? String(err.message) : t("auAuthFailed");
}
function authPreviewRealSignedIn(res, provider){
  /* After a REAL sign-in: record the account, open the preview session,
     then proceed. bootMain re-runs initFirebase() as the real user (it
     early-returned while signed out), so Firestore loads after sign-in. */
  const user = res && res.user;
  if(!user) return;
  try{
    if(window.MGAuth) window.MGAuth.upsertAccount({ uid: user.uid, email: user.email, name: user.displayName || "", role: res.admin && res.admin.role, provider: provider });
  }catch(e){}
  authPreviewSignIn(user.email, provider, true, user.uid); /* skip the stub upsert: the real uid record above is the account; the uid also marks this session as a REAL sign-in (authPreviewSession trusts it in real mode) */
  authPreviewAfterSignIn();
  try{ initFirebase().then(function(){ if(gateState === "open"){ render(); } }); }catch(e){}
}
function authPreviewSignIn(email, provider, skipUpsert, uid){
  const s = { email: String(email || '').trim().toLowerCase(), provider: provider || 'email', at: Date.now() };
  /* [PREVIEW update2 stale-stub fix] uid (a real Firebase uid) is stored
     ONLY when a real sign-in passes it (authPreviewRealSignedIn). Stub
     sign-ins pass nothing, so a stub session has no uid — and
     authPreviewSession() in real mode treats a session with no (or a
     "stub:") uid as no session at all. */
  if(uid) s.uid = String(uid);
  try{ localStorage.setItem(AUTH_PREVIEW_SESSION_KEY, JSON.stringify(s)); }catch(e){}
  /* [PREVIEW update2 B3] account upsert (ONE minimal hook): every sign-in is
     recorded by the shared MGAuth module so it appears in the admin preview's
     Accounts list (local mock store mg_accounts_v1; Firestore mg_users in
     real mode). Guarded — the app still works if auth.js failed to load.
     skipUpsert (real mode): the caller already upserted with the REAL
     Firebase uid — a second upsert here would create a spurious second
     record keyed by the stub uid. */
  if(skipUpsert) return s;
  try{ if(window.MGAuth) window.MGAuth.upsertAccount({ uid: window.MGAuth.stubUid(s.email), email: s.email, provider: s.provider }); }catch(e){}
  return s;
}
function authPreviewSignOut(){
  /* [PREVIEW update2 real-auth] In real mode sign out of Firebase FIRST,
     then show the gate — otherwise the resume check in renderAuthGateScreen
     would see the still-signed-in user and sign them straight back in. */
  const done = function(){
    try{ localStorage.removeItem(AUTH_PREVIEW_SESSION_KEY); }catch(e){}
    renderAuthGateScreen();
  };
  try{
    if(authPreviewRealMode() && window.MGAuth){ window.MGAuth.signOut().then(done, done); return; }
  }catch(e){}
  done();
}
function authGateScreenHTML(){
  return '<div class="lang-screen"><div class="lang-card auth-card">'
    + '<h1>' + esc(t('auTitle')) + '</h1>'
    + '<p class="lang-sub">' + esc(t('auSub')) + '</p>'
    + '<form onsubmit="window.MG_authSubmit();return false;">'
    + '<label for="auth-email">' + esc(t('auEmail')) + '</label>'
    + '<input id="auth-email" type="email" dir="ltr" autocomplete="email" placeholder="' + esc(t('auEmailPh')) + '">'
    + '<label for="auth-pass">' + esc(t('auPassword')) + '</label>'
    + '<input id="auth-pass" type="password" dir="ltr" autocomplete="current-password" placeholder="••••••">'
    + '<button class="btn btn-teal" type="submit">' + esc(t('auSignIn')) + '</button>'
    + '</form>'
    + '<button class="btn auth-google" type="button" onclick="window.MG_authGoogle()">' + esc(t(authPreviewRealMode() ? 'auGoogleReal' : 'auGoogle')) + '</button>'
    + (authPreviewRealMode()
      ? '<button class="btn" type="button" onclick="window.MG_authRegister()">' + esc(t('auRegister')) + '</button>'
      : '<button class="auth-link" type="button" onclick="window.MG_authTestUser()">' + esc(t('auTestUser')) + '</button>')
    + '<p id="auth-msg" class="msg err"></p>'
    + '<p class="muted small auth-note">' + esc(t(authPreviewRealMode() ? 'auRealNote' : 'auNote')) + '</p>'
    + '</div></div>';
}
function renderAuthGateScreen(){
  /* [PREVIEW update2 real-auth] Real mode: a redirect result or a persisted
     Firebase session (page reloaded after a real sign-in) signs the user
     straight in instead of showing the gate again. Stub mode renders the
     gate immediately, unchanged. */
  if(authPreviewRealMode() && window.MGAuth && window.MGAuth.resumeRealSession){
    window.MGAuth.resumeRealSession().then(function(res){
      if(res && res.user){ authPreviewRealSignedIn(res, 'google'); return; }
      renderAuthGateScreenInner();
    }).catch(function(){ renderAuthGateScreenInner(); });
    return;
  }
  renderAuthGateScreenInner();
}
function renderAuthGateScreenInner(){
  authPreviewRememberReturn();
  hideSplash();
  const v = document.getElementById('view');
  if(v) v.innerHTML = authGateScreenHTML();
  /* Same as renderGateScreen: a gated visitor must not reach the bot. */
  const _fab = document.getElementById('bot-fab'); if(_fab) _fab.remove();
  const _panel = document.getElementById('bot-panel'); if(_panel) _panel.remove();
  const _pfab = document.getElementById('plan-fab'); if(_pfab) _pfab.remove();
  const _pmenu = document.getElementById('plan-menu'); if(_pmenu) _pmenu.remove();
  const app = document.getElementById('app'); if(app) app.classList.remove('hidden');
  const ls = document.getElementById('lang-screen'); if(ls) ls.classList.add('hidden');
  document.documentElement.lang = lang || 'ar';
  try{ window.scrollTo(0,0); }catch(e){}
}
function authPreviewSubmit(){
  const em = document.getElementById('auth-email');
  const pw = document.getElementById('auth-pass');
  const msg = document.getElementById('auth-msg');
  const showErr = (txt)=>{ if(msg) msg.textContent = txt; };
  const email = ((em && em.value) || '').trim();
  const pass = ((pw && pw.value) || '');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){ showErr(t('auBadEmail')); return false; }
  if(pass.length < 6){ showErr(t('auShortPass')); return false; }
  if(authPreviewRealMode()){
    /* [PREVIEW update2 real-auth] Real email sign-in via MGAuth (no stub). */
    showErr('');
    window.MGAuth.signInWithEmail(email, pass).then(function(res){
      authPreviewRealSignedIn(res, 'email');
    }).catch(function(err){ showErr(authRealErrText(err)); });
    return true;
  }
  authPreviewSignIn(email, 'email');
  authPreviewAfterSignIn();
  return true;
}
function authPreviewGoogle(){
  if(authPreviewRealMode()){
    /* [PREVIEW update2 real-auth] Real Google sign-in via MGAuth (popup,
       redirect fallback). The stub test-user path is NOT used here. */
    const msg = document.getElementById('auth-msg');
    window.MGAuth.signInWithGoogle().then(function(res){
      if(!res || !res.user) return; /* redirect flow: the result arrives on the next load */
      authPreviewRealSignedIn(res, 'google');
    }).catch(function(err){
      const txt = authRealErrText(err);
      if(msg) msg.textContent = txt;
    });
    return;
  }
  /* Preview stub: no Google popup, no account — signs in the test user. */
  authPreviewSignIn(AUTH_PREVIEW_TEST_EMAIL, 'google');
  authPreviewAfterSignIn();
}
function authPreviewRegister(){
  /* [PREVIEW update2 real-auth] Real-mode only: create an account with
     email + password (MGAuth.signUpWithEmail → createUserWithEmailAndPassword).
     The button only exists on the real-mode gate, so this never runs in
     stub mode. */
  if(!authPreviewRealMode()) return false;
  const em = document.getElementById('auth-email');
  const pw = document.getElementById('auth-pass');
  const msg = document.getElementById('auth-msg');
  const showErr = (txt)=>{ if(msg) msg.textContent = txt; };
  const email = ((em && em.value) || '').trim();
  const pass = ((pw && pw.value) || '');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){ showErr(t('auBadEmail')); return false; }
  if(pass.length < 6){ showErr(t('auShortPass')); return false; }
  showErr('');
  window.MGAuth.signUpWithEmail(email, pass).then(function(res){
    authPreviewRealSignedIn(res, 'email');
  }).catch(function(err){ showErr(authRealErrText(err)); });
  return true;
}
function authPreviewTestUser(){
  if(authPreviewRealMode()) return; /* no test-user bypass in real mode */
  authPreviewSignIn(AUTH_PREVIEW_TEST_EMAIL, 'email');
  authPreviewAfterSignIn();
}


/* ---------- [PATCH stage5d] page-builder: state + feature helpers ---------- */
let pubHomePage = null;      // published mg_pages 'home' doc, or null
let pubNav = null;           // mg_settings/navigation doc, or null
let pubFeatures = null;      // mg_settings/features doc, or null

function featureEnabled(key){
  if(!pubFeatures) return true;   // no settings doc yet -> everything on
  return pubFeatures[key] !== false;
}
function featureOffHTML(key){
  const ar = (lang === 'ar');
  return '<div class="wrap"><section class="section"><h2>' +
    esc(ar ? 'هذه الميزة غير متاحة حالياً' : 'This feature is currently unavailable') +
    '</h2><p class="muted">' +
    esc(ar ? 'أخفاها مدير الموقع مؤقتاً — جرّب باقي أقسام الموقع.'
           : 'The site manager hid it for now — try the other sections.') +
    '</p><p><a class="btn" href="#/home">' +
    esc(ar ? 'الصفحة الرئيسية' : 'Home') + '</a></p></section></div>';
}
function applySettings(){
  const r = document.documentElement;
  if(settings.theme){
    const gold = settings.theme.gold || settings.theme.accent;
    const teal = settings.theme.teal || settings.theme.primary;
    if(gold) r.style.setProperty("--gold", gold);
    if(teal) r.style.setProperty("--teal", teal);
  }
  const siteName = (settings.site && L(settings.site.name)) || settings.siteName || "MasrGuide";
  const bn = $("#brand-name"); if(bn) bn.textContent = siteName;
  const bm = $("#brand-mark");
  if(bm){
    const logoUrl = (settings.theme && settings.theme.logo) || (settings.logo && /^https?:/.test(settings.logo) ? settings.logo : "");
    bm.innerHTML = logoUrl ? '<img src="'+esc(logoUrl)+'" alt="" style="width:44px;height:44px;object-fit:contain">' : LOGO_SVG;
  }
  planFabSync();
  const fc = $("#foot-coverage");
  if(fc){
    const govCount = new Set(places.map(p=>L(p.gov))).size;
    fc.textContent = (meta.totalPlaces || places.length) + " " + t("footPlaces")
      + " • " + govCount + " " + t("governorate") + " • " + t("dataCoverage");
  }
}
/* Hero title/subtitle: admin-controlled via settings.homepage.hero
   (Firestore mg_settings/homepage); bundled default above is seed only. */
function heroText(field){
  const h = settings.homepage && settings.homepage.hero;
  if(h && h[field]){
    const v = L(h[field]);
    if(v) return v;
  }
  return t(field==="title" ? "heroTitle" : "heroSub");
}
/* Home sections in admin order/visibility (mg_settings/homepage.sections).
   Falls back to the legacy flat settings.sections flags when the array
   is absent. Known ids: hero, categories, featured, places, planner,
   topRated (alias of places), ads, footer. Unknown ids are ignored. */
function homeSections(){
  const hp = settings.homepage;
  if(hp && Array.isArray(hp.sections) && hp.sections.length){
    return hp.sections.slice().sort((a,b)=>(a.order||0)-(b.order||0))
      .filter(s=>s.visible!==false).map(s=>s.id);
  }
  const f = settings.sections || {};
  const out = ["hero"];
  if(f.categories!==false) out.push("categories");
  if(f.featured!==false) out.push("featured");
  if(f.topRated!==false) out.push("places");
  return out;
}

/* ---------- data ---------- */
function seedData(){
  places = (window.MG_PLACES_V2 || []).map(p=>({...p, photos: (p.photos||[]).slice(0,3)}));
  services = (window.MG_SERVICES_V2 || []).map(s=>({...s}));
  nearbyOSM = window.MG_NEARBY_V2 || {};
  categories = (window.MG_CATEGORIES_V2 || []).map(c=>({...c}));
  tripTypes = (window.MG_TRIP_TYPES_V2 || []).map(x=>({...x}));
  cityRoutes = window.MG_CITY_ROUTES_V2 || {};
  packing = window.MG_PACKING_V2 || {};
  meta = window.MG_META_V2 || { totalPlaces: places.length, dataUpdated: "" };
}

/* ---------- Update 2 lazy data (get-there / restaurants / towns) ---------- */
let update2Promise = null;
function update2ScriptSrc(file){
  /* same dir as app.js: derive from the <script> tag that loaded app.js */
  const s = document.querySelector('script[src*="app.js"]');
  if(s){ const u = s.getAttribute('src'); const i = u.lastIndexOf('/'); return (i >= 0 ? u.slice(0, i + 1) : '') + file; }
  return file;
}
function loadUpdate2Script(file, globalName){
  return new Promise((resolve, reject)=>{
    if(window[globalName]) return resolve();
    const s = document.createElement('script');
    s.src = update2ScriptSrc(file);
    s.onload = ()=>{
      if(window[globalName]) resolve();
      else reject(new Error('Update 2 data failed to load: ' + file + ' did not set window.' + globalName));
    };
    s.onerror = ()=>reject(new Error('Update 2 data failed to load: ' + file));
    document.head.appendChild(s);
  });
}
function loadUpdate2Data(){
  if(update2Promise) return update2Promise;
  update2Promise = Promise.all([
    loadUpdate2Script('get-there.js?v=1', 'MG_GETTHERE'),
    loadUpdate2Script('restaurants.js?v=1', 'MG_RESTAURANTS'),
    loadUpdate2Script('towns.js?v=1', 'MG_TOWNS')
  ]).then(()=>{
    if(!(window.MG_GETTHERE && window.MG_RESTAURANTS && window.MG_TOWNS))
      throw new Error('Update 2 data failed to load: a bundle did not set its global');
    return { getThere: window.MG_GETTHERE, restaurants: window.MG_RESTAURANTS, towns: window.MG_TOWNS };
  }).catch((e)=>{ update2Promise = null; throw e; });
  return update2Promise;
}
function getThereData(){ return window.MG_GETTHERE || null; }
function restaurantsData(){ return window.MG_RESTAURANTS || null; }
function townsData(){ return window.MG_TOWNS || null; }
function update2Loaded(){ return !!(window.MG_GETTHERE && window.MG_RESTAURANTS && window.MG_TOWNS); }

/* ---------- Firebase (modular, dynamic import; never blocks the app) ---------- */
let fdb = null, fmod = null;
function dynImport(url){
  try{
    const f = new Function("u", "return import(u);");
    return f(url);
  }catch(e){ return Promise.reject(e); }
}
function withTimeout(promise, ms){
  return Promise.race([promise, new Promise((_, rej)=>setTimeout(()=>rej(new Error("timeout")), ms))]);
}
let lockInitPromise = null; /* [FIX lock-gate] one Firebase init per page load */
function initFirebase(){
  if(lockInitPromise) return lockInitPromise;
  lockInitPromise = (async ()=>{
  try{
    const cfg = window.MG_FIREBASE_CONFIG;
    if(!cfg || !cfg.apiKey || String(cfg.apiKey).indexOf("PASTE")===0){
      /* [PREVIEW BUILD] No Firebase config by design (no firebase-config.js,
         no keys, no Firestore). The bundled lock state (unlocked) is the
         known state, so boot() proceeds instead of showing the
         splash-retry dead end. No Firebase import is attempted here. */
      lockKnown = true; gatePending = false; return;
    }
    if(authPreviewRealMode()){
      /* [PREVIEW update2 item 6] Real mode: NEVER sign in anonymously and
         NEVER read Firestore while signed out. Ask MGAuth whether a real
         user is already signed in (resumeRealSession never creates a user
         and never signs in anonymously); if not, return early with NO
         Firebase import at all — the bundled data-v2.js is the data source
         (617 places). After a real sign-in, authPreviewRealSignedIn()
         re-runs initFirebase(), so this early return must NOT memoize:
         lockInitPromise is reset to null. lockKnown = true lets boot()
         proceed to the sign-in gate with bundled data. */
      let realUser = null;
      try{
        const res = (window.MGAuth && window.MGAuth.resumeRealSession) ? await window.MGAuth.resumeRealSession() : null;
        realUser = res && res.user;
      }catch(e){ realUser = null; }
      if(!realUser){ lockInitPromise = null; lockKnown = true; gatePending = false; return; }
    }
    const appMod = await withTimeout(dynImport("https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js"), 8000);
    const fsMod = await withTimeout(dynImport("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js"), 8000);
    const app = (appMod.getApps && appMod.getApps().length) ? appMod.getApp() : appMod.initializeApp(cfg);
    fmod = fsMod;
    fdb = fsMod.getFirestore(app);
    const gateOk = await gateCheck();
    gatePending = false;
    if(!gateOk){ return; }          // gated: no Firestore data loads at all
    await loadFromFirestore();
  }catch(e){ fdb = null; fmod = null; gatePending = false; /* offline / blocked: bundled data stays */ }
  })();
  return lockInitPromise;
}
/* ---------- [PATCH stage5d] device-access: gate check + handlers + screens ---------- */
async function gateCheck(){
  /* 1) Anonymous sign-in (rules-level identity). If Anonymous is OFF in the
        console this throws — we continue client-side only (localOnly). The
        sign-in is skipped when already signed in: Firebase keeps the
        anonymous user across calls in one page session, so re-signing in
        on every gateCheck would be redundant (and would wipe a uid that a
        test seam set). The live failure for a disabled provider is the
        Auth SDK error auth/operation-not-allowed.
        [PREVIEW update2 item 6] Real mode: NEVER sign in anonymously —
        the whole branch is skipped. The device gate below uses the device
        id (gateEffectiveId) instead of a Firebase uid; the real user's
        identity is enforced by MGAuth + the Firestore rules
        (isMgRealSignedIn), not by this gate. */
  if(authPreviewRealMode()){
    /* no anonymous sign-in in real mode — see the comment above */
  } else if(!gateAuthed){
    try{
      const authMod = await dynImport('https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js');
      const auth = authMod.getAuth(); // default app (already initialized in initFirebase)
      const cred = await authMod.signInAnonymously(auth);
      gateUid = cred.user.uid; gateAuthed = true;
      try { localStorage.setItem('mg_device_id', gateUid); } catch(e){}
    }catch(e){ gateUid = null; gateAuthed = false; gateInfo.localOnly = true; }
  }
  const id = gateEffectiveId();
  const { doc, getDoc, setDoc } = fmod;
  /* 2) Register / refresh this device (own doc only; never blocked=true). */
  try{
    const ref = doc(fdb, 'mg_devices', id);
    const snap = await getDoc(ref);
    const ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
    const p = gateParseUA(ua);
    const base = { deviceId: id, lastSeen: Date.now(), ua, deviceType: p.deviceType,
      browser: p.browser, os: p.os, tz: '', lang: '' };
    try { base.tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch(e){}
    try { base.lang = (typeof navigator !== 'undefined' && navigator.language) || ''; } catch(e){}
    if(!snap.exists()){
      base.firstSeen = Date.now(); base.blocked = false;
      await setDoc(ref, base);
      /* free no-key geo, never blocking */
      try{
        fetch('https://ipapi.co/json/').then(r=>r.json()).then(j=>{
          if(j) setDoc(ref, { ipCity: j.city || '', ipCountry: j.country_name || '' }, { merge: true }).catch(()=>{});
        }).catch(()=>{});
      }catch(e){}
    } else {
      await setDoc(ref, base, { merge: true });
    }
    /* 3) Blocked? */
    const after = await getDoc(ref);
    if(after.exists() && after.data().blocked === true){
      gateState = 'blocked'; gateInfo.reason = 'blocked'; return false;
    }
  }catch(e){ /* device doc unreadable: continue; rules still gate content reads */ }
  /* 4) Access mode */
  let mode = 'public';
  try{
    const accSnap = await getDoc(doc(fdb, 'mg_settings', 'access'));
    if(accSnap.exists()) mode = accSnap.data().mode || 'public';
  }catch(e){}
  gateInfo.mode = mode;
  gateInfo.localSession = false; // stale only until a local session opens below
  if(mode === 'public') { gateState = 'open'; return true; }
  /* 5) Valid session? (doc id = device uid; 30-day expiry; revocable) */
  try{
    const sSnap = await getDoc(doc(fdb, 'mg_access_sessions', id));
    if(sSnap.exists()){
      const s = sSnap.data();
      if(s.revoked !== true && s.expiresAt && s.expiresAt > Date.now()){
        gateState = 'open'; return true;
      }
    }
  }catch(e){}
  /* 5b) [FIX gate-anon-off] Device-local session (granted only when
     Anonymous Auth was OFF and the code/passcode had already validated
     read-only). The code doc is public-readable, so re-validate it here:
     a revoked / expired / used-up code drops the local session and the
     gate comes back. An unreadable doc (offline) keeps the time-boxed
     session — the read failing is not a revocation. */
  const ls = gateReadLocalSession();
  if(ls && ls.expiresAt > Date.now()){
    let ok = true;
    if(ls.mode === 'code' && ls.codeHash){
      try{
        const cSnap = await getDoc(doc(fdb, 'mg_access_codes', ls.codeHash));
        if(!cSnap.exists()) ok = false;
        else{
          const c = cSnap.data();
          if(c.revoked === true || (c.expiresAt && c.expiresAt < Date.now()) || (c.maxUses && (c.uses || 0) >= c.maxUses)) ok = false;
        }
      }catch(e){ ok = true; }
    }
    if(ok){ gateState = 'open'; gateInfo.localSession = true; return true; }
    gateClearLocalSession();
  }
  gateState = 'gate'; return false;
}

async function gateCreateSession(mode, codeHash){
  const { doc, setDoc } = fmod;
  const id = gateEffectiveId();
  await setDoc(doc(fdb, 'mg_access_sessions', id), {
    mode, codeHash: codeHash || null, deviceId: id,
    createdAt: Date.now(), expiresAt: Date.now() + 30*86400000, revoked: false
  });
}
async function gateSubmitPasscode(){
  const input = document.getElementById('gate-pass');
  const msg = document.getElementById('gate-msg');
  const val = (input && input.value) || '';
  if(!val){ if(msg) msg.textContent = t('gateEnterCode'); return; }
  /* Step 1 — read-only validation. mg_settings docs are public-readable
     (allow read: if true), so the passcode hash check works with NO
     sign-in at all. */
  let acc;
  try{
    const { doc, getDoc } = fmod;
    const accSnap = await getDoc(doc(fdb, 'mg_settings', 'access'));
    if(!accSnap.exists()) throw new Error('no-access-doc');
    acc = accSnap.data();
  }catch(e){ if(msg) msg.textContent = t('gateError'); return; }
  const hash = await gateSha256((acc.passcodeSalt || '') + val);
  if(hash !== acc.passcodeHash){ if(msg) msg.textContent = t('gateWrong'); return; }
  /* Step 2 — server session. It needs a signed-in identity; with Anonymous
     Auth OFF the write is denied by the rules. The passcode itself is
     VALID (step 1 passed) — grant a device-local session instead of
     showing the misleading 'wrong code' message the old catch-all showed. */
  try{
    await gateCreateSession('passcode', null);
    gateClearLocalSession(); // a server session supersedes any local one
  }catch(wErr){
    if(!gateAuthed){ gateSaveLocalSession('passcode', null); gateInfo.localSession = true; }
    else { if(msg) msg.textContent = t('gateError'); return; }
  }
  gateState = 'open'; loadFromFirestore(); // reloads data, then render()
}
async function gateSubmitCode(){
  const input = document.getElementById('gate-code');
  const msg = document.getElementById('gate-msg');
  const val = ((input && input.value) || '').trim().toUpperCase();
  if(!val){ if(msg) msg.textContent = t('gateEnterCode'); return; }
  /* Step 1 — read-only validation. mg_access_codes/{hash} is public-readable
     (allow get: if true in the published rules), so existence / revoked /
     expiry / uses can all be checked with NO sign-in at all. A code that
     fails here gets the message that matches its real state. */
  let c, hash;
  try{
    const { doc, getDoc } = fmod;
    hash = await gateSha256(val);
    const cSnap = await getDoc(doc(fdb, 'mg_access_codes', hash));
    if(!cSnap.exists()){ if(msg) msg.textContent = t('gateWrong'); return; }
    c = cSnap.data();
  }catch(e){ if(msg) msg.textContent = t('gateError'); return; }
  if(c.revoked === true){ if(msg) msg.textContent = t('gateRevoked'); return; }
  if(c.expiresAt && c.expiresAt < Date.now()){ if(msg) msg.textContent = t('gateExpired'); return; }
  if(c.maxUses && (c.uses || 0) >= c.maxUses){ if(msg) msg.textContent = t('gateUsedUp'); return; }
  /* Step 2 — server-side marker + session. Both writes REQUIRE a signed-in
     identity (rules: isSignedIn()); with Anonymous Auth OFF in the console
     there is none, so the marker write is denied with permission-denied —
     which the old catch-all misreported as 'used up'. */
  const id = gateEffectiveId();
  const markerId = (c.single === false) ? (hash + '_' + id) : hash;
  try{
    const { doc, setDoc } = fmod;
    await setDoc(doc(fdb, 'mg_code_uses', markerId), { codeHash: hash, deviceId: id, at: Date.now() });
    await gateCreateSession('code', hash);
    gateClearLocalSession(); // a server session supersedes any local one
  }catch(wErr){
    if(!gateAuthed){
      /* The code itself is VALID (step 1 passed) — only the server-side
         recording is unavailable. A single-use code must NOT open here:
         its consumption cannot be recorded, so fail closed with the honest
         reason (gateNoAuth names the console step). A multi-use code opens
         with a device-local session, re-validated on every boot. */
      if(c.single !== false){ if(msg) msg.textContent = t('gateNoAuth'); return; }
      gateSaveLocalSession('code', hash);
      gateInfo.localSession = true;
    } else if(c.single !== false && gateIsDenied(wErr)){
      /* Signed in + single-use: create on an existing marker doc is denied
         by the rules, so the code was already consumed. 'Used up' is the
         honest message only in this case. */
      if(msg) msg.textContent = t('gateUsedUp'); return;
    } else {
      if(msg) msg.textContent = t('gateError'); return;
    }
  }
  gateState = 'open'; loadFromFirestore(); // reloads data, then render()
}

function gateScreenHTML(){
  const ar = (lang === 'ar');
  const L2 = (a, e) => ar ? a : e;
  if(gateState === 'blocked'){
    return '<div class="wrap"><section class="section gate-card"><h2>🚫 ' + esc(L2('هذا الجهاز محظور', 'This device is blocked')) + '</h2>'
      + '<p>' + esc(L2('تم حظر هذا الجهاز من دخول الموقع. إذا كنت تعتقد أن هذا خطأ، تواصل مع إدارة الموقع.', 'This device has been blocked from the site. If you think this is a mistake, contact the site administration.')) + '</p>'
      + '<p class="muted small">' + esc(L2('الحظر يعتمد على هوية المتصفح ويمكن تجاوزه بمسح بيانات الموقع أو استخدام متصفح آخر — أبلغ الإدارة إذا استمر ظهور هذه الرسالة على جهازك.', 'Blocking relies on the browser identity and can be bypassed by clearing site data or using another browser — tell the administration if this message keeps appearing on your device.')) + '</p></section></div>';
  }
  const mode = gateInfo.mode || 'codes';
  let form = '';
  if(mode === 'passcode'){
    form = '<label>' + esc(L2('رمز المرور', 'Passcode')) + '</label>'
      + '<input id="gate-pass" type="password" dir="ltr" autocomplete="off">'
      + '<button class="btn btn-teal" type="button" onclick="window.MG_gatePass()">' + esc(L2('دخول', 'Enter')) + '</button>';
  } else {
    form = '<label>' + esc(L2('كود الاشتراك', 'Subscription code')) + '</label>'
      + '<input id="gate-code" type="text" dir="ltr" autocomplete="off" placeholder="MG-XXXX-XXXX">'
      + '<button class="btn btn-teal" type="button" onclick="window.MG_gateCode()">' + esc(L2('دخول', 'Enter')) + '</button>';
  }
  return '<div class="wrap"><section class="section gate-card"><h2>🔑 ' + esc(L2('الموقع مغلق مؤقتاً', 'The site is currently closed')) + '</h2>'
    + '<p>' + esc(L2('هذا الموقع متاح للمشتركين فقط حالياً. أدخل رمز المرور أو كود الاشتراك للمتابعة.', 'This site is currently available to subscribers only. Enter the passcode or your subscription code to continue.')) + '</p>'
    + form + '<p id="gate-msg" class="msg err"></p>'
    + (gateInfo.localOnly ? '<p class="muted small">' + esc(t('gateLocalNote')) + '</p>' : '')
    + '<p class="muted small">' + esc(L2('حماية الموقع على موقع ثابت هي «أفضل جهد»: الأكواد تنتهي ويمكن إلغاؤها من الإدارة. لا تشارك كودك مع أحد.', 'Protection on a static site is best-effort: codes expire and can be revoked from the admin panel. Do not share your code with anyone.')) + '</p></section></div>';
}
function renderGateScreen(){
  hideSplash(); /* [FIX lock-gate] the gate screen replaces the splash */
  const v = document.getElementById('view');
  if(v) v.innerHTML = gateScreenHTML();
  /* [FIX stage5d-1] the bot answers from bundled data, so a gated user
     must not reach it while the gate screen is up; loadFromFirestore()
     re-mounts it after a successful gate submit. */
  const _fab = document.getElementById('bot-fab'); if(_fab) _fab.remove();
  const _panel = document.getElementById('bot-panel'); if(_panel) _panel.remove();
  const _pfab = document.getElementById('plan-fab'); if(_pfab) _pfab.remove();
  const _pmenu = document.getElementById('plan-menu'); if(_pmenu) _pmenu.remove();
  const app = document.getElementById('app'); if(app) app.classList.remove('hidden');
  const ls = document.getElementById('lang-screen'); if(ls) ls.classList.add('hidden');
  document.documentElement.lang = lang || 'ar';
  document.documentElement.dir = (lang === 'ar') ? 'rtl' : 'ltr';
}

/* ---------- [PATCH stage5d] page-builder: load pages/nav/features + renderer + custom route ---------- */
async function loadPubPages(rSettings){ // rSettings passed in: it is a loadFromFirestore local, not in scope here
  /* mg_pages has NO public list (rules: owner/staff only) — fetch by id.
     The 'home' page is the homepage layout when published. */
  try{
    const { doc, getDoc } = fmod;
    const homeSnap = await getDoc(doc(fdb, 'mg_pages', 'home'));
    if(homeSnap.exists() && homeSnap.data().status === 'published'
       && homeSnap.data().visible !== false){
      pubHomePage = { id: 'home', ...homeSnap.data() };
    }
  }catch(e){ pubHomePage = null; }
  /* navigation + features ride on mg_settings (public read). They were
     already fetched as rSettings above; pick them out here. */
  const byId = {};
  (rSettings || []).forEach(s=>{ byId[s.id] = s; });
  if(byId.navigation) pubNav = byId.navigation;
  if(byId.features) pubFeatures = byId.features;
  if(pubNav) applyPubNav();
}

/* Bottom nav icons: ONE consistent style — inline SVG, same stroke
   (1.8, round caps/joins, currentColor), for every item. The stored nav
   doc carries emoji icons (👤, ✈️ …) which render as coloured emoji on
   iOS next to line glyphs; the map below overrides them per item id, so
   the nav looks the same whatever the admin stored. Unknown ids fall
   back to the stored icon text. Paths match the static nav in index.html. */
const BNAV_SVG = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/></svg>',
  explore: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.1-7-11a7 7 0 0 1 14 0c0 4.9-7 11-7 11z"/><circle cx="12" cy="10" r="2.6"/></svg>',
  trips: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12.5 21 3.5l-6.5 17-4.5-6.5z"/><path d="M21 3.5 10 14"/></svg>',
  favorites: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20.5S3.5 15.5 3.5 9.6A4.6 4.6 0 0 1 12 6.7a4.6 4.6 0 0 1 8.5 2.9c0 5.9-8.5 10.9-8.5 10.9z"/></svg>',
  services: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>',
  account: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.6"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg>'
};
function applyPubNav(){
  if(!pubNav || !pubNav.menus) return;
  const menus = pubNav.menus;
  function label(it){ return (it.label && (it.label[lang] || it.label.en || it.label.ar)) || it.id || ''; }
  function itemHTML(it){
    const href = it.target || '#/home';
    const vis = it.visible === false ? ' style="display:none"' : '';
    return '<a href="' + esc(href) + '"' + vis + '>' + esc(label(it)) + '</a>';
  }
  if(menus.main){
    const nav = document.querySelector('.topnav');
    if(nav) nav.innerHTML = menus.main.filter(i=>i.visible!==false).map(itemHTML).join('');
  }
  if(menus.footer){
    const foot = document.querySelector('.footer .foot-links')
      || document.querySelector('footer.footer');
    if(foot){
      const links = menus.footer.filter(i=>i.visible!==false).map(itemHTML).join('');
      const slot = document.querySelector('.footer .foot-links');
      if(slot) slot.innerHTML = links;
      else if(foot) foot.insertAdjacentHTML('beforeend', '<p class="foot-links">' + links + '</p>');
    }
  }
  if(menus.bottomNav){
    const bn = document.querySelector('#bottom-nav');
    if(bn){
      bn.innerHTML = menus.bottomNav.filter(i=>i.visible!==false).map(it=>{
        const href = it.target || '#/home';
        const iconHTML = BNAV_SVG[it.id] || esc(it.icon || '•');
        return '<a href="' + esc(href) + '" data-bnav="' + esc(it.id) + '"><span class="bnav-ic">' + iconHTML + '</span><span>' + esc(label(it)) + '</span></a>';
      }).join('');
    }
  }
}

function pubSanitize(html){
  let raw = String(html || '');
  raw = raw.replace(/<script[\s\S]*?<\/script\s*>/gi, '');
  raw = raw.replace(/<style[\s\S]*?<\/style\s*>/gi, '');
  raw = raw.replace(/<\/?(iframe|form|object|embed|link|meta|base|title|svg|math)[^>]*>/gi, '');
  raw = raw.replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  raw = raw.replace(/(href|src)\s*=\s*("javascript:[^"]*"|'javascript:[^']*'|javascript:[^\s>]+)/gi, '$1="#"');
  return raw;
}
function pubBlockText(v){ return (v && (v[lang] || v.en || v.ar)) || ''; }
function pubBlockStyle(p){
  let s = '';
  if(p.bg) s += 'background:' + p.bg + ';';
  if(p.color) s += 'color:' + p.color + ';';
  return s ? ' style="' + esc(s) + '"' : '';
}
function pubRenderBlock(b){
  const p = b.props || {};
  const title = pubBlockText(p.title);
  const sub = pubBlockText(p.subtitle);
  const linkText = pubBlockText(p.linkText) || title;
  switch(b.type){
    case 'hero': {
      const img = p.image || heroPhoto();
      return '<section class="hero-photo">' +
        (img ? '<img class="hero-img" src="' + esc(img) + '" alt="" onerror="this.remove()">' : '') +
        '<div class="hero-shade"></div><div class="hero-inner"><h1>' + esc(title || heroText('title')) + '</h1><p>' +
        esc(sub || heroText('subtitle')) + '</p>' +
        (p.link ? '<a class="btn" href="' + esc(p.link) + '">' + esc(linkText) + '</a>' : '') +
        '</div></section>';
    }
    case 'categoriesGrid':
      return '<section class="section"><div class="section-head"><h2>' + esc(title || t('exploreByType')) + '</h2></div><div class="cat-grid">' +
        categories.map(catCard).join('') + '</div></section>';
    case 'featuredPlaces': {
      const feat = places.filter(isFeatured);
      if(!feat.length) return '';
      return '<section class="section"><div class="section-head"><h2>✦ ' + esc(title || t('featuredPlaces')) + '</h2></div><div class="feat-row">' +
        feat.map(featuredCard).join('') + '</div></section>';
    }
    case 'banner':
      return '<section class="section"><div class="plan-banner"' + pubBlockStyle(p) + '><div class="pb-text"><h2>' + esc(title) + '</h2><p>' + esc(sub) + '</p>' +
        (p.link ? '<a class="btn" href="' + esc(p.link) + '">' + esc(linkText) + '</a>' : '') + '</div></div></section>';
    case 'textImage':
      return '<section class="section"><div class="section-head"><h2>' + esc(title) + '</h2></div>' +
        (p.image ? '<img src="' + esc(p.image) + '" alt="" style="max-width:100%;border-radius:16px">' : '') +
        '<p>' + esc(sub) + '</p></section>';
    case 'video': {
      const u = p.videoUrl || '';
      if(!u) return '';
      let embed = '';
      const yt = u.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{6,})/);
      if(yt) embed = '<iframe src="https://www.youtube.com/embed/' + esc(yt[1]) + '" allowfullscreen style="width:100%;aspect-ratio:16/9;border:0;border-radius:16px"></iframe>';
      else embed = '<video src="' + esc(u) + '" controls style="width:100%;border-radius:16px"></video>';
      return '<section class="section"><div class="section-head"><h2>' + esc(title) + '</h2></div>' + embed + '</section>';
    }
    case 'gallery':
      return '<section class="section"><div class="section-head"><h2>' + esc(title) + '</h2></div><div class="place-grid">' +
        (p.images || []).map(u=>'<img src="' + esc(u) + '" alt="" loading="lazy" style="width:100%;border-radius:12px">').join('') + '</div></section>';
    case 'faq':
      return '<section class="section"><div class="section-head"><h2>' + esc(title) + '</h2></div>' +
        (p.faq || []).map(f=>'<details class="faq-item"><summary>' + esc(f.q || '') + '</summary><p>' + esc(f.a || '') + '</p></details>').join('') + '</section>';
    case 'contact':
      return '<section class="section"><div class="section-head"><h2>' + esc(title) + '</h2></div><p>' + esc(sub) + '</p>' +
        (p.link ? '<p><a class="btn" href="' + esc(p.link) + '">' + esc(linkText) + '</a></p>' : '') + '</section>';
    case 'ad':
      return (p.adId && featureEnabled('ads')) ? adsHTML('page', 'banner', 1) : '';
    case 'map': {
      let href = 'https://www.google.com/maps?q=';
      if(p.placeId){ const pl = getPlace(p.placeId); if(pl && pl.lat) href += pl.lat + ',' + pl.lng; else href += encodeURIComponent(pubBlockText(pl && pl.name) || p.placeId); }
      else if(p.lat) href += p.lat + ',' + (p.lng || '');
      else href += 'Egypt';
      return '<section class="section"><div class="section-head"><h2>' + esc(title) + '</h2></div><p><a class="btn" target="_blank" rel="noopener" href="' + esc(href) + '">' + esc(t('openInMaps')) + '</a></p></section>';
    }
    case 'safeHtml':
      return '<section class="section"><div class="page-html">' + pubSanitize(p.html || '') + '</div></section>';
    default: return '';
  }
}
function pubRenderBlocks(blocks){
  return (blocks || []).map(pubRenderBlock).join('');
}

async function renderCustomPage(slug){
  const view = document.getElementById('view');
  try{
    const { doc, getDoc } = fmod;
    const snap = await getDoc(doc(fdb, 'mg_pages', slug));
    if(!snap.exists() || snap.data().status !== 'published'){
      view.innerHTML = '<div class="wrap"><section class="section"><h2>' +
        esc(lang === 'ar' ? 'الصفحة غير موجودة' : 'Page not found') +
        '</h2><p><a class="btn" href="#/home">' +
        esc(lang === 'ar' ? 'الصفحة الرئيسية' : 'Home') + '</a></p></section></div>';
      return;
    }
    const page = snap.data();
    view.innerHTML = '<div class="wrap">' + pubRenderBlocks(page.blocks || []) + '</div>';
    applySettings();
    observeAds();
  }catch(e){
    view.innerHTML = '<div class="wrap"><section class="section"><h2>' +
      esc(lang === 'ar' ? 'تعذّر تحميل الصفحة' : 'Could not load the page') +
      '</h2></section></div>';
  }
}

async function loadFromFirestore(){
  if(!fdb || !fmod) return;
  try{
    const { collection, getDocs } = fmod;
    const readCol = async (name)=>{
      try{
        const snap = await withTimeout(getDocs(collection(fdb, name)), 8000);
        const out = []; snap.forEach(d=>out.push({ id: d.id, ...d.data() }));
        return out;
      }catch(e){ return null; }
    };
    const [rPlaces, rServices, rCats, rSettings, rTrans, rAds, rSpon, rPlans, rRatings, rNearby] = await Promise.all([
      readCol("mg_places"), readCol("mg_services"), readCol("mg_categories"),
      readCol("mg_settings"), readCol("mg_translations"), readCol("mg_ads"),
      readCol("mg_sponsored"), readCol("mg_plans"), readCol("mg_ratings"),
      readCol("mg_nearby_services")
    ]);
    if(rPlaces && rPlaces.length){
      const byId = {}; places.forEach(p=>byId[p.id]=p);
      rPlaces.forEach(rp=>{ if(byId[rp.id]) Object.assign(byId[rp.id], rp); else places.push(rp); });
      meta.totalPlaces = places.length;
    }
    if(rServices && rServices.length) services = rServices;
    if(rNearby && rNearby.length){ rNearby.forEach(function(d){ if(d.placeId && Array.isArray(d.services)) nearbyOSM[d.placeId] = d.services; }); }
    if(rCats && rCats.length) categories = rCats;
    if(rSettings){
      /* mg_settings docs (written by the admin seed / editors):
         site (name/tagline), homepage (sections + hero), theme,
         payment ({mode}), bot (config), languages. Each doc merges
         into its own settings slot; the bundled defaults stay as seed. */
      const byId = {};
      rSettings.forEach(s=>{ byId[s.id] = s; });
      const base = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
      if(byId.site){
        if(byId.site.name) base.site = { name: byId.site.name, tagline: byId.site.tagline || "" };
        if(byId.site.dataUpdated) base.dataUpdated = byId.site.dataUpdated;
      }
      if(byId.homepage) base.homepage = byId.homepage;
      if(byId.theme) base.theme = Object.assign({}, base.theme, byId.theme);
      if(byId.payment && byId.payment.mode) base.paymentMode = byId.payment.mode;
      if(byId.bot) base.bot = byId.bot;
      if(byId.booking) base.booking = byId.booking;
      if(byId.appLock) base.appLock = byId.appLock;
      if(byId.paymentMethods) base.paymentMethods = byId.paymentMethods;
      if(byId.payment && byId.payment.instapayHandle !== undefined) base.instapayHandle = byId.payment.instapayHandle;
      settings = base;
    }
    await loadPubPages(rSettings);
    if(rTrans){
      rTrans.forEach(doc=>{
        remoteI18n[doc.id] = { ui: doc.ui || {}, places: doc.places || {} };
      });
    }
    const allAds = [];
    (rAds||[]).forEach(a=>allAds.push({...a, _kind:"ad"}));
    (rSpon||[]).forEach(a=>allAds.push({...a, _kind:"sponsored"}));
    if(allAds.length) ads = allAds;
    if(rPlans && rPlans.length) subPlans = rPlans;
    if(rRatings && rRatings.length){
      rRatings.forEach(r=>{
        ratings[r.placeId] = ratings[r.placeId] || [];
        if(!ratings[r.placeId].some(x=>x.remoteId===r.id))
          ratings[r.placeId].push({ stars: r.stars, comment: r.comment || "", at: r.at || 0, remoteId: r.id });
      });
    }
    applySettings();
    applyTestSettings();
    /* [FIX lock-gate] the lock state is known only when the mg_settings
       read succeeded (rSettings non-null). Record it + cache it. When the
       read failed and there is no cached state, do NOT render home content
       and do NOT hide a lock screen that is showing — the splash (with its
       retry button) stays up instead. A cached state is the fallback for a
       failed re-confirm (cached-unlocked keeps the home it already
       rendered; cached-locked keeps the maintenance screen). */
    if(rSettings){ lockKnown = true; lockCacheWrite(appLockState()); }
    if(appLockState()){ hideSplash(); showLockScreen(); return; }
    if(!lockKnown){
      /* The live read failed: fall back to the CACHED state (not the
         bundled default, which is always unlocked). A cached-locked state
         keeps the maintenance screen (fail-closed); no cache means the
         lock state is unknown, so never render home content. */
      const cached = lockCacheRead();
      if(cached && cached.locked === true){ hideSplash(); showLockScreen(); return; }
      if(!cached){ showSplash(); return; }
      /* cached unlocked: fall through and render the home it already has. */
    }
    hideLockScreen(); /* cached-locked -> unlocked transition (or a no-op) */
    hideSplash();
    render();
    mountBot(); mountPlanFab(); mountGetThereFab(); /* [FIX stage5d-1] re-mount after a successful gate submit */
  }catch(e){ /* keep bundled data */ }
}
async function fsAdd(colName, data){
  if(!fdb || !fmod) return null;
  try{
    const { collection, addDoc } = fmod;
    const ref = await addDoc(collection(fdb, colName), data);
    return ref.id;
  }catch(e){ return null; }
}

/* ============================================================================
   MasrGuide — SIMPLE BOOKING patch (v2.2 follow-up, NOT yet applied)
   ----------------------------------------------------------------------------
   HOW TO APPLY: see booking-PATCH-NOTES.md next to this file. It lists
   6 edits with EXACT anchors (grep-verified against public/app.js as it
   stood on 2026-11-28 ~01:50 EET — the file already contains the v2.2
   hero changes AND the applied directions patch: t2(), directionsBtn(),
   renderNearbyMap()). The parent re-verifies every anchor before applying.
   This file is the NEW CODE only. Nothing in it is live until applied.

   What it adds (zero cost, no payment, no backend):
   1. A booking form on the place detail page (target = the place or one
      of its nearby services, name, date, phone). Shown ONLY when the
      feature is enabled in settings (mg_settings/booking.enabled —
      default OFF; the owner enables it from the admin).
   2. Client-side validation (name 2–100 chars, valid date not in the
      past, phone 6–20 digits) with clear messages in all 11 languages.
   3. Submit writes ONE doc to mg_requests (write-only: the public site
      NEVER reads mg_requests — no getDocs/getDoc/readCol on it anywhere
      in this file). Payload fields are exactly the ones the rules allow.
   4. Daily cap per device: localStorage throttle (mg_bkCount) + a
      per-device counter doc mg_request_counters/{deviceId}_{YYYY-MM-DD}
      incremented with FieldValue.increment(1) after a successful
      request. The rules check that counter before allowing a create.
      BEST-EFFORT (stated in the admin UI too): with no backend a
      determined device can clear storage (new deviceId) or lie about
      the day — the cap stops ordinary overuse, not deliberate abuse.
   5. A small "احجز" button on every nearby-service row (sets the form
      target to that service and scrolls to the form).

   The device id reuses localStorage key "mg_device_id" — the same key
   the device-access patch uses — so the two features agree on one id
   when both are applied. This patch does NOT depend on that patch:
   bookingDeviceId() creates the id itself when missing.

   Texts: tb() reads admin-edited texts from settings.booking.texts
   (ar/en, edited in the admin) first, then this bundled 11-language
   table. Field labels are editable from the admin; the three fields
   themselves are always required (the Firestore rules require them).
   ========================================================================== */

/* ---------- booking i18n (16 keys x 11 languages) ----------
   tb() prefers the admin-edited settings.booking.texts (ar/en) and
   falls back to this table, then to English. */
var MG_BOOKING_I18N = {
  bookingTitle:{ar:"احجز زيارتك",en:"Book your visit",fr:"Réservez votre visite",de:"Besuch buchen",es:"Reserva tu visita",it:"Prenota la tua visita",ru:"Забронировать визит",zh:"预订参观",ja:"訪問を予約する",tr:"Ziyaretinizi ayırtın",pt:"Reserve sua visita"},
  bookingSub:{ar:"أرسل طلبك وسيؤكده المالك. بدون دفع — الطلب مجرد حجز.",en:"Send your request and the owner will confirm it. No payment — the request is only a booking.",fr:"Envoyez votre demande, le propriétaire la confirmera. Aucun paiement — la demande est une simple réservation.",de:"Senden Sie Ihre Anfrage, der Eigentümer bestätigt sie. Keine Zahlung – die Anfrage ist nur eine Buchung.",es:"Envía tu solicitud y el propietario la confirmará. Sin pago: la solicitud es solo una reserva.",it:"Invia la richiesta e il proprietario la confermerà. Nessun pagamento: la richiesta è solo una prenotazione.",ru:"Отправьте заявку, и владелец её подтвердит. Без оплаты — заявка это только бронирование.",zh:"发送请求，负责人会确认。无需付款——请求仅为预订。",ja:"リクエストを送信すると、オーナーが確認します。支払いは不要です。",tr:"İsteğinizi gönderin, sahibi onaylasın. Ödeme yok — istek yalnızca bir rezervasyondur.",pt:"Envie sua solicitação e o proprietário a confirmará. Sem pagamento — a solicitação é apenas uma reserva."},
  bookThis:{ar:"احجز",en:"Book",fr:"Réserver",de:"Buchen",es:"Reservar",it:"Prenota",ru:"Забронировать",zh:"预订",ja:"予約する",tr:"Ayırt",pt:"Reservar"},
  bkTarget:{ar:"الحجز لـ",en:"Booking for",fr:"Réservation pour",de:"Buchung für",es:"Reserva para",it:"Prenotazione per",ru:"Бронирование для",zh:"预订对象",ja:"予約対象",tr:"Rezervasyon için",pt:"Reserva para"},
  bkName:{ar:"الاسم",en:"Name",fr:"Nom",de:"Name",es:"Nombre",it:"Nome",ru:"Имя",zh:"姓名",ja:"名前",tr:"Ad",pt:"Nome"},
  bkDate:{ar:"التاريخ",en:"Date",fr:"Date",de:"Datum",es:"Fecha",it:"Data",ru:"Дата",zh:"日期",ja:"日付",tr:"Tarih",pt:"Data"},
  bkPhone:{ar:"رقم التليفون",en:"Phone number",fr:"Numéro de téléphone",de:"Telefonnummer",es:"Número de teléfono",it:"Numero di telefono",ru:"Номер телефона",zh:"电话号码",ja:"電話番号",tr:"Telefon numarası",pt:"Número de telefone"},
  bkSend:{ar:"إرسال الطلب",en:"Send request",fr:"Envoyer la demande",de:"Anfrage senden",es:"Enviar solicitud",it:"Invia richiesta",ru:"Отправить заявку",zh:"发送请求",ja:"リクエストを送信",tr:"İsteği gönder",pt:"Enviar solicitação"},
  bkSuccess:{ar:"تم إرسال طلبك بنجاح — سيؤكده المالك قريباً.",en:"Your request was sent — the owner will confirm it soon.",fr:"Votre demande a été envoyée — le propriétaire la confirmera bientôt.",de:"Ihre Anfrage wurde gesendet – der Eigentümer bestätigt sie bald.",es:"Tu solicitud fue enviada — el propietario la confirmará pronto.",it:"La tua richiesta è stata inviata — il proprietario la confermerà presto.",ru:"Ваша заявка отправлена — владелец скоро её подтвердит.",zh:"您的请求已发送——负责人会尽快确认。",ja:"リクエストを送信しました。オーナーがまもなく確認します。",tr:"İsteğiniz gönderildi — sahibi yakında onaylayacak.",pt:"Sua solicitação foi enviada — o proprietário a confirmará em breve."},
  bkOffline:{ar:"الحجز غير متاح حالياً — تحقق من الاتصال وحاول مجدداً.",en:"Booking is unavailable right now — check your connection and try again.",fr:"La réservation est indisponible pour le moment — vérifiez votre connexion et réessayez.",de:"Buchung ist derzeit nicht verfügbar – prüfen Sie Ihre Verbindung und versuchen Sie es erneut.",es:"La reserva no está disponible ahora — revisa tu conexión e inténtalo de nuevo.",it:"La prenotazione non è disponibile al momento — controlla la connessione e riprova.",ru:"Бронирование сейчас недоступно — проверьте соединение и попробуйте снова.",zh:"目前无法预订——请检查网络连接后重试。",ja:"現在予約はご利用いただけません。接続を確認して再度お試しください。",tr:"Rezervasyon şu anda kullanılamıyor — bağlantınızı kontrol edip tekrar deneyin.",pt:"A reserva está indisponível no momento — verifique sua conexão e tente novamente."},
  bkFailed:{ar:"تعذّر إرسال الطلب — حاول مجدداً.",en:"Could not send the request — please try again.",fr:"Impossible d’envoyer la demande — veuillez réessayer.",de:"Anfrage konnte nicht gesendet werden – bitte erneut versuchen.",es:"No se pudo enviar la solicitud — inténtalo de nuevo.",it:"Impossibile inviare la richiesta — riprova.",ru:"Не удалось отправить заявку — попробуйте снова.",zh:"无法发送请求——请重试。",ja:"リクエストを送信できませんでした。もう一度お試しください。",tr:"İstek gönderilemedi — lütfen tekrar deneyin.",pt:"Não foi possível enviar a solicitação — tente novamente."},
  bkLimit:{ar:"وصلت للحد اليومي للطلبات من هذا الجهاز — حاول غداً.",en:"You reached today’s request limit for this device — try again tomorrow.",fr:"Vous avez atteint la limite quotidienne de demandes pour cet appareil — réessayez demain.",de:"Sie haben das Tageslimit für Anfragen von diesem Gerät erreicht – versuchen Sie es morgen erneut.",es:"Alcanzaste el límite diario de solicitudes de este dispositivo — inténtalo mañana.",it:"Hai raggiunto il limite giornaliero di richieste per questo dispositivo — riprova domani.",ru:"Вы достигли дневного лимита заявок для этого устройства — попробуйте завтра.",zh:"您已达到此设备的今日请求上限——请明天再试。",ja:"このデバイスの本日のリクエスト上限に達しました。明日再度お試しください。",tr:"Bu cihaz için bugünkü istek sınırına ulaştınız — yarın tekrar deneyin.",pt:"Você atingiu o limite diário de solicitações deste dispositivo — tente amanhã."},
  errName:{ar:"اكتب الاسم (حرفان على الأقل).",en:"Enter your name (at least 2 characters).",fr:"Indiquez votre nom (au moins 2 caractères).",de:"Geben Sie Ihren Namen ein (mindestens 2 Zeichen).",es:"Escribe tu nombre (al menos 2 caracteres).",it:"Inserisci il nome (almeno 2 caratteri).",ru:"Введите имя (минимум 2 символа).",zh:"请输入姓名（至少 2 个字符）。",ja:"名前を入力してください（2文字以上）。",tr:"Adınızı yazın (en az 2 karakter).",pt:"Digite seu nome (pelo menos 2 caracteres)."},
  errDate:{ar:"اختر تاريخاً صحيحاً.",en:"Choose a valid date.",fr:"Choisissez une date valide.",de:"Wählen Sie ein gültiges Datum.",es:"Elige una fecha válida.",it:"Scegli una data valida.",ru:"Выберите корректную дату.",zh:"请选择有效日期。",ja:"有効な日付を選択してください。",tr:"Geçerli bir tarih seçin.",pt:"Escolha uma data válida."},
  errDatePast:{ar:"التاريخ لا يمكن أن يكون في الماضي.",en:"The date cannot be in the past.",fr:"La date ne peut pas être dans le passé.",de:"Das Datum darf nicht in der Vergangenheit liegen.",es:"La fecha no puede ser del pasado.",it:"La data non può essere nel passato.",ru:"Дата не может быть в прошлом.",zh:"日期不能是过去的日期。",ja:"過去の日付は指定できません。",tr:"Tarih geçmişte olamaz.",pt:"A data não pode ser do passado."},
  errPhone:{ar:"اكتب رقم تليفون صحيح (6–20 رقماً).",en:"Enter a valid phone number (6–20 digits).",fr:"Indiquez un numéro de téléphone valide (6 à 20 chiffres).",de:"Geben Sie eine gültige Telefonnummer ein (6–20 Ziffern).",es:"Escribe un número de teléfono válido (6–20 dígitos).",it:"Inserisci un numero di telefono valido (6–20 cifre).",ru:"Введите корректный номер телефона (6–20 цифр).",zh:"请输入有效电话号码（6–20 位数字）。",ja:"有効な電話番号を入力してください（6〜20桁）。",tr:"Geçerli bir telefon numarası yazın (6–20 hane).",pt:"Digite um número de telefone válido (6–20 dígitos)."}
};
function tb(k){
  var ov = settings.booking && settings.booking.texts && settings.booking.texts[k];
  if(ov && ov[lang]) return ov[lang];
  if(ov && ov.en) return ov.en;
  var row = MG_BOOKING_I18N[k];
  if(!row) return k;
  return row[lang] || row.en || k;
}

/* ---------- booking config (mg_settings/booking; default OFF) ---------- */
var DEFAULT_BOOKING = { enabled: false, dailyCap: 5 };
function bookingCfg(){
  var b = settings.booking || {};
  var cap = (typeof b.dailyCap === "number" && b.dailyCap >= 1 && b.dailyCap <= 100) ? Math.floor(b.dailyCap) : DEFAULT_BOOKING.dailyCap;
  return { enabled: b.enabled === true, dailyCap: cap };
}

/* ---------- device id (shared key with the device-access patch) ---------- */
function bookingDeviceId(){
  var id = null;
  try{ id = localStorage.getItem("mg_device_id"); }catch(e){}
  if(id) return id;
  try{
    if(window.crypto && window.crypto.randomUUID) id = window.crypto.randomUUID();
    else id = "bk-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
    localStorage.setItem("mg_device_id", id);
  }catch(e){ id = "bk-" + Date.now(); }
  return id;
}

/* ---------- dates ---------- */
function todayLocal(){
  var d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth()+1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

/* ---------- validation (pure — covered by /tmp/smoke-booking.js) ---------- */
function validBookingPhone(ph){
  if(ph == null) return false;
  var raw = String(ph).trim();
  if(raw.length < 6 || raw.length > 21) return false;
  var digits = raw.replace(/[\s\-().]/g, "");
  return /^\+?\d{6,20}$/.test(digits);
}
function validBookingDate(ds, today){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(String(ds || ""))) return "invalid";
  var parts = String(ds).split("-");
  var d = new Date(String(ds) + "T00:00:00");
  if(isNaN(d.getTime())) return "invalid";
  /* reject impossible dates like 2026-02-30 (JS rolls them over) */
  if(d.getFullYear() !== +parts[0] || d.getMonth()+1 !== +parts[1] || d.getDate() !== +parts[2]) return "invalid";
  if(String(ds) < (today || todayLocal())) return "past";
  return "ok";
}
function validateBooking(f){
  /* f: {name, date, phone}. Returns null when valid, else a tb() key. */
  var name = String(f.name == null ? "" : f.name).trim();
  if(name.length < 2 || name.length > 100) return "errName";
  var dv = validBookingDate(f.date);
  if(dv === "invalid") return "errDate";
  if(dv === "past") return "errDatePast";
  if(!validBookingPhone(f.phone)) return "errPhone";
  return null;
}
function buildBookingPayload(targetType, targetId, f, deviceId, day){
  return {
    targetType: targetType, targetId: String(targetId),
    name: String(f.name).trim(), date: String(f.date), phone: String(f.phone).trim(),
    status: "new", deviceId: deviceId, day: day, createdAt: Date.now()
  };
}

/* ---------- daily cap: localStorage throttle + Firestore counter ---------- */
function bookingCountToday(){
  var rec = LS.get("bkCount", null);
  var today = todayLocal();
  if(!rec || rec.day !== today) return { day: today, count: 0 };
  return rec;
}
function bookingLimitHit(){
  return bookingCountToday().count >= bookingCfg().dailyCap;
}
function bookingCountInc(){
  var rec = bookingCountToday();
  rec.count += 1;
  LS.set("bkCount", rec);
  return rec;
}
async function fsCounterInc(deviceId, day){
  if(!fdb || !fmod) return false;
  try{
    var setDocFn = fmod.setDoc, docFn = fmod.doc, incFn = fmod.increment;
    if(!setDocFn || !docFn || !incFn) return false;
    await setDocFn(docFn(fdb, "mg_request_counters", deviceId + "_" + day),
      { deviceId: deviceId, day: day, count: incFn(1) }, { merge: true });
    return true;
  }catch(e){ return false; }
}

/* ---------- booking form (place page; target = place or a nearby service) ---------- */
function bookingSectionHTML(p, svcs){
  if(!bookingCfg().enabled) return "";
  var opts = '<option value="place:' + esc(p.id) + '">' + esc(placeText(p, "name")) + '</option>'
    + (svcs || []).map(function(s){
        return '<option value="service:' + esc(s.id) + '">' + esc(L(s.name)) + ' (' + esc(s.type || "") + ')</option>';
      }).join("");
  return '<h2 style="margin-top:18px">📅 ' + esc(tb("bookingTitle")) + '</h2>'
    + '<div class="panel" id="booking-panel">'
    + '<p class="muted small">' + esc(tb("bookingSub")) + '</p>'
    + '<div class="form-grid">'
    + '<div><label>' + esc(tb("bkTarget")) + '</label><select id="bk-target">' + opts + '</select></div>'
    + '<div><label>' + esc(tb("bkName")) + '</label><input id="bk-name" type="text" maxlength="100" autocomplete="name"></div>'
    + '<div><label>' + esc(tb("bkDate")) + '</label><input id="bk-date" type="date" min="' + todayLocal() + '"></div>'
    + '<div><label>' + esc(tb("bkPhone")) + '</label><input id="bk-phone" type="tel" dir="ltr" maxlength="25" autocomplete="tel"></div>'
    + '</div>'
    + '<p class="bk-err" id="bk-err" hidden></p>'
    + '<div style="margin-top:10px"><button class="btn btn-teal" onclick="MG.submitBookingRequest(\'' + p.id + '\')">' + esc(tb("bkSend")) + '</button></div>'
    + '</div>';
}
function setBookingTarget(serviceId){
  var sel = document.getElementById("bk-target");
  if(sel){
    sel.value = "service:" + serviceId;
    var panel = document.getElementById("booking-panel");
    if(panel && panel.scrollIntoView) panel.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}
async function submitBookingRequest(placeId){
  if(!bookingCfg().enabled) return;
  var errEl = document.getElementById("bk-err");
  function showErr(k){ if(errEl){ errEl.textContent = tb(k); errEl.hidden = false; } }
  function clearErr(){ if(errEl) errEl.hidden = true; }
  var sel = document.getElementById("bk-target");
  var nameEl = document.getElementById("bk-name");
  var dateEl = document.getElementById("bk-date");
  var phoneEl = document.getElementById("bk-phone");
  if(!sel || !nameEl || !dateEl || !phoneEl) return;
  var parts = String(sel.value || "").split(":");
  var targetType = parts[0] === "service" ? "service" : "place";
  var targetId = parts.slice(1).join(":") || placeId;
  var f = { name: nameEl.value, date: dateEl.value, phone: phoneEl.value };
  var bad = validateBooking(f);
  if(bad){ showErr(bad); return; }
  if(bookingLimitHit()){ showErr("bkLimit"); return; }
  if(!fdb || !fmod){ showErr("bkOffline"); return; }
  var day = todayLocal();
  var deviceId = bookingDeviceId();
  var payload = buildBookingPayload(targetType, targetId, f, deviceId, day);
  var id = await fsAdd("mg_requests", payload);
  if(!id){ showErr("bkFailed"); return; }
  bookingCountInc();
  fsCounterInc(deviceId, day); /* best-effort: the rules enforce the cap on read */
  clearErr();
  nameEl.value = ""; dateEl.value = ""; phoneEl.value = "";
  toast(tb("bkSuccess"));
}

/* ---------- helpers ---------- */
function getPlace(id){ return places.find(p=>p.id===id); }
function catOf(id){ return categories.find(c=>c.id===id); }
function stars(r){ const f=Math.round(r||0); return "★".repeat(Math.max(0,Math.min(5,f)))+"☆".repeat(5-Math.max(0,Math.min(5,f))); }
function fmt(n){ try{ return Number(n||0).toLocaleString(lang==="ar"?"ar-EG":"en-US"); }catch(e){ return String(n||0); } }
/* Day numbers on the trips screens are zero-padded Latin digits (DAY 02),
   matching the reference design in both languages. */
function pad2(n){ return String(n).padStart(2,"0"); }
function avgRating(p){
  const rs = ratings[p.id]||[];
  if(!rs.length) return (p.rating==null? null : p.rating);
  const all = rs.map(r=>r.stars); if(p.rating!=null) all.push(p.rating*3);
  return Math.round((all.reduce((a,b)=>a+b,0)/all.length)*10)/10;
}
function totalReviews(p){ return (p.reviews||0) + (ratings[p.id]||[]).length; }
function isFeatured(p){ return !!p.featured; }
/* ============================================================================
   MasrGuide — PHONES patch (v2.2 follow-up, NOT yet applied)
   ----------------------------------------------------------------------------
   HOW TO APPLY: see phones-PATCH-NOTES.md next to this file. It lists the
   edits with EXACT anchors (grep-verified against public/app.js as it stood
   on 2026-11-28 ~01:40 EET — the file already contains the v2.2 hero
   changes; the parent re-verifies every anchor before applying).
   This file is the NEW CODE only. Nothing in it is live until applied.

   What it adds:
   1. telHref(phone) — strips everything but digits and a leading "+" so
      the tel: link is always clean, even if the stored number has spaces
      or dashes (e.g. "+20 2 2791 7000" -> "tel:+20227917000").
   2. callBtn(item) — a "📞 <number>" call button (tel: link) shown ONLY
      when the item has a VERIFIED phone (phone set AND phoneVerified
      === true). Nothing is rendered when the phone is missing or
      unverified — no dead button, no guessed number.
   3. The button is added to every nearby-service row (svcBlock) on the
      place page, next to the directions button from the directions patch.

   Data contract (from phones-update.json, merged into data-v2.js):
   services may carry: phone (string, as displayed publicly, or null),
   phoneSource (URL or "OSM phone tag (node/way <id>)", or null),
   phoneVerified (true | false), phoneNote ("branch" | "hotline" |
   "WhatsApp only" | "no documented number").
   The button NEVER uses a phone without phoneVerified === true.
   NOTHING is hardcoded: every number comes from the data fields.

   Composition with the DIRECTIONS patch: both patches touch the same
   svcBlock line. This patch gives BOTH variants in phones-PATCH-NOTES.md
   (directions applied first, or phones applied first). The helper below
   works on ANY item with phone/phoneVerified — so when the nearby-services
   (OSM) patch lands, its rows get a call button too if they render through
   svcBlock or call callBtn() themselves.
   ========================================================================== */

/* ---------- phone helpers ---------- */
function telHref(phone){
  if(!phone) return "";
  var d = String(phone).replace(/[^0-9+]/g, "");
  /* keep at most one leading "+" (a stray "+" mid-number is dropped) */
  if(d.indexOf("+") > 0) d = d.replace(/\+/g, "");
  if(d.indexOf("+") === 0) d = "+" + d.slice(1).replace(/\+/g, "");
  return "tel:" + d;
}

/* Call button — rendered ONLY for a verified phone. Unverified / missing
   phone -> empty string (no button at all). The number is shown as stored
   (with spaces, as the business displays it); the href is the cleaned
   tel: form. */
function callBtn(it){
  if(!it || !it.phone || it.phoneVerified !== true) return "";
  var disp = String(it.phone).trim();
  if(!disp) return "";
  return ' <a class="btn btn-ghost btn-sm" href="' + esc(telHref(disp)) + '" onclick="event.stopPropagation()">📞 ' + esc(disp) + '</a>';
}

/* Real distance formatter: "850 م" / "2.3 كم" (or "m"/"km"). */
function fmtDistKm(d){
  if(d == null) return "";
  if(d < 1) return Math.round(d*1000) + " " + (lang === "ar" ? "م" : "m");
  return (Math.round(d*10)/10) + " " + (lang === "ar" ? "كم" : "km");
}
/* Nearby services: same city AND verified coordinates AND real distance
   <= 10 km from the place, sorted nearest first. The stored `dist` field
   was human-entered and often wrong (e.g. "500 م" for a 10.8 km service),
   so it is no longer used for display or sorting. */
/* Featured badge: "مميز" only while the site is in free mode; the
   "مدفوع / paid" wording appears only when payment mode is enabled. */
function featuredBadge(){
  return settings.paymentMode === "paid" ? t("featuredPaid") : t("featuredBadge");
}
function servicesNear(p){
  if(p.lat == null || p.lng == null) return [];
  return services.filter(function(s){
    if(s.city !== p.city.ar && s.city !== p.city.en) return false;
    if(s.lat == null || s.lng == null || s.coordsVerified !== "verified") return false;
    var d = havKm(p, s);
    if(d == null || d > 10) return false;
    s._distKm = d;
    return true;
  }).sort(function(a,b){ return a._distKm - b._distKm; });
}
function routesFor(p){
  return cityRoutes[p.city.ar] || cityRoutes[p.city.en] || cityRoutes["default"] || [];
}
function priceLabel(p){
  const eg = p.priceEg, fo = p.priceForeign;
  if(eg==null && fo==null) return t("notAvailable");
  if(!eg && !fo) return t("free");
  const parts = [];
  if(eg!=null) parts.push(t("eg")+": "+fmt(eg)+" "+t("egp"));
  if(fo!=null) parts.push(t("foreign")+": "+fmt(fo)+" "+t("egp"));
  return parts.join(" • ");
}
function priceCell(v){
  if(v==null) return t("notAvailable");
  if(v===0) return t("free");
  return fmt(v)+" "+t("egp");
}
function effPrice(p){ return p.priceForeign!=null ? p.priceForeign : p.priceEg; }
function textOrNA(v){ return (v==null || String(v).trim()==="") ? t("notAvailable") : esc(v); }
function toast(msg){
  const el = $("#toast"); if(!el) return;
  el.textContent = msg; el.classList.remove("hidden");
  clearTimeout(toast._t); toast._t = setTimeout(()=>el.classList.add("hidden"), 2600);
}
/* ============================================================================
   MasrGuide — DIRECTIONS patch (v2.2 follow-up, NOT yet applied)
   ----------------------------------------------------------------------------
   HOW TO APPLY: see directions-PATCH-NOTES.md next to this file. It lists
   6 edits with EXACT anchors (grep-verified against public/app.js as it
   stood on 2026-11-28 ~01:40 EET — the file already contains the v2.2
   hero changes; the parent re-verifies every anchor before applying).
   This file is the NEW CODE only. Nothing in it is live until applied.

   What it adds:
   1. mapsUrl(item) — REPLACES the old one (which always built a Google
      search URL). Verified coords -> directions URL (Google Maps dir, or
      Apple Maps daddr on iOS). Approximate coords -> search URL by
      name+city (Google Maps search, or Apple Maps ?q= on iOS), labelled
      "الموقع تقريبي". NO coords -> null (AUDIT 2026-11-28: no directions
      button at all). An admin-set mapsLink override wins over everything.
   2. directionsBtn(item) — the "الاتجاهات" button + approx label.
   3. renderNearbyMap(place) — a Leaflet map of nearby services WITH coords
      on the place page (gold pin = verified, grey pin = approximate,
      brown pin = the place itself), reusing loadLeaflet() +
      renderSchematicMap() as the offline fallback. Services without
      coords stay in the list below the map, with no pin.
   4. Buttons on: place cards (placeCard + featuredCard), the place
      detail page (replaces the old mapLink button), and every nearby
      service row.

   Data contract (from coords-update.json, merged into data-v2.js):
   places/services may carry: lat, lng, coordsVerified
   ("verified" | "approximate" | "none"), coordsSource, address, mapsLink.
   NOTHING is hardcoded: every link derives from these fields.
   ========================================================================== */

/* ---------- directions i18n (3 keys x 11 languages) ----------
   These keys do NOT exist in i18n-v2.js yet (checked: only "mapLink"
   exists, which says "View on Google Maps" and is wrong on iOS).
   t2() prefers the bundled I18N table if the key is ever added there,
   and falls back to this table. */
var MG_DIRECTIONS_I18N = {
  directions:     {ar:"الاتجاهات", en:"Directions", fr:"Itinéraire", de:"Route", es:"Cómo llegar", it:"Indicazioni", ru:"Маршрут", zh:"导航", ja:"経路", tr:"Yol Tarifi", pt:"Direções"},
  approxLocation: {ar:"الموقع تقريبي", en:"Approximate location", fr:"Emplacement approximatif", de:"Ungefährer Standort", es:"Ubicación aproximada", it:"Posizione approssimativa", ru:"Приблизительное местоположение", zh:"大概位置", ja:"おおよその場所", tr:"Yaklaşık konum", pt:"Localização aproximada"},
  nearbyMap:      {ar:"خريطة الخدمات القريبة", en:"Nearby services map", fr:"Carte des services à proximité", de:"Karte der Dienste in der Nähe", es:"Mapa de servicios cercanos", it:"Mappa dei servizi vicini", ru:"Карта ближайших услуг", zh:"附近服务地图", ja:"近くのサービス地図", tr:"Yakındaki hizmetler haritası", pt:"Mapa de serviços próximos"}
};
function t2(k){
  if(I18N[lang] && I18N[lang][k]) return I18N[lang][k];
  var row = MG_DIRECTIONS_I18N[k];
  if(!row) return k;
  return row[lang] || row.en || k;
}

/* ---------- device detection: Apple Maps on iOS, Google Maps elsewhere ---------- */
function isIOS(){
  try{
    if(/iPad|iPhone|iPod/.test(navigator.userAgent)) return true;
    /* iPadOS 13+ reports as MacIntel; touch points tell it apart. */
    if(navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) return true;
  }catch(e){}
  return false;
}

/* ---------- name / city helpers (places have {ar,en} objects, services
   have name {ar,en} but city as a plain string) ---------- */
function itemName(it){
  if(!it) return "";
  if(it.name && typeof it.name === "object") return L(it.name) || it.name.en || it.name.ar || "";
  return it.name || "";
}
function itemCity(it){
  if(!it) return "";
  if(it.city && typeof it.city === "object") return L(it.city);
  return it.city || "";
}

/* ---------- mapsUrl: REPLACES the old function (app.js ~line 317) ----------
   Verified coords  -> directions URL with lat,lng.
   Approximate coords -> search URL by name+city (never the approximate
   coords — the owner requires a search link when coords are unconfirmed).
   NO coords (lat/lng null) -> null (AUDIT 2026-11-28: no directions
   button at all for these items; directionsBtn() returns "").
   mapsLink (set from the admin) overrides everything. */
function mapsUrl(it){
  if(!it) return "#";
  if(it.mapsLink && String(it.mapsLink).trim()) return String(it.mapsLink).trim();
  /* AUDIT (owner order 2026-11-28): no coords -> NO link at all.
     directionsBtn() returns "" for these items, so no directions button
     is rendered anywhere (place page, place cards, nearby-service rows).
     Verified coords keep the dir link; approximate coords keep the
     search link below. */
  if(it.lat == null || it.lng == null) return null;
  var ios = isIOS();
  var hasVerifiedCoords = (it.lat != null && it.lng != null && it.coordsVerified === "verified");
  if(hasVerifiedCoords){
    var dest = it.lat + "," + it.lng;
    return ios
      ? "https://maps.apple.com/?daddr=" + dest
      : "https://www.google.com/maps/dir/?api=1&destination=" + dest;
  }
  var q = encodeURIComponent((itemName(it) + ", " + itemCity(it)).trim() || "Egypt");
  return ios
    ? "https://maps.apple.com/?q=" + q
    : "https://www.google.com/maps/search/?api=1&query=" + q;
}

/* Is this link a directions link (verified coords) or a search link? */
function isDirectionsLink(it){
  if(!it) return false;
  if(it.mapsLink && String(it.mapsLink).trim()) return true; /* admin override: trusted */
  return (it.lat != null && it.lng != null && it.coordsVerified === "verified");
}

/* ---------- the "الاتجاهات" button (+ "الموقع تقريبي" label when the
   link is a search link). cls: extra button classes, e.g. "btn-sm". ---------- */
function directionsBtn(it, cls){
  /* AUDIT (owner order 2026-11-28): no coords -> no button at all
     (not even the old name+city search link, and no approx label).
     mapsUrl() returns null for these items. */
  var url = mapsUrl(it);
  if(url == null) return "";
  var label = '<a class="btn btn-ghost ' + (cls || "") + '" target="_blank" rel="noopener" href="' + esc(url) + '" onclick="event.stopPropagation()">🧭 ' + esc(t2("directions")) + '</a>';
  if(!isDirectionsLink(it)){
    label += ' <span class="muted small dir-approx">📍 ' + esc(t2("approxLocation")) + '</span>';
  }
  return label;
}

/* ---------- nearby-services map (place page) ----------
   Pins only services WITH coords (verified gold, approximate grey);
   the place itself is the brown pin. Services without coords are NOT
   on the map — they stay in the list below it, with NO directions
   button (AUDIT 2026-11-28). Reuses the existing loadLeaflet() +
   renderSchematicMap()
   pattern (schematic first, Leaflet upgrades when loaded). */
function renderNearbyMap(p){
  var shell = document.getElementById("nearby-map-shell");
  if(!shell || !p) return;
  var svcs = servicesNear(p).filter(function(s){ return s.lat != null && s.lng != null; });
  if(p.lat == null || p.lng == null){
    if(!svcs.length){ shell.style.display = "none"; return; }
  }
  /* stops for the schematic: the place first, then the services. */
  var stops = [];
  if(p.lat != null && p.lng != null) stops.push({ lat: p.lat, lng: p.lng, name: p.name, _place: true, coordsVerified: p.coordsVerified });
  svcs.forEach(function(s){ stops.push({ lat: s.lat, lng: s.lng, name: s.name, coordsVerified: s.coordsVerified }); });
  if(!stops.length){ shell.style.display = "none"; return; }
  renderSchematicMap(shell, stops, "mapLoading");
  loadLeaflet().then(function(ok){
    var shellNow = document.getElementById("nearby-map-shell");
    if(!shellNow) return;
    if(!ok || !window.L){ renderSchematicMap(shellNow, stops, "mapNote"); return; }
    shellNow.innerHTML = '<div id="nearby-map" style="height:340px"></div>';
    var el = document.getElementById("nearby-map");
    if(!el) return;
    try{
      var map = window.L.map(el, { scrollWheelZoom: false }).setView([stops[0].lat, stops[0].lng], 13);
      window.L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      }).addTo(map);
      var latlngs = [];
      stops.forEach(function(st, i){
        var color = st._place ? "#5b3a1e" : (st.coordsVerified === "verified" ? "#c9a227" : "#9ca3af");
        var icon = window.L.divIcon({ className: "", html: '<div class="map-pin" style="background:' + color + ';color:#fff;width:28px;height:28px;border-radius:8px;display:flex;align-items:center;justify-content:center;font-weight:900;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35)">' + (st._place ? "📍" : (i)) + '</div>', iconSize: [28, 28], iconAnchor: [14, 14] });
        var nm = (st.name && typeof st.name === "object") ? L(st.name) : (st.name || "");
        var marker = window.L.marker([st.lat, st.lng], { icon }).addTo(map);
        marker.bindPopup(esc(nm));
        latlngs.push([st.lat, st.lng]);
      });
      if(latlngs.length > 1) map.fitBounds(window.L.latLngBounds(latlngs).pad(0.25));
      el.setAttribute("data-leaflet", "1");
    }catch(e){ renderSchematicMap(shellNow, stops, "mapNote"); }
  });
}

/* ---------- photos ---------- */
/* NEVER render author/license on cards or galleries. */
function placePhotos(p){ return Array.isArray(p.photos) ? p.photos.slice(0,3) : []; }
function coverHTML(p, cls){
  const cat = catOf(p.cat);
  const grad = "background:linear-gradient(135deg,"+(cat?cat.color:"#0f766e")+",#c9a227)";
  const ph = placePhotos(p);
  if(ph.length){
    const src = ph[0].thumb || ph[0].url;
    return '<div class="'+cls+'" style="'+grad+'"><img src="'+esc(src)+'" alt="'+esc(placeText(p,"name"))+'" loading="lazy" onerror="this.remove()">'
      +'<span class="cover-emoji" style="visibility:hidden">'+(cat?cat.icon:"📍")+'</span><div class="cover-grad"></div></div>';
  }
  return '<div class="'+cls+'" style="'+grad+'"><span class="cover-emoji">'+(cat?cat.icon:"📍")+'</span><div class="cover-grad"></div></div>';
}
function needsAttribution(license){
  return /cc[ -]?by/i.test(license||"");
}
function licenseDeed(license){
  const l = String(license||"").toLowerCase().replace(/\s+/g," ");
  if(/by-sa/.test(l)){
    if(/2\.0/.test(l)) return "https://creativecommons.org/licenses/by-sa/2.0/";
    if(/3\.0/.test(l)) return "https://creativecommons.org/licenses/by-sa/3.0/";
    return "https://creativecommons.org/licenses/by-sa/4.0/";
  }
  if(/by/.test(l)){
    if(/2\.0/.test(l)) return "https://creativecommons.org/licenses/by/2.0/";
    if(/3\.0/.test(l)) return "https://creativecommons.org/licenses/by/3.0/";
    return "https://creativecommons.org/licenses/by/4.0/";
  }
  return "https://creativecommons.org/licenses/";
}

/* ---------- ads ---------- */
function adIsActive(a){
  if(!a || a.enabled===false) return false;
  const today = new Date().toISOString().slice(0,10);
  if(a.start && String(a.start).slice(0,10) > today) return false;
  if(a.end && String(a.end).slice(0,10) < today) return false;
  return true;
}
function adPlacements(a){
  if(Array.isArray(a.placements) && a.placements.length) return a.placements;
  if(a.placement) return [a.placement];
  return ["home"];
}
function activeAds(placement){
  return ads.filter(a=>adIsActive(a) && adPlacements(a).includes(placement))
            .sort((x,y)=>(x.order||0)-(y.order||0));
}
function ytId(url){
  const m = String(url||"").match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]{6,})/);
  return m ? m[1] : null;
}
function adMediaHTML(a, uid){
  const vid = a.videoUrl || (a.mediaType==="video" ? a.imageUrl : null);
  const img = a.imageUrl || a.image || null;
  if(vid){
    const yid = ytId(vid);
    if(yid){
      return '<div class="ad-video-wrap"><iframe data-yt="'+yid+'" title="'+esc(L(a.title)||"")+'" loading="lazy" allow="autoplay; encrypted-media" allowfullscreen style="width:100%;height:220px;border:0"></iframe></div>';
    }
    return '<video class="ad-video" muted loop playsinline preload="none" data-video-src="'+esc(vid)+'"'
      + (a.poster ? ' poster="'+esc(a.poster)+'"' : '')
      + '></video><button type="button" class="ad-video-btn" onclick="MG.toggleAdVideo(this)" aria-label="▶">▶</button>';
  }
  if(img) return '<img src="'+esc(img)+'" alt="'+esc(L(a.title)||"")+'" loading="lazy">';
  return "";
}
function adHTML(a, style){
  const isSpon = a._kind==="sponsored" || a.sponsored===true;
  const label = isSpon ? t("sponsoredLabel") : t("adLabel");
  const adv = a.advertiserName || (a.advertiser && (a.advertiser.name || a.advertiser.name_en)) || "";
  const link = a.link || a.destinationUrl || null;
  const title = L(a.title) || "";
  const text = L(a.text) || "";
  const inner = adMediaHTML(a, a.id)
    + '<div class="ad-body">'
    + (title? '<h3>'+esc(title)+'</h3>' : "")
    + (text? '<p>'+esc(text)+'</p>' : "")
    + (adv? '<p class="small">'+t("adSponsoredBy")+' '+esc(typeof adv==="string"?adv:L(adv))+'</p>' : "")
    + (link? '<a class="btn btn-sm" href="'+esc(link)+'" target="_blank" rel="noopener sponsored" data-ad-click="'+esc(a.id)+'">'+t("details")+'</a>' : "")
    + '</div>';
  const cls = style==="banner" ? "ad-banner" : "ad-card";
  return '<div class="'+cls+'" data-ad-id="'+esc(a.id)+'" data-ad-view="'+esc(a.id)+'">'
    + '<span class="ad-label">'+esc(label)+'</span>' + inner + '</div>';
}
function adsHTML(placement, style, max){
  if(!featureEnabled("ads")) return "";
  const list = activeAds(placement).slice(0, max||2);
  if(!list.length) return "";
  return list.map(a=>adHTML(a, style)).join("");
}
function trackAd(id, type){
  if(!id) return;
  if(type==="view"){
    if(_adSeen.has(id)) return;
    _adSeen.add(id);
  }
  fsAdd("mg_ad_stats", { adId: id, type, at: Date.now() });
  const key = "adStats"; const all = LS.get(key, {});
  all[id] = all[id] || { view: 0, click: 0 };
  all[id][type] = (all[id][type]||0)+1;
  LS.set(key, all);
}
function observeAds(){
  const els = document.querySelectorAll("[data-ad-view]");
  if(!els.length) return;
  const fire = (el)=>{
    trackAd(el.getAttribute("data-ad-view"), "view");
    const vid = el.querySelector("video[data-video-src]");
    if(vid && !vid.src){
      vid.src = vid.getAttribute("data-video-src");
      try{ const pr = vid.play(); if(pr && pr.catch) pr.catch(()=>{}); }catch(e){}
    }
    const fr = el.querySelector("iframe[data-yt]");
    if(fr && !fr.src){
      const yid = fr.getAttribute("data-yt");
      fr.src = "https://www.youtube.com/embed/"+yid+"?autoplay=1&mute=1&loop=1&playlist="+yid;
    }
  };
  if(!("IntersectionObserver" in window)){ els.forEach(fire); return; }
  const io = new IntersectionObserver((entries)=>{
    entries.forEach(en=>{
      if(en.isIntersecting){ fire(en.target); io.unobserve(en.target); }
    });
  }, { rootMargin: "200px" });
  els.forEach(el=>io.observe(el));
}
function toggleAdVideo(btn){
  const wrap = btn.closest(".ad-banner, .ad-card");
  const vid = wrap ? wrap.querySelector("video") : null;
  if(!vid) return;
  if(vid.paused){ try{ const pr = vid.play(); if(pr && pr.catch) pr.catch(()=>{}); }catch(e){} btn.textContent = "⏸"; }
  else { vid.pause(); btn.textContent = "▶"; }
  if(vid.muted){ vid.muted = false; }
}
document.addEventListener("click", function(e){
  const c = e.target && e.target.closest ? e.target.closest("[data-ad-click]") : null;
  if(c) trackAd(c.getAttribute("data-ad-click"), "click");
});

/* ---------- language ---------- */
function setLang(l){
  if(!LANGS.some(x=>x.code===l)) l = "en";
  lang = l; LS.set("lang", l);
  applyLang();
  const ls = $("#lang-screen"); if(ls) ls.classList.add("hidden");
  const app = $("#app"); if(app) app.classList.remove("hidden");
  applyI18nStatic();
  applySettings();
  render();
  mountBot(); mountPlanFab(); mountGetThereFab();
  if(bot.open) botStart();
}
function applyLang(){
  const def = langDef(lang);
  document.documentElement.lang = lang;
  document.documentElement.dir = def.dir || (lang==="ar"?"rtl":"ltr");
  const lbl = $("#lang-label"); if(lbl) lbl.textContent = def.native || def.name || lang;
}
function showLangScreen(){
  buildLangButtons();
  const ls = $("#lang-screen"); if(ls) ls.classList.remove("hidden");
  const app = $("#app"); if(app) app.classList.add("hidden");
}
function buildLangButtons(){
  const box = $("#lang-btns"); if(!box) return;
  box.innerHTML = LANGS.map(l=>
    '<button class="lang-btn" type="button" onclick="MG.setLang(\''+l.code+'\')">'
    + '<span class="lang-flag">🌐</span>'
    + '<span><span class="lang-name">'+esc(l.native||l.name)+'</span>'
    + '<span class="lang-note">'+esc(l.name)+(l.dir==="rtl"?" • RTL":"")+'</span></span>'
    + '</button>'
  ).join("");
}
function applyI18nStatic(){
  document.querySelectorAll("[data-i18n]").forEach(el=>{
    const k = el.getAttribute("data-i18n");
    el.innerHTML = t(k);
  });
}
function showNotifications(){
  toast(t("noNotifications"));
}

/* ---------- router ---------- */
function navKeyFor(hash){
  if(hash==="#/home" || hash==="" || hash==="#") return "home";
  if(hash.indexOf("#/category")===0 || hash.indexOf("#/place")===0) return "explore";
  if(hash.indexOf("#/trips")===0 || hash.indexOf("#/trip/")===0 || hash.indexOf("#/trip-shared")===0 || hash.indexOf("#/planner")===0) return "trips";
  if(hash.indexOf("#/favorites")===0) return "favorites";
  if(hash.indexOf("#/account")===0) return "account";
  if(hash.indexOf("#/services")===0) return "services";
  return "";
}
var hashQuery = {};
function route(){
  /* [FIX stage5d-1] the gatePending early-return was REMOVED: it swallowed
     every hash navigation during the ~1 s gate check (a real user clicking
     in the first second saw nothing happen, and every sync jsdom suite
     went red), while adding no protection once the initial paint is
     allowed — the user already sees bundled content at boot. The gate is
     still enforced: when the check resolves gated, boot's .then renders
     the gate screen, and the line below re-renders it on ANY later
     navigation. The brief bundled-content flash in gated modes is the
     documented best-effort tradeoff (see stage5d-report.md). */
  if(gateState !== 'open'){ renderGateScreen(); return; }
  if(authPreviewNeedsGate()){ renderAuthGateScreen(); return; }
  planMenuClose();
  var h = location.hash || "#/home";
  var qi = h.indexOf("?");
  hashQuery = {};
  if(qi>=0){
    try{ new URLSearchParams(h.slice(qi+1)).forEach(function(v,k){ hashQuery[k]=v; }); }catch(e){ hashQuery = {}; }
    h = h.slice(0, qi);
  }
  document.querySelectorAll(".topnav a").forEach(a=>{
    const href = a.getAttribute("href")||"";
    a.classList.toggle("active", href.indexOf("#/")===0 && (h.indexOf(href)===0 || (h==="#/home"&&href==="#/home")));
  });
  const nk = navKeyFor(h);
  document.querySelectorAll("#bottom-nav a").forEach(a=>{
    a.classList.toggle("active", a.getAttribute("data-bnav")===nk);
  });
  document.body.classList.toggle("route-home", h==="#/home" || h==="" || h==="#");
  const parts = h.replace(/^#\//,"").split("/");
  logEvent("pageview", { route: parts[0] || "home" });
  if(parts[0]==="p") return renderCustomPage(parts[1]);
  if(parts[0]==="planner" && !featureEnabled("planner")){ $("#view").innerHTML = featureOffHTML("planner"); return; }
  if(parts[0]==="trips" && !featureEnabled("trips")){ $("#view").innerHTML = featureOffHTML("trips"); return; }
  if(parts[0]==="favorites" && !featureEnabled("favorites")){ $("#view").innerHTML = featureOffHTML("favorites"); return; }
  if(parts[0]==="friends" && !featureEnabled("friends")){ $("#view").innerHTML = featureOffHTML("friends"); return; }
  if(parts[0]==="today" && !featureEnabled("today")){ $("#view").innerHTML = featureOffHTML("today"); return; }
  if(parts[0]==="category") return renderCategory(parts[1]||"all");
  if(parts[0]==="place") return renderPlace(parts[1]);
  if(parts[0]==="planner") return renderPlanner();
  if(parts[0]==="trips") return renderTrips();
  if(parts[0]==="trip-shared") return renderSharedTrip(parts[1] || "");
  if(parts[0]==="trip" && parts[2]==="map") return renderTripMap(parts[1], +(parts[3]||1));
  if(parts[0]==="trip" && parts[2]==="edit") return renderTripEdit(parts[1]);
  if(parts[0]==="trip" && parts[2]==="day") return renderTripDay(parts[1], +(parts[3]||1));
  if(parts[0]==="trip") return renderTripDay(parts[1], 1);
  if(parts[0]==="favorites") return renderFavorites();
  if(parts[0]==="account") return renderAccount();
  if(parts[0]==="credits") return renderCredits();
  if(parts[0]==="checkout") return renderCheckout(parts[1]);
  if(parts[0]==="services") return renderServices();
  if(parts[0]==="get-there") return renderGetThere(parts[1]);
  if(parts[0]==="today") return renderToday();
  if(parts[0]==="friends"){ friendsFromQuery(hashQuery); return renderFriends(); }
  return renderHome();
}
window.addEventListener("hashchange", route);

/* ---------- shared bits ---------- */
function placeCard(p){
  const r = avgRating(p);
  return '<article class="place-card" onclick="location.hash=\'#/place/'+p.id+'\'">'
    + coverHTML(p,"place-cover")
    + (isFeatured(p)?'<span class="badge-featured">⭐ '+featuredBadge()+'</span>':"")
    + '<span class="badge-free">'+(effPrice(p)!=null ? (effPrice(p)===0 ? t("free") : fmt(effPrice(p))+" "+t("egp")) : t("notAvailable"))+'</span>'
    + '<div class="place-body"><h3>'+esc(placeText(p,"name"))+'</h3>'
    + '<div class="place-meta"><span>📍 '+esc(L(p.city))+' • '+esc(L(p.gov))+'</span>'
    + (r!=null ? '<span class="stars">'+stars(r)+' '+r+'</span><span>('+fmt(totalReviews(p))+')</span>' : '<span class="muted">'+t("notAvailable")+'</span>')
    + '</div>'
    + '<div class="place-meta"><span class="price">'+priceLabel(p)+'</span></div>'
    + '<div class="place-actions"><button class="btn btn-teal" type="button">'+t("details")+'</button>' + directionsBtn(p)
    + '<button class="heart '+(favs.has(p.id)?"on":"")+'" type="button" onclick="event.stopPropagation();MG.toggleFav(\''+p.id+'\')">♥</button></div>'
    + '</div></article>';
}
function toggleFav(id){
  if(favs.has(id)){ favs.delete(id); toast(t("removedFav")); }
  else { favs.add(id); toast(t("addedFav")); }
  LS.set("favs", [...favs]); render();
}
function toggleTrip(id){
  if(tripSel.has(id)){ tripSel.delete(id); }
  else { tripSel.add(id); toast(t("addedTrip")); }
  LS.set("tripSel", [...tripSel]);
  var _pc = document.getElementById("pick-count");
  if(_pc) _pc.textContent = tripSel.size + " ✓";
}

/* ---------- home (reference layout) ---------- */
/* Hero photo: the Unsplash pyramids + camel photo (v2.2, the owner's
   reference). An admin-set homepage.hero.image overrides it. */
function heroPhoto(){
  const h = settings.homepage && settings.homepage.hero;
  if(h && h.image) return h.image;
  return HERO_PHOTO_URL;
}
/* Short category label for the card band: strip the common "سياحة "
   prefix (ar) / " Tourism" suffix (en) so the band reads like the
   reference (دينية، ثقافية…). The full name stays everywhere else. */
function catShort(c){
  const n = L(c.name)||"";
  if(lang==="ar") return n.replace(/^سياحة\s+/,"") || n;
  return n.replace(/\s+Tourism$/i,"") || n;
}
/* Category card image: the CURATED image stored on the category itself
   (mg_categories `image`, editable from the admin). The old behaviour —
   first photo of the top-rated place — put a garden-eel photo (a pale
   snake-like sea creature from the "Eel Garden" diving place) on the
   sports card, so it is kept only as a fallback for categories that
   have no curated image yet. */
function catPhoto(c){
  if(c && c.image) return c.image;
  const catId = c && c.id;
  const list = places.filter(p=>p.cat===catId && placePhotos(p).length)
    .sort((a,b)=>(avgRating(b)||0)-(avgRating(a)||0));
  if(!list.length) return null;
  const ph = placePhotos(list[0])[0];
  return ph ? (ph.thumb || ph.url) : null;
}
function catCard(c){
  const n = places.filter(p=>p.cat===c.id).length;
  const img = catPhoto(c);
  const photo = img
    ? '<div class="cat-photo"><img src="'+esc(img)+'" alt="" loading="lazy" onerror="this.remove()"></div>'
    : '<div class="cat-photo"><span class="cat-fallback">'+(c.icon||"📍")+'</span></div>';
  return '<div class="cat-card" onclick="MG.openCat(\''+c.id+'\')">'
    + photo
    + '<div class="cat-label">'+esc(catShort(c))+'<small>'+fmt(n)+' '+t("places")+'</small></div></div>';
}
/* Featured card (reference): big photo, heart, dark rating pill,
   name + city over a bottom gradient. No author/license on the card. */
function featuredCard(p){
  const r = avgRating(p);
  const ph = placePhotos(p)[0];
  const img = ph ? '<img src="'+esc(ph.thumb||ph.url)+'" alt="'+esc(placeText(p,"name"))+'" loading="lazy" onerror="this.remove()">' : "";
  return '<article class="feat-card" onclick="location.hash=\'#/place/'+p.id+'\'">'
    + img + '<div class="feat-grad"></div>'
    + '<button class="feat-heart '+(favs.has(p.id)?"on":"")+'" type="button" aria-label="♥" onclick="event.stopPropagation();MG.toggleFav(\''+p.id+'\')">♥</button>'
    + (r!=null ? '<span class="feat-rating"><span class="star">★</span> '+r.toFixed(1)+'</span>' : "")
    + '<div class="feat-info"><h3>'+esc(placeText(p,"name"))+'</h3><p>📍 '+esc(L(p.city))+'</p><div style="margin-top:6px">'+directionsBtn(p)+'</div></div>'
    + '</article>';
}
/* Planner banner art: an ORIGINAL inline SVG map (roads, red pin, plane) —
   drawn, not a photo, so no licence is involved. */
function planBannerSVG(){
  return '<svg viewBox="0 0 140 110" width="120" height="96" aria-hidden="true">'
    + '<rect x="6" y="6" width="128" height="98" rx="10" fill="#fdf8ec" stroke="#e5d9bd"/>'
    + '<path d="M6 40 H134 M6 72 H134 M46 6 V104 M88 6 V104" stroke="#d9cba6" stroke-width="5" fill="none"/>'
    + '<path d="M6 88 C40 60 70 78 100 46 S128 22 134 16" stroke="#c9a227" stroke-width="2" stroke-dasharray="5 4" fill="none"/>'
    + '<path d="M20 96 C50 80 84 92 120 60" stroke="#a8c69f" stroke-width="8" fill="none" opacity=".55"/>'
    + '<g transform="translate(100,34)"><path d="M0-14 C-9-14 -13-7 -13-1 C-13 8 0 16 0 16 C0 16 13 8 13-1 C13-7 9-14 0-14z" fill="#dc2626"/><circle cx="0" cy="-2" r="5" fill="#fff"/></g>'
    + '<g transform="translate(34,30) rotate(24)"><path d="M0-8 L3 2 L12 6 L3 8 L0 16 L-3 8 L-12 6 L-3 2z" fill="#5b3a1e"/></g>'
    + '</svg>';
}
function arrowEnd(){
  return document.documentElement.dir==="rtl" ? " ←" : " →";
}
/* ---------- [FIX paid-mode] paywall block ----------
   A plan is purchasable ONLY when it is not deactivated (active !== false)
   AND it has a real numeric price. A plan with a null price or active=false
   (e.g. the junk mg_plans doc) is never shown as purchasable, and with no
   purchasable plan the block says so honestly — it never invents a plan,
   a price, or an offer. The block renders in paid mode INDEPENDENT of the
   homepage sections list: the seeded list has no 'paywall' entry, so
   gating on it hid the whole paid mode (only the featured badge changed). */
function purchasablePlans(){
  return (subPlans || []).filter(p => p && p.active !== false && typeof p.price === 'number' && isFinite(p.price) && p.price >= 0);
}
function paywallBlockHTML(){
  const list = purchasablePlans();
  let h = '<section class="section" id="paywall-block"><div class="paywall-note"><h2>💎 '+t("paywallTitle")+' <span class="pill paid">'+esc(t("paidModeBadge"))+'</span></h2><p>'+t("paywallText")+'</p>';
  if(list.length){
    h += '<h3>'+t("plansTitle")+'</h3>' + list.map(pl=>'<div class="plan-card"><b>'+esc(L(pl.name)||pl.id)+'</b> — '+fmt(pl.price)+" "+t("egp")+' <button class="btn btn-sm btn-teal" onclick="MG.subscribePlan(\''+esc(pl.id)+'\')">'+t("subscribe")+'</button></div>').join("");
  } else {
    h += '<p class="muted">'+esc(t("plansEmpty"))+'</p>';
  }
  return h + '</div></section>';
}
function renderHome(){
  const feat = places.filter(isFeatured);
  const rated = places.filter(p=>avgRating(p)!=null).sort((a,b)=>avgRating(b)-avgRating(a)).slice(0,6);
  const secs = homeSections();
  if(pubHomePage){
    $("#view").innerHTML = '<div class="wrap">' + pubRenderBlocks(pubHomePage.blocks || []) + '</div>';
    applySettings();
    observeAds();
    return;
  }
  const heroImg = heroPhoto();
  const va = '<a class="view-all" href="#/category/all">'+t("viewAll")+arrowEnd()+'</a>';
  const P = {};
  P.hero = '<section class="hero-photo">'
    + (heroImg ? '<img class="hero-img" src="'+esc(heroImg)+'" alt="" onerror="this.remove()">' : "")
    + '<div class="hero-shade"></div><div class="hero-inner"><h1>'+esc(heroText("title"))+'</h1><span class="hero-rule"></span><p>'+esc(heroText("subtitle"))+'</p>'
    + '<div class="searchbar"><input id="home-q" placeholder="'+esc(t("searchPhShort"))+'" onkeydown="MG.searchHomeKey(event)" aria-label="'+esc(t("search"))+'">'
    + '<button class="search-go" type="button" onclick="MG.searchHome()" aria-label="'+esc(t("search"))+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5 21 21"/></svg></button></div></div></section>';
  P.categories = '<section class="section"><div class="section-head"><h2><svg class="sec-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5z"/></svg>'+t("exploreByType")+'</h2>'+va+'</div><div class="cat-grid">'
    + categories.map(catCard).join("") + '</div></section>';
  P.featured = (feat.length? '<section class="section"><div class="section-head"><h2>✦ '+t("featuredPlaces")+'</h2>'+va+'</div><div class="feat-row">'
    + feat.map(featuredCard).join("") + '</div></section>' : "");
  P.places = (rated.length? '<section class="section"><div class="section-head"><h2>🏆 '+t("byRating")+'</h2>'+va+'</div><div class="place-grid">'
    + rated.map(placeCard).join("") + '</div></section>' : "");
  P.topRated = P.places;
  const homeAds = adsHTML("home", "banner", 1);
  P.ads = homeAds ? '<div class="ad-slot">'+homeAds+'</div>' : "";
  P.footer = "";
  let html = "";
  const seen = {};
  secs.forEach(id=>{ if(P[id] && !seen[id]){ html += P[id]; seen[id]=1; } });
  /* [FIX paid-mode] the paywall block ALWAYS renders in paid mode,
     regardless of the homepage sections list (which has no 'paywall'). */
  if(settings.paymentMode==="paid"){
    html += paywallBlockHTML();
  }
  const homeAds2 = adsHTML("home", "banner", 2);
  if(homeAds2 && homeAds) html += '<div class="ad-slot">'+homeAds2.split("</div>").slice(1).join("</div>")+'</div>';
  /* hero is full-bleed; the rest lives in the wrap */
  html += '<section class="section"><div class="plan-banner"><div class="pb-text"><h2>🏥 '+t("services")+'</h2><p>'+t("svcIntro")+'</p><button class="btn" type="button" onclick="location.hash=\'#/services\'">'+t("viewAll")+arrowEnd()+'</button></div></div></section>';
  const heroHtml = (secs.indexOf("hero")>=0) ? P.hero : "";
  const rest = html.replace(P.hero, "");
  $("#view").innerHTML = heroHtml + '<div class="wrap">' + rest + '</div>';
  applySettings();
  observeAds();
  bindSuggestInputs();
}
function subscribePlan(id){
  location.hash = "#/checkout/" + id;
}
function openCat(id){
  catClicks[id]=(catClicks[id]||0)+1; LS.set("catClicks", catClicks);
  location.hash = "#/category/"+id;
}
function searchHome(){
  const q = ($("#home-q").value||"").trim();
  if(!q) return;
  try{ sessionStorage.setItem("mg_q", q); }catch(e){}
  location.hash = "#/category/all";
}
/* ---------- smart search: autocomplete suggestions (2026-11-28) ----------
   normAr(): ignore Arabic diacritics, hamza forms, ة/ه, ى/ي. getSuggestions()
   returns {places, services, govs, types} for a raw query (>= 2 chars).
   The dropdown is appended to document.body (position:fixed) so the hero's
   overflow:hidden never clips it; it follows the input on scroll/resize. */
function normAr(s){
  s = String(s == null ? "" : s).toLowerCase();
  s = s.replace(/[\u064b-\u0652\u0670\u0640]/g, "");
  s = s.replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي");
  return s.replace(/\s+/g, " ").trim();
}
var SG_SYN = {
  "مسجد": {cat:"religious"}, "مساجد": {cat:"religious"}, "جامع": {cat:"religious"}, "جوامع": {cat:"religious"},
  "فندق": {svc:"hotel"}, "فنادق": {svc:"hotel"},
  "صيد": {svc:"pharmacy"}, "صيدليه": {svc:"pharmacy"}, "صيدليات": {svc:"pharmacy"},
  "مطعم": {svc:"restaurant"}, "مطاعم": {svc:"restaurant"},
  "مستشفى": {svc:"hospital"}, "مستشفي": {svc:"hospital"}, "مستشفيات": {svc:"hospital"},
  "متحف": {cat:"cultural"}, "متاحف": {cat:"cultural"}
};
function catLabel(id){ var c = catOf(id); return c ? L(c.name) : id; }
function getSuggestions(raw){
  var q = normAr(raw);
  var out = {places:[], services:[], govs:[], types:[]};
  if(!q || q.length < 2) return out;
  var syn = SG_SYN[q] || null;
  var i, p, s, name, rest, score;
  var scored = [];
  for(i=0;i<places.length;i++){
    p = places[i];
    name = normAr(placeText(p,"name") + " " + (p.name.en||"") + " " + (p.name.ar||""));
    rest = normAr(L(p.city) + " " + L(p.gov) + " " + placeText(p,"desc") + " " + ((p.desc && p.desc.en)||"") + " " + catLabel(p.cat));
    score = -1;
    if(name.indexOf(q) === 0) score = 0;
    else if(name.indexOf(q) >= 0) score = 1;
    else if(rest.indexOf(q) >= 0) score = 2;
    else if(syn && syn.cat && p.cat === syn.cat) score = 3;
    if(score >= 0) scored.push({p:p, score:score, r:(avgRating(p)||0)});
  }
  scored.sort(function(a,b){ return (a.score-b.score) || (b.r-a.r); });
  out.places = scored.slice(0,6).map(function(x){ return {kind:"place", id:x.p.id, label:placeText(x.p,"name"), sub:L(x.p.city)+" • "+catLabel(x.p.cat)}; });
  var ss = [];
  for(i=0;i<services.length;i++){
    s = services[i];
    name = normAr((L(s.name)||"") + " " + (s.name.en||"") + " " + (s.city||""));
    score = -1;
    if(name.indexOf(q) === 0) score = 0;
    else if(name.indexOf(q) >= 0) score = 1;
    else if(syn && syn.svc && s.type === syn.svc) score = 2;
    if(score >= 0) ss.push({s:s, score:score});
  }
  ss.sort(function(a,b){ return a.score-b.score; });
  out.services = ss.slice(0,4).map(function(x){ return {kind:"service", id:x.s.id, type:x.s.type, label:L(x.s.name), sub:svcTypeLabel(x.s.type) + (x.s.city ? " • " + x.s.city : "")}; });
  var seen = {};
  for(i=0;i<places.length;i++){
    p = places[i];
    var g = p.gov; if(!g) continue;
    var key = g.ar || g.en; if(!key || seen[key]) continue;
    if(normAr((g.ar||"") + " " + (g.en||"")).indexOf(q) >= 0){ seen[key]=1; out.govs.push({kind:"gov", id:key, label:L(g), sub:t("governorate")}); }
    if(out.govs.length >= 4) break;
  }
  for(i=0;i<categories.length;i++){
    var c = categories[i];
    if(normAr(L(c.name)).indexOf(q) >= 0 || (syn && syn.cat === c.id)){
      out.types.push({kind:"type", id:c.id, label:L(c.name), sub:t("category")});
    }
    if(out.types.length >= 4) break;
  }
  return out;
}
var sgBox = null, sgInput = null, sgItems = [], sgActive = -1, sgOpenFor = null, sgTimer = null;
function sgClose(){
  if(sgBox){ sgBox.remove(); sgBox = null; }
  if(sgInput) sgInput.setAttribute("aria-expanded", "false");
  sgInput = null; sgItems = []; sgActive = -1; sgOpenFor = null;
}
function sgGo(it){
  var openFor = sgOpenFor;
  sgClose();
  if(!it) return;
  if(it.kind === "place"){ location.hash = "#/place/" + it.id; return; }
  if(it.kind === "type"){ location.hash = "#/category/" + it.id; return; }
  if(it.kind === "gov"){
    try{ sessionStorage.setItem("mg_gov", it.label); }catch(e){}
    location.hash = "#/category/all"; return;
  }
  if(it.kind === "service"){
    try{ sessionStorage.setItem("mg_svc_q", it.label); }catch(e){}
    location.hash = "#/services"; return;
  }
  if(it.kind === "all" && openFor === "home-q"){ searchHome(); }
}
function sgPlaceBox(){
  if(!sgBox || !sgInput) return;
  var host = sgInput.parentElement || sgInput;
  var r = host.getBoundingClientRect();
  if(r.bottom < 0 || r.top > window.innerHeight){ sgClose(); return; }
  sgBox.style.top = (r.bottom + 6) + "px";
  sgBox.style.left = r.left + "px";
  sgBox.style.width = r.width + "px";
}
function sgSetActive(i){
  sgActive = i;
  if(!sgBox) return;
  var rows = sgBox.querySelectorAll(".sg-item");
  for(var j=0;j<rows.length;j++){ rows[j].classList.toggle("sg-active", j === i); }
  var row = rows[i];
  if(row && row.scrollIntoView) row.scrollIntoView({block:"nearest"});
}
function sgRender(inp, res){
  sgClose();
  var box = document.createElement("div");
  box.className = "sg-box";
  box.setAttribute("role", "listbox");
  var total = res.places.length + res.services.length + res.govs.length + res.types.length;
  if(!total){
    box.innerHTML = '<div class="sg-empty">' + esc(t("sgNoResults")) + '</div>';
  } else {
    sgItems = [];
    var html = "";
    var sections = [];
    if(res.places.length) sections.push({title:t("sgPlaces"), icon:"📍", items:res.places});
    if(res.services.length) sections.push({title:t("sgServices"), icon:"🛎", items:res.services});
    if(res.govs.length) sections.push({title:t("sgGov"), icon:"🗺", items:res.govs});
    if(res.types.length) sections.push({title:t("sgTypes"), icon:"🏷", items:res.types});
    sections.forEach(function(sec){
      html += '<div class="sg-head">' + esc(sec.title) + '</div>';
      sec.items.forEach(function(it){
        var idx = sgItems.length;
        sgItems.push(it);
        var ic = sec.icon;
        if(it.kind === "service" && it.type && typeof SVC_TYPE_ICON !== "undefined" && SVC_TYPE_ICON[it.type]) ic = SVC_TYPE_ICON[it.type];
        html += '<div class="sg-item" data-sg="' + idx + '" role="option"><span class="sg-ic">' + ic + '</span><span class="sg-tx"><b>' + esc(it.label) + '</b><small>' + esc(it.sub || "") + '</small></span></div>';
      });
    });
    sgItems.push({kind:"all", id:"", label:t("sgAllResults"), sub:""});
    html += '<div class="sg-item sg-all" data-sg="' + (sgItems.length - 1) + '" role="option"><span class="sg-ic">🔎</span><span class="sg-tx"><b>' + esc(t("sgAllResults")) + '</b></span></div>';
    box.innerHTML = html;
  }
  box.addEventListener("mousedown", function(e){
    var row = e.target && e.target.closest ? e.target.closest(".sg-item") : null;
    if(!row) return;
    e.preventDefault();
    var i = parseInt(row.getAttribute("data-sg"), 10);
    if(!isNaN(i) && sgItems[i]) sgGo(sgItems[i]);
  });
  document.body.appendChild(box);
  sgBox = box; sgInput = inp; sgOpenFor = inp.id; sgActive = -1;
  inp.setAttribute("aria-expanded", "true");
  sgPlaceBox();
}
function sgShow(inp){
  var res = getSuggestions(inp.value);
  sgRender(inp, res);
}
function sgSchedule(inp, delay){
  clearTimeout(sgTimer);
  sgTimer = setTimeout(function(){ sgShow(inp); }, (delay == null ? 120 : delay));
}
function sgKey(e, inp){
  if(e.key === "ArrowDown" || e.key === "ArrowUp"){
    e.preventDefault();
    if(!sgBox || sgOpenFor !== inp.id){ sgShow(inp); if(sgItems.length) sgSetActive(0); return; }
    var n = sgItems.length; if(!n) return;
    sgSetActive(e.key === "ArrowDown" ? (sgActive + 1) % n : (sgActive - 1 + n) % n);
  } else if(e.key === "Escape"){ sgClose(); }
  else if(e.key === "Enter" && inp.id !== "home-q"){
    if(sgActive >= 0){ e.preventDefault(); sgGo(sgItems[sgActive]); }
    else sgClose();
  }
}
function bindSuggestInputs(){
  var inputs = [];
  var hq = document.getElementById("home-q"); if(hq) inputs.push(hq);
  var fq = document.getElementById("f-q"); if(fq) inputs.push(fq);
  inputs.forEach(function(inp){
    if(inp.dataset.sgBound) return;
    inp.dataset.sgBound = "1";
    inp.setAttribute("autocomplete", "off");
    inp.setAttribute("role", "combobox");
    inp.setAttribute("aria-expanded", "false");
    inp.addEventListener("input", function(){ sgSchedule(inp); });
    inp.addEventListener("focus", function(){ if(normAr(inp.value).length >= 2) sgSchedule(inp, 0); });
    inp.addEventListener("keydown", function(e){ sgKey(e, inp); });
    inp.addEventListener("blur", function(){ setTimeout(function(){ if(document.activeElement !== inp) sgClose(); }, 180); });
  });
}
function searchHomeKey(e){
  if(e && e.key === "Enter"){
    if(sgBox && sgOpenFor === "home-q" && sgActive >= 0){ sgGo(sgItems[sgActive]); return; }
    searchHome();
  }
}
if(typeof window !== "undefined"){
  window.addEventListener("scroll", function(){ if(sgBox) sgPlaceBox(); }, true);
  window.addEventListener("resize", function(){ if(sgBox) sgPlaceBox(); });
}


/* ---------- services directory ---------- */
/* City (Arabic, as stored in data) -> governorate {ar,en}. Existing services
   carry no gov field; new services carry gov directly and this map is the
   fallback. Keep in sync with data-v2.json cities. */
var CITY_GOV = {
  "القاهرة":{ar:"القاهرة",en:"Cairo"},"الجيزة":{ar:"الجيزة",en:"Giza"},"6 أكتوبر":{ar:"الجيزة",en:"Giza"},
  "الإسكندرية":{ar:"الإسكندرية",en:"Alexandria"},"أسوان":{ar:"أسوان",en:"Aswan"},"أسيوط":{ar:"أسيوط",en:"Asyut"},
  "الأقصر":{ar:"الأقصر",en:"Luxor"},"الإسماعيلية":{ar:"الإسماعيلية",en:"Ismailia"},"الباويطي":{ar:"الجيزة",en:"Giza"},
  "الجونة":{ar:"البحر الأحمر",en:"Red Sea"},"الزقازيق":{ar:"الشرقية",en:"Sharqia"},"السويس":{ar:"السويس",en:"Suez"},
  "الغردقة":{ar:"البحر الأحمر",en:"Red Sea"},"الفيوم":{ar:"الفيوم",en:"Fayoum"},"المنصورة":{ar:"الدقهلية",en:"Dakahlia"},
  "المنيا":{ar:"المنيا",en:"Minya"},"بني سويف":{ar:"بني سويف",en:"Beni Suef"},"بورسعيد":{ar:"بورسعيد",en:"Port Said"},
  "خليج مكادي":{ar:"البحر الأحمر",en:"Red Sea"},"دمياط":{ar:"دمياط",en:"Damietta"},"دهب":{ar:"جنوب سيناء",en:"South Sinai"},
  "رأس البر":{ar:"دمياط",en:"Damietta"},"سيوة":{ar:"مطروح",en:"Matrouh"},"شرم الشيخ":{ar:"جنوب سيناء",en:"South Sinai"},
  "طنطا":{ar:"الغربية",en:"Gharbia"},"قنا":{ar:"قنا",en:"Qena"},"مرسى علم":{ar:"البحر الأحمر",en:"Red Sea"},
  "مرسى مطروح":{ar:"مطروح",en:"Matrouh"},
  "شبين الكوم":{ar:"المنوفية",en:"Monufia"},"مدينة السادات":{ar:"المنوفية",en:"Monufia"},
  "بنها":{ar:"القليوبية",en:"Qalyubia"},"دمنهور":{ar:"البحيرة",en:"Beheira"},"بلطيم":{ar:"كفر الشيخ",en:"Kafr El Sheikh"},
  "كفر الشيخ":{ar:"كفر الشيخ",en:"Kafr El Sheikh"},"دمياط الجديدة":{ar:"دمياط",en:"Damietta"},
  "سمالوط":{ar:"المنيا",en:"Minya"},"أبو تيج":{ar:"أسيوط",en:"Asyut"},"طهطا":{ar:"سوهاج",en:"Sohag"},
  "سوهاج":{ar:"سوهاج",en:"Sohag"},"نجع حمادي":{ar:"قنا",en:"Qena"},"كوم أمبو":{ar:"أسوان",en:"Aswan"},
  "العلمين":{ar:"مطروح",en:"Matrouh"},"العريش":{ar:"شمال سيناء",en:"North Sinai"},"بئر العبد":{ar:"شمال سيناء",en:"North Sinai"},
  "الخارجة":{ar:"الوادي الجديد",en:"New Valley"},"موط":{ar:"الوادي الجديد",en:"New Valley"}
};
function svcGov(s){ if(s.gov) return s.gov; return CITY_GOV[s.city] || null; }
var SVC_TYPES = ["hotel","restaurant","market","pharmacy","hospital"];
var SVC_TYPE_ICON = {hotel:"🏨", restaurant:"🍽", market:"🛒", pharmacy:"💊", hospital:"🏥"};
function svcTypeLabel(ty){ return {hotel:t("hotels"), restaurant:t("restaurants"), market:t("markets"), pharmacy:t("pharmacies"), hospital:t("hospitals")}[ty] || ty; }
function renderServices(){
  var govs = [...new Set(services.map(function(s){ var g=svcGov(s); return g?L(g):""; }).filter(Boolean))].sort();
  var svcQ0 = "";
  try{ svcQ0 = sessionStorage.getItem("mg_svc_q")||""; sessionStorage.removeItem("mg_svc_q"); }catch(e){}
  var html = '<div class="wrap"><section class="section">'
    + '<p><a href="#/home">← '+t("home")+'</a></p>'
    + '<div class="section-head"><h2>🏥 '+t("services")+'</h2><span class="muted" id="res-count"></span></div>'
    + '<div class="filters">'
    + '<div><label>'+t("search")+'</label><input id="f-q" value="'+esc(svcQ0)+'" placeholder="'+esc(t("svcSearchPh"))+'"></div>'
    + '<div><label>'+t("svcType")+'</label><select id="f-type"><option value="">'+t("svcAllTypes")+'</option>'
    + SVC_TYPES.map(function(ty){ return '<option value="'+ty+'">'+esc(svcTypeLabel(ty))+'</option>'; }).join("") + '</select></div>'
    + '<div><label>'+t("filterGov")+'</label><select id="f-gov"><option value="">'+t("filterCity")+'</option>'
    + govs.map(function(g){ return '<option>'+esc(g)+'</option>'; }).join("") + '</select></div>'
    + '</div>'
    + '<div style="margin-bottom:14px"><button class="btn btn-ghost btn-sm" id="f-clear">'+t("clearFilters")+'</button></div>'
    + '<div id="svc-results" class="svc-grid"></div></section></div>';
  $("#view").innerHTML = html;
  var apply = function(){
    var q = normAr($("#f-q").value||"");
    var ty = $("#f-type").value;
    var gov = $("#f-gov").value;
    var list = services.slice();
    if(ty) list = list.filter(function(s){ return s.type===ty; });
    if(gov) list = list.filter(function(s){ var g=svcGov(s); return g && L(g)===gov; });
    if(q) list = list.filter(function(s){ return normAr((L(s.name)||"")+" "+(s.name.en||"")+" "+(s.city||"")+" "+(s.address||"")).indexOf(q)>=0; });
    $("#res-count").textContent = list.length+" "+t("resultsCount");
    $("#svc-results").innerHTML = list.length ? list.map(function(s){
      var g = svcGov(s);
      return '<div class="svc-card"><b>'+esc(L(s.name))+'</b><div class="muted small">'
        + (SVC_TYPE_ICON[s.type]||"•")+" "+esc(svcTypeLabel(s.type))
        + (s.city?" • 📍 "+esc(s.city):"") + (g?" • "+esc(L(g)):"")
        + (s.rating!=null?" • "+stars(s.rating)+" "+s.rating:"")
        + (s.address?" • "+esc(s.address):"") + '</div>'
        + '<div style="margin-top:6px">'+directionsBtn(s,"btn-sm")+callBtn(s)
        + ' <button class="btn btn-sm" onclick="MG.setBookingTarget(\''+s.id+'\')">📅 '+esc(tb("bookThis"))+'</button></div></div>';
    }).join("") : '<p class="muted">'+esc(t("svcEmpty"))+'</p>';
  };
  ["f-q","f-type","f-gov"].forEach(function(id){ $("#"+id).addEventListener("input", apply); $("#"+id).addEventListener("change", apply); });
  $("#f-clear").onclick = function(){ $("#f-q").value=""; $("#f-type").value=""; $("#f-gov").value=""; apply(); };
  apply();
  bindSuggestInputs();
}

/* ---------- category / list with filters ---------- */
function renderCategory(catId){
  const cat = catOf(catId);
  let q0 = "";
  try{ q0 = sessionStorage.getItem("mg_q")||""; sessionStorage.removeItem("mg_q"); }catch(e){}
  const govs = [...new Set(places.map(p=>L(p.gov)))].sort();
  const title = cat ? L(cat.name) : t("search");
  let html = '<div class="wrap"><section class="section">'
    + '<p><a href="#/home">← '+t("home")+'</a></p>'
    + '<div class="section-head"><h2>'+(cat?cat.icon+" ":"🔎 ")+esc(title)+'</h2><span class="muted" id="res-count"></span></div>'
    + '<div class="filters">'
    + '<div><label>'+t("search")+'</label><input id="f-q" value="'+esc(q0)+'" placeholder="'+esc(t("searchPh"))+'"></div>'
    + '<div><label>'+t("filterGov")+'</label><select id="f-gov"><option value="">'+t("filterCity")+'</option>'
    + govs.map(g=>'<option>'+esc(g)+'</option>').join("") + '</select></div>'
    + '<div><label>'+t("category")+'</label><select id="f-cat"><option value="all">'+t("viewAll")+'</option>'
    + categories.map(c=>'<option value="'+c.id+'"'+(c.id===catId?" selected":"")+'>'+esc(L(c.name))+'</option>').join("") + '</select></div>'
    + '<div><label>'+t("filterPrice")+'</label><select id="f-price">'
    + '<option value="any">'+t("priceAny")+'</option><option value="free">'+t("priceFreeOnly")+'</option>'
    + '<option value="100">≤ 100 '+t("egp")+'</option><option value="300">≤ 300 '+t("egp")+'</option>'
    + '<option value="600">≤ 600 '+t("egp")+'</option></select></div>'
    + '<div><label>'+t("filterRating")+'</label><select id="f-rating">'
    + '<option value="any">'+t("ratingAny")+'</option><option value="4">★ 4.0+</option><option value="4.5">★ 4.5+</option></select></div>'
    + '<div><label>'+t("sort")+'</label><select id="f-sort">'
    + '<option value="rating">'+t("byRating")+'</option><option value="priceAsc">'+t("byPriceAsc")+'</option>'
    + '<option value="priceDesc">'+t("byPriceDesc")+'</option><option value="name">'+t("byName")+'</option></select></div>'
    + '</div>'
    + '<div style="margin-bottom:14px"><button class="btn btn-ghost btn-sm" id="f-clear">'+t("clearFilters")+'</button></div>'
    + '<div id="cat-results" class="place-grid"></div></section></div>';
  $("#view").innerHTML = html;
  const apply = ()=>{
    const q = normAr($("#f-q").value||"");
    const gov = $("#f-gov").value;
    const catSel = $("#f-cat").value;
    const priceF = $("#f-price").value;
    const rateF = $("#f-rating").value;
    const sort = $("#f-sort").value;
    let list = places.filter(p=>(catSel==="all"||p.cat===catSel));
    if(q) list = list.filter(p=>normAr(placeText(p,"name")+" "+L(p.city)+" "+placeText(p,"desc")+" "+(p.name.en||"")).indexOf(q)>=0);
    if(gov) list = list.filter(p=>L(p.gov)===gov);
    if(priceF==="free") list = list.filter(p=>p.priceEg===0 || p.priceForeign===0);
    if(priceF!=="any" && priceF!=="free"){
      const max = +priceF;
      list = list.filter(p=>{ const e=effPrice(p); return e!=null && e<=max; });
    }
    if(rateF!=="any"){
      const min = +rateF;
      list = list.filter(p=>{ const r=avgRating(p); return r!=null && r>=min; });
    }
    if(sort==="rating") list.sort((a,b)=>(avgRating(b)||0)-(avgRating(a)||0));
    if(sort==="priceAsc") list.sort((a,b)=>{ const x=effPrice(a), y=effPrice(b); return (x==null?1e9:x)-(y==null?1e9:y); });
    if(sort==="priceDesc") list.sort((a,b)=>{ const x=effPrice(a), y=effPrice(b); return (y==null?-1:y)-(x==null?-1:x); });
    if(sort==="name") list.sort((a,b)=>placeText(a,"name").localeCompare(placeText(b,"name"), lang==="ar"?"ar":"en"));
    const rc = $("#res-count"); if(rc) rc.textContent = list.length+" "+t("places");
    const grid = $("#cat-results");
    if(!grid) return;
    if(!list.length){ grid.innerHTML = '<p class="muted">'+t("noResults")+'</p>'; return; }
    const listAds = activeAds("list").slice(0,2);
    let out = "";
    list.forEach((p,i)=>{
      out += placeCard(p);
      if(listAds.length && (i===5 || i===11) && listAds.length){
        const a = listAds.shift();
        out += adHTML(a, "card");
      }
    });
    grid.innerHTML = out;
    observeAds();
  };
  ["f-q","f-gov","f-cat","f-price","f-rating","f-sort"].forEach(id=>{
    const el = $("#"+id); if(el) el.addEventListener("input", apply);
  });
  const clr = $("#f-clear");
  if(clr) clr.addEventListener("click", ()=>{
    ["f-q"].forEach(id=>{ const el=$("#"+id); if(el) el.value=""; });
    ["f-gov","f-cat","f-price","f-rating","f-sort"].forEach(id=>{ const el=$("#"+id); if(el) el.selectedIndex=0; });
    const fc = $("#f-cat"); if(fc) fc.value = "all";
    apply();
  });
  try{ var g0 = sessionStorage.getItem("mg_gov")||""; sessionStorage.removeItem("mg_gov"); if(g0){ var gs=$("#f-gov"); if(gs) gs.value = g0; } }catch(e){}
  apply();
  bindSuggestInputs();
}

var MG_NEARBY_I18N = {
  nearbyServices: {ar:"خدمات قريبة من المكان", en:"Services near this place", fr:"Services à proximité", de:"Dienste in der Nähe", es:"Servicios cercanos", it:"Servizi vicini", ru:"Услуги рядом", zh:"附近服务", ja:"近くのサービス", tr:"Yakındaki hizmetler", pt:"Serviços próximos"},
  pharmacy:   {ar:"صيدليات", en:"Pharmacies", fr:"Pharmacies", de:"Apotheken", es:"Farmacias", it:"Farmacie", ru:"Аптеки", zh:"药店", ja:"薬局", tr:"Eczaneler", pt:"Farmácias"},
  supermarket:{ar:"سوبر ماركت", en:"Supermarkets", fr:"Supermarchés", de:"Supermärkte", es:"Supermercados", it:"Supermercati", ru:"Супермаркеты", zh:"超市", ja:"スーパーマーケット", tr:"Süpermarketler", pt:"Supermercados"},
  restaurant: {ar:"مطاعم", en:"Restaurants", fr:"Restaurants", de:"Restaurants", es:"Restaurantes", it:"Ristoranti", ru:"Рестораны", zh:"餐厅", ja:"レストラン", tr:"Restoranlar", pt:"Restaurantes"},
  hospital:   {ar:"مستشفيات", en:"Hospitals", fr:"Hôpitaux", de:"Krankenhäuser", es:"Hospitales", it:"Ospedali", ru:"Больницы", zh:"医院", ja:"病院", tr:"Hastaneler", pt:"Hospitais"},
  osmSource:  {ar:"البيانات: © OpenStreetMap contributors — ODbL", en:"Data: © OpenStreetMap contributors — ODbL", fr:"Données : © contributeurs OpenStreetMap — ODbL", de:"Daten: © OpenStreetMap-Mitwirkende — ODbL", es:"Datos: © colaboradores de OpenStreetMap — ODbL", it:"Dati: © contributori di OpenStreetMap — ODbL", ru:"Данные: © участники OpenStreetMap — ODbL", zh:"数据：© OpenStreetMap 贡献者 — ODbL", ja:"データ：© OpenStreetMap 寄稿者 — ODbL", tr:"Veriler: © OpenStreetMap katkıcıları — ODbL", pt:"Dados: © contribuidores do OpenStreetMap — ODbL"},
  osmNone:    {ar:"لا توجد خدمات قريبة مسجلة ضمن 2.5 كم.", en:"No nearby services recorded within 2.5 km.", fr:"Aucun service à proximité enregistré dans un rayon de 2,5 km.", de:"Keine Dienste im Umkreis von 2,5 km erfasst.", es:"No hay servicios cercanos registrados en 2,5 km.", it:"Nessun servizio vicino registrato entro 2,5 km.", ru:"Поблизости (2,5 км) услуг не зарегистрировано.", zh:"2.5 公里内没有已登记的附近服务。", ja:"2.5 km 以内に登録されたサービスはありません。", tr:"2,5 km içinde kayıtlı yakın hizmet yok.", pt:"Nenhum serviço próximo registado num raio de 2,5 km."}
};
function t3(k){
  if(typeof I18N !== "undefined" && I18N[lang] && I18N[lang][k]) return I18N[lang][k];
  var row = MG_NEARBY_I18N[k];
  if(!row) return k;
  return row[lang] || row.en || k;
}
function fmtDist(m){
  if(m == null) return "";
  if(m < 1000) return fmt(m) + " " + (lang === "ar" ? "م" : "m");
  return (Math.round(m / 100) / 10) + " " + (lang === "ar" ? "كم" : "km");
}
/* OSM services for a place: verified coords only, nearest first. */
function osmNearbyServices(p){
  if(!p || !nearbyOSM) return [];
  return (nearbyOSM[p.id] || []).filter(function(s){ return s.lat != null && s.lng != null; })
    .slice().sort(function(a, b){ return (a.distanceM || 0) - (b.distanceM || 0); });
}
function osmNearbyHTML(p){
  var list = osmNearbyServices(p);
  if(!list.length) return "";
  var groups = ["pharmacy", "supermarket", "restaurant", "hospital"];
  var icons = { pharmacy: "💊", supermarket: "🛒", restaurant: "🍽", hospital: "🏥" };
  var body = groups.map(function(g){
    var items = list.filter(function(s){ return s.type === g; });
    if(!items.length) return "";
    return '<h3>' + icons[g] + ' ' + esc(t3(g)) + '</h3>' + items.map(function(s){
      var btn = (typeof directionsBtn === "function") ? directionsBtn(s, "btn-sm")
        : '<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="' + esc(mapsUrl(s)) + '">🧭 ' + esc(t2("directions")) + '</a>';
      return '<div class="svc-card"><b>' + esc(L(s.name)) + '</b><div class="muted small">📍 ' + esc(fmtDist(s.distanceM))
        + (s.phone ? ' • 📞 <a href="tel:' + esc(s.phone) + '">' + esc(s.phone) + '</a>' : "")
        + '</div><div style="margin-top:6px">' + btn + '</div></div>';
    }).join("");
  }).join("");
  if(!body) return "";
  return '<h2 style="margin-top:18px">🗺 ' + esc(t3("nearbyServices")) + '</h2><div class="svc-grid">'
    + body + '</div>'
    + '<p class="muted small">' + esc(t3("osmSource")) + ' • <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">openstreetmap.org/copyright</a></p>';
}

/* ---------- place detail ---------- */
function renderPlace(id){
  const p = getPlace(id);
  if(!p){ $("#view").innerHTML = '<div class="wrap"><p class="muted">'+t("noResults")+'</p><p><a href="#/home">← '+t("home")+'</a></p></div>'; return; }
  const r = avgRating(p);
  const cat = catOf(p.cat);
  const svcs = servicesNear(p);
  const routes = routesFor(p);
  const sim = places.filter(x=>x.cat===p.cat && x.id!==p.id).slice(0,3);
  const myRatings = ratings[p.id]||[];
  const ph = placePhotos(p);
  const svcBlock = (type, icon, label)=>{
    const items = svcs.filter(s=>s.type===type);
    if(!items.length) return "";
    return '<h3>'+icon+' '+label+'</h3>' + items.map(s=>
      '<div class="svc-card"><b>'+esc(L(s.name))+'</b><div class="muted small">📍 '+esc(fmtDistKm(s._distKm))+(s.rating!=null?' • '+stars(s.rating)+' '+s.rating:"")+' • '+esc(L(s.hours))+(s.address?' • '+esc(s.address):"")+'</div><div style="margin-top:6px">'+directionsBtn(s,"btn-sm")+callBtn(s)+' <button class="btn btn-sm" onclick="MG.setBookingTarget(\''+s.id+'\')">📅 '+esc(tb("bookThis"))+'</button></div></div>'
    ).join("");
  };
  const gallery = ph.length
    ? '<h2 style="margin-top:18px">📸 '+t("galleryTitle")+'</h2><div class="gallery">'
      + ph.map((x,i)=>'<div class="'+(i===0?"g-main":"")+'"><img src="'+esc(x.thumb||x.url)+'" alt="'+esc(placeText(p,"name"))+'" loading="lazy" onerror="this.remove()"></div>').join("")
      + '</div>'
    : '<div class="no-photo-box">📷 '+t("noPhoto")+'</div>';
  const placeAds = adsHTML("place", "banner", 1);
  const nearbyAds = adsHTML("nearby", "card", 1);
  let html = '<div style="position:relative">' + coverHTML(p,"detail-cover")
    + '<div class="detail-title"><h1>'+esc(placeText(p,"name"))+'</h1><p>📍 '+esc(L(p.city))+' • '+esc(L(p.gov))+' • '+(cat?esc(L(cat.name)):"")+'</p></div></div>'
    + '<div class="wrap"><div class="detail-body">'
    + '<p><a href="#/home">← '+t("home")+'</a> &nbsp; <a href="#/category/'+p.cat+'">← '+esc(cat?L(cat.name):"")+'</a></p>'
    + (placeAds? '<div class="ad-slot">'+placeAds+'</div>' : "")
    + (isFeatured(p)?'<p><span class="pill paid">⭐ '+featuredBadge()+'</span></p>':"")
    /* [FIX paid-mode] a featured (= premium) place shows the paywall block
       in paid mode, so the paid state is visible on the place page too. */
    + (isFeatured(p) && settings.paymentMode==="paid" ? paywallBlockHTML() : "")
    + '<div class="place-meta">'
    + (r!=null ? '<span class="stars">'+stars(r)+' '+r+'</span><span>('+fmt(totalReviews(p))+' '+t("reviewsCount")+')</span>' : '<span class="muted">'+t("notAvailable")+'</span>')
    + '<span class="price">'+priceLabel(p)+'</span></div>'
    + '<div class="place-actions" style="display:flex;gap:8px;flex-wrap:wrap">'
    + '<button class="btn btn-teal" onclick="MG.toggleTripSel(\''+p.id+'\')">'+(tripSel.has(p.id)?"✓ ":"＋ ")+t("addTrip")+'</button>'
    + '<button class="btn" onclick="MG.bookTicket(\''+p.id+'\')">🎟 '+t("bookTicket")+'</button>'
    + '<button class="heart '+(favs.has(p.id)?"on":"")+'" onclick="MG.toggleFav(\''+p.id+'\')">♥</button>'
    + directionsBtn(p)
    + ' <a class="btn btn-ghost" href="#/get-there/'+p.id+'">🗺️ '+esc(t("gtTitle"))+'</a>'
    + ((p.lat!=null && p.lng!=null)?' <span class="muted small">📍 '+p.lat+', '+p.lng+'</span>':"")
    + '</div>'
    + gallery
    + '<h2 style="margin-top:20px">'+t("about")+'</h2><p>'+esc(placeText(p,"desc"))+'</p>'
    + '<div class="info-grid">'
    + '<div class="info-box"><b>🕐 '+t("hours")+'</b>'+textOrNA(L(p.hours))+'</div>'
    + '<div class="info-box"><b>⏱ '+t("duration")+'</b>'+textOrNA(L(p.duration))+'</div>'
    + '<div class="info-box"><b>🌤 '+t("season")+'</b>'+textOrNA(L(p.season))+'</div>'
    + '<div class="info-box"><b>🚌 '+t("transport")+'</b>'+textOrNA(L(p.transport))+'</div>'
    + '</div>'
    + '<h2>'+t("tickets")+'</h2><table class="tickets"><tr><th>'+t("adult")+'</th><th>'+t("eg")+'</th><th>'+t("foreign")+'</th><th>'+t("student")+'</th><th>'+t("child")+'</th></tr>'
    + '<tr><td>'+esc(placeText(p,"name"))+'</td><td>'+priceCell(p.priceEg)+'</td><td>'+priceCell(p.priceForeign)+'</td><td>'+priceCell(p.priceStudent)+'</td><td>'+priceCell(p.priceChild)+'</td></tr></table>'
    + '<p class="muted small">'+t("pricesApprox")+(p.source? ' • '+t("dataSource")+' '+esc(p.source) : "")+(meta.dataUpdated? ' • '+t("lastUpdated")+' '+esc(meta.dataUpdated) : "")+'</p>'
    + '<h2 style="margin-top:18px">🛣 '+t("routes")+'</h2>'
    + (routes.length? routes.map(rt=>'<div class="route-card"><div><span class="route-mode">'+esc(L(rt.mode))+'</span><div class="muted small">'+t("from")+': '+esc(L(rt.from))+' • '+t("time")+': '+esc(L(rt.time))+'</div></div><span class="route-cost">'+esc(rt.cost)+'</span></div>').join("") : '<p class="muted">'+t("notAvailable")+'</p>')
    + '<h2 style="margin-top:18px">🗺 '+t2("nearbyMap")+'</h2><div class="map-shell" id="nearby-map-shell"></div>'
    + '<h2 style="margin-top:18px">📍 '+t("nearby")+'</h2><div class="svc-grid">'
    + (function(){ var b = svcBlock("restaurant","🍽",t("restaurants")) + svcBlock("hotel","🏨",t("hotels")) + svcBlock("market","🛒",t("markets")) + svcBlock("pharmacy","💊",t("pharmacies")); return b || '<p class="muted">'+esc(t("nearbyEmpty"))+'</p>'; })()
    + osmNearbyHTML(p)
    + '</div>'
    + (nearbyAds? '<div class="ad-slot">'+nearbyAds+'</div>' : "")
    + (featureEnabled("ratings") ? '<h2 style="margin-top:18px">⭐ '+t("rateIt")+'</h2>'
    + '<div class="panel"><div class="stars-input" id="rate-stars">'
    + [1,2,3,4,5].map(n=>'<button type="button" onclick="MG.setRate('+n+')" data-n="'+n+'">★</button>').join("")
    + '</div><textarea id="rate-comment" rows="2" placeholder="'+esc(t("yourComment"))+'"></textarea>'
    + '<div style="margin-top:10px"><button class="btn btn-teal" onclick="MG.submitRating(\''+p.id+'\')">'+t("sendRating")+'</button></div>'
    + myRatings.map(x=>'<div class="review-box"><span class="stars">'+stars(x.stars)+'</span> '+esc(x.comment||"")+'</div>').join("")
    + '</div>' : "")
    + bookingSectionHTML(p, svcs)
    + (sim.length? '<h2>🧭 '+t("similar")+'</h2><div class="place-grid">'+sim.map(placeCard).join("")+'</div>' : "")
    + '</div></div>';
  $("#view").innerHTML = html;
  try{ window.scrollTo(0,0); }catch(e){}
  observeAds();
  renderNearbyMap(p);
}
function setRate(n){
  _rate = n;
  document.querySelectorAll("#rate-stars button").forEach(b=>b.classList.toggle("on", +b.dataset.n<=n));
}
async function submitRating(id){
  const comment = ((($("#rate-comment")||{}).value)||"").trim();
  const rec = { stars: _rate, comment, at: Date.now() };
  ratings[id] = ratings[id]||[];
  ratings[id].push(rec);
  LS.set("ratings", ratings);
  const rid = await fsAdd("mg_ratings", { placeId: id, stars: _rate, comment, at: Date.now() });
  if(rid) rec.remoteId = rid;
  toast(t("thanksRating")); render();
}
async function bookTicket(id){
  const p = getPlace(id); if(!p) return;
  const amount = effPrice(p)||0;
  bookings.push({ placeId: id, amount, at: Date.now() });
  LS.set("bookings", bookings);
  await fsAdd("mg_bookings", { placeId: id, amount, at: Date.now() });
  toast(t("booked"));
}

/* ---------- photo credits page ---------- */
function renderCredits(){
  const rows = [];
  places.forEach(p=>{
    placePhotos(p).forEach(ph=>{
      if(!needsAttribution(ph.license)) return;
      rows.push({ place: p, ph });
    });
  });
  /* Curated category images (v2.2) also need attribution when CC-BY/SA. */
  categories.forEach(c=>{
    if(!c.image) return;
    const ph = { thumb: c.image, url: c.image, author: c.imageAuthor || "",
      license: c.imageLicense || "", licenseUrl: c.imageLicenseUrl || "",
      source: c.imageSource || "", sourceUrl: c.imageSourceUrl || "" };
    if(!needsAttribution(ph.license)) return;
    rows.push({ label: L(c.name), ph });
  });
  let html = '<div class="wrap"><section class="section"><p><a href="#/home">← '+t("home")+'</a></p>'
    + '<h2>📷 '+t("creditsTitle")+'</h2><p class="muted">'+t("creditsIntro")+'</p>'
    + '<h3>'+esc(t("srcTitle"))+'</h3><p class="muted small">'+esc(t("srcNote"))+'</p>';
  if(!rows.length){
    html += '<p class="muted">'+t("creditsNone")+'</p>';
  } else {
    html += '<div style="overflow:auto"><table class="credits-table"><tr><th></th><th>'+t("creditsPlace")+'</th><th>'+t("creditsPhotographer")+'</th><th>'+t("creditsSource")+'</th><th>'+t("creditsLicense")+'</th><th>'+t("creditsOriginal")+'</th></tr>'
      + rows.map(({place, label, ph})=>{
          const orig = ph.sourceUrl || ph.url || "";
          const nameCell = place
            ? '<a href="#/place/'+place.id+'">'+esc(placeText(place,"name"))+'</a>'
            : esc(label || "");
          return '<tr><td>'+(ph.thumb||ph.url? '<img src="'+esc(ph.thumb||ph.url)+'" alt="" loading="lazy">' : "")+'</td>'
            + '<td>'+nameCell+'</td>'
            + '<td>'+esc(ph.author||"—")+'</td>'
            + '<td>'+esc(ph.source||"Wikimedia Commons")+'</td>'
            + '<td><a href="'+esc(licenseDeed(ph.license))+'" target="_blank" rel="noopener">'+esc(ph.license||"—")+'</a></td>'
            + '<td>'+(orig? '<a href="'+esc(orig)+'" target="_blank" rel="noopener">↗</a>' : "—")+'</td></tr>';
        }).join("")
      + '</table></div>';
  }
  html += '<p class="muted small" style="margin-top:14px">🗺 ' + esc(t3("osmSource")) + ' — <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> • <a href="https://opendatacommons.org/licenses/odbl/" target="_blank" rel="noopener">ODbL</a></p>';
  html += '</section></div>';
  $("#view").innerHTML = html;
  try{ window.scrollTo(0,0); }catch(e){}
}


/* ---------- shared outings config (today + friends) ----------
   ONE config object for both outing flows. Admin-editable via Firestore
   mg_settings doc "bot" field `outings` (outingConfig() merges the admin
   overrides onto these bundled defaults — same pattern as botConfig()).
   The admin settings screen writes bot.outings.{today,friends}.
   Schema — outings.<flow> = {
     weights: { govBonus, interestBonus, featured, priceKnown, priceFits,
       durationFits }            (score points; friends-only: interestBonus),
     minGovCandidates: <number>  (relax governorate to all-Egypt below this),
     texts: { <lang>: { bannerTitle, bannerSub, bannerCta, qPeople|qGroup,
       qBudget, qInterests, qGov, qTime, results } }   (per-language
       overrides; empty = use the td- and fo- i18n keys),
     options: { people|group: [...], budget: [...], time: [...] }
       (value lists; labels come from the td- and fo- i18n keys) } */
const MG_OUTINGS_DEFAULTS = {
  today: {
    weights: { govBonus: 20, interestBonus: 0, featured: 1, priceKnown: 2, priceFits: 3, durationFits: 1 },
    minGovCandidates: 4,
    texts: {},
    options: { people: ["1","2","35","6"], budget: [0,100,300,1000,"any"], time: [2,5,12] }
  },
  friends: {
    weights: { govBonus: 20, interestBonus: 5, featured: 1, priceKnown: 2, priceFits: 3, durationFits: 1 },
    minGovCandidates: 4,
    texts: {},
    options: { group: ["2","35","610","10"], budget: [0,500,1500,5000,"any"], time: [2,5,12] }
  }
};
function outingConfig(){
  var d = JSON.parse(JSON.stringify(MG_OUTINGS_DEFAULTS));
  var ov = (settings && settings.bot && settings.bot.outings) || {};
  ["today","friends"].forEach(function(f){
    if(!ov[f]) return;
    if(ov[f].weights) Object.assign(d[f].weights, ov[f].weights);
    if(ov[f].minGovCandidates!=null) d[f].minGovCandidates = ov[f].minGovCandidates;
    if(ov[f].texts) d[f].texts = ov[f].texts;
    if(ov[f].options) Object.keys(ov[f].options).forEach(function(k){ d[f].options[k] = ov[f].options[k]; });
  });
  return d;
}
function outingText(flow, key, fallbackKey){
  var cfg = outingConfig()[flow];
  if(cfg.texts && cfg.texts[lang] && cfg.texts[lang][key]) return cfg.texts[lang][key];
  return t(fallbackKey);
}
function setOutingOverrides(ov){
  settings.bot = settings.bot || {};
  settings.bot.outings = ov;
}

/* ---------- meals (MasrGuide Update 2 Preview 1, worker C) ----------
   Meals live INSIDE the plan / day view / outing results / bot — there is
   NO separate meals section or route. Data contract (worker A, already in
   this file): window.MG_RESTAURANTS = {meta, cuisineList,
   restaurantsByPlace[]} with loadUpdate2Data() (cached promise) and
   restaurantsData() (both defined above by worker A — this fragment does
   NOT redefine them). This fragment is defensive: when neither the data
   nor the loader exists yet, meals render as "جارٍ تحميل المطاعم…" and
   fill in when ready; if the load gives up (timeout, see
   _mealsLoadTimeoutMs) the honest no-restaurant note shows instead, and
   a late arrival still refreshes the visible view. Nothing ever blocks
   saving a trip. Restaurant identity comes from the restaurants dataset
   (osmId), NOT the bundled services.
   Honesty rules: cuisine / mealTypes / priceLevel are null in the data
   and stay "?" — never invented. Distance comes from the dataset's
   distanceM; directions use directionsBtn() (audit rule: no coords ->
   no button; unverified coords -> name+city search link).
   Meal record: {meal, placeId, cuisine, restaurant:{name,osmId,lat,lng,
   distanceM,cuisine,phone}|null, loading}. `cuisine` on the record is the
   cuisine FILTER the user picked ("any" or a cuisine id). */
const MEAL_ORDER = ["breakfast", "lunch", "dinner"];
function mealKey(m){ return m === "breakfast" ? "mlBreakfast" : m === "dinner" ? "mlDinner" : "mlLunch"; }
function mealIcon(m){ return m === "breakfast" ? "🍳" : m === "dinner" ? "🌙" : "🍽️"; }
/* Default meals for a short outing, by available time: 2h -> none (the
   user may opt in); half-day (5h) -> lunch; full day (12h) -> lunch +
   dinner. Unanswered -> these defaults are applied at save; never blocks. */
function mealDefaultsFor(timeH){
  if(timeH >= 12) return ["lunch", "dinner"];
  if(timeH >= 4) return ["lunch"];
  return [];
}
/* Effective outing meal selection: defaults for the outing time, merged
   with whatever the user actually touched (ans.meals). */
function outingMealSel(ans){
  var sel = {};
  MEAL_ORDER.forEach(function(m){ sel[m] = { on: false, cuisine: "any" }; });
  mealDefaultsFor(ans.timeH).forEach(function(m){ sel[m].on = true; });
  var ov = ans.meals || {};
  Object.keys(ov).forEach(function(m){
    if(!sel[m]) return;
    if(ov[m].on != null) sel[m].on = !!ov[m].on;
    if(ov[m].cuisine) sel[m].cuisine = ov[m].cuisine;
  });
  return sel;
}
/* Load-give-up bookkeeping: _mealsGaveUp is set when the loader race
   times out with no data (so "loading…" never shows forever); it resets
   the moment data is present. Test seam: _setMealsLoadTimeout(ms). */
var _mealsLoadTimeoutMs = 8000;
var _mealsGaveUp = false;
function setMealsLoadTimeout(ms){ _mealsLoadTimeoutMs = Math.max(0, +ms || 0); }
/* Resolve the restaurants dataset (worker A's cached loader when it
   exists, else whatever is already on window). Never rejects and never
   hangs: the loader race gives up after _mealsLoadTimeoutMs. */
function mealsEnsure(){
  var d = restaurantsData();
  if(d){ _mealsGaveUp = false; return Promise.resolve(d); }
  try{
    if(typeof loadUpdate2Data === "function"){
      var p = loadUpdate2Data();
      if(p && typeof p.then === "function"){
        return Promise.race([
          p.then(function(){ var r = restaurantsData(); if(r) _mealsGaveUp = false; return r; },
                 /* A fast load FAILURE (script error) is a give-up too:
                    without this, _mealsGaveUp stayed false and every meals
                    UI (bot food, outing card, planner rows, bot plan rows)
                    kept "جارٍ تحميل المطاعم…" forever — the error/retry
                    only ever appeared on the 8s timeout. Only set it
                    when the restaurants data is still absent (a towns.js
                    failure with restaurants.js already loaded is not a
                    meals failure). */
                 function(){ if(!restaurantsData()) _mealsGaveUp = true; return null; }),
          new Promise(function(res){
            setTimeout(function(){
              if(!restaurantsData()) _mealsGaveUp = true;
              res(restaurantsData());
            }, _mealsLoadTimeoutMs);
          })
        ]);
      }
    }
  }catch(e){}
  return Promise.resolve(null);
}
/* Call fn(loaded) when the dataset arrives OR when the load gives up
   (timeout) — and again if it arrives late, after a give-up. Use for
   every meals UI refresh so a slow load never leaves a stale screen. */
function mealsAfterLoad(fn){
  mealsEnsure().then(function(){ try{ fn(!!restaurantsData()); }catch(e){} });
  try{
    if(typeof loadUpdate2Data === "function"){
      var p = loadUpdate2Data();
      if(p && typeof p.then === "function")
        p.then(function(){ if(restaurantsData()){ try{ fn(true); }catch(e){} } }, function(){});
    }
  }catch(e){}
}
/* Re-render whichever meals UI is currently visible (after a late data
   arrival, e.g. from a test). Returns true when it re-rendered. */
function mealsRefreshCurrent(){
  if(!restaurantsData()) return false;
  try{
    var h = String(location.hash || "");
    if(h.indexOf("#/today") === 0 && todayAns.step >= 3){ renderToday(); return true; }
    if(h.indexOf("#/friends") === 0 && friendsAns.step >= 3){ renderFriends(); return true; }
    if(h.indexOf("#/planner") === 0 && window._lastBuilder && window._lastBuilder.ok){
      buildAutoTripRender(window._lastBuilder); return true;
    }
    var m = h.match(/^#\/trip\/([^\/]+)\/day\/(\d+)/);
    if(m){ renderTripDay(m[1], +m[2]); return true; }
  }catch(e){}
  return false;
}
/* Name-quality tiers for a restaurant name (used to order candidates:
   a real Arabic name beats a clear Latin proper name, which beats a
   vague / descriptive label). Tiers:
     0 — Arabic-script proper name, e.g. {ar:"مطعم النيل"}.
     1 — clear proper name in Latin (or another non-Arabic script),
         e.g. "Sea Gull", "Gad", "Buffalo Burger - Almaza Avenue".
     2 — vague / descriptive / generic: a description of the food or
         the price, not a name — e.g. "Very cheap local food (falafel)",
         "Cheap Fish Restaurant" — or a bare type word, e.g.
         "Restaurant", "Cafe", "Fish Restaurant", "مطعم".
   The tier is the BEST (lowest) tier of the ar/en spellings, so the
   order never depends on the UI language: same data -> same order.
   Nothing is invented here: a restaurant with a null cuisine stays
   null ("?" in the UI); only the ORDER of the dataset's own names
   changes. */
var MEAL_VAGUE_EN = /\b(cheap|cheapest|very|local food|street food|good food)\b/i;
var MEAL_VAGUE_AR = /(رخيص|أكل محلي|طعام محلي)/;
/* Words that only say what kind of place / food it is, never a name:
   a name made of ONLY these words is a generic label (tier 2). */
var MEAL_GENERIC_WORDS = { restaurant: 1, cafe: 1, "café": 1, coffee: 1, food: 1, grill: 1, kitchen: 1, shop: 1,
  fish: 1, falafel: 1, meat: 1, chicken: 1, seafood: 1, pizza: 1, burger: 1, sandwich: 1, kebab: 1, barbecue: 1,
  oriental: 1, egyptian: 1, arabic: 1, indian: 1, chinese: 1, italian: 1, vegetarian: 1, vegan: 1,
  "مطعم": 1, "كافيه": 1, "قهوة": 1, "أسماك": 1, "مشويات": 1, "فلافل": 1, "طعمية": 1, "فول": 1, "كشري": 1,
  "بيتزا": 1, "برجر": 1, "ساندويتش": 1, "فراخ": 1, "لحوم": 1, "دجاج": 1, "حلويات": 1, "عصير": 1, "مخبز": 1 };
function mealNameTierOne(s){
  s = String(s == null ? "" : s).trim();
  if(!s) return 2;
  var words = s.toLowerCase().split(/[\s\-–—()]+/).filter(Boolean);
  var generic = words.length > 0 && words.every(function(w){ return !!MEAL_GENERIC_WORDS[w]; });
  if(generic) return 2;
  if(/[\u0600-\u06FF]/.test(s)) return MEAL_VAGUE_AR.test(s) ? 2 : 0;
  return MEAL_VAGUE_EN.test(s) ? 2 : 1;
}
function mealNameTier(name){
  if(!name) return 2;
  var tAr = mealNameTierOne(name.ar), tEn = mealNameTierOne(name.en);
  return tAr < tEn ? tAr : tEn;
}
/* Normalized brand key for one restaurant name spelling: case-folded,
   diacritics/punctuation/whitespace stripped, branch/location suffixes
   removed (after an em/en dash or " - ", a trailing parenthesised
   location, or a "فرع"/"branch" suffix), Arabic letters unified
   (أإآ→ا, ة→ه, ى→ي, ؤ→و, ئ→ي, tatweel/diacritics dropped). So
   "Pizza Hut — Zamalek" and "Pizza Hut — Maadi" normalize to the same
   key, as do "Buffalo Burger - Almaza Avenue" and "Buffalo Burger". */
function mealNormBrandOne(s){
  s = String(s == null ? "" : s);
  if(!s) return "";
  s = s.split(/[\u2014\u2013]/)[0];
  s = s.replace(/\s+-\s+.*$/, "");
  s = s.replace(/\s*\(.*\)\s*$/, "");
  s = s.replace(/\s+(?:\u0641\u0631\u0639|branch)\s+.*$/i, "");
  s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  s = s.replace(/[\u064b-\u0652\u0670\u0640]/g, "");
  s = s.replace(/[\u0623\u0625\u0622]/g, "\u0627").replace(/\u0629/g, "\u0647").replace(/\u0649/g, "\u064a").replace(/\u0624/g, "\u0648").replace(/\u0626/g, "\u064a");
  s = s.toLowerCase().replace(/&/g, " and ");
  s = s.replace(/[^a-z0-9\u0600-\u06ff]+/g, " ").trim().replace(/\s+/g, " ");
  return s;
}
/* True when a name spelling is only generic type words ("Restaurant",
   "مطعم", "Fish Restaurant") — no brand in it, so it must NOT dedupe
   against other generic-named restaurants. */
function mealIsGenericSpelling(s){
  var words = mealNormBrandOne(s).split(" ").filter(Boolean);
  return words.length > 0 && words.every(function(w){ return !!MEAL_GENERIC_WORDS[w]; });
}
/* Canonical brand key for a restaurant record, or null when the name
   carries no brand (generic-only or missing). The Latin spelling wins
   when it is a real brand name, else the Arabic spelling — one script's
   normalization only, no cross-script alias list: in the live data every
   branch of a chain shares the same Latin spelling (e.g. every
   "Pizza Hut" record has en "Pizza Hut", whether ar is "بيزا هت" or
   "Pizza Hut"), so one script is enough to collapse the branches.
   A brand key identifies the BRAND across a trip, not the branch. */
function mealBrandKey(r){
  if(!r || !r.name) return null;
  var en = mealNormBrandOne(r.name.en), ar = mealNormBrandOne(r.name.ar);
  var pick = "";
  if(en && !mealIsGenericSpelling(r.name.en)) pick = en;
  else if(ar && !mealIsGenericSpelling(r.name.ar)) pick = ar;
  if(!pick) return null;
  return pick.replace(/\s+/g, "");
}
/* Key identifying one restaurant across a trip: the normalized BRAND
   when the name carries one — two branches of the same chain (two
   Pizza Hut records with different osmIds) are one restaurant for
   variety purposes — else the osmId when present, else the
   (language-independent) name, so a record without an osmId can still
   repeat only with itself. */
function mealRestKey(r){
  if(!r) return null;
  var b = mealBrandKey(r);
  if(b) return "brand:" + b;
  if(r.osmId) return "osm:" + r.osmId;
  var n = r.name || {};
  return "name:" + (n.ar || "") + "|" + (n.en || "");
}
function mealRestIsUsed(used, r){
  if(!used || !r) return false;
  return !!used[mealRestKey(r)];
}
function mealRestMarkUsed(used, r){
  if(used && r) used[mealRestKey(r)] = true;
}
/* Variety-aware pick for one meal: the best restaurant for the place
   (+ cuisine filter) that has NOT been used yet in this trip/outing.
   `used` is a plain-object set (mealRestKey -> true) shared across the
   meals of one trip/outing, in meal order. Order of preference:
     1. first unused cuisine match (quality tier, then distance);
     2. first unused restaurant overall — variety beats repeating, and
        the row shows that restaurant's real cuisine (a cuisine
        fallback, not a cuisine match);
     3. the overall best — a repeat is allowed only when every
        restaurant at the place is already used.
   Returns {loaded, best, fellBack, varied} mirroring mealRestaurants:
   fellBack is true only when NO restaurant at the place has the
   cuisine at all; varied is true when step 2 skipped unused cuisine
   matches that were all already used. Pure function of (placeId,
   cuisineId, used, dataset): no randomness, no clock. */
function mealPickVaried(placeId, cuisineId, used){
  var pick = mealRestaurants(placeId, cuisineId);
  if(!pick.best) return { loaded: pick.loaded, best: null, fellBack: false, varied: false };
  var want = cuisineId && cuisineId !== "any";
  var matched = want
    ? pick.list.filter(function(r){ return Array.isArray(r.cuisine) && r.cuisine.indexOf(cuisineId) >= 0; })
    : pick.list;
  var i;
  for(i = 0; i < matched.length; i++)
    if(!mealRestIsUsed(used, matched[i])) return { loaded: true, best: matched[i], fellBack: false, varied: false };
  for(i = 0; i < pick.list.length; i++)
    if(!mealRestIsUsed(used, pick.list[i]))
      return { loaded: true, best: pick.list[i], fellBack: pick.fellBack, varied: matched.length > 0 };
  return { loaded: true, best: pick.best, fellBack: pick.fellBack, varied: false };
}
/* Pick for one meal and mark it used (for a sequential pass over a
   trip/outing's meals, in order). Returns the mealPickVaried result. */
function mealPickVariedUsed(placeId, cuisineId, used){
  var p = mealPickVaried(placeId, cuisineId, used);
  if(p.best) mealRestMarkUsed(used, p.best);
  return p;
}
/* Nearest restaurants for a place, optionally filtered by cuisine.
   Returns {loaded, placeId, list (name-quality tier, then distance),
   best, matched, fellBack}. `cuisine` in the dataset is a LIST (or
   null); a restaurant matches only when its list contains the picked
   cuisine id. When no restaurant has that cuisine, best is the best
   overall + fellBack. */
function mealRestaurants(placeId, cuisineId){
  var data = restaurantsData();
  if(!data) return { loaded: false, placeId: placeId, list: [], best: null, matched: false, fellBack: false };
  var entry = null;
  (data.restaurantsByPlace || []).forEach(function(e){ if(e.placeId === placeId) entry = e; });
  var list = (entry && entry.restaurants ? entry.restaurants.slice() : []).sort(function(a, b){
    var ta = mealNameTier(a.name), tb = mealNameTier(b.name);
    if(ta !== tb) return ta - tb;
    var da = a.distanceM == null ? 1e9 : a.distanceM, db = b.distanceM == null ? 1e9 : b.distanceM;
    if(da !== db) return da - db;
    var oa = String(a.osmId || ""), ob = String(b.osmId || "");
    return oa < ob ? -1 : oa > ob ? 1 : 0;
  });
  var want = cuisineId && cuisineId !== "any";
  var matched = want ? list.filter(function(r){ return Array.isArray(r.cuisine) && r.cuisine.indexOf(cuisineId) >= 0; }) : list;
  var best = (matched.length ? matched[0] : list[0]) || null;
  return { loaded: true, placeId: placeId, list: list, best: best,
    matched: !!best && (!want || matched.length > 0), fellBack: !!best && want && !matched.length };
}
/* Seam: best restaurant record for a place (+ cuisine filter), or null
   (best = name-quality tier, then distance; nearest overall + note
   when no cuisine match). */
function mealsForPlace(placeId, cuisineId){
  var pick = mealRestaurants(placeId, cuisineId);
  return pick.best;
}
function mealRestaurantRec(r){
  if(!r) return null;
  return { name: r.name, osmId: r.osmId, lat: r.lat, lng: r.lng,
    distanceM: (r.distanceM == null ? null : r.distanceM),
    cuisine: (r.cuisine == null ? null : r.cuisine), phone: (r.phone || null) };
}
function mealCuisineLabel(id){
  if(!id || id === "any") return t("mlAnyCuisine");
  var data = restaurantsData();
  var found = null;
  (data && data.cuisineList || []).forEach(function(c){ if(c.id === id) found = c; });
  if(found) return L({ ar: found.labelAr, en: found.labelEn });
  return id;
}
function mealRestName(r){ return L(r.name); }
function mealCuisineText(r){
  if(Array.isArray(r.cuisine) && r.cuisine.length)
    return r.cuisine.map(mealCuisineLabel).join(lang === "ar" ? "، " : ", ");
  return "?";
}
function mealDistText(r){
  if(r.distanceM == null) return "";
  return fmtDistKm(r.distanceM / 1000);
}
/* Directions for a dataset restaurant (audit rule via directionsBtn:
   unverified OSM coords -> name+city search link, never raw coords). */
function mealDirectionsHTML(r, place){
  if(!r || r.lat == null || r.lng == null) return "";
  var pseudo = { lat: r.lat, lng: r.lng, name: r.name, city: place ? place.city : "" };
  return directionsBtn(pseudo, "btn-sm");
}
function mealCuisineOptionsHTML(selected){
  var opts = '<option value="any"' + (selected === "any" ? " selected" : "") + '>' + esc(t("mlAnyCuisine")) + '</option>';
  var data = restaurantsData();
  (data && data.cuisineList || []).forEach(function(c){
    opts += '<option value="' + esc(c.id) + '"' + (selected === c.id ? " selected" : "") + '>'
      + esc(L({ ar: c.labelAr, en: c.labelEn })) + '</option>';
  });
  return opts;
}
/* One meal row: label + restaurant (or the honest note) + directions +
   an optional cuisine select to re-pick (day view). A record still
   marked loading shows the loading line — unless the load already gave
   up, in which case the honest no-restaurant note shows instead. */
function mealRowHTML(mr, opts){
  opts = opts || {};
  var place = mr.placeId ? getPlace(mr.placeId) : null;
  var body;
  if(mr.loading && !_mealsGaveUp) body = '<span class="muted small">⏳ ' + esc(t("mlLoading")) + '</span>';
  else if(!mr.restaurant) body = '<span class="muted small">' + esc(t("mlNoRestaurant")) + '</span>';
  else {
    var r = mr.restaurant;
    body = '<b>' + esc(mealRestName(r)) + '</b> <span class="muted small">' + esc(mealCuisineText(r))
      + (r.distanceM != null ? ' • ' + esc(mealDistText(r)) : '') + '</span> ' + mealDirectionsHTML(r, place);
  }
  var sel = "";
  if(opts.tripId){
    sel = '<select data-ml-cuisine="' + mr.meal + '" onchange="MG.setMealCuisine(\'' + esc(opts.tripId) + '\', ' + opts.dayNum + ', \'' + mr.meal + '\', this.value)">'
      + mealCuisineOptionsHTML(mr.cuisine || "any") + '</select>';
  }
  return '<div class="ml-row"><span>' + mealIcon(mr.meal) + ' <b>' + esc(t(mealKey(mr.meal))) + '</b></span> '
    + '<span class="ml-rest-line">' + body + '</span>' + sel + '</div>';
}
/* ---------- short outings: meals card on the results screen ---------- */
function outingMealsHTML(res, source){
  if(!res || !res.picks || !res.picks.length) return "";
  var ans = source === "friends" ? friendsAns : todayAns;
  var place = res.picks[0].place;
  var sel = outingMealSel(ans);
  if(!restaurantsData() && typeof loadUpdate2Data === "function"){
    mealsAfterLoad(function(){
      if(source === "today" ? todayAns.step >= 3 : friendsAns.step >= 3){
        if(source === "today") renderToday(); else renderFriends();
      }
    });
  }
  /* One shared used-set across the card's meal rows (breakfast, lunch,
     dinner in order): two rows never show the same restaurant when an
     alternative exists at the place. A0: the restaurants this user was
     served in recent outings for these answers are already used, so
     this outing's meals differ from the last ones. */
  var used = {};
  try{
    var exclMeals = varietyRecentMeals(varietyUserId(),
      source === "friends" ? friendsOutingKey(ans) : todayOutingKey(ans), 3);
    exclMeals.forEach(function(k){ used[k] = true; });
  }catch(e){}
  var rows = MEAL_ORDER.map(function(m){
    var s = sel[m];
    var pick = mealPickVariedUsed(place.id, s.cuisine, used);
    var restLine;
    if(!pick.loaded && !_mealsGaveUp) restLine = '<div class="ml-rest"><span class="muted small">⏳ ' + esc(t("mlLoading")) + '</span></div>';
    else if(!pick.best) restLine = '<div class="ml-rest"><span class="muted small">' + esc(t("mlNoRestaurant")) + '</span></div>';
    else restLine = '<div class="ml-rest"><b>' + esc(mealRestName(pick.best)) + '</b> <span class="muted small">'
      + esc(mealCuisineText(pick.best)) + (pick.best.distanceM != null ? ' • ' + esc(mealDistText(pick.best)) : '') + '</span> '
      + mealDirectionsHTML(pick.best, place)
      + (pick.fellBack ? '<div class="muted small">ℹ️ ' + esc(t("mlNoMatchCuisine")) + '</div>' : '') + '</div>';
    return '<div class="ml-row"><label><input type="checkbox" data-ml-meal="' + m + '"' + (s.on ? " checked" : "")
      + ' onchange="MG.mealToggle(\'' + source + '\', \'' + m + '\', this.checked)"> <b>' + mealIcon(m) + ' ' + esc(t(mealKey(m))) + '</b></label> '
      + '<select data-ml-cuisine="' + m + '" onchange="MG.mealCuisine(\'' + source + '\', \'' + m + '\', this.value)">'
      + mealCuisineOptionsHTML(s.cuisine) + '</select></div>' + restLine;
  }).join("");
  return '<div class="ml-card"><h3>🍽️ ' + esc(t("mlTitle")) + '</h3><p class="muted small">'
    + esc(t("mlNearPlace").replace("{place}", placeText(place, "name"))) + '</p>' + rows + '</div>';
}
function mealToggle(source, meal, checked){
  var ans = source === "friends" ? friendsAns : todayAns;
  ans.meals = ans.meals || {};
  ans.meals[meal] = ans.meals[meal] || {};
  ans.meals[meal].on = !!checked;
  if(source === "friends") renderFriends(); else renderToday();
}
function mealCuisine(source, meal, val){
  var ans = source === "friends" ? friendsAns : todayAns;
  ans.meals = ans.meals || {};
  ans.meals[meal] = ans.meals[meal] || {};
  ans.meals[meal].cuisine = val || "any";
  if(source === "friends") renderFriends(); else renderToday();
}
/* Meals for a saved outing: checked meals only (defaults when the user
   answered nothing). The place is the outing's top pick. */
function buildOutingMeals(ans, placeId, source){
  var sel = outingMealSel(ans || {});
  var data = restaurantsData();
  var used = {}; /* restaurants already served by an earlier meal of this outing */
  /* A0: also the restaurants served in recent outings for these answers
     (same module history as the card above), so a saved outing's meals
     differ from the last ones. */
  if(source){
    try{
      var exclMeals = varietyRecentMeals(varietyUserId(),
        source === "friends" ? friendsOutingKey(ans) : todayOutingKey(ans), 3);
      exclMeals.forEach(function(k){ used[k] = true; });
    }catch(e){}
  }
  return MEAL_ORDER.filter(function(m){ return sel[m].on; }).map(function(m){
    var p = placeId ? mealPickVariedUsed(placeId, sel[m].cuisine, used) : null;
    var rec = p && p.best ? p.best : null;
    return { meal: m, placeId: placeId, cuisine: sel[m].cuisine,
      restaurant: rec ? mealRestaurantRec(rec) : null, loading: !data };
  });
}
function fillSavedOutingMeals(tr, ans, placeId){
  mealsAfterLoad(function(loaded){
    if(!loaded || !tr.days || !tr.days[0]) return;
    tr.days[0].meals = buildOutingMeals(ans, placeId, tr.source);
    persistTripMeals(tr);
  });
}
/* ---------- multi-day builder trips: meals per day ---------- */
function builderMealSlots(daysCount){ return daysCount >= 2 ? ["breakfast", "lunch", "dinner"] : ["lunch"]; }
function builderDayMealAnchors(dayList){
  var n = (dayList || []).length;
  if(!n) return { breakfast: null, lunch: null, dinner: null };
  return { breakfast: dayList[0], lunch: dayList[Math.floor(n / 2)], dinner: dayList[n - 1] };
}
/* Day meals for a built trip: breakfast -> nearest restaurant to the
   day's first stop, lunch -> midday stop, dinner -> last stop; filtered
   by the trip's cuisinePref. buildTrip stays synchronous, so this runs
   AFTER the build (tripFromBuilder / buildAutoTripRender) on whatever
   data is loaded; while loading, restaurant is null + loading:true. */
function buildBuilderMeals(res){
  var data = restaurantsData();
  var slots = builderMealSlots(res.days);
  var used = {}; /* restaurants already served anywhere in this trip:
    day 1 breakfast, lunch, dinner, day 2 breakfast, ... — no repeat
    while an alternative exists at the anchor's place. A0: the shared
    variety module also seeds `used` with the restaurants this user was
    served in recent plans for these inputs (res._mealExclude, set by
    the generator), so a new plan picks different restaurants. */
  (res._mealExclude || []).forEach(function(k){ if(k) used[k] = true; });
  var out = (res.dayLists || []).map(function(list){
    var anchors = builderDayMealAnchors(list);
    return slots.map(function(meal){
      var pid = anchors[meal] || null;
      var p = pid ? mealPickVariedUsed(pid, res.cuisinePref || "any", used) : null;
      var rec = p && p.best ? p.best : null;
      return { meal: meal, placeId: pid, cuisine: res.cuisinePref || "any",
        restaurant: rec ? mealRestaurantRec(rec) : null, loading: !data };
    });
  });
  return out;
}
/* Meal restaurant keys served by a meals array (for the module history).
   Derived from the served records — never from the builder's `used`
   set, which was seeded with the excluded keys. Pure: does not mutate
   its input (buildTrip results must stay byte-identical for the same
   inputs + seed, even after tripFromBuilder runs). */
function mealKeysOf(meals){
  const out = [];
  (meals || []).forEach(function(day){
    (day || []).forEach(function(mr){
      if(mr && mr.restaurant){
        const k = mealRestKey(mr.restaurant);
        if(k && out.indexOf(k) < 0) out.push(k);
      }
    });
  });
  return out;
}
function attachTripMeals(tr, res){
  var byDay = buildBuilderMeals(res);
  (tr.days || []).forEach(function(d, i){ d.meals = byDay[i] || []; });
  tr.cuisinePref = res.cuisinePref || "any";
  return tr;
}
function persistTripMeals(tr){
  var trips = getTrips();
  var i = trips.findIndex(function(x){ return x.id === tr.id; });
  if(i >= 0){ trips[i] = tr; saveTrips(trips); }
}
/* Fill a SAVED builder trip's meals once the dataset arrives (the trip
   itself was never blocked on the load). */
function fillSavedTripMeals(tr, res){
  mealsAfterLoad(function(loaded){
    if(!loaded) return;
    attachTripMeals(tr, res);
    persistTripMeals(tr);
  });
}
/* Meals rows inside one day of the builder RESULT preview. When the data
   is loaded the rows compute synchronously; while it loads, the honest
   loading line shows and buildAutoTripRender re-renders when it lands
   (or gives up, showing the no-restaurant note). */
function builderMealsRowHTML(res, di){
  var data = restaurantsData();
  var meals = (res._meals && res._meals[di]) || (data ? buildBuilderMeals(res)[di] : null);
  if(!meals){
    if(typeof loadUpdate2Data === "function" && !_mealsGaveUp)
      return '<div class="ml-row"><span class="muted small">⏳ ' + esc(t("mlLoading")) + '</span></div>';
    return '<div class="ml-row"><span class="muted small">' + esc(t("mlNoRestaurant")) + '</span></div>';
  }
  return meals.map(function(mr){ return mealRowHTML(mr, {}); }).join("");
}
/* ---------- day view: meals inside the day ---------- */
/* Derive a day's meals from its stops (builder rules). Used for legacy
   trips saved before meals existed, and to refresh stale loading meals. */
function deriveDayMeals(tr, dayNum){
  var d = tr.days && tr.days[dayNum - 1];
  if(!d) return [];
  var ids = (d.stops || []).map(function(s){ return s.placeId; });
  var slots = builderMealSlots(tr.days.length);
  var anchors = builderDayMealAnchors(ids);
  var data = restaurantsData();
  var used = {}; /* no repeat across this day's meals while an alternative exists */
  return slots.map(function(meal){
    var pid = anchors[meal] || null;
    var p = pid ? mealPickVariedUsed(pid, tr.cuisinePref || "any", used) : null;
    var rec = p && p.best ? p.best : null;
    return { meal: meal, placeId: pid, cuisine: tr.cuisinePref || "any",
      restaurant: rec ? mealRestaurantRec(rec) : null, loading: !data };
  });
}
function dayMealsFor(tr, dayNum){
  var d = tr.days && tr.days[dayNum - 1];
  if(!d) return [];
  if(d.meals) return d.meals;
  /* Legacy trips saved before meals: derive read-only (never saved here)
     from the day's stops, same rules as the builder. */
  return deriveDayMeals(tr, dayNum);
}
/* Re-pick every still-loading meal of a saved day from its stored
   placeId + cuisine filter (used when the dataset arrives after the
   trip was saved). Returns true when anything changed. */
function refreshDayMeals(tr, dayNum){
  var d = tr.days && tr.days[dayNum - 1];
  if(!d || !d.meals || !d.meals.some(function(m){ return m.loading; })) return false;
  var data = restaurantsData();
  var used = {}; /* restaurants the day's settled meals already use */
  d.meals.forEach(function(mr){ if(!mr.loading && mr.restaurant) mealRestMarkUsed(used, mr.restaurant); });
  d.meals.forEach(function(mr){
    if(!mr.loading) return;
    var p = mr.placeId ? mealPickVariedUsed(mr.placeId, mr.cuisine || "any", used) : null;
    mr.restaurant = p && p.best ? mealRestaurantRec(p.best) : null;
    mr.loading = !data;
  });
  persistTripMeals(tr);
  return true;
}
function dayMealsHTML(tr, dayNum){
  var meals = dayMealsFor(tr, dayNum);
  if(!meals || !meals.length) return "";
  if(meals.some(function(m){ return m.loading; }) || !restaurantsData()){
    /* Also refresh when the dataset has not landed yet even though the
       stored meals are settled (e.g. a shared trip opened in a fresh
       browser: the cuisine selects render with only "any" and cuisine
       labels fall back to raw ids until restaurants.js arrives). The
       re-render makes the reopened day view identical to the creator's. */
    mealsAfterLoad(function(){
      refreshDayMeals(tr, dayNum);
      var h = String(location.hash || "");
      if(h.indexOf("#/trip/" + tr.id + "/day/" + dayNum) === 0) renderTripDay(tr.id, dayNum);
    });
  }
  return '<div class="ml-day"><h3>🍽️ ' + esc(t("mlTitle")) + '</h3>'
    + meals.map(function(mr){ return mealRowHTML(mr, { tripId: tr.id, dayNum: dayNum }); }).join("") + '</div>';
}
/* Seam: change one meal's cuisine on a saved day (re-picks the nearest
   restaurant with that cuisine; nearest overall + note when none). */
function setMealCuisine(tripId, dayNum, meal, cuisineId){
  var trips = getTrips();
  var tr = null;
  trips.forEach(function(x){ if(x.id === tripId) tr = x; });
  if(!tr) return false;
  var d = tr.days[dayNum - 1];
  if(!d) return false;
  if(!d.meals) d.meals = dayMealsFor(tr, dayNum);
  var mr = null;
  d.meals.forEach(function(x){ if(x.meal === meal) mr = x; });
  if(!mr) return false;
  /* Skip restaurants the day's OTHER meals already use (a repeat only
     when no alternative exists at this meal's place). */
  var used = {};
  d.meals.forEach(function(x){ if(x.meal !== meal && x.restaurant) mealRestMarkUsed(used, x.restaurant); });
  var p = mr.placeId ? mealPickVaried(mr.placeId, cuisineId || "any", used) : null;
  mr.cuisine = cuisineId || "any";
  mr.restaurant = p && p.best ? mealRestaurantRec(p.best) : null;
  mr.loading = !restaurantsData();
  saveTrips(trips);
  renderTripDay(tripId, dayNum);
  return true;
}

/* ---------- "عايز أخرج النهارده" — today outing (2026-11-28) ----------
   Rule-based over the site's own data. ZERO cost: no paid API, no keys,
   no external calls. 3 questions: people -> per-person ticket budget ->
   governorate + time available. Cost uses the REAL ticket price from the
   data only (priceEg, else priceForeign); unknown price -> "غير مؤكد",
   never invented. Directions: directionsBtn() returns "" when lat/lng
   is null (audit rule). Nearby: servicesNear() — verified coords only,
   <=10 km, real computed distances. Duration parsing takes the LONGEST
   value in a range ("2 – 3 ساعات" -> 3h, "ساعة إلى ساعتين" -> 2h,
   "نصف يوم" -> 4h, "ساعة ونصف" -> 1.5h) so a suggestion never
   overruns the time the user picked. */
var todayAns = {step:0, people:"2", peopleN:2, peopleRange:false, budgetCap:Infinity, gov:"", timeH:12};
function todayPriceOf(p){ return p.priceEg!=null ? p.priceEg : (p.priceForeign!=null ? p.priceForeign : null); }
function todayParseHours(str){
  var s = String(str||"").replace(/[٠-٩]/g, function(d){ return "٠١٢٣٤٥٦٧٨٩".indexOf(d); });
  var unitH = {"ساعة":1,"ساعات":1,"دقيقة":1/60,"دقائق":1/60,"يوم":8,"أيام":8,"أسبوع":56,"أسابيع":56};
  var best = null;
  function cand(h){ if(h!=null && (best==null || h>best)) best = h; }
  var re = /(\d+(?:[.,]\d+)?)\s*(?:–|-|—|إلى)?\s*(ساعة|ساعات|دقيقة|دقائق|يوم|أيام|أسبوع|أسابيع)/g, m;
  while((m = re.exec(s)) !== null) cand(parseFloat(m[1].replace(",",".")) * unitH[m[2]]);
  if(/ساعة ونصف/.test(s)) cand(1.5);
  if(/ساعتين|ساعتان/.test(s)) cand(2);
  if(/يومين|يومان/.test(s)) cand(16);
  if(/ليلتان|ليلتين/.test(s)) cand(16);
  else if(/ليلة/.test(s)) cand(8);
  if(/أسبوعين/.test(s)) cand(112);
  if(/مساء/.test(s)) cand(4);
  if(/نصف يوم/.test(s)) cand(4);
  else if(/يوم|أيام/.test(s)) cand(8);
  if(/نصف ساعة/.test(s)) cand(0.5);
  else if(/ساعة|ساعات/.test(s)) cand(1);
  if(/دقيقة|دقائق/.test(s)) cand(1/60);
  if(/أسبوع|أسابيع/.test(s)) cand(56);
  return best;
}
function todayScore(p, a, oc){
  oc = oc || outingConfig().today;
  var w = oc.weights, s = 0, price = todayPriceOf(p), durH = todayParseHours(L(p.duration));
  if(a.gov && (p.gov.ar===a.gov || L(p.gov)===a.gov)) s += w.govBonus;
  var r = avgRating(p); if(r!=null) s += r;
  if(p.featured) s += w.featured;
  if(price!=null){ s += w.priceKnown; if(price<=a.budgetCap) s += w.priceFits; }
  if(durH!=null && durH<=a.timeH) s += w.durationFits;
  return s;
}
function todayWhy(p, a){
  var parts = [], price = todayPriceOf(p), durH = todayParseHours(L(p.duration));
  var r = avgRating(p);
  if(a.gov && (p.gov.ar===a.gov || L(p.gov)===a.gov)) parts.push(t("tdWhyGov").replace("{gov}", esc(L(p.gov))));
  if(r!=null && r>=4) parts.push(t("tdWhyRating").replace("{r}", String(r)));
  if(price!=null){
    if(price===0) parts.push(t("tdWhyFree"));
    else if(price<=a.budgetCap) parts.push(t("tdWhyPrice").replace("{p}", fmt(price)));
  }
  if(durH!=null && durH<=a.timeH && L(p.duration)) parts.push(t("tdWhyDuration").replace("{d}", esc(L(p.duration))));
  if(p.featured) parts.push(t("tdWhyFeatured"));
  if(!parts.length) parts.push(t("tdWhyTop"));
  return parts.slice(0,3).join(" • ");
}
function todayViewFor(p, a){
  var near = servicesNear(p).slice(0,3);
  return {place:p, price:todayPriceOf(p), duration:L(p.duration)||"", why:todayWhy(p,a),
    nearby: near.map(function(s){ return {id:s.id, name:L(s.name), type:s.type, dist:s._distKm}; }),
    hasCoords: (p.lat!=null && p.lng!=null)};
}
/* A0: the outing's input-set key for the shared variety history
   (answers only — the scope is embedded in the key). */
function todayOutingKey(a){
  a = a || todayAns;
  return varietyHistoryKey("outing-today", [
    a.people || "2",
    (a.budgetCap == null || a.budgetCap === Infinity) ? "any" : a.budgetCap,
    a.gov || "", (a.timeH == null ? 12 : a.timeH)]);
}
function friendsOutingKey(a){
  a = a || friendsAns;
  return varietyHistoryKey("outing-friends", [
    a.group || "2",
    (a.budgetCap == null || a.budgetCap === Infinity) ? "any" : a.budgetCap,
    (a.interests || []).slice().sort().join(","),
    a.gov || "", (a.timeH == null ? 12 : a.timeH)]);
}
/* The result currently on screen for these answers (cached, so a
   re-render, a meal toggle, or the save never re-rolls the picks: the
   user saves exactly what they saw). A new result is generated only
   when the answers change or the cache is cleared (A5's "create again"
   button clears it). */
function todayCurrentResult(){
  if(todayAns._res && todayAns._resKey === todayOutingKey(todayAns)) return todayAns._res;
  const r = todayGenerate(todayAns);
  todayAns._res = r; todayAns._resKey = todayOutingKey(todayAns);
  return r;
}
function friendsCurrentResult(){
  if(friendsAns._res && friendsAns._resKey === friendsOutingKey(friendsAns)) return friendsAns._res;
  const r = friendsGenerate(friendsAns);
  friendsAns._res = r; friendsAns._resKey = friendsOutingKey(friendsAns);
  return r;
}
function todayGenerate(ans){
  var a = {people: ans.people||"2", peopleN: ans.peopleN||2, peopleRange: !!ans.peopleRange,
    budgetCap: (ans.budgetCap==null ? Infinity : ans.budgetCap), gov: ans.gov||"",
    timeH: (ans.timeH==null ? 12 : ans.timeH)};
  function passes(p){
    var price = todayPriceOf(p);
    if(price!=null && price > a.budgetCap) return false;
    var durH = todayParseHours(L(p.duration));
    if(durH!=null && durH > a.timeH) return false;
    return true;
  }
  var oc = outingConfig().today;
  var cand = places.filter(passes), relaxedGov = false;
  if(a.gov){
    var inGov = cand.filter(function(p){ return p.gov.ar===a.gov || L(p.gov)===a.gov; });
    if(inGov.length >= oc.minGovCandidates) cand = inGov; else relaxedGov = true;
  }
  /* A0: NO fixed top-3 sort any more. The score (governorate bonus,
     rating, featured, price, duration fit) is the WEIGHT of a seeded
     weighted pick from the shared variety module, and the per-user
     history excludes the places shown in the last N results for these
     answers. Same answers, new press -> a different 3 places. */
  var uid = varietyUserId();
  var key = todayOutingKey(a);
  var seed = uid + "#outing-today#" + varietyNextCounter(uid, "outing-today");
  var scored = cand.map(function(p){ return {p:p, s:todayScore(p,a,oc)}; });
  if(!scored.length) return {picks:[], alt:null, relaxedGov:relaxedGov, ans:a, exhausted:false, seed:seed};
  var poolIds = scored.map(function(x){ return x.p.id; });
  var needed = 4; /* 3 picks + the "بديل تاني" alternative */
  var weightOf = function(x){ return 1 + Math.max(0, x.s); };
  function drawFrom(list, rng){
    var picked = varietyWeightedPick(list.map(function(x){ return {item:x.p, weight:weightOf(x)}; }), 3, rng);
    var rest = list.filter(function(x){ return picked.indexOf(x.p) < 0; });
    var alt = null;
    if(rest.length){
      var diffCat = picked.length ? rest.filter(function(x){ return x.p.cat !== picked[0].cat; }) : [];
      var altPool = diffCat.length ? diffCat : rest;
      alt = varietyWeightedPick(altPool.map(function(x){ return {item:x.p, weight:weightOf(x)}; }), 1, rng)[0] || null;
    }
    return { picked: picked, alt: alt };
  }
  function shownIds(d){ return d.picked.map(function(p){ return p.id; }).concat(d.alt ? [d.alt.id] : []); }
  var rot = varietyExcludeLastN(uid, key, poolIds, needed, []);
  var avail = scored.filter(function(x){ return rot.exclude.indexOf(x.p.id) < 0; });
  var exhausted = false, draw = null;
  if(avail.length >= needed){
    for(var attempt = 0; attempt < BUILDER_MAX_ATTEMPTS; attempt++){
      var d = drawFrom(avail, varietyRng(attempt === 0 ? seed : seed + ":a" + attempt));
      draw = d;
      if(!varietyHasSet(uid, key, shownIds(d))) break;
    }
    if(draw && varietyHasSet(uid, key, shownIds(draw))){
      /* 10 re-seeds still repeat an old set: least-recently shown. */
      var excl = varietyLeastRecentExclude(uid, key, poolIds, needed, []);
      var avail2 = scored.filter(function(x){ return excl.indexOf(x.p.id) < 0; });
      draw = drawFrom(avail2.length ? avail2 : scored, varietyRng(seed + ":fb"));
      exhausted = true;
    }
  } else {
    /* Rotation cannot fill a fresh set: least-recently shown. */
    var excl2 = varietyLeastRecentExclude(uid, key, poolIds, needed, []);
    var avail3 = scored.filter(function(x){ return excl2.indexOf(x.p.id) < 0; });
    draw = drawFrom(avail3.length ? avail3 : scored, varietyRng(seed + ":fb"));
    exhausted = true;
  }
  if(!draw) draw = drawFrom(scored, varietyRng(seed + ":fb"));
  var picks = draw.picked.map(function(p){ return todayViewFor(p, a); });
  var alt = draw.alt ? todayViewFor(draw.alt, a) : null;
  varietyRecord(uid, key, shownIds(draw), []);
  return {picks:picks, alt:alt, relaxedGov:relaxedGov, ans:a, exhausted:exhausted, seed:seed};
}
function todayGovList(){
  var seen = {}, out = [];
  places.forEach(function(p){
    if(!p.gov) return;
    var key = p.gov.ar || p.gov.en; if(!key || seen[key]) return;
    seen[key]=1; out.push({ar:p.gov.ar||"", en:p.gov.en||""});
  });
  return out.sort(function(x,y){ return (x.ar||"").localeCompare(y.ar||""); });
}
function todayCostHTML(v, a){
  if(v.price==null) return '<b>'+esc(t("tdCost"))+':</b> '+esc(t("tdCostUnknown"));
  if(v.price===0) return '<b>'+esc(t("tdCost"))+':</b> '+esc(t("free"));
  var pp = fmt(v.price)+" "+t("egp")+" "+t("perPerson");
  var tot = (a.peopleRange ? "≈ " : "") + fmt(v.price * a.peopleN) + " " + t("egp");
  return '<b>'+esc(t("tdCost"))+':</b> '+esc(pp)+' • '+esc(t("tdTotal"))+': '+esc(tot);
}
function todayNearbyHTML(v){
  if(!v.nearby.length) return '<p class="muted small">'+esc(t("tdNearbyEmpty"))+'</p>';
  return v.nearby.map(function(s){
    var sv = services.find(function(x){ return x.id===s.id; });
    return '<div class="svc-card"><b>'+esc(s.name)+'</b><div class="muted small">'+esc(svcTypeLabel(s.type))+' • 📍 '+esc(fmtDistKm(s.dist))+'</div>'
      + '<div style="margin-top:6px">'+(sv ? directionsBtn(sv,"btn-sm")+callBtn(sv) : "")+'</div></div>';
  }).join("");
}
function todayCardHTML(v, a, label){
  var p = v.place;
  return '<article class="td-card">'
    + coverHTML(p,"place-cover")
    + '<div class="td-body"><span class="td-rank">'+esc(label)+'</span>'
    + '<h3><a href="#/place/'+p.id+'">'+esc(placeText(p,"name"))+'</a></h3>'
    + '<div class="place-meta"><span>📍 '+esc(L(p.city))+' • '+esc(L(p.gov))+'</span>'
    + (avgRating(p)!=null ? '<span class="stars">'+stars(avgRating(p))+' '+avgRating(p)+'</span>' : "")
    + '</div>'
    + '<div class="td-why">💡 <b>'+esc(t("tdWhy"))+'</b> '+v.why+'</div>'
    + '<div class="td-lines"><div>'+todayCostHTML(v,a)+'</div>'
    + '<div><b>'+esc(t("duration"))+':</b> '+(v.duration ? esc(v.duration) : esc(t("tdDurationUnknown")))+'</div></div>'
    + '<div class="place-actions">'+directionsBtn(p)+'<a class="btn btn-teal" href="#/place/'+p.id+'">'+esc(t("details"))+'</a></div>'
    + '<h4>📍 '+esc(t("tdNearby"))+'</h4>'+todayNearbyHTML(v)
    + '</div></article>';
}
function todayStepHTML(){
  var s = todayAns.step;
  var stepTag = '<p class="muted small">'+esc(t("tdStep").replace("{n}", String(Math.min(s+1,3))))+'</p>';
  var back = s>0
    ? '<button class="btn btn-ghost" type="button" onclick="MG.todayBack()">'+esc(t("back"))+'</button>'
    : '<a class="btn btn-ghost" href="#/home">'+esc(t("home"))+'</a>';
  var html = '<div class="wrap"><section class="section">'+stepTag;
  if(s===0){
    html += '<h2>🎯 '+esc(outingText("today","bannerTitle","tdTitle"))+'</h2><p class="muted">'+esc(outingText("today","bannerSub","tdSub"))+'</p><h3>'+esc(outingText("today","qPeople","tdQPeople"))+'</h3><div class="td-opts">'
      + [["1", t("tdP1")], ["2", t("tdP2")], ["35", t("tdP35")], ["6", t("tdP6")]].map(function(o){
          return '<button type="button" class="td-opt'+(todayAns.people===o[0]?" on":"")+'" onclick="MG.todaySet(\'people\',\''+o[0]+'\')">'+esc(o[1])+'</button>';
        }).join("") + '</div>';
  } else if(s===1){
    html += '<h2>'+esc(outingText("today","qBudget","tdQBudget"))+'</h2><div class="td-opts">'
      + [[0,"tdBudgetFree"],[100,"tdBudget100"],[300,"tdBudget300"],[1000,"tdBudget1000"],["any","tdBudgetAny"]].map(function(o){
          var val = (o[0]==="any") ? "Infinity" : String(o[0]);
          return '<button type="button" class="td-opt'+(String(todayAns.budgetCap)===val?" on":"")+'" onclick="MG.todaySet(\'budgetCap\', '+val+')">'+esc(t(o[1]))+'</button>';
        }).join("") + '</div>';
  } else if(s===2){
    html += '<h2>'+esc(outingText("today","qGov","tdQCity"))+'</h2><div class="panel"><label>'+esc(t("governorate"))+'</label>'
      + '<select id="td-gov" onchange="MG.todayGov(this.value)"><option value="">'+esc(t("tdAnywhere"))+'</option>'
      + todayGovList().map(function(g){
          return '<option value="'+esc(g.ar)+'"'+(todayAns.gov===g.ar?" selected":"")+'>'+esc(L(g))+'</option>';
        }).join("")
      + '</select><h3 style="margin-top:14px">'+esc(outingText("today","qTime","tdQTime"))+'</h3><div class="td-opts">'
      + [[2,"tdTime2"],[5,"tdTimeHalf"],[12,"tdTimeFull"]].map(function(o){
          return '<button type="button" class="td-opt'+(todayAns.timeH===o[0]?" on":"")+'" onclick="MG.todaySet(\'timeH\', '+o[0]+')">'+esc(t(o[1]))+'</button>';
        }).join("") + '</div>'
      + '<div style="margin-top:14px"><button class="btn btn-teal btn-block" type="button" onclick="MG.todayShow()">'+esc(t("tdShowResults"))+'</button></div></div>';
  }
  html += '<div style="margin-top:14px">'+back+'</div></section></div>';
  return html;
}
function todayResultsHTML(){
  var res = todayCurrentResult();
  var html = '<div class="wrap"><section class="section"><p><a href="#/home">← '+esc(t("home"))+'</a></p>'
    + '<h2>🎯 '+esc(outingText("today","results","tdResults"))+'</h2>'
    + (res.exhausted ? varietyNoteHTML() : '');
  if(!res.picks.length){
    html += '<p class="muted">'+esc(t("tdNoMatch"))+'</p>';
  } else {
    html += res.picks.map(function(v,i){ return todayCardHTML(v, res.ans, "#"+(i+1)); }).join("");
    if(res.alt) html += '<h3 style="margin-top:18px">🔀 '+esc(t("tdAlt"))+'</h3>' + todayCardHTML(res.alt, res.ans, "↪");
    html += outingMealsHTML(res, "today");
  }
  var tdActions = res.picks.length ? outingSaveBtnHTML(res, "today") + '<button class="btn btn-teal" type="button" onclick="MG.todayAgain()">🔀 '+esc(t("tdAgain"))+'</button> ' : "";
  html += '<div style="margin-top:16px">'+tdActions+'<button class="btn btn-ghost" type="button" onclick="MG.todayRestart()">↺ '+esc(t("tdRestart"))+'</button></div></section></div>';
  return html;
}
function renderToday(){
  if(todayAns.step>=3){ $("#view").innerHTML = todayResultsHTML(); }
  else { $("#view").innerHTML = todayStepHTML(); }
  try{ window.scrollTo(0,0); }catch(e){}
}
function todayGo(){
  todayAns = {step:0, people:"2", peopleN:2, peopleRange:false, budgetCap:Infinity, gov:"", timeH:12};
  location.hash = "#/today";
  renderToday();
}
function todaySet(field, value){
  if(field==="people"){
    todayAns.people = value;
    todayAns.peopleN = value==="1"?1 : value==="2"?2 : value==="35"?4 : 6;
    todayAns.peopleRange = (value==="35" || value==="6");
    todayAns.step = 1;
  } else if(field==="budgetCap"){
    todayAns.budgetCap = value;
    todayAns.step = 2;
  } else if(field==="timeH"){
    todayAns.timeH = value;
    todayAns.step = 3;
  }
  renderToday();
}
function todayGov(v){ todayAns.gov = v||""; }
function todayShow(){ todayAns.step = 3; renderToday(); }
function todayBack(){ if(todayAns.step>0){ todayAns.step--; renderToday(); } else { location.hash = "#/home"; } }
function todayRestart(){
  todayAns = {step:0, people:"2", peopleN:2, peopleRange:false, budgetCap:Infinity, gov:"", timeH:12};
  renderToday();
}
/* [Item 2 — short-outing create-again] Same inputs, a DIFFERENT 3 places:
   clear only the cached result (the answers stay), so the next render
   generates anew through the shared variety module (counter advances,
   history checked, exhausted note when the pool is out). Restart above
   is unchanged: it starts the questions over from step 0. */
function todayAgain(){
  todayAns._res = null; todayAns._resKey = null;
  renderToday();
}

/* ---------- "عايز أخرج مع صحابي" — friends outing (2026-11-28) ----------
   Same rule-based engine as the today flow, over the site's own data.
   ZERO cost, no paid API, no keys, no external calls. 3 questions:
   group size -> SHARED ticket budget (whole group) -> interests
   (multi-select, read dynamically from categories) + governorate + time.
   Cost: REAL ticket price only (priceEg, else priceForeign); unknown price
   -> "غير مؤكد", never invented. Total = price x group size (representative
   count for ranges, shown with ≈). Transport: the place's real `transport`
   field only; shown only when present, never invented. Directions:
   directionsBtn() returns "" when lat/lng is null (audit rule). Nearby:
   servicesNear() — verified coords only, <=10 km, real distances.
   Config (weights / minGovCandidates / texts / options) lives in the shared
   MG_OUTINGS_DEFAULTS + outingConfig() above; admin overrides via
   Firestore mg_settings doc "bot" field `outings.friends`. */
var friendsAns = {step:0, group:"2", groupN:2, groupRange:false, budgetCap:Infinity, interests:[], gov:"", timeH:12};
function friendsPriceOf(p){ return todayPriceOf(p); }
function friendsScore(p, a, oc){
  oc = oc || outingConfig().friends;
  var w = oc.weights, s = 0, price = friendsPriceOf(p), durH = todayParseHours(L(p.duration));
  if(a.gov && (p.gov.ar===a.gov || L(p.gov)===a.gov)) s += w.govBonus;
  if(a.interests && a.interests.length && a.interests.indexOf(p.cat)>=0) s += w.interestBonus;
  var r = avgRating(p); if(r!=null) s += r;
  if(p.featured) s += w.featured;
  if(price!=null){ s += w.priceKnown; if(price * a.groupN <= a.budgetCap) s += w.priceFits; }
  if(durH!=null && durH<=a.timeH) s += w.durationFits;
  return s;
}
function friendsWhy(p, a, oc){
  oc = oc || outingConfig().friends;
  var parts = [], price = friendsPriceOf(p), durH = todayParseHours(L(p.duration));
  var r = avgRating(p);
  if(a.gov && (p.gov.ar===a.gov || L(p.gov)===a.gov)) parts.push(t("tdWhyGov").replace("{gov}", esc(L(p.gov))));
  if(a.interests && a.interests.length && a.interests.indexOf(p.cat)>=0){
    var c = categories.find(function(x){ return x.id===p.cat; });
    if(c) parts.push(t("foWhyInterest").replace("{cat}", esc(L(c.name))));
  }
  if(r!=null && r>=4) parts.push(t("tdWhyRating").replace("{r}", String(r)));
  if(price!=null){
    if(price===0) parts.push(t("tdWhyFree"));
    else if(price * a.groupN <= a.budgetCap) parts.push(t("foWhyPrice").replace("{p}", fmt(price)));
  }
  if(durH!=null && durH<=a.timeH && L(p.duration)) parts.push(t("tdWhyDuration").replace("{d}", esc(L(p.duration))));
  if(p.featured) parts.push(t("tdWhyFeatured"));
  if(!parts.length) parts.push(t("tdWhyTop"));
  return parts.slice(0,3).join(" • ");
}
function friendsViewFor(p, a){
  var near = servicesNear(p).slice(0,3);
  return {place:p, price:friendsPriceOf(p), duration:L(p.duration)||"", why:friendsWhy(p,a),
    transport:L(p.transport)||"",
    nearby: near.map(function(s){ return {id:s.id, name:L(s.name), type:s.type, dist:s._distKm}; }),
    hasCoords: (p.lat!=null && p.lng!=null)};
}
function friendsGenerate(ans){
  var oc = outingConfig().friends;
  var a = {group: ans.group||"2", groupN: ans.groupN||2, groupRange: !!ans.groupRange,
    budgetCap: (ans.budgetCap==null ? Infinity : ans.budgetCap),
    interests: (ans.interests||[]).slice(), gov: ans.gov||"",
    timeH: (ans.timeH==null ? 12 : ans.timeH)};
  /* A shared link carries the picks (p/a params, decoded by
     friendsFromQuery into ans._shared): reopening it renders the
     EXACT picks that were shared — no counter increment, no history
     record, no re-roll. A shared outing is a saved outcome, like a
     shared trip. */
  if(ans._shared && ans._shared.picks && ans._shared.picks.length){
    var sp = ans._shared.picks.map(function(id){ return getPlace(id); }).filter(Boolean);
    var sa = ans._shared.alt ? getPlace(ans._shared.alt) : null;
    if(sp.length){
      return { picks: sp.map(function(p){ return friendsViewFor(p, a); }),
        alt: sa ? friendsViewFor(sa, a) : null,
        relaxedGov: !!ans._shared.relaxedGov, ans: a, exhausted: false,
        seed: ans._shared.seed || "" };
    }
  }
  function passes(p){
    if(a.interests.length && a.interests.indexOf(p.cat)<0) return false;
    var price = friendsPriceOf(p);
    if(price!=null && price * a.groupN > a.budgetCap) return false;
    var durH = todayParseHours(L(p.duration));
    if(durH!=null && durH > a.timeH) return false;
    return true;
  }
  var cand = places.filter(passes), relaxedGov = false;
  if(a.gov){
    var inGov = cand.filter(function(p){ return p.gov.ar===a.gov || L(p.gov)===a.gov; });
    if(inGov.length >= oc.minGovCandidates) cand = inGov; else relaxedGov = true;
  }
  /* A0: same as today — no fixed top-3 sort. The score is the WEIGHT
     of a seeded weighted pick, and the per-user history excludes the
     places shown in the last N results for these answers. */
  var uid = varietyUserId();
  var key = friendsOutingKey(a);
  var seed = uid + "#outing-friends#" + varietyNextCounter(uid, "outing-friends");
  var scored = cand.map(function(p){ return {p:p, s:friendsScore(p,a,oc)}; });
  if(!scored.length) return {picks:[], alt:null, relaxedGov:relaxedGov, ans:a, exhausted:false, seed:seed};
  var poolIds = scored.map(function(x){ return x.p.id; });
  var needed = 4; /* 3 picks + the "بديل تاني" alternative */
  var weightOf = function(x){ return 1 + Math.max(0, x.s); };
  function drawFrom(list, rng){
    var picked = varietyWeightedPick(list.map(function(x){ return {item:x.p, weight:weightOf(x)}; }), 3, rng);
    var rest = list.filter(function(x){ return picked.indexOf(x.p) < 0; });
    var alt = null;
    if(rest.length){
      var diffCat = picked.length ? rest.filter(function(x){ return x.p.cat !== picked[0].cat; }) : [];
      var altPool = diffCat.length ? diffCat : rest;
      alt = varietyWeightedPick(altPool.map(function(x){ return {item:x.p, weight:weightOf(x)}; }), 1, rng)[0] || null;
    }
    return { picked: picked, alt: alt };
  }
  function shownIds(d){ return d.picked.map(function(p){ return p.id; }).concat(d.alt ? [d.alt.id] : []); }
  var rot = varietyExcludeLastN(uid, key, poolIds, needed, []);
  var avail = scored.filter(function(x){ return rot.exclude.indexOf(x.p.id) < 0; });
  var exhausted = false, draw = null;
  if(avail.length >= needed){
    for(var attempt = 0; attempt < BUILDER_MAX_ATTEMPTS; attempt++){
      var d = drawFrom(avail, varietyRng(attempt === 0 ? seed : seed + ":a" + attempt));
      draw = d;
      if(!varietyHasSet(uid, key, shownIds(d))) break;
    }
    if(draw && varietyHasSet(uid, key, shownIds(draw))){
      var excl = varietyLeastRecentExclude(uid, key, poolIds, needed, []);
      var avail2 = scored.filter(function(x){ return excl.indexOf(x.p.id) < 0; });
      draw = drawFrom(avail2.length ? avail2 : scored, varietyRng(seed + ":fb"));
      exhausted = true;
    }
  } else {
    var excl2 = varietyLeastRecentExclude(uid, key, poolIds, needed, []);
    var avail3 = scored.filter(function(x){ return excl2.indexOf(x.p.id) < 0; });
    draw = drawFrom(avail3.length ? avail3 : scored, varietyRng(seed + ":fb"));
    exhausted = true;
  }
  if(!draw) draw = drawFrom(scored, varietyRng(seed + ":fb"));
  var picks = draw.picked.map(function(p){ return friendsViewFor(p, a); });
  var alt = draw.alt ? friendsViewFor(draw.alt, a) : null;
  varietyRecord(uid, key, shownIds(draw), []);
  return {picks:picks, alt:alt, relaxedGov:relaxedGov, ans:a, exhausted:exhausted, seed:seed};
}
function friendsCostHTML(v, a){
  if(v.price==null) return '<b>'+esc(t("tdCost"))+':</b> '+esc(t("tdCostUnknown"));
  if(v.price===0) return '<b>'+esc(t("tdCost"))+':</b> '+esc(t("free"));
  var pp = fmt(v.price)+" "+t("egp")+" "+esc(t("foPerPerson"));
  var tot = (a.groupRange ? "≈ " : "") + fmt(v.price * a.groupN) + " " + t("egp");
  return '<b>'+esc(t("tdCost"))+':</b> '+esc(pp)+' • '+esc(t("tdTotal"))+': '+esc(tot);
}
function friendsCardHTML(v, a, label){
  var p = v.place;
  return '<article class="td-card">'
    + coverHTML(p,"place-cover")
    + '<div class="td-body"><span class="td-rank">'+esc(label)+'</span>'
    + '<h3><a href="#/place/'+p.id+'">'+esc(placeText(p,"name"))+'</a></h3>'
    + '<div class="place-meta"><span>📍 '+esc(L(p.city))+' • '+esc(L(p.gov))+'</span>'
    + (avgRating(p)!=null ? '<span class="stars">'+stars(avgRating(p))+' '+avgRating(p)+'</span>' : "")
    + '</div>'
    + '<div class="td-why">💡 <b>'+esc(t("tdWhy"))+'</b> '+v.why+'</div>'
    + '<div class="td-lines"><div>'+friendsCostHTML(v,a)+'</div>'
    + '<div><b>'+esc(t("duration"))+':</b> '+(v.duration ? esc(v.duration) : esc(t("tdDurationUnknown")))+'</div>'
    + (v.transport ? '<div><b>🚌 '+esc(t("foTransport"))+':</b> '+esc(v.transport)+'</div>' : '')
    + '</div>'
    + '<div class="place-actions">'+directionsBtn(p)+'<a class="btn btn-teal" href="#/place/'+p.id+'">'+esc(t("details"))+'</a></div>'
    + '<h4>📍 '+esc(t("tdNearby"))+'</h4>'+todayNearbyHTML(v)
    + '</div></article>';
}
function friendsStepHTML(){
  var s = friendsAns.step;
  var stepTag = '<p class="muted small">'+esc(t("tdStep").replace("{n}", String(Math.min(s+1,3))))+'</p>';
  var back = s>0
    ? '<button class="btn btn-ghost" type="button" onclick="MG.friendsBack()">'+esc(t("back"))+'</button>'
    : '<a class="btn btn-ghost" href="#/home">'+esc(t("home"))+'</a>';
  var html = '<div class="wrap"><section class="section">'+stepTag;
  if(s===0){
    html += '<h2>👥 '+esc(outingText("friends","bannerTitle","foTitle"))+'</h2><p class="muted">'+esc(outingText("friends","bannerSub","foSub"))+'</p><h3>'+esc(outingText("friends","qGroup","foQGroup"))+'</h3><div class="td-opts">'
      + [["2", "foG2"], ["35", "foG35"], ["610", "foG610"], ["10", "foG10"]].map(function(o){
          return '<button type="button" class="td-opt'+(friendsAns.group===o[0]?" on":"")+'" onclick="MG.friendsSet(\'group\',\''+o[0]+'\')">'+esc(t(o[1]))+'</button>';
        }).join("") + '</div>';
  } else if(s===1){
    html += '<h2>'+esc(outingText("friends","qBudget","foQBudget"))+'</h2><div class="td-opts">'
      + [[0,"foBudgetFree"],[500,"foBudget500"],[1500,"foBudget1500"],[5000,"foBudget5000"],["any","foBudgetAny"]].map(function(o){
          var val = (o[0]==="any") ? "Infinity" : String(o[0]);
          return '<button type="button" class="td-opt'+(String(friendsAns.budgetCap)===val?" on":"")+'" onclick="MG.friendsSet(\'budgetCap\', '+val+')">'+esc(t(o[1]))+'</button>';
        }).join("") + '</div>';
  } else if(s===2){
    html += '<h2>'+esc(outingText("friends","qInterests","foQInterests"))+'</h2><div class="td-opts">'
      + categories.map(function(c){
          var on = friendsAns.interests.indexOf(c.id)>=0;
          return '<button type="button" class="td-opt'+(on?" on":"")+'" onclick="MG.friendsToggleInterest(\''+c.id+'\')">'+esc(c.icon||"")+' '+esc(L(c.name))+'</button>';
        }).join("")
      + '<button type="button" class="td-opt'+(friendsAns.interests.length===0?" on":"")+'" onclick="MG.friendsToggleInterest(\'\')">'+esc(t("foInterestsAll"))+'</button>'
      + '</div><div class="panel" style="margin-top:14px"><label>'+esc(t("governorate"))+'</label>'
      + '<select id="fo-gov" onchange="MG.friendsGov(this.value)"><option value="">'+esc(t("tdAnywhere"))+'</option>'
      + todayGovList().map(function(g){
          return '<option value="'+esc(g.ar)+'"'+(friendsAns.gov===g.ar?" selected":"")+'>'+esc(L(g))+'</option>';
        }).join("")
      + '</select><h3 style="margin-top:14px">'+esc(outingText("friends","qTime","tdQTime"))+'</h3><div class="td-opts">'
      + [[2,"tdTime2"],[5,"tdTimeHalf"],[12,"tdTimeFull"]].map(function(o){
          return '<button type="button" class="td-opt'+(friendsAns.timeH===o[0]?" on":"")+'" onclick="MG.friendsSet(\'timeH\', '+o[0]+')">'+esc(t(o[1]))+'</button>';
        }).join("") + '</div>'
      + '<div style="margin-top:14px"><button class="btn btn-teal btn-block" type="button" onclick="MG.friendsShow()">'+esc(t("tdShowResults"))+'</button></div></div>';
  }
  html += '<div style="margin-top:14px">'+back+'</div></section></div>';
  return html;
}
function friendsResultsHTML(){
  var res = friendsCurrentResult();
  var html = '<div class="wrap"><section class="section"><p><a href="#/home">← '+esc(t("home"))+'</a></p>'
    + '<h2>👥 '+esc(outingText("friends","results","foResults"))+'</h2>'
    + (res.exhausted ? varietyNoteHTML() : '');
  if(!res.picks.length){
    html += '<p class="muted">'+esc(t("foNoMatch"))+'</p>';
  } else {
    html += res.picks.map(function(v,i){ return friendsCardHTML(v, res.ans, "#"+(i+1)); }).join("");
    if(res.alt) html += '<h3 style="margin-top:18px">🔀 '+esc(t("tdAlt"))+'</h3>' + friendsCardHTML(res.alt, res.ans, "↪");
    html += outingMealsHTML(res, "friends");
  }
  var actions = '<button class="btn btn-ghost" type="button" onclick="MG.friendsRestart()">↺ '+esc(t("tdRestart"))+'</button>';
  if(res.picks.length) actions = '<button class="btn" type="button" onclick="MG.friendsShare()">🔗 '+esc(t("shShare"))+'</button> ' + actions;
  if(res.picks.length) actions = outingSaveBtnHTML(res, "friends") + '<button class="btn btn-teal" type="button" onclick="MG.friendsAgain()">🔀 '+esc(t("tdAgain"))+'</button> ' + actions;
  html += '<div style="margin-top:16px">'+actions+'</div><p id="sh-msg" class="muted small" aria-live="polite"></p></section></div>';
  return html;
}
function renderFriends(){
  if(friendsAns.step>=3){ $("#view").innerHTML = friendsResultsHTML(); }
  else { $("#view").innerHTML = friendsStepHTML(); }
  try{ window.scrollTo(0,0); }catch(e){}
}
function friendsGo(){
  friendsAns = {step:0, group:"2", groupN:2, groupRange:false, budgetCap:Infinity, interests:[], gov:"", timeH:12};
  location.hash = "#/friends";
  renderFriends();
}
function friendsSet(field, value){
  friendsAns._shared = null; /* answers changed: shared picks no longer apply */
  if(field==="group"){
    friendsAns.group = value;
    friendsAns.groupN = value==="2"?2 : value==="35"?4 : value==="610"?8 : 12;
    friendsAns.groupRange = (value!=="2");
    friendsAns.step = 1;
  } else if(field==="budgetCap"){
    friendsAns.budgetCap = value;
    friendsAns.step = 2;
  } else if(field==="timeH"){
    friendsAns.timeH = value;
    friendsAns.step = 3;
  }
  renderFriends();
}
function friendsGov(v){ friendsAns.gov = v||""; friendsAns._shared = null; }
function friendsToggleInterest(id){
  friendsAns._shared = null; /* answers changed: shared picks no longer apply */
  if(id===""){ friendsAns.interests = []; }
  else {
    var i = friendsAns.interests.indexOf(id);
    if(i>=0) friendsAns.interests.splice(i,1); else friendsAns.interests.push(id);
  }
  renderFriends();
}
function friendsShow(){ friendsAns.step = 3; renderFriends(); }
function friendsBack(){ if(friendsAns.step>0){ friendsAns.step--; renderFriends(); } else { location.hash = "#/home"; } }
function friendsRestart(){
  friendsAns = {step:0, group:"2", groupN:2, groupRange:false, budgetCap:Infinity, interests:[], gov:"", timeH:12};
  renderFriends();
}
/* [Item 2 — short-outing create-again] Same inputs, a DIFFERENT 3 places:
   clear the cached result AND any shared-link picks (_shared would make
   friendsGenerate return the shared picks verbatim), so the next render
   generates anew through the shared variety module. */
function friendsAgain(){
  friendsAns._res = null; friendsAns._resKey = null; friendsAns._shared = null;
  renderFriends();
}

/* ---------- friends outing: shareable link (sh*) ----------
   URL format: #/friends?g=<group>&b=<budget|any>&i=<cat,cat>&gov=<ar name>&t=<hours>&p=<pick ids>&a=<alt id>&r=1
   g: "2"|"35"|"610"|"10"; b: 0|500|1500|5000|"any"; i: comma-separated
   category ids (validated against categories); gov: Arabic governorate
   name (URL-encoded); t: 2|5|12. p/a: the pick ids + alt id ON SCREEN
   (added by friendsShareURL from the cached current result), so a
   shared link reopens the EXACT outing — like a shared trip; r=1 when
   the governorate filter was relaxed. friendsFromQuery() decodes a shared link
   into friendsAns (step 3 = results) — called from route() only, so the
   interactive question flow is never disturbed. friendsShare() tries
   navigator.share first, then clipboard copy, then a legacy execCommand
   copy, then shows the link for manual copy. Nothing is invented: the
   shared text reuses the same prices/durations the cards show. */
function friendsFromQuery(q){
  q = q || {};
  var has = ("g" in q) || ("b" in q) || ("i" in q) || ("gov" in q) || ("t" in q);
  if(!has) return false;
  var groups = {"2":2, "35":4, "610":8, "10":12};
  if(q.g && groups[q.g]!=null){
    friendsAns.group = q.g; friendsAns.groupN = groups[q.g]; friendsAns.groupRange = (q.g!=="2");
  }
  if(q.b!=null && q.b!==""){
    friendsAns.budgetCap = (q.b==="any") ? Infinity : (+q.b);
    if(!(friendsAns.budgetCap===Infinity || [0,500,1500,5000].indexOf(friendsAns.budgetCap)>=0)) friendsAns.budgetCap = Infinity;
  }
  if(q.i!=null && q.i!==""){
    var known = categories.map(function(c){ return c.id; });
    friendsAns.interests = q.i.split(",").map(function(s){ return s.trim(); }).filter(function(id){ return known.indexOf(id)>=0; });
  }
  if(q.gov!=null && q.gov!=="") friendsAns.gov = q.gov;
  if(q.t!=null && ["2","5","12"].indexOf(q.t)>=0) friendsAns.timeH = +q.t;
  /* Shared picks (p = pick ids, a = alt id, r = relaxed-gov flag):
     a link that carries them reopens the EXACT outing that was
     shared. Unknown ids are dropped; with no valid pick the link
     behaves like an answers-only link (fresh generate). */
  var shared = null;
  if(q.p != null && q.p !== ""){
    var pids = q.p.split(",").map(function(s){ return s.trim(); })
      .filter(function(id){ return id && getPlace(id); });
    if(pids.length){
      shared = { picks: pids, alt: null, relaxedGov: q.r === "1" };
      if(q.a != null && q.a !== "" && getPlace(q.a)) shared.alt = q.a;
    }
  }
  friendsAns._shared = shared;
  friendsAns._res = null; friendsAns._resKey = null;
  friendsAns.step = 3;
  return true;
}
function friendsShareURL(){
  var p = new URLSearchParams();
  p.set("g", friendsAns.group);
  p.set("b", friendsAns.budgetCap===Infinity ? "any" : String(friendsAns.budgetCap));
  if(friendsAns.interests.length) p.set("i", friendsAns.interests.join(","));
  if(friendsAns.gov) p.set("gov", friendsAns.gov);
  p.set("t", String(friendsAns.timeH));
  /* The picks that are on screen (the cached current result): a shared
     link reopens the EXACT outing, like a shared trip. No cached result
     (e.g. the link is built before the results exist) -> answers only. */
  var cur = (friendsAns._res && friendsAns._resKey === friendsOutingKey(friendsAns)) ? friendsAns._res : null;
  if(cur && cur.picks && cur.picks.length){
    p.set("p", cur.picks.map(function(v){ return v.place.id; }).join(","));
    if(cur.alt) p.set("a", cur.alt.place.id);
    if(cur.relaxedGov) p.set("r", "1");
  }
  return location.href.split("#")[0] + "#/friends?" + p.toString();
}
function friendsShareText(res){
  var a = res.ans, lines = [t("shIntro")];
  res.picks.forEach(function(v,i){
    var cost;
    if(v.price==null) cost = t("tdCostUnknown");
    else if(v.price===0) cost = t("free");
    else cost = fmt(v.price)+" "+t("egp")+" "+t("foPerPerson")+" • "+t("tdTotal")+": "+(a.groupRange?"≈ ":"")+fmt(v.price*a.groupN)+" "+t("egp");
    lines.push((i+1)+". "+placeText(v.place,"name")+" — "+cost+(v.duration ? " • "+v.duration : " • "+t("tdDurationUnknown")));
  });
  return lines.join("\n");
}
function friendsShare(){
  /* The share text must describe the picks ON SCREEN (the cached
     current result), not a fresh generate — a direct generate here
     would advance the counter and could describe different picks. */
  var res = friendsCurrentResult();
  if(!res.picks.length) return Promise.resolve(false);
  var url = friendsShareURL(), text = friendsShareText(res);
  var msg = document.getElementById("sh-msg");
  function showCopied(){ if(msg) msg.textContent = t("shCopied"); toast(t("shCopied")); }
  function showManual(){ if(msg) msg.textContent = t("shCopyManual")+" "+url; toast(t("shCopyManual")); }
  function legacyCopy(){
    try{
      var ta = document.createElement("textarea");
      ta.value = url; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      var okc = false;
      try{ okc = document.execCommand("copy"); }catch(e){ okc = false; }
      document.body.removeChild(ta);
      return !!okc;
    }catch(e){ return false; }
  }
  function copyFallback(){
    if(navigator.clipboard && navigator.clipboard.writeText){
      return navigator.clipboard.writeText(url).then(function(){ showCopied(); return true; }, function(){
        if(legacyCopy()){ showCopied(); return true; }
        showManual(); return false;
      });
    }
    if(legacyCopy()){ showCopied(); return Promise.resolve(true); }
    showManual(); return Promise.resolve(false);
  }
  if(navigator.share){
    return navigator.share({title:t("shTitle"), text:text, url:url}).then(function(){ return true; }, function(err){
      if(err && err.name==="AbortError") return false;
      return copyFallback();
    });
  }
  return copyFallback();
}

/* ---------- planner (v1 logic + v1.2 delegation fix) ---------- */
function packingFor(type, cats){
  const P = packing||{};
  const out = [...(P.base?L2(P.base):[])];
  const add = arr=>{ (arr||[]).forEach(x=>{ if(!out.includes(x)) out.push(x); }); };
  if(P[type]) add(L2(P[type]));
  cats.forEach(c=>{ if(P[c]) add(L2(P[c])); });
  return out;
  function L2(o){ return o[lang]||o.en||o.ar||[]; }
}
function renderPlanner(){
  /* [FIX determinism — owner report, Preview 4] Fresh planner session:
     clear leftover picks (persisted tripSel from earlier sessions or
     actions). The picker is an input of THIS session only — the user
     checks places here, visible in the pick list below the form, and
     they seed the build. The bot handoff is the one exception: it sets
     tripSelKeepForBuild before navigating here, and the flag is consumed
     by buildAutoTrip() (not here — one navigation can fire several
     hashchange events, and consuming on open would lose the seeds). */
  if(!tripSelKeepForBuild && tripSel.size){ tripSel.clear(); LS.set("tripSel", []); }
  const govs = todayGovList();
  const govOpts = '<option value="auto">'+esc(t("bdGovAuto"))+'</option>' + govs.map(g=>'<option value="'+esc(g.ar)+'">'+esc(L(g))+'</option>').join("");
  const typeOpts = Object.keys(BUILDER_TYPES).map(id=>'<option value="'+id+'">'+esc(t(BUILDER_TYPES[id].label))+'</option>').join("");
  const compOpts = Object.keys(BUILDER_COMPANIONS).map(id=>'<option value="'+id+'">'+esc(t(BUILDER_COMPANIONS[id].label))+'</option>').join("");
  let html = '<div class="wrap"><section class="section"><h2>🧳 '+t("plannerTitle")+'</h2><p class="muted">'+t("plannerSub")+'</p>'
    /* Automatic builder: ONE form, ONE big Create button. Days / travellers /
       visitor type are read by the builder; the optional picker below feeds
       it the user's own places (they become the trip's first stops). */
    + '<div class="panel"><h3 style="margin-top:0">✨ '+esc(t("bdTitle"))+'</h3><p class="muted">'+esc(t("bdSub"))+'</p><div class="form-grid">'
    + '<div><label>'+t("bdType")+'</label><select id="bd-type" onchange="MG.builderTypeChanged()">'+typeOpts+'</select></div>'
    + '<div><label>'+t("bdCompanions")+'</label><select id="bd-comp" onchange="MG.builderCompanionsChanged()">'+compOpts+'</select></div>'
    + '<div><label>'+t("travelers")+'</label><input id="pl-trav" type="number" min="1" max="20" value="2" oninput="window._bdTravTouched=true"></div>'
    + '<div><label>'+t("days")+'</label><input id="pl-days" type="number" min="1" max="14" value="3"></div>'
    + '<div><label>'+t("visitorType")+'</label><select id="pl-vis"><option value="eg">'+t("eg")+'</option><option value="foreign">'+t("foreign")+'</option></select></div>'
    + '<div><label>'+t("bdGov")+'</label><select id="bd-gov">'+govOpts+'</select></div>'
    + '<div><label>'+esc(t("mlCuisine"))+'</label><select id="bd-cuisine">'+mealCuisineOptionsHTML("any")+'</select></div>'
    + '<div><label>'+t("bdBudget")+'</label><input id="bd-budget" type="number" min="0" placeholder="'+esc(t("bdBudgetPh"))+'"><div class="muted small">'+esc(t("bdBudgetHint"))+'</div></div>'
    + '<div><label>'+t("bdStartDate")+'</label><input id="bd-start" type="date" value="'+todayLocal()+'"></div>'
    + '</div><div style="margin-top:14px"><button class="btn btn-teal btn-block" onclick="MG.buildAutoTrip()">✨ '+t("bdCreate")+'</button></div>'
    + '</div><div id="plan-out"></div>'
    /* Optional manual picker (collapsed): the checked places feed the
       automatic builder above — they become the trip's first stops.
       No second type dropdown, no second create button: ONE builder. */
    + '<details class="pick-details"><summary>'+esc(t("bdPickOptional"))+'</summary>'
    + '<div style="margin-top:12px"><label style="font-weight:700">'+t("choosePlaces")+' (<span id="pick-count">'+tripSel.size+' ✓</span>)</label>'
    + '<div class="pick-list" id="pick-list"></div></div>'
    + '</details>'
    + '<div class="panel"><h2>💾 '+t("savedPlans")+'</h2><div id="saved-plans">'
    + (plans.length? plans.map((pl,i)=>'<div class="plan-card"><div><b>'+esc(pl.title)+'</b><div class="muted small">'+esc(pl.typeName)+' • '+pl.days+' '+t("days")+' • '+fmt(pl.total)+' '+t("egp")+'</div></div><button class="btn btn-sm btn-danger" onclick="MG.delPlan('+i+')">'+t("del")+'</button></div>').join("") : '<p class="muted">'+t("noPlans")+'</p>')
    + '</div></div></section></div>';
  $("#view").innerHTML = html;
  renderPickList();
  /* [meals] fill the cuisine picker once the restaurants dataset arrives. */
  mealsAfterLoad(function(){
    var el = document.getElementById("bd-cuisine");
    if(el){ var cur = el.value || "any"; el.innerHTML = mealCuisineOptionsHTML(cur); }
  });
  /* v1.2 fix: checkbox state bound by event delegation on the list itself,
     never inline onchange — a tick always reaches the state. The listener
     sits on #pick-list itself, so re-rendering its contents (on a type
     change) keeps it working. */
  var plEl = $("#pick-list");
  if(plEl) plEl.addEventListener("change", function(e){
    var cb = e.target && e.target.closest ? e.target.closest("input[type=checkbox][data-pid]") : null;
    if(!cb) return;
    var id = cb.dataset.pid;
    if(cb.checked) tripSel.add(id); else tripSel.delete(id);
    LS.set("tripSel", [...tripSel]);
    var pc = document.getElementById("pick-count");
    if(pc) pc.textContent = tripSel.size + " ✓";
  });
}
/* Optional picker content: places from the categories of the trip type
   chosen in the builder above — it never asks for a type again.
   Re-rendered whenever the builder type changes; checkboxes always
   reflect tripSel (the single source of truth for picked places). */
function renderPickList(){
  const list = $("#pick-list");
  if(!list) return;
  const bt = (($("#bd-type") || {}).value) || "outing";
  const cats = (BUILDER_TYPES[bt] || BUILDER_TYPES.outing).cats;
  list.innerHTML = categories.filter(c=>cats.indexOf(c.id) >= 0).map(c=>{
    const items = places.filter(p=>p.cat===c.id);
    return '<div><b>'+c.icon+' '+esc(L(c.name))+'</b>'+items.map(p=>
      '<label class="pick-item"><input type="checkbox" data-pid="'+p.id+'" '+(tripSel.has(p.id)?"checked":"")+'><span>'+esc(placeText(p,"name"))+' — '+esc(L(p.city))+'</span></label>'
    ).join("")+'</div>';
  }).join("");
}
function builderTypeChanged(){ renderPickList(); }
function savePlan(title, total, days){
  const pl = window._lastPlan || {title, typeName:title, total, days};
  plans.push(pl); LS.set("plans", plans);
  /* Save the same plan as a full trip so it shows in #/trips. */
  if(pl.dayLists && pl.dayLists.length){
    const trips = getTrips();
    trips.push(tripFromPlan(pl));
    saveTrips(trips);
    toast(t("tripSaved"));
  } else {
    toast(t("planSaved"));
  }
  renderPlanner();
}
function delPlan(i){ plans.splice(i,1); LS.set("plans", plans); renderPlanner(); }

/* ---------- automatic trip builder (rule-based, zero external calls) ----------
   Generates a full trip from REAL data only: verified places in ONE
   governorate, real coordinates, real ticket prices (unknown stays unknown,
   never 0, never estimated), real distances (haversine), and real verified
   restaurants/hotels in the same governorate. Nothing is invented.
   Budget is a hard cap on the KNOWN group ticket total; unknown-price stops
   never count toward it and are always labelled. Deterministic: a pure
   function of (inputs + bundled data version) — the same inputs always
   build the same trip, so there is no re-roll; the button is now
   "edit inputs". */
const BUILDER_TYPES = {
  honeymoon:     { cats: ["entertainment", "sports"], label: "bdTypeHoneymoon" },
  historical:    { cats: ["cultural"], label: "bdTypeHistorical" },
  entertainment: { cats: ["entertainment"], label: "bdTypeEntertainment" },
  therapeutic:   { cats: ["therapeutic"], label: "bdTypeTherapeutic" },
  religious:     { cats: ["religious"], label: "bdTypeReligious" },
  outing:        { cats: ["entertainment", "cultural"], label: "bdTypeOuting" },
  family:        { cats: ["entertainment", "cultural", "sports"], label: "bdTypeFamily" },
  adventure:     { cats: ["safari", "sports"], label: "bdTypeAdventure" }
};
const BUILDER_COMPANIONS = {
  solo:    { label: "botGroupSolo", people: 1 },
  friends: { label: "botGroupFriends", people: 4 },
  couple:  { label: "botGroupCouple", people: 2 },
  family:  { label: "botGroupFamily", people: 4 }
};
const BUILDER_PER_DAY = 3;
/* FNV-1a hash + mulberry32: a given input string always hashes the same,
   so the builder is reproducible with no randomness and no clock. */
function builderHash(s){ var h = 2166136261; s = String(s || ""); for(var i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
/* Bundled data version (data-v2.js: window.MG_META_V2.version, "2.0",
   dataUpdated 2026-11-28). Every builder hash covers it, so a data update
   changes trips deterministically instead of silently re-rolling them. */
function builderDataVersion(){
  return (window.MG_META_V2 && window.MG_META_V2.version)
    || (typeof meta !== "undefined" && meta && meta.version) || "2.0";
}
function builderRng(seed){ var a = seed >>> 0; return function(){ a |= 0; a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/* City (ar or en) -> governorate, built from the places bundle. A city that
   maps to more than one governorate (only الزعفرانة) is ambiguous and is left
   out — its services are never used for governorate-scoped picks. */
let _builderCityGov = null;
function builderCityGov(){
  if(_builderCityGov) return _builderCityGov;
  const map = {}, amb = {};
  places.forEach(p=>{
    if(!p.gov || !p.city) return;
    ["ar", "en"].forEach(k=>{
      const c = p.city[k]; if(!c) return;
      if(map[c] && map[c] !== p.gov.ar){ amb[c] = 1; delete map[c]; }
      else if(!amb[c]) map[c] = p.gov.ar;
    });
  });
  _builderCityGov = map;
  return map;
}
function builderServiceGov(s){
  if(!s) return null;
  if(s.gov && s.gov.ar) return s.gov.ar;
  return builderCityGov()[s.city] || null;
}
function builderServicesInGov(govAr, type){
  return services.filter(s=>s.type === type && s.lat != null && s.lng != null
    && s.coordsVerified === "verified" && builderServiceGov(s) === govAr);
}
function getService(id){ return services.find(s=>s.id === id) || null; }
function builderPool(govAr, cats){
  return places.filter(p=>p.coordsVerified === "verified"
    && (p.gov.ar === govAr || p.gov.en === govAr) && cats.indexOf(p.cat) >= 0);
}
/* Governorates that can host this type: >= 3 verified places of its
   categories. Sorted by pool size desc, then Arabic name. */
function builderViableGovs(cats){
  return todayGovList().map(g=>({ gov: g, pool: builderPool(g.ar, cats).length }))
    .filter(x=>x.pool >= 3)
    .sort((a, b)=>b.pool - a.pool || (a.gov.ar < b.gov.ar ? -1 : 1));
}
/* Governorate (ar) holding the most seed places, among viable governorates.
   Seeds must exist, have coordinates, and match the trip type's categories. */
function builderSeedGov(seedIds, cats, viable){
  if(!seedIds || !seedIds.length) return null;
  const counts = {};
  seedIds.forEach(id=>{
    const p = getPlace(id);
    if(!p || p.lat == null || p.lng == null || cats.indexOf(p.cat) < 0) return;
    const g = p.gov.ar;
    if(viable.some(v=>v.gov.ar === g)) counts[g] = (counts[g] || 0) + 1;
  });
  let best = null, bestN = 0;
  Object.keys(counts).forEach(g=>{ if(counts[g] > bestN){ bestN = counts[g]; best = g; } });
  return best;
}
/* Pure builder. opts: {type, companions, people, budgetCap (EGP group ticket
   total, or null), gov (gov.ar, 'auto', or ''), days, visitor ('eg'|'foreign'),
   startDate (ISO), seedIds (place ids the user picked in the
   optional picker — they become the trip's first stops), seed (the variety
   seed: user id + per-user build counter; see builderUserId), excludeIds
   (place ids to leave out of the pool — the history fallback), reusedPool
   (true when the pool was exhausted and least-recently shown places were
   reused: the plan carries the existing bdShortPool 'fewer places' note),
   catsOverride (a wider pool for this build — the A0 widen rule: exact
   type + adjacent categories in the same governorate), widened (true
   when catsOverride was used: the result carries adjacentIds, the place
   ids whose category is NOT the exact type, so the UI can label them)}.
   Pure GIVEN its inputs INCLUDING the seed: the same inputs + the same
   seed always build the same trip (no Math.random, no clock); a different
   seed builds a different valid trip. Returns {ok:true,...} or
   {ok:false, reason, suggestions:[{ar,en}]}. Never invents a price, a
   place, or coordinates. */
function buildTrip(o){
  o = o || {};
  const type = BUILDER_TYPES[o.type] ? o.type : "outing";
  const cats = (o.catsOverride && o.catsOverride.length) ? o.catsOverride.slice() : BUILDER_TYPES[type].cats;
  const companions = BUILDER_COMPANIONS[o.companions] ? o.companions : "solo";
  const days = Math.max(1, Math.min(14, +o.days || 3));
  const people = Math.max(1, Math.min(20, +o.people || 2));
  const visitor = o.visitor === "foreign" ? "foreign" : "eg";
  const cuisinePref = (typeof o.cuisinePref === "string" && o.cuisinePref) ? o.cuisinePref : "any";
  const budgetCap = (o.budgetCap == null || o.budgetCap === "" || isNaN(+o.budgetCap) || +o.budgetCap < 0) ? null : +o.budgetCap;
  const startDate = /^\d{4}-\d{2}-\d{2}$/.test(o.startDate || "") ? o.startDate : todayLocal();
  const seedIds = [...new Set(o.seedIds || [])];
  const seed = typeof o.seed === "string" ? o.seed : "";
  const excludeIds = new Set(o.excludeIds || []);
  /* Canonical input string: the auto-governorate pick and the shuffle seed
     both derive from it (plus the resolved governorate for the shuffle),
     so the same inputs + the same seed + the same bundled data always
     build the same trip. */
  const inputKey = [type, companions, people, days, visitor, cuisinePref,
    budgetCap == null ? "" : budgetCap, seedIds.join(","), startDate, seed,
    builderDataVersion()].join("|");
  const priceOf = p => visitor === "foreign" ? p.priceForeign : p.priceEg;
  const viable = builderViableGovs(cats);
  let govAr = (o.gov && o.gov !== "auto") ? o.gov : null;
  if(govAr){
    if(builderPool(govAr, cats).length < 3)
      return { ok: false, reason: "noTypeInGov", type, gov: govAr, suggestions: viable.slice(0, 5).map(x=>x.gov) };
  } else {
    if(!viable.length) return { ok: false, reason: "noPlaces", type, suggestions: [] };
    /* Manual picks seed the trip: when the app chooses the destination,
       prefer the governorate holding the most picked places (of this
       type, with coordinates) — the builder USES the picks. */
    govAr = builderSeedGov(seedIds, cats, viable) || viable[builderHash(inputKey) % viable.length].gov.ar;
  }
  const gov = todayGovList().find(g=>g.ar === govAr) || { ar: govAr, en: govAr };
  const pool = builderPool(govAr, cats);
  /* Budget is a hard cap on the KNOWN group ticket total. A place is
     affordable when its price is unknown (never excluded, always labelled)
     or free, or when adding its known price keeps the running group total
     within the cap. Known over-budget prices are excluded, never silently
     exceeded. Any subset of the affordable set is within the cap. */
  let affordable = pool.filter(p=>!excludeIds.has(p.id));
  if(budgetCap != null){
    let running = 0;
    affordable = affordable.filter(p=>{
      const pr = priceOf(p);
      if(pr == null || pr === 0) return true;
      if(running + pr * people > budgetCap) return false;
      running += pr * people;
      return true;
    });
    if(affordable.length < 3)
      return { ok: false, reason: "budgetTooLow", type, gov: govAr, suggestions: viable.slice(0, 5).map(x=>x.gov) };
  }
  /* Services in the same governorate. A multi-day trip needs a hotel; a
     governorate with no verified hotel becomes a 1-day trip with an honest
     note (Qalyubia). A missing restaurant just drops the lunch stop, with a
     note (North Sinai). Both missing -> refuse honestly. */
  const rests = builderServicesInGov(govAr, "restaurant");
  const hotels = builderServicesInGov(govAr, "hotel");
  if(!rests.length && !hotels.length)
    return { ok: false, reason: "noServices", type, gov: govAr, suggestions: viable.slice(0, 5).map(x=>x.gov) };
  let effDays = days;
  const notes = [];
  if(days > 1 && !hotels.length){ effDays = 1; notes.push("bdDayTripOnly"); }
  if(!rests.length) notes.push("bdNoRestaurant");
  /* Manual picks become the trip's first stops (in pick order), as long as
     they sit in the chosen governorate, match the type, and have
     coordinates. Picks outside the governorate/type are skipped honestly.
     Seeds bypass the budget filter (the user chose them explicitly) but
     they ARE counted in the totals, so budgetOk stays truthful. */
  const seedPlaces = [];
  let skippedSeeds = 0;
  seedIds.forEach(id=>{
    const p = getPlace(id);
    if(p && p.lat != null && p.lng != null && (p.gov.ar === govAr || p.gov.en === govAr)
      && cats.indexOf(p.cat) >= 0 && seedPlaces.length < effDays * BUILDER_PER_DAY
      && !seedPlaces.some(x=>x.id === p.id)) seedPlaces.push(p);
    else skippedSeeds++;
  });
  if(seedPlaces.length) notes.push("bdSeedsUsed");
  if(skippedSeeds) notes.push("bdSeedsSkipped");
  /* Seeded shuffle: seeded from (type, governorate, people, days,
     budget, seeds, start date, the variety seed, data version), then a
     greedy nearest-neighbour chain from the shuffled start, so each day's
     stops cluster together (a naive top-rated pick spans 20-50 km in
     Cairo). Rating is null on 65% of places, so the start only prefers a
     rated place — it never drops unrated ones. Every random choice comes
     from this seeded RNG; the seed is stored on the built trip. */
  const rng = builderRng(builderHash([type, govAr, cuisinePref, people, days,
    budgetCap == null ? "" : budgetCap, seedIds.join(","), startDate, seed,
    builderDataVersion()].join("|")));
  const shuffled = affordable.slice();
  for(let i = shuffled.length - 1; i > 0; i--){ const j = Math.floor(rng() * (i + 1)); const tmp = shuffled[i]; shuffled[i] = shuffled[j]; shuffled[j] = tmp; }
  /* Seeds first (pick order), then the greedy nearest-neighbour chain
     fills the remaining slots from the affordable pool. */
  const chain = seedPlaces.slice();
  const used = new Set(chain.map(p=>p.id));
  if(!chain.length){
    let startIdx = 0;
    for(let i = 0; i < shuffled.length; i++){ if(shuffled[i].rating != null){ startIdx = i; break; } }
    if(shuffled.length){ chain.push(shuffled[startIdx]); used.add(shuffled[startIdx].id); }
  }
  while(chain.length < effDays * BUILDER_PER_DAY){
    const last = chain[chain.length - 1];
    let best = null, bestD = Infinity;
    shuffled.forEach(p=>{
      if(used.has(p.id)) return;
      const d = havKm(last, p);
      if(d < bestD){ bestD = d; best = p; }
    });
    if(!best) break;
    chain.push(best); used.add(best.id);
  }
  const dayLists = [];
  for(let i = 0; i < chain.length; i += BUILDER_PER_DAY) dayLists.push(chain.slice(i, i + BUILDER_PER_DAY).map(p=>p.id));
  /* No empty days: if the pool is smaller than the requested days, the trip
     is shorter, with an honest note — never padded with off-type places.
     The same note is carried when the pool was exhausted for this user
     and least-recently shown places were reused (reusedPool). */
  if(chain.length < days * BUILDER_PER_DAY) notes.push("bdShortPool");
  if(o.reusedPool && notes.indexOf("bdShortPool") < 0) notes.push("bdShortPool");
  effDays = dayLists.length;
  /* Per-day restaurant: nearest verified restaurant in the governorate to
     the day's first stop (distinct ones while available). Hotel: nearest
     verified hotel to the trip's first stop, once, as the overnight stay. */
  const dayServices = [];
  const usedRest = new Set();
  dayLists.forEach(list=>{
    const first = list.length ? getPlace(list[0]) : null;
    let restaurantId = null;
    if(rests.length && first){
      let best = null, bestD = Infinity;
      rests.forEach(r=>{ if(usedRest.has(r.id)) return; const d = havKm(first, r); if(d < bestD){ bestD = d; best = r; } });
      if(!best) rests.forEach(r=>{ const d = havKm(first, r); if(d < bestD){ bestD = d; best = r; } });
      if(best){ restaurantId = best.id; usedRest.add(best.id); }
    }
    dayServices.push({ restaurantId, hotelId: null });
  });
  if(hotels.length && chain.length){
    let best = null, bestD = Infinity;
    hotels.forEach(h=>{ const d = havKm(chain[0], h); if(d < bestD){ bestD = d; best = h; } });
    if(best && dayServices.length) dayServices[0].hotelId = best.id;
  }
  let perPersonKnown = 0, unknownCount = 0;
  chain.forEach(p=>{
    const pr = priceOf(p);
    if(pr == null) unknownCount++;
    else perPersonKnown += pr;
  });
  /* Widened builds (A0): which stops are NOT the exact type — the UI
     labels each with its real category, never as the exact type. */
  const adjacentIds = [];
  dayLists.forEach(function(list){
    list.forEach(function(pid){
      const pp = getPlace(pid);
      if(pp && BUILDER_TYPES[type].cats.indexOf(pp.cat) < 0 && adjacentIds.indexOf(pid) < 0) adjacentIds.push(pid);
    });
  });
  /* stableKey is the canonical input string (with the resolved governorate
     and the variety seed): tripFromBuilder hashes it for the trip id. It
     includes cuisinePref, so a cuisine-only change gets a new id instead
     of colliding with the stored trip, and the seed, so each create gets
     its own id. It is data, not a display field — the trip/day/stop shape
     above is unchanged. */
  const stableKey = [type, companions, people, days, visitor, cuisinePref,
    budgetCap == null ? "" : budgetCap, govAr, startDate, seedIds.join(","),
    seed, builderDataVersion()].join("|");
  return { ok: true, type, companions, people, visitor, budgetCap, cuisinePref,
    gov, days: effDays, requestedDays: days, dayLists, dayServices,
    perPersonKnown, groupKnown: perPersonKnown * people, unknownCount,
    budgetOk: budgetCap == null || perPersonKnown * people <= budgetCap,
    notes, startDate, stableKey, seed, widened: !!o.widened, adjacentIds };
}
/* Trip id: the hash of the builder result's canonical input string
   (which includes the variety seed). Same inputs + same seed -> same id
   -> same content, for the owner and for a co-creator; a different
   create (new counter) gets its own id. A result without a stableKey
   (never produced by buildTrip) falls back to hashing its content.
   createdAt stays wall-clock metadata: it never affects the trip content
   or the map. */
function builderTripKey(res){
  if(res && res.stableKey) return res.stableKey;
  return [(res && res.type) || "", (res && res.gov && (res.gov.ar || res.gov.en)) || "",
    (res && res.startDate) || "", ((res && res.dayLists) || []).map(function(d){ return d.join(","); }).join("|")].join("|");
}
function tripFromBuilder(res){
  const start = new Date(res.startDate + "T00:00:00Z");
  const days = res.dayLists.map((list, i)=>{
    const dt = new Date(start); dt.setDate(dt.getDate() + i);
    return { date: dt.toISOString().slice(0, 10), title: L(res.gov),
      stops: list.map((pid, j)=>({ placeId: pid, time: DAY_SLOTS[j] || "09:00" })) };
  });
  const end = new Date(start); end.setDate(end.getDate() + days.length - 1);
  const first = res.dayLists[0] && res.dayLists[0][0] ? getPlace(res.dayLists[0][0]) : null;
  const tr = {
    id: "auto-" + builderHash(builderTripKey(res)).toString(36),
    title: t(BUILDER_TYPES[res.type].label) + " — " + L(res.gov) + " • " + res.days + " " + t("days"),
    city: first ? first.city : res.gov,
    coverPlaceId: first ? first.id : "",
    startDate: res.startDate, endDate: end.toISOString().slice(0, 10),
    days, dayServices: res.dayServices, cuisinePref: res.cuisinePref || "any",
    seed: res.seed || "",
    /* A0: which stops came from adjacent categories (labelled with
       their real category in the result and the day view). */
    adjacentIds: res.adjacentIds || [], widened: !!res.widened,
    /* Builder inputs, stored so the saved trip can be REGENERATED
       (owner 2026-11-29): a new plan from the same inputs. days here is
       the REQUESTED days (the form value), so the history key of a
       regenerated build matches the original build's key. */
    inputs: { type: res.type, companions: res.companions, people: res.people,
      days: res.requestedDays, visitor: res.visitor, budgetCap: res.budgetCap,
      govAr: res.gov.ar, startDate: res.startDate,
      cuisinePref: res.cuisinePref || "any" },
    createdAt: Date.now(), sample: false, source: "builder", v: 1
  };
  attachTripMeals(tr, res);
  return tr;
}
function builderSavedId(res){
  if(!res || !res.ok || !res.dayLists) return null;
  const key = res.dayLists.map(d=>d.join(",")).join("|");
  const trips = getTrips();
  const found = trips.find(x=>!x.sample && x.source === "builder" && x.startDate === res.startDate
    && (x.days || []).map(d=>d.stops.map(s=>s.placeId).join(",")).join("|") === key);
  return found ? found.id : null;
}
function saveBuilderTrip(){
  const res = window._lastBuilder;
  if(!res || !res.ok) return null;
  const dup = builderSavedId(res);
  if(dup){ toast(t("svAlreadySaved")); return getTrips().find(x=>x.id === dup) || null; }
  const tr = tripFromBuilder(res);
  /* Trip id (stableKey hash, seed included): the same inputs + the same
     seed always save as the same trip — a second save finds the stored
     trip by id even after the saved trip was edited (builderSavedId is
     content-based and would miss it). A different create gets its own id. */
  const byId = getTrips().find(function(x){ return x.id === tr.id; });
  if(byId){ toast(t("svAlreadySaved")); return byId; }
  const trips = getTrips();
  trips.push(tr); saveTrips(trips);
  fillSavedTripMeals(tr, res);
  logEvent("trip_created", { id: tr.id });
  toast(t("svSaved"));
  buildAutoTripRender(res);
  return tr;
}
/* ---------- seeded variety + per-user history (owner steering 2026-11-29) ----------
   The owner REVERSED pure determinism: plans must DIFFER between people
   and between runs. Variety comes from a SEED, never from leaking other
   trips' data:
     - seed = user id + "#" + per-user build counter (":aN" for re-seed
       attempts inside one create, ":fb" for the fallback build).
     - the counter lives in localStorage (mg_builder_v1, per user) and
       increments ONLY on a new create (buildAutoTrip) — never on reopen,
       re-render, or share-open.
     - the user id is the stub session email in the preview (in the live
       app it would be the Firebase uid); without a session it is a stable
       device id stored once in localStorage (mg_builder_device).
     - history: per user, the shown plans for each input set (type,
       companions, people, requested days, visitor, cuisine, budget, the
       RESOLVED governorate) with their place ids per day, in order. A new
       create must DIFFER from every recorded plan for the same input set;
       if a seeded build reproduces one, the seed is advanced and it
       rebuilds (bounded: 10 attempts).
     - fallback: when every attempt reproduces a previous plan (the pool
       for that input set is exhausted for this user), rebuild once
       excluding the MOST-recently shown places, keeping the
       least-recently shown (plus unseen) ones, and mark it with the
       existing bdShortPool ('fewer places') note — honestly, no new
       message.
   A built trip STORES its seed (trip.seed / res.seed): the same user +
   the same seed rebuilds the identical plan (buildTrip is still pure
   given its inputs INCLUDING the seed). A SAVED trip always reopens from
   its stored stops — history never rewrites it. */
const BUILDER_STATE_KEY = "builder_v1";
const BUILDER_DEVICE_KEY = "builder_device";
const BUILDER_HISTORY_MAX = 100;
const BUILDER_MAX_ATTEMPTS = 10;
function builderDeviceId(){
  let id = LS.get(BUILDER_DEVICE_KEY, null);
  if(typeof id !== "string" || !id){
    id = "dev-" + Date.now().toString(36) + "-" + Math.floor(Math.random() * 0xffffffff).toString(36);
    LS.set(BUILDER_DEVICE_KEY, id);
  }
  return id;
}
function builderUserId(){
  const s = authPreviewSession();
  if(s && s.email) return "u:" + s.email;
  return builderDeviceId();
}
function builderState(){
  const s = LS.get(BUILDER_STATE_KEY, null);
  if(s && typeof s === "object" && s.users && typeof s.users === "object") return s;
  return { users: {} };
}
function builderSaveState(s){ LS.set(BUILDER_STATE_KEY, s); }
function builderUserState(uid){
  const s = builderState();
  if(!s.users[uid] || typeof s.users[uid] !== "object") s.users[uid] = { counter: 0, history: [] };
  if(typeof s.users[uid].counter !== "number") s.users[uid].counter = 0;
  if(!Array.isArray(s.users[uid].history)) s.users[uid].history = [];
  return s.users[uid];
}
/* Increment the per-user build counter ONCE per new create and return it. */
function builderNextCounter(uid){
  const s = builderState();
  const u = builderUserState(uid);
  u.counter = (u.counter || 0) + 1;
  s.users[uid] = u;
  builderSaveState(s);
  return u.counter;
}
/* History key for a build result: the input set the owner named (type,
   companions, travellers, requested days, budget, cuisine) plus visitor
   and the RESOLVED governorate. The seed/counter are NOT in it — the key
   is what the new plan must differ FROM. */
function builderHistoryKey(res){
  return [res.type, res.companions, res.people, res.requestedDays,
    res.visitor, res.cuisinePref || "any",
    res.budgetCap == null ? "" : res.budgetCap,
    res.gov && res.gov.ar ? res.gov.ar : ""].join("|");
}
/* [A0] the planner's history helpers are thin delegations to the shared
   variety module (same store, same behaviour). */
function builderHistoryHas(uid, key, dayLists){ return varietyHas(uid, key, dayLists); }
function builderHistoryHasSet(uid, key, dayLists){ return varietyHasSet(uid, key, dayLists); }
function builderHistoryRecord(uid, key, dayLists, mealKeys){ varietyRecord(uid, key, dayLists, mealKeys); }
/* Last-shown rank of each place id for an input set: the history index of
   the most recent plan containing it, or -1 if never shown. Older =
   less recent = reused first in the fallback. [A0: delegates to the
   shared variety module.] */
function builderLastShownRank(uid, key){ return varietyLastShownRank(uid, key); }
/* Fallback exclusion: from the valid pool for this governorate/type,
   keep the least-recently shown places (unseen first) — enough to fill
   the plan plus a small slack for the budget filter — and exclude the
   most-recently shown rest. Explicit seed picks are never excluded.
   [A0: delegates to the shared variety module.] */
function builderFallbackExclude(uid, key, govAr, cats, needed, seedIds){
  return varietyLeastRecentExclude(uid, key,
    builderPool(govAr, cats).map(function(p){ return p.id; }), needed, seedIds);
}
function builderClearState(){ LS.set(BUILDER_STATE_KEY, { users: {} }); }
/* ---------- ONE shared variety + history module (owner 2026-11-29, A0) ----------
   "Everything must use the same distribution." Every generator that
   picks places or meals for the user calls THESE functions — no generator
   keeps its own ranking, top-N sort, or ad-hoc pick:
     1. trip planner (buildTrip via buildAutoTrip) + Regenerate / create-again
     2. short outing today (todayGenerate) and friends (friendsGenerate)
     3. chatbot plan mode (botGeneratePlan)
     4. chatbot food/nearby (botFoodListHTML / botFoodRender)
     5. meals in plans/outings (buildBuilderMeals / botPlanMeals /
        buildOutingMeals / outingMealsHTML — the meal pick itself stays
        nearest-unused with the brand-dedupe; the module seeds its
        used-set from the meal history, so a new plan picks different
        restaurants)
   What the module provides, in ONE place:
   - Seeded pick: varietyRng (seeded RNG) + varietyWeightedPick (quality /
     rating / fit is a WEIGHT, never a fixed sort — the top-scored item
     is the most likely, not a fixed top-N).
   - Per-user history: one localStorage store (mg_builder_v1, the same
     store the planner already used), entries {k, d, m} — k = the input-set
     key (the scope is embedded in it, so scopes never collide), d = the
     place ids shown (per day for the planner, flat for outings/bot), m =
     the meal restaurant keys served. A saved trip/outing is NEVER in
     this history's path: history only affects NEW creates/regenerations;
     reopening a saved trip renders its stored stops, and a share link
     renders the shared trip as stored.
   - Exclude-last-N: varietyExcludeLastN — exclude the places used in
     the last N plans/outcomes for these inputs, N as large as the pool
     allows (largest N whose exclusion still leaves needed+3 places).
   - Least-recently-shown fallback: varietyLeastRecentExclude — only
     reuse the least-recently shown places once the pool is exhausted.
   - Exhausted note: a result that reuses places because the pool is
     exhausted carries exhausted=true (planner: the existing bdShortPool
     note; outings/bot: the same note via varietyNoteHTML).
   - Widen-pool rule: varietyWidenCats — when the exact type pool runs
     out, fill from ADJACENT categories in the same governorate. The
     data has only six real categories (religious, cultural,
     entertainment, therapeutic, sports, safari) — there are NO
     museums/markets/parks/viewpoints categories in the data, so the
     adjacent set is the real ones (for historical: religious +
     entertainment; museums ARE cultural places in this data). A place
     from an adjacent category is labelled with its real category
     (placeAdjacentChip), never presented as the exact type.
   The existing builder* helpers below are thin delegations to this
   module, so the planner's behaviour and its test seams do not change. */
function varietyUserId(){ return builderUserId(); }
function varietyHistoryKey(scope, parts){
  const p = (parts || []).join("|");
  return scope === "planner" ? p : scope + "|" + p;
}
function varietyPlaceSet(dayLists){
  const set = {};
  (dayLists || []).forEach(function(d){
    if(Array.isArray(d)) d.forEach(function(id){ set[id] = true; });
    else if(d) set[d] = true;
  });
  return Object.keys(set).sort();
}
function varietyHas(uid, key, dayLists){
  const u = builderUserState(uid);
  const want = JSON.stringify(dayLists);
  return u.history.some(function(h){ return h.k === key && JSON.stringify(h.d) === want; });
}
function varietyHasSet(uid, key, dayLists){
  const u = builderUserState(uid);
  const want = JSON.stringify(varietyPlaceSet(dayLists));
  return u.history.some(function(h){ return h.k === key && JSON.stringify(varietyPlaceSet(h.d)) === want; });
}
function varietyRecord(uid, key, dayLists, mealKeys){
  const s = builderState();
  const u = builderUserState(uid);
  u.history.push({ k: key, d: dayLists, m: (mealKeys || []).slice() });
  if(u.history.length > BUILDER_HISTORY_MAX) u.history = u.history.slice(u.history.length - BUILDER_HISTORY_MAX);
  s.users[uid] = u;
  builderSaveState(s);
}
function varietyRecordMeals(uid, key, mealKeys){
  const s = builderState();
  const u = builderUserState(uid);
  for(let i = u.history.length - 1; i >= 0; i--){
    if(u.history[i].k === key){
      const m = u.history[i].m || [];
      (mealKeys || []).forEach(function(k){ if(k && m.indexOf(k) < 0) m.push(k); });
      u.history[i].m = m;
      break;
    }
  }
  s.users[uid] = u;
  builderSaveState(s);
}
function varietyLastShownRank(uid, key){
  const u = builderUserState(uid);
  const rank = {};
  u.history.forEach(function(h, i){
    if(h.k !== key) return;
    (h.d || []).forEach(function(day){
      if(Array.isArray(day)) day.forEach(function(id){ rank[id] = i; });
      else if(day) rank[day] = i;
    });
  });
  return rank;
}
function varietyRecentPlaces(uid, key, n, seedIds){
  const u = builderUserState(uid);
  const hist = u.history.filter(function(h){ return h.k === key; });
  const seeds = new Set(seedIds || []);
  const used = new Set();
  for(let i = Math.max(0, hist.length - n); i < hist.length; i++){
    varietyPlaceSet(hist[i].d).forEach(function(id){ if(!seeds.has(id)) used.add(id); });
  }
  return Array.from(used);
}
function varietyRecentMeals(uid, key, n){
  const u = builderUserState(uid);
  const hist = u.history.filter(function(h){ return h.k === key; });
  const out = [];
  for(let i = Math.max(0, hist.length - n); i < hist.length; i++){
    (hist[i].m || []).forEach(function(k){ if(out.indexOf(k) < 0) out.push(k); });
  }
  return out;
}
function varietyShownMeals(uid, key){
  const u = builderUserState(uid);
  const out = [];
  u.history.forEach(function(h){
    if(h.k !== key) return;
    (h.m || []).forEach(function(k){ if(out.indexOf(k) < 0) out.push(k); });
  });
  return out;
}
/* Largest N whose exclusion still leaves needed+3 places in the pool. */
function varietyExcludeLastN(uid, key, poolIds, needed, seedIds){
  const seeds = new Set(seedIds || []);
  const poolSet = new Set((poolIds || []).filter(function(id){ return !seeds.has(id); }));
  const keep = needed + 3;
  const u = builderUserState(uid);
  const histLen = u.history.filter(function(h){ return h.k === key; }).length;
  for(let n = histLen; n >= 1; n--){
    const used = varietyRecentPlaces(uid, key, n, seedIds);
    let inPool = 0;
    used.forEach(function(id){ if(poolSet.has(id)) inPool++; });
    if(poolSet.size - inPool >= keep) return { exclude: used, n: n };
  }
  return { exclude: [], n: 0 };
}
/* Keep the needed+3 least-recently shown places, exclude the rest. */
function varietyLeastRecentExclude(uid, key, poolIds, needed, seedIds){
  const rank = varietyLastShownRank(uid, key);
  const seeds = new Set(seedIds || []);
  const pool = (poolIds || []).filter(function(id){ return !seeds.has(id); });
  pool.sort(function(a, b){
    const ra = rank[a] == null ? -1 : rank[a];
    const rb = rank[b] == null ? -1 : rank[b];
    return ra - rb || (a < b ? -1 : 1);
  });
  const keep = Math.max(needed + 3, 3);
  return pool.slice(keep);
}
function varietyRng(seedStr){ return builderRng(builderHash(seedStr)); }
/* Weighted pick without replacement: scored = [{item, weight}] with
   weight > 0 (quality/rating/fit is the weight — the top-scored item is
   the most likely pick, never a fixed top-N). skipFn(item) excludes an
   item from a single draw's eligible set (e.g. the bot-plan budget cap).
   Deterministic given the seeded rng: same seed -> same picks. */
function varietyWeightedPick(scored, n, rng, skipFn){
  const remaining = (scored || []).filter(function(x){ return x && x.weight > 0; });
  const out = [];
  while(out.length < n && remaining.length){
    const eligible = skipFn ? remaining.filter(function(x){ return !skipFn(x.item); }) : remaining;
    if(!eligible.length) break;
    let total = 0;
    eligible.forEach(function(x){ total += x.weight; });
    let r = rng() * total, pick = eligible[eligible.length - 1];
    for(let i = 0; i < eligible.length; i++){ r -= eligible[i].weight; if(r <= 0){ pick = eligible[i]; break; } }
    out.push(pick.item);
    remaining.splice(remaining.indexOf(pick), 1);
  }
  return out;
}
/* Per-scope build counter (the planner keeps its own builderNextCounter
   for compatibility; every other scope counts here, in the same store). */
function varietyNextCounter(uid, scope){
  if(scope === "planner") return builderNextCounter(uid);
  const s = builderState();
  const u = builderUserState(uid);
  u.counters = u.counters || {};
  u.counters[scope] = (u.counters[scope] || 0) + 1;
  s.users[uid] = u;
  builderSaveState(s);
  return u.counters[scope];
}
/* Widen-pool rule (A0): the exact type's cats + the adjacent categories
   that exist in the data for the same governorate. */
const VARIETY_ADJACENT_CATS = {
  historical: ["religious", "entertainment"],
  religious: ["cultural", "entertainment"],
  entertainment: ["cultural", "sports"],
  outing: ["religious"],
  family: ["religious"]
};
function varietyWidenCats(type){
  const exact = BUILDER_TYPES[type] ? BUILDER_TYPES[type].cats : [];
  const out = exact.slice();
  (VARIETY_ADJACENT_CATS[type] || []).forEach(function(c){ if(out.indexOf(c) < 0) out.push(c); });
  return out;
}
/* The honest exhausted-pool note (the existing bdShortPool wording). */
function varietyNoteHTML(){ return '<div class="bd-note">ℹ️ ' + esc(t("bdShortPool")) + '</div>'; }
/* Label for a place that came from an adjacent category: its REAL
   category (icon + name), never the exact type. "" when the place IS the
   exact type. */
function placeAdjacentChip(p, type){
  if(!p || !type || !BUILDER_TYPES[type]) return "";
  if(BUILDER_TYPES[type].cats.indexOf(p.cat) >= 0) return "";
  const c = catOf(p.cat);
  return ' <span class="bd-adj" title="' + esc(t("bdAdjacentNote")) + '">🏷️ ' + esc(c ? (c.icon || "") : "") + ' ' + esc(c ? L(c.name) : p.cat) + '</span>';
}
/* Places used in the last n plans for an input set (most recent n
   history entries for that key), minus explicit seed picks (seeds are
   never excluded — the user chose them). [A0: delegates to the shared
   variety module.] */
function builderRecentPlaces(uid, key, n, seedIds){ return varietyRecentPlaces(uid, key, n, seedIds); }
/* ROTATION (owner 2026-11-29): for a new create, exclude the places used
   in the last N plans for this input set, with N AS LARGE AS the pool
   allows — the largest N such that the pool minus those places still
   holds needed+3 places (slack for the budget filter). N is computed
   from the pool size and the places-per-day, never hardcoded: with a
   44-place pool and 9 places per plan, N=3 (44-27=17 left); a bigger
   pool excludes more history, a smaller pool fewer. Returns
   {exclude, n}; n=0 means the pool cannot exclude even the last plan —
   the caller then uses the least-recently-shown fallback instead.
   [A0: delegates to the shared variety module.] */
function builderRotationExclude(uid, key, govAr, cats, needed, seedIds){
  return varietyExcludeLastN(uid, key,
    builderPool(govAr, cats).map(function(p){ return p.id; }), needed, seedIds);
}
function builderCompanionsChanged(){
  if(window._bdTravTouched) return;
  const c = ($("#bd-comp") || {}).value || "solo";
  const el = $("#pl-trav");
  if(el && BUILDER_COMPANIONS[c]) el.value = BUILDER_COMPANIONS[c].people;
}
function builderPickGov(govAr){
  const el = $("#bd-gov");
  if(el) el.value = govAr;
  buildAutoTrip();
}
/* UI handler for the big Create button — and for "Create again". Seeded
   variety (owner steering 2026-11-29): EVERY new create advances the
   per-user build counter, so the seed differs and the plan differs from
   the ones this user has already seen for the same inputs. ROTATION
   (owner 2026-11-29): the seed alone only perturbs the shuffle — the
   greedy chain still walks the same cluster — so a new create ALSO
   excludes the places used in the last N plans for these inputs, with
   N as large as the pool allows (builderRotationExclude). Every day's
   set is fresh, not a reorder. The history is the backstop check: if a
   seeded build still reproduces a previous plan for the same input
   set, re-seed and rebuild (bounded: 10 attempts). A plan counts as a
   repeat when its ordered dayLists OR its place SET matches a recorded
   plan — a regrouped repeat of the same places counts. If the exact
   pool is exhausted, the widen rule fills from adjacent categories in
   the same governorate (varietyWidenCats), each labelled with its real
   category. If no fresh set can be filled at all, fall back to the
   least-recently shown places with the honest bdShortPool note — and
   the note guard marks ANY accepted repeat with the note. All of it
   runs through the shared variety module (A0); the phases are:
   A exact-pool rotation, A-plain no-exclusion re-seeds, B widened-pool
   rotation, C least-recently-shown fallback.
   A new build ALWAYS renders the FRESH build result from its inputs +
   seed. It must never show stored content: an earlier build of the same
   inputs may have been saved and then edited, imported from a share
   link, or built by an older version — none of that is an input. Stored
   trips are shown only by REOPENING them (#/trips, #/trip/:id), never by
   building. Seeds come only from the current planner session's picker
   (renderPlanner clears leftover picks on open); the picker is visible,
   so the user knows the picks are an input. The counter increments ONLY
   here — never on reopen, re-render, or share-open. */
function buildAutoTrip(){
  const type = (($("#bd-type") || {}).value) || "outing";
  const companions = (($("#bd-comp") || {}).value) || "solo";
  const people = Math.max(1, +((($("#pl-trav") || {}).value) || 2));
  const days = Math.max(1, Math.min(14, +((($("#pl-days") || {}).value) || 3)));
  const visitor = (($("#pl-vis") || {}).value) || "eg";
  const budgetRaw = ((($("#bd-budget") || {}).value) || "").trim();
  const gov = (($("#bd-gov") || {}).value) || "auto";
  const startDate = (($("#bd-start") || {}).value) || todayLocal();
  const cuisinePref = (($("#bd-cuisine") || {}).value) || "any";
  const budgetCap = budgetRaw === "" ? null : +budgetRaw;
  const seedIds = [...tripSel];
  const uid = builderUserId();
  const baseSeed = uid + "#" + builderNextCounter(uid);
  const opts = { type, companions, people, days, visitor, budgetCap,
    gov, startDate, cuisinePref, seedIds };
  /* First build (no exclusion): resolves the governorate and gives the
     input key. If it refuses, render the refusal — rotation cannot fix
     a refusal (no places, no services, budget too low for the pool). */
  const first = buildTrip(Object.assign({}, opts, { seed: baseSeed }));
  if(!first.ok){
    window._lastBuilder = first;
    tripSelKeepForBuild = false;
    buildAutoTripRender(first);
    return;
  }
  const key = builderHistoryKey(first);
  const needed = first.days * BUILDER_PER_DAY;
  const govAr = first.gov.ar;
  const exactCats = BUILDER_TYPES[first.type].cats;
  /* A0 widen rule: when the exact type pool runs out, fill from the
     adjacent categories in the same governorate (varietyWidenCats). */
  const wideCats = varietyWidenCats(first.type);
  const canWiden = wideCats.length > exactCats.length;
  /* A plan is FRESH only when it differs from EVERY recorded plan for
     these inputs in BOTH the ordered dayLists AND the place SET — a
     regrouped repeat of the same places counts as a repeat (owner
     2026-11-29: presses 5/6/7/9 reused an earlier plan's set with
     different day groupings and no note — the old check compared
     dayLists only, so those repeats escaped it entirely). */
  function isFresh(r){
    return r && r.ok && !builderHistoryHas(uid, key, r.dayLists)
      && !builderHistoryHasSet(uid, key, r.dayLists);
  }
  /* One rotation phase over the given cats: exclude the last N plans'
     places (N as large as the pool allows), re-seed until the plan is
     fresh; shrink N on a budget refusal. Returns {res, fresh} where res
     is the accepted build, or the last build tried (a repeat / refusal),
     or null when rotation cannot run (n < 1). The governorate is pinned
     to the resolved one — a re-seed must not drift to another
     governorate. Seed suffixes differ per phase so two builds never
     share a stableKey (trip id) with different content. */
  function rotationPhase(cats, isWide){
    const rot = builderRotationExclude(uid, key, govAr, cats, needed, seedIds);
    let n = rot.n, exclude = rot.exclude;
    if(n < 1) return { res: null, fresh: false };
    let last = null;
    for(let attempt = 0; attempt < BUILDER_MAX_ATTEMPTS && n >= 1; attempt++){
      const r = buildTrip(Object.assign({}, opts, {
        seed: attempt === 0
          ? (isWide ? baseSeed + ":w" : baseSeed)
          : baseSeed + (isWide ? ":w" : ":a") + attempt,
        excludeIds: exclude, catsOverride: cats, widened: isWide, gov: govAr }));
      if(!r.ok){
        if(r.reason === "budgetTooLow" && n > 1){
          n--;
          exclude = builderRecentPlaces(uid, key, n, seedIds);
          continue;
        }
        return { res: r, fresh: false, refused: true };
      }
      last = r;
      if(isFresh(r)) return { res: r, fresh: true };
    }
    return { res: last, fresh: false };
  }
  let res = null, fresh = false, fallback = false;
  let candidate = null; /* last repeat, kept only if nothing fresh exists */
  /* Phase A: exact-pool rotation. */
  const phaseA = rotationPhase(exactCats, false);
  if(phaseA.fresh){ res = phaseA.res; fresh = true; }
  else if(phaseA.res && phaseA.res.ok) candidate = phaseA.res;
  /* Phase A-plain: no-exclusion re-seeds (`first` is attempt 0). The
     plain pool is bigger than the rotation pool, so it can find a fresh
     chain the rotation missed. */
  if(!fresh){
    let cur = first;
    for(let attempt = 1; attempt < BUILDER_MAX_ATTEMPTS; attempt++){
      if(isFresh(cur)){ res = cur; fresh = true; break; }
      const r = buildTrip(Object.assign({}, opts,
        { seed: baseSeed + ":p" + attempt, gov: govAr }));
      if(!r.ok) break; /* a refusal is not a candidate — `cur` (an ok
        repeat) stays the candidate below */
      cur = r;
    }
    if(!fresh && isFresh(cur)){ res = cur; fresh = true; }
    else if(!fresh && cur && cur.ok && !candidate) candidate = cur;
  }
  /* Phase B: widened-pool rotation (only when widening exists). */
  if(!fresh && canWiden){
    const phaseW = rotationPhase(wideCats, true);
    if(phaseW.fresh){ res = phaseW.res; fresh = true; }
    else if(phaseW.res && phaseW.res.ok && !candidate) candidate = phaseW.res;
  }
  /* Phase C: least-recently-shown fallback from the widened pool when
     available (else the exact pool), with the honest note. Bounded —
     one fallback build, then accept. If it refuses, keep the repeat
     candidate — the guard below still marks it with the note. */
  if(!fresh){
    const fbCats = canWiden ? wideCats : exactCats;
    const exclude = builderFallbackExclude(uid, key, govAr, fbCats, needed, seedIds);
    const r2 = buildTrip(Object.assign({}, opts, {
      seed: baseSeed + (canWiden ? ":fbw" : ":fb"),
      excludeIds: exclude, catsOverride: fbCats, widened: canWiden,
      gov: govAr, reusedPool: true }));
    if(r2.ok){ res = r2; fallback = true; }
    else res = candidate || r2;
  }
  if(!res) res = candidate || first;
  if(res && res.ok){
    /* NOTE GUARD (A1/a): whenever the shown plan repeats a plan this
       user has already seen for these inputs (same ordered days OR same
       place set), the honest note MUST appear — even if the repeat came
       through a path that did not set reusedPool. */
    if(!isFresh(res)){
      fallback = true;
      if(res.notes.indexOf("bdShortPool") < 0) res.notes.push("bdShortPool");
    }
    res.fallback = fallback;
    /* Meal variety (A0): exclude the restaurants this user was already
       served in recent plans for these inputs, so a new plan picks
       different restaurants, not the same ones. The meal keys served by
       this plan are recorded with it. */
    res._mealExclude = varietyRecentMeals(uid, key, 3);
    if(restaurantsData()){
      res._meals = buildBuilderMeals(res);
      builderHistoryRecord(uid, key, res.dayLists, mealKeysOf(res._meals));
    } else {
      builderHistoryRecord(uid, key, res.dayLists, []);
    }
  }
  window._lastBuilder = res;
  /* [FIX determinism] the bot-handoff flag is consumed by the build, not
     by the planner open (see tripSelKeepForBuild): after this build the
     next planner open starts with an empty picker. */
  tripSelKeepForBuild = false;
  if(res.ok){
    window._lastBuilderTripId = tripFromBuilder(res).id;
  }
  buildAutoTripRender(res);
}
/* "Regenerate" (planner result): a NEW plan with the same inputs — the
   per-user counter advances (inside buildAutoTrip) and the history check
   guarantees it differs from the ones this user has already seen for
   these inputs. Edit-inputs stays for changing the inputs instead.
   Restored 2026-11-29 (owner): the live site still has this button
   ("Create again", MG.buildAutoTrip(true), commit 433864b); the Preview 1
   work renamed it to "edit inputs" in commit 31a4b61b ("[FIX determinism]
   ... the builder is deterministic, so there is no re-roll"). With
   seeded variety the re-roll is back — under the owner's label
   "إعادة الإنشاء / Regenerate". */
function regeneratePlan(){ buildAutoTrip(); }
/* "Regenerate" (saved-trip day view): rebuild a NEW plan from the trip's
   stored inputs. The shown plan is recorded in this user's history
   FIRST, under its own input key, so the new build's history check
   guarantees a different plan — this also covers shared/imported trips,
   whose plan is not in this user's history yet. Then the planner form
   is filled with the trip's inputs and a new build runs (same pattern
   as the bot handoff: navigate, then build after a tick). The saved
   trip itself is never modified. Trips saved before inputs were stored
   have no Regenerate button. */
function regenerateFromTrip(tripId){
  const tr = listTrips().find(function(x){ return x.id === tripId; });
  if(!tr || !tr.inputs) return;
  const inp = tr.inputs;
  const uid = builderUserId();
  /* A0: the shown plan's meals are recorded too, so the new plan picks
     different restaurants (same module history). */
  const mealKeys = [];
  (tr.days || []).forEach(function(d){
    (d.meals || []).forEach(function(mr){
      const k = mr && mr.restaurant ? mealRestKey(mr.restaurant) : null;
      if(k && mealKeys.indexOf(k) < 0) mealKeys.push(k);
    });
  });
  builderHistoryRecord(uid, builderHistoryKey({ type: inp.type, companions: inp.companions,
    people: inp.people, requestedDays: inp.days, visitor: inp.visitor,
    cuisinePref: inp.cuisinePref, budgetCap: inp.budgetCap, gov: { ar: inp.govAr } }),
    (tr.days || []).map(function(d){ return (d.stops || []).map(function(s){ return s.placeId; }); }),
    mealKeys);
  window._regenInputs = inp;
  location.hash = "#/planner";
  setTimeout(function(){
    const p = window._regenInputs; window._regenInputs = null;
    if(!p) return;
    const set = function(id, v){ const el = document.getElementById(id); if(el && v !== null && v !== undefined && v !== "") el.value = v; };
    set("bd-type", p.type); set("bd-comp", p.companions);
    set("pl-trav", p.people); set("pl-days", p.days); set("pl-vis", p.visitor);
    set("bd-budget", p.budgetCap); set("bd-gov", p.govAr);
    set("bd-start", p.startDate); set("bd-cuisine", p.cuisinePref);
    try{ buildAutoTrip(); }catch(e){}
  }, 150);
}
/* [FIX determinism — owner report, Preview 4] builderResFromStored was
   REMOVED with the stored-trip substitution: it had no caller outside
   buildAutoTrip, and no test referenced it. Stored trips are shown only
   by reopening them (#/trips, #/trip/:id), which render the stored trip
   directly — there is no builder-result view rebuilt from stored data
   any more. */
/* "Edit inputs": scroll back to the builder form and focus the type
   select so the user changes an input instead of re-rolling with the
   same ones ("Create again" is the separate button for a new plan). */
function builderEditInputs(){
  const sel = document.querySelector("#bd-type");
  if(sel){ if(sel.scrollIntoView) sel.scrollIntoView({ behavior: "smooth", block: "center" }); try{ sel.focus(); }catch(e){} }
}
function buildAutoTripRender(res){
  const out = $("#plan-out");
  if(!out) return;
  if(!res.ok){ out.innerHTML = builderRefusalHTML(res); return; }
  out.innerHTML = builderResultHTML(res);
  /* [meals] attach dataset meals once loaded; never blocks the trip. */
  if(!res._meals) res._meals = restaurantsData() ? buildBuilderMeals(res) : null;
  mealsAfterLoad(function(loaded){
    res._meals = buildBuilderMeals(res);
    res._mealsGaveUp = !loaded;
    var out2 = document.getElementById("plan-out");
    if(out2 && document.getElementById("bd-result")){
      out2.innerHTML = builderResultHTML(res);
      initTripMap(builderMapStops(res), "builder-map-shell");
    }
  });
  initTripMap(builderMapStops(res), "builder-map-shell");
  const po = $("#plan-out");
  if(po && po.scrollIntoView) po.scrollIntoView({ behavior: "smooth" });
}
function builderRefusalHTML(res){
  const reasonKey = res.reason === "budgetTooLow" ? "bdBudgetTooLow" : "bdNoResults";
  let html = '<div class="panel"><h2>⚠️ ' + esc(t(reasonKey)) + '</h2>';
  if(res.gov) html += '<p class="muted">' + esc(typeof res.gov === "string" ? res.gov : L(res.gov)) + '</p>';
  if(res.suggestions && res.suggestions.length){
    html += '<p><b>' + esc(t("bdSuggestGov")) + '</b></p><div style="display:flex;gap:8px;flex-wrap:wrap">'
      + res.suggestions.map(g=>'<button class="btn btn-ghost" type="button" onclick="MG.builderPickGov(\'' + esc(g.ar) + '\')">' + esc(L(g)) + '</button>').join("") + '</div>';
  }
  return html + '</div>';
}
function builderMapStops(res){
  const out = [], seen = new Set();
  res.dayLists.forEach((list, di)=>{
    list.forEach(pid=>{
      const p = getPlace(pid);
      if(p && p.lat != null && p.lng != null && !seen.has(p.id)){ seen.add(p.id); out.push(p); }
    });
    const svc = res.dayServices[di] || {};
    [svc.restaurantId, svc.hotelId].forEach(sid=>{
      const s = sid ? getService(sid) : null;
      if(s && s.lat != null && s.lng != null && !seen.has(s.id)){ seen.add(s.id); out.push(s); }
    });
  });
  return out;
}
function builderResultHTML(res){
  const typeName = t(BUILDER_TYPES[res.type].label);
  const compName = t(BUILDER_COMPANIONS[res.companions].label);
  const visitor = res.visitor === "foreign" ? t("foreign") : t("eg");
  const govName = L(res.gov);
  const savedId = builderSavedId(res);
  const costLine = res.unknownCount > 0
    ? '<b>' + esc(t("totalTickets")) + ': ' + fmt(res.groupKnown) + ' ' + esc(t("egp")) + '</b> <span class="muted">(' + esc(t("bdExcluding")) + ' ' + res.unknownCount + ' ' + esc(t("bdUnknownStops")) + ')</span>'
    : '<b>' + esc(t("totalTickets")) + ': ' + fmt(res.groupKnown) + ' ' + esc(t("egp")) + '</b>';
  const perPerson = '<span class="muted">' + esc(t("perPerson")) + ': ' + fmt(res.perPersonKnown) + ' ' + esc(t("egp")) + ' × ' + res.people + ' • ' + esc(visitor) + '</span>';
  const budgetLine = res.budgetCap != null
    ? (res.budgetOk
      ? '<div class="muted small">✅ ' + esc(t("bdWithinBudget")) + ' (' + fmt(res.budgetCap) + ' ' + esc(t("egp")) + ')</div>'
      : '<div class="muted small">⚠️ ' + esc(t("bdOverBudget")) + ' (' + fmt(res.budgetCap) + ' ' + esc(t("egp")) + ')</div>')
    : '';
  const notes = res.notes.map(n=>'<div class="bd-note">ℹ️ ' + esc(t(n)) + '</div>').join("")
    + (res.widened ? '<div class="bd-note">ℹ️ ' + esc(t("bdAdjacentNote")) + '</div>' : "");
  const daysHTML = res.dayLists.map((list, di)=>{
    const day = di + 1;
    const svc = res.dayServices[di] || {};
    const rows = list.map((pid, j)=>{
      const p = getPlace(pid);
      if(!p) return "";
      const pr = res.visitor === "foreign" ? p.priceForeign : p.priceEg;
      const priceTxt = pr == null ? esc(t("bdUnknownPrice")) : (pr === 0 ? esc(t("free")) : fmt(pr) + " " + esc(t("egp")));
      const prev = j > 0 ? getPlace(list[j - 1]) : null;
      const leg = prev ? legInfo(prev, p) : null;
      return '<div>• <a href="#/place/' + p.id + '">' + esc(placeText(p, "name")) + '</a>' + placeAdjacentChip(p, res.type) + ' — ' + esc(L(p.city)) + ' • ' + esc(L(p.duration) || "") + ' • ' + priceTxt + (leg ? ' • <span class="muted small">' + esc(legLabel(leg)) + '</span>' : "") + gtButtonHTML(p.id, false) + '</div>';
    }).join("");
    const rest = svc.restaurantId ? getService(svc.restaurantId) : null;
    const hotel = svc.hotelId ? getService(svc.hotelId) : null;
    const restRow = rest ? '<div>🍽️ <b>' + esc(t("bdLunch")) + ':</b> ' + esc(placeText(rest, "name")) + (rest.phone ? ' • <a href="tel:' + esc(rest.phone) + '">' + esc(rest.phone) + '</a>' : "") + '</div>' : "";
    const hotelRow = hotel ? '<div>🏨 <b>' + esc(t("bdOvernight")) + ':</b> ' + esc(placeText(hotel, "name")) + (hotel.phone ? ' • <a href="tel:' + esc(hotel.phone) + '">' + esc(hotel.phone) + '</a>' : "") + '</div>' : "";
    return '<div class="day-plan"><h4>📅 ' + esc(t("day")) + ' ' + day + ' — ' + esc(govName) + '</h4>' + rows + restRow + hotelRow + builderMealsRowHTML(res, di) + '</div>';
  }).join("");
  const dayCats = [...new Set(res.dayLists.flat().map(id=>{ const p = getPlace(id); return p ? p.cat : null; }).filter(Boolean))];
  if(res.companions === "family" && dayCats.indexOf("family") < 0) dayCats.push("family");
  const pack = packingFor(res.type, dayCats);
  const packHTML = '<h3>🎒 ' + esc(t("packing")) + '</h3><ul class="pack-list">' + pack.map(x=>'<li>☑ ' + esc(x) + '</li>').join("") + '</ul>';
  const saveBtn = savedId
    ? '<a class="btn btn-teal" href="#/trip/' + savedId + '/day/1">✓ ' + esc(t("svViewTrips")) + '</a>'
    : '<button class="btn btn-teal" type="button" onclick="MG.saveBuilderTrip()">💾 ' + esc(t("bdSaveTrip")) + '</button>';
  return '<div class="panel" id="bd-result"><h2>✅ ' + esc(t("planReady")) + ' — ' + esc(typeName) + ' • ' + esc(govName) + '</h2>'
    + '<p class="muted">' + esc(compName) + ' • ' + res.people + ' ' + esc(t("travelers")) + ' • ' + res.days + ' ' + esc(t("days")) + '</p>'
    + '<p>' + costLine + ' ' + perPerson + '</p>' + budgetLine + notes
    + '<div class="map-shell" id="builder-map-shell"></div>'
    + daysHTML + packHTML
    + '<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">'
    + '<button class="btn btn-ghost" type="button" onclick="MG.builderEditInputs()">✏️ ' + esc(t("bdEditInputs")) + '</button>'
    + '<button class="btn btn-teal" type="button" onclick="MG.regeneratePlan()">🔄 ' + esc(t("bdRegenerate")) + '</button>'
    + saveBtn
    + '<button class="btn btn-ghost" type="button" onclick="window.print()">🖨 ' + esc(t("printPlan")) + '</button></div></div>';
}
/* Service stops (lunch restaurant / overnight hotel) on a saved trip's day
   view. They are real services from the bundle, shown with a verified phone
   link when one exists. */
function builderDayServicesHTML(tr, day){
  const ds = tr.dayServices && tr.dayServices[day - 1];
  if(!ds) return "";
  const rest = ds.restaurantId ? getService(ds.restaurantId) : null;
  const hotel = ds.hotelId ? getService(ds.hotelId) : null;
  if(!rest && !hotel) return "";
  let html = '<div class="day-services">';
  if(rest) html += '<div class="sv-row"><div class="sv-name"><b>🍽️ ' + esc(t("bdLunch")) + ': ' + esc(placeText(rest, "name")) + '</b><span>' + esc(rest.city || "") + (rest.phone ? ' • <a href="tel:' + esc(rest.phone) + '">' + esc(rest.phone) + '</a>' : "") + '</span></div></div>';
  if(hotel) html += '<div class="sv-row"><div class="sv-name"><b>🏨 ' + esc(t("bdOvernight")) + ': ' + esc(placeText(hotel, "name")) + '</b><span>' + esc(hotel.city || "") + (hotel.phone ? ' • <a href="tel:' + esc(hotel.phone) + '">' + esc(hotel.phone) + '</a>' : "") + '</span></div></div>';
  return html + '</div>';
}

/* ---------- trips (saved planner plans + a labelled sample trip) ---------- */
const DAY_SLOTS = ["09:00", "11:30", "14:00", "16:30"];
function slotEnd(start){
  const parts = String(start||"09:00").split(":");
  const h = (+parts[0]||0) + 2, m = +parts[1]||0;
  return String(h).padStart(2,"0")+":"+String(m).padStart(2,"0");
}
/* Saved trips live in ONE versioned localStorage key (mg_trips_v1).
   Older installs stored them under mg_trips: the first read migrates
   that list once (adds v:1 + source:"planner") and deletes the old key,
   so there is exactly one source of truth. */
const TRIPS_KEY = "trips_v1";
function getTrips(){
  let list = LS.get(TRIPS_KEY, null);
  if(list != null) return Array.isArray(list) ? list : [];
  const old = LS.get("trips", null);
  if(old == null) return [];
  const migrated = (Array.isArray(old) ? old : []).map(function(tr){
    tr.v = 1; if(!tr.source) tr.source = "planner"; return tr;
  });
  LS.set(TRIPS_KEY, migrated);
  try{ localStorage.removeItem("mg_trips"); }catch(e){}
  return migrated;
}
function saveTrips(list){ LS.set(TRIPS_KEY, list); }
function tripDates(days){
  // todayLocal() is the LOCAL calendar date (Cairo). Parse it as UTC
  // midnight ("Z") so toISOString() round-trips the same date in every
  // timezone — new Date("...T00:00:00") is LOCAL midnight, and toISOString()
  // then shifts it back a day east of UTC (Cairo is UTC+2).
  const start = todayLocal();
  const d = new Date(start+"T00:00:00Z"); d.setDate(d.getDate()+days-1);
  return { start: start, end: d.toISOString().slice(0,10) };
}
function fmtDate(iso){
  try{
    const d = new Date(iso+"T00:00:00");
    return d.toLocaleDateString(lang==="ar"?"ar-EG":"en-GB", { day:"numeric", month:"short" });
  }catch(e){ return iso; }
}
function tripFromPlan(plan){
  const dates = tripDates(plan.days);
  const days = (plan.dayLists||[]).map((list,i)=>{
    const dt = new Date(dates.start); dt.setDate(dt.getDate()+i);
    const stops = list.map((pid,j)=>({ placeId: pid, time: DAY_SLOTS[j] || "09:00" }));
    const govs = [...new Set(list.map(id=>{ const p=getPlace(id); return p?L(p.gov):""; }).filter(Boolean))];
    return { date: dt.toISOString().slice(0,10), title: govs.join(" + "), stops };
  });
  return {
    id: "trip-"+Date.now().toString(36),
    title: plan.title, city: plan.city || "",
    coverPlaceId: plan.coverPlaceId || (plan.dayLists[0] && plan.dayLists[0][0]) || "",
    startDate: dates.start, endDate: dates.end,
    days, createdAt: Date.now(), sample: false, source: "planner", v: 1
  };
}

/* ---------- saved-trip share link (Update 2, item A) ----------
   A saved trip is shared as a SELF-CONTAINED link: the trip (id, title,
   dates, days with place ids + times, meals, services, cuisine) is
   JSON-encoded in the URL hash (#/trip-shared/<base64url>). The preview
   is local-data-only, so localStorage cannot cross browsers — the link
   itself carries the trip, and a second signed-in (stub) user in a
   DIFFERENT browser context opens it and sees the identical trip
   (same id, same places, same meals, same map — the map renders from
   the same stops + bundled coords). Import is localStorage-only and
   never overwrites an existing trip with the same id: a stored trip
   wins (the user may have edited it after sharing). The payload is
   validated (object, string id, days array of stops with string
   placeIds); unknown place ids are dropped at render time by the
   existing day/map renderers ("unavailable", never invented). */
function tripSharePayload(tr){
  return { id: tr.id, title: tr.title, city: tr.city || "", coverPlaceId: tr.coverPlaceId || "",
    startDate: tr.startDate, endDate: tr.endDate,
    days: (tr.days || []).map(function(d){ return { date: d.date, title: d.title || "",
      stops: (d.stops || []).map(function(s){ return { placeId: s.placeId, time: s.time }; }),
      meals: d.meals || [] }; }),
    dayServices: tr.dayServices || null, cuisinePref: tr.cuisinePref || "any",
    seed: tr.seed || "",
    inputs: tr.inputs || null,
    adjacentIds: tr.adjacentIds || [], widened: !!tr.widened,
    source: tr.source || "planner", v: 1 };
}
function tripB64Encode(str){
  var bin = unescape(encodeURIComponent(str));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function tripB64Decode(b64url){
  var b64 = String(b64url || "").replace(/-/g, "+").replace(/_/g, "/");
  while(b64.length % 4) b64 += "=";
  return decodeURIComponent(escape(atob(b64)));
}
function encodeTripPayload(tr){
  try{ return tripB64Encode(JSON.stringify(tripSharePayload(tr))); }catch(e){ return ""; }
}
function decodeTripPayload(b64url){
  try{
    var o = JSON.parse(tripB64Decode(b64url));
    return isValidTripPayload(o) ? o : null;
  }catch(e){ return null; }
}
/* Shared payload validator (share link + JSON export): object, string
   id, days array of stops with string placeIds. */
function isValidTripPayload(o){
  if(!o || typeof o.id !== "string" || !o.id || !Array.isArray(o.days)) return false;
  return o.days.every(function(d){ return d && Array.isArray(d.stops)
    && d.stops.every(function(s){ return s && typeof s.placeId === "string"; }); });
}
/* ---------- trip export: JSON file + printable view (Update 2, item D) ----------
   The export is the SAME payload the share link carries (tripSharePayload),
   wrapped with app/version/exportedAt — so an exported file re-imports to
   the identical trip (importTripJSON). The download is a local Blob;
   nothing is uploaded anywhere. The printable view is the day view
   itself (window.print; the preview badge is hidden in print CSS). */
function tripExportJSON(tr){
  return JSON.stringify({ app: "MasrGuide", preview: "update2", version: 1,
    exportedAt: new Date().toISOString(), trip: tripSharePayload(tr) }, null, 2);
}
function importTripJSON(text){
  try{
    var o = JSON.parse(text);
    var payload = (o && o.trip) ? o.trip : o;
    if(!isValidTripPayload(payload)) return null;
    return importSharedTrip(payload);
  }catch(e){ return null; }
}
function exportTrip(id){
  var tr = null;
  getTrips().forEach(function(x){ if(x.id === id) tr = x; });
  if(!tr) return false;
  var json = tripExportJSON(tr);
  logEvent("trip_exported", { id: tr.id });
  toast(t("exExported"));
  try{
    var blob = new Blob([json], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = tr.id + ".json";
    document.body.appendChild(a); a.click();
    setTimeout(function(){ try{ URL.revokeObjectURL(a.href); }catch(e){} a.remove(); }, 500);
    return true;
  }catch(e){ return false; }
}
function printTrip(){
  try{ window.print(); return true; }catch(e){ return false; }
}
function tripShareURL(tr){
  var enc = encodeTripPayload(tr);
  if(!enc) return "";
  return location.href.split("#")[0] + "#/trip-shared/" + enc;
}
function importSharedTrip(payload){
  if(!payload) return null;
  var trips = getTrips();
  var existing = trips.find(function(x){ return x.id === payload.id; });
  if(existing) return existing;
  var tr = { id: payload.id, title: payload.title, city: payload.city || "",
    coverPlaceId: payload.coverPlaceId || "", startDate: payload.startDate, endDate: payload.endDate,
    days: payload.days, dayServices: payload.dayServices || null,
    cuisinePref: payload.cuisinePref || "any", seed: payload.seed || "",
    inputs: payload.inputs || null,
    adjacentIds: payload.adjacentIds || [], widened: !!payload.widened,
    createdAt: Date.now(), sample: false, source: payload.source || "shared", sharedVia: "link", v: 1 };
  trips.push(tr); saveTrips(trips);
  return tr;
}
function renderSharedTrip(enc){
  var payload = decodeTripPayload(enc || "");
  if(!payload){ toast(t("shTripInvalid")); location.hash = "#/trips"; return; }
  var tr = importSharedTrip(payload);
  if(!tr){ toast(t("shTripInvalid")); location.hash = "#/trips"; return; }
  toast(t("shTripImported"));
  location.hash = "#/trip/" + tr.id + "/day/1";
}
function shareTrip(id){
  var tr = null;
  getTrips().forEach(function(x){ if(x.id === id) tr = x; });
  if(!tr) return Promise.resolve(false);
  var url = tripShareURL(tr);
  if(!url) return Promise.resolve(false);
  var msg = document.getElementById("trip-share-msg");
  function showCopied(){ if(msg) msg.textContent = t("shTripCopied"); toast(t("shTripCopied")); logEvent("trip_shared", { id: tr.id }); }
  function showManual(){ if(msg) msg.textContent = t("shTripCopyManual") + " " + url; toast(t("shTripCopyManual")); }
  function legacyCopy(){
    try{
      var ta = document.createElement("textarea");
      ta.value = url; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      var okc = false;
      try{ okc = document.execCommand("copy"); }catch(e){ okc = false; }
      document.body.removeChild(ta);
      return !!okc;
    }catch(e){ return false; }
  }
  function copyFallback(){
    if(navigator.clipboard && navigator.clipboard.writeText){
      return navigator.clipboard.writeText(url).then(function(){ showCopied(); return true; }, function(){
        if(legacyCopy()){ showCopied(); return true; }
        showManual(); return false;
      });
    }
    if(legacyCopy()){ showCopied(); return Promise.resolve(true); }
    showManual(); return Promise.resolve(false);
  }
  if(navigator.share){
    return navigator.share({ title: typeof tr.title === "string" ? tr.title : L(tr.title),
      text: (typeof tr.title === "string" ? tr.title : L(tr.title)) + " — " + tr.startDate + " → " + tr.endDate,
      url: url }).then(function(){ logEvent("trip_shared", { id: tr.id }); return true; }, function(err){
      if(err && err.name === "AbortError") return false;
      return copyFallback();
    });
  }
  return copyFallback();
}

/* ---------- saved outings: today + friends -> #/trips (2026-11-28) ----------
   An outing (3 suggestions + 1 alternative) saves as a ONE-DAY trip in the
   same versioned store as planner trips (mg_trips_v1): place IDs only,
   rendered from the live data bundle — never a second copy of place data.
   Auto-name comes from the places themselves; the owner renames it in the
   trip editor. Saving the same outing twice does NOT duplicate it: the
   results screen then shows a "view in My trips" link to the saved trip. */

/* Auto-name from the places: first place name + " + N places". */
function outingTitleFromPlaces(ids){
  const names = ids.map(id=>{ const p=getPlace(id); return p?placeText(p,"name"):""; }).filter(Boolean);
  if(!names.length) return t("trips");
  if(names.length===1) return names[0];
  return names[0]+" + "+(names.length-1)+" "+t("places");
}
function tripFromOuting(ids, source, meals){
  const dates = tripDates(1);
  const govs = [...new Set(ids.map(id=>{ const p=getPlace(id); return p?L(p.gov):""; }).filter(Boolean))];
  return {
    id: "trip-"+Date.now().toString(36),
    title: outingTitleFromPlaces(ids),
    city: (getPlace(ids[0]) ? getPlace(ids[0]).city : ""),
    coverPlaceId: ids[0] || "",
    startDate: dates.start, endDate: dates.end,
    days: [{ date: dates.start, title: govs.join(" + "), stops: ids.map((pid,j)=>({ placeId: pid, time: DAY_SLOTS[j] || "09:00" })), meals: meals || [] }],
    createdAt: Date.now(), sample: false, source: source, v: 1
  };
}
/* The saved trip id for this exact outing (same source + same ordered
   place ids), or null — used to dedupe saves and to swap the save button
   for a "view" link once saved. */
function outingSavedId(ids, source){
  const clean = (ids||[]).filter(id=>getPlace(id));
  if(!clean.length) return null;
  const trips = getTrips();
  const found = trips.find(x=>!x.sample && x.source===source && x.days.length===1
    && x.days[0].stops.map(s=>s.placeId).join(",")===clean.join(","));
  return found ? found.id : null;
}
function saveOuting(ids, source, meals){
  const clean = (ids||[]).filter(id=>getPlace(id));   /* real places only */
  if(!clean.length) return null;
  const dup = outingSavedId(clean, source);
  if(dup){ toast(t("svAlreadySaved")); return getTrips().find(x=>x.id===dup) || null; }
  const tr = tripFromOuting(clean, source, meals);
  const trips = getTrips();
  trips.push(tr); saveTrips(trips);
  logEvent("outing_saved", { source: source });
  toast(t("svSaved"));
  return tr;
}
function saveTodayOuting(){
  /* A0: save EXACTLY what is on screen (the cached result) — never a
     fresh generate. The meals served are recorded in the module history
     so the next outing picks different restaurants. */
  const res = todayCurrentResult();
  const ids = res.picks.map(v=>v.place.id).concat(res.alt ? [res.alt.place.id] : []);
  const tr = saveOuting(ids, "today", buildOutingMeals(todayAns, ids[0], "today"));
  if(tr){
    fillSavedOutingMeals(tr, todayAns, ids[0]);
    const mk = (tr.days[0].meals || []).map(function(m){ return m.restaurant ? mealRestKey(m.restaurant) : null; }).filter(Boolean);
    varietyRecordMeals(varietyUserId(), todayOutingKey(todayAns), mk);
  }
  renderToday();
}
function saveFriendsOuting(){
  /* A0: save EXACTLY what is on screen (the cached result). */
  const res = friendsCurrentResult();
  const ids = res.picks.map(v=>v.place.id).concat(res.alt ? [res.alt.place.id] : []);
  const tr = saveOuting(ids, "friends", buildOutingMeals(friendsAns, ids[0], "friends"));
  if(tr){
    fillSavedOutingMeals(tr, friendsAns, ids[0]);
    const mk = (tr.days[0].meals || []).map(function(m){ return m.restaurant ? mealRestKey(m.restaurant) : null; }).filter(Boolean);
    varietyRecordMeals(varietyUserId(), friendsOutingKey(friendsAns), mk);
  }
  renderFriends();
}
/* Save button on a results screen, or a "view in My trips" link when this
   exact outing is already saved. */
function outingSaveBtnHTML(res, source){
  const ids = res.picks.map(v=>v.place.id).concat(res.alt ? [res.alt.place.id] : []);
  const savedId = outingSavedId(ids, source);
  if(savedId) return '<a class="btn btn-teal" href="#/trip/'+savedId+'/day/1">✓ '+esc(t("svViewTrips"))+'</a> ';
  const fn = source==="today" ? "MG.saveTodayOuting()" : "MG.saveFriendsOuting()";
  return '<button class="btn btn-teal" type="button" onclick="'+fn+'">💾 '+esc(t("svSaveOuting"))+'</button> ';
}
/* Home strip: saved trips live in ONE place (#/trips). */
/* Sample trip: real top-rated Cairo places WITH coordinates (so the map
   can pin them). Giza Pyramids has no coordinates in the data, so it is
   the trip cover photo only — never a stop. Day titles are real Cairo
   quarter names. */
const SAMPLE_TRIP_DAYS = [
  { title: { ar: "القاهرة الإسلامية", en: "Islamic Cairo" }, stops: ["sultan-hassan-mosque", "al-rifai-mosque", "ibn-tulun-mosque"] },
  { title: { ar: "القاهرة القبطية", en: "Coptic Cairo" }, stops: ["abu-serga-church", "coptic-museum", "nmec"] },
  { title: { ar: "وسط البلد", en: "Downtown Cairo" }, stops: ["al-hussein-mosque", "islamic-art-museum", "abdeen-palace"] }
];
function buildSampleTrip(){
  const dates = tripDates(3);
  const days = SAMPLE_TRIP_DAYS.map((d,i)=>{
    const dt = new Date(dates.start); dt.setDate(dt.getDate()+i);
    return { date: dt.toISOString().slice(0,10), title: d.title, stops: d.stops.map((pid,j)=>({ placeId: pid, time: DAY_SLOTS[j] })) };
  });
  return { id: "trip-sample-cairo", title: { ar: "القاهرة في ٣ أيام", en: "Cairo in 3 Days" },
    city: { ar: "القاهرة", en: "Cairo" }, coverPlaceId: "giza-pyramids",
    startDate: dates.start, endDate: dates.end, days, createdAt: 0, sample: true, source: "planner", v: 1 };
}
function listTrips(){
  const saved = getTrips();
  if(saved.length) return saved;
  if(LS.get("sampleDismissed", false)) return [];
  const s = buildSampleTrip();
  if(!s.days.every(d=>d.stops.every(st=>getPlace(st.placeId)))) return [];
  saveTrips([s]);
  return [s];
}
function dayTitle(tr, day){
  const d = tr.days[day-1];
  if(!d) return "";
  if(typeof d.title==="string") return d.title;
  if(d.title) return L(d.title);
  const govs = [...new Set(d.stops.map(st=>{ const p=getPlace(st.placeId); return p?L(p.gov):""; }).filter(Boolean))];
  return govs.join(" + ");
}
function dayCity(tr, day){
  const d = tr.days[day-1];
  if(!d || !d.stops.length) return "";
  const p = getPlace(d.stops[0].placeId);
  return p ? L(p.city) : "";
}
function legInfo(a, b){
  const km = havKm(a, b);
  if(!km) return null;
  const walk = km <= 1.5;
  const mins = Math.max(1, Math.round(walk ? km/5*60 : km/30*60));
  return { km, mins, mode: walk ? "walk" : "ride" };
}
function legLabel(leg){
  if(!leg) return "";
  const unit = leg.mode==="walk" ? t("walkMin") : t("rideMin");
  return leg.mins + " " + unit + " • " + leg.km.toFixed(1) + " " + t("kmUnit");
}
function dayTotalKm(stops){
  let total = 0;
  for(let i=1;i<stops.length;i++){
    const a = getPlace(stops[i-1].placeId), b = getPlace(stops[i].placeId);
    if(a && b) total += havKm(a,b);
  }
  return total;
}
function nowStopIndex(tr, dayIdx){
  const d = tr.days[dayIdx];
  if(!d) return -1;
  const today = new Date().toISOString().slice(0,10);
  if(d.date !== today) return -1;
  const now = new Date();
  const mins = now.getHours()*60 + now.getMinutes();
  for(let i=0;i<d.stops.length;i++){
    const parts = d.stops[i].time.split(":");
    const s = (+parts[0])*60 + (+parts[1]||0);
    if(mins>=s && mins<s+120) return i;
  }
  return -1;
}
function tripCard(tr){
  const totalStops = tr.days.reduce((n,d)=>n+d.stops.length,0);
  const cover = getPlace(tr.coverPlaceId || (tr.days[0] && tr.days[0].stops[0] && tr.days[0].stops[0].placeId));
  const ph = cover ? placePhotos(cover)[0] : null;
  /* Stop numbers (1..N): the old 3-char city codes truncated every label
     to "الق" (all stops are in Cairo) and were unreadable. The full place
     name stays in the title attribute. */
  const codes = tr.days.flatMap(d=>d.stops).map((st,i)=>String(i+1));
  const codeTitles = tr.days.flatMap(d=>d.stops).map(st=>{
    const p = getPlace(st.placeId);
    return p ? placeText(p,"name") : "";
  });
  const title = typeof tr.title==="string" ? tr.title : L(tr.title);
  const city = typeof tr.city==="string" ? tr.city : L(tr.city);
  return '<article class="trip-card" onclick="location.hash=\'#/trip/'+tr.id+'/day/1\'">'
    + '<div class="trip-cover">'
    + (ph ? '<img src="'+esc(ph.thumb||ph.url)+'" alt="" loading="lazy" onerror="this.remove()">' : "")
    + (tr.sample ? '<span class="trip-sample">'+esc(t("sampleTrip"))+'</span>' : "")
    + '<span class="trip-dates">'+esc(fmtDate(tr.startDate))+' — '+esc(fmtDate(tr.endDate))+'</span></div>'
    + '<div class="trip-body"><h3>'+esc(title)+'</h3>'
    + '<div class="trip-meta">'+esc(city)+' • '+tr.days.length+' '+t("days")+' • '+totalStops+' '+t("stops")+'</div>'
    + '<div class="trip-progress">'+codes.map((c,i)=>'<span class="tp-dot'+(i===0?" done":"")+'" style="left:'+(codes.length>1 ? (i/(codes.length-1)*100) : 50)+'%"></span>').join("")+'</div>'
    + '<div class="trip-stop-codes">'+codes.map((c,i)=>'<span style="left:'+(codes.length>1 ? (i/(codes.length-1)*100) : 50)+'%" title="'+esc(codeTitles[i]||"")+'">'+esc(c)+'</span>').join("")+'</div>'
    + '<div class="trip-actions"><button class="btn btn-teal" type="button" onclick="event.stopPropagation();location.hash=\'#/trip/'+tr.id+'/day/1\'">'+t("viewDayPlan")+'</button>'
    + '<button class="btn btn-ghost" type="button" onclick="event.stopPropagation();location.hash=\'#/trip/'+tr.id+'/map/1\'">'+t("viewMap")+'</button>'
    + '<button class="btn btn-ghost" type="button" onclick="event.stopPropagation();location.hash=\'#/trip/'+tr.id+'/edit\'">✏️ '+t("svEditTrip")+'</button></div>'
    + '</div></article>';
}
function renderTrips(){
  const trips = listTrips();
  let html = '<div class="wrap"><section class="section"><div class="trips-head"><h2>'+t("trips")+'</h2>'
    + '<button class="add-trip-btn" type="button" onclick="location.hash=\'#/planner\'" aria-label="+">+</button></div>';
  if(!trips.length){
    html += '<div class="panel"><p class="muted">'+t("noTripsYet")+'</p>'
      + '<button class="btn btn-teal" type="button" onclick="location.hash=\'#/planner\'">'+t("startPlanning")+'</button></div>';
  } else {
    if(trips.some(x=>x.sample)) html += '<p class="muted small">ℹ️ '+t("sampleTripNote")+'</p>';
    html += trips.map(tripCard).join("");
    html += '<p class="muted small">💾 '+t("svSavedTripNote")+'</p>';
  }
  html += '</section></div>';
  $("#view").innerHTML = html;
  try{ window.scrollTo(0,0); }catch(e){}
}
function delTrip(id){
  const all = getTrips();
  const wasSample = all.some(x=>x.id===id && x.sample);
  if(wasSample) LS.set("sampleDismissed", true);
  saveTrips(all.filter(x=>x.id!==id));
  location.hash = "#/trips";
}
function optimizeDay(id, day){
  const trips = getTrips();
  const tr = trips.find(x=>x.id===id);
  if(!tr || !tr.days[day-1] || tr.days[day-1].stops.length < 3) return;
  const d = tr.days[day-1];
  const remaining = d.stops.slice(1);
  const ordered = [d.stops[0]];
  while(remaining.length){
    const last = getPlace(ordered[ordered.length-1].placeId);
    let best = 0, bestKm = Infinity;
    remaining.forEach((st,i)=>{
      const p = getPlace(st.placeId);
      const km = (last && p) ? havKm(last, p) : 0;
      if(km < bestKm){ bestKm = km; best = i; }
    });
    ordered.push(remaining.splice(best,1)[0]);
  }
  d.stops = ordered;
  d.stops.forEach((st,i)=>{ st.time = DAY_SLOTS[i] || "09:00"; });
  saveTrips(trips);
  toast(t("routeOptimized"));
  renderTripMap(id, day);
}

/* ---------- saved-trip editor (#/trip/:id/edit) ----------
   Every edit writes to mg_trips_v1 immediately and re-renders, so the
   change is visible at once. Stops store place IDs only; the editor
   renders names/prices/hours from the live data bundle, and a stop whose
   place no longer exists shows as unavailable (never invented). */
function findTrip(id){ return getTrips().find(x=>x.id===id) || null; }
function updateTrip(tr){
  const all = getTrips();
  const i = all.findIndex(x=>x.id===tr.id);
  if(i>=0){ all[i]=tr; saveTrips(all); }
  return tr;
}
function renameTrip(id, title){
  const tr = findTrip(id); if(!tr) return false;
  title = String(title||"").trim(); if(!title) return false;
  tr.title = title; updateTrip(tr); toast(t("svEditSaved")); return true;
}
function tripRemoveStop(id, day, idx){
  const tr = findTrip(id); if(!tr || !tr.days[day-1]) return false;
  tr.days[day-1].stops.splice(idx, 1);
  tr.days[day-1].stops.forEach((st,i)=>{ st.time = DAY_SLOTS[i] || "09:00"; });
  updateTrip(tr); toast(t("svPlaceRemoved")); return true;
}
function tripMoveStop(id, day, idx, dir){
  const tr = findTrip(id); if(!tr || !tr.days[day-1]) return false;
  const stops = tr.days[day-1].stops, j = idx+dir;
  if(idx<0 || idx>=stops.length || j<0 || j>=stops.length) return false;
  const tmp = stops[idx]; stops[idx] = stops[j]; stops[j] = tmp;
  stops.forEach((st,i)=>{ st.time = DAY_SLOTS[i] || "09:00"; });
  updateTrip(tr); return true;
}
function tripAddStop(id, day, placeId){
  const tr = findTrip(id); if(!tr || !tr.days[day-1]) return false;
  const p = getPlace(placeId); if(!p) return false;
  if(tr.days[day-1].stops.some(s=>s.placeId===placeId)) return false;
  tr.days[day-1].stops.push({ placeId, time: DAY_SLOTS[tr.days[day-1].stops.length] || "09:00" });
  updateTrip(tr); toast(t("svPlaceAdded")); return true;
}
function tripSetStart(id, iso){
  const tr = findTrip(id); if(!tr) return false;
  const d = new Date(iso+"T00:00:00Z"); if(isNaN(d)) return false;
  tr.startDate = iso;
  tr.days.forEach((dd,i)=>{ const dt = new Date(d); dt.setDate(dt.getDate()+i); dd.date = dt.toISOString().slice(0,10); });
  const end = new Date(d); end.setDate(end.getDate()+tr.days.length-1);
  tr.endDate = end.toISOString().slice(0,10);
  updateTrip(tr); toast(t("svEditSaved")); return true;
}
function tripAddDay(id){
  const tr = findTrip(id); if(!tr) return false;
  const last = new Date(tr.days[tr.days.length-1].date+"T00:00:00Z");
  last.setDate(last.getDate()+1);
  tr.days.push({ date: last.toISOString().slice(0,10), title: "", stops: [] });
  const end = new Date(tr.startDate+"T00:00:00Z"); end.setDate(end.getDate()+tr.days.length-1);
  tr.endDate = end.toISOString().slice(0,10);
  updateTrip(tr); toast(t("svEditSaved")); return true;
}
function tripRemoveDay(id, day){
  const tr = findTrip(id); if(!tr || tr.days.length<=1 || !tr.days[day-1]) return false;
  if(tr.days[day-1].stops.length) return false;   /* only empty days */
  tr.days.splice(day-1, 1);
  tr.days.forEach((dd,i)=>{ const dt = new Date(tr.startDate+"T00:00:00Z"); dt.setDate(dt.getDate()+i); dd.date = dt.toISOString().slice(0,10); });
  const end = new Date(tr.startDate+"T00:00:00Z"); end.setDate(end.getDate()+tr.days.length-1);
  tr.endDate = end.toISOString().slice(0,10);
  updateTrip(tr); toast(t("svEditSaved")); return true;
}
/* UI wrappers: mutate, then re-render the editor so the change is visible. */
function tripRemoveStopUI(id, day, idx){ if(tripRemoveStop(id, day, idx)) renderTripEdit(id); }
function tripMoveStopUI(id, day, idx, dir){ if(tripMoveStop(id, day, idx, dir)) renderTripEdit(id); }
function tripAddStopUI(id, day, pid){ if(tripAddStop(id, day, pid)) renderTripEdit(id); }
function tripAddDayUI(id){ if(tripAddDay(id)) renderTripEdit(id); }
function tripRemoveDayUI(id, day){ if(tripRemoveDay(id, day)) renderTripEdit(id); }
function tripSetStartUI(id, iso){ if(tripSetStart(id, iso)) renderTripEdit(id); }
function renderTripEdit(id){
  const tr = findTrip(id);
  if(!tr){ location.hash = "#/trips"; return; }
  const title = typeof tr.title==="string" ? tr.title : L(tr.title);
  let html = '<div class="wrap"><section class="section">'
    + '<p><a href="#/trip/'+tr.id+'/day/1">← '+esc(title)+'</a></p>'
    + '<h2>✏️ '+esc(t("svEditTrip"))+'</h2>'
    + '<div class="panel"><label>'+esc(t("svRename"))+'</label>'
    + '<input class="sv-input" id="sv-title" value="'+esc(title)+'" placeholder="'+esc(t("svRenamePh"))+'" onchange="MG.renameTrip(\''+tr.id+'\', this.value)">'
    + '<div style="margin-top:12px"><label>'+esc(t("svStartDate"))+'</label>'
    + '<input class="sv-input" id="sv-start" type="date" value="'+esc(tr.startDate)+'" onchange="MG.tripSetStartUI(\''+tr.id+'\', this.value)"></div>'
    + '<p class="muted small" style="margin-top:12px">💾 '+esc(t("svSavedTripNote"))+'</p></div>';
  tr.days.forEach(function(d, di){
    const day = di+1;
    html += '<div class="panel"><div class="stops-head"><div><h3 style="margin:0">'+esc(t("day"))+' '+day+' • '+esc(fmtDate(d.date))+'</h3>'
      + '<div class="muted small">'+esc(dayTitle(tr, day)||"")+'</div></div>'
      + (tr.days.length>1 && !d.stops.length ? '<button class="btn btn-sm btn-danger" type="button" onclick="MG.tripRemoveDayUI(\''+tr.id+'\','+day+')">'+esc(t("svRemoveDay"))+'</button>' : '')
      + '</div>';
    if(!d.stops.length) html += '<p class="muted">'+esc(t("svDayEmpty"))+'</p>';
    d.stops.forEach(function(st, si){
      const p = getPlace(st.placeId);
      if(!p){
        html += '<div class="sv-row"><div class="sv-name"><b>'+esc(t("svUnavailable"))+'</b></div>'
          + '<button class="btn btn-sm btn-danger" type="button" onclick="MG.tripRemoveStopUI(\''+tr.id+'\','+day+','+si+')">'+esc(t("svRemoveStop"))+'</button></div>';
        return;
      }
      html += '<div class="sv-row"><div class="sv-name"><b>'+esc(placeText(p,"name"))+'</b><span>'+esc(L(p.city))+' • '+esc(priceLabel(p))+'</span></div>'
        + '<button class="sv-mv" type="button" aria-label="'+esc(t("svMoveUp"))+'" '+(si===0?"disabled":"")+' onclick="MG.tripMoveStopUI(\''+tr.id+'\','+day+','+si+',-1)">↑</button>'
        + '<button class="sv-mv" type="button" aria-label="'+esc(t("svMoveDown"))+'" '+(si===d.stops.length-1?"disabled":"")+' onclick="MG.tripMoveStopUI(\''+tr.id+'\','+day+','+si+',1)">↓</button>'
        + '<button class="btn btn-sm btn-danger" type="button" onclick="MG.tripRemoveStopUI(\''+tr.id+'\','+day+','+si+')">'+esc(t("svRemoveStop"))+'</button></div>';
    });
    html += '<div style="margin-top:10px"><label>'+esc(t("svAddPlace"))+'</label>'
      + '<input class="sv-input" id="sv-add-'+day+'" placeholder="'+esc(t("svAddPlacePh"))+'" oninput="MG.tripAddFilter(\''+tr.id+'\','+day+',this.value)">'
      + '<div class="sv-add-list" id="sv-add-list-'+day+'"></div></div></div>';
  });
  html += '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-teal" type="button" onclick="MG.tripAddDayUI(\''+tr.id+'\')">+ '+esc(t("svAddDay"))+'</button>'
    + '<button class="btn btn-ghost" type="button" onclick="location.hash=\'#/trip/'+tr.id+'/day/1\'">'+esc(t("svDone"))+'</button>'
    + '<button class="btn btn-danger" type="button" onclick="MG.delTrip(\''+tr.id+'\')">'+esc(t("deleteTrip"))+'</button></div>'
    + '</section></div>';
  $("#view").innerHTML = html;
  try{ window.scrollTo(0,0); }catch(e){}
}
/* Add-place search: real places only, Arabic-normalized (diacritics,
   hamzas, ة/ه, ي/ى ignored — same normAr as the smart search), places
   already in the day excluded, max 8 hits. */
function tripAddFilter(id, day, q){
  const box = document.getElementById("sv-add-list-"+day);
  if(!box) return;
  q = normAr(q||"").trim();
  if(q.length < 2){ box.innerHTML = ""; return; }
  const tr = findTrip(id);
  const inDay = tr && tr.days[day-1] ? new Set(tr.days[day-1].stops.map(s=>s.placeId)) : new Set();
  const hits = places.filter(p=>!inDay.has(p.id)
    && normAr(placeText(p,"name")+" "+L(p.city)+" "+L(p.gov)).includes(q)).slice(0,8);
  box.innerHTML = hits.length
    ? hits.map(p=>'<button class="btn btn-ghost btn-block" type="button" style="text-align:start" onclick="MG.tripAddStopUI(\''+id+'\','+day+',\''+p.id+'\')">+ '+esc(placeText(p,"name"))+' — '+esc(L(p.city))+'</button>').join("")
    : '<p class="muted small">'+esc(t("svNoMatchAdd"))+'</p>';
}

/* ---------- trip map (Leaflet + OSM, SVG schematic fallback) ---------- */
let _leafletLoading = null;
/* Leaflet CDNs in order: jsDelivr first, unpkg as fallback. */
const LEAFLET_CDNS = [
  { css: "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css", js: "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js" },
  { css: "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css", js: "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" }
];
/* Load Leaflet with CDN fallback. The old loader had two live defects:
   a 6s timeout that could resolve "failed" while the script was still
   loading, and a cached promise that never retried — so the map stayed on
   the SVG schematic forever. Now a failure clears the cache (the next map
   visit retries), and the schematic shows a "loading the real map" note
   until the load actually fails. */
function loadLeaflet(){
  if(window.L) return Promise.resolve(true);
  if(_leafletLoading) return _leafletLoading;
  _leafletLoading = new Promise((resolve)=>{
    let i = 0, done = false;
    const fail = ()=>{ if(!done){ done = true; _leafletLoading = null; resolve(false); } };
    const tryNext = ()=>{
      if(done) return;
      if(i >= LEAFLET_CDNS.length) return fail();
      const cdn = LEAFLET_CDNS[i++];
      try{
        const link = document.createElement("link");
        link.rel = "stylesheet"; link.href = cdn.css;
        document.head.appendChild(link);
        const s = document.createElement("script");
        s.src = cdn.js;
        s.onload = ()=>{ if(!done){ if(window.L){ done = true; resolve(true); } else tryNext(); } };
        s.onerror = ()=>tryNext();
        document.head.appendChild(s);
      }catch(e){ tryNext(); }
    };
    tryNext();
    /* Guard against a hung request (no load, no error): fail after 20s so
       the schematic note can switch to the offline label. A normal CDN
       load finishes in seconds, well before this. */
    setTimeout(()=>{ if(!done){ if(window.L){ done = true; resolve(true); } else fail(); } }, 20000);
  });
  return _leafletLoading;
}
function renderSchematicMap(shell, stops, noteKey){
  if(!shell) return;
  const W = 400, H = 340, PAD = 36;
  const lats = stops.map(p=>p.lat), lngs = stops.map(p=>p.lng);
  const minLat = Math.min.apply(null,lats), maxLat = Math.max.apply(null,lats);
  const minLng = Math.min.apply(null,lngs), maxLng = Math.max.apply(null,lngs);
  const spanLat = Math.max(0.001, maxLat-minLat), spanLng = Math.max(0.001, maxLng-minLng);
  const xy = stops.map(p=>({
    x: PAD + (p.lng-minLng)/spanLng*(W-2*PAD),
    y: PAD + (1-(p.lat-minLat)/spanLat)*(H-2*PAD)
  }));
  const pts = xy.map(o=>o.x.toFixed(1)+","+o.y.toFixed(1)).join(" ");
  shell.innerHTML = '<svg class="map-schematic" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(t("mapNote"))+'">'
    + '<rect width="'+W+'" height="'+H+'" fill="#efe9d8"/>'
    + '<g stroke="#d9cba6" stroke-width="10" stroke-linecap="round"><path d="M0 90 H400 M0 210 H400 M90 0 V340 M250 0 V340"/></g>'
    + '<g stroke="#ffffff" stroke-width="2"><path d="M0 90 H400 M0 210 H400 M90 0 V340 M250 0 V340"/></g>'
    + '<rect x="270" y="230" width="110" height="80" rx="8" fill="#cfe3c0" opacity=".7"/>'
    + '<polyline class="map-route" points="'+pts+'" fill="none" stroke="#5b3a1e" stroke-width="3" stroke-dasharray="8 6"/>'
    + xy.map((o,i)=>'<g class="map-pin"><rect x="'+(o.x-14)+'" y="'+(o.y-14)+'" width="28" height="28" rx="8" fill="'+(i===0?"#c9a227":"#5b3a1e")+'" stroke="#fff" stroke-width="2"/><text x="'+o.x+'" y="'+(o.y+5)+'" text-anchor="middle" font-size="14" font-weight="bold" fill="#fff">'+(i+1)+'</text></g>').join("")
    + '</svg><span class="map-note">'+esc(t(noteKey || "mapNote"))+'</span>';
}
/* shellId: "trip-map-shell" (default, saved-trip map view) or
   "builder-map-shell" (automatic builder result — exactly one map per
   result, all days flattened). The inner Leaflet div id follows the shell
   so the two never collide. */
function initTripMap(stops, shellId){
  shellId = shellId || "trip-map-shell";
  const mapId = shellId === "builder-map-shell" ? "builder-map" : "trip-map";
  const shell = $("#" + shellId);
  if(!shell) return;
  const withCoords = stops.filter(p=>p.lat!=null && p.lng!=null);
  if(!withCoords.length){
    shell.innerHTML = '<div style="padding:20px" class="muted">'+t("noResults")+'</div>';
    return;
  }
  /* Schematic first (instant, works offline); Leaflet upgrades it when loaded.
     The note says "loading the real map" until the load actually fails. */
  renderSchematicMap(shell, withCoords, "mapLoading");
  loadLeaflet().then(ok=>{
    const shellNow = $("#" + shellId);
    if(!shellNow) return;
    if(!ok || !window.L){ renderSchematicMap(shellNow, withCoords, "mapNote"); return; }
    shellNow.innerHTML = '<div id="' + mapId + '" style="height:340px"></div>';
    const el = $("#" + mapId);
    if(!el) return;
    try{
      const map = window.L.map(el, { scrollWheelZoom: false }).setView([withCoords[0].lat, withCoords[0].lng], 13);
      window.L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      }).addTo(map);
      const latlngs = [];
      withCoords.forEach((p,i)=>{
        const icon = window.L.divIcon({ className: "", html: '<div class="map-pin" style="background:'+(i===0?"#c9a227":"#5b3a1e")+';color:#fff;width:28px;height:28px;border-radius:8px;display:flex;align-items:center;justify-content:center;font-weight:900;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35)">'+(i+1)+'</div>', iconSize: [28,28], iconAnchor: [14,14] });
        window.L.marker([p.lat, p.lng], { icon }).addTo(map).bindPopup(esc(placeText(p,"name")));
        latlngs.push([p.lat, p.lng]);
      });
      if(latlngs.length>1){
        window.L.polyline(latlngs, { color: "#5b3a1e", weight: 3, dashArray: "8 6", className: "map-route" }).addTo(map);
        map.fitBounds(window.L.latLngBounds(latlngs).pad(0.25));
      }
      el.setAttribute("data-leaflet", "1");
    }catch(e){ renderSchematicMap(shellNow, withCoords, "mapNote"); }
  });
}
function renderTripMap(id, day){
  const tr = listTrips().find(x=>x.id===id);
  if(!tr){ location.hash = "#/trips"; return; }
  day = Math.max(1, Math.min(tr.days.length, day||1));
  const d = tr.days[day-1];
  const stops = d.stops.map(st=>getPlace(st.placeId)).filter(Boolean);
  /* Builder service stops (lunch restaurant / overnight hotel) ride on the
     same map, after the place stops, numbered in sequence. */
  const ds = tr.dayServices && tr.dayServices[day - 1];
  const svcStops = [];
  if(ds){
    [ds.restaurantId, ds.hotelId].forEach(sid=>{
      const s = sid ? getService(sid) : null;
      if(s && s.lat != null && s.lng != null) svcStops.push(s);
    });
  }
  const totalKm = dayTotalKm(d.stops);
  const nowIdx = nowStopIndex(tr, day-1);
  const city = dayCity(tr, day);
  const html = '<div class="wrap"><section class="section">'
    + '<div class="trip-map-bar"><button class="back-btn" type="button" onclick="location.hash=\'#/trip/'+tr.id+'/day/'+day+'\'">←</button>'
    + '<span class="day-pill">'+t("day").toUpperCase()+' '+pad2(day)+' | '+esc(city)+', EG</span>'
    + '<button class="back-btn" type="button" style="margin-inline-start:auto" onclick="location.hash=\'#/trip/'+tr.id+'/day/'+day+'\'" aria-label="'+esc(t("viewDayPlan"))+'">📅</button></div>'
    + '<div class="map-shell" id="trip-map-shell"><div id="trip-map" style="height:340px"></div></div>'
    + '<div class="stops-sheet"><div class="stops-head"><div><h2>'+t("todaysStops")+'</h2><div class="muted">'+d.stops.length+' '+t("places")+' • '+totalKm.toFixed(1)+' '+t("kmUnit")+'</div></div>'
    + '<button class="opt-link" type="button" onclick="MG.optimizeDay(\''+tr.id+'\','+day+')">'+t("optimizeRoute")+'</button></div>'
    + d.stops.map((st,i)=>{
        const p = getPlace(st.placeId);
        if(!p) return "";
        const isNow = i===nowIdx;
        return '<div class="stop-row'+(isNow?" now":"")+'"><span class="stop-num">'+(i+1)+'</span>'
          + '<div class="stop-info"><b>'+esc(placeText(p,"name"))+'</b><span>'+esc(st.time)+' - '+esc(slotEnd(st.time))+'</span></div>'
          + (isNow && mapsUrl(p) != null ? '<button class="stop-nav" type="button" onclick="window.open(\''+mapsUrl(p)+'\',\'_blank\')" aria-label="➤">➤</button>'
                   : '<span class="stop-clock">◷</span>')
          + '</div>';
      }).join("")
    + svcStops.map((s, k)=>{
        const label = s.id === ds.restaurantId ? t("bdLunch") : t("bdOvernight");
        return '<div class="stop-row"><span class="stop-num">' + (d.stops.length + k + 1) + '</span>'
          + '<div class="stop-info"><b>' + esc(label) + ': ' + esc(placeText(s, "name")) + '</b><span>' + esc(s.city || "") + '</span></div>'
          + '<span class="stop-clock">◷</span></div>';
      }).join("")
    + '<div style="margin-top:12px"><button class="btn btn-teal btn-block" type="button" onclick="location.hash=\'#/trip/'+tr.id+'/day/'+day+'\'">'+t("viewDayPlan")+'</button></div>'
    + '</div></section></div>';
  $("#view").innerHTML = html;
  try{ window.scrollTo(0,0); }catch(e){}
  initTripMap(stops.concat(svcStops));
}
/* ---------- "How to get there" button (owner request, Preview 4) ----------
   The same button as on each place page: 🗺️ + gtTitle, linking to OUR
   getting-there flow (#/get-there/<placeId>), never Google Maps. On
   EVERY place stop in the trip day view, the planner result, and the
   saved-trip detail (which IS the day view — the trips list card shows
   stop numbers only, no stop rows). A link only: it changes no plan
   content, dayLists, or trip id. `stop` stops the click bubbling to a
   parent card onclick (the day-view .tl-card navigates to the place
   page); the meal rows keep their own Directions links untouched. */
function gtButtonHTML(placeId, stop){
  return ' <a class="btn btn-ghost btn-sm gt-btn" href="#/get-there/'+esc(placeId)+'"'
    + (stop ? ' onclick="event.stopPropagation()"' : '')
    + '>🗺️ '+esc(t("gtTitle"))+'</a>';
}
function renderTripDay(id, day){
  const tr = listTrips().find(x=>x.id===id);
  if(!tr){ location.hash = "#/trips"; return; }
  day = Math.max(1, Math.min(tr.days.length, day||1));
  const d = tr.days[day-1];
  const title = typeof tr.title==="string" ? tr.title : L(tr.title);
  const city = dayCity(tr, day);
  const nowIdx = nowStopIndex(tr, day-1);
  const html = '<div class="wrap"><section class="section">'
    + '<p><a href="#/trips">← '+t("trips")+'</a></p>'
    + '<div class="trip-map-bar"><button class="back-btn" type="button" onclick="location.hash=\'#/trips\'">←</button>'
    + '<div><b style="font-size:19px">'+esc(title)+'</b><div class="muted small">'+esc(fmtDate(tr.startDate))+' — '+esc(fmtDate(tr.endDate))+'</div></div></div>'
    + '<div class="day-tabs">'
    + tr.days.map((dd,i)=>'<button class="day-tab'+(i+1===day?" active":"")+'" type="button" onclick="location.hash=\'#/trip/'+tr.id+'/day/'+(i+1)+'\'">'+t("day").toUpperCase()+'<b>'+pad2(i+1)+'</b></button>').join("")
    + '</div>'
    + '<div class="day-kicker">'+t("day").toUpperCase()+' '+pad2(day)+' • '+esc(city).toUpperCase()+'</div>'
    + '<h2 class="day-title">'+esc(dayTitle(tr, day))+'</h2>'
    + (tr.widened ? '<div class="bd-note">ℹ️ ' + esc(t("bdAdjacentNote")) + '</div>' : '')
    + '<div class="timeline">'
    + d.stops.map((st,i)=>{
        const p = getPlace(st.placeId);
        if(!p) return '<div class="tl-item"><div class="tl-time">'+esc(st.time)+'</div><div class="tl-card"><div class="tl-text"><h3>'+esc(t("svUnavailable"))+'</h3></div></div></div>';
        const prev = i>0 ? getPlace(d.stops[i-1].placeId) : null;
        const leg = prev ? legInfo(prev, p) : null;
        const ph = placePhotos(p)[0];
        const thumb = ph ? '<img class="tl-thumb" src="'+esc(ph.thumb||ph.url)+'" alt="" loading="lazy" onerror="this.remove()">' : '<span class="tl-thumb-fallback">'+(catOf(p.cat)?catOf(p.cat).icon:"📍")+'</span>';
        const desc = placeText(p,"desc");
        return '<div class="tl-item'+(i===nowIdx?" now":"")+'"><div class="tl-time">'+esc(st.time)+'</div>'
          + '<div class="tl-card" onclick="location.hash=\'#/place/'+p.id+'\'"><div class="tl-text"><h3>'+esc(placeText(p,"name"))+(tr.inputs && tr.inputs.type ? placeAdjacentChip(p, tr.inputs.type) : "")+'</h3>'
          + (desc? '<p>'+esc(desc.slice(0,90))+(desc.length>90?"…":"")+'</p>' : "")
          + '<div class="muted small">'+esc(priceLabel(p))+(p.hours? ' • '+esc(L(p.hours)) : "")+'</div>' 
          + (leg? '<div class="tl-leg">▲ '+esc(legLabel(leg))+'</div>' : "")
          + '<div style="margin-top:8px">'+gtButtonHTML(p.id, true)+'</div>'
          + '</div>'+thumb+'</div></div>';
      }).join("")
    + '</div>'
    + builderDayServicesHTML(tr, day)
    + dayMealsHTML(tr, day)
    + '<div style="display:flex;gap:8px;margin-top:16px;flex-wrap:wrap"><button class="btn btn-teal" type="button" onclick="location.hash=\'#/trip/'+tr.id+'/map/'+day+'\'">🗺 '+t("viewMap")+'</button>'
    + '<button class="btn btn-ghost" type="button" onclick="location.hash=\'#/trip/'+tr.id+'/edit\'">✏️ '+t("svEditTrip")+'</button>'
    + '<button class="btn btn-ghost" type="button" onclick="MG.shareTrip(\''+tr.id+'\')">🔗 '+t("shTripShare")+'</button>'
    + (tr.inputs ? '<button class="btn btn-teal" type="button" onclick="MG.regenerateFromTrip(\''+tr.id+'\')">🔄 '+t("bdRegenerate")+'</button>' : "")
    + '<button class="btn btn-ghost" type="button" onclick="MG.exportTrip(\''+tr.id+'\')">'+t("exExportJSON")+'</button>'
    + '<button class="btn btn-ghost" type="button" onclick="MG.printTrip()">'+t("exPrint")+'</button>'
    + '<span id="trip-share-msg" class="muted small" style="align-self:center"></span>'
    + '<button class="btn btn-ghost" type="button" onclick="MG.delTrip(\''+tr.id+'\')">'+t("deleteTrip")+'</button></div>'
    + '</section></div>';
  $("#view").innerHTML = html;
  try{ window.scrollTo(0,0); }catch(e){}
}

/* ---------- account ---------- */
function renderAccount(){
  const trips = listTrips();
  const html = '<div class="wrap"><section class="section"><h2>👤 '+t("account")+'</h2>'
    + '<div class="acct-row"><span class="acct-ic">🌐</span><b>'+t("language")+'</b><button class="btn btn-sm btn-ghost" type="button" onclick="MG.showLangScreen()">'+esc(langDef(lang).native||lang)+'</button></div>'
    + '<div class="acct-row"><span class="acct-ic">♥</span><b>'+t("favTitle")+'</b><span class="muted">'+fmt(favs.size)+' '+t("places")+'</span><a class="btn btn-sm btn-ghost" href="#/favorites">'+t("details")+'</a></div>'
    + '<div class="acct-row"><span class="acct-ic">✈</span><b>'+t("trips")+'</b><span class="muted">'+fmt(trips.length)+'</span><a class="btn btn-sm btn-ghost" href="#/trips">'+t("details")+'</a></div>'
    + '<div class="acct-row"><span class="acct-ic">📷</span><b>'+t("photoCredits")+'</b><a class="btn btn-sm btn-ghost" href="#/credits">'+t("details")+'</a></div>'
    + '<div class="acct-row"><span class="acct-ic">ℹ️</span><b>'+t("aboutApp")+'</b><span class="muted">MasrGuide v2.1 • '+fmt(meta.totalPlaces||places.length)+' '+t("places")+'</span></div>'
    + (authPreviewEnabled() ? '<div class="acct-row"><span class="acct-ic">🔓</span><b>'+t("auAccountRow")+'</b><span class="muted">'+esc((authPreviewSession()||{}).email||'')+'</span><button class="btn btn-sm btn-ghost" type="button" onclick="MG.authSignOut()">'+t("auSignOutBtn")+'</button></div>' : '')
    + '</section></div>';
  $("#view").innerHTML = html;
  try{ window.scrollTo(0,0); }catch(e){}
}

/* ---------- local analytics (Update 2, item D) ----------
   Code-only, LOCAL only: a capped event log in localStorage
   (mg_analytics_v1, last 200 events: type + time + small detail).
   Counts only, nothing is sent anywhere — there is no network call
   here at all. The VIEW of these counts lives in the separate admin
   preview app, NOT in the user app — the owner correction
   (2026-11-29): no admin entry points in the user app.
   analyticsCounts() stays exported so tests (and the admin preview,
   which reads the same localStorage key) can count. */
const ANALYTICS_KEY = "analytics_v1";
function logEvent(type, detail){
  try{
    var cur = LS.get(ANALYTICS_KEY, null) || { events: [] };
    var evs = Array.isArray(cur.events) ? cur.events : [];
    evs.push({ t: type, at: Date.now(), d: detail || {} });
    if(evs.length > 200) evs = evs.slice(-200);
    LS.set(ANALYTICS_KEY, { events: evs });
  }catch(e){}
}
function analyticsCounts(){
  var cur = null;
  try{ cur = LS.get(ANALYTICS_KEY, null); }catch(e){}
  var counts = {}, total = 0;
  ((cur && cur.events) || []).forEach(function(e){ counts[e.t] = (counts[e.t] || 0) + 1; total++; });
  return { counts: counts, total: total };
}

/* ---------- favorites ---------- */
function renderFavorites(){
  const list = places.filter(p=>favs.has(p.id));
  $("#view").innerHTML = '<div class="wrap"><section class="section"><h2>♥ '+t("favTitle")+'</h2>'
    + (list.length? '<div class="place-grid">'+list.map(placeCard).join("")+'</div>' : '<p class="muted">'+t("noFav")+'</p>')
    + '</section></div>';
}

/* ---------- trip-planner bot (100% rule-based, zero external calls) ---------- */
/* No network, no AI service, no keys, no card: scoring, itinerary, cost and
   packing all run over the site's own data. Config is admin-editable via
   Firestore mg_settings doc "site" field `bot`; the defaults below are
   seed only. A category the admin adds appears automatically in the types
   question and gets a default packing list. */
const DEFAULT_PACK = { ar: ["حذاء مريح", "زجاجة مياه", "واقي شمس", "كاميرا"], en: ["Comfortable shoes", "Water bottle", "Sunscreen", "Camera"] };
const MG_BOT_DEFAULTS = {
  budgetCaps: { eco: 1500, mid: 5000, lux: 15000 },
  placesPerDay: 3,
  pace: { solo: 3, couple: 3, family: 2, friends: 4 },
  groupSize: { solo: 1, couple: 2, family: 4, friends: 3 },
  weights: { religious: 10, cultural: 10, entertainment: 10, therapeutic: 10, sports: 10, safari: 10 },
  cityBonus: 8, govBonus: 4,
  packing: {
    base: { ar: ["بطاقة الهوية / جواز السفر", "نقود وكارت بنكي", "شاحن موبايل وباور بانك", "مياه ووجبات خفيفة", "واقي شمس وقبعة", "كاميرا"], en: ["ID / passport", "Cash and bank card", "Phone charger and power bank", "Water and snacks", "Sunscreen and hat", "Camera"] },
    cultural: { ar: ["حذاء مريح للمشي الطويل", "كتاب أو دليل عن الآثار", "نظارة شمس"], en: ["Comfortable walking shoes", "A guidebook about the monuments", "Sunglasses"] },
    religious: { ar: ["ملابس محتشمة", "غطاء رأس للزيارة", "حذاء سهل الخلع"], en: ["Modest clothing", "Head covering for the visit", "Easy slip-off shoes"] },
    entertainment: { ar: ["حذاء مريح", "زجاجة مياه", "واقي شمس", "كاميرا"], en: ["Comfortable shoes", "Water bottle", "Sunscreen", "Camera"] },
    therapeutic: { ar: ["التقارير الطبية والأدوية", "ملابس قطنية مريحة", "منشفة خاصة", "كريم مرطب للجلد", "قبعة واسعة", "زجاجة مياه"], en: ["Medical reports and medicines", "Comfortable cotton clothes", "Personal towel", "Skin moisturiser", "Wide-brim hat", "Water bottle"] },
    sports: { ar: ["ملابس رياضية", "حذاء رياضي", "زجاجة مياه كبيرة", "منشفة", "واقي شمس مقاوم للماء"], en: ["Sports clothes", "Sports shoes", "Large water bottle", "Towel", "Water-resistant sunscreen"] },
    safari: { ar: ["كيس نوم خفيف", "كشاف رأس وبطاريات", "ملابس قطنية فاتحة", "وشاح ضد الرمال", "حذاء صحراوي مقفول", "زجاجة مياه كبيرة"], en: ["Light sleeping bag", "Headlamp and spare batteries", "Light cotton clothes", "Sand scarf", "Closed desert boots", "Large water bottle"] }
  },
  texts: {}
};
function botConfig(){
  const d = JSON.parse(JSON.stringify(MG_BOT_DEFAULTS));
  const ov = (settings && settings.bot) || {};
  ["budgetCaps","pace","groupSize","weights"].forEach(function(k){ if(ov[k]) Object.assign(d[k], ov[k]); });
  if(ov.placesPerDay!=null) d.placesPerDay = ov.placesPerDay;
  if(ov.cityBonus!=null) d.cityBonus = ov.cityBonus;
  if(ov.govBonus!=null) d.govBonus = ov.govBonus;
  if(ov.packing) Object.keys(ov.packing).forEach(function(c){ d.packing[c] = ov.packing[c]; });
  if(ov.texts) d.texts = ov.texts;
  return d;
}
function botText(key){
  const cfg = botConfig();
  if(cfg.texts && cfg.texts[lang] && cfg.texts[lang][key]) return cfg.texts[lang][key];
  return t(key);
}
function botPackingFor(types){
  const cfg = botConfig();
  const out = [];
  const add = function(arr){ (arr||[]).forEach(function(x){ if(out.indexOf(x)<0) out.push(x); }); };
  const loc = function(o){ return (o && (o[lang]||o.en||o.ar)) || []; };
  add(loc(cfg.packing.base));
  types.forEach(function(c){
    if(cfg.packing[c]) add(loc(cfg.packing[c]));
    else if(packing[c]) add(loc(packing[c]));
    else add(loc(DEFAULT_PACK));
  });
  return out;
}
function havKm(a, b){
  if(!a || !b || a.lat==null || a.lng==null || b.lat==null || b.lng==null) return 0;
  const R = 6371, dLa = (b.lat-a.lat)*Math.PI/180, dLo = (b.lng-a.lng)*Math.PI/180;
  const s = Math.sin(dLa/2)*Math.sin(dLa/2) + Math.cos(a.lat*Math.PI/180)*Math.cos(b.lat*Math.PI/180)*Math.sin(dLo/2)*Math.sin(dLo/2);
  return 2*R*Math.asin(Math.sqrt(s));
}
function parseCostNum(str){
  const norm = String(str||"").replace(/[٠-٩]/g, function(d){ return "٠١٢٣٤٥٦٧٨٩".indexOf(d); });
  const nums = (norm.match(/\d+(?:\.\d+)?/g)||[]).map(Number).filter(function(n){ return isFinite(n); });
  if(!nums.length) return 0;
  return (Math.min.apply(null, nums) + Math.max.apply(null, nums)) / 2;
}
function cheapestRouteCost(cityAr){
  const routes = cityRoutes[cityAr] || [];
  let best = null;
  routes.forEach(function(rt){ const c = parseCostNum(rt.cost); if(c>0 && (best==null || c<best)) best = c; });
  return best || 0;
}
function botGeneratePlan(a){
  const cfg = botConfig();
  const vis = a.visitor || "eg";
  const priceOf = function(p){ return vis==="foreign" ? (p.priceForeign==null?0:p.priceForeign) : (p.priceEg==null?0:p.priceEg); };
  const priceKnown = function(p){ return vis==="foreign" ? p.priceForeign!=null : p.priceEg!=null; };
  const perDay = cfg.pace[a.group] || cfg.placesPerDay;
  const totalWanted = a.days * perDay;
  const cap = cfg.budgetCaps[a.budget] || cfg.budgetCaps.mid;
  /* A0: NO fixed top-N sort any more. The score (category weight, city /
     governorate bonus, rating, featured) is the WEIGHT of a seeded
     weighted pick from the shared variety module, and the per-user
     history excludes the places shown in the last N bot plans for these
     answers. Same answers, new press -> different places. */
  const uid = varietyUserId();
  const key = varietyHistoryKey("bot-plan", [
    a.types.slice().sort().join(","), a.city || "any", a.days, a.group,
    vis, a.budget || "any"]);
  const seed = uid + "#bot-plan#" + varietyNextCounter(uid, "bot-plan");
  const scored = places.filter(function(p){ return a.types.indexOf(p.cat)>=0; }).map(function(p){
    let s = 0;
    s += (cfg.weights[p.cat]!=null ? cfg.weights[p.cat] : 10);
    if(a.city && a.city!=="any"){
      if(p.city.ar===a.city || p.city.en===a.city) s += cfg.cityBonus;
      else if(p.gov.ar===a.city || p.gov.en===a.city) s += cfg.govBonus;
    }
    if(p.rating!=null) s += p.rating;
    if(p.featured) s += 1;
    return { p: p, s: s, price: priceOf(p), known: priceKnown(p) };
  });
  if(!scored.length) return null;
  const poolIds = scored.map(function(x){ return x.p.id; });
  const weightOf = function(x){ return 1 + Math.max(0, x.s); };
  /* One weighted draw of totalWanted places, honouring the budget cap
     the same way the old loop did (an over-budget place is skipped for
     this draw once at least one place per day is chosen). */
  function drawFrom(list, rng){
    const chosen = [];
    let ticketPP = 0;
    const remaining = list.slice();
    while(chosen.length < totalWanted && remaining.length){
      const skip = function(x){
        return x.price > 0 && ticketPP + x.price > cap && chosen.length >= a.days;
      };
      const pick = varietyWeightedPick(
        remaining.map(function(x){ return { item: x, weight: weightOf(x) }; }), 1, rng, skip)[0];
      if(!pick) break;
      chosen.push(pick);
      ticketPP += pick.price;
      remaining.splice(remaining.indexOf(pick), 1);
    }
    return { chosen: chosen, ticketPP: ticketPP };
  }
  function chosenIds(d){ return d.chosen.map(function(x){ return x.p.id; }); }
  const rot = varietyExcludeLastN(uid, key, poolIds, totalWanted, []);
  let avail = scored.filter(function(x){ return rot.exclude.indexOf(x.p.id) < 0; });
  let exhausted = false, draw = null;
  if(avail.length >= totalWanted){
    for(let attempt = 0; attempt < BUILDER_MAX_ATTEMPTS; attempt++){
      const d = drawFrom(avail, varietyRng(attempt === 0 ? seed : seed + ":a" + attempt));
      draw = d;
      if(d.chosen.length && !varietyHasSet(uid, key, chosenIds(d))) break;
    }
    if(!draw.chosen.length || varietyHasSet(uid, key, chosenIds(draw))){
      const excl = varietyLeastRecentExclude(uid, key, poolIds, totalWanted, []);
      const avail2 = scored.filter(function(x){ return excl.indexOf(x.p.id) < 0; });
      draw = drawFrom(avail2.length ? avail2 : scored, varietyRng(seed + ":fb"));
      exhausted = true;
    }
  } else {
    const excl2 = varietyLeastRecentExclude(uid, key, poolIds, totalWanted, []);
    const avail3 = scored.filter(function(x){ return excl2.indexOf(x.p.id) < 0; });
    draw = drawFrom(avail3.length ? avail3 : scored, varietyRng(seed + ":fb"));
    exhausted = true;
  }
  const chosen = draw.chosen;
  let ticketPP = draw.ticketPP;
  if(!chosen.length) return null;
  varietyRecord(uid, key, chosenIds(draw), []);
  const byCity = {};
  chosen.forEach(function(x){ const c = L(x.p.city); (byCity[c] = byCity[c]||[]).push(x); });
  const cityKeys = Object.keys(byCity).sort(function(c1, c2){
    const a1 = byCity[c1].some(function(x){ return x.p.city.ar===a.city || x.p.city.en===a.city; }) ? 0 : 1;
    const a2 = byCity[c2].some(function(x){ return x.p.city.ar===a.city || x.p.city.en===a.city; }) ? 0 : 1;
    return a1 - a2;
  });
  const daysPlan = [];
  for(let i=0;i<a.days;i++) daysPlan.push([]);
  let d = 0;
  cityKeys.forEach(function(c){
    const list = byCity[c].slice();
    const anchor = list[0].p;
    list.sort(function(x,y){ return havKm(anchor, x.p) - havKm(anchor, y.p); });
    for(let i=0;i<list.length;i+=perDay){
      const chunk = list.slice(i, i+perDay);
      if(d < a.days && daysPlan[d].length) d++;
      if(d >= a.days){ daysPlan[a.days-1] = daysPlan[a.days-1].concat(chunk); }
      else daysPlan[d] = daysPlan[d].concat(chunk);
    }
  });
  const gsize = cfg.groupSize[a.group] || 1;
  let transport = 0;
  daysPlan.forEach(function(day){
    if(!day.length) return;
    transport += cheapestRouteCost(day[0].p.city.ar) * 2;
  });
  const tickets = ticketPP * gsize;
  const total = tickets + transport;
  return {
    days: a.days, group: a.group, types: a.types.slice(), city: a.city, visitor: vis,
    daysPlan: daysPlan, placeIds: chosen.map(function(x){ return x.p.id; }),
    tickets: tickets, transport: transport, total: total, perPerson: Math.round(total / gsize),
    unknownPrice: chosen.some(function(x){ return !x.known; }), travelers: gsize,
    seed: seed, exhausted: exhausted,
    /* A0: the meal history for this bot plan (botGenerate records the
       meal keys after botPlanMeals runs). */
    _mealExclude: varietyRecentMeals(uid, key, 3), _historyKey: key
  };
}

/* ---------- bot UI ---------- */
let bot = { open: false, step: null, answers: { types: [] }, plan: null, started: false };
function cap(s){ return String(s||"").charAt(0).toUpperCase() + String(s||"").slice(1); }
/* ---------- getting-there (Update 2, Preview 1) ----------
   Data contract (worker A bundles get-there.js + towns.js + restaurants.js):
     window.MG_GETTHERE = {meta, governorates:[{id,nameAr,nameEn,capital:{nameAr,nameEn,lat,lng},railServed,railNote,cities:[{nameAr,nameEn,lat,lng,coordsVerified,hubs:[{nameAr,nameEn,type,verified,note}]}]}], interGovernorate:[{from,to,distanceKm,durationMin,approximate,cost:{car:{fuelEgp,approximate,basis},intercityBus:{lowEgp,highEgp,approximate,basis},microbus:{lowEgp,highEgp,approximate,basis},train:{lowEgp,highEgp,class,approximate,basis}|null}}], placeDistances:[{placeId,gov,fromGovernorateCapital:{<govId>:{distanceKm,durationMin,approximate}}}], placeAccess:[{placeId,placeName:{ar,en},gov,transportText:{ar,en},nearestParking:{name,lat,lng,fee,capacity,osmId,distanceM,source,verified}|null,parkingStatus}]}
     window.MG_TOWNS = {meta, towns:[{nameAr,nameEn,altNames,govId,markaz,lat,lon,placeType,osmRef,sourceUrl,verified:false}]} (4,220 rows, ALL verified:false)
   Honesty rules: never invent a value — unknown is "?", every cost is
   labelled approximate + basis, distances/times are capital-based OSRM
   (the picked town's coords NEVER change the OSRM figure), hub distances
   are straight-line only, every town shows "غير مؤكد", and the 229
   no-parking-mapped places say unmapped, not non-existent. */
var _gtLoadPromise = null, _gtLoadCount = 0;
/* Fallback loader — only defined when worker A's loadUpdate2Data is absent
   (A's loader also loads restaurants.js; this one only loads what
   getting-there needs). Guarded by typeof so a hoisted function
   declaration from worker A wins and this block stays inert. */
if(typeof loadUpdate2Data==="undefined"){
  var loadUpdate2Data = function(){
    _gtLoadCount++;
    if(_gtLoadPromise) return _gtLoadPromise;
    if(window.MG_GETTHERE && window.MG_TOWNS){ _gtLoadPromise = Promise.resolve(window.MG_GETTHERE); return _gtLoadPromise; }
    _gtLoadPromise = new Promise(function(resolve, reject){
      var pending = 0, done = false;
      function need(src){
        pending++;
        var s = document.createElement("script"); s.src = src;
        s.onload = function(){ if(--pending===0 && !done){ done = true; resolve(window.MG_GETTHERE); } };
        s.onerror = function(){ if(!done){ done = true; _gtLoadPromise = null; reject(new Error("load failed: "+src)); } };
        document.head.appendChild(s);
      }
      if(!window.MG_GETTHERE) need("get-there.js");
      if(!window.MG_TOWNS) need("towns.js");
      if(pending===0){ done = true; resolve(window.MG_GETTHERE); }
    });
    return _gtLoadPromise;
  };
}
if(typeof getThereData==="undefined"){
  var getThereData = function(){ return window.MG_GETTHERE || null; };
}
if(typeof townsData==="undefined"){
  var townsData = function(){ return window.MG_TOWNS || null; };
}
function gtNorm(s){
  return String(s==null?"":s).toLowerCase().replace(/[أإآ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي").replace(/[\u064B-\u0652\u0670]/g,"");
}
function gtHaversineKm(lat1, lon1, lat2, lon2){
  var R = 6371, dLa = (lat2-lat1)*Math.PI/180, dLo = (lon2-lon1)*Math.PI/180;
  var a = Math.sin(dLa/2)*Math.sin(dLa/2) + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLo/2)*Math.sin(dLo/2);
  return 2*R*Math.asin(Math.sqrt(a));
}
function gtGovById(id){
  var d = getThereData(); if(!d) return null;
  return (d.governorates||[]).filter(function(g){ return g.id===id; })[0] || null;
}
function gtPlaceGovId(p){
  var d = getThereData(); if(!d || !p || !p.gov) return null;
  var g = (d.governorates||[]).filter(function(x){ return x.nameAr===p.gov.ar; })[0];
  return g ? g.id : null;
}
function gtCapitalTown(gov){
  if(!gov || !gov.capital) return null;
  return {nameAr:gov.capital.nameAr, nameEn:gov.capital.nameEn, lat:gov.capital.lat, lon:gov.capital.lng, placeType:"city", govId:gov.id};
}
function gtHubsOfGov(gov){
  var out = [];
  (gov.cities||[]).forEach(function(c){ (c.hubs||[]).forEach(function(h){ out.push({hub:h, city:c}); }); });
  return out;
}
/* Nearest hub by haversine from the picked town's coords, among the hubs
   of that governorate. The hub itself has no coords — its parent city's
   lat/lng are used, and the shown distance is straight-line, never a
   driving distance. No hubs in the governorate -> capital fallback: the
   capital city itself is the departure point (no named hub recorded). */
function gtNearestHub(gov, town){
  var hubs = gtHubsOfGov(gov);
  if(!hubs.length) return {hub:null, city:null, distKm:null, fallback:true, capital:gov.capital};
  var best = null, bestD = Infinity;
  hubs.forEach(function(item){
    if(town && town.lat!=null && town.lon!=null && item.city.lat!=null && item.city.lng!=null){
      var d = gtHaversineKm(town.lat, town.lon, item.city.lat, item.city.lng);
      if(d < bestD){ bestD = d; best = item; }
    }
  });
  if(!best){ best = hubs[0]; bestD = null; }
  return {hub:best.hub, city:best.city, distKm:bestD, fallback:false};
}
function gtFmtKm(km){
  var v = Math.round(km*10)/10;
  return v + (lang==="ar" ? " كم" : " km");
}
function gtFmtDistM(m){
  if(m >= 1000) return gtFmtKm(m/1000);
  return m + (lang==="ar" ? " م" : " m");
}
function gtFmtMin(min){
  return min + (lang==="ar" ? " دقيقة" : " min");
}
function gtOsmAttrHTML(){
  return '<p class="muted small">🗺️ ' + esc(t("gtOsmAttr")) + ' — <a href="https://opendatacommons.org/licenses/odbl/" target="_blank" rel="noopener">' + esc(t("gtOsmLicense")) + '</a></p>';
}
/* ONE answer function — the #/get-there page AND the bot both call it.
   town: a towns-CSV row {nameAr,nameEn,lat,lon,...}, a capital town object,
   or a plain city-name string (legacy). */
function gtAnswerHTML(placeId, govId, town){
  var p = getPlace(placeId);
  var d = getThereData();
  if(!p || !d) return '<div class="panel gt-answer"><p class="muted">' + esc(t("gtNoData")) + '</p></div>';
  if(typeof town === "string" && town){
    var gv = gtGovById(govId);
    var cityMatch = null;
    if(gv) (gv.cities||[]).forEach(function(c){ if(c.nameAr===town || c.nameEn===town) cityMatch = c; });
    town = cityMatch ? {nameAr:cityMatch.nameAr, nameEn:cityMatch.nameEn, lat:cityMatch.lat, lon:cityMatch.lng, placeType:"city", govId:govId} : {nameAr:town, nameEn:town, lat:null, lon:null, placeType:"city", govId:govId};
  }
  var gov = gtGovById(govId);
  var placeGovId = gtPlaceGovId(p);
  var townName = town ? (lang==="ar" ? (town.nameAr||town.nameEn) : (town.nameEn||town.nameAr)) : "?";
  var govName = gov ? L({ar:gov.nameAr, en:gov.nameEn}) : "?";
  var h = '<div class="panel gt-answer"><h3>🗺️ ' + esc(placeText(p,"name")) + '</h3>'
    + '<p class="muted small">' + esc(t("gtFrom")) + ': ' + esc(townName) + ' (' + esc(govName) + ')</p>';
  /* (a) nearest departure point */
  h += '<h4>' + esc(t("gtDeparture")) + '</h4>';
  if(!gov){
    h += '<p>?</p>';
  } else {
    var dep = gtNearestHub(gov, town);
    if(dep.fallback){
      h += '<p>🏛️ <b>' + esc(L({ar:dep.capital.nameAr, en:dep.capital.nameEn})) + '</b> — ' + esc(t("gtCapitalFallback")) + '</p>';
    } else {
      h += '<p>📍 <b>' + esc(L({ar:dep.hub.nameAr, en:dep.hub.nameEn})) + '</b> (' + esc(L({ar:dep.city.nameAr, en:dep.city.nameEn})) + ') — ' + (dep.hub.verified ? esc(t("gtVerified")) : esc(t("gtUnverified"))) + '</p>';
      if(dep.distKm!=null) h += '<p class="muted small">' + esc(t("gtDirectDist")) + ': ' + esc(gtFmtKm(dep.distKm)) + '</p>';
    }
  }
  /* (b) distance / time from the governorate capital (OSRM, capital-based) */
  var pd = null;
  (d.placeDistances||[]).forEach(function(x){ if(x.placeId===placeId) pd = x; });
  var leg = (pd && pd.fromGovernorateCapital) ? pd.fromGovernorateCapital[govId] : null;
  h += '<h4>' + esc(t("gtDistance")) + '</h4>';
  if(leg){
    h += '<p><b>' + esc(gtFmtKm(leg.distanceKm)) + '</b> • ' + esc(gtFmtMin(leg.durationMin))
      + ' <span class="muted small">(' + esc(t("gtApprox")) + ' — ' + esc(t("gtFromCapital")) + ')</span></p>'
      + '<p class="muted small">' + esc(t("gtCapitalNote")) + '</p>';
  } else {
    h += '<p>?</p>';
  }
  /* (c) costs by mode */
  function costRow(label, valHtml){ return '<div class="gt-cost"><span>' + esc(label) + '</span><b>' + valHtml + '</b></div>'; }
  function approx(basis){ return ' <span class="muted small">(' + esc(t("gtApprox")) + (basis ? ' — ' + esc(basis) : '') + ')</span>'; }
  function range(c){ return fmt(c.lowEgp) + '–' + fmt(c.highEgp) + ' ' + t("egp"); }
  h += '<h4>' + esc(t("gtCosts")) + '</h4>';
  var sameGov = !!(placeGovId && govId === placeGovId);
  /* Taxi / Uber / GT: white-taxi estimate from the published Cairo tariff
     (15 EGP flag-fall incl. first km + 4 EGP per extra km, waiting
     excluded; Cairo Governorate decision, Mar 2026), using the distance
     already shown (leg.distanceKm). The tariff is Cairo-only, so the
     estimate shows only when the trip involves Cairo; otherwise "?".
     Uber has no current published base + per-km tariff (dynamic pricing),
     and no published GT tariff was found — both are "?" with the
     reason in the note below. Never invent a number. */
  var taxiApplies = !!(leg && leg.distanceKm != null && (govId === "cairo" || placeGovId === "cairo"));
  var taxiFare = taxiApplies ? Math.round(15 + 4 * Math.max(0, leg.distanceKm - 1)) : null;
  function gtTaxiValue(){
    if(taxiFare == null) return '?';
    return '≈ ' + fmt(taxiFare) + ' ' + t("egp") + approx(t("gtTaxiBasis"));
  }
  if(sameGov){
    var fuel = leg ? Math.round(leg.distanceKm*8/100*22.25) : null;
    h += costRow(t("gtCarFuel"), fuel!=null ? fmt(fuel) + ' ' + t("egp") + approx(t("gtFuelBasis")) : '?');
    h += costRow(t("gtBus"), '?');
    h += costRow(t("gtMicrobus"), '?');
    h += costRow(t("gtTrain"), '?');
    h += costRow(t("gtTaxi"), gtTaxiValue());
    h += '<p class="muted small">' + esc(t("gtLocalFaresNote")) + '</p>';
  } else {
    var pair = null;
    (d.interGovernorate||[]).forEach(function(x){ if(x.from===govId && x.to===placeGovId) pair = x; });
    if(!pair){
      h += costRow(t("gtCarFuel"), '?') + costRow(t("gtBus"), '?') + costRow(t("gtMicrobus"), '?') + costRow(t("gtTrain"), '?') + costRow(t("gtTaxi"), gtTaxiValue());
    } else {
      var c = pair.cost;
      h += costRow(t("gtCarFuel"), fmt(c.car.fuelEgp) + ' ' + t("egp") + approx(c.car.basis));
      h += costRow(t("gtBus"), range(c.intercityBus) + approx(c.intercityBus.basis));
      h += costRow(t("gtMicrobus"), range(c.microbus) + approx(c.microbus.basis));
      h += costRow(t("gtTrain"), c.train ? range(c.train) + approx(c.train.basis) : '?');
      h += costRow(t("gtTaxi"), gtTaxiValue());
    }
  }
  h += '<p class="muted small">' + (taxiFare == null ? esc(t("gtTaxiNoTariff")) + '<br>' : '') + esc(t("gtUberWhy")) + '<br>' + esc(t("gtGtWhy")) + '</p>';
  /* (d) nearest parking + transport text */
  var pa = null;
  (d.placeAccess||[]).forEach(function(x){ if(x.placeId===placeId) pa = x; });
  h += '<h4>' + esc(t("gtParking")) + '</h4>';
  if(pa){
    if(pa.transportText) h += '<p>' + esc(L(pa.transportText)) + '</p>';
    if(pa.parkingStatus==="no-parking-mapped-within-5km"){
      h += '<p class="muted">' + esc(t("gtNoParking")) + '</p>';
    } else if(pa.nearestParking){
      var np = pa.nearestParking;
      h += '<p>🅿️ <b>' + esc(np.name || "?") + '</b> — ' + (np.distanceM!=null ? esc(gtFmtDistM(np.distanceM)) : "?")
        + '<br><span class="muted small">' + esc(t("gtFee")) + ': ' + esc(np.fee!=null ? np.fee : "?")
        + ' • ' + esc(t("gtCapacity")) + ': ' + esc(np.capacity!=null ? np.capacity : "?") + '</span></p>';
    } else {
      h += '<p>?</p>';
    }
  } else {
    h += '<p>?</p>';
  }
  h += gtOsmAttrHTML() + '</div>';
  return h;
}

/* Nearest town (towns.js, 4,220 rows) to a device position, by
   straight-line distance. Returns {town, govId, distKm} or null when the
   towns dataset is not loaded. The town is the finest origin the data
   has — the answer still labels the start approximate. */
function gtNearestTown(loc){
  var d = townsData();
  if(!d || !(d.towns || []).length) return null;
  var best = null, bestD = Infinity;
  (d.towns || []).forEach(function(tw){
    if(tw.lat == null || tw.lon == null) return;
    var dd = gtHaversineKm(loc.lat, loc.lng, tw.lat, tw.lon);
    if(dd < bestD){ bestD = dd; best = tw; }
  });
  if(!best) return null;
  return {town: best, govId: best.govId, distKm: bestD};
}

/* The getting-there answer from a DEVICE position (Update 2, item 4).
   Same four sections as gtAnswerHTML, but the origin is the device:
   (a) nearest departure hub by straight-line distance from the device
   (the town's coords are never used as the origin); (b) the distance is
   the straight-line device->place distance, labelled approximate — no
   driving time is shown (there is no OSRM leg from a device position,
   and inventing one would be wrong); (c) the distance-derived costs
   (white-taxi fare, car fuel) use the device distance with the same
   Cairo-tariff rule as the manual flow; the bus/microbus/train fares
   are the ROUTE fares for the device's governorate -> the place's
   governorate (they depend on the route, not on the capital), exactly
   as in the manual flow; (d) parking + transport text are place-based,
   unchanged. The start is labelled "من موقعك الحالي (تقريبي)" with the
   nearest town and the accuracy, never a named governorate/city. */
function gtAnswerHTMLDevice(placeId, loc, near){
  var p = getPlace(placeId);
  var d = getThereData();
  if(!p || !d) return '<div class="panel gt-answer"><p class="muted">' + esc(t("gtNoData")) + '</p></div>';
  var gov = gtGovById(near.govId);
  var placeGovId = gtPlaceGovId(p);
  var townName = near.town ? (lang==="ar" ? (near.town.nameAr||near.town.nameEn) : (near.town.nameEn||near.town.nameAr)) : "?";
  var govName = gov ? L({ar:gov.nameAr, en:gov.nameEn}) : "?";
  var distKm = (p.lat != null && p.lng != null) ? havKm(loc, {lat: p.lat, lng: p.lng}) : null;
  var h = '<div class="panel gt-answer"><h3>🗺️ ' + esc(placeText(p,"name")) + '</h3>'
    + '<p class="muted small">' + esc(t("gtFrom")) + ': ' + esc(botText("botLocFrom")) + ' — ' + esc(townName) + ' (' + esc(govName) + ')'
    + (loc.accuracy != null ? ' • ' + esc(botText("botLocAccuracy").replace("{m}", String(loc.accuracy))) : '') + '</p>';
  /* (a) nearest departure point */
  h += '<h4>' + esc(t("gtDeparture")) + '</h4>';
  if(!gov){
    h += '<p>?</p>';
  } else {
    var dep = gtNearestHub(gov, {lat: loc.lat, lon: loc.lng});
    if(dep.fallback){
      h += '<p>🏛️ <b>' + esc(L({ar:dep.capital.nameAr, en:dep.capital.nameEn})) + '</b> — ' + esc(t("gtCapitalFallback")) + '</p>';
    } else {
      h += '<p>📍 <b>' + esc(L({ar:dep.hub.nameAr, en:dep.hub.nameEn})) + '</b> (' + esc(L({ar:dep.city.nameAr, en:dep.city.nameEn})) + ') — ' + (dep.hub.verified ? esc(t("gtVerified")) : esc(t("gtUnverified"))) + '</p>';
      if(dep.distKm!=null) h += '<p class="muted small">' + esc(t("gtDirectDist")) + ': ' + esc(gtFmtKm(dep.distKm)) + '</p>';
    }
  }
  /* (b) distance from the device position (straight-line, approximate) */
  h += '<h4>' + esc(t("gtDistance")) + '</h4>';
  if(distKm != null){
    h += '<p><b>' + esc(gtFmtKm(distKm)) + '</b> <span class="muted small">(' + esc(t("gtApprox")) + ' — ' + esc(botText("botLocDistNote")) + ')</span></p>';
  } else {
    h += '<p>?</p>';
  }
  /* (c) costs by mode */
  function costRow(label, valHtml){ return '<div class="gt-cost"><span>' + esc(label) + '</span><b>' + valHtml + '</b></div>'; }
  function approx(basis){ return ' <span class="muted small">(' + esc(t("gtApprox")) + (basis ? ' — ' + esc(basis) : '') + ')</span>'; }
  function range(c){ return fmt(c.lowEgp) + '–' + fmt(c.highEgp) + ' ' + t("egp"); }
  h += '<h4>' + esc(t("gtCosts")) + '</h4>';
  var sameGov = !!(placeGovId && near.govId === placeGovId);
  var taxiApplies = !!(distKm != null && (near.govId === "cairo" || placeGovId === "cairo"));
  var taxiFare = taxiApplies ? Math.round(15 + 4 * Math.max(0, distKm - 1)) : null;
  function gtTaxiValue(){
    if(taxiFare == null) return '?';
    return '≈ ' + fmt(taxiFare) + ' ' + t("egp") + approx(t("gtTaxiBasis"));
  }
  if(sameGov){
    var fuel = distKm != null ? Math.round(distKm*8/100*22.25) : null;
    h += costRow(t("gtCarFuel"), fuel!=null ? fmt(fuel) + ' ' + t("egp") + approx(t("gtFuelBasis")) : '?');
    h += costRow(t("gtBus"), '?');
    h += costRow(t("gtMicrobus"), '?');
    h += costRow(t("gtTrain"), '?');
    h += costRow(t("gtTaxi"), gtTaxiValue());
    h += '<p class="muted small">' + esc(t("gtLocalFaresNote")) + '</p>';
  } else {
    var pair = null;
    (d.interGovernorate||[]).forEach(function(x){ if(x.from===near.govId && x.to===placeGovId) pair = x; });
    if(!pair){
      h += costRow(t("gtCarFuel"), '?') + costRow(t("gtBus"), '?') + costRow(t("gtMicrobus"), '?') + costRow(t("gtTrain"), '?') + costRow(t("gtTaxi"), gtTaxiValue());
    } else {
      var c = pair.cost;
      h += costRow(t("gtCarFuel"), fmt(c.car.fuelEgp) + ' ' + t("egp") + approx(c.car.basis));
      h += costRow(t("gtBus"), range(c.intercityBus) + approx(c.intercityBus.basis));
      h += costRow(t("gtMicrobus"), range(c.microbus) + approx(c.microbus.basis));
      h += costRow(t("gtTrain"), c.train ? range(c.train) + approx(c.train.basis) : '?');
      h += costRow(t("gtTaxi"), gtTaxiValue());
    }
  }
  h += '<p class="muted small">' + (taxiFare == null ? esc(t("gtTaxiNoTariff")) + '<br>' : '') + esc(t("gtUberWhy")) + '<br>' + esc(t("gtGtWhy")) + '</p>';
  /* (d) nearest parking + transport text (place-based, unchanged) */
  var pa = null;
  (d.placeAccess||[]).forEach(function(x){ if(x.placeId===placeId) pa = x; });
  h += '<h4>' + esc(t("gtParking")) + '</h4>';
  if(pa){
    if(pa.transportText) h += '<p>' + esc(L(pa.transportText)) + '</p>';
    if(pa.parkingStatus==="no-parking-mapped-within-5km"){
      h += '<p class="muted">' + esc(t("gtNoParking")) + '</p>';
    } else if(pa.nearestParking){
      var np = pa.nearestParking;
      h += '<p>🅿️ <b>' + esc(np.name || "?") + '</b> — ' + (np.distanceM!=null ? esc(gtFmtDistM(np.distanceM)) : "?")
        + '<br><span class="muted small">' + esc(t("gtFee")) + ': ' + esc(np.fee!=null ? np.fee : "?")
        + ' • ' + esc(t("gtCapacity")) + ': ' + esc(np.capacity!=null ? np.capacity : "?") + '</span></p>';
    } else {
      h += '<p>?</p>';
    }
  } else {
    h += '<p>?</p>';
  }
  h += gtOsmAttrHTML() + '</div>';
  return h;
}

/* ---------- getting-there page (#/get-there, #/get-there/<placeId>) ---------- */
var gtState = {govId:"", town:null, placeId:"", townQuery:"", placeQuery:""};
var gtTownFiltered = [];
function gtTownsForGov(govId){
  var td = townsData(); if(!td) return [];
  return (td.towns||[]).filter(function(x){ return x.govId===govId; });
}
function gtTownLabel(tw){
  var name = lang==="ar" ? (tw.nameAr||tw.nameEn) : (tw.nameEn||tw.nameAr);
  return name + (tw.placeType ? ' • ' + tw.placeType : '') + ' — ' + t("gtTownUnverified");
}
function gtTownListHTML(){
  var gov = gtGovById(gtState.govId);
  var q = gtNorm(gtState.townQuery);
  var all = gtTownsForGov(gtState.govId).filter(function(tw){
    if(!q) return true;
    var hay = gtNorm((tw.nameAr||"") + " " + (tw.nameEn||"") + " " + (Array.isArray(tw.altNames) ? tw.altNames.join(" ") : (tw.altNames||"")));
    return hay.indexOf(q) >= 0;
  });
  all.sort(function(a,b){ return String(a.nameAr||a.nameEn||"").localeCompare(String(b.nameAr||b.nameEn||""), "ar"); });
  gtTownFiltered = all;
  var cap = gov ? gtCapitalTown(gov) : null;
  var html = "";
  if(cap) html += '<button type="button" class="btn btn-ghost btn-block gt-town" data-gt-town="capital">🏛️ ' + esc(lang==="ar" ? (cap.nameAr||cap.nameEn) : (cap.nameEn||cap.nameAr)) + ' — ' + esc(t("gtCapitalOption")) + '</button>';
  var shown = all.slice(0, 100);
  html += shown.map(function(tw, i){
    return '<button type="button" class="btn btn-ghost btn-block gt-town" data-gt-town="' + i + '">' + esc(gtTownLabel(tw)) + '</button>';
  }).join("");
  if(all.length > shown.length) html += '<p class="muted small">' + esc(t("gtMoreResults")) + ' (' + (all.length - shown.length) + ')</p>';
  return html;
}
function gtPlaceListHTML(){
  var q = gtNorm(gtState.placeQuery);
  var all = places.filter(function(p){
    if(!q) return true;
    var hay = gtNorm(placeText(p,"name") + " " + (p.name&&p.name.en||"") + " " + L(p.city) + " " + L(p.gov));
    return hay.indexOf(q) >= 0;
  });
  return all.slice(0, 30).map(function(p){
    return '<button type="button" class="btn btn-ghost btn-block gt-place" data-gt-place="' + p.id + '">' + esc(placeText(p,"name")) + ' • ' + esc(L(p.city)) + '</button>';
  }).join("");
}
function gtBindTownList(){
  var list = document.getElementById("gt-town-list"); if(!list) return;
  list.querySelectorAll("[data-gt-town]").forEach(function(b){
    b.addEventListener("click", function(){
      var v = b.getAttribute("data-gt-town");
      if(v==="capital"){ var g = gtGovById(gtState.govId); gtState.town = g ? gtCapitalTown(g) : null; }
      else { gtState.town = gtTownFiltered[+v] || null; }
      renderGetThere();
    });
  });
}
function gtBindPlaceList(){
  var list = document.getElementById("gt-place-list"); if(!list) return;
  list.querySelectorAll("[data-gt-place]").forEach(function(b){
    b.addEventListener("click", function(){ gtState.placeId = b.getAttribute("data-gt-place"); renderGetThere(); });
  });
}
function renderGetThere(placeId){
  if(placeId) gtState.placeId = placeId;
  var d = getThereData(), td = townsData();
  if(!d || !td){
    $("#view").innerHTML = '<div class="wrap"><section class="section"><h2>🗺️ ' + esc(t("gtPageTitle")) + '</h2><p class="muted">' + esc(t("gtLoading")) + '</p></section></div>';
    loadUpdate2Data().then(function(){ renderGetThere(gtState.placeId || undefined); }).catch(function(){
      $("#view").innerHTML = '<div class="wrap"><section class="section"><h2>🗺️ ' + esc(t("gtPageTitle")) + '</h2><p class="muted">' + esc(t("gtNoData")) + '</p><p><a class="btn" href="#/home">← ' + esc(t("home")) + '</a></p></section></div>';
    });
    return;
  }
  var govs = d.governorates || [];
  var html = '<div class="wrap"><section class="section"><h2>🗺️ ' + esc(t("gtPageTitle")) + '</h2>';
  /* step 1: governorate */
  html += '<div class="panel"><label>' + esc(t("gtChooseGov")) + '</label><select id="gt-gov"><option value="">—</option>'
    + govs.map(function(g){ return '<option value="' + g.id + '"' + (gtState.govId===g.id ? ' selected' : '') + '>' + esc(L({ar:g.nameAr, en:g.nameEn})) + '</option>'; }).join("")
    + '</select></div>';
  /* step 2: town (CSV picker — replaces the hub-city picker) */
  if(gtState.govId){
    html += '<div class="panel"><label>' + esc(t("gtChooseTown")) + '</label>'
      + '<input id="gt-town-q" type="search" placeholder="' + esc(t("gtSearchTown")) + '" value="' + esc(gtState.townQuery) + '">'
      + '<p class="muted small">' + esc(t("gtGovCaveat")) + '</p>'
      + '<div id="gt-town-list">' + gtTownListHTML() + '</div></div>';
  }
  /* step 3: place (only when no placeId came from the hash / place page) */
  if(gtState.town && !gtState.placeId){
    html += '<div class="panel"><label>' + esc(t("gtChoosePlace")) + '</label>'
      + '<input id="gt-place-q" type="search" placeholder="' + esc(t("gtSearchPlace")) + '" value="' + esc(gtState.placeQuery) + '">'
      + '<div id="gt-place-list">' + gtPlaceListHTML() + '</div></div>';
  }
  /* step 4: answer */
  if(gtState.town && gtState.placeId){
    var pp = getPlace(gtState.placeId);
    html += '<p class="muted">📍 ' + esc(pp ? placeText(pp,"name") : gtState.placeId) + '</p>'
      + gtAnswerHTML(gtState.placeId, gtState.govId, gtState.town)
      + '<p><button type="button" class="btn btn-ghost" id="gt-restart">↺ ' + esc(t("gtRestart")) + '</button></p>';
  }
  html += gtOsmAttrHTML() + '</section></div>';
  $("#view").innerHTML = html;
  try{ window.scrollTo(0,0); }catch(e){}
  var gs = document.getElementById("gt-gov");
  if(gs) gs.addEventListener("change", function(){ gtState.govId = gs.value; gtState.town = null; gtState.townQuery = ""; renderGetThere(); });
  var tq = document.getElementById("gt-town-q");
  if(tq) tq.addEventListener("input", function(){
    gtState.townQuery = tq.value;
    var list = document.getElementById("gt-town-list");
    if(list){ list.innerHTML = gtTownListHTML(); gtBindTownList(); }
  });
  gtBindTownList();
  var pq = document.getElementById("gt-place-q");
  if(pq) pq.addEventListener("input", function(){
    gtState.placeQuery = pq.value;
    var list = document.getElementById("gt-place-list");
    if(list){ list.innerHTML = gtPlaceListHTML(); gtBindPlaceList(); }
  });
  gtBindPlaceList();
  var rs = document.getElementById("gt-restart");
  if(rs) rs.addEventListener("click", function(){ gtState = {govId:"", town:null, placeId:"", townQuery:"", placeQuery:""}; renderGetThere(); });
}

/* ---------- getting-there FAB (NEW button beside .bot-fab — never touches #bot-fab / mountBot() / .bot-fab CSS) ---------- */
function mountGetThereFab(){
  if(document.getElementById("gt-fab")) return;
  var b = document.createElement("button");
  b.id = "gt-fab"; b.className = "gt-fab"; b.type = "button";
  b.innerHTML = "🗺️"; b.title = t("gtTitle"); b.setAttribute("aria-label", t("gtTitle"));
  b.addEventListener("click", function(){ location.hash = "#/get-there"; });
  document.body.appendChild(b);
}

/* ---------- bot: mode first, then the getting-there flow ---------- */
function botAskMode(){
  bot.step = "mode";
  botSay(esc(t("gtBotQMode")));
  botSetInput('<div class="bot-chips">'
    + '<button type="button" class="bot-chip" data-bot-act="mode-plan">'+esc(t("gtBotPlan"))+'</button>'
    + '<button type="button" class="bot-chip" data-bot-act="mode-go">'+esc(t("gtBotGo"))+'</button>'
    + '<button type="button" class="bot-chip" data-bot-act="mode-food">'+esc(t("mlBotFood"))+'</button>'
    + '</div>');
}
function botGtEnsureData(next){
  if(getThereData() && townsData()){ next(); return; }
  botSay(esc(t("gtLoading")));
  loadUpdate2Data().then(function(){ next(); }).catch(function(){
    botSay(esc(t("gtNoData")));
    botSetInput('<button type="button" class="btn btn-teal btn-block" data-bot-act="restart">↺ '+esc(botText("botStartOver"))+'</button>');
  });
}
function botAskGtPlace(){
  bot.step = "gt-place";
  botSay(esc(t("gtBotQPlace")));
  var opts = places.slice().sort(function(a,b){ return String(placeText(a,"name")).localeCompare(String(placeText(b,"name")), "ar"); })
    .map(function(p){ return '<option value="' + p.id + '">' + esc(placeText(p,"name")) + ' • ' + esc(L(p.city)) + '</option>'; }).join("");
  botSetInput('<select id="bot-gt-place">' + opts + '</select><button type="button" class="btn btn-teal btn-block" data-bot-act="gt-place-go">✓ ' + esc(botText("botContinue")) + '</button>');
}
function botAskGtGov(){
  bot.step = "gt-gov";
  botSay(esc(t("gtBotQGov")));
  var d = getThereData();
  var opts = (d ? d.governorates : []).map(function(g){ return '<option value="' + g.id + '">' + esc(L({ar:g.nameAr, en:g.nameEn})) + '</option>'; }).join("");
  botSetInput('<p class="muted small">📍 ' + esc(botText("botLocPrompt")) + '</p>'
    + '<button type="button" class="btn btn-teal btn-block" data-bot-act="gt-loc">' + esc(botText("botUseLoc")) + '</button>'
    + '<select id="bot-gt-gov" style="margin-top:6px">' + opts + '</select><button type="button" class="btn btn-teal btn-block" data-bot-act="gt-gov-go">✓ ' + esc(botText("botContinue")) + '</button>'
    + '<div class="bot-chips" style="margin-top:6px"><button type="button" class="bot-chip" data-bot-act="gt-skip-origin">' + esc(t("gtSkip")) + '</button></div>');
}
function botAskGtTown(){
  bot.step = "gt-town";
  botSay(esc(t("gtBotQTown")));
  var towns = gtTownsForGov(bot.answers.gt.govId);
  bot.answers.gt._towns = towns;
  var gov = gtGovById(bot.answers.gt.govId);
  var cap = gov ? gtCapitalTown(gov) : null;
  var opts = (cap ? '<option value="capital">🏛️ ' + esc(lang==="ar" ? (cap.nameAr||cap.nameEn) : (cap.nameEn||cap.nameAr)) + ' — ' + esc(t("gtCapitalOption")) + '</option>' : '')
    + towns.map(function(tw, i){ return '<option value="' + i + '">' + esc(gtTownLabel(tw)) + '</option>'; }).join("");
  botSetInput('<p class="muted small">' + esc(t("gtGovCaveat")) + '</p><select id="bot-gt-town">' + opts + '</select><button type="button" class="btn btn-teal btn-block" data-bot-act="gt-town-go">✓ ' + esc(botText("botContinue")) + '</button>'
    + '<div class="bot-chips" style="margin-top:6px"><button type="button" class="bot-chip" data-bot-act="gt-skip-origin">' + esc(t("gtSkip")) + '</button></div>');
}
/* The "use my location" tap in get-there mode (at the governorate
   step). On success the device position becomes the START POINT: the
   nearest town is found, and the answer is rendered from the device
   (gtAnswerHTMLDevice) — the manual gov/town pick is skipped. On any
   failure the manual governorate select stays on screen, unchanged. */
function botGtUseLocation(){
  botSay(esc(botText("botUseLoc")), "user");
  botRequestLocation(function(loc){
    var near = gtNearestTown(loc);
    if(!near){ botSay(esc(botText("botLocNoTown"))); return; }
    bot.deviceLoc = loc;
    bot.answers.gt = bot.answers.gt || {};
    bot.answers.gt.govId = near.govId; bot.answers.gt.town = near.town;
    bot.answers.gt.deviceLoc = loc; bot.answers.gt.deviceNear = near;
    /* Item 5: the place comes AFTER the origin now, so a device fix
       lands on the place question (not the answer) unless a place is
       already set. botGtShowAnswer still renders from the device
       (gtAnswerHTMLDevice) once the place is picked. */
    if(bot.answers.gt.placeId) botGtShowAnswer();
    else botTypingThen(botAskGtPlace, 300);
  }, function(reason){
    botSay(esc(botLocFailText(reason)));
  });
}
function botGtShowAnswer(){
  var a = bot.answers.gt || {};
  bot.step = "gt-answer";
  botSetInput("");
  botTypingThen(function(){
    if(a.deviceLoc && a.deviceNear) botSay(gtAnswerHTMLDevice(a.placeId, a.deviceLoc, a.deviceNear));
    else botSay(gtAnswerHTML(a.placeId, a.govId, a.town));
    botSetInput('<button type="button" class="btn btn-teal btn-block" data-bot-act="restart">↺ ' + esc(botText("botStartOver")) + '</button>');
  }, 300);
}

function mountBot(){
  if(!featureEnabled("bot")) return;
  if(document.getElementById("bot-fab")) return;
  const fab = document.createElement("button");
  fab.id = "bot-fab"; fab.className = "bot-fab"; fab.type = "button";
  fab.innerHTML = "🤖"; fab.title = t("botTitle"); fab.setAttribute("aria-label", t("botTitle"));
  fab.addEventListener("click", botToggle);
  const panel = document.createElement("div");
  panel.id = "bot-panel"; panel.className = "bot-panel hidden";
  panel.innerHTML = '<div class="bot-head"><b>🤖 <span id="bot-title">'+esc(t("botTitle"))+'</span></b><button type="button" id="bot-close" aria-label="close">✕</button></div>'
    + '<div id="bot-msgs" class="bot-msgs"></div>'
    + '<div id="bot-input" class="bot-input"></div>';
  document.body.appendChild(fab);
  document.body.appendChild(panel);
  panel.querySelector("#bot-close").addEventListener("click", botToggle);
  panel.addEventListener("click", botPanelClick);
}
function botToggle(){
  const panel = document.getElementById("bot-panel");
  const fab = document.getElementById("bot-fab");
  if(!panel) return;
  const hidden = panel.classList.toggle("hidden");
  bot.open = !hidden;
  if(fab) fab.textContent = bot.open ? "✕" : "🤖";
  if(bot.open && !bot.started) botStart();
}

/* ---------- planning menu (home declutter, 2026-11-28) ----------
   The home banners for the four go-out flows (today / friends / builder /
   my trips) were removed from the home screen; ONE gold pill button
   (opposite side from the bot FAB, same bottom row) opens this small
   menu instead. The pill shows the visible label t("pmPill")
   ("نظّم رحلتك") + a white circle with the compass; its accessible
   name stays t("pmFab") ("خروجاتي"). The button shows on the home
   route only (body.route-home, set in route()).
   Menu items use the flows' own i18n titles for today (tdTitle) and trips
   (trips); friends and planner use the Variant B menu labels pmFriends
   ("أخرج مع صحابي") and pmPlanner ("باني الرحلات"). Items are shown
   only for enabled features. */
function planMenuItems(){
  var all = [
    {icon:"🎯", label:t("tdTitle"), route:"#/today", feat:"today"},
    {icon:"👥", label:t("pmFriends"), route:"#/friends", feat:"friends"},
    {icon:"🗺️", label:t("pmPlanner"), route:"#/planner", feat:"planner"},
    {icon:"✈️", label:t("trips"), route:"#/trips", feat:"trips"}
  ];
  return all.filter(function(it){ return featureEnabled(it.feat); });
}
function planFabSync(){
  var fab = document.getElementById("plan-fab");
  var menu = document.getElementById("plan-menu");
  if(!fab || !menu) return;
  var items = planMenuItems();
  fab.title = t("pmFab");
  fab.setAttribute("aria-label", t("pmFab"));
  var lbl = fab.querySelector(".plan-fab-label");
  if(lbl) lbl.textContent = t("pmPill");
  fab.style.display = items.length ? "" : "none";
  menu.innerHTML = '<div class="plan-menu-title">'+esc(t("pmTitle"))+'</div>'
    + items.map(function(it){
        return '<button type="button" class="plan-menu-item" role="menuitem" onclick="MG.planMenuGo(\''+it.route+'\')"><span class="pm-ic">'+it.icon+'</span><span>'+esc(it.label)+'</span><span class="pm-arrow">'+arrowEnd()+'</span></button>';
      }).join("");
}
function mountPlanFab(){
  if(document.getElementById("plan-fab")) return;
  var fab = document.createElement("button");
  fab.id = "plan-fab"; fab.className = "plan-fab"; fab.type = "button";
  fab.innerHTML = '<span class="plan-fab-in"><span class="plan-fab-label"></span><span class="plan-fab-ic">🧭</span></span>';
  fab.addEventListener("click", function(e){ e.stopPropagation(); planMenuToggle(); });
  var menu = document.createElement("div");
  menu.id = "plan-menu"; menu.className = "plan-menu"; menu.setAttribute("role", "menu");
  menu.setAttribute("aria-label", t("pmTitle"));
  document.body.appendChild(fab);
  document.body.appendChild(menu);
  planFabSync();
  document.addEventListener("click", function(e){
    var m = document.getElementById("plan-menu");
    if(!m || !m.classList.contains("open")) return;
    if(e.target && e.target.closest && (e.target.closest("#plan-menu") || e.target.closest("#plan-fab"))) return;
    planMenuClose();
  });
  document.addEventListener("keydown", function(e){
    if(e.key === "Escape") planMenuClose();
  });
}
function planMenuToggle(){
  var menu = document.getElementById("plan-menu");
  if(!menu) return;
  planFabSync();
  menu.classList.toggle("open");
}
function planMenuClose(){
  var menu = document.getElementById("plan-menu");
  if(menu) menu.classList.remove("open");
}
function planMenuGo(route){
  planMenuClose();
  location.hash = route;
}
function botMsgsEl(){ return document.getElementById("bot-msgs"); }
function botScroll(){ const m = botMsgsEl(); if(m) m.scrollTop = m.scrollHeight; }
function botSay(html, who){
  const m = botMsgsEl(); if(!m) return null;
  const div = document.createElement("div");
  div.className = "bot-msg" + (who==="user" ? " user" : "");
  div.innerHTML = html;
  m.appendChild(div);
  botScroll();
  return div;
}
function botTypingThen(fn, ms){
  const m = botMsgsEl(); if(!m){ fn(); return; }
  const div = document.createElement("div");
  div.className = "bot-msg bot-typing";
  div.innerHTML = "<span></span><span></span><span></span>";
  m.appendChild(div);
  botScroll();
  setTimeout(function(){ if(div.parentNode) div.parentNode.removeChild(div); fn(); }, ms==null?300:ms);
}
function botSetInput(html){
  const el = document.getElementById("bot-input");
  if(el) el.innerHTML = html || "";
}
function botStart(){
  bot.answers = { types: [] }; bot.plan = null; bot.started = true; bot.step = "lang";
  bot.foodShown = null; bot.foodPlaceId = null; bot.foodErrorEl = null;
  /* [Update 2 item 4] the device position lives ONLY in memory, in this
     object — it is never written to localStorage, a share link or a trip.
     Restarting the bot forgets it. */
  bot.deviceLoc = null; bot.foodOrigin = null;
  const m = botMsgsEl(); if(m) m.innerHTML = "";
  botSay(esc(botText("botWelcome")));
  botAskMode();
}
function botAskLang(){
  bot.step = "lang";
  botSay(esc(botText("botQLang")));
  const chips = LANGS.map(function(l){
    return '<button type="button" class="bot-chip" data-bot-act="lang" data-bot-val="'+l.code+'">'+esc(l.native)+'</button>';
  }).join("");
  botSetInput('<div class="bot-chips">' + chips
    + '<button type="button" class="bot-chip" data-bot-act="continue">'+esc(botText("botContinue"))+'</button></div>');
}
function botAskDays(){
  bot.step = "days";
  botSay(esc(botText("botQDays")));
  botSetInput('<div class="bot-chips">' + [1,2,3,4,5,7,10,14].map(function(n){
    return '<button type="button" class="bot-chip" data-bot-act="days" data-bot-val="'+n+'">'+n+'</button>';
  }).join("") + '</div>');
}
function botAskBudget(){
  bot.step = "budget";
  botSay(esc(botText("botQBudget")));
  botSetInput('<div class="bot-chips">'
    + '<button type="button" class="bot-chip" data-bot-act="budget" data-bot-val="eco">'+esc(botText("botBudgetEco"))+'</button>'
    + '<button type="button" class="bot-chip" data-bot-act="budget" data-bot-val="mid">'+esc(botText("botBudgetMid"))+'</button>'
    + '<button type="button" class="bot-chip" data-bot-act="budget" data-bot-val="lux">'+esc(botText("botBudgetLux"))+'</button></div>');
}
function botAskVisitor(){
  bot.step = "visitor";
  botSay(esc(botText("botQVisitor")));
  botSetInput('<div class="bot-chips">'
    + '<button type="button" class="bot-chip" data-bot-act="visitor" data-bot-val="eg">'+esc(botText("botVisitorEg"))+'</button>'
    + '<button type="button" class="bot-chip" data-bot-act="visitor" data-bot-val="foreign">'+esc(botText("botVisitorForeign"))+'</button></div>');
}
function botAskTypes(){
  bot.step = "types";
  botSay(esc(botText("botQTypes")));
  /* categories are read dynamically — a category the admin adds appears here */
  const list = categories.map(function(c){
    return '<label class="bot-type"><input type="checkbox" data-bot-type="'+c.id+'"> <span>'+(c.icon||"📍")+' '+esc(L(c.name))+'</span></label>';
  }).join("");
  botSetInput('<div>' + list
    + '<button type="button" class="btn btn-teal btn-block" data-bot-act="types-done">✓ '+esc(botText("botTypesDone"))+'</button></div>');
}
function botAskCity(){
  bot.step = "city";
  botSay(esc(botText("botQCity")));
  const seen = {};
  const cities = [];
  places.forEach(function(p){
    if(!seen[p.city.ar]){ seen[p.city.ar] = true; cities.push({ ar: p.city.ar, en: p.city.en }); }
  });
  cities.sort(function(a,b){ return (a.en||a.ar).localeCompare(b.en||b.ar); });
  botSetInput('<select id="bot-city"><option value="any">'+esc(botText("botCityAny"))+'</option>'
    + cities.map(function(c){ return '<option value="'+esc(c.ar)+'">'+esc(L(c))+'</option>'; }).join("")
    + '</select><button type="button" class="btn btn-teal btn-block" data-bot-act="city-go">✓ '+esc(botText("botContinue"))+'</button>');
}
function botAskGroup(){
  bot.step = "group";
  botSay(esc(botText("botQGroup")));
  botSetInput('<div class="bot-chips">'
    + '<button type="button" class="bot-chip" data-bot-act="group" data-bot-val="solo">'+esc(botText("botGroupSolo"))+'</button>'
    + '<button type="button" class="bot-chip" data-bot-act="group" data-bot-val="couple">'+esc(botText("botGroupCouple"))+'</button>'
    + '<button type="button" class="bot-chip" data-bot-act="group" data-bot-val="family">'+esc(botText("botGroupFamily"))+'</button>'
    + '<button type="button" class="bot-chip" data-bot-act="group" data-bot-val="friends">'+esc(botText("botGroupFriends"))+'</button></div>');
}
/* Bot plan-mode meals (owner 2026-11-29): the bot plan shows meals with
   the SAME rules as the planner (buildBuilderMeals): 3 meals/day on
   multi-day plans (lunch only on a 1-day plan), anchors first/mid/last
   stop of each day, ONE shared used-set across the whole plan
   (brand-dedupe: no repeated brand on consecutive meals), cuisine
   "any" (the bot asks no cuisine). Distances come from the dataset
   (mealDistText); the approximate-location label comes from
   directionsBtn via mealDirectionsHTML, exactly as in the planner rows.
   While the dataset loads, restaurant is null + loading:true and the
   row shows the loading line (or the honest note after give-up). */
function botPlanMeals(plan){
  var data = restaurantsData();
  var slots = builderMealSlots(plan.days);
  var used = {};
  /* A0: same as the planner — the shared variety module seeds `used`
     with the restaurants this user was served in recent bot plans for
     these inputs (plan._mealExclude, set by botGeneratePlan), so a new
     bot plan picks different restaurants. */
  (plan._mealExclude || []).forEach(function(k){ if(k) used[k] = true; });
  var out = (plan.daysPlan || []).map(function(day){
    var ids = (day || []).map(function(x){ return x.p.id; });
    var anchors = builderDayMealAnchors(ids);
    return slots.map(function(meal){
      var pid = anchors[meal] || null;
      var p = pid ? mealPickVariedUsed(pid, "any", used) : null;
      var rec = p && p.best ? p.best : null;
      return { meal: meal, placeId: pid, cuisine: "any",
        restaurant: rec ? mealRestaurantRec(rec) : null, loading: !data };
    });
  });
  return out;
}
function botResultHTML(plan){
  const a = bot.answers;
  const typeNames = a.types.map(function(id){ const c = catOf(id); return c ? L(c.name) : id; }).join("، ");
  let h = '<div class="bot-plan"><h3>✨ '+esc(botText("botPlanTitle"))+'</h3>'
    + '<p class="muted small">'+a.days+' '+esc(botText("botDays"))+' • '+esc(botText("botGroup"+cap(a.group)))+' • '+esc(typeNames)+'</p>'
    + (plan.exhausted ? varietyNoteHTML() : '');
  plan.daysPlan.forEach(function(day, i){
    const cities = [];
    day.forEach(function(x){ const c = L(x.p.city); if(cities.indexOf(c)<0) cities.push(c); });
    h += '<div class="bot-day"><b>📅 '+esc(botText("botDay"))+' '+(i+1)+(day.length?' — '+esc(cities.join(" + ")):"")+'</b>';
    if(day.length){
      h += '<ul>' + day.map(function(x){
        return '<li><a href="#/place/'+x.p.id+'">'+esc(placeText(x.p,"name"))+'</a> — '+(x.price? fmt(x.price)+" "+t("egp") : t("free"))+'</li>';
      }).join("") + '</ul>';
    } else {
      h += '<div class="muted">🌴 '+esc(botText("botFreeDay"))+'</div>';
    }
    var dayMeals = (plan._meals && plan._meals[i]) || [];
    if(dayMeals.length){
      h += '<div class="bot-meals">' + dayMeals.map(function(mr){ return mealRowHTML(mr, {}); }).join("") + '</div>';
    }
    h += '</div>';
  });
  h += '<p><b>'+esc(botText("botEstCost"))+': '+fmt(plan.total)+' '+t("egp")+'</b> <span class="muted">('
    + esc(botText("botTickets"))+': '+fmt(plan.tickets)+' • '+esc(botText("botTransport"))+': '+fmt(plan.transport)
    + ' • '+fmt(plan.perPerson)+' '+t("egp")+' '+esc(botText("botPerPerson"))+')</span></p>';
  h += '<p class="muted small">'+esc(botText("botCostNote"))+'</p>';
  h += '<h4>🎒 '+esc(botText("botPacking"))+'</h4><ul class="bot-pack">'
    + botPackingFor(a.types).map(function(x){ return '<li>☑ '+esc(x)+'</li>'; }).join("") + '</ul></div>';
  return h;
}
function botGenerate(){
  bot.step = "result";
  botSetInput("");
  botTypingThen(function(){
    const plan = botGeneratePlan(bot.answers);
    if(!plan){
      botSay(esc(botText("botNoPlaces")));
      botSetInput('<button type="button" class="btn btn-teal btn-block" data-bot-act="restart">↺ '+esc(botText("botStartOver"))+'</button>');
      return;
    }
    bot.plan = plan;
    plan._meals = botPlanMeals(plan);
    /* A0: the meals served by this bot plan go into the module history,
       so the next bot plan picks different restaurants. */
    if(plan._historyKey) varietyRecordMeals(varietyUserId(), plan._historyKey, mealKeysOf(plan._meals));
    var planMsgEl = botSay(botResultHTML(plan));
    /* Meals refresh in place when the dataset lands (or gives up):
       the plan itself never waits on the load. */
    if(!restaurantsData() && typeof mealsAfterLoad === "function"){
      mealsAfterLoad(function(){
        if(!bot.plan || bot.plan !== plan) return;
        plan._meals = botPlanMeals(plan);
        if(plan._historyKey) varietyRecordMeals(varietyUserId(), plan._historyKey, mealKeysOf(plan._meals));
        if(planMsgEl && planMsgEl.parentNode) planMsgEl.innerHTML = botResultHTML(plan);
      });
    }
    botSetInput('<button type="button" class="btn btn-teal btn-block" data-bot-act="add-plan">🧳 '+esc(botText("botAddToPlanner"))+'</button>'
      + '<button type="button" class="btn btn-ghost btn-block" data-bot-act="restart" style="margin-top:6px">↺ '+esc(botText("botStartOver"))+'</button>');
  }, 600);
}
function botAddToPlanner(){
  const plan = bot.plan; if(!plan) return;
  plan.placeIds.forEach(function(id){ tripSel.add(id); });
  LS.set("tripSel", [...tripSel]);
  /* [FIX determinism] explicit user action ("add this bot plan to the
     planner"): these seeds survive the next planner open. Without the
     flag, renderPlanner() clears leftover picks — so a bot plan added
     in an earlier session can never silently seed a later build. */
  tripSelKeepForBuild = true;
  toast(t("botAdded"));
  location.hash = "#/planner";
  setTimeout(function(){ try{ buildAutoTrip(); }catch(e){} }, 150);
}
function botSetLang(code){
  if(!LANGS.some(function(x){ return x.code===code; })) code = "en";
  lang = code; LS.set("lang", code);
  applyLang();
  applyI18nStatic();
  applySettings();
  render();
  const bt = document.getElementById("bot-title"); if(bt) bt.textContent = t("botTitle");
  const fab = document.getElementById("bot-fab"); if(fab) fab.title = t("botTitle");
}
/* ---------- meals in the bot (MasrGuide Update 2 Preview 1, worker C) ----------
   APPLIES AFTER worker B: anchored on B's mode-go chip
   '<button type="button" class="bot-chip" data-bot-act="mode-go">'+esc(t("gtBotGo"))+'</button>'.
   Adds a third chip "عايز أكل قريب من مكان" (mode-food). Owner 03:46:
   the flow asks for GPS right away (botFoodStart) and lists the 3
   nearest restaurants to the device position; the place select is only
   the fallback when location is denied / unavailable / times out.
   Guided only — no free-text NLP is built.
   NEVER touches mountBot() or .bot-fab. Insert these two functions right
   before `function botPanelClick(e){`. The chip + the botPanelClick
   branches are applied by apply-meals-bot.py. */
/* ---------- device location (Update 2, item 4 — owner 2026-11-29) ----
   navigator.geolocation, asked ONLY on a USER TAP (never on page load,
   never on bot open, never automatically). The position stays IN THE
   BROWSER ONLY: it lives in bot.deviceLoc (memory, cleared by botStart)
   and is never written to localStorage, never sent in any request, never
   logged, never put in a share link or a saved trip (those carry place
   ids only).
   [Geolocation fix 2026-11-29 — owner iPhone: the tap showed
   denied/unavailable] The own backstop timer (_locTimeoutMs, 20s,
   raised from 10s) is armed only once the permission state is known,
   so it never counts the time the iOS permission prompt is open (the
   permission query runs in parallel — never before the
   getCurrentPosition call, which must stay synchronous in the tap
   handler). If the Permissions API is absent, the 20s timer is armed
   at once. The browser's timeout option alone is not enough — a stuck
   provider must fall back to the manual pick with a clear message, not
   spin forever. Options: enableHighAccuracy FALSE first (faster and
   more reliable on iPhone), native timeout ~15s, maximumAge ~60s (a
   recent cached fix is fine). One retry with enableHighAccuracy TRUE,
   only on TIMEOUT. Test seam: setLocTimeout(ms). */
var _locTimeoutMs = 20000;
var _locNativeTimeoutMs = 15000;
var _locMaxAgeMs = 60000;
function setLocTimeout(ms){ _locTimeoutMs = Math.max(0, +ms || 0); }
/* Egypt, roughly: lat 22.0–31.7, lng 24.7–36.9. A position outside it is
   refused plainly (no distances computed from outside Egypt). */
function botLocInEgypt(lat, lng){
  return lat >= 22.0 && lat <= 31.7 && lng >= 24.7 && lng <= 36.9;
}
/* In-app browsers (WhatsApp, Facebook, Instagram, Line, Telegram, or a
   bare iOS WebView) often block geolocation entirely. Detected from the
   user agent so the failure message can tell the user to open the link
   in Safari. An iOS WebView is an iPhone/iPad UA without "Safari/". */
function botIsInAppBrowser(){
  var ua = (typeof navigator !== "undefined" && navigator.userAgent) || "";
  if(/WhatsApp|FBAN|FBAV|Instagram|Telegram/i.test(ua)) return true;
  if(/\bLine\b/i.test(ua)) return true;
  if(/iPhone|iPad|iPod/i.test(ua) && ua.indexOf("Safari/") === -1) return true;
  return false;
}
function botRequestLocation(ok, fail){
  if(!navigator.geolocation || typeof navigator.geolocation.getCurrentPosition !== "function"){ fail("unsupported"); return; }
  var done = false;
  var timer = null;
  var attempt = 0;
  var timerArmed = false;
  function armTimer(){
    if(timerArmed || done) return; timerArmed = true;
    clearTimeout(timer);
    timer = setTimeout(function(){ if(done) return; done = true; fail("timeout"); }, _locTimeoutMs);
  }
  function request(){
    attempt++;
    var myAttempt = attempt;
    var highAccuracy = myAttempt > 1; /* first try low accuracy; retry (TIMEOUT only) high accuracy */
    try{
      navigator.geolocation.getCurrentPosition(function(pos){
        if(done || myAttempt !== attempt) return; done = true; clearTimeout(timer);
        var c = pos && pos.coords;
        if(!c || c.latitude == null || c.longitude == null){ fail("unavailable"); return; }
        if(!botLocInEgypt(c.latitude, c.longitude)){ fail("outside"); return; }
        ok({lat: c.latitude, lng: c.longitude, accuracy: (c.accuracy == null ? null : Math.round(c.accuracy))});
      }, function(err){
        if(done || myAttempt !== attempt) return;
        if(err && err.code === 3 && myAttempt === 1){
          /* One retry, high accuracy, TIMEOUT only. Permission is
             already known (the user granted), so arm the backstop now. */
          timerArmed = false; armTimer();
          request(); return;
        }
        done = true; clearTimeout(timer);
        if(err && err.code === 1) fail("denied");
        else if(err && err.code === 3) fail("timeout");
        else fail("unavailable");
      }, {enableHighAccuracy: highAccuracy, timeout: _locNativeTimeoutMs, maximumAge: _locMaxAgeMs});
    }catch(e){ if(!done){ done = true; clearTimeout(timer); fail("unavailable"); } }
  }
  /* Arm the own backstop only once the permission state is known, so it
     never counts the time the iOS prompt is open. The query runs in
     parallel (never before the getCurrentPosition call, which stays
     synchronous in the tap handler). Fallback: no Permissions API →
     arm the 20s timer at once. Safety: if the change event never
     fires, arm after 30s so a stuck provider still times out. */
  var permSettled = false;
  function armOnce(){ if(!permSettled){ permSettled = true; armTimer(); } }
  try{
    if(navigator.permissions && typeof navigator.permissions.query === "function"){
      navigator.permissions.query({name: "geolocation"}).then(function(st){
        if(!st || st.state === "granted" || st.state === "denied") return armOnce();
        var settled = false;
        function onChange(){
          if(settled) return; settled = true;
          try{ st.removeEventListener("change", onChange); }catch(e){}
          armOnce();
        }
        var attached = false;
        try{
          if(typeof st.addEventListener === "function"){ st.addEventListener("change", onChange); attached = true; }
          else if("onchange" in st){ st.onchange = onChange; attached = true; }
        }catch(e){}
        if(!attached) return armOnce();
        if(st.state === "granted" || st.state === "denied"){ settled = true; return armOnce(); }
        setTimeout(function(){ if(!settled){ settled = true; armOnce(); } }, 30000);
      }).catch(function(){ armOnce(); });
    } else armOnce();
  }catch(e){ armOnce(); }
  request();
}
/* The failure text for a location error: the reason's own message,
   plus a tiny visible diagnostic with the reason code (no location
   data) so the owner can tell which error the phone returned — 1
   denied, 2 unavailable, 3 timeout — plus, in an in-app browser, the
   "open in Safari" hint. "outside" and "unsupported" are not
   geolocation errors, so they get their own message with no code and
   no Safari hint, and "outside" is never reported as denied. */
function botLocFailText(reason){
  var txt, code;
  if(reason === "timeout"){ txt = botText("botLocTimeout"); code = 3; }
  else if(reason === "outside") return botText("botLocOutside");
  else if(reason === "unsupported") return botText("botLocUnsupported");
  else if(reason === "unavailable"){ txt = botText("botLocUnavailable"); code = 2; }
  else { txt = botText("botLocDenied"); code = 1; }
  var out = txt + " " + botText("botLocCode").replace("{n}", String(code));
  if(botIsInAppBrowser()) out += " " + botText("botLocInApp");
  return out;
}
/* All restaurants in the dataset, by device distance (nearest first).
   Same record shape as the place lists (mealRestaurantRec), with
   distanceM REPLACED by the distance from the device. Deduped by osmId
   (the same restaurant can sit in several place entries) — the nearest
   instance wins. Pure: reads the dataset + the given position only. */
function botFoodDeviceCandidates(loc){
  var data = restaurantsData();
  if(!data) return [];
  var byId = {};
  (data.restaurantsByPlace || []).forEach(function(e){
    (e.restaurants || []).forEach(function(r){
      if(r.lat == null || r.lng == null) return;
      var dM = Math.round(havKm(loc, {lat: r.lat, lng: r.lng}) * 1000);
      var k = String(r.osmId || (r.name && (r.name.ar || r.name.en)) || "");
      if(!k) return;
      if(!byId[k] || dM < byId[k].distanceM) byId[k] = {rec: r, distanceM: dM};
    });
  });
  var out = Object.keys(byId).map(function(k){
    var it = byId[k]; var rec = mealRestaurantRec(it.rec); rec.distanceM = it.distanceM; return rec;
  });
  out.sort(function(a, b){
    var da = a.distanceM == null ? 1e9 : a.distanceM, db = b.distanceM == null ? 1e9 : b.distanceM;
    if(da !== db) return da - db;
    var oa = String(a.osmId || ""), ob = String(b.osmId || "");
    return oa < ob ? -1 : oa > ob ? 1 : 0;
  });
  return out;
}
/* The bot food list for a DEVICE position: exactly 3 restaurants (or
   fewer when the data has fewer), nearest first. Same shown-set +
   module-history rules as the place list (botFoodListHTML): the first
   batch is always the nearest 3; "show more" never repeats a restaurant
   already shown in this conversation or an earlier one (scope key
   "__device__"). No pinning — a device position has no plan meal. */
function botFoodDeviceListHTML(){
  var loc = bot.deviceLoc;
  if(!loc) return '<span class="muted small">' + esc(botText("mlBotFoodNone")) + '</span>';
  var sorted = botFoodDeviceCandidates(loc);
  if(!sorted.length) return '<span class="muted small">' + esc(botText("mlBotFoodNone")) + '</span>';
  var shown = bot.foodShown || {};
  var firstBatch = Object.keys(shown).length === 0;
  var excludeKeys = {};
  Object.keys(shown).forEach(function(k){ excludeKeys[k] = true; });
  if(!firstBatch){
    try{
      varietyShownMeals(varietyUserId(), varietyHistoryKey("bot-food", ["__device__"]))
        .forEach(function(k){ excludeKeys[k] = true; });
    }catch(e){}
  }
  var rest = sorted.filter(function(r){ return !excludeKeys[mealRestKey(r)]; });
  var three = rest.slice(0, 3);
  if(!three.length) return '<span class="muted small">' + esc(botText("mlFoodNoMore")) + '</span>';
  three.forEach(function(r){ shown[mealRestKey(r)] = true; });
  bot.foodShown = shown;
  try{
    varietyRecord(varietyUserId(), varietyHistoryKey("bot-food", ["__device__"]), [],
      three.map(function(r){ return mealRestKey(r); }).filter(Boolean));
  }catch(e){}
  var h = '<div class="bot-food"><b>🍽️ ' + esc(botText("mlBotFoodTop")) + '</b><ul>'
    + three.map(function(r){
        return '<li><b>' + esc(mealRestName(r)) + '</b> — ' + esc(mealCuisineText(r))
          + (r.distanceM != null ? ' • ' + esc(mealDistText(r)) : '')
          + ' ' + mealDirectionsHTML(r, null) + '</li>';
      }).join("") + '</ul></div>';
  return h;
}
function botFoodDeviceRemaining(){
  if(!restaurantsData() || !bot.deviceLoc) return 0;
  var shown = bot.foodShown || {};
  var extra = {};
  try{
    varietyShownMeals(varietyUserId(), varietyHistoryKey("bot-food", ["__device__"]))
      .forEach(function(k){ extra[k] = true; });
  }catch(e){}
  var n = 0;
  botFoodDeviceCandidates(bot.deviceLoc).forEach(function(r){
    var k = mealRestKey(r);
    if(!shown[k] && !extra[k]) n++;
  });
  return n;
}
function botSetFoodInputDevice(){
  var h = '';
  if(botFoodDeviceRemaining() > 0)
    h += '<button type="button" class="btn btn-teal btn-block" data-bot-act="food-more">➕ ' + esc(botText("mlFoodMore")) + '</button>';
  h += '<button type="button" class="btn btn-ghost btn-block" data-bot-act="restart" style="margin-top:6px">↺ ' + esc(botText("botStartOver")) + '</button>';
  botSetInput(h);
}
/* Render the bot food answer for the DEVICE position. Same load/error
   shape as botFoodRender: if the dataset is not loaded yet, load it and
   replace the loading line when it lands; on give-up / failure show the
   error + retry (never a forever spinner). */
function botFoodRenderDevice(replaceEl){
  if(!bot.deviceLoc){ botSay(esc(botText("mlBotFoodNone"))); return; }
  if(restaurantsData()){
    var h = botFoodDeviceListHTML();
    if(replaceEl && replaceEl.parentNode) replaceEl.innerHTML = h;
    else botSay(h);
    botSetFoodInputDevice();
    return;
  }
  var el = replaceEl || botSay('<span class="muted small">⏳ ' + esc(t("mlLoading")) + '</span>');
  if(replaceEl && replaceEl.parentNode)
    el.innerHTML = '<span class="muted small">⏳ ' + esc(t("mlLoading")) + '</span>';
  var settled = false;
  mealsAfterLoad(function(){
    if(restaurantsData()){
      if(settled) return; settled = true;
      if(el && el.parentNode) el.innerHTML = botFoodDeviceListHTML();
      botSetFoodInputDevice();
    } else if(_mealsGaveUp){
      if(el && el.parentNode) el.innerHTML = '<span class="muted small">⚠️ ' + esc(t("mlLoadFailed")) + '</span>';
      bot.foodErrorEl = el; bot.foodPlaceId = null;
      botSetInput('<button type="button" class="btn btn-teal btn-block" data-bot-act="food-retry">↻ ' + esc(t("mlRetry")) + '</button>'
        + '<button type="button" class="btn btn-ghost btn-block" data-bot-act="restart" style="margin-top:6px">↺ ' + esc(botText("botStartOver")) + '</button>');
    }
  });
}
/* The device-food answer header: nearest restaurants + the start
   labelled "من موقعك الحالي (تقريبي)" + the literal "الموقع تقريبي"
   label + the accuracy. Shared by the GPS-first entry (botFoodStart)
   and the "use my location" retry tap (botFoodUseLocation). */
function botFoodDeviceHeaderHTML(loc){
  return '<b>📍 ' + esc(botText("botLocFoodNear")) + '</b> <span class="muted small">'
    + esc(botText("botLocFrom"))
    + ' • ' + esc(botText("botLocApprox"))
    + (loc.accuracy != null ? ' • ' + esc(botText("botLocAccuracy").replace("{m}", String(loc.accuracy))) : '')
    + '</span>';
}
/* Owner spec 2026-11-29 03:46: entering the food flow asks for the
   browser GPS RIGHT AWAY — the place picker is ONLY the fallback when
   location is denied / unavailable / times out (a short Arabic line
   says why, then the picker appears). No location is stored or sent
   anywhere: bot.deviceLoc lives in memory only (botStart clears it). */
function botFoodStart(){
  bot.foodOrigin = null; bot.deviceLoc = null;
  bot.foodPlaceId = null; bot.foodShown = {}; bot.foodErrorEl = null;
  var locatingEl = botSay('<span class="muted small">⏳ ' + esc(botText("botLocAsking")) + '</span>');
  botRequestLocation(function(loc){
    bot.deviceLoc = loc; bot.foodOrigin = "device";
    if(locatingEl && locatingEl.parentNode) locatingEl.remove();
    botSay(botFoodDeviceHeaderHTML(loc));
    botFoodRenderDevice();
  }, function(reason){
    if(locatingEl && locatingEl.parentNode) locatingEl.innerHTML = esc(botLocFailText(reason));
    botAskFoodPlace();
  });
}
/* The "use my location" tap in food mode (retry from the fallback
   picker). On success the answer is the 3 nearest restaurants to the
   device position (accuracy shown); on any failure the manual place
   pick stays on screen, unchanged. */
function botFoodUseLocation(){
  botSay(esc(botText("botUseLoc")), "user");
  botRequestLocation(function(loc){
    bot.deviceLoc = loc; bot.foodOrigin = "device";
    bot.foodPlaceId = null; bot.foodShown = {}; bot.foodErrorEl = null;
    botSay(botFoodDeviceHeaderHTML(loc));
    botFoodRenderDevice();
  }, function(reason){
    botSay(esc(botLocFailText(reason)));
  });
}
function botAskFoodPlace(){
  bot.step = "food-place";
  botSay(esc(botText("mlBotFoodQ")));
  var list = places.slice().sort(function(a, b){
    return placeText(a, "name").localeCompare(placeText(b, "name"), lang === "ar" ? "ar" : "en");
  });
  botSetInput('<p class="muted small">📍 ' + esc(botText("botLocPrompt")) + '</p>'
    + '<button type="button" class="btn btn-teal btn-block" data-bot-act="food-loc">' + esc(botText("botUseLoc")) + '</button>'
    + '<select id="bot-food-place" style="margin-top:6px">'
    + list.map(function(p){
        return '<option value="' + esc(p.id) + '">' + esc(placeText(p, "name")) + ' — ' + esc(L(p.city)) + '</option>';
      }).join("")
    + '</select><button type="button" class="btn btn-teal btn-block" data-bot-act="food-go">✓ ' + esc(botText("botContinue")) + '</button>');
}
/* The bot's food pick for a place. Precedence (owner 2026-11-29):
   (1) a SAVED TRIP's meal at this place — the bot and the plan never
   disagree about where to eat; (2) the CURRENT plan's meal at this
   place — the bot plan just built (bot.plan._meals) or the planner
   build on screen (window._lastBuilder._meals); (3) otherwise the same
   mealPickVaried logic the plan uses (best overall with an empty
   used-set). Returns {restaurant (meal record shape), cuisine,
   fromTrip, fromPlan}. */
function botFoodPickForPlace(pid){
  var found = null, fromPlan = false;
  try{
    getTrips().forEach(function(tr){
      (tr.days || []).forEach(function(d){
        (d.meals || []).forEach(function(mr){
          if(!found && mr && mr.placeId === pid && mr.restaurant) found = mr;
        });
      });
    });
  }catch(e){}
  if(found) return { restaurant: found.restaurant, cuisine: found.cuisine || "any", fromTrip: true, fromPlan: false };
  try{
    var sources = [];
    if(bot.plan && bot.plan._meals) sources.push(bot.plan._meals);
    if(window._lastBuilder && window._lastBuilder._meals) sources.push(window._lastBuilder._meals);
    sources.forEach(function(days){
      (days || []).forEach(function(day){
        (day || []).forEach(function(mr){
          if(!found && mr && mr.placeId === pid && mr.restaurant){ found = mr; fromPlan = true; }
        });
      });
    });
  }catch(e){}
  if(found) return { restaurant: found.restaurant, cuisine: found.cuisine || "any", fromTrip: false, fromPlan: fromPlan };
  var pick = mealPickVaried(pid, "any", {});
  if(!pick.best) return { restaurant: null, cuisine: "any", fromTrip: false, fromPlan: false };
  return { restaurant: mealRestaurantRec(pick.best), cuisine: "any", fromTrip: false, fromPlan: false };
}
/* Nearest-first order for the bot food answer: distance ascending,
   unknown distance last, osmId as the deterministic tie-break. (The
   planner's meal pick keeps its name-quality tiers; the bot food answer
   is the "3 nearest restaurants" list, so it is distance-first.) */
function botFoodSortNearest(list){
  return (list || []).slice().sort(function(a, b){
    var da = a.distanceM == null ? 1e9 : a.distanceM, db = b.distanceM == null ? 1e9 : b.distanceM;
    if(da !== db) return da - db;
    var oa = String(a.osmId || ""), ob = String(b.osmId || "");
    return oa < ob ? -1 : oa > ob ? 1 : 0;
  });
}
/* The bot food list for a place: exactly 3 restaurants (or fewer when
   the place has fewer), nearest first. The saved-trip / current-plan
   meal is pinned FIRST (marked ★) when one exists; the rest are the
   nearest not already shown. bot.foodShown tracks every restaurant
   shown for this place in this conversation, so "show more" returns
   the NEXT 3 with no repeats. Returns the list HTML (or the honest
   no-restaurant note). Pure render except for marking the shown set. */
function botFoodListHTML(pid){
  var p = getPlace(pid);
  var plan = botFoodPickForPlace(pid);
  var pick = mealRestaurants(pid, "any");
  if(!pick.best) return '<span class="muted small">' + esc(botText("mlBotFoodNone")) + '</span>';
  var shown = bot.foodShown || {};
  /* A0: the first batch is always the nearest 3 (same order every time
     for the same inputs). "Show more" never repeats a restaurant already
     shown — in this conversation OR in an earlier one for this place
     (the shared variety module's history). */
  var firstBatch = Object.keys(shown).length === 0;
  var excludeKeys = {};
  Object.keys(shown).forEach(function(k){ excludeKeys[k] = true; });
  if(!firstBatch){
    try{
      varietyShownMeals(varietyUserId(), varietyHistoryKey("bot-food", [pid]))
        .forEach(function(k){ excludeKeys[k] = true; });
    }catch(e){}
  }
  var sorted = botFoodSortNearest(pick.list);
  var top = null;
  if(plan.restaurant && (plan.fromTrip || plan.fromPlan) && !excludeKeys[mealRestKey(plan.restaurant)]) top = plan.restaurant;
  var rest = sorted.filter(function(r){
    return !excludeKeys[mealRestKey(r)] && (!top || mealRestKey(r) !== mealRestKey(top));
  });
  var three = (top ? [top] : []).concat(rest.slice(0, top ? 2 : 3).map(mealRestaurantRec));
  if(!three.length) return '<span class="muted small">' + esc(botText("mlFoodNoMore")) + '</span>';
  three.forEach(function(r){ shown[mealRestKey(r)] = true; });
  bot.foodShown = shown;
  /* Record this batch in the module history (meal keys, keyed by place),
     so a later conversation's "show more" never repeats it either. */
  try{
    varietyRecord(varietyUserId(), varietyHistoryKey("bot-food", [pid]), [],
      three.map(function(r){ return mealRestKey(r); }).filter(Boolean));
  }catch(e){}
  var h = '<div class="bot-food"><b>🍽️ ' + esc(botText("mlBotFoodTop")) + '</b><ul>'
    + three.map(function(r, i){
        var note = "";
        if(i === 0 && plan.fromTrip) note = ' <span class="muted small">★ ' + esc(t("mlBotFoodPlan")) + '</span>';
        else if(i === 0 && plan.fromPlan) note = ' <span class="muted small">★ ' + esc(t("mlBotFoodPlanCur")) + '</span>';
        return '<li><b>' + esc(mealRestName(r)) + '</b> — ' + esc(mealCuisineText(r))
          + (r.distanceM != null ? ' • ' + esc(mealDistText(r)) : '')
          + ' ' + mealDirectionsHTML(r, p) + note + '</li>';
      }).join("") + '</ul></div>';
  return h;
}
/* How many restaurants at this place are still unshown (for the
   "show more" button). 0 when the data is not loaded yet. A0: counts
   against the union of this conversation's shown set and the module
   history for this place. */
function botFoodRemaining(pid){
  if(!restaurantsData()) return 0;
  var shown = bot.foodShown || {};
  var pick = mealRestaurants(pid, "any");
  var n = 0;
  var extra = {};
  try{
    varietyShownMeals(varietyUserId(), varietyHistoryKey("bot-food", [pid]))
      .forEach(function(k){ extra[k] = true; });
  }catch(e){}
  (pick.list || []).forEach(function(r){
    var k = mealRestKey(r);
    if(!shown[k] && !extra[k]) n++;
  });
  return n;
}
function botSetFoodInput(pid){
  var h = '';
  if(botFoodRemaining(pid) > 0)
    h += '<button type="button" class="btn btn-teal btn-block" data-bot-act="food-more">➕ ' + esc(botText("mlFoodMore")) + '</button>';
  h += '<button type="button" class="btn btn-ghost btn-block" data-bot-act="restart" style="margin-top:6px">↺ ' + esc(botText("botStartOver")) + '</button>';
  botSetInput(h);
}
/* Render the bot food answer for a place. If the dataset is not loaded
   yet, this LOADS it (mealsEnsure -> loadUpdate2Data, the same loader
   the planner uses) and REPLACES the loading line with the answer when
   it lands — the old code showed "جارٍ تحميل المطاعم…" and returned
   forever (owner bug 2026-11-29). If the load gives up (8s, the Preview
   1 honest give-up), the message becomes a clear error + a retry
   button; a late arrival still replaces the error with the answer.
   replaceEl: when retrying, the error message itself is replaced. */
function botFoodRender(pid, replaceEl){
  var p = getPlace(pid);
  if(!p){ botSay(esc(botText("mlBotFoodNone"))); return; }
  if(restaurantsData()){
    var h = botFoodListHTML(pid);
    if(replaceEl && replaceEl.parentNode) replaceEl.innerHTML = h;
    else botSay(h);
    botSetFoodInput(pid);
    return;
  }
  var el = replaceEl || botSay('<span class="muted small">⏳ ' + esc(t("mlLoading")) + '</span>');
  if(replaceEl && replaceEl.parentNode)
    el.innerHTML = '<span class="muted small">⏳ ' + esc(t("mlLoading")) + '</span>';
  var settled = false;
  mealsAfterLoad(function(){
    if(restaurantsData()){
      if(settled) return; settled = true;
      if(el && el.parentNode) el.innerHTML = botFoodListHTML(pid);
      botSetFoodInput(pid);
    } else if(_mealsGaveUp){
      /* Don't settle: a late arrival can still replace the error. */
      if(el && el.parentNode) el.innerHTML = '<span class="muted small">⚠️ ' + esc(t("mlLoadFailed")) + '</span>';
      bot.foodErrorEl = el; bot.foodPlaceId = pid;
      botSetInput('<button type="button" class="btn btn-teal btn-block" data-bot-act="food-retry">↻ ' + esc(t("mlRetry")) + '</button>'
        + '<button type="button" class="btn btn-ghost btn-block" data-bot-act="restart" style="margin-top:6px">↺ ' + esc(botText("botStartOver")) + '</button>');
    }
  });
}
function botFoodGo(){
  var selEl = document.getElementById("bot-food-place");
  var pid = selEl ? selEl.value : "";
  var p = getPlace(pid);
  if(!p){ botSay(esc(botText("mlBotFoodNone"))); return; }
  botSay(esc(placeText(p, "name")), "user");
  botSetInput("");
  bot.foodPlaceId = pid;
  bot.foodShown = {};
  bot.foodErrorEl = null;
  botTypingThen(function(){ botFoodRender(pid); }, 300);
}

function botPanelClick(e){
  const el = e.target && e.target.closest ? e.target.closest("[data-bot-act]") : null;
  if(!el) return;
  const act = el.getAttribute("data-bot-act");
  const val = el.getAttribute("data-bot-val");
  if(act==="lang"){
    const l = langDef(val);
    botSay(esc(l.native||l.name), "user");
    botSetLang(val);
    botTypingThen(botAskDays, 300);
  }
  else if(act==="mode-plan"){
    botSay(esc(t("gtBotPlan")), "user");
    botTypingThen(botAskLang, 300);
  }
  else if(act==="mode-go"){
    botSay(esc(t("gtBotGo")), "user");
    bot.answers.gt = {};
    botTypingThen(function(){ botGtEnsureData(botAskGtGov); }, 300);
  }
  else if(act==="gt-place-go"){
    var _pe = document.getElementById("bot-gt-place");
    var _pid = _pe ? _pe.value : "";
    if(!_pid) return;
    bot.answers.gt.placeId = _pid;
    var _pp = getPlace(_pid);
    botSay(esc(_pp ? placeText(_pp,"name") : _pid), "user");
    /* Item 5: the place is the LAST step, so show the answer directly —
       botGtShowAnswer already has its own typing pause. (Routing through
       botTypingThen here would double the delay and leave a stale
       callback pending when the bot restarts.) */
    botGtShowAnswer();
  }
  else if(act==="gt-gov-go"){
    var _ge = document.getElementById("bot-gt-gov");
    var _gid = _ge ? _ge.value : "";
    if(!_gid) return;
    bot.answers.gt.govId = _gid;
    var _gg = gtGovById(_gid);
    botSay(esc(_gg ? L({ar:_gg.nameAr, en:_gg.nameEn}) : _gid), "user");
    botTypingThen(botAskGtTown, 300);
  }
  else if(act==="gt-skip-origin"){
    botSay(esc(t("gtSkip")), "user");
    bot.answers.gt.govId = "cairo";
    var _cg = gtGovById("cairo");
    bot.answers.gt.town = _cg ? gtCapitalTown(_cg) : null;
    /* Item 5: the place comes AFTER the origin now, so a skip lands on
       the place question (not the answer) unless a place is already set. */
    if(bot.answers.gt.placeId) botGtShowAnswer();
    else botTypingThen(botAskGtPlace, 300);
  }
  else if(act==="gt-town-go"){
    var _te = document.getElementById("bot-gt-town");
    var _tv = _te ? _te.value : "";
    var _tw = null;
    if(_tv==="capital"){ var _g2 = gtGovById(bot.answers.gt.govId); _tw = _g2 ? gtCapitalTown(_g2) : null; }
    else if(_tv!=="" && bot.answers.gt._towns){ _tw = bot.answers.gt._towns[+_tv] || null; }
    if(!_tw) return;
    bot.answers.gt.town = _tw;
    botSay(esc(lang==="ar" ? (_tw.nameAr||_tw.nameEn) : (_tw.nameEn||_tw.nameAr)), "user");
    botTypingThen(botAskGtPlace, 300);
  }
  else if(act==="continue"){
    botSay(esc(botText("botContinue")), "user");
    botTypingThen(botAskDays, 300);
  }
  else if(act==="days"){
    botSay(esc(val+" "+botText("botDays")), "user");
    bot.answers.days = +val;
    botTypingThen(botAskBudget, 300);
  }
  else if(act==="budget"){
    botSay(esc(botText("botBudget"+cap(val))), "user");
    bot.answers.budget = val;
    botTypingThen(botAskVisitor, 300);
  }
  else if(act==="visitor"){
    botSay(esc(botText(val==="eg"?"botVisitorEg":"botVisitorForeign")), "user");
    bot.answers.visitor = val;
    botTypingThen(botAskTypes, 300);
  }
  else if(act==="types-done"){
    const sel = [];
    document.querySelectorAll("#bot-panel input[data-bot-type]:checked").forEach(function(cb){ sel.push(cb.getAttribute("data-bot-type")); });
    if(!sel.length){ botSay(esc(botText("botQTypes"))); return; }
    bot.answers.types = sel;
    const names = sel.map(function(id){ const c = catOf(id); return c ? L(c.name) : id; }).join("، ");
    botSay(esc(names), "user");
    botTypingThen(botAskCity, 300);
  }
  else if(act==="city-go"){
    const selEl = document.getElementById("bot-city");
    const v = selEl ? selEl.value : "any";
    bot.answers.city = v;
    let label = botText("botCityAny");
    if(v!=="any"){
      const p = places.find(function(x){ return x.city.ar===v; });
      if(p) label = L(p.city);
    }
    botSay(esc(label), "user");
    botTypingThen(botAskGroup, 300);
  }
  else if(act==="group"){
    botSay(esc(botText("botGroup"+cap(val))), "user");
    bot.answers.group = val;
    botSay(esc(botText("botGenerating")));
    botGenerate();
  }
  else if(act==="mode-food"){
    botSay(esc(botText("mlBotFood")), "user");
    /* Geolocation fix 2026-11-29: call botFoodStart SYNCHRONOUSLY in
       the tap handler. The old botTypingThen(..., 300) delayed the
       getCurrentPosition call by 300ms, so it no longer came from a
       direct user tap and iOS Safari would not show the permission
       prompt (or denied it). */
    botFoodStart();
  }
  else if(act==="food-go"){ botFoodGo(); }
  else if(act==="food-loc"){ botFoodUseLocation(); }
  else if(act==="gt-loc"){ botGtUseLocation(); }
  else if(act==="food-more"){
    /* A2/A0: show the NEXT 3 restaurants for this place, without
       repeats (botFoodListHTML excludes the shown set). Device mode
       renders the next 3 near the device position instead. */
    if(bot.foodOrigin === "device" && bot.deviceLoc) botFoodRenderDevice();
    else {
      var _fpid = bot.foodPlaceId || "";
      if(_fpid) botFoodRender(_fpid);
    }
  }
  else if(act==="food-retry"){
    /* A2/A0: retry the failed load, replacing the error message. */
    var _errEl = bot.foodErrorEl;
    if(bot.foodOrigin === "device" && bot.deviceLoc){ bot.foodErrorEl = null; botFoodRenderDevice(_errEl); }
    else {
      var _rpid = bot.foodPlaceId || "";
      if(_rpid){ bot.foodErrorEl = null; botFoodRender(_rpid, _errEl); }
    }
  }
  else if(act==="add-plan"){ botAddToPlanner(); }
  else if(act==="restart"){ botStart(); }
}

/* ---------- boot ---------- */
/* ---------- app lock (owner switch in the admin Security section) ----------
   The lock state lives in Firestore mg_settings/appLock {locked}. The
   public site reads it at load (bundled default = unlocked, then the
   remote settings merge in initFirebase) and shows a full-screen
   "closed / under maintenance" screen instead of the site. The screen
   re-checks every 60s and reloads automatically when the owner reopens.
   Test-only seam (Playwright e2e, same pattern as the admin TEST_FB):
   window.MG_PUBLIC_TEST_SETTINGS = {appLock:{locked:true},
   payment:{mode:'paid', instapayHandle:'x@instapay'}, paymentMethods:{...}}
   forces settings without a live Firestore. Never set by the app itself. */
const DEFAULT_PAY_METHODS = [
  {id:'instapay', name:{ar:'InstaPay — تحويل يدوي', en:'InstaPay — manual transfer'}, instructions:{ar:'حوّل المبلغ إلى عنوان InstaPay التالي، ثم اضغط "دفعت".', en:'Transfer the amount to the following InstaPay address, then tap "I paid".'}, enabled:false},
  {id:'cash', name:{ar:'دفع نقدي', en:'Cash payment'}, instructions:{ar:'ادفع نقداً عند الاستلام / في المكان.', en:'Pay in cash on delivery / at the place.'}, enabled:false},
  {id:'paymob', name:{ar:'Paymob — بطاقة عبر بوابة (لاحقاً)', en:'Paymob — card via gateway (later)'}, instructions:{ar:'تُفعَّل لاحقاً — لا مفاتيح محفوظة.', en:'Enabled later — no keys stored.'}, enabled:false}
];
function applyTestSettings(){
  const ts = window.MG_PUBLIC_TEST_SETTINGS;
  if(!ts) return;
  if(ts.payment){
    if(ts.payment.mode) settings.paymentMode = ts.payment.mode;
    if(ts.payment.instapayHandle !== undefined) settings.instapayHandle = ts.payment.instapayHandle;
  }
  if(ts.paymentMethods) settings.paymentMethods = ts.paymentMethods;
  if(ts.appLock) settings.appLock = ts.appLock;
}
function appLockState(){
  const ts = window.MG_PUBLIC_TEST_SETTINGS;
  if(ts && ts.appLock && typeof ts.appLock.locked === 'boolean') return !!ts.appLock.locked;
  return !!(settings.appLock && settings.appLock.locked);
}
let lockPoll = null;
function showLockScreen(){
  hideSplash(); /* [FIX lock-gate] the maintenance screen replaces the splash */
  const ls = document.getElementById("lock-screen");
  const appEl = document.getElementById("app");
  const langScreen = document.getElementById("lang-screen");
  if(ls){
    ls.hidden = false;
    ls.dir = (lang === "ar" ? "rtl" : "ltr");
    ls.innerHTML = '<div class="lock-card"><div class="lock-logo">🇪🇬 MasrGuide</div><h1>' + esc(t("appLockedTitle")) + '</h1><p>' + esc(t("appLockedMsg")) + '</p></div>';
  }
  if(appEl) appEl.classList.add("hidden");
  if(langScreen) langScreen.classList.add("hidden");
  document.documentElement.lang = lang || "ar";
  document.documentElement.dir = (lang === "ar" ? "rtl" : "ltr");
  if(!lockPoll && fdb && fmod){
    lockPoll = setInterval(async ()=>{
      try{
        const { doc, getDoc } = fmod;
        const snap = await withTimeout(getDoc(doc(fdb, "mg_settings", "appLock")), 8000);
        if(snap && snap.exists && snap.exists() && snap.data()){
          /* [FIX lock-gate] a live re-check is a known state: cache it. */
          lockKnown = true; lockCacheWrite(!!snap.data().locked);
          if(snap.data().locked !== true){ location.reload(); }
        }
      }catch(e){}
    }, 60000);
  }
  return true;
}
function hideLockScreen(){
  const ls = document.getElementById("lock-screen");
  if(ls){ ls.hidden = true; ls.innerHTML = ""; }
  if(lockPoll){ clearInterval(lockPoll); lockPoll = null; }
}
function checkAppLock(){ return appLockState() ? showLockScreen() : (hideLockScreen(), false); }

/* ---------- [FIX lock-gate] lock-state gating (2026-11-28) ----------
   BUG (manager, live 2026-11-28 13:51): on a fresh visit the FULL home
   page rendered from bundled data (bundled appLock defaults to unlocked)
   and stayed visible for ~4-8 s until the live Firestore read returned;
   on a slow network / an 8 s read timeout the home stayed visible even
   though the owner had locked the app.
   FIX — never render home content until the lock state is KNOWN:
   - A neutral splash (logo only, in index.html, visible from the first
     paint) covers the page until a lock state is known.
   - The last known lock state is cached in localStorage (mg_lockCache)
     and used IMMEDIATELY on later visits: cached locked -> the
     maintenance screen at once (no wait for the live read); cached
     unlocked -> home renders immediately, then the live read re-confirms
     in the background.
   - A failed / timed-out live read falls back to the cached state.
   - No cache + a failed / timed-out read -> the splash stays up with a
     retry button. Home content is NEVER shown while the state is unknown.
   - The lock state is re-checked when the tab becomes visible again or
     the window regains focus (returning to the tab / waking the phone).
   - Read-only: no Firestore writes anywhere in this block (the cache is
     localStorage only). The 60s poll in showLockScreen() is unchanged
     apart from writing the cache. */
let lockKnown = false;        /* a live lock read succeeded this session */
function lockCacheRead(){
  try{
    const v = LS.get("lockCache", null);
    if(v && typeof v.locked === "boolean" && typeof v.at === "number") return v;
  }catch(e){}
  return null;
}
function lockCacheWrite(locked){
  try{ LS.set("lockCache", { locked: !!locked, at: Date.now() }); }catch(e){}
}
function showSplash(){
  const s = document.getElementById("lock-splash");
  if(s) s.hidden = false;
  const app = document.getElementById("app"); if(app) app.classList.add("hidden");
  const ls = document.getElementById("lang-screen"); if(ls) ls.classList.add("hidden");
}
function hideSplash(){
  const s = document.getElementById("lock-splash");
  if(s) s.hidden = true;
}
function showSplashRetry(){
  const s = document.getElementById("lock-splash");
  if(!s) return;
  s.hidden = false;
  const r = document.getElementById("lock-retry");
  if(r) r.hidden = false;
  const app = document.getElementById("app"); if(app) app.classList.add("hidden");
  const ls = document.getElementById("lang-screen"); if(ls) ls.classList.add("hidden");
}
function lockRetry(){
  const r = document.getElementById("lock-retry");
  if(r) r.hidden = true;
  if(fdb && fmod){
    /* Firebase is already up: just re-read the settings (fast path). */
    loadFromFirestore().then(function(){
      if(gateState !== 'open'){ hideSplash(); renderGateScreen(); return; }
      if(lockKnown){ hideSplash(); bootMain(); return; }
      showSplashRetry();
    });
    return;
  }
  lockInitPromise = null; /* allow a fresh init attempt (the last one failed) */
  initFirebase().then(function(){
    if(gateState !== 'open'){ hideSplash(); renderGateScreen(); return; }
    if(lockKnown){ hideSplash(); bootMain(); return; }
    showSplashRetry();
  });
}
/* Re-check the lock state when the tab becomes visible again or the window
   regains focus (returning to the tab / waking the phone). Throttled to
   one re-check per 10 s — a focus + visibilitychange pair fires together
   on return. Skipped while gated (the gate screen is the active screen;
   the lock is checked after the gate opens) and while Firebase is not up
   (boot's init covers it). A failed read keeps the current screen. */
let lockRefreshAt = 0;
function lockRefresh(){
  const now = Date.now();
  if(now - lockRefreshAt < 10000) return;
  lockRefreshAt = now;
  if(!fdb || !fmod) return;
  if(gateState !== 'open') return;
  if(document.hidden) return;
  (async ()=>{
    try{
      const { doc, getDoc } = fmod;
      const snap = await withTimeout(getDoc(doc(fdb, "mg_settings", "appLock")), 8000);
      if(!snap || !snap.exists || !snap.exists()) return;
      const locked = !!(snap.data() && snap.data().locked);
      lockKnown = true;
      lockCacheWrite(locked);
      if(locked){ hideSplash(); showLockScreen(); }
      else {
        const lsEl = document.getElementById("lock-screen");
        if(lsEl && !lsEl.hidden){ hideLockScreen(); bootMain(); }
      }
    }catch(e){ /* keep the current screen + cached state */ }
  })();
}
document.addEventListener("visibilitychange", function(){ if(!document.hidden) lockRefresh(); });
window.addEventListener("focus", lockRefresh);

/* ---------- stub checkout (no real money) ----------
   Reached from the paywall "subscribe" button. If payment mode is not
   paid, or no method is enabled, it only shows a message and sends
   NOTHING. Otherwise it records ONE mg_orders doc {status:'pending'}
   (InstaPay: "I paid" after a manual transfer; cash: "confirm order")
   for the owner to approve (paid) or reject (cancelled) in the admin. */
function checkoutMethodChanged(){
  const sel = (document.querySelector('input[name="co-method"]:checked') || {}).value || 'cash';
  const ip = document.getElementById("co-instapay");
  if(ip) ip.hidden = (sel !== 'instapay');
  const btn = document.getElementById("co-submit");
  if(btn) btn.textContent = sel === 'instapay' ? t("checkoutPaidBtn") : t("checkoutConfirmBtn");
}
function submitCheckout(planId){
  const plan = (subPlans || []).find(p => p.id === planId);
  const msg = document.getElementById("co-msg");
  const showMsg = (txt, bad) => { if(msg){ msg.hidden = false; msg.textContent = txt; msg.className = "msg" + (bad ? " err" : ""); } };
  if(!plan || settings.paymentMode !== "paid"){ showMsg(t("checkoutDisabled"), true); return; }
  /* [FIX paid-mode] a non-purchasable plan (null price / active=false)
     cannot be ordered even by a direct submit call. */
  if(!purchasablePlans().some(p => p.id === planId)){ showMsg(t("planNotAvailable"), true); return; }
  const method = (document.querySelector('input[name="co-method"]:checked') || {}).value || '';
  const name = ((document.getElementById("co-name") || {}).value || '').trim();
  const phone = ((document.getElementById("co-phone") || {}).value || '').trim();
  if(name.length < 2){ showMsg(t("checkoutName") + " — " + t("checkoutFailed"), true); return; }
  if(phone.replace(/\D/g, '').length < 6){ showMsg(t("checkoutPhone") + " — " + t("checkoutFailed"), true); return; }
  if(method !== 'instapay' && method !== 'cash'){ showMsg(t("checkoutNoMethods"), true); return; }
  const order = {planId: plan.id, planName: L(plan.name) || plan.id, amount: (plan.price != null ? plan.price : 0), method, name, phone, status: 'pending', createdAt: Date.now()};
  fsAdd("mg_orders", order).then(id => {
    if(!id){ showMsg(t("checkoutFailed"), true); return; }
    showMsg(t("checkoutSuccess"), false);
    const btn = document.getElementById("co-submit"); if(btn) btn.disabled = true;
  });
}
function renderCheckout(planId){
  const rawPlan = (subPlans || []).find(p => p.id === planId);
  const plan = purchasablePlans().find(p => p.id === planId);
  let html = '<div class="wrap"><h1>' + esc(t("checkoutTitle")) + '</h1>';
  if(settings.paymentMode !== "paid"){
    html += '<div class="card"><p class="msg err">' + esc(t("checkoutDisabled")) + '</p><p><a class="btn" href="#/home">← ' + esc(t("home")) + '</a></p></div></div>';
    $("#view").innerHTML = html; return;
  }
  if(!rawPlan){
    html += '<div class="card"><p>' + esc(t("checkoutChoosePlan")) + '</p><p><a class="btn" href="#/home">← ' + esc(t("home")) + '</a></p></div></div>';
    $("#view").innerHTML = html; return;
  }
  /* [FIX paid-mode] a plan with a null price or active=false is never
     purchasable — not even by navigating directly to its checkout URL. */
  if(!plan){
    html += '<div class="card"><p class="msg err">' + esc(t("planNotAvailable")) + '</p><p><a class="btn" href="#/home">← ' + esc(t("home")) + '</a></p></div></div>';
    $("#view").innerHTML = html; return;
  }
  const allMethods = (((settings.paymentMethods && settings.paymentMethods.methods) || []).length ? settings.paymentMethods.methods : DEFAULT_PAY_METHODS);
  const methods = allMethods.filter(m => m.enabled && (m.id === "instapay" || m.id === "cash"));
  if(!methods.length){
    html += '<div class="card"><p class="msg err">' + esc(t("checkoutNoMethods")) + '</p><p><a class="btn" href="#/home">← ' + esc(t("home")) + '</a></p></div></div>';
    $("#view").innerHTML = html; return;
  }
  const first = methods[0];
  const ipMethod = methods.find(m => m.id === 'instapay');
  html += '<div class="card"><h2>' + esc(L(plan.name) || plan.id) + '</h2><p>' + fmt(plan.price != null ? plan.price : 0) + ' ' + esc(t("egp")) + '</p>'
    + '<div id="co-methods">' + methods.map(m =>
      '<label class="co-method"><input type="radio" name="co-method" value="' + esc(m.id) + '"' + (m.id === first.id ? ' checked' : '') + ' onchange="MG.checkoutMethodChanged()"> <b>' + esc(L(m.name) || m.id) + '</b><br><span class="muted">' + esc(L(m.instructions) || '') + '</span></label>').join('') + '</div>'
    + '<div id="co-instapay" ' + (first.id === 'instapay' ? '' : 'hidden') + '><p>' + esc(L((ipMethod || {}).instructions) || '') + '</p>'
    + (settings.instapayHandle ? '<p><b>' + esc(t("checkoutInstapayHandle")) + ':</b> <span dir="ltr">' + esc(settings.instapayHandle) + '</span></p>' : '') + '</div>'
    + '<div class="form-grid"><div><label>' + esc(t("checkoutName")) + '</label><input id="co-name"></div>'
    + '<div><label>' + esc(t("checkoutPhone")) + '</label><input id="co-phone" dir="ltr"></div></div>'
    + '<div class="row" style="margin-top:12px"><button class="btn btn-teal" id="co-submit" onclick="MG.submitCheckout(\'' + esc(plan.id) + '\')">' + esc(first.id === 'instapay' ? t("checkoutPaidBtn") : t("checkoutConfirmBtn")) + '</button></div>'
    + '<p id="co-msg" class="msg" hidden></p></div></div>';
  $("#view").innerHTML = html;
}

function renderInitial(){ /* [FIX stage5d-1] one guarded initial paint at boot */
  const gp = gatePending; gatePending = false;
  try{ render(); }finally{ gatePending = gp; }
}
function render(){ route(); }
function bootMain(){
  /* Post-lock-gate boot body: language screen, first paint, Firebase
     init. Runs once the lock state is known (live read) or a cached state
     applies (cached-unlocked renders immediately; cached-locked shows the
     maintenance screen and only reaches here after a live unlock).
     initFirebase() is idempotent, so calling it here after an earlier
     no-cache init is a no-op. */
  if(appLockState()){ hideSplash(); showLockScreen(); initFirebase(); return; }
  if(!lang){
    hideSplash();
    document.documentElement.lang="ar"; document.documentElement.dir="rtl";
    const ls = $("#lang-screen"); if(ls) ls.classList.remove("hidden");
    const app = $("#app"); if(app) app.classList.add("hidden");
    return;
  }
  applyLang();
  const ls = $("#lang-screen"); if(ls) ls.classList.add("hidden");
  const app = $("#app"); if(app) app.classList.remove("hidden");
  applyI18nStatic();
  applySettings();
  /* [FIX lock-gate] the first paint happens here only because the lock
     state is known (or a cached-unlocked state applies). With no cache
     the splash stays up until initFirebase() resolves (see boot()).
     [FIX stage5d-1] the gate decision still lands via initFirebase()
     below and replaces the view with the gate screen when gated. */
  hideSplash();
  /* [PREVIEW update2] sign-in gate BEFORE the first paint. The access gate
     still wins: initFirebase() keeps running below, and its .then() shows
     the access-gate screen when gated. */
  if(authPreviewNeedsGate()){
    renderAuthGateScreen();
    initFirebase().then(function(){
      if(gateState !== 'open'){ renderGateScreen(); }
      else if(authPreviewNeedsGate()){ renderAuthGateScreen(); }
      else { render(); mountBot(); mountPlanFab(); mountGetThereFab(); }
    });
    return;
  }
  renderInitial(); mountBot(); mountPlanFab(); mountGetThereFab();
  authPreviewBooted = true;
  initFirebase().then(function(){
    if(gateState === 'open'){ render(); mountBot(); mountPlanFab(); mountGetThereFab(); }
    else { renderGateScreen(); }
  });
  /* [PREVIEW BUILD] No service worker: this preview must not register one,
     so it can never take over another page on the same domain. */
}
function boot(){
  seedData();
  buildLangButtons();
  applyTestSettings();
  /* [FIX lock-gate] never render home content until the lock state is
     known. The splash (logo only) is visible in the HTML from the first
     paint and is hidden only once a lock state is known. */
  if(appLockState()){ hideSplash(); showLockScreen(); initFirebase(); return; } /* test seam / bundled lock */
  const cached = lockCacheRead();
  if(cached && cached.locked === true){
    /* Cached locked: maintenance screen immediately, no wait for the
       live read. The live read re-confirms in the background. */
    hideSplash(); showLockScreen();
    initFirebase().then(function(){
      if(gateState !== 'open'){ renderGateScreen(); return; }
      if(lockKnown && !appLockState()){ hideLockScreen(); bootMain(); }
      /* locked still, or the read failed: stay on the maintenance screen
         (fail-closed to the cached locked state). */
    });
    return;
  }
  if(cached && cached.locked === false){
    /* Cached unlocked: render home immediately (fast path), re-confirm
       the lock state in the background via bootMain()'s initFirebase(). */
    bootMain();
    return;
  }
  /* No cache: keep the splash up and do the live read first. */
  showSplash();
  initFirebase().then(function(){
    if(gateState !== 'open'){ hideSplash(); renderGateScreen(); return; }
    if(lockKnown){ hideSplash(); bootMain(); return; }
    /* The live read failed / timed out and there is no cache: keep the
       splash with a retry button. Never show home content. */
    showSplashRetry();
  });
}
window.MG_gatePass = gateSubmitPasscode;
window.MG_gateCode = gateSubmitCode;
window.MG_authSubmit = authPreviewSubmit;
window.MG_authGoogle = authPreviewGoogle;
window.MG_authRegister = authPreviewRegister;
window.MG_authTestUser = authPreviewTestUser;
window.MG_lockRetry = lockRetry; /* [FIX lock-gate] splash retry button */
window.MG_t = k => t(k);
return {
  boot, setLang, showLangScreen, showNotifications, authSignOut: authPreviewSignOut, toggleFav, toggleTripSel: toggleTrip,
  openCat, searchHome, searchHomeKey, normAr, getSuggestions, setRate, submitRating, bookTicket, submitBookingRequest, setBookingTarget, savePlan, delPlan,
  buildAutoTrip, saveBuilderTrip, builderPickGov, builderCompanionsChanged, builderTypeChanged, builderEditInputs, regeneratePlan, regenerateFromTrip,
  todayGo, todaySet, todayGov, todayShow, todayBack, todayRestart, todayAgain, todayGenerate,
  friendsGo, friendsSet, friendsGov, friendsToggleInterest, friendsShow, friendsBack, friendsRestart, friendsAgain, friendsGenerate, friendsShare, friendsShareURL, friendsShareText, friendsFromQuery,
  delTrip, saveTodayOuting, saveFriendsOuting, renameTrip, tripRemoveStop, tripMoveStop, tripAddStop, tripSetStart, tripAddDay, tripRemoveDay, shareTrip, exportTrip, printTrip,
  mealToggle, mealCuisine, setMealCuisine,
  tripRemoveStopUI, tripMoveStopUI, tripAddStopUI, tripAddDayUI, tripRemoveDayUI, tripSetStartUI, tripAddFilter,
  optimizeDay, subscribePlan, submitCheckout, checkoutMethodChanged, toggleAdVideo, botToggle, botStart, botAddToPlanner, planMenuGo,
  _bot: ()=>bot, _botConfig: botConfig, _botGenerate: botGeneratePlan, _botPacking: botPackingFor,
  _todayGenerate: todayGenerate, _todayParseHours: todayParseHours, _todayCardHTML: todayCardHTML,
  _friendsGenerate: friendsGenerate, _friendsCardHTML: friendsCardHTML, _friendsShareURL: friendsShareURL, _friendsShareText: friendsShareText, _friendsFromQuery: friendsFromQuery, _outingConfig: outingConfig, _setOutingOverrides: setOutingOverrides,
  _setAds: (a)=>{ ads = a || []; },
  _trips: ()=>listTrips(), _sampleTrip: buildSampleTrip,
  _saveOuting: saveOuting, _tripFromOuting: tripFromOuting, _outingSavedId: outingSavedId, _findTrip: findTrip, _tripsKey: TRIPS_KEY,
  _tripShareURL: tripShareURL, _encodeTripPayload: encodeTripPayload, _decodeTripPayload: decodeTripPayload,
  _importSharedTrip: importSharedTrip, _renderSharedTrip: renderSharedTrip, _tripSharePayload: tripSharePayload,
  _tripExportJSON: tripExportJSON, _importTripJSON: importTripJSON, _isValidTripPayload: isValidTripPayload,
  _logEvent: logEvent, _analyticsCounts: analyticsCounts,
  /* Automatic trip builder seams (pure/sync except the map one). */
  _buildTrip: buildTrip, _tripFromBuilder: tripFromBuilder, _builderGovs: todayGovList,
  _mealsForPlace: mealsForPlace, _mealRestaurants: mealRestaurants, _setMealCuisine: setMealCuisine,
  _mealPickVaried: mealPickVaried, _mealPickVariedUsed: mealPickVariedUsed, _mealNameTier: mealNameTier, _mealRestKey: mealRestKey, _mealBrandKey: mealBrandKey, _mealKeysOf: mealKeysOf,
  _mealDefaultsFor: mealDefaultsFor, _buildOutingMeals: buildOutingMeals, _buildBuilderMeals: buildBuilderMeals,
  _dayMealsFor: dayMealsFor, _mealsEnsure: mealsEnsure, _mealsAfterLoad: mealsAfterLoad,
  _mealsRefreshCurrent: mealsRefreshCurrent, _setMealsLoadTimeout: setMealsLoadTimeout, _refreshDayMeals: refreshDayMeals,
  _outingMealsHTML: outingMealsHTML, _dayMealsHTML: dayMealsHTML, _mealCuisineOptionsHTML: mealCuisineOptionsHTML,
  _attachTripMeals: attachTripMeals, _mealToggle: mealToggle, _mealCuisine: mealCuisine,
  _botFoodPickForPlace: botFoodPickForPlace,
  _builderHash: builderHash, _builderDataVersion: builderDataVersion,
  _builderUserId: builderUserId, _builderNextCounter: builderNextCounter,
  _builderHistoryKey: builderHistoryKey, _builderHistoryHas: builderHistoryHas,
  _builderHistoryHasSet: builderHistoryHasSet,
  _builderHistoryRecord: builderHistoryRecord, _builderLastShownRank: builderLastShownRank,
  /* A0 shared variety module (one distribution for every generator). */
  _varietyUserId: varietyUserId, _varietyHistoryKey: varietyHistoryKey,
  _varietyHas: varietyHas, _varietyHasSet: varietyHasSet,
  _varietyRecord: varietyRecord, _varietyRecordMeals: varietyRecordMeals,
  _varietyLastShownRank: varietyLastShownRank,
  _varietyRecentPlaces: varietyRecentPlaces, _varietyRecentMeals: varietyRecentMeals,
  _varietyShownMeals: varietyShownMeals,
  _varietyExcludeLastN: varietyExcludeLastN,
  _varietyLeastRecentExclude: varietyLeastRecentExclude,
  _varietyRng: varietyRng, _varietyWeightedPick: varietyWeightedPick,
  _varietyNextCounter: varietyNextCounter, _varietyWidenCats: varietyWidenCats,
  _varietyNoteHTML: varietyNoteHTML, _placeAdjacentChip: placeAdjacentChip,
  _todayCurrentResult: todayCurrentResult, _friendsCurrentResult: friendsCurrentResult,
  _todayOutingKey: todayOutingKey, _friendsOutingKey: friendsOutingKey,
  _botPlanMeals: botPlanMeals, _botResultHTML: botResultHTML, _botGenerateUI: botGenerate,
  _botFoodListHTML: botFoodListHTML, _botFoodRender: botFoodRender,
  _botFoodRemaining: botFoodRemaining,
  _botRequestLocation: botRequestLocation, _botLocInEgypt: botLocInEgypt,
  _botLocFailText: botLocFailText, _botIsInAppBrowser: botIsInAppBrowser,
  _gtNearestTown: gtNearestTown, _gtAnswerHTMLDevice: gtAnswerHTMLDevice,
  _botFoodDeviceListHTML: botFoodDeviceListHTML,
  _botFoodDeviceCandidates: botFoodDeviceCandidates,
  _botFoodRenderDevice: botFoodRenderDevice, _setLocTimeout: setLocTimeout,
  _botFoodStart: botFoodStart,
  _builderFallbackExclude: builderFallbackExclude, _builderRotationExclude: builderRotationExclude,
  _builderRecentPlaces: builderRecentPlaces, _builderState: builderState,
  _builderClearState: builderClearState,
  _builderSave: saveBuilderTrip, _builderSavedId: builderSavedId,
  _builderMapStops: builderMapStops, _initBuilderMap: (stops)=>initTripMap(stops, "builder-map-shell"),
  _builderTypes: ()=>BUILDER_TYPES, _builderCompanions: ()=>BUILDER_COMPANIONS, _getService: getService,
  _bnavSvg: ()=>BNAV_SVG, _applyPubNav: applyPubNav, _renderPickList: renderPickList,
  _state: ()=>({ places, services, categories, ads, settings, lang, fdb: !!fdb }),
  _gateState: ()=>gateState, _gatePending: ()=>gatePending, _gateInfo: ()=>gateInfo,
  _gateDeviceId: gateDeviceId, _gateParseUA: gateParseUA, _gateSha256: gateSha256,
  _gateCheck: gateCheck, _gateSubmitPasscode: gateSubmitPasscode, _gateSubmitCode: gateSubmitCode,
  /* [FIX gate-anon-off] test seams: _setGateAuth simulates a successful
     anonymous sign-in (uid) or none (null); _gateLocalSession reads the
     device-local session granted when Anonymous Auth is OFF. */
  _setGateAuth: (uid)=>{ gateUid = uid || null; gateAuthed = !!uid; if(uid) gateInfo.localOnly = false; },
  _gateLocalSession: gateReadLocalSession,
  /* [FIX paid-mode] test seams for the paywall block + checkout guards. */
  _applyTestSettings: applyTestSettings,
  _setPaymentMode: (m)=>{ settings.paymentMode = m; },
  _setSubPlans: (p)=>{ subPlans = p || []; },
  _setHomepage: (hp)=>{ settings.homepage = hp; },
  _purchasablePlans: purchasablePlans, _paywallBlockHTML: paywallBlockHTML,
  _renderGateScreen: renderGateScreen, _gateScreenHTML: gateScreenHTML,
  _renderAuthGateScreen: renderAuthGateScreen, _authGateScreenHTML: authGateScreenHTML,
  _previewAuthEnabled: authPreviewEnabled, _setPreviewAuth: (b)=>{ authPreviewFlag = !!b; },
  _previewSession: authPreviewSession, _previewSignOut: authPreviewSignOut,
  _authPreviewNeedsGate: authPreviewNeedsGate, _authPreviewSubmit: authPreviewSubmit,
  _authPreviewGoogle: authPreviewGoogle, _authPreviewTestUser: authPreviewTestUser,
  _authPreviewBooted: ()=>authPreviewBooted,
  _setFdb: (db, mod)=>{ fdb = db; fmod = mod; },
  /* [FIX lock-gate] test seams: lock cache, splash, re-check, boot. */
  _loadFromFirestore: loadFromFirestore,
  _lockCacheRead: lockCacheRead, _lockCacheWrite: lockCacheWrite,
  _lockKnown: ()=>lockKnown, _setLockKnown: (v)=>{ lockKnown = !!v; },
  _showSplash: showSplash, _hideSplash: hideSplash, _showSplashRetry: showSplashRetry,
  _lockRetry: lockRetry, _lockRefresh: lockRefresh, _bootMain: bootMain,
  _resetLockInit: ()=>{ lockInitPromise = null; },
  _resetLockRefresh: ()=>{ lockRefreshAt = 0; },
  _featureEnabled: featureEnabled, _pubRenderBlock: pubRenderBlock, _pubRenderBlocks: pubRenderBlocks,
  _renderCustomPage: renderCustomPage, _loadPubPages: loadPubPages,
  _setPubFeatures: (f)=>{ pubFeatures = f; }, _setPubHomePage: (p)=>{ pubHomePage = p; },
  _setPubNav: (n)=>{ pubNav = n; }, _pubNav: ()=>pubNav, _pubFeatures: ()=>pubFeatures, _pubHomePage: ()=>pubHomePage,
  _mountBot: mountBot, _adsHTML: adsHTML, _renderHome: renderHome, _renderPlace: renderPlace,
  _mountGetThereFab: mountGetThereFab, _gtAnswerHTML: gtAnswerHTML, _getThereData: getThereData, _townsData: townsData,
  _gtLoadCalls: function(){ return _gtLoadCount; }, _gtRender: renderGetThere, _gtNearestHub: gtNearestHub, _gtCapitalTown: gtCapitalTown,
  _loadUpdate2Data: loadUpdate2Data, _getThereData: getThereData, _restaurantsData: restaurantsData, _townsData: townsData, _update2Loaded: update2Loaded,
  _mountPlanFab: mountPlanFab, _planMenuToggle: planMenuToggle, _planMenuClose: planMenuClose, _planMenuGo: planMenuGo, _planMenuItems: planMenuItems, _planFabSync: planFabSync,
  _applyPubNav: applyPubNav, _featureOffHTML: featureOffHTML
};
})();
window.MG.boot();
