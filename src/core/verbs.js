// "The deposit is returned" and "لا يُرد التأمين": one verb, done in one language and not done in the other one.
// phrases.js reads one "must" or "may" for the whole clause. Here every verb is read by itself: is it done, not done, allowed or asked for?
// Only verbs that stand in both texts are compared. What the code cannot read for sure is left out.

import { normal } from './normal.js';
import { negatedBefore } from './phrases.js';

// [name, English present, English participle, Arabic present, Arabic noun of the verb]
const VERBS = [
  ['pay', 'pays?', 'paid', 'دفع|سدد', 'دفع|سداد|تسديد'],
  ['return', 'returns?|refunds?|reimburses?|gives? back|pays? back|repays?|hands? back|gets? (?:\\p{L}+ ){1,3}back', 'returned|refunded|reimbursed|given back|paid back|repaid|handed back', 'رد|سترد|رجع|سترجع|عيد|عاد|ستعيد|ستعاد', 'رد|اعاده|ارجاع|استرداد'],
  ['keep', 'keeps?|retains?', 'kept|retained', 'حتفظ|ستبقي', 'احتفاظ|استبقاء'],
  ['delete', 'deletes?|destroys?|erases?', 'deleted|destroyed|erased', 'حذف|تلف|محو|مسح', 'حذف|اتلاف|محو|مسح'],
  ['advertise', 'advertises?|publish(?:es)?|announces?', 'advertised|published|announced', 'نشر|علن', 'نشر|اعلان'],
  ['tell', 'discloses?|reveals?|tells?|pass(?:es)? on', 'disclosed|revealed|passed on', 'فصح|كشف|فشي', 'افصاح|كشف|افشاء'],
  ['end', 'terminates?|cancels?|ends?', 'terminated|cancell?ed|ended', 'نهي|لغي|فسخ', 'انهاء|الغاء|فسخ'],
  ['sublet', 'sublets?|sub-lets?', 'rented out', 'وجر(?=[^.;]{0,40}باطن)', 'تاجير(?=[^.;]{0,40}باطن)'],
  ['assign', 'assigns?|transfers?', 'assigned|transferred', 'تنازل|حيل|حول', 'تنازل|احاله|تحويل'],
  ['use', 'uses?', 'used', 'ستخدم|ستعمل', 'استخدام|استعمال'],
  ['repair', 'repairs?|fix(?:es)?|replaces?', 'repaired|fixed|replaced', 'صلح|ستبدل|رمم', 'اصلاح|استبدال|ترميم'],
  ['deliver', 'delivers?|hands? over', 'delivered|handed over', 'سلم|ورد|وصل', 'تسليم|توريد|توصيل'],
  ['renew', 'renews?|extends?', 'renewed|extended', 'جدد|تجدد|مدد|تمدد', 'تجديد|تمديد'],
  ['change', 'changes?|alters?|amends?|modif(?:y|ies)', 'changed|altered|amended|modified', 'غير|عدل|تغير', 'تغيير|تعديل'],
  ['sell', 'sells?', 'sold', 'بيع|باع', 'بيع'],
  ['include', 'includes?|covers?', 'included|covered', 'شمل|تضمن|غطي', null],
  ['charge', 'charges?', 'charged', 'حاسب|حتسب|تقاضي|ستوفي', 'تقاضي|احتساب'],
  ['copy', 'cop(?:y|ies)', 'copied', 'نسخ', 'نسخ'],
  ['remove', 'removes?|takes? away', 'removed|taken away', 'زيل|زال', 'ازاله'],
  ['enter', 'enters?', 'entered', 'دخل', 'دخول'],
  ['notify', 'notif(?:y|ies)|informs?', 'notified|informed', 'خطر|بلغ|شعر', 'اخطار|ابلاغ|اشعار'],
  ['increase', 'increases?|raises?', 'increased|raised', 'زيد|زاد|رفع', 'زياده|رفع'],
  ['reduce', 'reduces?|lowers?', 'reduced|lowered', 'خفض|خصم', 'تخفيض|خصم'],
  ['add', 'adds?', 'added', 'ضيف|ضاف', 'اضافه'],
  ['apply', 'appl(?:y|ies)', 'applied', 'سري|نطبق|طبق', 'تطبيق'],
  ['send', 'sends?', 'sent', 'رسل', 'ارسال'],
  ['correct', 'corrects?', 'corrected', 'صحح', 'تصحيح'],
  ['open', 'opens?', 'opened', 'فتح', 'فتح'],
  ['start', 'starts?|begins?', 'started|begun', 'بدا|باشر', 'بدء|مباشره'],
  ['finish', 'finish(?:es)?|completes?', 'finished|completed', 'نجز|كمل', 'انجاز|اكمال'],
  ['do', 'carr(?:y|ies) out|performs?', 'carried out|performed', 'نفذ', 'تنفيذ'],
  ['accept', 'accepts?', 'accepted', 'قبل', 'قبول'],
  ['clean', 'cleans?', 'cleaned', 'نظف', 'تنظيف'],
  ['inspect', 'inspects?|checks?', 'inspected|checked', 'فحص|عاين', 'فحص|معاينه'],
  ['sign', 'signs?', 'signed', 'وقع', 'توقيع'],
  ['buy', 'buys?|purchases?', 'bought|purchased', 'شتري', 'شراء'],
  ['bring', 'brings?', 'brought', 'حضر|جلب', 'احضار|جلب'],
  ['store', 'stores?', 'stored', 'خزن', 'تخزين'],
  ['stop', 'stops?', 'stopped', 'وقف|توقف', 'وقف|ايقاف'],
];

