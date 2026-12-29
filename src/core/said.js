// What letters, minutes, requests and approvals say about the terms of the deal: "We deliver by 22 August", "the guarantee is 10%".
// The same words are read in the contract, and the last agreed word must be the one in the contract.

import { evidence, totalsOf, vatRate } from './facts.js';
import { low } from './normal.js';
import { passageOf } from './read.js';
import { STATUS as S, titleOf, codeKey, ev, sayTerm, ratesIn, partPrice } from './checks.js';
import { sentences, agreed, isFirm } from './changes.js';
import { countsAt } from './counts.js';
import { orgKey } from './names.js';
import { firmsIn, firmKey } from './offers.js';
import { dayDiff, sayDate } from './dates.js';
import { list, sayMoney, sayNumber } from './say.js';

export const SAID = {
  probation: 'probation period', leave: 'paid leave in a year', delivery: 'delivery date', start: 'start date', end: 'end date', warranty: 'warranty', payment_days: 'payment term', notice: 'notice period', delivery_days: 'delivery period',
  contract_term: 'term of the contract', guarantee: 'guarantee', prepayment: 'advance payment', retention: 'retention', penalty: 'penalty for a delay', completion: 'time for the work', secrecy: 'time of secrecy', payback: 'time until the money comes back', fine: 'sum of the penalty', commission: 'commission', royalty: 'royalty', interest: 'interest', service: 'service charge', management: 'management fee', units: 'number of units',
};
const COMES = /\breceiv(?:e|es|ing)\b|\bbrings?\b|\bhands? over\b|(?:ي|ت|ن)حضر (?=\p{L})|\breach(?:es)?\b|(?:ي|ت|ن)ستلم|استلام|deliver|arriv|\bsuppl(?:y|ies)\b|warehouse|hand(?:ed)? ?over|\bship(?:ped|s)?\b|dispatch|تسليم|توريد|(?:ن|ي|ت)سلم|(?:ن|ي|ت)ورد|(?:ت|ي)صل|وصول/u;
const THE_DEAL = /contract|agreement|\blease|\bworks?\b|services?\b|\bproject\b|\brent\b|\bjob\b|\blicen[cs]es?\b|(?:ال)?(?:عقد|اتفاقيه|اعمال|عمل|خدمه|خدمات|ايجار|مشروع|تنفيذ)/;
const NOT_ALL = /\b(?:first|second|third|fourth|partial|part|sample|samples|test|trial|proof|draft|drawings?|remaining|rest|batch|documents?|invoice|reply|answer|spare)\b|الاولي|الثانيه|الثالثه|جزء|جزيي|عينه|عينات|تجريبي|الباقي|المتبقي|المستندات|مسوده|الرد/;
const PART_PAY = /\b(?:first|second|third|fourth|partial|part|remaining|rest|balance)\b|الاولي|الثانيه|الثالثه|جزء|الباقي|المتبقي/;
// "cost AED 580 per pupil, now it is AED 620": the first number is the old one
export const NOW_AFTER = /^[^.;؛\n]{0,40}?(?:[,،;]| and| but)\s*(?:and |but )?(?:it is now|now|today|this (?:year|time|season)|والان|الان|اليوم|هذا العام)(?!\p{L})[^.;؛\n]{0,40}?\d/u;
export const BEFORE_OLD = /(?:instead of|rather than|\bnot|\bwas|\bwere|had been|previously|formerly|until now|earlier|\bold(?: \w+)?(?: is| was)?|\b(?:old|former|previous) \w+ had (?:an? )?(?:\w+ ){0,3}?(?:of|for)|\bfirst (?:offer|proposal|draft)[^.\d]{0,30}|\blast (?:year|time|season|summer|winter|spring|autumn|month)\b[^.;,:]{0,50}|(?:العام|السنه|الموسم|الشهر) (?:الماضي|السابق)ه?[^.;,،:]{0,40}|بدلا من|بدل|عوضا عن|وليس|(?:^|\s)(?:لا|كان|كانت)|سابقا)\s*(?:only )?(?:on |by |the |a |an |of |for |within |after |يوم |في |عن |خلال )*$/;
// "The course starts on ...", "We start on ..."
const BEGINS = /\b(?:we|you|(?:the )?(?:course|training|lessons?|classes|rental|hire|maintenance|support|subscription|coverage|policy|campaign|tenancy|cleaning|catering|transport|duty)) (?:will |shall |can )?(?:start|begin|end)s?\b|(?:يبدا|تبدا|نبدا|بدايه|بدء|ينتهي|تنتهي)\S* (?:ال)?(?:دوره|تدريب|دروس|صيانه|دعم|اشتراك|حمله|تنظيف|نقل|تامين)/;
const MOVES = /mov|chang|postpon|exten|shift|reschedul|bring|brought|increas|reduc|\bcut\b|rais|lower|\bgoes\b|\bgo\b|تاجيل|يوجل|نوجل|نقل|تغيير|تتغير|يتغير|تمديد|يمدد|تعديل|يعدل|تعدل|زياده|يزيد|رفع|يرفع|تخفيض|يخفض|خفض|تقديم/;
const PAST = /\b(?:was|were|had been|has been|have been|already)\b[^.]{0,20}\b(?:delivered|received|sent|paid|supplied)\b|(?<!\b(?:are|is|be|being) )\bdelivered on\b|(?<!\b(?:are|is|be|being) )\breceived on\b|(?:^|\s)(?:تم|تمت|سبق)(?:\s|$)/;
const IF = /^\s*(?:\d+[.)]\s*)?(?:but |and |و)?(?:if|unless|in case|should you|اذا|لو|في حال)(?!\p{L})/u;
export const QUESTION = /\?\s*$|؟\s*$|^\s*(?:hello|hi|dear)?[^.]{0,30}\b(?:can|could|would|will) (?:you|we|it)\b[^.]*\?|\bis it possible\b|\bwe (?:(?:also|really|kindly) )?(?:would (?:(?:also|really|much|very much) )?(?:like|prefer)|ask|propose|suggest|hope|want|request)\b|\bplease (?:consider|check|tell|say)\b|(?:^|\s)(?:هل|نقترح|نامل|نود|نطلب|نرجو(?! (?:ال)?(?:دفع|سداد|تحويل|تسليم|التزام)))(?:\s|$)/;
const YES = /(?:^|\n|[.,!]\s*)\s*(?:yes|ok|okay|sure|fine|of course|agreed|نعم|حسنا|تمام|بالتاكيد)(?!\p{L})|\byes[,.]/u;
const ABOUT_ME = /\bmy (?:(?:current|old|present|last) )?(?:notice|contract|job|employer)(?: period)? (?:here|there|now)\b|\bmy (?:current|old|present|last) (?:job|employer|contract|notice|company)|\b(?:i|my)\b[^.]{0,40}\b(?:leave|holiday|travel|flight|fly|return|back|arrive|trip)|سفري|عودتي|اجازتي|رحلتي/;

