// What is this document? Decided from its own title and structure. The reason is kept in words.

import { low, fold } from './normal.js';

export const TYPES = {
  contract: 'contract', amendment: 'amendment', price_schedule: 'price schedule', quote: 'quotation', invoice: 'invoice', credit_note: 'credit note', delivery_note: 'delivery note',
  purchase_order: 'purchase order', purchase_request: 'purchase request', order: 'order', people_list: 'list of people', payment_table: 'payment table', policy: 'policy', record: 'record of work', letter: 'letter', annex: 'annex', unknown: 'unknown document',
};

// Narrow types stand before wide ones: an amendment to a contract is an amendment.
const TITLE = [
  ['amendment', /\b(?:amendment|addendum|variation order|change order|supplement(?:al|ary)? agreement|side letter)\b|(?:^|\s)(?:ملحق تعديل|ملحق (?:رقم|عقد|اتفاقيه)|تعديل (?:رقم|عقد|اتفاقيه|العقد)|اتفاقيه تعديل|ملحق للعقد)/],
  ['delivery_note', /^deliveries\b(?=.{0,40}\d)|\bdelivery (?:note|order|receipt|docket|challan)\b|\bgoods (?:received|receipt|delivery) note\b|\bpacking (?:list|slip)\b|\bgrn\b|\bacceptance (?:report|certificate)\b|سند (?:تسليم|استلام|توريد)|اذن تسليم|مذكره تسليم|محضر (?:تسليم|استلام|قبول)|بيان تسليم/],
  // What was done or said, written down after the deal: it names a contract, and it is not the contract.
  ['record', /\b(?:completion|hand-?\s?over|works?|progress|performance|commissioning|inspection|evaluation|site|service|meeting) (?:record|report|certificate|statement|minutes|protocol|sheet|act)\b|\b(?:certificate|records?|statement|minutes|protocol|act|report) (?:of|on) (?:the )?(?:\w+ )?(?:completion|works?|performance|services?|progress|meeting|hand-?\s?over|inspection)\b|^minutes\b|\btime-?\s?sheets?\b|(?:سجل|كشف) (?:ال)?ساعات|(?:^|\s)محضر(?!\p{L})|شهاده (?:ال)?(?:انجاز|اتمام|استكمال|اداء)|تقرير (?:ال)?(?:انجاز|اعمال|سير|تقدم|متابعه)|بيان (?:ال)?(?:اعمال|انجاز)/u],
  ['credit_note', /\b(?:credit|debit) (?:note|memo|memorandum)\b|اشعار (?:دائن|داين|مدين|خصم)/],
  ['invoice', /\b(?:tax |commercial |proforma |pro forma |sales |advance |final )*invoice\b|\bbill\b(?! to| of quantit)|فاتوره/],
  ['price_schedule', /\b(?:price|pricing|rate|cost|payment) (?:schedule|list|table|annex|breakdown)\b|\bschedule of (?:prices|rates)\b|\bbill of quantities\b|\bboq\b|\bcost breakdown\b|\b(?:cost|price|budget) (?:plan|sheet|overview|calculation)\b|جدول (?:ال)?(?:اسعار|كميات|تكاليف|تكلفه)|قايمه (?:ال)?اسعار|ملحق (?:ال)?اسعار/],
  ['quote', /\b(?:quotation|quote|price offer|commercial offer|proposal|offer (?:no|ref|number)|estimate|bid)\b|^offer\b|عرض (?:ال)?(?:سعر|اسعار|مالي|فني)|(?:ال)?عرض السعر/],
  ['purchase_order', /\bpurchase order\b|\blocal purchase order\b|\bl\.?p\.?o\b|\bp\.?o\.? (?:no|number|#)|امر (?:ال)?شراء/],
  ['purchase_request', /\b(?:purchase|procurement|material|internal|supply|trip|travel|event|training|expense|budget|spending|payment) (?:request|requisition|application)\b|طلب (?:ال)?(?:سفر|مهمه|صرف|تدريب)|\brequest (?:for|to) (?:the )?(?:purchase|buy|procure|order)\b|\b(?:purchase |spending |expense )?approval (?:form|request)\b|\brequest for (?:the )?approval\b|\bapproval of (?:a |the )?(?:purchase|procurement)\b|^(?:request|requisition)(?: form)?(?: (?:no|number)\b.*)?$|طلب (?:ال)?(?:شراء|اعتماد|موافقه)|نموذج (?:ال)?(?:اعتماد|موافقه)/],
  ['policy', /\b(?:(?<!\b(?:insurance|insured|motor|medical|travel) )policy|policies|regulations?|rules|guidelines|manual|procedures?|delegation of authority|authority matrix|approval matrix|(?:approval|signing|signature|authority|purchas\w+|spending|financial) limits?|limits of (?:authority|approval))\b|حدود (?:ال)?(?:صلاحيات|اعتماد|موافقه|شراء|صرف)|(?:ال)?صلاحيات (?:ال)?(?:ماليه|شراء)|سياسه|لايحه|^نظام (?:ال)?(?:مشتريات|شراء|صلاحيات|اعتماد|توقيع)|(?:ال)?ضوابط|قواعد|دليل (?:ال)?(?:مشتريات|اجراءات)|مصفوفه (?:ال)?صلاحيات/],
  ['payment_table', /\b(?:list|table|schedule|plan) of (?:the )?(?:post-?dated )?(?:cheques|checks|payments|instal?lments)\b|\b(?:cheque|check|instal?lment|payment) (?:list|plan|table)s?\b|(?:كشف|جدول|قايمه|بيان) (?:ال|ب?ال)?(?:شيكات|دفعات|اقساط)|\b(?:scholarship|stipend|payroll|salary|allowance|grant|payment)s? (?:table|list|schedule|sheet|register)\b|جدول (?:ال)?(?:منح|مكافات|رواتب|مخصصات|بدلات)|كشف (?:ال)?(?:رواتب|مكافات|منح)/],
  ['people_list', /\b(?:list|register|roster) of (?:the )?(?:students?|participants?|employees?|names|trainees?|attendees?|staff|delegates?|candidates?|persons)\b|\b(?:students?|participants?|employees?|staff|names?|trainees?|attend(?:ees?|ance)|delegates?|candidates?|passengers?) (?:list|register|roster|sheet)\b|(?:قايمه|كشف|جدول|بيان) (?:ب?(?:ال)?)?(?:اسماء|طلاب|طلبه|طالبات|مشاركين|موظفين|متدربين)|قايمه باسماء/],
  ['order', /^(?:university |rector'?s |dean'?s |internal |administrative |service |work |job |task |sales |supply |rental |hire )*(?:order|decision|decree|directive|resolution)\b|\b(?:order|decision) (?:no|number|#)|^(?:قرار|امر)(?: اداري| جامعي)?(?:$|\s)|قرار رقم|امر رقم|امر اداري/],
  ['letter', /^(?:dear\b|subject:|re:|(?:letter|invitation)\b|(?:cover|official|guarantee) letter)|^(?:الموضوع|تحيه طيبه|السيد)/],
  ['contract', /\bengagement letter\b|\bletter of engagement\b|خطاب (?:ال)?ارتباط|\b(?:(?:sub-?)?contract|agreement|memorandum of understanding|terms and conditions|lease)\b|^(?:rental|hire) of\b|\b(?:insurance|motor|medical|travel) policy\b|(?:^|\s)(?:ال)?(?:عقد|اتفاقيه|مذكره تفاهم)|(?:وثيقه|بوليصه) (?:ال)?تامين/],
];
const CHANGE = /\b(?:is|are|shall be) (?:replaced|amended|changed|increased|reduced|extended)\b|\binstead of\b|\bagree(?:d)? to (?:change|extend|increase|reduce|amend)|\b(?:increase|reduce|raise)[sd]? (?:the )?(?:contract )?(?:price|value|amount)|\bis read as\b|تعدل|يعدل|تعديل|بدلا من|زياده قيمه|تمديد|يستبدل|ليصبح|لتصبح|(?:^|\s)و?[يت]صبح(?!\p{L})|اتفق\S*(?: \S+){0,2} علي (?:زياده|تخفيض|تغيير|رفع|خفض|اضافه|الغاء)|\bbecomes?\b/u;
const ANNEX = /^(?:annex|appendix|attachment|enclosure|schedule)\b|^(?:ال)?(?:ملحق|مرفق)(?![\p{L}])/u;
// "Contract No.: 14" inside an invoice names another document. It is not a title.
const NAMED = '(?:(?:the )?(?:contract|agreement|order|purchase order|(?:purchase )?request|po|p\\.o\\.|invoice|quotation|quote|amendment|delivery note|policy|ref(?:erence)?|our ref|your ref)\\s*(?:no\\.?|number|ref\\.?|date|#)?|(?:رقم|تاريخ|مرجع) (?:ال)?\\S+)';
const CITES_PLAIN = new RegExp(`^${NAMED}\\s*[:.]?\\s*\\S*\\d`);
const CITES = new RegExp(`^${NAMED}\\s*:`);
const NAMED_ONLY = /^(?:the )?(?:engagement letter|contract|agreement|order|purchase order|po|p\.o\.|invoice|quotation|quote|decision|(?:ال)?(?:عقد|قرار|امر|امر الشراء|اتفاقيه|فاتوره))(?: (?:no\.?|number|ref\.?|رقم))?\s*:?$/;
const UNDER = /^(?:to|under|as per|ref|reference|according to|annex \d+ to|pursuant to|related to|in reference to|الي|وفقا|بموجب|المرجع)(?![\p{L}])/u;

// "Payments under Order No. 7", "List to Contract No. 5", "محضر أعمال للعقد رقم 5": the words before the citation name the
// document, the number belongs to another one. Returns the words before the citation, or null when nothing is cited.
const CITED_EN = /^(.*?\p{L}{3}.*?)[\s,;:(-]+(?:to|under|for|per|with|from|by|on|of|against|according to|pursuant to|(?:attached|enclosed|related|relating|belonging|annexed) (?:to|with)|in respect of)\s+(?:the |our |your |this )?(?:(?!(?:to|under|for|per|with|from|by|on|of|against)\b)[a-z][a-z-]* ){0,3}?(?:contract|agreement|order|decision|decree|resolution|invoice|lease|p\.?o\.?)(?=[^\p{L}]*(?:(?:no|nos|nr|number|ref|dated|of) ?[.:#]?\s*\S*\d|\S*\d))/iu;
const CITED_AR = /^(.*?\p{L}{3}.*?)(?:[\s,،:(-]+(?:وفق|وفقا|بموجب|بشان|بخصوص|بناء|حسب|طبقا|استنادا|الي|تابعه?|التابعه?|المرفقه?|مرفقه?|الملحقه?|ملحقه?|الخاصه?|خاصه?|ضمن|علي|عن|من)\s+(?:علي |ل)?|\s+(?=لل?\p{L}|ب)|\s*[،,:(-]\s*(?=ال))(?:ل|لل|ب|بال|ال)?(?:عقد|قرار|امر|اتفاقيه)(?!\p{L})[^\d]{0,40}?(?:رقم|المورخ|بتاريخ|\d)/u;
export function beforeCitation(line) {
  const t = low(line).trim();
  const m = CITED_EN.exec(t) ?? CITED_AR.exec(t);
  if (m) return m[1].trim();
  // "Deliveries in March 2027, contract WD-5"
  const c = /^(\p{L}{4,}[^,;:]{4,60})[,;]\s*(?:the )?(?:[\p{L}'’]+ ){0,2}(?:contract|agreement|(?:purchase )?order|عقد|(?:ال)?اتفاقيه|(?:ال)?عقد)\s*(?:(?:no|nr|number|رقم)\.?\s*)?\S*\d\S*(?:\s+(?:of|dated|from|بتاريخ)\s+.{4,24})?$/u.exec(t);
  return c && !/contract|agreement|order|invoice|عقد|اتفاقيه|امر|قرار|فاتوره/.test(c[1]) ? c[1].trim() : null;
}
// "العقد رقم 5" with the article is "the contract No. 5", said about another document. A title has no article.
const THE_AR = /^(?:ال(?:عقد|قرار|امر|اتفاقيه|طلب|فاتوره|سند)|(?:طلب|امر|عرض|سند|عقد|فاتوره) ال\p{L}{3,})(?!\p{L})[^\d]{0,30}?(?:رقم|\d)/u;
const MESSAGE = /^(from|to|cc|date|sent|subject|re|من|الي|التاريخ|الموضوع)\s*:/;

// Lists and tables: what they hold says what they are.
const LISTING = /^(?:the |monthly |annual )?(?:\p{L}[\p{L}'-]* ){0,3}?(?:list|table|register|roster|sheet|payments?|calculation|overview|statement)(?!\p{L})|^(?:ال)?(?:كشف|جدول|قايمه|بيان|المدفوعات|مدفوعات)(?!\p{L})/u;

const PAYS = /\b(?:payments?|stipends?|scholarships?|salar(?:y|ies)|wages|overtime|allowances?|grants?|remunerations?|fees)\b|مدفوعات|مكافات|منح|رواتب|اجور|بدلات|مخصصات/;

export function documentType(doc) {
  const first = doc.passages.filter((g) => g.part === 'body' && g.text.trim()).slice(0, 14);
  const head = doc.passages.filter((g) => g.part === 'header' && g.text.trim()).slice(0, 4);
  const votes = [];
  const list0 = (doc.sections || []).find((s) => s.kind === 'people');
  // "Order | 75-P" in a table of facts under another title is a line about another document.
  // "From: ... Subject: order LT-204" is a message about the order, not the order. A quotation can come as a message.
  const top = first.flatMap((g) => (g.table ? [] : g.text.split('\n'))).slice(0, 8).map((x) => MESSAGE.exec(low(x).trim())?.[1]).filter(Boolean);
  // An invoice can say "From: ... To: ..." too. A message begins with such a line or has a subject.
  const head0 = low(first.find((g) => g.text.trim())?.text.trim().split('\n')[0] ?? '');
  const message = new Set(top).size >= 2 && top.some((x) => /^(?:from|subject|re|من|الموضوع)$/.test(x)) && (top.some((x) => /^(?:subject|re|الموضوع)$/.test(x)) || MESSAGE.test(head0) || /^(?:memo|memorandum|e-?mail|message|letter|note|مذكره|رساله)\b|^(?:مذكره|رساله)/.test(head0));
  const pairCell = (g, i) => { if (!g.table || i < 1) return false; const next = first.find((x) => x.table === g.table && x.r === g.r && x.c > g.c); return !!next && /\d/.test(next.text) && NAMED_ONLY.test(low(g.text.split(/\s+\/\s+/)[0]).trim()); };
  first.forEach((g, i) => {
    if (pairCell(g, i) && first.slice(0, i).some((x) => LISTING.test(low(x.text).trim()) || TITLE.some(([k, re]) => k !== 'letter' && re.test(low(x.text))))) return;
    for (const line of g.text.split('\n').slice(0, 3)) {
      // "Annex 2 to Order No. 118-S. Scholarship table": the words after the citation name the document.
      const t = low(line).trim().replace(/^(?:annex|appendix|attachment|schedule|enclosure|(?:ال)?ملحق|مرفق)\s*(?:no\.?|رقم)?\s*(?:\(?[\p{L}\d]{1,3}\)?\s*)?(?:to|of|ل|ب)\s*.*?\d\S*?[.,:;-]?(?:\s+(?=[-–:]?\s*\p{L}{3})|$)/u, '');
      if (!t || t.length > 130) continue;
      // Sentences are not titles.
      if (/[.;]\s+\S/.test(t.replace(/\b(?:no|nos|nr|ref|dr|prof|eng|mr|mrs|ms|st|co|ltd|annex)\./g, '')) || (t.length > 90 && !g.bold && !g.heading)) continue;
      const loud = g.bold || g.heading || line === line.toUpperCase();
      // "DELIVERY NOTE No. DN-118" as the first line of a text file is its title.
      const shout = (i === 0 && !g.table) || /^[^\p{Ll}]*\p{Lu}{4}[^\p{Ll}]*(?:\s(?:No|Nr|Ref)\b|$)/u.test(line.trim());
      const own = beforeCitation(t);
      // "Course on fire safety, 1 to 3 March, Order No. 41" under the title
      const aside = i > 0 && !g.bold && !g.heading && /\p{L}{3}.*[,;(]\s*(?:contract|agreement|order|decision|purchase order|p\.?o\.?|(?:ال)?عقد|(?:ال)?قرار|(?:ال)?امر)\s*(?:(?:no|number|رقم)\b\.?|#)?\s*:?\s*\S*\d/u.test(t);
      const cited = (aside || CITES.test(t) || UNDER.test(t) || (i > 0 && THE_AR.test(t)) || (CITES_PLAIN.test(t) && !loud && !shout)) && !(g.bold && i === 0);
      let named = false;
      for (const [type, re] of TITLE) {
        const m = re.exec(own ?? t);
        if (!m) continue;
        named = true;
        if (cited && type !== 'amendment') break;
        if (message && (MESSAGE.test(t) || !loud) && !['quote', 'letter'].includes(type) && !(type === 'purchase_request' && /^(?:memo|memorandum|internal memo|note|مذكره)/.test(head0))) break;
        let w = 10 - Math.min(i, 9) * 0.8;
        if (loud) w += 4;
        if (g.table && i > 2) w -= 4;
        if (/:\s*\S/.test(t) && !/^\S+ (?:no|number)/.test(t)) w -= 3;
        // "Price Schedule to Contract No. 14": the words before "to" name the document.
        votes.push({ type, w, line: line.trim(), at: g.id });
        break;
      }
      // "Overtime list, March 2027" and "Payments under Order No. 7" over a table with names
      const pays = !list0 && PAYS.test(own ?? t) && (doc.sections || []).some((s) => s.at.amount >= 0);
      if (!named && !cited && (list0 || pays) && i < 3 && LISTING.test(own ?? t)) votes.push({ type: pays || list0.at.amount >= 0 ? 'payment_table' : 'people_list', w: 10 - i * 0.8 + (loud ? 4 : 0), line: line.trim(), at: g.id });
    }
  });
  // "Schedule A" over a table with prices: the words below it ("Contract No. 5") name the contract that it belongs to.
  const priced = (doc.sections || []).some((s) => s.kind === 'items' && s.at.price >= 0 && s.lines.length > 0);
  const f0 = first.find((g) => g.text.trim());
  if (priced && f0 && /^(?:schedule|annex|appendix|(?:ال)?ملحق|(?:ال)?جدول|(?:ال)?مرفق)\s*(?:(?:no\.?|رقم)\s*)?\(?[\p{L}\d]{0,2}\)?(?!\p{L})(?:$|\s*[-–:.,/|])/u.test(low(f0.text).trim()) && f0.text.length < 90 && beforeCitation(f0.text) === null && !votes.some((v) => v.at === f0.id)) votes.push({ type: 'price_schedule', w: 14, line: f0.text.trim().split('\n')[0], at: f0.id });
  // A memo "Subject: purchase of two mowers" asks for a purchase.
  if (message && /^(?:memo|memorandum|internal memo|مذكره)/.test(head0)) { const g = first.find((x) => /^(?:subject|re|الموضوع)\s*:\s*(?:request|purchase|procurement|buying|شراء|طلب|توريد)(?!\p{L})/u.test(low(x.text).trim())); if (g) votes.push({ type: 'purchase_request', w: 9, line: g.text.trim().split('\n')[0], at: g.id }); }
  // "ملحق رقم 1 للعقد" and "Annex 2 to the contract" can be a list of prices or a change of the contract. The words of a change decide.
  const under = first.slice(0, 5).find((g) => ANNEX.test(low(g.text).trim()) && /contract|agreement|عقد|اتفاقيه/.test(low(g.text)) && g.text.length < 130);
  if (under && CHANGE.test(low(doc.passages.slice(0, 60).map((g) => g.text).join('\n')))) votes.push({ type: 'amendment', w: 13, line: under.text.trim().split('\n')[0], at: under.id });
  for (const g of head) {
    const t = low(g.text);
    for (const [type, re] of TITLE) if (re.test(t)) { if (!CITES.test(t) && !UNDER.test(t) && !CITES_PLAIN.test(t)) votes.push({ type, w: 4, line: g.text.trim().split('\n')[0], at: g.id, header: true }); break; }
  }
  const name = fold(doc.file.replace(/^.*[\\/]/, '').replace(/\.[a-z0-9]+$/i, ''));
  let byName = null;
  for (const [type, re] of TITLE) if (re.test(name)) { byName = type; break; }

  // Structure
  const S = doc.sections || [];
  const limits = S.find((s) => s.kind === 'rules');
  const people = S.find((s) => s.kind === 'people');
  const goods = S.find((s) => s.kind === 'items');
  const text = low(doc.passages.slice(0, 400).map((g) => g.text).join('\n'));
  const count = (re) => (text.match(re) || []).length;
  const structure = [];
  if (limits && !S.some((s) => s.kind === 'items')) structure.push(['policy', 3, 'its table says who may approve an amount']);
  if (goods?.at.qtyDelivered >= 0) structure.push(['delivery_note', 3, 'its table has a column for delivered quantities']);
  if (people && people.at.amount >= 0) structure.push(['payment_table', 3, 'its table has names and amounts']);
  else if (people) structure.push(['people_list', 3, 'its table is a list of names']);
  if (goods && goods.at.price >= 0) structure.push(['price_schedule', 1.5, 'its table has quantities and unit prices']);
  const parties = count(/\b(?:the parties|this (?:contract|agreement)|either party|other party|hereinafter)\b|هذا العقد|هذه الاتفاقيه|الطرف(?:ان|ين)|اي طرف/g);
  if (parties >= 2) structure.push(['contract', Math.min(4, 1 + parties * 0.7), 'it speaks of "the Parties" and "this contract"']);

  const score = {};
  for (const v of votes) if (!score[v.type] || score[v.type].w < v.w) score[v.type] = v;
  const rank = Object.values(score).map((v) => {
    let w = v.w;
    if (byName === v.type) w += 2;
    for (const [t, k] of structure) if (t === v.type) w += k;
    return { ...v, w };
  });
  // The narrow type wins over "contract" when both words stand in the title area.
  for (const v of rank) if (v.type === 'contract' && rank.some((x) => x.type !== 'contract' && x.type !== 'letter' && x.w >= v.w - 4)) v.w -= 5;
  rank.sort((a, b) => b.w - a.w);
  const best = rank[0];
  if (best && best.w >= 3) {
    let { type } = best;
    // "To ..., Sponsorship agreement SP-12, Thank you ..., With best regards": a letter about the contract
    const bestG = doc.passages.find((g) => g.id === best.at);
    const closing = doc.passages.filter((g) => g.part === 'body' && g.text.trim()).slice(-4).some((g) => /^(?:(?:with )?(?:(?:best|kind|warm) )?regards|(?:with )?best wishes|yours (?:sincerely|faithfully|truly)|sincerely|respectfully)\b|^(?:مع (?:خالص )?(?:ال)?(?:تحيه|شكر|تقدير|تحيات)|وتفضلوا)/.test(low(g.text).trim()));
    if (type === 'contract' && !bestG?.bold && !bestG?.heading && closing && first.slice(0, 8).some((g) => /^(?:to\b|dear\b|attention\b|attn\b|الي |السيد|الساده)/.test(low(g.text).trim()))) return { type: 'letter', sure: true, reason: 'It is written to a person and ends with a greeting.', at: first[0].id };
    if (['people_list', 'record'].includes(type) && people?.at.amount >= 0) type = 'payment_table';
    const s = structure.find(([t]) => t === type);
    return { type, sure: best.w >= 7 || byName === type, reason: `The ${best.header ? 'page header' : 'title'} says "${best.line.slice(0, 90)}"${s ? ' and ' + s[2] : ''}.`, at: best.at };
  }
  if (byName && !message) return { type: byName, sure: false, reason: `The file name says "${name}". The text has no clear title.`, at: null };
  structure.sort((a, b) => b[1] - a[1]);
  if (structure.length && structure[0][1] >= 2) return { type: structure[0][0], sure: false, reason: `There is no clear title, but ${structure[0][2]}.`, at: null };
  if (message) return { type: 'letter', sure: true, reason: 'It starts like a message, with a sender and a subject.', at: first[0].id };
  const annex = first.slice(0, 4).find((g) => (ANNEX.test(low(g.text).trim()) || (goods?.at.price >= 0 && /^(?:specification|spec|(?:ال)?مواصفات|(?:ال)?مواصفه)(?!\p{L})/u.test(low(g.text).trim()))) && g.text.length < 130);
  if (annex) return { type: goods?.at.price >= 0 ? 'price_schedule' : 'annex', sure: false, reason: `The title says "${annex.text.trim().split('\n')[0].slice(0, 90)}".`, at: annex.id };
  return { type: 'unknown', sure: false, reason: 'No title and no known structure was found.', at: null };
}