const ONLY = /\bonly\b|(?<!\p{L})(?:و|ف)?(?:فقط|حصرا)(?!\p{L})/u;
// "uses only water, and may use soap": the "only" of an earlier part says nothing about this verb
const exceptIn = (re, line, at) => re.test(line) && (re.test(line.replace(new RegExp(ONLY.source, 'gu'), ' ')) || ONLY.test(line.slice(Math.max(0, line.slice(0, at).search(/[^,،]*$/)))));
const EXC = /\b(?:unless|except|until|only|before|without|other than|as long as|provided|save|instead)\b/;
const EVEN = /\b(?:even (?:if|when|though)|whether or not|regardless|in any case)\b/;
const EXC_AR = /(?<!\p{L})(?:و|ف)?(?:الا|ما لم|سوي|حتي|قبل|فقط|حصرا|دون|بدون|باستثناء|بشرط|شرط|شريطه|طالما|بدلا)(?!\p{L})/u;
const EVEN_AR = /(?<!\p{L})(?:وان\s+(?:لم|كان\p{L}*|لا)|ولو|حتي\s+(?:لو|وان|اذا)|سواء|بغض النظر)(?!\p{L})/u;

// ---------- English ----------
const MODAL = [
  ['no', /\b(?:must|may|shall|can|should) (?:not|never)\b|\bcannot\b|\b(?:is|are|be) not (?:allowed|permitted|entitled) to\b|\bha(?:s|ve) no right to\b|\b(?:is|are) (?:forbidden|prohibited) (?:to|from)\b/g],
  ['free', /\bneeds? not\b|\b(?:does|do) not (?:have|need) to\b|\b(?:is|are) not (?:obliged|required|bound) to\b/g],
  ['must', /\b(?:must|shall|ha(?:s|ve) to|needs? to|undertakes? to|agrees? to)\b|\b(?:is|are) (?:obliged|required|bound) to\b/g],
  ['may', /\b(?:may|can)\b|\b(?:is|are) (?:allowed|permitted|entitled|free) to\b|\bha(?:s|ve) the right to\b/g],
  ['not', /\b(?:does|do|will|is|are) (?:not|never)\b|\bnever\b|\bno longer\b|n't\b/g],
  ['yes', /\b(?:will|is|are)\b/g],
];
const NOUN_BEFORE = /\b(?:the|an?|any|each|every|all|of|his|her|its|their|our|your|for|by|no|this|that|these|those|in|on|at|such|first|last|one|two|new|free|full|with|without|from|and the|\d+)\s+$/;
const SUB = /\b(?:if|when|whenever|unless|until|where|once|while|that|which|who|whom|whose|because|whether|after|before|than|as|what|how)\b(?![^,]*,\s)([^,]*)$/;
const FINITE = /\b(?:has|have|had|is|are|was|were|does|do|did|must|may|can|will|shall|comes?|pays?|wants?|gives?|leaves?|ends?|starts?|[a-z]{3,}ed)\b/;
function startOf(n, i) { let a = 0; for (const m of n.slice(0, i).matchAll(/[.;:!?؛](?=\s)|\n/g)) if (!/(?:^|\s)(?:no|art|\d{1,2}(?:\.\d{1,2})*)$/i.test(n.slice(Math.max(0, m.index - 6), m.index))) a = m.index + 1; return a; }
const endOf = (n, i) => { const m = /[.;؛\n](?=\s|$)/.exec(n.slice(i)); return m ? i + m.index : n.length; };

function english(n, [, present, done]) {
  const out = [];
  const seen = [];
  for (const [re, part] of [[done, true], [present, false]]) for (const m of n.matchAll(new RegExp(`(?<![\\p{L}-])(?:${re})(?![\\p{L}-])`, 'gu'))) {
    const [s, e] = [m.index, m.index + m[0].length];
    if (seen.some((x) => s < x[1] && x[0] < e)) continue;
    seen.push([s, e]);
    const a = startOf(n, s);
    const lead = n.slice(a, s);
    let last = null;
    for (const [is, r] of MODAL) for (const k of lead.matchAll(r)) { const z = k.index + k[0].length; if (!last || z > last.z || (z === last.z && k.index < last.s)) last = { is, s: k.index, z }; }
    const near = last ? lead.slice(last.z) : '';
    const far = near.trim().split(/\s+/).filter(Boolean).length;
    if (/\bnot only\b/.test(lead)) continue;
    let is;
    if (part) {
      // "is paid", "must not be paid"; "the money that he has paid" and "paid invoices" ask for nothing
      if (!last || far > 4 || /\b(?:has|have|had|been|being)\b/.test(near) || (['must', 'no', 'may', 'free'].includes(last.is) ? !/^(?:\s+\S+){0,2}\s+be\b/.test(near) : /\b(?:the|a|an|and|or)\b/.test(near))) continue;
      is = last.is;
    } else {
      if (/^\s*(?:\(?[\d.]{1,6}[).]?\s+)?$/.test(lead) || /^\s*:/.test(n.slice(e))) continue; // a heading
      if (NOUN_BEFORE.test(lead) && !/\b(?:does|do|will|must|may|can|shall)\s+$/.test(lead)) continue;
      const third = /s$/.test(m[0].split(' ')[0]) && !/^(?:pass|address)$/.test(m[0].split(' ')[0]);
      if (third) is = /\bnever\s+$/.test(lead) ? 'not' : 'yes';
      else if (/\bto\s+$/.test(lead) && !(last && near.trim() === '')) continue; // "the right day to pay"
      else if (last && last.is !== 'yes' && far <= 9 && !/,\s*(?:the|he|she|it|they|and|but)\b|\b(?:and|but)\s+(?:the|he|she|it|they)\b/.test(near)) is = last.is;
      else if (/\b(?:parties|both|they|we|you|[a-z]{3,}s)\s+(?:also\s+|then\s+)?$/.test(lead)) is = 'yes';
      else continue;
    }
    // "if he does not pay", "the goods that he sells"
    const sub = SUB.exec(lead);
    if (sub && !(last && part && FINITE.test(sub[1].slice(0, Math.max(0, sub[1].length - (lead.length - last.s)))))) continue;
    // "adds no VAT"
    if (!['no', 'not', 'free'].includes(is) && /^\s+(?:back\s+)?(?:no(?! (?:later|more|less) than)|nothing|nobody|none)\b/.test(n.slice(e))) is = 'not';
    if (!['no', 'not', 'free'].includes(is) && negatedBefore(n, last && far <= 5 ? a + last.s : s)) is = is === 'must' || is === 'may' ? 'no' : 'not';
    const line = n.slice(a, endOf(n, e));
    out.push({ is, s: part || (last && far <= 4 && !/s$/.test(m[0])) ? a + last.s : s, e, exc: exceptIn(EXC, line, s - a), even: EVEN.test(line) });
  }
  return out;
}

// ---------- Arabic ----------
const L = '(?<!\\p{L})';
const NOT_L = '(?!\\p{L})';
const MODAL_AR = [
  ['no', new RegExp(`${L}(?:و|ف)?(?:لا\\s+(?:يجوز|يحق|يمكن|يسمح)|يحظر|يمنع|ممنوع|محظور|ليس\\s+ل\\p{L}+|(?:ي|ت)متنع)${NOT_L}`, 'gu')],
  ['free', new RegExp(`${L}(?:و|ف)?(?:لا\\s+(?:(?:ي|ت)لتزم|يجب|يلزم|يتعين|(?:ي|ت)تعهد)|غير\\s+ملزم\\p{L}*)${NOT_L}`, 'gu')],
  ['must', new RegExp(`${L}(?:و|ف)?(?:يجب|(?:ي|ت)لتزم|يلزم|يتعين|(?:ي|ت)تعهد|ملزم\\p{L}*|ملتزم\\p{L}*|ينبغي|علي(?=\\s+(?:ال\\p{L}+\\s+){1,3}(?:ان|الا)\\s)|علي(?:ه|ها|هم)(?=\\s+(?:ان|الا)\\s))${NOT_L}`, 'gu')],
  ['may', new RegExp(`${L}(?:و|ف)?(?:يجوز|يحق|يمكن|يسمح|بامكان|ل(?:ه|ها|هم|كل|اي|ل\\p{L}{3,})(?=\\s+(?:(?:من\\s+)?\\p{L}+\\s+){0,2}?ان\\s))${NOT_L}`, 'gu')],
];
function modalAr(lead) {
  let last = null;
  for (const [is, re] of MODAL_AR) for (const k of lead.matchAll(re)) {
    const z = k.index + k[0].length;
    if (is === 'must' && /(?<!\p{L})(?:لا|غير)\s+(?:و|ف)?$/u.test(lead.slice(0, k.index))) continue;
    // "يحق للوكيل ان", "يجب للوكيل ان": the word before the party decides
    if (is === 'may' && /^(?:و|ف)?ل/.test(k[0]) && last && lead.slice(last.z, k.index).trim() === '') continue;
    if (!last || z > last.z) last = { is, s: k.index, z };
  }
  return last;
}
const SKIP = /(?<!\p{L})(?:و|ف)?(?:التي|الذي|الذين|اللتين|اللذين|ما|من|اذا|متي|عندما|لو|حيث|كلما|لانه|لانها|مما|لم|لما|كي|لكي|حتي|كما)\s+(?:(?:قد|كان|كانت|لا|لم)\s+)?$/u;
function arabic(n, [name, , , present, noun]) {
  const out = [];
  const put = (is, s, e, a, own = false) => { const line = n.slice(a, endOf(n, e)); const t = own ? line.replace(/(?<!\p{L})الا(?=\s+(?:ي|ت))/u, '') : line; out.push({ is, s, e, exc: exceptIn(EXC_AR, t, own ? Math.max(0, s - a - 4) : s - a), even: EVEN_AR.test(line) }); };
  for (const m of n.matchAll(new RegExp(`${L}(?:و|ف)?س?(?:ي|ت|ن)(?:${present})(?:ه|ها|هم|هما|ون|ان)?${NOT_L}`, 'gu'))) {
    const [s, e] = [m.index, m.index + m[0].length];
    const a = startOf(n, s);
    const lead = n.slice(a, s);
    const after = n.slice(e, endOf(n, e));
    if (name === 'return') {
      // "يرد على الطلب" answers it, "يعيد طلاء الجدار" paints it again
      if (/(?:ي|ت)رد/.test(m[0]) && /^\s+(?:\p{L}+\s+){0,2}?(?:علي|في|بان)(?!\p{L})/u.test(after)) continue;
      if (/(?:ي|ت)(?:عيد|عاد)/.test(m[0]) && !/^\s+(?:(?:ال\p{L}+|اليه\p{L}*|الي \p{L}+|له|لها)\s+){0,2}?(?:ال\p{L}+|\d|كامل|كل|نصف|جميع|اي|هذ\p{L}+|اليه\p{L}*|\p{L}*مبالغ)/u.test(after)) continue;
    }
    if (SKIP.test(lead)) continue;
    const an = /(?<!\p{L})(ان لا|الا|ان)\s+(لا\s+)?$/u.exec(lead);
    if (an) {
      const k = modalAr(lead);
      if (!k || lead.slice(k.z, an.index).trim().split(/\s+/).length > 5) continue;
      const neg = an[1] !== 'ان' || !!an[2];
      put(neg ? (k.is === 'must' ? 'no' : k.is === 'no' ? null : 'free') : k.is, a + k.s, e, a, true);
      continue;
    }
    put(/(?<!\p{L})(?:و|ف)?(?:لا|لن)\s+$/u.test(lead) ? 'not' : 'yes', /(?<!\p{L})(?:و|ف)?(?:لا|لن)\s+$/u.test(lead) ? a + lead.search(/\S+\s+$/u) : s, e, a);
  }
  // "يجوز لها حذف الملفات", "يلتزم بعدم استخدام"
  if (noun) for (const m of n.matchAll(new RegExp(`${L}(ب|عن\\s+)?(عدم\\s+)?(?:ال)?(?:${noun})(?:ه|ها|هم)?${NOT_L}`, 'gu'))) {
    const [s, e] = [m.index, m.index + m[0].length];
    const a = startOf(n, s);
    const lead = n.slice(a, s);
    const k = modalAr(lead);
    if (!k) continue;
    const mid = lead.slice(k.z).trim();
    const party = /^(?:(?:علي|ل)?\p{L}{0,2}(?:ه|ها|هم)?|(?:علي\s+)?(?:(?:ل|لل|ال|لاي|اي|كل|لكل|من)\p{L}*\s*){1,4})$/u.test(mid);
    if (mid && !party && !(m[1] && mid.split(/\s+/).length <= 4)) continue;
    if (/(?<!\p{L})(?:قبل|بعد|عند|مقابل|دون|بدون|حتي|لحين)(?!\p{L})/u.test(mid)) continue;
    if (name === 'return' && /اعاده$/.test(m[0]) && !/^\s+(?:ال|\d|كامل|كل|جميع|نصف)/u.test(n.slice(e))) continue;
    put(m[2] ? (k.is === 'must' ? 'no' : k.is === 'may' ? 'free' : null) : k.is, a + k.s, e, a);
  }
  return out;
}

// ---------- Words that are no verbs ----------
const ANSWERS = {
  name: 'liable',
  en: (n) => [...n.matchAll(/\b(?:is|are|be|will be|shall be)\s+(not\s+)?(?:also\s+|fully\s+)?(?:liable|responsible)\b/g)].map((m) => ({ is: m[1] || /\b(?:not|never)\s+$/.test(n.slice(0, m.index)) || negatedBefore(n, m.index) ? 'not' : 'yes', s: m.index, e: m.index + m[0].length })),
  ar: (n) => [...n.matchAll(/(?<!\p{L})(?:(?:و|ف)?(لا|لن|غير|ليس\p{L}*)\s+)?(?:(?:ي|ت)(?:كون|عد|عتبر)\s+(?:(?:ال)?\p{L}+\s+){0,3}?)?(غير\s+)?(?:مسوول\p{L}*(?<!مسووليه\p{L}*)|(?:و|ف)?(?:ي|ت)(?:تحمل|سال)(?=\s)(?=[^.;]{0,60}(?:مسووليه|عن)))(?!\p{L})/gu)].map((m) => ({ is: m[1] || m[2] ? 'not' : 'yes', s: m.index, e: m.index + m[0].length })),
};
const extra = {
  return: { en: (n) => [...n.matchAll(/\b(non-|not )?refundable\b/g)].map((m) => ({ is: m[1] ? 'not' : 'yes', s: m.index, e: m.index + m[0].length })), ar: (n) => [...n.matchAll(/(?<!\p{L})(غير\s+)?قابل\p{L}*\s+(?:للاسترداد|للرد)(?!\p{L})/gu)].map((m) => ({ is: m[1] ? 'not' : 'yes', s: m.index, e: m.index + m[0].length })) },
};

// ---------- Who pays ----------
// The usual names of the sides in a contract. The words in one row can mean one person, so they are never against each other.
const ROLES = [
  [['buyer', 'purchaser'], ['مشتري', 'مشتريه', 'مشتر']], [['seller', 'vendor'], ['بايع', 'بايعه']], [['client', 'customer'], ['عميل', 'عميله', 'زبون']], [['supplier'], ['مورد', 'مورده']], [['contractor'], ['مقاول', 'متعهد']],
  [['owner'], ['مالك', 'مالكه']], [['landlord', 'lessor'], ['موجر', 'موجره']], [['tenant', 'lessee'], ['مستاجر', 'مستاجره']], [['broker', 'agent'], ['وسيط', 'وسيطه', 'سمسار', 'وكيل', 'وكيله']], [['lender'], ['مقرض', 'مقرضه', 'داين']], [['borrower'], ['مقترض', 'مقترضه', 'مدين']],
  [['employer'], ['صاحب العمل', 'رب العمل']], [['employee', 'worker'], ['موظف', 'موظفه', 'عامل', 'عامله']], [['organiser', 'organizer'], ['منظم', 'منظمه', 'جهه المنظمه']], [['exhibitor'], ['عارض', 'عارضه']], [['guest', 'visitor'], ['ضيف', 'نزيل', 'زاير']], [['hotel'], ['فندق']],
  [['carrier', 'transporter'], ['ناقل', 'ناقله']], [['shipper', 'sender'], ['شاحن', 'مرسل']], [['publisher'], ['ناشر', 'ناشره']], [['author', 'writer'], ['مولف', 'مولفه', 'كاتب', 'كاتبه']], [['adviser', 'advisor', 'consultant'], ['مستشار', 'مستشاره', 'استشاري']], [['trainer', 'teacher', 'coach'], ['مدرب', 'مدربه', 'معلم', 'معلمه']],
  [['student', 'pupil', 'parent'], ['طالب', 'طالبه', 'ولي الامر', 'متدرب']], [['school'], ['مدرسه']], [['photographer'], ['مصور', 'مصوره']], [['sponsor'], ['راعي', 'راعيه']], [['engineer'], ['مهندس', 'مهندسه']], [['insurer'], ['مومن', 'شركه التامين']], [['company'], ['شركه']], [['centre', 'center'], ['مركز']],
  [['first party'], ['طرف الاول']], [['second party'], ['طرف الثاني']],
];
const ONE_SIDE = [['buyer', 'client', 'owner', 'employer', 'tenant'], ['seller', 'supplier', 'contractor', 'owner', 'broker', 'landlord', 'company', 'hotel', 'centre', 'school'], ['carrier', 'supplier', 'contractor', 'company']];
const R_EN = ROLES.flatMap((r) => r[0]).sort((x, y) => y.length - x.length).join('|');
const R_AR = ROLES.flatMap((r) => r[1]).sort((x, y) => y.length - x.length).join('|');
const roleOf = (w, k) => ROLES.find((r) => r[k].includes(w))?.[0][0];
const P_EN = [new RegExp(`\\b(${R_EN})\\s+(?:(?:shall|must|will|has to|is to|agrees to)\\s+)?(?:(?:also|alone|then)\\s+)?(?:pays?|bears?|covers?|settles?|reimburses?)\\b`, 'g'), new RegExp(`\\b(?:paid|borne|covered|settled)\\s+by\\s+(?:the\\s+)?(${R_EN})\\b(?!['’])`, 'g'), new RegExp(`\\bat\\s+the\\s+(?:expense|cost)\\s+of\\s+(?:the\\s+)?(${R_EN})\\b`, 'g')];
const P_AR = [new RegExp(`(?<!\\p{L})(?:و|ف)?س?(?:ي|ت)(?:دفع|سدد|تحمل|غطي)(?:ه|ها|هم|هما)?\\s+(?:ال)?(${R_AR})(?!\\p{L})`, 'gu'), new RegExp(`(?<!\\p{L})(?:و|ف)?(?:ال)?(${R_AR})\\s+(?:هو من\\s+|هي من\\s+|وحده\\s+)?س?(?:ي|ت)(?:دفع|سدد|تحمل)`, 'gu'), new RegExp(`علي\\s+(?:نفقه|حساب|عاتق)\\s+(?:ال)?(${R_AR})(?!\\p{L})`, 'gu'), new RegExp(`(?<!\\p{L})(?:و|ف)?(?:ال)?(?:اجره|اجور|تكلفه|كلفه|تكاليف|نفقات|نفقه|مصاريف|رسوم|ثمن)\\s+(?:(?!علي)\\p{L}+\\s+){0,3}علي\\s+(?:ال)?(${R_AR})(?!\\p{L})`, 'gu')];
const HE_EN = /\b(?:he|she|it|they)\s+(?:(?:shall|must|will|also|alone|then)\s+){0,2}(?:pays?|bears?|covers?)\b/;
const HE_AR = /(?<!\p{L})و?(?:هو|هي)\s+(?:من\s+|الذي\s+|التي\s+)?(?:ي|ت)(?:دفع|سدد|تحمل|غطي)(?!\p{L})/u;
// whole: { en, ar } all the text of the contract. Both sides must stand in both languages: then the two words cannot be two names of one side.
export function whoPays(en, ar, whole) {
  const [E, A] = [normal(en), normal(ar)];
  const e = E.n.toLowerCase();
  if (e.length !== E.n.length) return null;
  const read = (n, res, k) => { const l = res.flatMap((re) => [...n.matchAll(re)]).filter((m) => !(k === 0 && (SUB.test(n.slice(startOf(n, m.index), m.index)) || negatedBefore(n, m.index)))).map((m) => ({ is: roleOf(m[1], k), s: m.index, e: m.index + m[0].length })); return new Set(l.map((x) => x.is)).size === 1 ? l[0] : null; };
  // "The Contractor has the permit. He pays the fee": one side stands before the "he", so it is this one.
  const he = (n, re, all, k) => { const m = re.exec(n); if (!m) return null; const r = new Set([...n.slice(0, m.index).matchAll(all)].map((z) => roleOf(z[1], k))); return r.size === 1 ? { is: [...r][0], s: m.index, e: m.index + m[0].length } : null; };
  const [x, y] = [read(e, P_EN, 0) ?? he(e, HE_EN, new RegExp(`\\b(${R_EN})\\b`, 'g'), 0), read(A.n, P_AR, 1) ?? he(A.n, HE_AR, new RegExp(`(?<!\\p{L})(?:و|ف|ب)?(?:ال|لل)(${R_AR})(?!\\p{L})`, 'gu'), 1)];
  if (!x || !y) return null;
  const has = (role) => { const r = ROLES.find((z) => z[0][0] === role); return new RegExp(`\\b(?:${r[0].join('|')})\\b`).test(whole.en) && new RegExp(`(?<!\\p{L})(?:و|ف|ب)?(?:ال|لل|ل)?(?:${r[1].join('|')})(?!\\p{L})`, 'u').test(whole.ar); };
  const [s, t] = [E.span(x.s, x.e), A.span(y.s, y.e)];
  const places = { a: { s: s[0], e: s[1] }, b: { s: t[0], e: t[1] } };
  if (x.is === y.is) return { same: true, ...places };
  if (!has(x.is) || !has(y.is)) return null;
  // "Owner" can be the client of a builder. When the contract has both words, they are two sides.
  const both = ONE_SIDE.some((l) => l.includes(x.is) && l.includes(y.is));
  const name = (role) => new RegExp(`\\b(?:${ROLES.find((z) => z[0][0] === role)[0].join('|')})s?\\b`);
  if (both && !whole.en.split(/[.;\n]/).some((t) => name(x.is).test(t) && name(y.is).test(t))) return null;
  return { same: false, kind: 'payer', ...places, say: `English says that the ${x.is} pays, Arabic says that the ${y.is} pays` };
}

// "does not pay more than 2,000" and "pays at most 2,000" say one thing
// "is not liable, unless" and "is liable, unless": the same condition stands behind two opposite rules. "Only" turns a rule around, so it is left out.
const SAME_IF = [/\bunless\b|\bexcept (?:if|when|where|in case)\b/, /(?<!\p{L})(?:و|ف)?(?:ما لم|الا\s+(?:اذا|في حال\p{L}*))(?!\p{L})/u];
const turns = (line, k) => SAME_IF[k].test(line) && !ONLY.test(line);
const LIMIT = /^(?:\s+\S+){0,6}?\s+(?:more|less|fewer|later|longer|higher|earlier|other) than\b/;
const LIMIT_AR = /^(?:\s+\S+){0,6}?\s+(?:اكثر|اقل|ازيد|اعلي|ابعد|اطول)\s+من(?!\p{L})/u;
const neg = (x) => x.is === 'no' || x.is === 'not';
function clash(a, b) {
  if (neg(a) !== neg(b)) {
    const yes = neg(a) ? b : a;
    if (a.is === 'free' || b.is === 'free') return false;
    if (a.unless && b.unless && !a.even && !b.even) return true;
    return a.exc || b.exc ? yes.even && !(neg(a) ? a : b).even : true;
  }
  const pair = [a.is, b.is].sort().join(' ');
  return ['may must', 'free must', 'may yes'].includes(pair) && !a.exc && !b.exc;
}

// "even if the panel was old" and "إلا إذا كان اللوح قديماً": one text keeps the rule in this case, the other one gives it up
const UNLESS = /\bunless\b|\bexcept (?:if|when|where)\b/;
const UNLESS_AR = /(?<!\p{L})(?:و|ف)?(?:ما لم|الا\s+(?:اذا|ان|في حال\p{L}*))(?!\p{L})/u;
function even(e, a) {
  const [p, q, r, t] = [EVEN.exec(e), EVEN_AR.exec(a), UNLESS.exec(e), UNLESS_AR.exec(a)];
  const bare = a.replace(new RegExp(EVEN_AR.source, 'gu'), ' ').replace(/(?<!\p{L})(?:حتي|قبل)(?!\p{L})/gu, ' ');
  if (p && t && !q && !EXC.test(e.replace(/\bbefore\b|\buntil\b|\bonly (?=(?:an?|one|two|three|\d+)\b)/g, ' '))) return [p, t];
  if (r && q && !p && !t && !EXC_AR.test(bare)) return [r, q];
  return null;
}

// -> { differ: [{ kind: 'verb', verb, a: { s, e }, b: { s, e }, say }] }
export function compareVerbs(en, ar) {
  const [E, A] = [normal(en), normal(ar)];
  const [e, a] = [E.n.toLowerCase(), A.n];
  const differ = [];
  if (e.length !== E.n.length) return { differ };
  const line = (n, x, re, more) => { const t = n.slice(startOf(n, x.s), endOf(n, x.e)); const least = (n === e ? LIMIT : LIMIT_AR).test(n.slice(x.e, endOf(n, x.e))); return { ...x, is: least && neg(x) ? 'yes' : x.is, exc: x.exc ?? re.test(t), even: x.even ?? more.test(t), unless: turns(t, n === e ? 0 : 1) }; };
  for (const v of [...VERBS, null]) {
    const x = v ? [...english(e, v), ...(extra[v[0]]?.en(e) ?? [])] : ANSWERS.en(e);
    const y = v ? (x.length ? [...arabic(a, v), ...(extra[v[0]]?.ar(a) ?? [])] : []) : ANSWERS.ar(a);
    if (!x.length || !y.length || [...x, ...y].some((z) => !z.is)) continue;
    const [p, q] = [x.map((z) => line(e, z, EXC, EVEN)).sort((k, l) => k.s - l.s), y.map((z) => line(a, z, EXC_AR, EVEN_AR)).sort((k, l) => k.s - l.s)];
    const kinds = (l) => [...new Set(l.map((z) => (neg(z) ? 'no' : z.is)))].sort().join();
    let hit = null;
    // Not the same number of places: "The Tenant pays 2,000, the insurance pays the rest" can have the verb once in the other language.
    if (p.length !== q.length) continue;
    if (!kinds(p).includes(',') && !kinds(q).includes(',')) { if (clash(p[0], q[0])) hit = [p[0], q[0]]; } else if (kinds(p) !== kinds(q)) { const i = p.findIndex((z, k) => clash(z, q[k])); if (i >= 0) hit = [p[i], q[i]]; }
    if (!hit) continue;
    const [s, t] = [E.span(hit[0].s, hit[0].e), A.span(hit[1].s, hit[1].e)];
    differ.push({ kind: 'verb', verb: v ? v[0] : ANSWERS.name, a: { s: s[0], e: s[1] }, b: { s: t[0], e: t[1] }, say: `English says "${en.slice(...s).trim()}", Arabic says "${ar.slice(...t).trim()}"` });
  }
  const z = !differ.length && even(e, a);
  if (z) {
    const [s, t] = [E.span(z[0].index, z[0].index + z[0][0].length), A.span(z[1].index, z[1].index + z[1][0].length)];
    differ.push({ kind: 'verb', verb: 'even', a: { s: s[0], e: s[1] }, b: { s: t[0], e: t[1] }, say: `English says "${en.slice(...s).trim()}", Arabic says "${ar.slice(...t).trim()}"` });
  }
  return { differ };
}
