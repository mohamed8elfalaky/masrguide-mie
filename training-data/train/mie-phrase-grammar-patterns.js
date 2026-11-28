// Phrase grammar used to synthesise training/test utterances. Slots: {G} place of interest area, {P} place, {D} days, {M} money,
// {C} category, {F} cuisine, {O} origin governorate/city, {N} people.
module.exports = {
plan_trip: [
 'خططلي رحلة {D} في {G}','عايز اعمل رحلة {D} ل{G}','اعملي خطة {D} في {G} بميزانية {M}','انا معايا {M} و{D} خطط لي رحلة لي ولاصحابي','نفسي اسافر {G} {D} وميزانيتي {M}',
 'رتبلي برنامج سياحي {D} في {G}','محتاج جدول رحلة {D} {C} في {G}','عاوز اروح {G} {D} اعملي خطة','ممكن تعملي خطة سفر {D} ل{G} ل{N}','جهزلي رحلة {C} {D}',
 'عايز رحلة {D} بـ {M} انا وصحابي','اقترح علي برنامج {D} في {G} فيه مطاعم ومواصلات','هنسافر {N} {G} {D} ظبطلنا الخطة','خطة رحلة عائلية {D} في {G} فيها اكل ومواصلات','عايز اخرج {D} مع صحابي بـ {M}',
 'plan a {D} trip to {G}','plan me {D} in {G} with a budget of {M}','I have {M} and {D}. Plan a trip for me and my friends','can you build an itinerary for {D} in {G}','create a {C} trip in {G} for {D}',
 'I want to travel to {G} for {D}, budget {M}','organize a family trip with restaurants and transportation {D} {G}','make me a schedule for {D} in {G}','i am visiting {G} for {D} what should i do and spend {M}','trip planner: {G}, {D}, {M}',
 'وضعلي خطة {D} في {G} من فضلك','صمم لي رحلة {C} الى {G} لمدة {D}','اريد برنامجا سياحيا لمدة {D} في {G}','اريد تنظيم رحلة الى {G} لمدة {D} بتكلفة {M}','ضعي لي جدولا {D} لزيارة {G}',
 'ezay a3mel rehla {D} fi {G}','3ayez a3mel plan {D} {G} be {M}','plan {D} {G} ya basha','هخرج {D} في {G} بـ {M} اعمل لي خطة','محتاج خطة {C} في {G} {D} لو سمحت',
 'عايزك تظبط ليا خروجة مع صحابي','ظبطلي خروجة انا وصحابي','ظبطلنا خروجة حلوة','عايز اخرج مع صحابي ظبطها','نفسي نخرج انا وصحابي اعملنا خروجة','رتبلي خروجة مع الشلة','عاوزين نخرج وننبسط ظبطلنا برنامج','اظبطلي طلعة مع صحابي','خروجة حلوة لي ولاصحابي في {G}','عايز اظبط خروجة مع اصحابي {D}','فكرني نعمل ايه انا وصحابي في {G} {D}','يلا نظبط خروجة {D} في {G} بـ {M}','set up an outing for me and my friends','arrange a hangout with my friends in {G}','help me organize a day out with friends','we wanna go out this weekend sort it out',
],
edit_plan: [
 'خلي اليوم التاني ارخص','غير اليوم الاول','عدل اليوم التالت واقلل التكلفة','قلل التكلفة','خليها ارخص شوية','الخطة غالية قللها','شيل المكان ده وحط حاجة تانية','غيّر اليوم 2','اليوم الاخير خليه اوفر','ممكن تغير اليوم التاني وتخلي الميزانية اقل',
 'change the second day and reduce the cost','make it cheaper','reduce the cost of day 2','swap day 1 for something else','the plan is too expensive lower it','replace the third day','can you make day 2 cheaper','change day 1 please','cut the cost of this trip','modify the plan to save money',
 'اجعل اليوم الثاني اقل تكلفة','بدل اليوم الاول','اريد تقليل التكلفة في الخطة','غير في الخطة خليها وفر','ارخص من كده مفيش','khaleeha arkhas','3ayez ghayar el youm el tany','day 2 ghaleyy ghayarha'
],
discover: [
 'عايز اماكن {C} في {G}','ايه احسن الاماكن {C} في {G}','رشحلي اماكن {C} في {G}','فين اروح في {G}','اماكن حلوة في {G} نخرج فيها','قولي على اماكن {C} في {G}','في ايه {C} في {G}','عايز اشوف اماكن مجانية في {G}','فيه اماكن مش مشهورة في {G}','اكتشف لي اماكن مخفية في مصر',
 'I want to visit {C} destinations in {G}','what are the best {C} places in {G}','recommend {C} places in {G}','show me places to visit in {G}','any hidden gems in {G}','list free attractions in {G}','where should I go in {G}','what is there to see in {G}','suggest some {C} spots near {G}','top attractions in {G}',
 'ما هي افضل الاماكن {C} في {G}','اريد زيارة اماكن {C} في {G}','اقترح علي وجهات {C}','اين يمكنني الذهاب في {G}','اعرض لي المعالم السياحية في {G}','ayh a7san amaken {C} fi {G}','ro7 fein fi {G}','عايز اتفسح في {G} فين','ايه اللي يتشاف في {G}','اماكن {C} حلوة'
],
compare: [
 'قارن بين {G} و{G2}','ايه الفرق بين {G} و{G2}','احسن ايه {G} ولا {G2} لمدة {D}','{G} ولا {G2} اروح فين','قارنلي {G} و{G2} لرحلة {D}','مين احسن {G} ولا {G2}','هل افضل زيارة {G} ام {G2}','ايهما انسب {G} ام {G2}','فرق بين {G} و {G2} في السياحة','اختار لي بين {G} و{G2}',
 'compare {G} and {G2} for a {D} vacation','{G} vs {G2}','which is better {G} or {G2}','difference between {G} and {G2}','should I go to {G} or {G2}','compare {G} with {G2}','{G} or {G2} for {D}','weigh {G} against {G2} for tourism','what is better for a trip: {G} or {G2}','compare the two: {G} {G2}',
 'ay a7san {G} wala {G2}','قارن {G} {G2}','{G} wla {G2} eh a7san'
],
get_there: [
 'ازاي اروح {P} من {O}','اوصل ل{P} ازاي من {O}','ايه اقرب موقف يوصلني {P} من {O}','بكام المواصلات من {O} ل{P}','انا في {O} وعايز اروح {P}','طريق {P} من {O} ياخد قد ايه','هروح {P} بالعربية من {O} هتكلفني كام بنزين','في قطر من {O} ل{P}','فين اركن عربيتي عند {P}','المسافة بين {O} و{P}',
 'how do I get to {P} from {O}','how far is {P} from {O}','how much is the bus from {O} to {P}','directions to {P} from {O}','is there a train from {O} to {P}','where can I park near {P}','what does it cost to drive from {O} to {P}','travel time from {O} to {P}','nearest station to {P} from {O}','getting to {P} from {O}',
 'كيف اصل الى {P} من {O}','ما هي وسيلة المواصلات الى {P} من {O}','كم تبعد {P} عن {O}','كم تكلفة الوصول الى {P}','ezay aro7 {P} men {O}','el mowasla lel {P} men {O}','اروح {P} بالاتوبيس من {O} بكام','طريقة الوصول لـ {P}'
],
food: [
 'اكل ايه جنب {P}','فيه مطاعم قريبة من {P}','عايز مطعم {F} جنب {P}','رشحلي مكان اكل {F} قريب من {P}','هتغدى فين جنب {P}','فين اكل {F} في {G}','مطعم كويس قريب من {P}','عايز افطر قريب من {P}','محتاج مكان عشا {F} قريب من {P}','فيه {F} حوالين {P}',
 'where can I eat near {P}','restaurants near {P}','best {F} restaurant close to {P}','I want {F} food near {P}','recommend a place for lunch near {P}','any good {F} near {P}','where to have dinner around {P}','breakfast spot near {P}','what to eat near {P}','find me a {F} restaurant in {G}',
 'اين يمكنني تناول الطعام قرب {P}','اقترح مطعما {F} بالقرب من {P}','مطاعم {F} في {G}','el akl fein 7awalein {P}','a3azz mat3am {F} 2orayeb men {P}','ايه المطاعم اللي حوالين {P}'
],
budget: [
 'كام تكلفة رحلة {D} في {G}','هتكلفني كام الرحلة','احسب لي ميزانية الرحلة','التكلفة الاجمالية كام','معايا {M} هكفي رحلة {D}','تكلفة {D} في {G} للفرد كام','احسبلي مصاريف {D} في {G}','يعني هصرف كام','ايه تكلفة الرحلة دي',
 'how much will a {D} trip to {G} cost','calculate the budget','what is the total cost','is {M} enough for {D} in {G}','estimate my trip expenses','how much should I budget for {D}','total price of the plan','what will this cost me','cost for {N} people for {D}','budget breakdown please',
 'كم تكلفة الرحلة','هل تكفي {M} لرحلة {D}','احسب التكاليف','kam t3'+'melt el re7la','el tkalefa kam'
],
place_info: [
 'احكيلي عن {P}','معلومات عن {P}','{P} بكام التذكرة','مواعيد فتح {P}','{P} بيفتح امتى','ايه تاريخ {P}','اخبرني عن {P}','سعر دخول {P}','ايه المميز في {P}','{P} فين بالظبط','يتزار قد ايه {P}',
 'tell me about {P}','information about {P}','what are the opening hours of {P}','how much is the ticket for {P}','where is {P}','history of {P}','what is {P}','is {P} worth visiting','how long to visit {P}','entry fee {P}',
 'اريد معلومات عن {P}','ما هي مواعيد زيارة {P}','كم سعر تذكرة {P}','ma3lomat 3an {P}','{P} ta2keret kam','speak about {P}'
],
nearby_help: [
 'اقرب مستشفى لـ {P}','فين صيدلية جنب {P}','محتاج دكتور قريب من {P}','في مستشفى قريبة من {P}','اقرب صيدلية من {P}','حالة طوارئ قريب من {P}','صيدلية 24 ساعة جنب {P}','مستشفى قريب',
 'nearest hospital to {P}','pharmacy near {P}','is there a hospital close to {P}','I need a pharmacy near {P}','emergency near {P}','where is the closest clinic to {P}','find a doctor near {P}',
 'اقرب مستشفى من {P}','اين توجد صيدلية قرب {P}','a2reb mostashfa le {P}','fein saydaleya ganb {P}'
],
weather: [
 'الجو عامل ايه في {G}','الطقس في {G} بكرة','هتمطر في {G}','درجة الحرارة في {G}','الجو حر في {G}','احسن وقت اروح {G} حسب الطقس','هل الجو مناسب لزيارة {G}',
 'what is the weather in {G}','will it rain in {G} tomorrow','how hot is it in {G}','best season to visit {G}','temperature in {G} now','is the weather good for {G}','weather forecast {G}','el gaw eh fi {G}'
],
greet_help: [
 'اهلا','السلام عليكم','ازيك','مرحبا','صباح الخير','مساء الخير','انت مين','تعمل ايه','ايه اللي تقدر تساعدني فيه','شكرا','متشكر جدا','تسلم','هاي','ممكن مساعدة',
 'hi','hello','hey there','good morning','who are you','what can you do','help me','thanks','thank you so much','how can you help me','hello assistant','ازيك يا مصر جايد'
],
other: [
 'احكيلي نكتة','مين كسب الماتش امبارح','بكام الدولار النهاردة','اكتبلي كود بايثون','ايه رايك في السياسة','عايز وصفة كشري','ترجملي الجملة دي','اشتريلي موبايل','احجزلي فندق وادفع','احجزلي تذكرة طيران',
 'tell me a joke','who won the football match','what is the dollar rate','write python code','what do you think about politics','give me a cake recipe','book me a hotel and pay','buy me a phone','solve this math problem','sing a song',
 'ايه اخبار البورصة','اشرحلي الفيزياء','ما هو سعر الذهب اليوم','bkam el dahab','عايز اتعلم انجليزي','recommend a movie','ازاي اعمل cv'
]};
