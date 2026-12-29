// Understands a table: which row is the header, what each column holds, which rows are goods or people,
// which rows are totals, and which rows were cancelled.

import { fold, low, norm } from './normal.js';
import { findValues } from './values.js';
import { findWords } from './words.js';
import { passageOf } from './read.js';
import { looksLikeName, personCell, peopleColumn, personHeading } from './names.js';

const CURRENCY = [['AED', /\baed\b|\bdhs?\b|dirham|درهم|دراهم|د\.\s?ا/], ['USD', /\busd\b|us\$|\$|dollar|دولار/], ['EUR', /\beur\b|€|\beuros?\b|يورو/], ['SAR', /\bsar\b|riyal|ريال/], ['KZT', /\bkzt\b|₸|tenge|тенге|تنغ/]];
export const currencyIn = (text) => CURRENCY.find(([, re]) => re.test(low(text)))?.[0] ?? null;
// "(twenty-five thousand dirhams)" and "25 ألف درهم" are amounts. They do not say that a table is in thousands.
function withoutAmounts(t) {
  if (!/thousand|million|الف|مليون|ملايين/.test(t)) return t;
  let out = t;
  for (const w of findWords(t).reverse()) if (w.words > 1) out = `${out.slice(0, w.s)} # ${out.slice(w.e)}`;
  return out.replace(/\d[\d.,]*\s*(?:thousand|million|الفا?|الاف|مليونا?|ملايين)(?![\p{L}])/gu, ' # ');
}
export function scaleIn(text) {
  const t = withoutAmounts(low(text));
  if (/(?:in|,)\s*thousands?\b|\bthousands?\s+(?:of\s+)?(?:aed|dirham|usd|dollar|euro|eur|sar|kzt|tenge)|(?:aed|usd|eur|sar|kzt|dhs)\s*(?:thousands?|'?000s?\b|k\b)|\b(?:x|×)\s?1,?000\b|بالاف|بالالف|الاف الدراهم|الف درهم/.test(t)) return 1000;
  if (/(?:in|,)\s*millions?\b|\bmillions?\s+of\b|(?:aed|usd|eur|sar|kzt)\s*(?:millions?|mn?\b)|بالملايين|مليون درهم/.test(t)) return 1e6;
  return 1;
}
export function vatIn(text) {
  const t = low(text);
  const EX = /(?:exclu\w*|excl\.?|exclusive(?:\s+of)?|without|before|net\s+of|(?:does|do)\s+not\s+include|not\s+includ\w+|plus|free\s+of|\bex\b\.?)[^.;\n]{0,22}?(?:\bvat\b|value\s+added\s+tax|\btax\b)|(?:\bvat\b|value\s+added\s+tax|\btax\b)(?:\s+(?:of\s+)?(?:\(?\d+(?:\.\d+)?\s?%\)?))?\s*(?:is\s+|are\s+|will\s+be\s+|shall\s+be\s+)?(?:not\s+included|excluded|exclusive|extra|added\b|is\s+added|payable\s+in\s+addition)|(?:غير\s+شامل\w*|لا\s+تشمل|لا\s+يشمل|لا\s+تتضمن|لا\s+يتضمن|بدون|دون|قبل|من\s+غير|باستثناء)[^.؛\n]{0,22}?(?:ال)?ضريبه|(?:ال)?ضريبه[^.\n]{0,40}?(?:غير\s+مشموله|تضاف|يضاف)|(?:ال)?ضريبه[^.\n]{0,24}?غير (?:مشمول|محسوب|مدرج|داخل)/;
  const INC = /(?:includ\w*|incl\.?|inclusive(?:\s+of)?|\bwith\b(?!\s+no\b)|gross\s+of)[^.;\n]{0,22}?(?:\bvat\b|value\s+added\s+tax|\btax\b)|(?:\bvat\b|value\s+added\s+tax)\s+(?:is\s+)?included|(?:شامل\w*|يشمل|تشمل|متضمن\w*|تتضمن|يتضمن|مع)[^.؛\n]{0,22}?(?:ال)?ضريبه|(?:ال)?ضريبه(?:(?!غير)[^.\n]){0,20}?مشموله/;
  if (EX.test(t)) return 'excl';
  if (INC.test(t)) return 'incl';
  return null;
}

// Header words. The order matters: narrow kinds stand before wide ones.
const HEAD = [
  ['no', /^(?:№|no|n|#|s ?n|s ?no|sl|sl no|sr|sr no|ser|serial|serial no|item no|line|line no|item|pos|م|ت|رقم|الرقم|رقم البند|التسلسل|مسلسل|تسلسل)$/],
  ['pid', /^(?:student|employee|participant|staff|person|university|emirates|national|passport|registration|trainee|pupil|member|membership|volunteer|worker|personnel|badge)(?: s)? (?:id|no|number|code)(?: no| number)?$|^id(?: no| number)?$|^(?:passport|iin|emirates id|national id|student id|staff id)$|^(?:رقم )?(?:جواز السفر|الجواز)$|^(?:الرقم الجامعي|رقم الطالب|رقم الموظف|رقم الهويه|الهويه|رقم القيد|(?:ال)?رقم (?:ال)?(?:متدرب\p{L}*|طالبه|موظفه|مشارك\p{L}*|عضو|عضويه|متطوع\p{L}*|عامل|وظيفي|جامعي|تدريبي|اكاديمي))$/u],
  ['code', /^(?:(?:item|product|part|material|article|catalogue) (?:code|no|number|ref)|code|sku|ref|reference|model|كود|الكود|رمز|الرمز|(?:رقم|رمز|كود) (?:ال)?(?:صنف|قطعه|منتج|ماده|جزء|سلعه|موديل|طراز)|الموديل)$/],
  ['approver', /approv|authori[sz]|sign(?:ed|s|ature)? by|\bwho (?:(?:may|can|must|has to|is allowed to) )?(?:signs?|decides?|agrees?|says yes)\b|^(?:signs?|signed by|signature of|who signs)$|responsible|signatory|^من (?:يحق له ان )?(?:ي|ت)(?:وقع|عتمد|وافق|قرر)|المعتمد|اعتماد|موافقه|الصلاحيه|صاحب التوقيع|الموقع/],
  ['qtyOld', /(?:old|previous|original|current|before)\b.*(?:qty|quantity)|(?:qty|quantity) (?:before|in contract)|الكميه (?:السابقه|القديمه|الاصليه|الحاليه)/],
  ['qtyNew', /(?:new|revised|amended|updated|changed|after)\b.*(?:qty|quantity)|الكميه (?:الجديده|المعدله|بعد)/],
  ['qtyDelta', /(?:change|added|additional|extra|difference|increase)\b.*(?:qty|quantity|units)|(?:qty|quantity) (?:change|added)|^change$|الكميه (?:الاضافيه|المضافه)|^الزياده$/],
  ['qtyRejected', /^(?:(?:qty|quantity|units?|pcs|pieces) )?(?:rejected|refused|not accepted|sent back|spoiled|spoilt|cracked|damaged|defective|broken|faulty|returned)(?: (?:and|or|and then) (?:sent back|returned|rejected|refused|taken back|broken|damaged))?$|^(?:ال)?(?:كميه |عدد |وحدات )?(?:ال)?(?:مرفوض|تالف|معيب|مرتجع|معاد|مكسور|راجع|غير (?:ال)?(?:مقبول|سليم|صالح))\S*(?: و(?:ال)?\p{L}+)?$|^(?:اعيد|رفض)(?:ت)?$/u],
  ['qtyRejected', /^(?:qty |quantity |units? |pcs )?(?:rejected|damaged|defective|broken|faulty|returned)(?: (?:qty|quantity|units?|pcs|items|goods))?$|^(?:ال)?(?:كميه |عدد )?(?:ال)?(?:مرفوض|مرفوضه|تالف|تالفه|معيب|معيبه|مرتجع|مرتجعه)$/],
  ['qtyBack', /balance|remaining|outstanding|back ?order|to follow|pending|short(?:age)?$|المتبقي|الباقي|النقص/],
  ['qtyOrdered', /^(?:qty |quantity )?order(?:ed)?(?: qty| quantity)?$|^(?:qty|quantity) (?:ordered|requested)|requested|الكميه المطلوبه|^المطلوب(?:ه)?$|الكميه المتعاقد عليها/],
  ['qtyDelivered', /^(?:(?:qty|quantity|units?|pcs|pieces) )?(?:arrived|came|taken over|handed over|in good (?:condition|order)|good|sound|kept|ok)$|^(?:ال)?(?:كميه |عدد )?(?:ال)?(?:وصل|وصلت|واصل|واصله|ورد|وردت|وارد|وارده|استلم|استلمت|مستلم|مستلمه|مسلم|مسلمه|سلم|سلمت|تسلم|تم (?:ال)?(?:استلام\S*|تسليم\S*|توريد\S*)|موصل|موصله|مقبول|مقبوله|سليم|سليمه|صالح|صالحه)$/],
  ['qtyDelivered', /deliver(?:ed|y)?(?: qty| quantity)?$|^(?:qty|quantity) (?:deliver|receiv|ship|suppl|accept)|^(?:received|shipped|supplied|accepted)(?: qty| quantity)?$|^(?!date|time|order|name|cash|money|amount|payment|quot|offer|bid|proposal|answer|repl|letter|sample|document|application|request)[a-z]+ (?:received|shipped|supplied|accepted)$|الكميه (?:المسلمه|المستلمه|الموره|المورده|الموصله)|^(?:المسلم|المستلم|المسلمه|المستلمه)$/],
  ['unitPrice', /^(?!total)(?:\p{L}+ ){0,2}(?:price|rate|fee|pay|wage|salary|charge|cost)(?: \p{L}+)? (?:per|for (?:each|every|one|an?)) (?!cent)\p{L}+(?: \p{L}+)?$|^(?:ال)?(?:سعر|اجر|اجره|بدل|راتب|تكلفه|رسوم)(?: \p{L}+){0,2} (?:عن كل |لكل |لل|عن ال)\p{L}+$/u],
  ['unitPrice', /^(?:price |rate |cost |fee |fees |pay |wage |salary |amount |charge )?(?:per|for (?:one|each)|for (?:an?|1)|a) (?:unit|piece|item|hour|day|night|week|month|visit|session|student|employee|person|participant|people|head|guest|copy|page|licen[cs]e|seat|trip|km|kg|m|sq m|m2)\b|^(?:hourly|daily|monthly|weekly) (?:rent|price|fee|charge|cost|pay|wage|rate|fee|pay|price|wage)$|^(?:سعر |اجر |قيمه |بدل )?(?:لل|لكل |عن كل |في ال)(?:ساعه|يوم|ليله|شهر|طالب|موظف|شخص|مشارك|قطعه|وحده|نسخه|زياره|جلسه)$|^(?:سعر|اجر|بدل) (?:الساعه|اليوم|الليله|الشهر|النسخه|الزياره|الجلسه|المتر|الطالب|الموظف|الشخص)|unit (?:price|rate|cost|value)|(?:price|rate|cost)(?: per| each| unit)|^(?:unit )?(?:price|rate)s?$|سعر الوحده|سعر (?:ال)?(?:قطعه|افرادي)|السعر الافرادي|^السعر$|^سعر$/],
  ['unitPrice', /^(?:unit )?price (?:after|with|less|minus|net of|incl\w*) (?:the )?discount$|^(?:discounted|net|reduced) (?:unit )?price$|^(?:value|price|cost|amount|sum) (?:of|for) (?:one|1|each)(?: \p{L}+)?$|^(?:سعر|قيمه|ثمن|تكلفه) (?:ال)?(?:واحد|واحده|وحده|قطعه)$|^(?:ال)?سعر (?:ال\p{L}+ )?بعد (?:ال)?خصم$|^(?:اجر|راتب|سعر|بدل) ال(?!كلي|اجمالي|عرض|عقد|شامل|بيع|شراء)\p{L}+$/u],
  // "Price from 100 pieces", "السعر عند طلب 1,500 قطعة أو أكثر": one price for few pieces, another for many
  ['unitPrice', /^(?:unit )?(?:price|rate)s? (?:from|for|over|above|below|under|up to|at|between|when|if|with|on) (?:more than |less than |at least |orders? (?:of |over |from )?|a quantity of )?\d|^(?:\d+ )?(?:to |and |or )?(?:\d+ )?(?:pcs|pieces|units|boxes|more|and more|or more)(?: \p{L}+){0,2} (?:price|rate)$|^(?:ال)?سعر (?:عند|من|ل|لل|فوق|تحت|حتي|لاكثر|لاقل|اذا|للكميه|لكميه)(?: \p{L}+){0,3} ?\d|^(?:ال)?سعر (?:ال)?(?:معتاد|عادي|اساسي|مخفض|خاص|جمله|تفضيلي|متفق عليه|جديد|قديم|حالي|سابق|معدل|للاعضاء)$/u],
  // "Each", "Price each", "Agreed price", "سعر التحليل الواحد"
  ['unitPrice', /^(?:(?:price|cost|rate|charge|fee|amount|value) )?(?:each|apiece|a piece)$|^(?!(?:total|full|contract|whole|overall|line|grand|order|invoice|sub|gross|end|final|offer|quotation|quoted|bid|yearly|annual|package|estimated|ticket|purchase)\b)\p{L}+ (?:price|tariff)$|^(?:day|hour|night|room|standard|agreed|basic|normal|new|old|current|labou?r|hire|contract) rate$|^tariff$|^(?:سعر|اجر|رسوم|تكلفه|ثمن|قيمه) (?:ال)?\p{L}+ (?:ال)?واحده?$|^(?:ال)?(?:تعرفه|تسعيره)$/u],
  ['vatRate', /(?:vat|tax) (?:rate|percent)|^vat$(?=%)|نسبه الضريبه/],
  ['qtyTime', /^(?:net |gross |total )?(?:weight|mass)(?: (?:in )?(?:kgs?|g|t|tons?|tonnes|kilograms?))?$|^(?:ال)?وزن(?: (?:ال)?(?:صافي|كلي|اجمالي|قايم))?(?: (?:كغ|كجم|طن|كيلوغرام|كيلو))?$/],
  ['amountIncl', /(?:total|amount|price|sum|value).*(?:incl|with|including|inclusive).*(?:vat|tax)|^(?:with|incl\w*) (?:vat|tax)$|gross|(?:السعر|القيمه|المبلغ|المجموع) (?:مع|شامل\S*) (?:ال)?ضريبه|الاجمالي (?:شامل|مع)|المبلغ شامل/],
  ['vatAmt', /^(?:vat|tax|value added tax)(?: \d+)?(?: amount)?$|^(?:amount of )?vat$|^(?:ضريبه القيمه المضافه|الضريبه|مبلغ الضريبه|قيمه الضريبه)(?: \d+)?$/],
  ['discount', /discount|rebate|^disc$|خصم/],
  ['unitPrice', /^per (?!cent$|centage$|annum$)[a-z]{2,}$|^(?:لكل|عن كل|للـ?) (?!سنه$|مشروع$)\p{L}{2,}$/u],
  ['qty', /^(?:qty|quantity|number|units?|pcs|pieces|packs?|packages|boxes|cartons|crates|bags|bottles|rolls|sheets|pairs|sets|pallets|trays|cases|drums|tins|cans|jars|tubes|kits|copies) (?:per|a|each|every|for (?:the|one|a)|in (?:the|one|a)) (?:year|month|week|day|quarter|term|season|school year|order|delivery|contract)$|^(?:ال)?(?:كميه|عدد|قطع|علب|صناديق|كراتين|اكياس|عبوات) (?:في |ل|لل|ال)?(?:ال)?(?:سنه|سنويه|شهر|شهريه|اسبوع|اسبوعيه|يوم|يوميه|سنويا|شهريا|اسبوعيا|يوميا|دفعه|طلبيه)$/],
  ['qty', /^(?:q ty|qty|quantity|quantities|qnty|units?|pcs|pieces|packs?|packages|packets|boxes|cartons|crates|bags|bottles|rolls|sheets|pairs|sets|pallets|litres|liters|kg|kgs|tons|tonnes|metres|meters|count|number of units|no of units|الكميه|كميه|العدد|عدد|عدد الوحدات)$|^(?:qty|quantity)\b|^الكميه|^total (?:number|pcs|pieces|units|qty|quantity)$|^(?:pcs|pieces|units) (?:in )?total$/],
  ['qtyTime', /^(?:(?:number|no) of |total )?(?:hours?|days?|nights?|weeks?|months?|visits?|sessions?|copies|seats|licen[cs]es|trips?|pages)(?: worked)?$|^(?:عدد )?(?:ال)?(?:ساعات|ايام|ليالي|اسابيع|اشهر|شهور|زيارات|جلسات|نسخ|تراخيص|مقاعد)$/],
  ['qtyTime', /^(?:number|no) of (?!(?:items|lines|rows|positions|products|pages)$)[a-z]{3,}(?: [a-z]+)?$|^عدد (?!(?:الاصناف|البنود|الاسطر)$)\p{L}{3,}(?: \p{L}+)?$/u],
  ['unit', /^(?:unit of measure|uom|measure|u o m|الوحده|وحده القياس)$|^pack(?:ing|aging)?(?: size| unit| type)?$|^packages? size$|^size of (?:the |one )?pack$|^(?:(?:حجم|نوع|سعه) )?(?:ال)?(?:عبوه|تعبيه|تغليف)$/],
  ['name', /^(?:full |student s? ?|employee |participant |family and |surname and |first and last )?names?(?: of (?:the )?(?:student|employee|participant|trainee)s?)?(?: (?:in )?(?:english|arabic|as in passport))?$|^(?:students?|participants?|employees?|trainees?|attendees?|persons?|candidates?|members?|delegates?|travell?ers?|passengers?|guests?|visitors?|insured(?: persons?)?|card ?holders?|bearer|applicants?|person insured)$|^(?:اسم (?:ال)?(?:طالب|موظف|مشارك|متدرب|مرشح)\S*|الاسم(?: الكامل| الثلاثي| الرباعي| بالعربيه| بالانجليزيه)?|اسم|الطالب|الطلاب|المشارك|المشاركون|الموظف)$/],
  ['name', /^(?:sur ?name|last name|family name|first name|given names?|fore ?name|اسم العائله|اللقب|الاسم الاول)$|^(?:technician|teacher|lecturer|trainer|coach|driver|nurse|doctor|engineer|worker|guard|operator|cleaner|cook|volunteer|researcher|inspector|speaker|player|musician|artist|intern|الفني|المعلم|المدرب|السايق|الممرض|الطبيب|المهندس|العامل|الحارس|المتطوع|الباحث)s?$/],
  ['share', /^(?:share|percent|percentage|portion|%|pct|part of (?:the )?price|النسبه|نسبه|النسبه المئويه)$/],
  ['info', /^(?:group|supervisor|faculty|department|nationality|country|e ?mail|phone|mobile|gender|sex|date of birth|birth date|course year|year of study|gpa|speciality|specialty|major|programme|program|city|address|signature|job title|section|class|المجموعه|المشرف|الكليه|القسم|الجنسيه|التخصص|البلد|الهاتف|التوقيع)$/],
  ['desc', /descri|^items?$|goods|products?|services?|particulars|specification|materials?|works?$|equipment|details|^item name$|^name of|^(?:article|articles|position|stage|phase|milestone|activity|activities|task|commodity|scope|category|expense|course|book|title|part|component|model name|room|location|zone|route|lane)$|المسار|المرحله|النشاط|الوصف|وصف|البيان|بيان|الصنف|الاصناف|المنتج|السلعه|البضاعه|البند|التفاصيل|الخدمه|المواد|^اسم (?:ال)?(?:قطعه|ماده|جهاز|جزء|كتاب|نبات|نبته|دواء|عمل|نشاط)$|^(?:ال)?(?:قطعه|قطع|جهاز|اجهزه|معدات|معده|ادوات|اداه|كتب|كتاب|ماده|اعمال|نوع|انواع|اثاث|ادويه|دواء|نباتات|شتلات|مستلزمات|ماكولات|اطباق|وجبات|اصناف الطعام)$/],
  ['date', /^date|date$|^التاريخ|تاريخ/],
  ['status', /status|remarks?|notes?|comments?|condition|الحاله|ملاحظات|ملاحظه/],
  ['amount', /^pay$|amount|total|\bsums?\b|value|^net|extended|\bup to\b|\blimit\b|threshold|الحد (?:الاقصي|الاعلي|المالي)|^السقف|\bcosts?\b|\bfees?\b|scholarship|stipend|salary|\bgrants?\b|allowance|budget|payment|المبلغ|الاجمالي|اجمالي|القيمه|المجموع|المنحه|المكافاه|الراتب|التكلفه/],
];
const CUR_WORDS = /(?:\bin )?\b(?:aed|usd|eur|sar|kzt|dhs?|(?:uae )?dirhams?|(?:us )?dollars?|euros?|riyals?|thousands?|000)\b|(?:^|\s)(?:ب|بال|ال)?(?:درهم|دراهم|دولار|ريال|يورو)(?: (?:ال)?(?:اماراتي|امريكي|سعودي))?(?!\p{L})/gu;

// "12 months, AED", "Value (AED)": a heading that ends with the currency stands over amounts.
const MONEY_HEAD = /\p{L}[^\d]*(?:,|\()\s*(?:in )?(?:aed|usd|eur|sar|kzt|dhs|درهم(?: اماراتي)?|دولار)\)?\s*(?:$|[/|\n])/u;
export function headKind(text, onlyMoney = false) {
  let bare = null; // a heading that is only the name of a currency stands over amounts
  // "ما وصل", "ما أعيد": what arrived, what went back
  text = text.replace(/^\s*ما\s+(?=[\u0621-\u064A]{3,}\s*$)/, '');
  // "سعر العبوة (د.إ)": the short sign of the currency
  const short0 = text.replace(/\(?\s*(?<!\p{L})(?:د\s?\.\s?[إاأك]|ر\s?\.\s?[سعق])\s?\.?(?!\p{L})\s*\)?/gu, ' ').trim();
  if (short0) text = short0;
  for (const part of text.split(/\s*[/|\n]\s*/).concat(text)) {
    const bareText = part.replace(/\((?:[^()]*)\)/g, (m) => (/aed|usd|eur|sar|kzt|dhs|درهم|دولار|vat|tax|ضريب|%|000|in |٪/i.test(m) ? (vatIn(m) ? ' ' + m : ' ') : m));
    if (/^\s*[№#%]\s*$/.test(part)) return part.includes('%') ? 'share' : 'no';
    const f = fold(bareText).replace(CUR_WORDS, ' ').replace(/\s+/g, ' ').trim();
    if (!f && currencyIn(part) && !/\d/.test(part)) bare = 'amount';
    if (!f || f.length > 60) continue;
    for (const [k, re] of HEAD) if (re.test(f)) return onlyMoney ? null : k;
  }
  return bare ?? (!onlyMoney && MONEY_HEAD.test(low(text)) ? 'amount' : null);
}

export const CANCEL = /\b(?:cancel(?:l?ed|lation)?|void(?:ed)?|withdrawn|withdrew|deleted|removed|excluded|(?:left|quit)\s+(?:the\s+)?(?:company|firm|job|school|university|team|group|course)|resigned|dismissed|not\s+(?:paid|entitled|eligible|going|participating|attending|required|coming|counted|included(?:\s+in\s+the\s+(?:total|number|count))?|part\s+of\s+the\s+(?:total|group)|in\s+the\s+(?:total|count))|outside\s+the\s+total)\b|ملغي|ملغاه|الغي(?:ت)?(?![\p{L}])|لاغي|منسحب|انسحب|محذوف|شطب|(?:غير|لا|لم|ليس)\s+(?:محسوب|محتسب|مشمول|مشارك|مسافر|داخل|يحتسب|تحتسب|يحسب|تحسب|يدخل|تدخل|يشارك|تشارك|يسافر|تسافر|يشمل|تشمل)|(?:خارج|مستثن[يى])\S*\s+(?:من\s+)?(?:ال)?(?:عدد|مجموع|اجمالي)|اعتذر|مستقيل|استقال\S*|ترك(?:ت)?\s+العمل|(?:لا|لم|لن)\s+(?:يصرف|تصرف|يستحق|تستحق)|لن\s+(?:يشارك|تشارك|يسافر|تسافر)/iu;
// "Optional", "Alternative", "Option B": a row with a price that the total can leave out.
const OPTIONAL = /\boption(?:al)?\b|\balternative\b|\bprovisional\b|\bif\s+(?:required|ordered|requested)\b|\bon\s+request\b|اختياري|بديل|عند الطلب/iu;
const SURE_TOTAL = /^(?:(?:grand |sub-?)?totals?|sum|in all|al?l ?together|overall|(?:ال)?(?:مجموع|اجمالي)(?: (?:الكلي|العام))?)\s*:?$/;
// "Amount with VAT", "Including tax", "المبلغ مع الضريبة": the last sum of a table, whatever it is called
const WITH_TAX = /^(?:(?:the |total |full |final |net |gross |contract |order |invoice |whole |overall |yearly |monthly )*(?:amount|price|value|sum|cost|fees?|total|charge|payment|rent)s? )?(?:with|incl\w*\.?(?: of)?|inclusive of|after|and) (?:the )?(?:\d+(?:\.\d+)?\s*% )?(?:vat|tax(?:es)?|v\.a\.t\.?)(?: \(?\d+(?:\.\d+)?\s*%\)?)?$|^(?:(?:ال)?(?:مبلغ|سعر|قيمه|ثمن|تكلفه|مجموع|اجمالي|صافي|اجره|ايجار)(?: \p{L}+)? )?(?:مع|شامل\p{L}*|بعد|متضمن\p{L}*) (?:احتساب |اضافه )?(?:ال)?ضريبه/u;
const SUM = {
  words: /in words|كتابه|بالحروف/,
  subtotal: /sub ?-?total|^net$|^net (?:total|amount|value|price|sum)|net (?:total|amount|value|price)|taxable|^الصافي$|total\b.{0,24}\b(?:before|excl\w*|without|net of|ex)\b|(?:before|excl\w*|without) (?:vat|tax)|المجموع الفرعي|(?:الاجمالي|المجموع|المبلغ).{0,16}(?:قبل|بدون|دون|غير شامل|الخاضع)|^(?:ال)?(?:قيمه|سعر|ثمن|اجر|اجور|اتعاب|تكلفه)(?: \p{L}+)? (?:قبل|بدون|دون|غير شامل\p{L}*) (?:ال)?ضريبه|الصافي|^(?:قبل|بدون|دون|غير شامل\p{L}*) (?:احتساب |اضافه )?(?:ال)?ضريبه/u,
  vat: /^(?:\+|plus|add)?\s*(?:vat|v\.a\.t|value added tax|tax)\b|\bvat\b\s*(?:amount|\(?\s*@?\s*\d)|^\d+(?:\.\d+)?\s*%\s*vat|^(?:\+|تضاف)?\s*(?:قيمه |مبلغ )?(?:ال)?ضريبه/,
  discount: /discount|rebate|^less\b|خصم/,
  extra: /surcharge|\bservice (?:charge|fee)\b|\b(?:admin(?:istration|istrative)?|booking|fuel|call-?out|small order|toll|parking) (?:charges?|fees?|levy|costs?)\b|\blevy\b|رسوم (?:ال)?(?:وقود|خدمه|ادار\p{L}*)|^(?:delivery|installation|packing|insurance|التوصيل|التركيب)$|shipping|freight|delivery (?:charge|fee|cost)|transport|handling|installation (?:charge|fee)|customs|round(?:ed|ing)?[- ]?off|rounding|^(?:رسوم |تكلفه |تكاليف |اجور |خدمه |مصاريف |قيمه )?(?:ال)?(?:شحن|نقل|توصيل)(?!\p{L})|تقريب/u,
  retention: /retention|retained|محتجز|استقطاع/,
  advance: /(?:less|minus|deduct\w*).{0,20}(?:advance|pre-?pay|paid|deposit)|(?:advance|deposit|pre-?payment)(?: payment)? (?:paid|received|deducted|invoiced|settled)|(?:already|previously) (?:paid|invoiced|received)|^(?:amount |total |sum )?(?:paid|received|settled)(?: (?:in advance|to date|on account|before|earlier|so far|by you))?\b(?! ?by\b)|^(?:advance|pre-?payment|deposit|down ?payment)$|payments? (?:received|to date|on account)|المدفوع|خصم الدفعه|(?:الدفعه|دفعه) المقدمه (?:المدفوعه|المستلمه|المخصومه)|مدفوع مقدما|سبق (?:دفعه|سداده)/,
  total: /^(?:the )?final (?:amount|price|value|sum)$|^(?:ال)?(?:قيمه|مبلغ|سعر) (?:ال)?نهاييه?$|\b(?:payment|pay|due|payable)(?: \w+)? now$|\bnow (?:due|payable)$|^all (?:lines|items|rows|costs|parts|positions)$|^gross (?:salary|pay|amount|total|sum)$|^(?:the )?(?:rest|remaining|remainder)(?: (?:amount|sum|balance|payment))?(?: to pay)?$|^(?:ال)?(?:مبلغ (?:ال)?)?(?:متبقي|باقي)$|^(?:all|in all|altogether|all together|all (?:costs|expenses|items|amounts|goods|works|parts)|overall)$|^(?:amount |sum |balance |total )?(?:to pay|to be paid|for payment)$|(?:^| )للدفع$|(?:المطلوب|الواجب) (?:سداده?|دفعه?)|^المطلوب$|\btotals?\b|\bsum\b|amount (?:due|payable)|balance (?:due|payable|to pay)|^balance$|(?:^| )مجموع(?= |$)|^gross(?: (?:amount|total|value|price|sum))?$|\bpayable\b|المجموع|الاجمالي|اجمالي|المستحق|الكلي/,
  grand: /^(?:the )?final (?:amount|price|value|sum|total)$|^(?:ال)?(?:قيمه|مبلغ|سعر) (?:ال)?نهاييه?$|^(?:the )?(?:rest|remaining|remainder)\b|(?:متبقي|باقي)$|grand|\b(?:payment|pay|due|payable)(?: \w+)? now$|\bnow (?:due|payable)$|incl\w*|with (?:vat|tax)|\bdue\b|payable|invoice total|total (?:to pay|invoice)|gross|^balance$|to pay|شامل|الكلي|النهائي|المستحق|العام|مع الضريبه|للدفع/,
};

// Rows of a comparison or a form that say something about the offer or the table: "Rank", "Offer number", "Number of items". They are not goods.
const ABOUT = /^(?:(?:total )?(?:number|no|count) of (?:items|lines|rows|positions|products|pages|articles)|(?:offer|quotation|quote|order|contract|invoice|request|reference|ref)(?: (?:no|number|ref|reference|date))?|rank(?:ing)?|place|score|points|evaluation|valid(?:ity)?(?: (?:until|till|to|of offer|period))?|warranty(?: period)?|guarantee|delivery (?:time|period|date|terms?|days)|lead time|payment(?: terms?)?|terms of payment|currency|remarks?|notes?|contact(?: person)?|supplier|vendor|bidder|company|decision|result|selected|(?:exchange )?rate|عدد (?:ال)?(?:اصناف|بنود|اسطر|مواد|صفحات)|رقم (?:ال)?(?:عرض|طلب|عقد|فاتوره|امر|مرجع)|تاريخ (?:ال)?\S+|(?:ال)?ترتيب|(?:ال)?مرتبه|(?:ال)?تقييم|النقاط|النتيجه|القرار|مده (?:ال)?\S+(?: \S+)?|(?:ال)?صلاحيه(?: العرض)?|سريان العرض|شروط (?:ال)?\S+|(?:ال)?ضمان|(?:ال)?ملاحظات|(?:ال)?عمله|سعر (?:التحويل|الصرف)|(?:ال)?مورد|الشركه)$/;
// "Pupils going", "Number of units", "عدد المشاركين": the last row of a list says how many stand in it
const TALLY = /^(?:(?:total|number|no|count|sum|all)(?: of)?(?: the)? )?(?:pupils|students|participants|guests|people|persons|names|staff|employees|workers|travell?ers|passengers|members|children|attendees|delegates|trainees|visitors|players|pax|units|pieces|pcs)(?: (?:going|coming|travell?ing|attending|present|registered|confirmed|listed|in (?:all|total)|altogether|on the (?:list|trip)|in the (?:list|table)|to (?:go|come|travel)))*$|^(?:عدد|مجموع|اجمالي) (?:ال)?(?:مشاركين|متدربين|طلاب|طلبه|طالبات|موظفين|عمال|ضيوف|اشخاص|افراد|اسماء|حضور|مسافرين|لاعبين|وحدات|قطع)(?: \p{L}+)?$/u;
const findDates = (text) => text.length < 30 && findValues(text).some((v) => v.type === 'date');
const BANKED = /\biban\b|\bswift\b|\bbic\b|\baccount (?:no|nr|number|name|holder)\b|\bbank (?:account|details|transfer|name)\b|^bank(?:ers)?\b|(?:ال)?(?:ايبان|سويفت)|(?:رقم|اسم) (?:ال)?حساب|^(?:ال)?بنك(?!\p{L})/u;
const UNDER_SUM = /^(?:bank\w*|beneficiary|payee|account\w*|pay(?:ment|able)?\b.*|remit\w*|terms?|due(?: date)?|notes?|remarks?|contact|phone|e-?mail|prepared by|approved by|checked by|signed?|signature|stamp|for|in words|currency|trn|thank you.*|please .*|(?:ال)?(?:بنك|مصرف|مستفيد|حساب|دفع|سداد|شروط|استحقاق|ملاحظ\p{L}*|هاتف|توقيع|ختم|اعداد|اعتماد|عمله))\s*:?$/u;
function aboutRow(label) { return label.split(' / ').some((x) => ABOUT.test(fold(x))); }

// "at cost, no VAT", "zero-rated", "معفى من الضريبة": a row that has no part in the tax
const NO_VAT = /\bno (?:vat|tax)\b|\bzero[- ]rated\b|\b(?:vat|tax)[- ](?:exempt|free)\b|\bexempt\b|\b0\s?%\s?(?:vat|tax)|\b(?:vat|tax) 0\s?%|\bnot subject to (?:vat|tax)|\b(?:without|outside the scope of) (?:vat|tax)\b|(?:بدون|دون|بلا) (?:ال)?ضريبه|معف\p{L}* من|غير خاضع|لا (?:ي|ت)خضع|لا تضاف/u;
const headerless = (label) => ({ label, currency: currencyIn(label), scale: 1, vat: vatIn(label) });
const WHOLE = /^\s*(?:both|all|together|altogether|the whole|whole|overall|for all|كلا|كلتا|كل|جميع)(?!\p{L})/u;

function sumKind(label) {
  const k = sumKind1(label);
  if (k || !/[a-z]/i.test(label ?? '') || !/[\u0621-\u064A]/.test(label ?? '')) return k;
  // "Amount to pay / المبلغ المطلوب": one label in two languages
  for (const x of [label.replace(/[\u0600-\u06FF]+/g, ' '), label.replace(/[a-z]+/gi, ' ')]) { const y = sumKind1(x.replace(/[\/|()\n]+/g, ' ').replace(/\s+/g, ' ')); if (['total', 'grand', 'subtotal', 'vat'].includes(y)) return y; }
  return null;
}
function sumKind1(label) {
  const t = low(label).trim().replace(/\s*[:=]\s*$/, '').replace(/\s*\((?:aed|usd|eur|sar|kzt|dhs|درهم)\)$/, '').trim();
  if (!t || t.length > 90) return null;
  if (SUM.words.test(t)) return 'words';
  if (SUM.advance.test(t)) return 'advance';
  if (WITH_TAX.test(t)) return 'grand';
  if (SUM.subtotal.test(t)) return 'subtotal';
  if (SUM.vat.test(t) && (!/\btotals?\b|اجمالي|المجموع/.test(t) || /^(?:total\s+(?:amount\s+of\s+)?)?(?:vat|tax|v\.a\.t|value added)|^(?:اجمالي |مجموع )?(?:مبلغ |قيمه )?(?:ال)?ضريبه/.test(t))) return 'vat';
  if (SUM.retention.test(t)) return 'retention';
  if (SUM.discount.test(t)) return 'discount';
  if (SUM.total.test(t)) return SUM.grand.test(t) || vatIn(t) === 'incl' ? 'grand' : 'total';
  if (SUM.extra.test(t)) return 'extra';
  return null;
}

const PACKED = /\b(?:box|pack|packet|bag|bottle|case|carton|crate|roll|set|bundle|tray|drum|tin|can|jar|tube|sack|pallet|dozen|sheet|strip|sleeve|bucket|kit)(?:e?s)?\s+(?:of|with)\s+\d|\d\s*(?:pcs|pieces|units|\p{L}{1,3})?\s*(?:per|\/|in a|a)\s*(?:box|pack|bag|bottle|case|carton|crate|roll|set|bundle|tray)\b|(?:علبه|كيس|كرتون|كرتونه|صندوق|عبوه|حزمه|ربطه|لفه|طقم|زجاجه|برميل|رزمه|باكيت)\s+(?:من|فيها|فيه|بها|به|تحوي|يحوي|تحتوي|سعه|وزن|ب)\s*\d/u;
const ACCEPTED = /accepted|مقبول|\bgood\b|\bsound\b|\bkept\b|\bok\b|سليم|صالح/;
const ROLE_COL = /^(?:position|title|role|post|level|job title|authority|who|manager|المنصب|الوظيفه|المسمي الوظيفي|الدرجه|المستوي|الصفه)$/;
const LIMIT_COL = /\blimit|up to|threshold|ceiling|may (?:approve|sign)|maximum|authority|(?:^|\s)(?:حد|حدود)(?:\s|$)|(?:^|\s)الحد|سقف|صلاحي/;

// Columns with their own total: one column for each supplier in a comparison, "per month" next to "for the year".
// [{ table, rows, sum, cols: [{ c, values, total, at }] }]
export function columnSums(doc) {
  const out = [];
  for (const t of doc.tables) {
    const cell = (r, c) => (t.rows[r]?.[c] ? passageOf(doc, t.rows[r][c]) : null);
    const wide = Math.max(...t.rows.map((x) => x.length));
    const label = (r) => { const g = [...Array(wide).keys()].map((c) => cell(r, c)).find((x) => x && x.text.trim() && !cellNumber(x)); return g ? sumKind(g.text) : null; };
    const s = doc.sections?.find((x) => x.table === t.id && ['items', 'people'].includes(x.kind));
    let end = t.rows.findIndex((_, r) => r > 1 && ['total', 'subtotal'].includes(label(r)));
    // "Hours | 30 | 45 | 36" as the last row: most of the columns add up to it.
    if (end < 0 && t.rows.length > 4) {
      const z = t.rows.length - 1;
      const sums = [...Array(wide).keys()].slice(1).map((c) => ({ v: [...Array(z - 1).keys()].map((i) => cellNumber(cell(i + 1, c))?.value), t: cellNumber(cell(z, c))?.value })).filter((x) => typeof x.t === 'number' && x.v.every((y) => typeof y === 'number'));
      const right = sums.filter((x) => Math.abs(x.v.reduce((p, q) => p + q, 0) - x.t) < 0.011).length;
      if (sums.length >= 3 && right > sums.length / 2 && right >= 2 && cell(z, 0) && !cellNumber(cell(z, 0))) end = z;
    }
    if (end < 0 || (s && s.sums.some((x) => x.group))) continue;
    const first = s ? s.head + 1 : t.rows.findIndex((_, r) => r < end && [...Array(wide).keys()].some((c) => cellNumber(cell(r, c)) && cell(r, c).text.length < 30));
    if (first < 0 || first >= end) continue;
    const rows = [...Array(end - first).keys()].map((i) => first + i).filter((r) => t.rows[r].some((id) => id) && !label(r) && !(cell(r, 0) && aboutRow(cell(r, 0).text)) && !(s && !s.lines.some((l) => l.r === r && !l.cancelled && !l.optional)));
    const cols = [];
    for (let c = 0; c < wide; c++) {
      if (s && s.cols[c] && !['amount', 'amountIncl', 'vatAmt'].includes(s.cols[c].kind)) continue;
      const total = cellNumber(cell(end, c));
      if (!total || total.percent) continue;
      const values = rows.map((r) => cellNumber(cell(r, c)));
      if (values.length >= 2 && values.every((v) => v && !v.percent)) cols.push({ c, values: values.map((v) => v.value), total: total.value, at: cell(end, c).id, last: cell(rows[rows.length - 1], c).id, head: cell(first - 1, c)?.text ?? '' });
    }
    if (cols.length >= 2) out.push({ table: t.id, end, cols, main: s ? s.at.amount : -1 });
  }
  return out;
}

// "Department | Users" with a last row "Total | 45": the only column of numbers, and the agent need not know what is counted.
const NO_SUM = /average|\bavg\b|\brate\b|\bprice|percent|%|score|\brank|\bno\b|number of the|\bid\b|code|\bdate|\byear\b|\bper\b|متوسط|معدل|نسبه|سعر|رقم|تاريخ|ترتيب|رمز/;
export function plainSums(doc) {
  const out = [];
  for (const t of doc.tables) {
    if (doc.sections?.some((x) => x.table === t.id && ['items', 'people'].includes(x.kind) && x.lines.some((l) => l.amount || (l.qty && x.kind === 'items')))) continue;
    const cell = (r, c) => (t.rows[r]?.[c] ? passageOf(doc, t.rows[r][c]) : null);
    const wide = Math.max(...t.rows.map((x) => x.length));
    const end = t.rows.length - 1;
    if (end < 3 || t.rows.some((row, r) => r < end && row.some((id, c) => id && c < 2 && sumKind(cell(r, c).text)))) continue;
    if (![...Array(wide).keys()].some((c) => cell(end, c) && ['total'].includes(sumKind(cell(end, c).text)))) continue;
    const cols = [...Array(wide).keys()].filter((c) => { const h = cell(0, c); return h && /\p{L}{2}/u.test(h.text) && !cellNumber(h) && !NO_SUM.test(fold(h.text)) && cellNumber(cell(end, c)) && !cellNumber(cell(end, c)).percent; });
    if (cols.length !== 1) continue;
    const c = cols[0];
    const v = [...Array(end - 1).keys()].map((i) => cellNumber(cell(i + 1, c)));
    if (v.length < 2 || !v.every((x) => x && !x.percent)) continue;
    out.push({ table: t.id, c, values: v.map((x) => x.value), total: cellNumber(cell(end, c)).value, at: cell(end, c).id, last: cell(end - 1, c).id, head: cell(0, c).text.trim() });
  }
  return out;
}

// The number in a cell, or null. Takes the currency from the cell itself.
const NUMBERS = new WeakMap(); // one cell is asked many times
export function cellNumber(g) {
  if (!g || !g.text) return null;
  const old = NUMBERS.get(g);
  if (old && old.text === g.text && old.value === g.value) return old.out && { ...old.out };
  const out = numberOf(g);
  NUMBERS.set(g, { text: g.text, value: g.value, out });
  return out && { ...out };
}
function numberOf(g) {
  if (typeof g.value === 'number') return !(Math.abs(g.value) < 1e15) ? null : { value: g.percent ? g.value * 100 : g.value, percent: !!g.percent, currency: currencyIn(g.text), s: 0, e: g.text.length };
  if (g.date) return null;
  const t = norm(g.text).trim();
  if (!/\d/.test(t) || t.length > 60) return null;
  if (/^[-–—]$/.test(t)) return null;
  const neg = /^\(.*\)$|^-\s*\d/.test(t);
  const lead = /^[\s(]*[-\u2212\u2013\u2014]\s*/.exec(g.text)?.[0].length ?? 0; // "-25 920.00"
  const v = findValues(g.text.slice(lead), { cell: true }).map((x) => ({ ...x, s: x.s + lead, e: x.e + lead }));
  const n = v.filter((x) => ['money', 'number', 'percent', 'year'].includes(x.type));
  if (n.length !== 1 || v.some((x) => ['date', 'code', 'phone', 'id'].includes(x.type))) return null;
  const x = n[0];
  // "20 units" is a number, "Room for 20 people with tables" is text.
  const other = (g.text.slice(0, x.s) + g.text.slice(x.e)).replace(/[^\p{L}]/gu, '').length;
  if (other > 8) return null;
  return { value: neg && x.value > 0 ? -x.value : x.value, alts: x.alts, percent: x.type === 'percent', currency: x.currency ?? null, s: x.s, e: x.e };
}

// "2 days" and "6 hours" in the column of quantities
function timedNumber(g) {
  const m = g && /^\s*(\d+(?:[.,]\d+)?)\s*(?:hours?|hrs?|h|days?|nights?|weeks?|months?|minutes?|ساعه|ساعات|يوم|يوما|ايام|ليله|ليالي|اسبوع|اسابيع|شهر|اشهر|شهور)\.?\s*$/.exec(norm(g.text));
  return m ? { value: Number(m[1].replace(',', '.')), alts: undefined, percent: false, currency: null, s: 0, e: g.text.length } : null;
}

// A cell with words besides a number, its currency and its unit: "VAT 5%" yes, "AED 500" and "20 units" no.
function wordy(g) {
  const n = cellNumber(g);
  if (!n) return true;
  return typeof g.value !== 'number' && (g.text.slice(0, n.s) + g.text.slice(n.e)).replace(/[^\p{L}]/gu, '').length >= 2;
}

// Headings that nobody knows: a column that is always the product of two others is the amount, and the two are a number and a price.
const PRICED = /price|\brate|\brent|\bfee|\bcost|tariff|charge|\bpay\b|wage|\bper\b|\beach\b|aed|usd|eur|سعر|اجر|ايجار|تكلفه|رسوم|لكل|درهم/;
function byProduct(values, heads) {
  const cols = values.map((v, c) => c).filter((c) => values[c].filter((x) => x && !x.percent).length >= 2);
  const found = [];
  for (const a of cols) for (const b of cols) for (const m of cols) {
    if (a >= b || m === a || m === b) continue;
    let good = 0; let bad = 0; let real = 0;
    values[a].forEach((x, i) => { const [y, z] = [values[b][i], values[m][i]]; if (!x || !y || !z) return; if (Math.abs(x.value * y.value - z.value) < 0.011) { good++; if (x.value !== 1 && y.value !== 1 && x.value && y.value) real++; } else bad++; });
    if (good >= 2 && real >= 2 && good > bad) found.push([a, b, m, good]);
  }
  if (found.length !== 1) return null;
  const [a, b, m] = found[0];
  const [pa, pb] = [a, b].map((c) => PRICED.test(heads[c]));
  const whole = (c) => values[c].every((x) => !x || Number.isInteger(x.value));
  const qty = pa !== pb ? (pa ? b : a) : whole(a) || !whole(b) ? a : b;
  return whole(qty) || pa !== pb ? { qty, unitPrice: qty === a ? b : a, amount: m } : null;
}

// The title of the paper, its file name or the line above the table speaks of people: "Annex 1: Nominated personnel"
const ABOUT_PEOPLE = /\b(?:personnel|names?|people|persons?|participants?|attendees?|delegates?|students?|pupils?|trainees?|employees?|staff|workers?|crew|passengers?|travell?ers?|guests?|visitors?|members?|nominees?|candidates?|volunteers?|players?|roster|who is (?:coming|going))\b|(?:^|\s)(?:ال|لل|بال)?(?:اسماء|مشاركون|مشاركين|متدربون|متدربين|طلاب|طلبه|طالبات|موظفون|موظفين|عمال|عاملين|افراد|ضيوف|مرشحون|مرشحين|اعضاء|حضور|زوار|مسافرين|لاعبين|متطوعين)(?!\p{L})/u;
function aboutPeople(doc, t) {
  const first = t.rows.flat().find(Boolean);
  const i = doc.passages.findIndex((g) => g.id === first);
  const near = [...doc.passages.filter((g) => g.part === 'body' && g.text.trim() && !g.table).slice(0, 2), ...doc.passages.slice(Math.max(0, i - 2), Math.max(0, i))].filter((g) => !g.table && g.text.length < 160);
  return ABOUT_PEOPLE.test(fold([doc.file.replace(/^.*[\\/]/, '').replace(/\.[a-z0-9]+$/i, ''), t.sheet ?? '', ...near.map((g) => g.text)].join(' | ')));
}

// "Supplier | Quotation | Price": a comparison of offers, not a list of goods
const BIDS = /supplier|vendor|bidder|\bfirm\b|company|contractor|\boffer|quotation|quote|المورد|الشركه|العارض|المقاول|العرض|عروض/;
const PRICES = /^\s*(?:our |new |current )?(?:price ?list|prices|tariffs?|rates|rate card)\b|\bprice ?list\b|\bprices (?:for )?20\d\d\b|(?:^|\s)(?:قايمه|لايحه|جدول) (?:ال)?اسعار|^\s*(?:ال)?(?:اسعار|تعرفه)/m;
export function analyseTable(doc, t) {
  const cell = (r, c) => { const id = t.rows[r]?.[c]; return id ? passageOf(doc, id) : null; };
  const text = (r, c) => cell(r, c)?.text?.trim() ?? '';
  const R = t.rows.length;
  const heads = [];
  for (let r = 0; r < R; r++) {
    const kinds = {};
    let known = 0;
    let filled = 0;
    let numbers = 0;
    let long = 0;
    for (let c = 0; c < t.rows[r].length; c++) {
      const s = text(r, c);
      if (!s) continue;
      filled++;
      if (s.length > 70) long++;
      let k = headKind(s);
      // "Cost | EUR" with "Books", "Shelves" below: the first column names the rows.
      if (['amount', 'unitPrice'].includes(k) && R - r > 2) { const v = t.rows.slice(r + 1).map((_, i) => cell(r + 1 + i, c)).filter((g) => g && g.text.trim()); if (v.length > 1 && v.every((g) => !cellNumber(g) && /\p{L}{3}/u.test(g.text) && !/\d\s*(?:%|aed|usd|eur|sar|درهم)|(?:aed|usd|eur|sar)\s*\d/i.test(g.text)) && s.length < 40 && t.rows[r].some((_, q) => q !== c && headKind(text(r, q)) === 'amount' && t.rows.slice(r + 1).filter((_, i) => cellNumber(cell(r + 1 + i, q))).length >= v.length * 0.7)) k = 'desc'; }
      // "VAT 5%" and "12 months, AED" are headings, although they have a number.
      const n = cellNumber(cell(r, c));
      if ((n && !(k && (n.percent || MONEY_HEAD.test(low(s))))) || cell(r, c).date) numbers++;
      if (k) { kinds[c] = k; known++; }
    }
    // "Position | Limit per order": the table says who may approve what.
    if (filled >= 2 && !numbers && !long && !Object.values(kinds).some((k) => ['qty', 'unitPrice', 'name', 'approver'].includes(k))) {
      const by = t.rows[r].findIndex((_, c) => ROLE_COL.test(fold(text(r, c))));
      const lim = by < 0 ? -1 : t.rows[r].findIndex((_, c) => c !== by && LIMIT_COL.test(low(text(r, c))));
      if (lim >= 0) { known += (kinds[by] ? 0 : 1) + (kinds[lim] ? 0 : 1); kinds[by] = 'approver'; kinds[lim] = 'amount'; }
    }
    const under = (c) => t.rows.slice(r + 1).map((_, i) => cell(r + 1 + i, c)).filter((g) => g && g.text.trim());
    if (!heads.length && !numbers && !long && filled > 3 && R - r > 2 && !(Object.values(kinds).includes('qty') && Object.values(kinds).includes('unitPrice')) && !Object.values(kinds).some((k) => ['name', 'qtyOld', 'qtyNew', 'qtyDelta', 'factor', 'qtyTime', 'approver'].includes(k))) {
      const rows = t.rows.slice(r + 1).map((_, i) => r + 1 + i).filter((i) => !sumKind(text(i, 0)) && !sumKind(text(i, 1)));
      const x = byProduct(t.rows[r].map((_, c) => rows.map((i) => cellNumber(cell(i, c)))), t.rows[r].map((_, c) => low(text(r, c))));
      const d = t.rows[r].findIndex((_, c) => rows.length > 1 && rows.every((i) => { const g = cell(i, c); return !g || (!cellNumber(g) && !g.date); }) && rows.some((i) => /\p{L}{2}/u.test(text(i, c))));
      if (x && d >= 0 && ![x.qty, x.unitPrice, x.amount].includes(d)) { Object.assign(kinds, { [x.qty]: 'qty', [x.unitPrice]: 'unitPrice', [x.amount]: 'amount' }); if (!Object.values(kinds).includes('desc')) kinds[d] = 'desc'; known = filled; }
    }
    const top = !heads.length && !numbers && !long && filled > 2 && filled === t.rows[r].length && R - r > 2 && t.rows.slice(0, r).every((x, i) => x.filter((_, c) => text(i, c)).length <= 1);
    // "Part | Type | Number": 84, 2, 112 are numbers of pieces. 1, 2, 3 would be the numbers of the rows.
    if (top && known === 1 && Object.values(kinds)[0] === 'desc') {
      const c = t.rows[r].findIndex((_, q) => /^(?:number|no|nos|العدد)$/.test(fold(text(r, q))));
      const v = c < 0 ? [] : under(c).map((g) => cellNumber(g)?.value);
      if (c > Number(Object.keys(kinds)[0]) && v.length > 1 && v.every((x) => Number.isInteger(x) && x > 0) && !v.every((x, i) => i === 0 || x === v[i - 1] + 1)) { kinds[c] = 'qty'; known = filled; }
    }
    // "Reviewer | University | Theses | Sum": one column of amounts, and words in the first column
    if (top && known === 1 && Object.values(kinds)[0] === 'amount' && !kinds[0]) {
      const c = Number(Object.keys(kinds)[0]);
      const v = under(0);
      if (v.length > 1 && v.every((g) => !cellNumber(g) && !g.date && g.text.length < 90 && /\p{L}{2}/u.test(g.text)) && under(c).length >= v.length && under(c).every((g) => cellNumber(g) && !g.date)) {
        const people = v.filter((g) => !sumKind(g.text));
        kinds[0] = people.length > 1 && people.every((g) => looksLikeName(g.text.trim())) && !/item|work|service|البند|الخدمه/.test(fold(text(r, 0))) ? 'name' : 'desc';
        known = filled;
      }
    }
    // "Test | Price of one test": two columns, words and prices for one unit
    if (!heads.length && !numbers && !long && known === 1 && (filled <= 2 || (top && filled <= 5 && !BIDS.test(fold(t.rows[r].map((_, c) => text(r, c)).join(' | '))))) && Object.values(kinds)[0] === 'unitPrice' && !kinds[0] && R - r > 2 && t.rows.slice(0, r).every((x, i) => x.filter((_, c) => text(i, c)).length <= 1)) {
      const c = Number(Object.keys(kinds)[0]);
      const v = under(0);
      if (c > 0 && !v.some((g) => /^(?:grand |sub-?)?total(?![a-z])|^(?:ال)?(?:مجموع|اجمالي)/.test(low(g.text).trim())) && v.length > 1 && v.every((g) => !cellNumber(g) && !g.date && g.text.length < 90 && /\p{L}{2}/u.test(g.text)) && under(c).length >= v.length * 0.7 && under(c).every((g) => cellNumber(g) && !g.date)) { kinds[0] = 'desc'; known = filled; }
    }
    // "Learner", "اسم اللاعب": a column of people under a word that the list of headings does not have
    if (!numbers && !long && !Object.values(kinds).includes('name') && R - r > 3) {
      const c = t.rows[r].findIndex((_, q) => /^\p{L}[^\d]*$/u.test(text(r, q)) && looksLikeName(text(r + 1, q)) && (!kinds[q] || ['desc', 'qtyTime'].includes(kinds[q])) && peopleColumn(text(r, q), under(q).filter((g) => !sumKind(g.text)).map((g) => g.text.trim())));
      if (c >= 0) { if (!kinds[c]) known++; kinds[c] = 'name'; }
    }
    const uniq = new Set(Object.values(kinds));
    if (known >= 2 && uniq.size >= 2 && !numbers && !long && known >= filled * 0.5) heads.push({ r, kinds });
    // "No | Name | Mon | Tue": a register of people
    else if (known >= 1 && uniq.has('name') && [...uniq].every((k) => ['no', 'name', 'pid', 'code', 'info'].includes(k)) && !numbers && !long && R - r > 2 && (() => { const c = Number(Object.keys(kinds).find((k) => kinds[k] === 'name')); const v = t.rows.slice(r + 1).map((_, i) => text(r + 1 + i, c)).filter(Boolean); return v.length > 1 && v.filter((s) => personCell(s) || (/[,،\n]|\sand\s/.test(s) && s.split(/[,،\n]|\sand\s/).every((x) => looksLikeName(x.trim())))).length >= v.length * 0.8; })()) heads.push({ r, kinds });
    // "Club | Machine | Units": words, and one column of quantities
    else if ((r === 0 || (!heads.length && t.rows.slice(0, r).every((x, i) => x.filter((_, c) => text(i, c)).length <= 1))) && known >= 1 && (uniq.has('qty') || (uniq.has('qtyTime') && filled === 2)) && !numbers && !long && filled >= 2 && filled === t.rows[r].length && R > 2 && (() => { const c = Number(Object.keys(kinds).find((k) => ['qty', 'qtyTime'].includes(kinds[k]))); return t.rows.slice(r + 1).every((_, i) => cellNumber(cell(r + 1 + i, c)) || !text(r + 1 + i, c)); })()) heads.push({ r, kinds });
    // "Name | 1 March | 2 March": a list of people with other columns
    else if (known === 1 && uniq.has('name') && !long && R - r > 2 && (() => { const c = Number(Object.keys(kinds)[0]); const v = t.rows.slice(r + 1).map((_, i) => text(r + 1 + i, c)).filter(Boolean); return v.length > 1 && v.filter((s) => looksLikeName(s) || (/[,،\n]|\sand\s/.test(s) && s.split(/[,،\n]|\sand\s/).every((x) => looksLikeName(x.trim())))).length >= v.length * 0.8; })()) heads.push({ r, kinds });
    else if (known === 1 && filled === 1 && uniq.has('name') && !numbers && !long && R - r > 2) heads.push({ r, kinds });
  }
  // "ORDER | OSP/2274 | CHALLAN | DC/457" over the goods: labels with their values. The row of headings comes below.
  for (let i = heads.length - 2; i >= 0; i--) {
    const h = heads[i];
    const coded = t.rows[h.r]?.some((_, c) => /^(?=\S*[A-Za-z\u0621-\u064A])(?=\S*\d)\S*[\/-]\S*$/.test(text(h.r, c).trim()) || cell(h.r, c)?.date);
    const code = (x) => t.rows[x.r]?.some((_, c) => /^(?=\S*[A-Za-z\u0621-\u064A])(?=\S*\d)\S*[\/-]\S*$/.test(text(x.r, c).trim()));
    const next = heads.slice(i + 1).find((x) => !code(x) && Object.values(x.kinds).includes('amount') && Object.keys(x.kinds).length >= Object.keys(h.kinds).length - 1 && !t.rows[x.r].some((_, c) => cell(x.r, c)?.date));
    if (coded && next && next.r - h.r <= 4) heads.splice(i, 1);
  }
  // "What | Sum, SAR", or an empty cell over the names: a table of two columns with names and amounts, and a total below.
  if (!heads.length && R >= 3) {
    const used = [...new Set(t.rows.flatMap((x, r) => x.map((_, c) => c).filter((c) => text(r, c))))].sort((a, b) => a - b);
    const body = t.rows.map((_, r) => r).slice(1).filter((r) => used.some((c) => text(r, c)));
    const [a, b] = used;
    const sumRow = (r) => ['total', 'grand', 'subtotal'].includes(sumKind(text(r, a)));
    if (used.length === 2 && body.length >= 2 && headKind(text(0, b)) === 'amount' && !cellNumber(cell(0, b)) && !cellNumber(cell(0, a))
      && body.every((r) => wordy(cell(r, a) ?? { text: '' }) && cellNumber(cell(r, b)) && !cell(r, b).date) && body.some(sumRow) && !sumRow(body[0])) heads.push({ r: 0, kinds: { [a]: 'desc', [b]: 'amount' } });
  }
  // "1 | Aya Haddad | 8A": a list of people without a row of headings. Rows with one cell are groups.
  if (!heads.length && R >= 3) {
    const rows = t.rows.map((_, r) => r).filter((r) => t.rows[r].filter((_, c) => text(r, c)).length > 1);
    const width = Math.max(...t.rows.map((x) => x.length));
    const share = (c, test) => (rows.length ? rows.filter((r) => test(r)).length / rows.length : 0);
    const named = [...Array(width).keys()].filter((c) => share(c, (r) => personCell(text(r, c)) && text(r, c).split(/\s+/).length > 1) >= 0.9);
    // The numbers can go on from the table before: "9, 10, 11"
    const count = [...Array(width).keys()].find((c) => rows.length >= 3 && rows.every((r, i) => { const n = cellNumber(cell(r, c)); return n && Number.isInteger(n.value) && n.value > 0 && n.value < 1000 && n.value === cellNumber(cell(rows[0], c)).value + i; }));
    const figures = [...Array(width).keys()].filter((c) => c !== count && rows.some((r) => cellNumber(cell(r, c)) && !cell(r, c).date));
    // "Site engineer | 5011": one more column of numbers is the number of the person when all are different and equally long, and the paper or the given names say that these are people.
    const own = figures.length === 1 && (() => { const v = rows.map((r) => text(r, figures[0])); return v.every((x) => /^[\d٠-٩]{3,15}$/u.test(x) && x.length === v[0].length) && new Set(v).size === v.length; })();
    const people = own || count === undefined ? aboutPeople(doc, t) || peopleColumn('', rows.map((r) => text(r, named[0]))) : true;
    if (named.length === 1 && people && (!figures.length || own) && (count !== undefined || rows.length >= 3)) heads.push({ r: -1, kinds: { ...(count !== undefined ? { [count]: 'no' } : {}), [named[0]]: 'name', ...(own ? { [figures[0]]: 'pid' } : {}) } });
  }
  // The unit of all amounts can stand above the table: "Amounts in AED thousand".
  const first = t.rows.flat().find(Boolean);
  const start = doc.passages.findIndex((g) => g.id === first);
  const above = (r) => {
    const end = r > 0 ? doc.passages.findIndex((g) => g.id === t.rows[r].find(Boolean)) : start;
    const near = doc.passages.slice(Math.max(0, end - 4), end).filter((g) => g.text.length < 120 && !cellNumber(g) && !findValues(g.text).some((v) => v.type === 'money' && v.form !== 'words'));
    return Math.max(1, ...near.map((g) => (/\bin\b|\(|amounts?|figures|prices|المبالغ|الاسعار/.test(low(g.text)) ? scaleIn(g.text) : 1)));
  };
  // The width of one block when the headings of a list repeat beside each other: "No | Name | No | Name", also with an empty column between. 0: one block.
  // Only for lists of people and of quantities: two prices beside each other are the old and the new one.
  function sideBySide(h, end) {
    if (h.r < 0) return 0;
    const H = t.rows[h.r].map((_, c) => fold(text(h.r, c)));
    const kinds = Object.values(h.kinds);
    if (!(kinds.includes('name') || (kinds.includes('desc') && kinds.includes('qty'))) || kinds.some((k) => ['unitPrice', 'amount', 'amountIncl', 'vatAmt', 'share', 'qtyDelivered', 'qtyOrdered', 'qtyNew', 'qtyOld'].includes(k))) return 0;
    const need = kinds.includes('name') ? 'name' : 'desc';
    for (let k = 1; k <= H.length / 2 + 0.5; k++) {
      if (!Object.keys(h.kinds).some((c) => Number(c) < k && h.kinds[c] === need) || H.length <= k) continue;
      if (H.every((x, c) => c < k || x === (H[c - k] ?? '')) && H.slice(k).some((x) => x) && [...Array(Math.min(k, H.length - k)).keys()].every((c) => H[c] === (H[c + k] ?? ''))
        && t.rows.slice(h.r + 1, end).some((_, i) => Object.keys(h.kinds).some((c) => Number(c) < k && h.kinds[c] === need && text(h.r + 1 + i, Number(c) + k)))) return k;
    }
    return 0;
  }
  // A second row with the same words is a repeated header on the next page.
  const main = heads.filter((h, i) => !heads.slice(0, i).some((g) => (t.rows[g.r] ?? []).map((_, c) => fold(text(g.r, c))).join('|') === (t.rows[h.r] ?? []).map((_, c) => fold(text(h.r, c))).join('|')));
  const sections = main.map((h, i) => section(h, i + 1 < main.length ? main[i + 1].r : R));

  function section(h, end) {
    const cols = {};
    for (const [c, k] of Object.entries(h.kinds)) {
      const s = text(h.r, c);
      cols[c] = { kind: k, label: s, currency: currencyIn(s), scale: scaleIn(s), vat: vatIn(s) };
    }
    // "No | Name | No | Name": the list goes on in a second block beside the first one.
    const step = sideBySide(h, end);
    if (step) for (const c of Object.keys(cols).map(Number)) if (c >= step) delete cols[c];
    const parts = step ? Math.ceil(Math.max(...t.rows.slice(h.r + 1, end).map((x) => x.length), step) / step) : 1;
    // "Month | Students | Per student": a column "Month" with words names the row, "Days" with numbers is a quantity.
    const values = (c) => t.rows.slice(h.r + 1, end).map((_, i) => cell(h.r + 1 + i, c)).filter((g) => g && g.text.trim());
    const numeric = (c) => { const v = values(c); return v.length > 0 && v.filter((g) => cellNumber(g)).length >= v.length * 0.7; };
    for (const c of Object.keys(cols).map(Number)) {
      if (cols[c].kind === 'qtyTime') cols[c].kind = numeric(c) ? 'qtyTime' : 'desc';
      else if (cols[c].kind === 'name' && numeric(c)) cols[c].kind = 'qtyTime';
      // "Unit | Price" with "box", "pack", "100 pcs" below: the unit of measure
      else if (cols[c].kind === 'qty' && /^units?$/.test(fold(cols[c].label)) && !numeric(c)) cols[c].kind = 'unit';
      // "Unit | Qty": the column "Unit" with the words "pcs" is not the quantity.
      else if (cols[c].kind === 'qty' && !numeric(c) && Object.keys(cols).some((k) => Number(k) !== c && cols[k].kind === 'qty' && numeric(Number(k)))) cols[c].kind = 'unit';
    }
    // "Milestone | Part | Amount" with 30%, 50% below: the column holds shares.
    for (let c = 0; c < (t.rows[h.r] ?? []).length; c++) if (text(h.r, c) && (!cols[c] || cols[c].kind === 'desc') && !Object.values(cols).some((x) => x.kind === 'share')) {
      const v = values(c);
      if (v.length > 1 && v.every((g) => cellNumber(g)?.percent) && /part|payment|portion|instal|due|دفع|جزء|حصه/.test(low(text(h.r, c)))) cols[c] = { kind: 'share', label: text(h.r, c), currency: null, scale: 1, vat: null };
    }
    // "Pack" with "box of 100", "pack of 20" below: the size of one pack, never the number of packs
    for (const c of Object.keys(cols).map(Number)) if (['qty', 'qtyTime'].includes(cols[c].kind)) { const v = values(c).map((g) => low(g.text)); const sized = v.filter((s) => PACKED.test(s)).length; if (sized && sized >= v.length * 0.5 && v.every((s) => PACKED.test(s) || !/^\s*\d+\s*$/.test(s))) cols[c].kind = 'unit'; }
    // "Pack" with "bag 20 kg", "can 18 l" below: a word stands before the number, so it is the kind of pack
    for (const c of Object.keys(cols).map(Number)) if (cols[c].kind === 'qty' && /^(?:packs?|packages?|packets?|packing|packaging)$/.test(fold(cols[c].label))) { const v = values(c); if (v.length && v.filter((g) => /^\s*\p{L}{2,}/u.test(g.text)).length >= v.length * 0.5) cols[c].kind = 'unit'; }
    // "Stage | Start | End | Weeks" in a work programme: the weeks are the time between the two days, not a number of goods.
    if (!Object.values(cols).some((x) => ['unitPrice', 'amount', 'amountIncl', 'qty', 'name'].includes(x.kind))) {
      const days = [...Array(t.rows[h.r]?.length ?? 0).keys()].filter((c) => { const v = values(c); return v.length > 1 && v.filter((g) => g.date || findDates(g.text)).length >= v.length * 0.8; });
      if (days.length > 1) for (const x of Object.values(cols)) if (x.kind === 'qtyTime' && /\b(?:hours?|days?|weeks?|months?)\b|(?:ساعات|ايام|اسابيع|اشهر|شهور)/.test(low(x.label ?? ''))) x.kind = 'told';
    }
    // "Pack: 5 l" next to "Number of packs: 12": the first column is a size of the goods.
    const qAll = Object.keys(cols).map(Number).filter((c) => ['qty', 'qtyTime'].includes(cols[c].kind) && numeric(c));
    const units = (c) => values(c).every((g) => /\p{L}/u.test(g.text));
    if (qAll.length > 1) for (const c of qAll) if (cols[c].kind === 'qty' && units(c) && qAll.some((k) => k !== c && !/weight|mass|وزن/.test(low(cols[k].label ?? '')) && !values(k).some((g) => /\p{L}/u.test(g.text)))) cols[c].kind = 'unit';
    // "Days | Hours | Rate | Pay": the hours times the rate are the pay, the days are only told.
    const qs = Object.keys(cols).map(Number).filter((c) => ['qty', 'qtyTime'].includes(cols[c].kind) && numeric(c));
    const [pc, ac] = [Object.keys(cols).map(Number).find((c) => cols[c].kind === 'unitPrice'), Object.keys(cols).map(Number).filter((c) => cols[c].kind === 'amount').pop()];
    if (qs.length > 1 && pc !== undefined && ac !== undefined) {
      const rows = [...Array(end - h.r - 1).keys()].map((i) => h.r + 1 + i).filter((r) => [pc, ac].every((c) => cellNumber(cell(r, c))));
      const right = (c) => rows.filter((r) => { const q = cellNumber(cell(r, c)); return q && Math.abs(q.value * cellNumber(cell(r, pc)).value - cellNumber(cell(r, ac)).value) < 0.02 * Math.max(1, q.value); }).length;
      const best = qs.slice().sort((a, b) => right(b) - right(a))[0];
      // "Persons | Rate | Nights | Amount": persons x rate x nights are the amount.
      const all3 = qs.length === 2 ? rows.filter((r) => { const [x, y] = qs.map((c) => cellNumber(cell(r, c))); return x && y && Math.abs(x.value * y.value * cellNumber(cell(r, pc)).value - cellNumber(cell(r, ac)).value) < 0.02 * Math.max(1, x.value * y.value); }).length : 0;
      if (all3 > right(best) && all3 >= rows.length * 0.5) cols[qs[1]].kind = 'factor';
      else if (rows.length && right(best) >= rows.length * 0.5) for (const c of qs) if (c !== best) cols[c].kind = 'told';
    }
    // "Number | Days | Price per day | Amount": the number of an unknown column x the days x the price are the amount.
    if (qs.length === 1 && pc !== undefined && ac !== undefined) for (let c = 0; c < pc; c++) {
      if (cols[c]?.kind || !text(h.r, c)) continue;
      const V = [...Array(end - h.r - 1).keys()].map((i) => h.r + 1 + i).map((r) => [c, qs[0], pc, ac].map((k) => cellNumber(cell(r, k))?.value)).filter((v) => v.every((x) => typeof x === 'number'));
      const fits = V.filter(([n, q, p, a]) => Math.abs(n * q * p - a) < 0.02 * Math.max(1, n * q)).length;
      if (V.some(([n]) => n > 1) && fits === V.length && fits > V.filter(([, q, p, a]) => Math.abs(q * p - a) < 0.02 * Math.max(1, q)).length) { cols[c] = { kind: 'qty', label: text(h.r, c), currency: null, scale: 1, vat: null }; cols[qs[0]].kind = 'factor'; break; }
    }
    // "Month | Lessons | Fee | Total": the numbers of the unknown column times the fee are the total.
    if (!Object.values(cols).some((x) => ['qty', 'qtyTime', 'qtyDelivered', 'qtyNew', 'qtyOrdered'].includes(x.kind))) {
      const M = Object.keys(cols).map(Number).filter((c) => ['amount', 'unitPrice'].includes(cols[c].kind));
      if (M.length === 2) for (let c = 0; c < M[0]; c++) {
        if (cols[c]?.kind || !text(h.r, c)) continue;
        const rows = [...Array(end - h.r - 1).keys()].map((i) => h.r + 1 + i).map((r) => [c, ...M].map((k) => cellNumber(cell(r, k))?.value)).filter((v) => v.every((x) => typeof x === 'number'));
        const fit = rows.filter(([q, p, a]) => q > 1 && Math.abs(q * p - a) < 0.02 * Math.max(1, q)).length;
        if (fit && fit >= rows.length * 0.5) { cols[c] = { kind: 'qty', label: text(h.r, c), currency: null, scale: 1, vat: null }; cols[M[0]].kind = 'unitPrice'; break; }
      }
    }
    // "Part | Type | Number": 84, 2, 112 are numbers of pieces. 1, 2, 3 would be the numbers of the rows.
    if (!Object.values(cols).some((x) => ['qty', 'qtyTime', 'qtyDelivered', 'qtyNew', 'qtyOrdered'].includes(x.kind))) for (let c = 1; c < (t.rows[h.r]?.length ?? 0); c++) {
      if (!/^(?:number|no|nos|العدد)$/.test(fold(text(h.r, c))) || !Object.keys(cols).some((k) => Number(k) < c && ['desc', 'code'].includes(cols[k].kind))) continue;
      const v = values(c).map((g) => cellNumber(g)?.value);
      if (v.length > 1 && v.every((x) => Number.isInteger(x) && x > 0) && !v.every((x, i) => i === 0 || x === v[i - 1] + 1)) cols[c] = { kind: 'qty', label: text(h.r, c), currency: null, scale: 1, vat: null };
    }
    // "Mask | 10 | 92 | 920" under "Article | Qty | AED | Sum": the first amount times the quantity is the second one.
    const moneyCols = Object.keys(cols).map(Number).filter((c) => cols[c].kind === 'amount');
    const qCol = Object.keys(cols).map(Number).find((c) => ['qty', 'qtyTime'].includes(cols[c].kind));
    if (moneyCols.length === 2 && qCol !== undefined && !Object.values(cols).some((x) => x.kind === 'unitPrice')) {
      const rows = [...Array(end - h.r - 1).keys()].map((i) => h.r + 1 + i).map((r) => [qCol, ...moneyCols].map((c) => cellNumber(cell(r, c))?.value)).filter((v) => v.every((x) => typeof x === 'number'));
      const fit = rows.filter(([q, p, a]) => q !== 1 && Math.abs(q * p - a) < 0.02 * Math.max(1, q)).length;
      // "Persons | AED | Sum": the first money column is the price for one, also when the sum is wrong.
      const bare = /^(?:in )?(?:aed|usd|eur|sar|kzt|dhs|درهم|ريال)(?: each)?$/.test(low(cols[moneyCols[0]].label ?? '').trim()) && /sum|amount|total|مبلغ|مجموع|اجمالي|قيمه/.test(low(cols[moneyCols[1]].label ?? '')) && Number(qCol) < Number(moneyCols[0]);
      if ((fit && fit >= rows.length * 0.5) || bare) cols[moneyCols[0]].kind = 'unitPrice';
    }
    // The numbers tell what the headings do not: one column times another is a third one, in most of the rows.
    const QTY = ['qty', 'qtyTime', 'qtyDelivered', 'qtyNew', 'qtyOrdered'];
    const has1 = (...k) => Object.values(cols).some((x) => k.includes(x.kind));
    if (!(has1(...QTY) && has1('unitPrice') && has1('amount', 'amountIncl'))) {
      const nums = (t.rows[h.r] ?? []).map((_, c) => c).filter((c) => text(h.r, c) && numeric(c) && !['no', 'code', 'date', 'pid', 'share', 'vatRate', 'vatAmt', 'discount'].includes(cols[c]?.kind));
      const val = nums.length >= 3 ? [...Array(end - h.r - 1).keys()].map((i) => h.r + 1 + i).filter((r) => !t.rows[r].some((id) => id && sumKind(passageOf(doc, id).text))).map((r) => Object.fromEntries(nums.map((c) => [c, cellNumber(cell(r, c))?.value]))) : [];
      const can = (c, ...k) => !cols[c]?.kind || k.includes(cols[c].kind);
      let best = null;
      for (const q of nums) for (const p of nums) for (const a of nums) {
        if (q === p || q === a || p === a || !can(q, ...QTY) || !can(p, 'unitPrice', 'amount') || !can(a, 'amount', 'unitPrice', 'amountIncl') || !(QTY.includes(cols[q]?.kind) || ['unitPrice', 'amount'].includes(cols[p]?.kind))) continue;
        const full = val.filter((v) => [q, p, a].every((c) => typeof v[c] === 'number'));
        const fit = full.filter((v) => v[q] > 1 && v[p] > 0 && Math.abs(v[q] * v[p] - v[a]) < 0.02 * Math.max(1, v[q])).length;
        if (!fit || fit < full.length * 0.5 || (best && best.fit >= fit)) continue;
        best = { q, p, a, fit };
      }
      // A price for one can be the amount of a second table column only when no better column has this name.
      if (best) for (const [c, kind] of [[best.q, 'qty'], [best.p, 'unitPrice'], [best.a, 'amount']]) if (!cols[c]?.kind) cols[c] = { ...headerless(text(h.r, c)), kind }; else if (!(kind === 'qty' || (kind === 'amount' && cols[c].kind === 'amountIncl'))) cols[c].kind = kind;
    }
    // "Material | Description": a column of short codes next to a column of words is the code of the goods.
    const descs = Object.keys(cols).map(Number).filter((c) => cols[c].kind === 'desc');
    const coded = (c) => { const v = values(c).map((g) => g.text.trim()); return v.length > 0 && v.filter((s) => /^[\p{L}\d][\p{L}\d./-]{1,15}$/u.test(s) && /\d/.test(s)).length >= v.length * 0.7; };
    if (descs.length > 1 && !Object.values(cols).some((x) => x.kind === 'code') && descs.some((c) => !coded(c))) { const c = descs.find(coded); if (c !== undefined) cols[c].kind = 'code'; }
    // "Goods | Boxes | Price | Amount": a column of numbers without a known heading that gives the amounts is the quantity.
    const kindAt = (k) => Object.keys(cols).map(Number).find((c) => cols[c].kind === k) ?? -1;
    if (!Object.values(cols).some((x) => ['qty', 'qtyTime', 'qtyDelivered', 'qtyNew', 'qtyOrdered'].includes(x.kind)) && kindAt('unitPrice') >= 0 && kindAt('amount') >= 0) {
      const [p, a] = [kindAt('unitPrice'), kindAt('amount')];
      const rows = [...Array(end - h.r - 1).keys()].map((i) => h.r + 1 + i).filter((r) => cellNumber(cell(r, p)) && cellNumber(cell(r, a)));
      const right = (c) => rows.filter((r) => { const q = cellNumber(cell(r, c)); return q && q.value !== 1 && Math.abs(q.value * cellNumber(cell(r, p)).value - cellNumber(cell(r, a)).value) < 0.02; }).length;
      const free = (t.rows[h.r] ?? []).map((_, c) => c).filter((c) => !cols[c] && text(h.r, c) && numeric(c));
      // One row, or no row that fits: "Cars", "Boxes" as the only column of whole numbers is still the quantity.
      const whole = (k) => /^\p{L}{3,}s$/u.test(fold(text(h.r, k))) && !/^(?:status|days|months|years|weeks|points|remarks|pages|rows|lines|series|class|address)$/.test(fold(text(h.r, k))) && rows.length > 0 && rows.every((r) => { const q = cellNumber(cell(r, k)); return q && Number.isInteger(q.value) && q.value > 1; });
      const fit = free.filter((k) => right(k) > 0);
      // "Hours or number | 5 h, 1, 1, 1": most rows fit, also when the number is one
      const most = (k) => { const n = rows.filter((r) => { const q = cellNumber(cell(r, k)); return q && Math.abs(q.value * cellNumber(cell(r, p)).value - cellNumber(cell(r, a)).value) < 0.02; }).length; return n >= 2 && n >= rows.length / 2; };
      const c = fit.length ? fit : free.length === 1 && (whole(free[0]) || most(free[0])) ? free : [];
      if (c.length === 1) cols[c[0]] = { kind: 'qty', label: text(h.r, c[0]), currency: null, scale: 1, vat: null };
    }
    // "Work | Price" with a total below and no quantity: the price is the amount of the row.
    if (kindAt('unitPrice') >= 0 && !Object.values(cols).some((x) => ['amount', 'amountIncl', 'qty', 'qtyTime', 'qtyOrdered', 'qtyDelivered', 'qtyNew'].includes(x.kind)) && Object.values(cols).filter((x) => x.kind === 'unitPrice').length === 1) {
      const k = kindAt('unitPrice');
      if (!/unit|per |each|\bone\b|الوحده|لكل/.test(fold(cols[k].label)) && [...Array(end - h.r - 1).keys()].map((i) => h.r + 1 + i).some((r) => cellNumber(cell(r, k)) && ['total', 'subtotal', 'grand'].includes(sumKind(t.rows[r].map((_, c) => (c === k ? '' : text(r, c))).find((x) => x) ?? '')))) cols[k].kind = 'amount';
    }
    // "Works | Price with VAT, AED": the only column of money is the amount of the row.
    if (kindAt('amountIncl') >= 0 && !Object.values(cols).some((x) => ['amount', 'unitPrice', 'vatAmt', 'qty', 'qtyTime', 'qtyOrdered', 'qtyDelivered', 'qtyNew', 'name'].includes(x.kind)) && Object.values(cols).filter((x) => x.kind === 'amountIncl').length === 1 && kindAt('desc') >= 0) { const k = kindAt('amountIncl'); cols[k].kind = 'amount'; cols[k].vat = 'incl'; }
    // "Item | Unit | AED" without a quantity and without a total: a list of prices for one unit
    if (kindAt('unit') >= 0 && kindAt('amount') >= 0 && !Object.values(cols).some((x) => ['unitPrice', 'amountIncl', 'qty', 'qtyTime', 'qtyOrdered', 'qtyDelivered', 'qtyNew', 'approver', 'name'].includes(x.kind)) && Object.values(cols).filter((x) => x.kind === 'amount').length === 1 && !t.rows.slice(h.r + 1, end).some((row) => row.some((id) => id && sumKind(passageOf(doc, id).text)))) cols[kindAt('amount')].kind = 'unitPrice';
    // A price list with "Type | AED | Days": no quantity of goods and no total, so the money is the price for one
    if (kindAt('amount') >= 0 && !Object.values(cols).some((x) => ['unitPrice', 'amountIncl', 'vatAmt', 'qty', 'qtyOrdered', 'qtyDelivered', 'qtyNew', 'approver', 'name', 'share'].includes(x.kind)) && Object.values(cols).filter((x) => x.kind === 'amount').length === 1 && PRICES.test(low(doc.passages.filter((g) => g.text.trim() && !g.table).slice(0, 4).map((g) => g.text).join('\n'))) && !t.rows.slice(h.r + 1, end).some((row) => row.some((id) => id && sumKind(passageOf(doc, id).text)))) cols[kindAt('amount')].kind = 'unitPrice';
    // "Order qty" with no other quantity in the table is the quantity.
    if (kindAt('qtyOrdered') >= 0 && !Object.values(cols).some((x) => ['qty', 'qtyTime', 'qtyDelivered', 'qtyBack', 'qtyNew'].includes(x.kind)) && (kindAt('unitPrice') >= 0 || kindAt('amount') >= 0)) cols[kindAt('qtyOrdered')].kind = 'qty';
    const MONEY_COLS = ['amount', 'unitPrice', 'amountIncl', 'vatAmt'];
    if (!Object.values(cols).some((x) => x.scale > 1)) { const k = above(h.r); if (k > 1) for (const x of Object.values(cols)) if (MONEY_COLS.includes(x.kind)) x.scale = k; }
    const of = (...k) => { for (const x of k) { const c = Object.keys(cols).find((i) => cols[i].kind === x); if (c !== undefined) return Number(c); } return -1; };
    // "Unit" next to "Quantity" is the unit of measure; "Total" can stand twice (before and with VAT).
    const amounts = Object.keys(cols).filter((c) => cols[c].kind === 'amount').map(Number);
    const at = { no: of('no'), code: of('code'), desc: of('desc'), qty: of('qty', 'qtyTime'), qtyOld: of('qtyOld'), qtyNew: of('qtyNew'), qtyDelta: of('qtyDelta'), qtyOrdered: of('qtyOrdered'), qtyDelivered: of('qtyDelivered'), qtyRejected: of('qtyRejected'), price: of('unitPrice'), factor: of('factor'), amount: amounts.length ? amounts[amounts.length > 1 && of('vatAmt') > amounts[0] ? 0 : amounts.length - 1] : -1, vat: of('vatAmt'), incl: of('amountIncl'), discount: of('discount'), share: of('share'), name: of('name'), pid: of('pid'), status: of('status'), approver: of('approver'), date: of('date') };
    // "Serial number | SN-88213": the number of one piece. "Serial No | 1, 2, 3" counts the rows.
    at.serial = (t.rows[h.r] ?? []).findIndex((_, c) => text(h.r, c) && /^(?:(?:serial|s n|imei|chassis|vin|asset|engine|plate|tag|inventory|batch|lot)(?: (?:no|nos|number|numbers|code|tag))?|(?:ال)?رقم (?:ال)?(?:تسلسلي|متسلسل|مسلسل|شاسيه|لوحه|تشغيله|جرد|اصل))$/.test(fold(text(h.r, c))) && (() => { const v = values(c); return v.length && v.every((g) => /\d/.test(g.text) && g.text.trim().length >= 4 && g.text.trim().length < 30) && !v.every((g, i) => Number(g.text) === i + 1); })());
    // "Received | Rejected | Accepted": the accepted goods count.
    { const c = Object.keys(cols).map(Number).find((k) => cols[k].kind === 'qtyDelivered' && ACCEPTED.test(low(cols[k].label ?? ''))); if (c !== undefined) at.qtyDelivered = c; }
    // "Surname | First name": one name in two cells
    const [family, given] = [/^(?:sur ?name|last name|family name|اسم العائله|اللقب)$/, /^(?:first name|given names?|fore ?name|name|الاسم(?: الاول)?)$/].map((re) => Object.keys(cols).map(Number).find((c) => cols[c].kind === 'name' && re.test(fold(cols[c].label))) ?? -1);
    at.name2 = -1;
    if (family >= 0 && given >= 0) { at.name = given; at.name2 = family; }
    if (at.incl < 0 && amounts.length > 1 && at.vat > amounts[0]) at.incl = amounts[amounts.length - 1];
    // "Days | Daily rate | Allowance | Ticket | Total": the days times the rate are the allowance, and the last column is the sum of the row.
    at.part = -1;
    if (at.qty >= 0 && at.price >= 0 && at.amount >= 0) {
      const rows = [...Array(end - h.r - 1).keys()].map((i) => h.r + 1 + i).filter((r) => cellNumber(cell(r, at.qty)) && cellNumber(cell(r, at.price)) && cellNumber(cell(r, at.amount)));
      const fits = (c) => rows.filter((r) => { const x = cellNumber(cell(r, c)); const q = cellNumber(cell(r, at.qty)); return x && !x.percent && Math.abs(x.value - q.value * cellNumber(cell(r, at.price)).value) < 0.02 * Math.max(1, q.value); }).length;
      const c = (t.rows[h.r] ?? []).map((_, k) => k).find((k) => k > at.price && k < at.amount && cols[k]?.kind !== 'vatAmt' && (fits(k) > rows.length * 0.5 || (rows.length === 1 && fits(k) === 1)));
      if (c !== undefined && rows.length && fits(at.amount) <= rows.length * 0.5) at.part = c;
    }
    // Two or more columns with a price for one: the old and the new one, or one price for few pieces and another for many
    let tiers = [];
    const PR = Object.keys(cols).map(Number).filter((c) => cols[c].kind === 'unitPrice');
    if (PR.length > 1) {
      const rows = [...Array(end - h.r - 1).keys()].map((i) => h.r + 1 + i).filter((r) => at.qty >= 0 && at.amount >= 0 && cellNumber(cell(r, at.qty)) && cellNumber(cell(r, at.amount)));
      const fits = (c) => rows.filter((r) => { const p = cellNumber(cell(r, c)); const q = cellNumber(cell(r, at.qty)); return p && Math.abs(p.value * q.value - cellNumber(cell(r, at.amount)).value) < 0.02 * Math.max(1, q.value); }).length;
      const best = PR.slice().sort((a, b) => fits(b) - fits(a))[0];
      const live = PR.filter((c) => !/\b(?:old|previous|former|before|was|last year)\b|قديم|سابق/.test(low(cols[c].label)));
      if (rows.length && fits(best)) at.price = best;
      else if (live.length === 1) [at.price] = live;
      else if (live.length > 1) { [at.price] = live; tiers = live; }
    }
    // Other columns with a number of units: "Pallets | Cartons"
    const others = Object.keys(cols).map(Number).filter((c) => c !== at.qty && ['qty', 'qtyTime', 'told'].includes(cols[c].kind) && numeric(c));
    // "No | Item | Qty": the word "item" can head the line numbers and the goods. The words in the column decide.
    if (at.desc < 0 && (at.qty >= 0 || at.price >= 0 || at.qtyDelivered >= 0 || at.qtyOrdered >= 0 || at.qtyNew >= 0 || at.amount >= 0)) {
      const wordyCol = (c) => { const v = t.rows.slice(h.r + 1, end).map((_, i) => text(h.r + 1 + i, c)).filter(Boolean); return v.length > 0 && v.filter((s) => /\p{L}{2}/u.test(s)).length >= v.length * 0.5; };
      const c = Object.keys(cols).map(Number).find((k) => cols[k].kind === 'no' && /item|البند|line|pos/.test(low(cols[k].label)) && wordyCol(k))
        // A column without a known heading that holds words, next to the numbers
        ?? (at.name < 0 && at.code < 0 ? (t.rows[h.r] ?? []).map((_, k) => k).find((k) => !cols[k] && (text(h.r, k) || k === 0) && wordyCol(k)) : undefined);
      if (c !== undefined) { at.desc = c; if (at.no === c) at.no = Object.keys(cols).map(Number).find((k) => k !== c && cols[k].kind === 'no') ?? -1; cols[c] = { ...(cols[c] ?? { label: text(h.r, c), currency: null, scale: 1, vat: null }), kind: 'desc' }; }
    }
    const lines = [];
    const sums = [];
    const about = [];
    let group = ''; // "Accompanying staff" in a row of its own
    for (let part = 0; part < parts; part++) for (let r = h.r + 1; r < end; r++) {
      const row = step ? t.rows[r].slice(part * step, (part + 1) * step) : t.rows[r];
      const cells = row.map((_, c) => cell(r, c + part * step));
      const full = cells.filter((g) => g && g.text.trim());
      if (!full.length) continue;
      if (heads.some((x) => x.r === r)) continue;
      const num = (c) => (c >= 0 ? cellNumber(cells[c]) ?? (c === at.qty || c === at.qtyDelivered ? timedNumber(cells[c]) : null) : null);
      const label = cells.filter((g, c) => g && g.text.trim() && wordy(g) && !g.date && c !== at.status).map((g) => g.text.trim()).join(' / ');
      const q = num(at.qty) || num(at.qtyDelivered) || num(at.qtyNew);
      const p = num(at.price);
      const lead = full[0].text;
      // "All together | 390 | 11 | 4,290": a total can have a number of units and a price for one, too.
      // "Pupils going | 26" under a list with numbered rows is the number of the names, not one more name.
      const tally = lines.length > 1 && !p && TALLY.test(fold(cells.find((g) => g && g.text.trim() && !cellNumber(g))?.text ?? '')) && full.length <= 3 && cells.some((g) => cellNumber(g)) && !(at.no >= 0 && cells[at.no]?.text.trim() && cellNumber(cells[at.no]) && !cellNumber(full[full.length - 1])) && (at.name >= 0 || at.no < 0 || !cells[at.no]?.text.trim());
      const kind0 = (q && p && !SURE_TOTAL.test(low(label).trim())) ? null : label.split(' / ').map(sumKind).find(Boolean) ?? (tally ? 'total' : null);
      // "Karim Ali | Transport": a person of the transport department is not a row for transport costs.
      const kind = kind0 === 'extra' && at.name >= 0 && looksLikeName(cells[at.name]?.text.trim() ?? '') && !sumKind(cells[at.name].text) ? null : kind0;
      const said = norm(label + ' ' + (cells[at.status]?.text ?? ''));
      const cancelled = full.some((g) => g.strike) || CANCEL.test(said);
      if (!kind && !(q && p) && aboutRow(label)) { about.push({ r, label, at: full[0].id }); continue; }
      if (kind) {
        // The value stands in the amount column, or it is the last number of the row.
        let c = -1;
        for (const k of [kind === 'grand' && at.incl >= 0 ? at.incl : -1, at.amount, at.incl]) if (k >= 0 && num(k)) { c = k; break; }
        if (c < 0) for (let k = cells.length - 1; k >= 0; k--) { const n = num(k); if (n && !n.percent && !(cells[k].text.match(/[\p{L}]/u) && !n.currency)) { c = k; break; } }
        const n = c >= 0 ? num(c) : null;
        const col = cols[c] || {};
        const base = { kind, r, c: c < 0 ? c : c + part * step, label, at: n ? cells[c].id : full[0].id, labelAt: full[0].id, cancelled };
        // "Total | 24" in the column of quantities is not an amount.
        const qc = [at.qtyDelivered, at.qty, at.qtyNew].find((k) => k >= 0 && num(k));
        if (qc !== undefined && !n?.percent) Object.assign(base, { qtyAt: cells[qc].id, qtyCol: qc + part * step });
        // "Total | 100.00 | 5.00 | 105.00": the row gives the sum without VAT and the sum with VAT.
        const more = at.incl >= 0 && at.incl !== c && ['total', 'subtotal'].includes(kind) ? num(at.incl) : null;
        if (more && n && more.value >= n.value) Object.assign(base, { incl: { value: more.value * (cols[at.incl].scale || 1), alts: more.alts?.map((x) => x * (cols[at.incl].scale || 1)), currency: more.currency || cols[at.incl].currency || null, at: cells[at.incl].id } });
        if (n && c === qc) { if (['total', 'subtotal', 'grand'].includes(kind)) sums.push({ ...base, value: null, qty: n.value }); } else if (n) sums.push({ ...base, value: n.value * (col.scale || 1), alts: n.alts?.map((x) => x * (col.scale || 1)), currency: n.currency || col.currency || null, vat: vatIn(label) || (c === at.incl ? 'incl' : null), rate: /(\d+(?:\.\d+)?)\s*%/.exec(norm(label))?.[1] ?? null, qty: num(at.qty)?.value ?? num(at.qtyDelivered)?.value ?? null, formula: cells[c].formula ?? null });
        else if (kind === 'words') sums.push({ ...base, value: null });
        continue;
      }
      const name = at.name >= 0 ? [cells[at.name]?.text.trim(), at.name2 >= 0 ? cells[at.name2]?.text.trim() : ''].filter(Boolean).join(' ') : '';
      const desc = [at.desc, at.name].filter((c) => c >= 0).map((c) => cells[c]?.text.trim()).filter(Boolean)[0] ?? '';
      const val = (c) => { const n = num(c); return n ? { value: n.value * (cols[c]?.scale || 1), alts: n.alts?.map((x) => x * (cols[c]?.scale || 1)), currency: n.currency || cols[c]?.currency || null, at: cells[c].id, percent: n.percent, formula: cells[c].formula ?? null } : null; };
      const line = {
        r, cancelled, ...(OPTIONAL.test(said) ? { optional: true } : {}), desc, code: at.code >= 0 ? cells[at.code]?.text.trim() ?? '' : '', descAt: (cells[at.desc] ?? cells[at.name] ?? full[0])?.id, lead,
        qty: val(at.qty), qtyOld: val(at.qtyOld), qtyNew: val(at.qtyNew), qtyDelta: val(at.qtyDelta), qtyOrdered: val(at.qtyOrdered), qtyDelivered: val(at.qtyDelivered),
        price: val(at.price), factor: val(at.factor), amount: val(at.amount), vat: val(at.vat), incl: val(at.incl), discount: val(at.discount), share: val(at.share),
        name, nameAt: at.name >= 0 ? cells[at.name]?.id : null, pid: at.pid >= 0 ? cells[at.pid]?.text.trim() ?? '' : '', pidAt: at.pid >= 0 ? cells[at.pid]?.id : null,
        cells: full.length,
      };
      if (tiers.length) line.prices = tiers.map((c) => ({ ...val(c), label: cols[c].label })).filter((x) => typeof x.value === 'number');
      if (line.code) { line.codeAt = cells[at.code].id; line.codeLabel = cols[at.code]?.label ?? ''; }
      if (at.serial >= 0 && cells[at.serial]?.text.trim()) { line.serial = cells[at.serial].text.trim(); line.serialAt = cells[at.serial].id; }
      // "Received 20 | Rejected 3": 17 units stay.
      const back = val(at.qtyRejected);
      const came = line.qtyDelivered ?? line.qty;
      if (back?.value > 0 && came && back.value <= came.value && !ACCEPTED.test(low(cols[at.qtyDelivered]?.label ?? ''))) line.kept = { ...came, value: came.value - back.value, back };
      else if (back?.value > 0) line.backed = back;
      if (at.part >= 0) { line.part = val(at.part); line.rest = cells.map((g, c) => (c > at.price && c < at.amount && c !== at.part ? num(c) : null)).filter((n) => n && !n.percent).map((n) => n.value); }
      if (others.length && line.qty) line.qtys = [[at.qty, line.qty], ...others.map((c) => [c, val(c)])].filter(([, v]) => v).map(([c, v]) => ({ ...v, col: c, label: cols[c].label }));
      if (line.qty) { line.qtyLabel = cols[at.qty]?.label ?? ''; line.unit = cells[kindAt('unit')]?.text.trim() || (cellNumber(cells[at.qty]) ? '' : cells[at.qty].text.replace(/[\d.,٠-٩]+/g, '').trim()); }
      if (NO_VAT.test(low(said))) line.noVat = true;
      // Columns with other-language descriptions
      const alt = Object.keys(cols).map(Number).filter((c) => cols[c].kind === 'desc' && c !== at.desc).map((c) => cells[c]?.text.trim()).filter(Boolean);
      if (alt.length) line.alt = alt[0];
      if (full.length === 1 && !line.qty && !line.amount && !line.price && (!name || !looksLikeName(name))) { group = full[0].text.trim(); continue; } // a note or a group title
      if (group) line.group = group;
      line.about = cells.filter((g, c) => g && c !== at.name && c !== at.pid && !cellNumber(g)).map((g) => g.text.trim()).join(' / ').slice(0, 200);
      // "Bank | Dhow Bank, IBAN AE46 ..." under the total, or a line with an account: it says where the money goes. It is no article.
      if (!line.qty && !line.price && !line.amount && !line.incl && !line.vat && !line.share && !line.qtyDelivered && !line.qtyOrdered && !line.qtyNew && !cancelled && at.name < 0 && lines.some((l) => l.qty || l.amount) && (BANKED.test(low(label)) || (UNDER_SUM.test(low(lead).trim()) && sums.some((x) => ['total', 'grand', 'subtotal', 'vat'].includes(x.kind) && x.value !== null)))) { about.push({ r, label, at: full[0].id }); continue; }
      lines.push(line);
    }
    // "Both months | | | 14,400" under rows with a quantity and a price: the row holds the sum of the rows above it.
    const end0 = lines[lines.length - 1];
    if (end0 && lines.length > 2 && !end0.qty && !end0.price && end0.amount && !end0.cancelled && !sums.some((x) => ['total', 'subtotal', 'grand'].includes(x.kind)) && lines.slice(0, -1).every((l) => l.qty && l.price && l.amount)) {
      const all = lines.slice(0, -1).filter((l) => !l.cancelled).reduce((a, l) => a + l.amount.value, 0);
      if (Math.abs(all - end0.amount.value) < 0.011 || WHOLE.test(low(end0.desc || end0.lead))) {
        lines.pop();
        sums.push({ kind: 'total', r: end0.r, c: at.amount, label: end0.desc || end0.lead, at: end0.amount.at, labelAt: end0.descAt, cancelled: false, value: end0.amount.value, alts: end0.amount.alts, currency: end0.amount.currency, vat: null, rate: null, qty: null, formula: end0.amount.formula });
      }
    }
    // The last row has no name, only numbers under the columns: it is the sum of the table.
    const end1 = lines[lines.length - 1];
    if (end1 && lines.length > 2 && !end1.desc && !end1.code && !end1.name && !end1.price && (end1.amount || end1.qty) && !end1.cancelled && !sums.some((x) => ['total', 'subtotal', 'grand'].includes(x.kind)) && lines.slice(0, -1).every((l) => l.desc || l.name)) {
      lines.pop();
      const v = end1.amount;
      const q = end1.qty;
      sums.push({ kind: 'total', r: end1.r, c: v ? at.amount : at.qty, label: 'the last row', at: (v ?? q).at, labelAt: (v ?? q).at, cancelled: false, value: v ? v.value : null, alts: v?.alts, currency: v?.currency ?? null, vat: null, rate: null, qty: q ? q.value : null, formula: v?.formula, ...(q ? { qtyAt: q.at, qtyCol: at.qty } : {}) });
    }
    // "3 | on acceptance (retention) | 5% | 6,400": one of the parts of the price, when all parts make 100%.
    const shareAt = (r) => (at.share >= 0 && t.rows[r]?.[at.share] ? cellNumber(cell(r, at.share)) : null);
    const pctOf = (n) => (n.percent || n.value > 1 ? n.value : n.value * 100);
    const kept = sums.filter((x) => ['retention', 'advance', 'discount', 'extra'].includes(x.kind) && x.value !== null && !x.cancelled && shareAt(x.r));
    if (kept.length && lines.some((l) => l.share && l.amount) && Math.abs(lines.filter((l) => l.share && !l.cancelled).reduce((a, l) => a + pctOf(l.share), 0) + kept.reduce((a, x) => a + pctOf(shareAt(x.r)), 0) - 100) < 0.05) {
      for (const x of kept) {
        const n = shareAt(x.r);
        sums.splice(sums.indexOf(x), 1);
        lines.push({ r: x.r, cancelled: false, desc: x.label, code: '', descAt: x.labelAt, lead: x.label, qty: null, price: null, amount: { value: x.value, alts: x.alts, currency: x.currency, at: x.at, percent: false, formula: x.formula }, share: { value: n.value, percent: n.percent, at: cell(x.r, at.share).id, currency: null, formula: null }, name: '', nameAt: null, pid: '', pidAt: null, cells: 3, about: '' });
      }
      lines.sort((a, b) => a.r - b.r);
    }
    // "Total net", then "Boat hire | 450", then "Taxable value": a charge that is added to the sum of the goods.
    const base0 = sums.find((x) => ['subtotal', 'total'].includes(x.kind) && x.value > 0 && !x.cancelled);
    const goods0 = base0 ? lines.filter((l) => l.r < base0.r && !l.cancelled && !l.optional) : [];
    if (goods0.length > 1 && goods0.every((l) => l.amount && (l.qty || l.price)) && Math.abs(goods0.reduce((a, l) => a + l.amount.value, 0) - base0.value) < 0.011 * goods0.length) {
      const after0 = lines.filter((l) => l.r > base0.r && !l.cancelled && !l.optional);
      if (after0.length && after0.length <= 4 && after0.every((l) => l.amount && !l.amount.percent && !l.qty && !l.price && sums.some((x) => x.r > l.r && ['subtotal', 'total', 'grand'].includes(x.kind) && x.value !== null))) for (const l of after0) {
        lines.splice(lines.indexOf(l), 1);
        sums.push({ kind: 'extra', r: l.r, c: at.amount, label: l.desc || l.lead, at: l.amount.at, labelAt: l.descAt, cancelled: false, value: l.amount.value, alts: l.amount.alts, currency: l.amount.currency, vat: null, rate: null, qty: null, formula: l.amount.formula });
        sums.sort((a, b) => a.r - b.r);
      }
    }
    // "Parcel charges | 247 | | 3,980" under rows with a price: the sum of the rows above, whatever it is called.
    // "Fuel surcharge 6% | | | 238.80" under it: a charge on that sum.
    if (at.amount >= 0 && (at.price >= 0 || at.qty >= 0)) {
      let from = -1;
      for (const l of lines.slice()) {
        if (l.cancelled || l.optional || l.price || !l.amount || l.amount.percent || l.group) continue;
        const up = lines.filter((x) => x.r > from && x.r < l.r && !x.cancelled && !x.optional);
        const worthUp = up.reduce((a, x) => a + (x.amount?.value ?? NaN), 0);
        const units = up.reduce((a, x) => a + (x.qty?.value ?? NaN), 0);
        const make = (kind, more = {}) => { lines.splice(lines.indexOf(l), 1); sums.push({ kind, r: l.r, c: at.amount, label: l.desc || l.lead, at: l.amount.at, labelAt: l.descAt, cancelled: false, value: l.amount.value, alts: l.amount.alts, currency: l.amount.currency, vat: null, rate: null, qty: l.qty?.value ?? null, formula: l.amount.formula, ...more }); };
        if (up.length > 1 && up.every((x) => x.qty || x.price) && Math.abs(worthUp - l.amount.value) < 0.011 && (!l.qty || Math.abs(units - l.qty.value) < 0.011) && (sums.some((x) => x.r > l.r && ['total', 'subtotal', 'grand', 'vat'].includes(x.kind) && x.value !== null) || lines.some((x) => x.r > l.r))) { make('subtotal', l.qty ? { qtyAt: l.qty.at, qtyCol: at.qty } : {}); continue; }
        const rate = /(\d+(?:\.\d+)?)\s?[%٪]/.exec(low(l.desc || l.lead))?.[1];
        const bases = [worthUp, ...sums.filter((x) => x.r < l.r && x.value > 0 && ['subtotal', 'total'].includes(x.kind)).map((x) => x.value)].filter(Number.isFinite);
        if (rate && !l.qty && bases.some((b) => Math.abs((b * Number(rate)) / 100 - l.amount.value) < 0.51)) make('extra', { rate });
      }
      sums.sort((a, b) => a.r - b.r);
    }
    // "Per year | 48,400", then "per quarter | 12,100" and "per month, for information": parts of the sum above, not goods
    const top0 = [...sums].reverse().find((x) => ['subtotal', 'total', 'grand'].includes(x.kind) && x.value > 0 && !x.cancelled);
    const PERIOD = [[/\b(?:per|each|every|a) (?:half-?year|six months)\b|half-?yearly|نصف سنوي/, 2], [/\bquarter(?:ly)?\b|ربع سنوي|(?:لكل|كل|في) ربع/, 4], [/\bmonth(?:ly)?\b|شهري\S*|(?:لكل|كل|في) شهر/, 12], [/\bweek(?:ly)?\b|اسبوعي\S*/, 52]];
    if (top0) for (const l of lines.filter((x) => x.r > top0.r && x.amount && !x.qty && !x.price)) {
      const p0 = PERIOD.find(([re]) => re.test(low(l.desc || l.lead)));
      if (p0 && Math.abs(top0.value / p0[1] - l.amount.value) < 0.011) lines.splice(lines.indexOf(l), 1);
    }
    // What stands under the VAT row: "Port fees at cost, without VAT" is a cost of its own, "Net price" is the last sum.
    const tax = sums.find((x) => x.kind === 'vat' && x.value !== null && !x.cancelled);
    if (tax) for (const x of sums.filter((y) => y.kind === 'subtotal' && y.value !== null && y.r > tax.r)) {
      const next = sums.some((y) => y.r > x.r && ['total', 'grand'].includes(y.kind) && y.value !== null);
      const own = low(x.label).replace(/[^\p{L} ]/gu, ' ').split(/\s+/).filter((w) => w.length > 2 && !/^(?:sub|total|subtotal|net|amount|price|value|sum|without|before|excluding|excl|vat|tax|the|بدون|دون|قبل|ضريبه|الضريبه|المجموع|الصافي|صافي|الاجمالي|المبلغ|القيمه)$/.test(w));
      if (next && own.length > 1 && vatIn(x.label) === 'excl') {
        sums.splice(sums.indexOf(x), 1);
        lines.push({ r: x.r, cancelled: x.cancelled, desc: x.label.split(' / ')[0], code: '', descAt: x.labelAt, lead: x.label, qty: null, price: null, amount: { value: x.value, alts: x.alts, currency: x.currency, at: x.at, percent: false, formula: x.formula }, name: '', nameAt: null, pid: '', pidAt: null, cells: 2, about: '', noVat: true });
      } else if (vatIn(x.label) !== 'excl' && !lines.some((l) => l.r > x.r)) x.kind = 'total';
    }
    // "Subtotal A", "Total for the ground floor": the total of a group, when more goods and another total come after it.
    const ends = sums.filter((x) => ['subtotal', 'total', 'grand'].includes(x.kind) && x.value !== null);
    const worth = (from, to) => lines.filter((l) => l.r > from && l.r < to && l.amount && !l.cancelled && !l.optional).reduce((a, l) => a + l.amount.value, 0);
    let last = h.r;
    ends.forEach((x, i) => {
      const next = ends[i + 1];
      if (!next || x.kind === 'grand') return;
      // The one tax row follows at once: this is the sum that is taxed, and the rows under the tax are costs of their own.
      if (tax && tax.r > x.r && sums.filter((y) => y.kind === 'vat' && y.value !== null).length === 1 && !lines.some((l) => l.r > x.r && l.r < tax.r) && last === h.r) return;
      const rowsBelow = lines.some((l) => l.r > x.r && l.amount && !l.cancelled && !l.optional && l.r < ends[ends.length - 1].r);
      const mine = worth(last, x.r);
      const all = worth(h.r, x.r);
      const closes = last > h.r && mine > 0 && Math.abs(all - x.value) > 0.011 && (Math.abs(mine - x.value) < 0.011 || !sums.some((y) => y.kind === 'vat' && y.r > x.r && y.r < next.r));
      if (rowsBelow || closes) { x.group = true; x.was = x.kind; x.kind = 'subtotal'; last = x.r; }
    });
    let kind = 'other';
    const has = (k) => at[k] >= 0;
    const names = lines.filter((l) => l.name);
    // A list of people can have hours, a rate and an amount for each person. It stays a list of people.
    const persons = has('name') && names.length > 0 && names.filter((l) => personCell(l.name) || (/[,،\n]|\sand\s/.test(l.name) && l.name.split(/[,،\n]|\sand\s/).every((x) => looksLikeName(x.trim())))).length >= names.length * 0.5;
    const ofPeople = persons && (has('pid') || (/student|employee|participant|full|first|family|surname|passport|staff|trainee|attendee|candidate|delegate|passenger|الطالب|الموظف|المشارك|المتدرب|الكامل|الثلاثي|الرباعي/.test(low(cols[at.name].label)) || personHeading(cols[at.name].label) === 2) || (t.rows[h.r] ?? []).some((_, c) => /\bhours?\b|\bdays?\b|\bnights?\b|\bposition\b|job|\brole\b|nationality|\bgroup\b|ساعات|الايام|الوظيفه|الجنسيه/.test(low(text(h.r, c)))));
    if (has('approver') && (has('amount') || has('desc')) && !has('qty')) kind = 'rules';
    else if (ofPeople && !has('qtyDelivered') && !has('qtyOrdered')) kind = 'people';
    else if ((has('desc') || has('code')) && (has('qty') || has('price') || has('amount') || has('qtyDelivered') || has('qtyNew') || has('qtyDelta'))) kind = 'items';
    else if (persons && !has('price') && !has('qty') && !has('qtyDelivered') && !has('qtyOrdered') && !has('qtyNew')) kind = 'people';
    else if (has('name') && (has('qty') || has('price') || has('qtyDelivered') || has('qtyOrdered') || has('qtyNew'))) { kind = 'items'; }
    // "Cheque | Date | Amount" with a total: a plan of payments can be added up.
    if (kind === 'other' && has('amount') && lines.filter((l) => l.amount).length > 1 && sums.some((x) => ['total', 'grand', 'subtotal'].includes(x.kind) && x.value !== null) && !has('approver')) kind = 'items';
    // "Supplier | Quote | Net AED": each row is an offer, not a thing that is bought.
    if (kind === 'items' && !has('qty') && !has('price') && at.desc >= 0 && sums.every((x) => x.kind === 'extra') && /^(?:(?:name of )?(?:the )?(?:suppliers?|vendors?|bidders?|firms?|compan(?:y|ies)|contractors?|offers? (?:from|of))(?: name)?|(?:اسم )?(?:ال)?(?:مورد|شركه|مقاول|عارض|موردون|شركات))$/.test(fold(cols[at.desc]?.label ?? (h.r >= 0 ? text(h.r, at.desc) : '')))) kind = 'other';
    return { table: t.id, kind, head: h.r, cols, at, lines, sums, about };
  }

  return { sections, headRows: heads.map((h) => h.r) };
}

// Label and value pairs: "Invoice No. | INV-1", rows of a two-column form, cells above a goods table.
export function labelPairs(doc, t, skipRows) {
  const out = [];
  for (let r = 0; r < t.rows.length; r++) {
    if (skipRows.has(r)) continue;
    const cells = t.rows[r].filter(Boolean).map((id) => passageOf(doc, id)).filter((g) => g && g.text.trim() && !g.merged);
    for (let i = 0; i + 1 < cells.length; i++) {
      const a = cells[i];
      const b = cells[i + 1];
      const la = a.text.trim();
      if (la.length > 60 || cellNumber(a) || a.date || /[.;]\s/.test(la.replace(/\b(?:no|nos|ref|reg|tel|dept|co)\.\s/gi, ' ')) || la.split('\n').length > 2) continue;
      out.push({ label: la.replace(/\s*:\s*$/, ''), labelAt: a.id, at: b.id, r });
      i++;
    }
  }
  return out;
}

// The place of a table row for a person: "table 1, row 4" or "sheet "Prices", row 6".
export function rowLabel(t, r) {
  return t.sheet ? `sheet "${t.sheet}", row ${t.rowNo[r]}` : `table ${t.id.replace(/^.*t/, '')}, row ${t.rowNo ? t.rowNo[r] : r + 1}`;
}