// "The contract runs for 12 months, from 1 May 2027 to 30 April 2028": the first day and the last day of the deal
const SPAN_OF = /\b(?:contract|agreement|lease|tenancy|term|period|rent(?:al|ed)?|hire[ds]?|services?|licen[cs]e|subscription|cover(?:age)?|engage\w*|employ\w*|cooperation|partnership|runs?|lasts?|valid|in force|work(?:s|ing)?)\b|(?:ال)?(?:عقد|اتفاقيه|ايجار|مده|فتره|خدمه|خدمات|اشتراك|تعاقد|تغطيه|عمل)|يسري|تسري|يستمر|مدته|مدتها/;
const NOT_SPAN = /\b(?:first|second|third|phase|stage|holiday|break|closed|exam|trial|probation|discount|visit|part)\b|offer|quotation|\bprice\b|المرحله|عطله|اجازه|تجربه|خصم|عرض السعر/;
// Things that have a first and a last day of their own
const CLOSED = /\b(?:closed|close[sd]?|not work|no (?:work|visits?|lessons?|classes|training|service)|does not|do not|except|break|pause[ds]?|without)\b|مغلق|تغلق|يغلق|توقف|يتوقف|تتوقف|لا (?:ي|ت)عمل|باستثناء|عدا/;
// "the last meeting is on 28 September", "the first lesson": one day of the work, not its start
const ONE_DAY = /\b(?:last|final|second|third|next|first)\s+(?!day\b)(?:\w+\s+)?(?:is |takes place |will be )?(?:on )?$|(?:^|\s)و?(?:اخر|ثاني|ثالث|اول)\s+(?!يوم)\p{L}+[^.،؛]{0,20}$/u;
// "Start date: 5 April 2027", "The first day is 5 April", "Our team will be on site from 5 April"
const START_IS = /^\s*(?:\d+[.)]\s*)?(?:the )?(?:start(?:ing)?|beginning|commencement)(?: date| day)?(?: of (?:the )?(?:works?|contract|agreement|services?|course|project|rental|lease))?\s*[:：]\s*$|\bfirst (?:working )?day(?: of (?:the )?(?:works?|contract|agreement|services?|course|project|rental|lease))? (?:is|will be)\s*(?:on )?$|\b(?:team|crew|staff|people|technicians?|guards?|cleaners?|workers?|we) (?:will |shall |can )?(?:be |are |come |works? )?(?:on site|there|at work|with you|in the building|here|at your \w+)?\s*(?:from|as of|starting(?: on)?)\s*$|^\s*(?:\d+[.)]\s*)?(?:ال)?(?:تاريخ |يوم )?(?:ال)?(?:بدايه|بدء|مباشره)(?: (?:ال)?(?:عمل|اعمال|عقد|خدمه|دوره|مشروع|ايجار|تنفيذ))?\s*[:：]\s*$|(?:^|\s)(?:و)?(?:ال)?يوم (?:ال)?اول (?:ل?ل?(?:عمل|دوره|عقد) )?(?:هو )?$|(?:فريقنا|عمالنا|فنيونا|حراسنا)[^.؛،\d]{0,30}(?:من|ابتداء من|اعتبارا من)\s*$|(?:^|\s)(?:و)?(?:س)?(?:نبدا|نباشر|(?:ي|ت)باشر)[^.؛،\d]{0,40}(?:في|يوم|من|بتاريخ)\s*$/;
const END_IS = /^\s*(?:\d+[.)]\s*)?(?:the )?(?:end(?:ing)?|expiry|completion)(?: date| day)?(?: of (?:the )?(?:works?|contract|agreement|services?|course|project|rental|lease))?\s*[:：]\s*$|\b(?:last|final) (?:working )?day(?: of (?:the )?(?:works?|contract|agreement|services?|course|project|rental|lease))? (?:is|will be)\s*(?:on )?$|\b(?:contract|agreement|lease|course|rental|services?|project|work|subscription|licen[cs]e) (?:will |shall )?(?:runs?|lasts?|continues?|goes on|is valid|stays in force|is in force)[^.;,\d]{0,20}\b(?:until|till|to)\s*$|^\s*(?:\d+[.)]\s*)?(?:ال)?(?:تاريخ |يوم )?(?:ال)?(?:نهايه|انتهاء)(?: (?:ال)?(?:عمل|اعمال|عقد|خدمه|دوره|مشروع|ايجار|تنفيذ))?\s*[:：]\s*$|(?:^|\s)اخر يوم (?:في |من |ل)?(?:ال)?(?:عمل|عقد|دوره|ايجار|خدمه)?\s*(?:هو )?$|(?:ي|ت)(?:ستمر|سري|متد) (?:ال)?(?:عقد|دوره|خدمه|ايجار|اتفاق\S*|اشتراك)[^.؛،\d]{0,20}(?:حتي|لغايه|الي)\s*$/;
// "The chairs must be in the hall on 14 May"
const FINISH_BY = /\b(?:finish(?:ed)?|complet(?:e|ed)|done|over|end(?:ed)?)\b[^.;\d]{0,30}\b(?:by|before|not later than|no later than|on or before)\s*(?:the )?$|(?:ي|ت)(?:نتهي|كتمل|نجز)[^.؛\d]{0,40}(?:قبل|اقصاه|اقصي)\s*(?:يوم )?$/;
const MUST_BY = /\b(?:must|have to|has to|need to) be (?:in|at|on|here|there|with|ready)\b[^.;\d]{0,40}\b(?:by|before|until)\s*(?:the )?$|(?:يجب|ينبغي|لا بد) ان (?:ي|ت)كون[^.؛\d]{0,50}(?:قبل|اقصاه|حتي)\s*(?:يوم )?$/;
const MUST_BE = /\b(?:must|have to|has to|should|will|need to|shall) be (?:in|at|on|here|there|with|ready)\b[^.;\d]{0,40}\bon\s*(?:\w+day )?(?:the )?$|(?:يجب|ينبغي|لا بد) ان (?:ي|ت)كون[^.؛\d]{0,50}(?:يوم|في|بتاريخ)\s*$/;
const PEOPLE_BE = /(?:فريق|عمال|حراس|موظف|ضيوف|مدرب|فني)\S*[^.؛]{0,30}$|\b(?:team|crew|staff|guests?|guards?|people|workers?|technicians?|drivers?|teachers?|you|we|they|he|she)\b(?: \w+){0,3} (?:must|have to|has to|should|will|need to|shall) be /;
const OTHER_START = /\b(?:school|academic|financial|fiscal|calendar|semester|term time|season|holiday|ramadan|eid|summer|winter|meeting|exam\w*|exhibition|probation|trial|warrant\w*|guarantee|payments?|notice|discount|sale|offer|penalt\w*|interest|old|current|previous|existing|last|other|next year|phase|stage|day|shift|lesson|working hours|show|registration)\b|مدرس|دراسي|مالي|فصل|موسم|عطله|رمضان|العيد|اجتماع|امتحان|معرض|تجرب|ضمان|كفاله|دفع|اشعار|خصم|عرض|غرامه|القديم|الحالي|السابق|مرحله|الدوام|التسجيل/;
const STARTS = /\b(?:starts?|begins?|commences?|will (?:start|begin)|to (?:start|begin)|takes? over|first day)\b|(?:^|\s)و?(?:س)?(?:يبدا|تبدا|نبدا|يباشر|تباشر|بدء|بدايه|مباشره)/;
// "The contract with Old Town Cleaners ends on 31 March": is it a firm that has no part in this deal?
const WITH = /\b(?:contract|agreement|lease|deal|order|subscription|policy)s?\s+with\s+((?:[A-Z][\p{L}&'-]*\s*){1,6})/u;
const WITH_AR = /(?:عقد|اتفاقيه)\S*(?: \S+){0,2} مع ((?:\S+ ?){1,4})/;
const orgWords = (n) => orgKey(n).split(' ').filter((w) => w.length > 2);
export function otherFirm(doc, deal, text) {
  if (!deal?.parties?.length) return false;
  const own = new Set(deal.parties.flatMap((p) => orgWords(p.name)));
  if (!own.size) return false;
  const m = WITH.exec(text) ?? WITH_AR.exec(low(text));
  if (m) { const w = orgWords(m[1]).filter((x) => !/^(?:the|this|our|your|with|contract|supplier|contractor|buyer|client|company|شركه|موسسه)$/.test(x)); if (w.length && !w.some((x) => own.has(x))) return true; }
  if (/\b(?:old|current|previous|existing|former|last year'?s?|present) (?:\p{L}+ )?(?:contract|agreement|lease|supplier|provider|contractor|company)\b|(?:عقد|عقدنا|العقد|الاتفاقيه|المورد|الشركه) (?:ال)?(?:قديم|حالي|سابق)\S*/u.test(low(text))) return true;
  // "Desert Bloom offers only three gardeners": one of the firms whose prices stand side by side in this paper
  for (const g of doc.passages) {
    const l = [...g.text.matchAll(/((?:\p{Lu}[\p{L}&'’-]+\s+){1,4})(?:LLC\s*|FZE\s*)?[:,(-]?\s*(?:AED|USD|EUR|SAR|Dhs)\s*\d/gu)].map((x) => x[1].trim());
    if (l.length < 2 || !l.some((n) => orgWords(n).some((w) => own.has(w)))) continue;
    const here = (n) => text.includes(n);
    if (l.some((n) => here(n) && !orgWords(n).some((w) => own.has(w))) && !l.some((n) => here(n) && orgWords(n).some((w) => own.has(w)))) return true;
  }
  // "Hot Cup is cheaper, but its guarantee is only 12 months": a firm from another row of the table with the offers
  for (const t of doc.tables ?? []) {
    const l = t.rows.slice(1).map((r) => (r[0] ? passageOf(doc, r[0]).text.trim() : '')).filter((x) => /\b(?:LLC|L\.L\.C|FZE|FZCO|Ltd|Inc|Trading|Services|Group)\b|ذ\s?\.\s?م|شركة|مؤسسة/.test(x));
    const ours = (n) => orgWords(n).some((w) => own.has(w) && !/^(?:trading|general|services?|group|contracting|company|تجاره|للتجاره|خدمات|للخدمات|مقاولات|للمقاولات|شركه|موسسه)$/.test(w));
    if (l.length < 2 || !l.some(ours)) continue;
    const here = l.filter((n) => text.includes(n.split(/\s+/).slice(0, 2).join(' ')));
    if (here.length && !here.some(ours)) return true;
  }
  // A letter to another firm: "We end our contract with you.
  const to = doc.type === 'letter' && doc.passages.slice(0, 12).map((g) => /^\s*(?:to|الي)\s*[:：]\s*(.{4,80})$/im.exec(g.text)?.[1]).find(Boolean);
  if (to && /\b(?:with you|your (?:contract|work|company|last day))\b|معكم|عقدكم|عملكم/.test(low(doc.passages.map((g) => g.text).join('\n')))) { const w = orgWords(to); if (w.length >= 2 && !w.some((x) => own.has(x))) return true; }
  return false;
}
// The firm of the deal, or its people, as the one who starts: "Brightstep starts on 1 April"
const dealStarts = (t, deal, pos) => { const near = t.slice(0, pos); if (!STARTS.test(near) || OTHER_START.test(near)) return false; const own = (deal?.parties ?? []).flatMap((p) => orgWords(p.name)); return own.some((w) => ` ${orgKey(near)} `.includes(` ${w} `)) || /\b(?:supplier|contractor|company|provider|vendor|landlord|tenant|consultant|agency|team|crew|staff|guards?|cleaners?|teachers?|trainers?|drivers?|employees?|workers?|technicians?|nurses?|they|he|she|cleaning|catering|security|guarding|teaching|maintenance|translation|delivery of the service|broadcast\w*)\b|(?:ال)?(?:مورد|مقاول|شركه|مزود|مستشار|فريق|عمال|حراس|مدرس\S*|معلم\S*|مدرب\S*|سائق\S*|موظف\S*|تنظيف|حراسه|صيانه|بث|تقديم)(?!\p{L})/u.test(near); };

const days = (f) => (f.unit === 'year' ? ['month', f.value * 12] : f.unit === 'week' ? ['day', f.value * 7] : [f.unit, f.value]);
const keyOf = (f) => (f.type === 'date' ? f.iso : f.type === 'money' ? `${f.value}${f.per ?? ''}` : f.type === 'percent' ? `${f.value}%` : f.type === 'count' ? String(f.value) : `${days(f).join(' ')}${f.working ? ' working' : ''}`);
export const saySaid = (f) => (f.type === 'date' ? sayDate(f.iso) : f.type === 'money' ? sayMoney(f.value, f.currency) : f.type === 'count' ? sayNumber(f.value) : sayTerm(f));
const alike = (a, b) => {
  if (keyOf(a) === keyOf(b) || (a.rateUnit && b.rateUnit && a.value === b.value && (!a.per || !b.per))) return true;
  if (a.type !== 'duration' || b.type !== 'duration') return false;
  const [x, y] = [days(a), days(b)];
  return x[0] !== y[0] && ['day', 'month'].includes(x[0]) && ['day', 'month'].includes(y[0]) && !!a.working === !!b.working && (x[0] === 'month' ? x[1] * 30 === y[1] : y[1] * 30 === x[1]);
};

// "paid only for goods that arrive by 31 May", "it must be with us not later than 31 May": the last day that this paper allows
const LAST_IN = /\b(?:pays?|paid|payment|grant|refund|money|sponsor|fund|cover)\b[^.;]{0,60}\b(?:only|when|if|once|provided|as long as|for)\b|\b(?:only|provided|on condition)\b|(?:ن|ت|ي)(?:دفع|سدد|مول|صرف)|(?:اذا|بشرط|شريطه|فقط)/;
const comesBy = (t, pos) => { const near = t.slice(Math.max(0, pos - 60), pos); return /(?:\breceiv\w*|\barriv\w*|\bdeliver\w*|\breach\w*|\bget it|(?:ي|ت|ن)?(?:ا)?ستلم\p{L}*|(?:ت|ي)?صل\p{L}*|وصل\p{L}*|(?:ي|ت)سلم|سلمت?|تسليم\p{L}*)(?!\p{L})/u.test(near) && /(?:\bby|\bbefore|\bnot later than|\bno later than|\buntil|\bup to|\bon or before|قبل|حتي|اقصاه|لا يتجاوز)\s*(?:the |يوم |تاريخ |نهايه )*$/.test(near); };

const RETAINED = /retention|retain|deposit|\bbond\b|guarantee|محتجز|تامين|ضمان|كفاله/;
const FOR_TERM = /\b(?:subscription|lease|licen[cs]e|contract|agreement|rent(?:al|ing)?|hire|tenancy|policy|membership)\b[^.;]{0,90}\b(?:for|of|runs for|lasts)\s*(?:a (?:term|period) of\s*)?$|(?:عقد|ايجار|استيجار|اشتراك|اتفاقيه|استئجار)(?!\p{L})[^.;]{0,90}(?:لمده|مدته|مدتها)\s*$/u;
const PERCENTS = [['commission', /\bcommission\b|\bbrokerage\b|عموله/], ['royalty', /\broyalt/], ['interest', /\binterest\b|(?:^|\s)(?:ال)?فايده/], ['service', /\bservice charge\b|رسوم (?:ال)?خدمه/], ['management', /\bmanagement fee\b|رسوم (?:ال)?اداره/]];
// Which term of the deal does this value belong to?
function topic(f, t, pos, whole, deal = null, own = false) {
  if (f.type === 'money') return 'fine';
  const near = t.slice(0, pos);
  if (f.type === 'date') {
    if (f.partial || f.ambiguous) return null;
    if (['due', 'valid', 'issue', 'signed'].includes(f.role)) return null;
    // "Mr Adam starts his new job on 1 June", "We received your message of 27 February"
    if (/\b(?:his|her|their|my) (?:new |first )?(?:job|work|position|post)\b|(?:عمله|عملها|وظيفته|وظيفتها) (?:ال)?جديد|\breceived (?:your|the|our|an?) (?:\w+ )?(?:message|letter|e-?mail|mail|offer|call|request|order|payment|invoice|question|documents?|signed)\b/.test(t)) return null;
    // "We pay when the school receives it by 31 May": a last day, see limitsSaid.
    if (LAST_IN.test(t) && comesBy(t, pos)) return null;
    // "brings 85 lunches every school day from 1 February to 24 June": a time of many deliveries, not the day of one
    if (/\b(?:every|each) (?:\w+ ){0,2}?(?:day|morning|evening|week|month)\b|\bdaily\b|(?<!\p{L})كل (?:يوم|اسبوع|شهر|صباح)(?!\p{L})/u.test(t)) return ['start', 'end'].includes(f.role) ? f.role : null;
    if (f.role === 'delivery' || (COMES.test(t) && !/pay|invoice|visit|meet|دفع|فاتوره|زياره|اجتماع/.test(t) && (!f.role || MOVES.test(t)))) return COMES.test(t) || f.role === 'delivery' ? 'delivery' : null;
    if (f.span && own && SPAN_OF.test(near.slice(-110)) && !NOT_SPAN.test(near.slice(-110))) return f.role;
    if (f.span && !own && THE_DEAL.test(near) && !NOT_SPAN.test(near)) return f.role;
    if (START_IS.test(near) && !OTHER_START.test(near.replace(/\b(?:first|last|working) (?:working )?day\b/g, ' '))) return 'start';
    if (END_IS.test(near) && !NOT_SPAN.test(near)) return 'end';
    if (MUST_BE.test(near) && !PEOPLE_BE.test(near) && !/\b(?:payment|invoice|answer|offer|money|work|report|finished)\b/.test(near)) return 'delivery';
    if (ONE_DAY.test(near)) return null;
    if (f.role === 'start' && !own && dealStarts(t, deal, pos)) return 'start';
    // "from 1 April 2027 for one year": the time of the whole deal
    if (f.role === 'start' && !own && !OTHER_START.test(near) && /(?:\bfrom|(?:^|\s)من)\s*(?:the |يوم |تاريخ )?$/.test(near) && /^\s*[,،]?\s*(?:for (?:a (?:period|term) of )?(?:\w+ ){0,3}(?:years?|months?)\b|(?:و?لمده|مده) (?:\S+ ){0,2}(?:سنه|سنتين|سنوات|عام|عامين|شهر\S*|اشهر|شهور)(?!\p{L}))/u.test(t.slice(pos + (f.e - f.s)))) return 'start';
    // "the position of gardener from 1 April 2027 for two years"
    if (f.role === 'start' && /\bposition\b|\bjob (?:of|as)\b|\bworks? as an?\b|\bemploy (?:you|him|her)\b|(?:^|\s)(?:ال)?وظيفه/.test(near) && /(?:\bfrom|\bas of|\bstarting(?: on)?|(?:^|\s)(?:من|ابتداء من|اعتبارا من|بدءا من))\s*(?:the |يوم |تاريخ )?$/.test(near)) return 'start';
    if (['start', 'end'].includes(f.role) && f.strong && (THE_DEAL.test(t) || BEGINS.test(t) || /\bposition\b|\bemploy|(?:^|\s)(?:ال)?وظيفه/.test(t)) && /^(?:ends?$|ending|expir|terminat|commenc|start|begin|effective|in force|with effect|ينتهي|تنتهي|الانتهاء|انتهاء|نهايه|يبدا|تبدا|البدء|البدايه|بدايه|يسري|تسري|ابتداء|اعتبارا)/.test(f.word ?? '')) return f.role;
    return null;
  }
  if (f.type === 'percent') {
    const own = near.split(/[,،;؛]\s|\n/).pop();
    const n = PERCENTS.find(([, re]) => re.test(own)) ?? PERCENTS.find(([, re]) => { const m = re.exec(t.slice(pos + (f.e - f.s))); return m && m.index < 14; });
    if (n && !/advance|retention|\bbond\b|مقدم|محتجز/.test(own)) return n[0];
    if (['prepayment', 'retention', 'guarantee', 'penalty'].includes(f.role)) return f.role;
    if (f.role && f.role !== 'stage') return null;
    if (/guarantee|\bbond\b|ضمان|كفاله/.test(t) && !/warrant/.test(t)) return 'guarantee';
    if (/\bkeeps?\b|hold back|retain|retention|(?:ن|ي|ت)حتجز|محتجز/.test(near)) return 'retention';
    if (/in advance|before (?:we|the work|you) (?:start|begin)|مقدما|مقدمه/.test(t) && !f.role) return 'prepayment';
    return null;
  }
  if (f.type === 'duration') {
    if (['probation', 'leave'].includes(f.role)) return f.role;
    if (f.whole) return 'contract_term'; // "The contract is for two years, with a probation period of 6 months"
    if (/probation|\btrial\b|تجرب/.test(t)) return null; // "during the probation period the notice is 14 days"
    if (/\bsecre|confidential|non-?disclos|سري|(?:ال)?كتمان/.test(near.slice(-110)) && ['month', 'year'].includes(f.unit)) return 'secrecy';
    if (/(?:paid|given|sent) back|\breleas\w*|\breturn(?:s|ed)?\b|\brefund\w*|(?:ي|ت)?رد(?:ها|ه)? |(?:ي|ت)عاد|استرداد/.test(near.slice(-60)) && RETAINED.test(whole ?? t)) return 'payback';
    if (f.whole) return 'contract_term';
    // "I approve the subscription for 24 months"
    if ([null, 'term'].includes(f.role) && ['month', 'year'].includes(f.unit) && FOR_TERM.test(/^(?:لمده|مدته|مدتها)/.test(t.slice(pos)) ? `${near}لمده ` : near) && !/warrant|guarantee|notice|\bfee\b|\bprice\b|\bpay|ضمان|كفاله|اشعار|(?:ي|ت)دفع/.test(near.slice(-90))) return 'contract_term';
    if (f.work) return 'completion';
    if (['warranty', 'payment_days', 'delivery_days', 'notice'].includes(f.role)) return f.role;
    if (f.role && f.role !== 'term') return null;
    if (/notice|اخطار|اشعار/.test(near.slice(-40)) || /^[^.,;]{0,25}(?:notice|اخطار|اشعار)/.test(t.slice(pos + (f.e - f.s)))) return 'notice';
    if (/warrant|guarantee|ضمان|كفاله/.test(t) && ['month', 'year'].includes(f.unit)) return 'warranty';
  }
  return null;
}

const COMMERCE = /\bhires?\b|\brents?\b|\bteach|استيجار|تاجير|(?:ي|ت|ن)وجر|\bgives?\b|\bhands? over|\breceiv|\bincludes?\b|^\s*[-–•*]\s*\d|(?:ي|ت)سلم|(?:ي|ت)ستلم|استلم|order|confirm|accept|agree|approv|\boffer|\bneed|deliver|suppl|\bbuy|\bprice|quot|contract|maintain|instal|provid|نوكد|نطلب|طلب|نوافق|اوافق|وافق|اعتمد|موافق|اعتماد|توريد|شراء|قبول|عرض|سعر|عقد|تركيب|صيانه|تقديم/;

const MONEY = /(?:aed|usd|eur|sar|kzt|dhs|\$|€)\s*\d|\d\s*(?:aed|usd|eur|sar|kzt|dhs|dirham|درهم|ريال|دولار)/;
// "We can start on 14 June" in a mail of 28 May 2027: the next 14 June
function withYear(doc, f) {
  const day = doc.issued?.iso;
  if (f.type !== 'date' || !f.partial || !f.pd || !f.pm || !day || !['letter', 'record'].includes(doc.type)) return f;
  const of = (y) => `${y}-${String(f.pm).padStart(2, '0')}-${String(f.pd).padStart(2, '0')}`;
  const y = Number(day.slice(0, 4));
  const d = of(y) >= day ? of(y) : of(y + 1);
  return dayDiff(day, d) <= 300 && !Number.isNaN(Date.parse(d)) ? { ...f, iso: d, value: d, partial: false } : f;
}
// [{ key, f, old, ask, date }] in the order of the text
// "A guard at night would be AED 190 per hour, if you want one": nobody has ordered it
const MAYBE = /\bwould (?:be|cost)\b|\bif you (?:want|like|wish)\b|\boptional\b|(?:اذا|ان) (?:رغبتم|اردتم|احببتم)|اختياري/;
export function saidIn(doc, deal = null) {
  const out = [];
  const S1 = sentences(doc);
  const whole = low(doc.passages.map((g) => g.text).join('\n')).replace(/^.*(?:subject|re|الموضوع)\s*:.*$/gm, ' ');
  // Each mail of a thread has its own date.
  let when = doc.issued?.iso ?? null;
  const dateAt = new Map();
  for (const g of doc.passages) { const d = g.text.length < 90 && doc.facts.find((f) => f.type === 'date' && f.at === g.id && f.role === 'issue' && !f.partial); if (d) when = d.iso; dateAt.set(g.id, when); }
  // "Penalty for a delay: AED 500 per day"
  const fines = doc.facts.filter((f) => f.type === 'money' && f.role === 'penalty' && !f.inGrid && !f.limit && !f.soft && /^\s*\)?\s*(?:per|for (?:each|every)|a|each|every)\s+(?:\p{L}+\s+)?(?:day|week|hour)\b|^\s*\S{0,8}\s*(?:عن كل|لكل|في) (?:ال)?(?:يوم|اسبوع|ساعه)/u.test(low(passageOf(doc, f.at).text.slice(f.e, f.e + 40)))
    || (doc.facts && f.type === 'money' && f.role === 'penalty' && !f.inGrid && !f.limit && !f.soft && /\b(?:for|per) (?:each|every|a|any)? ?(?:\p{L}+ )?(?:day|week)\b(?:(?!\d|[.;]\s).){0,70}$|(?:عن|لكل) (?:كل )?(?:يوم|اسبوع)(?!\p{L})(?:(?!\d|[.;]\s).){0,70}$/u.test(low(passageOf(doc, f.at).text.slice(0, f.s)))));
  // "AED 95 per user per month"
  const rates = doc.type === 'invoice' ? [] : ratesIn(doc).filter((r) => !r.f.inGrid && !/^(?:day|week|month|year|hour|quarter|يوم|شهر|سنه|ساعه|اسبوع)$/.test(r.unit)).map((r) => ({ ...r.f, rateUnit: r.unit }));
  // "AED 9,800 a month": the price of an hour, a day, a month or a year
  const perOf = new Map(ratesIn(doc).filter((r) => /^(?:day|hour|يوم|ساعه)$/.test(r.unit)).map((r) => [r.f, { يوم: 'day', ساعه: 'hour' }[r.unit] ?? r.unit]));
  const times = doc.type === 'invoice' ? [] : doc.facts.map((f) => (!f.per && perOf.has(f) ? { ...f, per: perOf.get(f) } : f)).filter((f) => f.type === 'money' && ['hour', 'day', 'week', 'month', 'year'].includes(f.per) && !f.inGrid && !f.limit && !f.soft && f.form !== 'words' && f.value >= 10 && !['penalty', 'vat', 'guarantee', 'discount', 'prepayment', 'retention', 'part'].includes(f.role)).map((f) => ({ ...f, timed: true }));
  const all = [...times, ...fines, ...rates, ...doc.facts.filter((f) => ['date', 'percent', 'duration'].includes(f.type) && !f.inGrid && !f.limit && !f.soft).map((f) => withYear(doc, f)), ...countsAt(doc), ...doc.facts.filter((f) => f.role === 'headcount' && f.noun && (!f.limit || f.group) && !f.inGrid && !f.job && !f.unsure && f.value > 1).map((f) => ({ ...f, people: true }))];
  // "The Contractor gives the course from 5 April 2027 to 30 September 2027": the only time from a day to a day in the contract is the time of the contract
  const spans = !deal && ['contract', 'purchase_order', 'order'].includes(doc.type) ? doc.facts.filter((f) => f.type === 'date' && f.span && ['start', 'end'].includes(f.role) && f.iso && !f.partial && !f.inGrid) : [];
  const alone = ['start', 'end'].every((r) => new Set(spans.filter((f) => f.role === r).map((f) => f.iso)).size === 1) && !doc.facts.some((f) => f.type === 'date' && ['start', 'end'].includes(f.role) && f.strong && !spans.some((y) => y.iso === f.iso));
  for (const f of all) {
    const x = S1.find((y) => y.g.id === f.at && f.s >= y.s && f.e <= y.e + 1) ?? { s: 0, e: passageOf(doc, f.at)?.text.length ?? 0, text: passageOf(doc, f.at)?.text ?? '' };
    const t = low(x.text);
    const pos = f.s - x.s;
    if (IF.test(t) || (doc.type === 'letter' && ABOUT_ME.test(t)) || (f.timed && MAYBE.test(t))) continue;
    // "Green Hands AED 26,500, Oasis Care AED 28,900, Desert Bloom AED 25,200 a month": the prices of several firms
    if (f.timed && doc.facts.filter((y) => y !== f && y.type === 'money' && y.at === f.at && y.s >= x.s && y.e <= x.e + 1 && y.value > f.value / 2 && y.value < f.value * 2).length > 1) continue;
    let key = f.timed ? (/\b(?:overtime|extra|additional|fine|penalt|delay|late|salary|allowance|budget|limit|up to|insurance|old|last year)\b|اضافي|غرامه|تاخير|راتب|بدل |ميزاني|تامين|الماضي/.test(t) ? null : `time:${f.per}`) : f.rateUnit ? `rate:${f.rateUnit}` : f.people ? `people:${stemOf(f.noun)}` : f.type === 'count' ? (f.told || COMMERCE.test(t) || MONEY.test(t) || !deal || /\b(?:number|quantity|total) of [^.\d]{0,40}$|(?:^|\s)عدد (?:ال)?[\u0621-\u064A]+(?: \S+)?\s*:?\s*$/.test(t.slice(0, pos)) ? `units:${f.head}` : null) : topic(f, t, pos, low(passageOf(doc, f.at)?.text ?? ''), deal, !deal);
    if (!key && alone && spans.some((y) => y.at === f.at && y.s === f.s) && !NOT_SPAN.test(t.slice(0, pos).slice(-110)) && !CLOSED.test(t)) key = f.role;
    if (key && deal && ['start', 'end', 'notice', 'contract_term', 'payment_days', 'warranty', 'delivery_days'].includes(key) && otherFirm(doc, deal, x.text)) continue;
    if (!key || (f.type === 'date' && PAST.test(t))) continue;
    // "The first delivery is on 1 March": a part has its own date.
    if (['delivery', 'delivery_days', 'payment_days'].includes(key) && (key === 'payment_days' ? PART_PAY : NOT_ALL).test(t.slice(Math.max(0, t.slice(0, pos).search(/[^,،;]*$/)), pos)) || (f.type === 'count' && NOT_ALL.test(t))) continue;
    // "20 tons on 5 February and 20 tons on 15 February": two parts, not the whole quantity
    const inside = (y) => y !== f && y.at === f.at && y.s >= x.s && y.e <= x.e + 1;
    if (f.type === 'count' && !f.people && all.some((y) => inside(y) && y.type === 'count' && y.head === f.head) && (all.some((y) => inside(y) && y.type === 'count' && y.head === f.head && y.value === f.value) || doc.facts.filter((y) => inside(y) && y.type === 'date').length > 1)) continue;
    const before = t.slice(Math.max(0, pos - 60), pos);
    const next = all.find((y) => y !== f && y.at === f.at && y.type === f.type && y.s >= f.e && y.s < x.e);
    const to = next && /^\s*(?:days|months|weeks|يوما|ايام|شهرا|اشهر)?\s*(?:to|until|الي|ليصبح|لتصبح|حتي)\s*(?:the |يوم )?$/.test(low(passageOf(doc, f.at).text.slice(f.e, next.s)));
    // "from 30 August to 22 August", "22 August instead of 30 August": the old value
    const old = BEFORE_OLD.test(before) || NOW_AFTER.test(low(passageOf(doc, f.at).text.slice(f.e, x.e + 1))) || !!(to && MOVES.test(t) && !(f.type === 'date' && /\bto\b/.test(t) && !COMES.test(t) && THE_DEAL.test(t)));
    const again = all.some((y) => y !== f && y.at === f.at && y.type === f.type && y.s >= x.s && y.e <= x.e + 1);
    if (old && !again && /(?:\bnot|لا)\s*$/.test(before)) continue; // "not 5%" without another value
    const ask = QUESTION.test(t) && !isFirm(t.replace(QUESTION, ' ')) ? !(YES.test(whole) || isFirm(whole.replace(t, ' ').replace(/\b(?:please|kindly)\b[^.\n]*/g, ' '))) : !agreed(doc);
    out.push({ key, f, old, ask, date: dateAt.get(f.at) ?? null, doc });
  }
  return out;
}

// Is a sentence of another paper not a word about the deal as it is now: a condition, a question, an old value, another firm?
export function notNow(doc, deal, f, c) {
  const t = c.sentence;
  if (IF.test(t) || (doc.type === 'letter' && ABOUT_ME.test(t)) || BEFORE_OLD.test(c.before.slice(-60)) || NOW_AFTER.test(low(passageOf(doc, f.at).text.slice(f.e, c.b))) || (f.type === 'date' && PAST.test(t))) return true;
  if (otherFirm(doc, deal, passageOf(doc, f.at).text.slice(c.a, c.b))) return true;
  if (MOVES.test(t) && doc.facts.some((x) => x !== f && x.at === f.at && x.type === f.type && x.s >= c.a && x.e <= c.b)) return true;
  if (['date', 'duration', 'percent'].includes(f.type) && NOT_ALL.test(f.unit === 'hour' ? t.replace(/\b(?:reply|answer)\b|الرد/g, ' ') : t)) return true;
  if (QUESTION.test(t) && !isFirm(t.replace(QUESTION, ' '))) return true;
  return !['quote', 'order', 'price_schedule', 'annex'].includes(doc.type) && doc.type === 'letter' && !agreed(doc);
}
// "The Client tells the final number of guests by 17 November": the number in the contract is not the last one.
const LATER = /(?:final|exact|actual|definitive) (?:number|count|head-?count)|العدد (?:النهايي|الفعلي)/;
const stemOf = (w) => low(w).replace(/^ال(?=\p{L}{3})/u, '').replace(/s$/, '').replace(/(?:ين|ون|ا)$/, '');
// "Yes, agreed: AED 18,500 without VAT": the price of the whole deal in a letter or in minutes
const PRICE = /\b(?:price|fee|fees|sum|amount|total|cost|costs|package)\b|(?:^|\s)(?:ي|ت)كلف|(?:ال)?باقه(?!\p{L})|\bfor (?:aed|usd|eur|sar|kzt)|سعر|مبلغ|قيمه|اتعاب|(?:ال)?اجر(?:ه)?(?!\p{L})|تكلفه|اجمالي|مقابل/u;
const NOT_PRICE = /\b(?:per|each|every|monthly|weekly|daily|hourly|advance|deposit|down ?payment|penalt\w*|fine|discount|sav(?:e|es|ing)|budget|limit|up to|maximum|at least|minimum|vat of|tax of|paid|already|balance|remaining|rest|instal?ment|first|second|third|half|part|extra|additional|delivery|transport|shipping|install?ation|training|option(?:al)?|last year|other|another|competitor|their|compare\w*|worth|insurance|guarantee|cheques?|salary|rent|allowance)\b|لكل|شهري|يومي|مقدم|عربون|تامين|غرامه|خصم|ميزانيه|سقف|دفعه|قسط|متبقي|باقي|اضافي|توصيل|نقل|تركيب|تدريب|عرض اخر|راتب|ايجار|شيك|ضمان|واحد|للوحده/;
// "New fee: AED 148,000. Both sides agreed."
const AGREED_NEXT = /^[\s.;؛]*(?:(?:this (?:is|was) |it was |that is )?(?:agreed|accepted|approved)\b(?! (?:to|that|if))|(?:both|all|the two) (?:sides|parties|of us)(?: have)? (?:agreed?|accept(?:ed)?)\b|(?:تم(?:ت)? (?:ال)?(?:اتفاق|موافقه)|وافق (?:ال)?طرفان|اتفق (?:ال)?طرفان|باتفاق (?:ال)?طرفين|متفق عليه))/u;
function pricesIn(doc) {
  const out = [];
  const S1 = sentences(doc);
  const when = new Map(saidDates(doc));
  const asked = /\?|؟/;
  for (const f of doc.facts) {
    if (f.type !== 'money' || f.inGrid || f.limit || f.per || f.twin || !(f.value >= 100) || ['vat', 'unit_price', 'penalty', 'guarantee', 'discount', 'prepayment', 'retention', 'stage', 'part', 'change'].includes(f.role)) continue;
    const x = S1.find((y) => y.g.id === f.at && f.s >= y.s && f.e <= y.e + 1);
    if (!x) continue;
    const t = low(x.text);
    const pos = f.s - x.s;
    // "The fee is AED 48,000, and we also pay your travel up to AED 6,000": "up to" belongs to the other sum
    const cut1 = [...t.matchAll(/,\s+(?:and|but)\s+(?=(?:we|you|the|they)\b)/g)].map((m) => m.index);
    const own1 = t.slice(Math.max(0, ...cut1.filter((i) => i < pos)), Math.min(t.length, ...cut1.filter((i) => i > pos)));
    // "a fee of AED 162,000, which includes a survey for AED 14,000": the second sum is a part of the first one
    if (doc.facts.some((p) => p.type === 'money' && p.at === f.at && p.s >= x.s && p.e <= f.s && p.value > f.value && /\b(?:includ(?:es|ing|ed)|of which|contains?)\b(?! (?:the )?(?:vat|tax|5))|(?:^|\s)(?:منها|تشمل|يشمل|بما فيها|بما في ذلك|متضمن\S*|شامل\S*)(?!\p{L})(?! (?:ال)?ضريبه)/u.test(low(passageOf(doc, f.at).text.slice(p.e, f.s))))) continue;
    if (IF.test(t) || NOT_PRICE.test(own1) || !(PRICE.test(t) || isFirm(t))) continue;
    out.push({ f, doc, old: f.role === 'old_total' || BEFORE_OLD.test(t.slice(Math.max(0, pos - 60), pos).replace(/\bfrom\s+\d{1,2}[:.]\d{2}/g, ' ')) || NOW_AFTER.test(low(passageOf(doc, f.at).text.slice(f.e, x.e + 1))), ask: asked.test(t) || (QUESTION.test(t) && !isFirm(t)), firm: isFirm(t) || f.role === 'new_total' || AGREED_NEXT.test(low(passageOf(doc, f.at).text.slice(x.e, x.e + 60))), date: when.get(f.at) ?? doc.issued?.iso ?? null });
  }
  return out;
}
const LABEL_PRICE = /(?:^|\s)(?:سعرنا|سعركم|اتعابنا|اجرنا|عرضنا)(?: هو)?(?: (?:ال)?نهايي)?\s*$|(?:^|\n)\s*(?:\d+[.)]\s*)?(?:the |our )?(?:agreed |final |total |whole |contract |last )?(?:price|fee|sum|total|cost|amount)(?: of (?:the )?(?:works?|contract|agreement|order|services?|course|project|goods))?(?: without vat| with vat| excluding vat| including vat)?\s*[:：]\s*(?:[a-z]{3}\s*)?$|\bwe (?:do|make|offer|deliver|sell|give|will do|can [a-z]+|carry out)\b[^.;\d]{0,50}\bfor\s*(?:[a-z]{3}\s*)?$|(?:^|\n)\s*(?:\d+[.)]\s*)?(?:ال)?(?:سعر|مبلغ|قيمه|اتعاب|اجمالي|تكلفه)(?: (?:ال)?\p{L}+){0,2}\s*[:：]\s*$|(?:نقدم|ننفذ|نبيع|نورد|نقوم)[^.؛\d]{0,50}(?:بسعر|بمبلغ|مقابل|بقيمه)\s*$/u;
const LONE_PRICE = /\bagreed (?:on|to)?\s*(?:(?:the |a )?(?:price|sum|fee|total|amount) (?:of |is )?)?(?:[a-z]{3}\s*)?$|\b(?:approv\w*|accept\w*|confirm\w*|sign|agree\w*)\b[^.;\d]{0,50}\b(?:for|at|of|with)\s*(?:the (?:price|sum) of )?(?:[a-z]{3}\s*)?$|(?:اتفقنا|نوافق|اوافق|وافق\S*|نقبل|نعتمد|اعتمد\S*|(?:ي|ت)وافق)[^.؛\d]{0,60}(?:علي|بمبلغ|بسعر|بقيمه|مقابل|مبلغ|سعر)\s*$/u;
const letters1 = (d) => d.type === 'letter' || d.type === 'record';
// Is there a price that was agreed in the letters, and is it the price of the contract?
export function agreedPrice(deal, papers, rate = 5) {
  const T = totalsOf(deal).filter((t) => t.kind !== 'old' && t.value > 0);
  if (!T.length) return null;
  const k = 1 + rate / 100;
  const mine = (v) => T.find((t) => [t.value, t.value * k, t.value / k].some((z) => Math.abs(z - v) <= 0.02));
  const l = papers.filter(letters1).flatMap(pricesIn).map((x, i) => ({ ...x, i })).sort((a, b) => (a.date ?? '').localeCompare(b.date ?? '') || a.i - b.i);
  const firm = l.filter((x) => x.firm && !x.ask && !x.old);
  const last = firm[firm.length - 1];
  const firmsOther = (x) => [...firmsIn(x.doc)].some((n) => !deal.parties.some((q) => firmKey(q.name) === n));
  const firmOf = (x) => { const g = passageOf(x.doc, x.f.at).text; const a = Math.max(0, ...[...g.slice(0, x.f.s).matchAll(/[.;؛](?=\s)|\n/g)].map((m) => m.index + 1)); const t = ` ${orgKey(g.slice(a, x.f.s + 160))} `; return deal.parties.some((p) => ['supplier', 'party2'].includes(p.role) && orgKey(p.name).split(' ').filter((w) => w.length > 2).slice(0, 2).length > 1 && t.includes(` ${orgKey(p.name).split(' ').slice(0, 2).join(' ')}`)); };
  if (!last) {
    // "The fee is AED 45,000" in the only letter that names a price, and the contract has another one
    const plain = l.filter((x) => !x.ask && !x.old && !x.f.limit && !OTHER_COST.test(low(passageOf(x.doc, x.f.at).text.slice(0, x.f.s).split(/[.;,،؛]\s/).pop())) && (!x.f.currency || !T[0].currency || x.f.currency === T[0].currency));
    // "We can take the photos on 15 June from 17:00 to 21:00 for AED 3,600"
    const doFor = (x) => { const g = passageOf(x.doc, x.f.at).text; return /(?:^|[\s,])(?:we|i)(?: (?:can|will|could|shall))? (?!(?:pay|paid|bought|buy|ask|asked|saw|found|got|get|spent|have|had|would|did|made|sold|took|know|think|heard)\b)[a-z]+\b[^;]*\bfor\s*(?:[a-z]{3}\s*)?$/.test(low(g.slice(0, x.f.s)).split(/[.;؛]\s|\n/).pop()); };
    const said = (x) => doFor(x) || LABEL_PRICE.test(low(passageOf(x.doc, x.f.at).text.slice(Math.max(0, x.f.s - 60), x.f.s))) || /\b(?:the|our|your|total|whole|agreed|an?|last|final) (?:\w+ )?(?:price|fee|sum|total|cost) (?:is|will be|of|stays|remains)\s*(?:now |at |still )?(?:[a-z]{3}\s*)?$|(?:^|\s)(?:ال)?(?:سعر|اتعاب|اجر|مبلغ|اجمالي|قيمه)(?: \p{L}+){0,2} (?:هو |هي )?$|\b(?:it|this|that|the (?:\w+ ){1,3})(?: will)? ?(?:costs?|comes? to)\s*(?:[a-z]{3}\s*)?$|\bpackage\s*[:(,-]\s*(?:[a-z]{3}\s*)?$|(?:^|\s)(?:ي|ت)كلف(?: \p{L}+){0,3}\s*$|(?:ال)?باقه(?: \p{L}+){0,2}\s*[:(،]\s*$/u.test(low(passageOf(x.doc, x.f.at).text.slice(Math.max(0, x.f.s - 60), x.f.s)));
    // "The board takes Blue Ladder LLC for AED 14,000": the price stands beside the name of the firm
    const taken = (x) => ['record', 'order'].includes(x.doc.type) && firmOf(x) && /\b(?:for|at)\s*(?:[a-z]{3}\s*)?$|(?:^|\s)(?:بمبلغ|بسعر|بقيمه|مقابل)(?: \p{L}+)?\s*$/u.test(low(passageOf(x.doc, x.f.at).text.slice(Math.max(0, x.f.s - 30), x.f.s)));
    const rest = plain.filter((x) => !mine(x.f.value));
    if (new Set(rest.map((x) => x.f.value)).size !== 1 || !(said(rest[0]) || taken(rest[0])) || new Set(T.map((t) => t.value)).size > 2) return null;
    const p = rest[0];
    // The minutes have the price of the contract: only a newer letter can say something else.
    if (plain.some((x) => mine(x.f.value) && !(x.date && p.date && x.date <= p.date))) return null;
    const other = [...firmsIn(p.doc)].some((n) => !deal.parties.some((q) => firmKey(q.name) === n));
    if (other || !agreed(p.doc) || p.f.value > T[0].value * (taken(p) ? 3 : 1.6) || p.f.value < T[0].value / (taken(p) ? 3 : 1.6) || deal.facts.some((f) => f.type === 'money' && Math.abs(f.value - p.f.value) < 0.011)) return null;
    return { ok: false, last: p, t: T.find((t) => t.kind === 'subtotal') ?? T[0], alone: true, plain: true };
  }
  // Both prices stand in the letters: one was the offer, the other one was agreed. A price that stands alone can be the price of something else.
  const before = l.filter((x) => x !== last && mine(x.f.value) && !(x.firm && !x.old && !x.ask && (x.date ?? '') === (last.date ?? '')));
  const hit = mine(last.f.value);
  // The paper speaks of no other firm: "The owners accepted the new price of AED 30,500."
  const onlyOne = (x) => { const n = firmsIn(x.doc); return n.size === 1 && /\b(?:new|final|agreed|last) (?:price|total|sum|amount|fee)\b|(?:(?:السعر|المبلغ) (?:الجديد|النهايي|المتفق)|(?:القيمه|الاتعاب) (?:الجديده|النهاييه|المتفق))/.test(low(passageOf(x.doc, x.f.at).text.slice(Math.max(0, x.f.s - 40), x.f.s))) && deal.parties.some((p) => ['supplier', 'party2'].includes(p.role) && [...n][0] === firmKey(p.name)); };
  // "We agreed on AED 8,900", "I approve the contract for AED 8,900": the only price in all the letters, and no other firm
  const lone = (x) => new Set(l.filter((y) => !y.old).map((y) => y.f.value)).size === 1 && !firmsOther(x) && x.f.value < T[0].value * 1.6 && x.f.value > T[0].value / 1.6 && LONE_PRICE.test(low(passageOf(x.doc, x.f.at).text.slice(Math.max(0, x.f.s - 90), x.f.s)).split(/[.;؛]\s/).pop()) && !OTHER_COST.test(low(passageOf(x.doc, x.f.at).text)) && !deal.facts.some((f) => f.type === 'money' && Math.abs(f.value - x.f.value) < 0.011) && new Set(T.map((t) => t.value)).size < 3;
  if (!hit && !before.length && lone(last) && !(last.f.currency && T[0].currency && last.f.currency !== T[0].currency)) return { ok: false, last, t: T.find((t) => t.kind === 'subtotal') ?? T[0], alone: true, plain: true };
  // "We reduce our price from AED 91,140 to AED 88,000": a letter of the firm itself with its old and its new price
  const turnedTo = (x) => /\bfrom\s*(?:[a-z]{3}\s*)?[\d,.]+\s*(?:[a-z]{3}\s*)?(?:without vat |with vat )?to\s*(?:[a-z]{3}\s*)?$|(?:^|\s)من\s*[\d,.]+\s*\S{0,6}\s*الي\s*$/.test(low(passageOf(x.doc, x.f.at).text.slice(Math.max(0, x.f.s - 60), x.f.s))) && !firmsOther(x) && firmsIn(x.doc).size > 0 && x.f.value < T[0].value * 1.6 && x.f.value > T[0].value / 1.6;
  const own = !hit && !before.length && last.f.value > T[0].value / 3 && last.f.value < T[0].value * 3 && (firmOf(last) || onlyOne(last) || turnedTo(last));
  if (own && !(last.f.currency && T[0].currency && last.f.currency !== T[0].currency)) return { ok: false, last, t: T.find((t) => t.kind === 'subtotal') ?? T[0], alone: true };
  if (hit) return { ok: true, last, t: hit };
  if (!before.length || deal.facts.some((f) => f.type === 'money' && Math.abs(f.value - last.f.value) < 0.011) || (last.f.currency && T[0].currency && last.f.currency !== T[0].currency)) return null;
  return { ok: false, last, t: mine(before[before.length - 1].f.value), was: before[before.length - 1] };
}
// Each mail of a thread has its own date.
function saidDates(doc) {
  // "MINUTES OF MEETING 07, 11 February 2027": the day of the meeting is the day of the paper
  const head = doc.issued ? null : doc.passages.filter((g) => !g.table).slice(0, 5).map((g) => (g.text.length < 120 && /\b(?:minutes|meeting|memo|note)\b|(?:^|\s)(?:ال)?(?:محضر|اجتماع|مذكره)(?!\p{L})/u.test(low(g.text)) ? doc.facts.find((f) => f.type === 'date' && f.at === g.id && f.iso && !f.partial && !f.ambiguous) : null)).find(Boolean);
  let when = doc.issued?.iso ?? head?.iso ?? null;
  return doc.passages.map((g) => { const d = g.text.length < 90 && doc.facts.find((f) => f.type === 'date' && f.at === g.id && f.role === 'issue' && !f.partial); if (d) when = d.iso; return [g.id, when]; });
}
export function comparePrice(deal, papers, { signed = false } = {}) {
  const p = agreedPrice(deal, papers, vatRate(deal) ?? 5);
  if (!p) return { result: 'The letters do not agree on a price.', findings: [], none: true };
  const E = (d, x) => evidence(d, x.at, x.s, x.e, { value: x.value });
  const c = p.last.f.currency ?? deal.currency;
  const later = signed && deal.issued?.iso && p.last.date > deal.issued.iso;
  const f = p.ok
    ? { key: `said-price:${deal.file}`, kind: 'price', status: S.agrees, title: `The price in the ${titleOf(deal)} is the price that was agreed in "${p.last.doc.file}"`, detail: '', evidence: [E(deal, p.t), E(p.last.doc, p.last.f)], data: { a: deal.file, b: p.last.doc.file } }
    : { key: `said-price:${deal.file}`, kind: 'price', status: later ? S.explained : S.disagrees, title: `The ${titleOf(deal)} says ${sayMoney(p.t.value, c)}. ${p.plain ? `"${p.last.doc.file}" says` : `The last agreed price in "${p.last.doc.file}" is`} ${sayMoney(p.last.f.value, c)}`, detail: p.plain && !later ? 'No paper explains the difference.' : later ? `The letter is newer than the ${titleOf(deal)}.` : p.alone ? 'This price was accepted for the same firm.' : 'The price in the contract was named earlier, and then it was changed.', ...(later ? { explainedBy: [p.last.doc.file] } : {}), calc: `${sayNumber(p.t.value, 2)} - ${sayNumber(p.last.f.value, 2)} = ${sayNumber(p.t.value - p.last.f.value, 2)}`, evidence: [E(deal, p.t), E(p.last.doc, p.last.f), E(p.was?.doc ?? p.last.doc, p.was?.f ?? p.last.f)], data: { a: deal.file, b: p.last.doc.file, what: 'price', va: p.t.value, vb: p.last.f.value } };
  return { result: `${f.title}.`, findings: [f], none: false };
}

// An offer has its own checks. Only what they do not read is taken from it here: the sum of a penalty, a commission.
const IN_OFFER = new Set(['fine', 'commission', 'royalty', 'interest', 'service', 'management', 'secrecy', 'payback']);
const saidOf = (d, deal) => (d.type === 'quote' ? saidIn(d, deal).filter((x) => IN_OFFER.has(x.key) || x.key.startsWith('time:')).map((x) => ({ ...x, ask: false })) : saidIn(d, deal));
const PAPERS = ['letter', 'record', 'purchase_request', 'other', 'unknown'];
export const isPaper = (d) => PAPERS.includes(d.type);
// "The advance must not be more than 40%", "for a rent of not more than AED 85,000 a year": the minutes give a limit, not a value.
const LIMITED = { prepayment: 1, retention: 1, guarantee: 1, warranty: 1, payment_days: 1, notice: 1, delivery_days: 1, probation: 1, contract_term: 1 };
const OTHER_COST = /\b(?:travel|hotels?|flights?|accommodation|expenses|transport|taxi|meals|training|insurance)\b|سفر|فندق|اقامه|مصاريف|نفقات|تذاكر|مواصلات/;
const COST_OF = [['spare parts', /\bspare parts?|\bsmall parts|قطع (?:ال)?غيار/], ['food', /\bfood\b|\bmeals?\b|طعام|وجبات/], ['fuel', /\bfuel\b|\bpetrol\b|\bdiesel\b|وقود/], ['parking', /\bparking|مواقف/], ['travel', /\btravel|\bflights?\b|سفر|تذاكر/], ['the hotel', /\bhotels?\b|\baccommodation|فندق|اقامه/], ['transport', /\btransport|\btaxi|مواصلات|نقل/], ['expenses', /\bexpenses|مصاريف|نفقات/]];
function limitsSaid(deal, d) {
  const out = [];
  if (!['record', 'order', 'purchase_request', 'letter', 'quote'].includes(d.type) || !agreed(d) && d.type !== 'order') return out;
  const days1 = (f) => f.value * ({ day: 1, week: 7, month: 30, year: 365 }[f.unit] ?? 1);
  const S1 = sentences(d);
  const mine = saidIn(deal);
  for (const f0 of d.type === 'quote' ? [] : d.facts.filter((y) => y.type === 'date' && !y.inGrid)) {
    const f = withYear(d, f0);
    const x = f.iso && !f.partial ? S1.find((y) => y.g.id === f.at && f.s >= y.s && f.e <= y.e + 1) : null;
    const t = x ? low(x.text) : '';
    // "The course must be finished by 31 August": the last day of the contract may not be later
    if (x && FINISH_BY.test(t.slice(0, f.s - x.s)) && !IF.test(t) && !/\b(?:report|drawings?|draft|list|documents?|first|second|phase|stage)\b|تقرير|مسوده|المرحله/.test(t)) {
      const ends = [...new Map(mine.filter((y) => y.key === 'end' && !y.old && y.f.iso).map((y) => [y.f.iso, y.f])).values()];
      if (ends.length === 1) out.push({ key: 'end', f, d, x: ends[0], bad: ends[0].iso > f.iso, title: `The ${titleOf(deal)} ends on ${sayDate(ends[0].iso)}. "${d.file}" says that everything must be finished by ${sayDate(f.iso)}` });
      continue;
    }
    const by = !!x && MUST_BY.test(t.slice(0, f.s - x.s)) && !PEOPLE_BE.test(t.slice(0, f.s - x.s));
    if (!x || !by && !(LAST_IN.test(t) || (d.type === 'purchase_request' && /\bmust\b|\bneed|\bhas to\b|\bhave to\b|(?:^|\s)(?:يجب|نحتاج|لا بد|ينبغي)/.test(t))) || !comesBy(t, f.s - x.s)) continue;
    const have = mine.filter((y) => y.key === 'delivery' && !y.old && y.f.iso).sort((p, q) => q.f.iso.localeCompare(p.f.iso));
    const own = have[0]?.f ?? deal.facts.find((y) => y.type === 'date' && y.role === 'delivery' && y.iso && !y.partial && !y.inGrid);
    if (own) out.push({ key: 'delivery', f, d, x: own, bad: own.iso > f.iso, title: `The ${titleOf(deal)} allows the delivery until ${sayDate(own.iso)}. "${d.file}" speaks of goods that arrive by ${sayDate(f.iso)}` });
  }
  // "travel, but not more than AED 6,000" in both papers: the same cost has one limit
  const caps = (p) => { const S2 = sentences(p); return p.facts.filter((y) => y.type === 'money' && !y.inGrid && (y.limit === 'max' || y.role === 'limit')).map((f) => { const x = S2.find((y) => y.g.id === f.at && f.s >= y.s && f.e <= y.e + 1); const t = x ? low(x.text) : ''; return { f, k: IF.test(t) ? null : COST_OF.find(([, re]) => re.test(t))?.[0] }; }).filter((y) => y.k); };
  const [C1, C2] = [caps(deal), caps(d)];
  for (const k of new Set(C2.map((y) => y.k))) {
    const [a, b] = [C1, C2].map((l) => l.filter((y) => y.k === k).map((y) => y.f));
    if (!a.length || new Set(a.map((y) => y.value)).size !== 1 || new Set(b.map((y) => y.value)).size !== 1 || (a[0].currency && b[0].currency && a[0].currency !== b[0].currency)) continue;
    out.push({ key: `cost:${k}`, f: b[0], d, x: a[0], bad: Math.abs(a[0].value - b[0].value) > 0.01, title: `The limit for ${k} is ${sayMoney(a[0].value, a[0].currency ?? deal.currency)} in the ${titleOf(deal)} and ${sayMoney(b[0].value, b[0].currency ?? d.currency)} in "${d.file}"` });
  }
  for (const f of d.facts) {
    if (!(['max', 'min'].includes(f.limit) || (f.type === 'money' && f.role === 'limit')) || f.limit === 'min' && f.type === 'money' || f.inGrid) continue;
    const x = S1.find((y) => y.g.id === f.at && f.s >= y.s && f.e <= y.e + 1);
    if (!x || IF.test(low(x.text))) continue;
    // "for not more than AED 10,000": the most that the house pays for this contract
    const yes = d.type === 'purchase_request' && /\bapprov|\bauthori[sz]|نوافق|اوافق|وافق|اعتماد/.test(low(`${d.label ?? ''} ${d.passages.slice(0, 6).map((g) => g.text).join(' ')}`));
    // The paper has the price of the contract, or it speaks of the costs of a journey: the limit is for something else.
    const beside = f.type === 'money' && (OTHER_COST.test(low(x.text)) || d.facts.some((y) => y.type === 'money' && y !== f && !y.limit && totalsOf(deal).some((t) => Math.abs(t.value - y.value) < 0.02)));
    if (f.type === 'money' && !beside && (['record', 'order'].includes(d.type) || yes) && !/\b(?:each|per|every|purchases?|orders? (?:up|over)|signs?|penalt|damage|insur\w*|cover)\b|لكل|عن كل|غرام|تامين|(?:ي|ت)وقع/.test(low(x.text)) && d.facts.filter((y) => y.type === 'money' && (y.limit || y.role === 'limit')).length === 1) {
      const T = totalsOf(deal).filter((t) => t.kind !== 'old' && t.value > 0);
      if (!T.length || (T[0].currency && f.currency && T[0].currency !== f.currency)) continue;
      // "up to AED 36,000 including VAT" is compared with the sum with VAT
      const incl = f.vat === 'incl' || /\b(?:incl\w*|with) (?:of )?(?:the )?(?:\d+% )?vat\b|شامل\p{L}* (?:ال)?ضريبه|مع (?:ال)?ضريبه/u.test(low(x.text));
      const most = T.filter((t) => t.kind === 'grand' || t.vat === 'incl');
      const least = (incl && most.length ? most : T).reduce((p, t) => (t.value < p.value ? t : p));
      // The contract gives only the price without VAT: the limit with VAT is compared with the price and its tax.
      const rate = incl && !most.length && least.vat === 'excl' ? vatRate(deal) ?? 5 : 0;
      const pay1 = Math.round(least.value * (100 + rate)) / 100;
      out.push({ key: 'price', f, d, x: least, bad: pay1 > f.value + 0.01, title: `The price is ${sayMoney(pay1, least.currency ?? deal.currency)}${rate ? ` with ${rate}% VAT` : ''} in the ${titleOf(deal)}. "${d.file}" allows not more than ${sayMoney(f.value, f.currency ?? d.currency)}` });
      continue;
    }
    if (['percent', 'duration'].includes(f.type)) {
      const key = topic({ ...f, limit: null }, low(x.text), f.s - x.s, low(passageOf(d, f.at).text));
      const have = key in LIMITED ? mine.filter((y) => y.key === key && !y.old && y.f.type === f.type) : [];
      if (!have.length || (f.type === 'duration' && !!have[0].f.working !== !!f.working)) continue;
      const [a, b] = f.type === 'percent' ? [have[0].f.value, f.value] : [days1(have[0].f), days1(f)];
      const bad = f.limit === 'max' ? a > b * 1.02 : a < b * 0.98;
      out.push({ key, f, d, x: have[0].f, bad, title: `The ${SAID[key]} is ${saySaid(have[0].f)} in the ${titleOf(deal)}. "${d.file}" allows not ${f.limit === 'max' ? 'more' : 'less'} than ${saySaid(f)}` });
    }
  }
  return out;
}
export const hasSaid = (deal, d, lists = false) => { const mine = new Set(saidIn(deal).map((x) => x.key)); return saidOf(d, deal).some((x) => mine.has(x.key) && !(lists && x.key.startsWith('people:'))) || limitsSaid(deal, d).length > 0; };

export function compareSaid(deal, papers, { amendments = [], signed = false, lists = false, all = papers } = {}) {
  const mine = saidIn(deal).filter((x) => !x.old);
  const changed = amendments.flatMap(saidIn).filter((x) => !x.old);
  const said = papers.flatMap((d) => saidOf(d, deal));
  const findings = [];
  const good = [];
  const names = [];
  const kept = [];
  const name = (key) => (key.startsWith('time:') ? `price for ${key === 'time:hour' ? 'an' : 'a'} ${key.slice(5)}` : key.startsWith('units:') ? SAID.units : key.startsWith('people:') ? 'number of people' : key.startsWith('rate:') ? `price for one ${/[a-z]/.test(key) && !/[\u0621-\u064A]/.test(key) ? key.slice(5) : `unit (${key.slice(5)})`}` : SAID[key]);
  for (const x of papers.flatMap((d) => limitsSaid(deal, d))) {
    const E2 = [evidence(deal, x.x.at, x.x.s, x.x.e, { value: x.x.value }), evidence(x.d, x.f.at, x.f.s, x.f.e, { value: x.f.value })];
    if (x.bad) findings.push({ key: `limit:${deal.file}|${x.d.file}:${x.key}`, kind: 'term', status: S.disagrees, title: x.title, detail: '', evidence: E2, data: { a: deal.file, b: x.d.file } });
    else kept.push({ e: E2, n: SAID[x.key] ?? (x.key.startsWith('cost:') ? `limit for ${x.key.slice(5)}` : 'price'), d: x.d });
  }
  for (const key of [...new Set(mine.map((x) => x.key))]) {
    const have = [...mine, ...changed].filter((x) => x.key === key);
    // The mail gives the list price and the price for this deal: the paper has the right one.
    // "88 children ... two of the children are allergic": a small part of the same people
    const small = (x, _, l) => key.startsWith('people:') && l.some((y) => y.doc === x.doc && y.f.value > x.f.value * 4);
    const theirs = said.filter((x) => x.key === key && !x.old).filter((x, i, l) => !small(x, i, l) && !(key.startsWith('rate:') && partPrice(deal, x.doc, have[0].f.value, x.f.value))).filter((x, _, l) => !(key.startsWith('rate:') && x.f.value !== have[0].f.value && l.some((y) => y.doc === x.doc && y.f.value === have[0].f.value)));
    // The offer had another price, and a letter has the price of the contract.
    if (key.startsWith('time:') && theirs.every((x) => x.doc.type === 'quote') && all.some((d) => d !== deal && !['quote', 'invoice'].includes(d.type) && d.facts.some((f) => f.type === 'money' && have.some((h) => h.f.value === f.value)))) continue;
    if (!theirs.length) continue;
    // "3,000 for each trainee without the books", then "200 for each trainee for the books": together they are the 3,200 of the contract
    if (key.startsWith('rate:') && have.length && !theirs.some((x) => x.f.value === have[0].f.value)) {
      const l = said.filter((x) => x.key === key && !x.old && !x.ask);
      const two = l.flatMap((a) => l.filter((b) => b.doc !== a.doc && a.f.value > b.f.value && Math.abs(a.f.value + b.f.value - have[0].f.value) < 0.011 && partPrice(deal, b.doc, have[0].f.value, b.f.value)).map((b) => [a, b]))[0];
      if (two) {
        const E1 = (x) => evidence(x.doc, x.f.at, x.f.s, x.f.e, { value: x.f.value });
        findings.push({ key: `said:${deal.file}|${two[0].doc.file}:${key}`, kind: 'price', status: S.explained, title: `The ${name(key)} is ${saySaid(have[0].f)} in the ${titleOf(deal)}. That is ${saySaid(two[0].f)} in "${two[0].doc.file}" and ${saySaid(two[1].f)} in "${two[1].doc.file}"`, detail: `Explained by "${two[1].doc.file}".`, calc: `${sayNumber(two[0].f.value, 2)} + ${sayNumber(two[1].f.value, 2)} = ${sayNumber(have[0].f.value, 2)}`, explainedBy: [two[1].doc.file], evidence: [E1(have[0]), E1(two[0]), E1(two[1])], data: { a: deal.file, b: two[0].doc.file, said: key } });
        continue;
      }
    }
    if (/^(?:units|people|rate|time):/.test(key) && new Set(have.map((x) => x.f.value)).size !== 1) continue;
    // The list of names has its own check. "about 40 guests" and a quarter of them are two different things.
    if (key.startsWith('people:') && (lists || LATER.test(low(deal.passages.map((g) => g.text).join('\n'))) || ![...have, ...theirs].some((x) => x.f.strong || x.doc.facts.some((y) => y.role === 'headcount' && y.strong && y.value === x.f.value)) || new Set(theirs.map((x) => x.f.value)).size !== 1 || Math.max(have[0].f.value, theirs[0].f.value) > 2 * Math.min(have[0].f.value, theirs[0].f.value))) continue;
    // Prices of several firms in one paper, and none of them is the price of the contract: it is not clear which one was meant.
    if (/^(?:time|units):/.test(key) && !theirs.some((x) => x.f.value === have[0].f.value) && new Set(theirs.map((x) => x.f.value)).size > 1) continue;
    const mineIs = (x) => have.some((h) => alike(h.f, x.f));

    const firm = theirs.filter((x) => !x.ask);
    const E = (x) => evidence(x.doc, x.f.at, x.f.s, x.f.e, { value: x.f.iso ?? x.f.value });
    const hit = firm.filter(mineIs);
    // The word that counts is the last one. Papers without a date come first.
    const at = (x) => x.date ?? '';
    const last = firm.reduce((m, x) => (at(x) > m ? at(x) : m), '');
    const other = firm.filter((x) => !mineIs(x));
    const late = other.filter((x) => at(x) === last || !last);
    const base = { evidence: [E(have[0])], data: { a: deal.file, said: key } };
    const kind = key.startsWith('people:') ? 'headcount' : key.startsWith('units:') ? 'quantity' : ['delivery', 'start', 'end'].includes(key) ? 'date' : 'term';
    if (!firm.length) {
      const x = theirs.find((y) => !mineIs(y));
      if (x) findings.push({ ...base, key: `said:${deal.file}|${x.doc.file}:${key}`, kind, status: S.look, soft: true, title: `"${x.doc.file}" asks for ${saySaid(x.f)} (${name(key)}), the ${titleOf(deal)} says ${saySaid(have[0].f)}`, detail: 'No paper in the folder accepts it.', evidence: [E(have[0]), E(x)], data: { ...base.data, b: x.doc.file } });
      continue;
    }
    // Signed first, changed later: the letter is the newer word.
    if (!hit.length && signed && deal.issued?.iso && late.every((x) => at(x) > deal.issued.iso)) { findings.push({ ...base, key: `said:${deal.file}|${late[0].doc.file}:${key}`, kind, status: S.explained, title: `The ${name(key)} was ${saySaid(have[0].f)} in the ${titleOf(deal)}. "${late[0].doc.file}" changed it to ${saySaid(late[0].f)}`, detail: `The letter is newer than the ${titleOf(deal)}.`, explainedBy: [late[0].doc.file], evidence: [E(have[0]), E(late[0])], data: { ...base.data, b: late[0].doc.file } }); continue; }
    if (hit.length && (!other.length || hit.some((x) => at(x) >= last || !late.length))) {
      good.push(E(have.find((h) => alike(h.f, hit[0].f))), E(hit[hit.length - 1]));
      names.push(name(key));
      const was = [...other, ...said.filter((x) => x.key === key && x.old && !mineIs(x))][0];
      const by = hit[hit.length - 1];
      if (was) findings.push({ ...base, key: `said:${deal.file}|${was.doc.file}:${key}`, kind, status: S.explained, title: `The ${name(key)} was first ${saySaid(was.f)}. ${`"${by.doc.file}" says ${saySaid(by.f)}`}, as in the ${titleOf(deal)}`, detail: `Explained by "${by.doc.file}".`, explainedBy: [by.doc.file], evidence: [E(have.find((h) => alike(h.f, by.f))), E(by), E(was)], data: { ...base.data, b: was.doc.file } });
      continue;
    }
    const x = late[0] ?? other[0];
    const many = new Set(have.map((h) => keyOf(h.f))).size;
    const now = late.map((y) => keyOf(y.f));
    const clear = new Set(now).size === 1;
    const place = have.filter((h) => h.doc === deal);
    findings.push({
      ...base, key: `said:${deal.file}|${x.doc.file}:${key}`, kind, status: clear && many === 1 && !(!!x.f.working !== !!have[0].f.working) ? S.disagrees : S.look,
      title: `The ${name(key)} is ${saySaid(have[0].f)} in the ${titleOf(deal)} and ${saySaid(x.f)} in ${x.doc.type === 'letter' || x.doc.type === 'unknown' ? `"${x.doc.file}"` : `the ${titleOf(x.doc)}`}`,
      detail: hit.length ? `"${hit[0].doc.file}" had ${saySaid(hit[0].f)}, and "${x.doc.file}" is newer.` : many > 1 ? `The ${titleOf(deal)} has more than one value: ${list([...new Set(have.map((h) => saySaid(h.f)))])}.` : 'Both papers speak of one deal.',
      evidence: [E(have[0]), ...late.filter((y, i) => late.findIndex((z) => z.doc === y.doc) === i).slice(0, 3).map(E)],
      data: { ...base.data, b: x.doc.file, what: name(key), va: have[0].f.iso ?? have[0].f.value, vb: x.f.iso ?? x.f.value, ...(many === 1 && clear ? { places: place.map((h) => h.f), now: x.f } : {}) },
    });
  }
  if (kept.length) findings.push({ key: `limit-ok:${deal.file}`, kind: 'term', status: S.agrees, title: `The ${list([...new Set(kept.map((x) => x.n))])} in the ${titleOf(deal)} ${new Set(kept.map((x) => x.n)).size === 1 ? 'keeps' : 'keep'} the limit in ${list([...new Set(kept.map((x) => `"${x.d.file}"`))])}`, detail: '', evidence: kept.flatMap((x) => x.e).slice(0, 8), data: { a: deal.file } });
  if (good.length) findings.push({ key: `said-ok:${deal.file}`, kind: 'term', status: S.agrees, title: `The ${list([...new Set(names)])} ${new Set(names).size === 1 ? 'is' : 'are'} the same in the ${titleOf(deal)} and in the letters and notes`, detail: '', evidence: [...new Set([...good.filter((e, i) => good.findIndex((y) => y.file === e.file) === i), ...good])].slice(0, 8), data: { a: deal.file } });
  const bad = findings.filter((f) => [S.disagrees, S.look].includes(f.status));
  return { result: findings.length ? `${(bad.length ? bad : findings).map((f) => f.title).join('; ')}.` : `The other papers do not speak of the terms of the ${titleOf(deal)}.`, findings, none: !findings.length };
}
