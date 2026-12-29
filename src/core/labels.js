// "Transit time: 26 days" in the order and "Transit time: 28 days" in the booking: two papers of one deal give one value the same
// label. The agent does not have to know what the label means: the same words stand for the same thing.
// Also the day of an event in its programme, and the serial numbers of goods in two lists.

import { evidence } from './facts.js';
import { fold, low } from './normal.js';
import { passageOf } from './read.js';
import { cellNumber, plainSums } from './tables.js';
import { STATUS as S, itemsOf, titleOf } from './checks.js';
import { takeCheques } from './cheques.js';
import { agreed } from './changes.js';
import { countsAt } from './counts.js';
import { sayDate } from './dates.js';
import { plural, short } from './say.js';

const LINE = /^[ \t]*(?:\d{1,2}(?:\.\d{1,2})*[.)]?[ \t]+|[-•*–][ \t]*)?(\p{L}[^:\n\d]{1,48}?)[ \t]*:[ \t]+(\S[^\n]*)$/gmu;
const SMALL = new Set('the of for and a an in at by al is per our your their this each to من في علي الي و عن'.split(' '));
// Labels that every paper has with a value of its own, and labels that other checks read
const OWN = /^(?:dates?|day|no|nos|number|numbers|ref|reference|subject|re|from|to|attn|attention|tel|telephone|phone|mobile|fax|e?mail|web|website|page|pages|sheet|total|subtotal|sum|grand|net|gross|vat|tax|trn|amount|price|value|cost|qty|quantity|address|box|po|iban|swift|bank|account|branch|invoice|order|contract|agreement|quotation|quote|offer|note|notes|version|revision|rev|copy|id|code|signed|signature|name|position|title|prepared|checked|approved|item|items|line|month|year|period|week|balance|paid|payment|payments|due|payable|credit|debit|discount|weight|rate|fee|unit|licen[cs]e|registration|trade|passport|delivery|deliver|issue|issued|valid|validity|expiry|page|annex|appendix|attachment|enclosure|cc|time|hour|hours|start|end|تاريخ|رقم|رقمه|يوم|الموضوع|موضوع|السيد|هاتف|جوال|فاكس|بريد|صفحه|مجموع|اجمالي|صافي|ضريبه|قيمه|مضافه|مبلغ|سعر|كميه|عدد|عنوان|حساب|بنك|فاتوره|امر|شراء|عقد|اتفاقيه|عرض|ملاحظه|ملاحظات|اسم|توقيع|شهر|سنه|فتره|اسبوع|رصيد|دفع|دفعه|خصم|وزن|وحده|رخصه|جواز|تسليم|اصدار|صلاحيه|بند|بدايه|نهايه|وقت|ساعه)$/;
const word = (w) => w.replace(/^ال(?=\p{L}{3})/u, '').replace(/(?<=[a-z]{3})(?<!s)s$/, '');
export function labelKey(label) {
  const w = low(label).replace(/\([^)]*\)/g, ' ').split(/[^\p{L}\p{M}]+/u).filter((x) => x && !SMALL.has(x)).map(word);
  return !w.length || w.length > 6 || w.every((x) => OWN.test(x)) ? null : [...new Set(w)].sort().join(' ');
}

const BUSY = new Set(['issue', 'signed', 'ref_date', 'valid', 'due', 'vat', 'old_total', 'limit']);
// -> Map(key -> { label, at, s, e, sig, say }). A label with two values in one paper says nothing.
export function labelled(doc) {
  const out = new Map();
  const put = (label, at, s, e) => {
    const key = labelKey(label);
    if (!key) return;
    const text = passageOf(doc, at).text.slice(s, e);
    if (text.length > 90 || text.split(/\s+/).length > 14) return;
    const facts = doc.facts.filter((f) => f.at === at && f.s >= s && (f.e ?? s) <= e && ['date', 'money', 'number', 'count', 'percent', 'duration'].includes(f.type)).sort((a, b) => a.s - b.s);
    if (facts.some((f) => BUSY.has(f.role) || f.limit || f.refCode || f.partial || f.ambiguous || f.invalid || f.hijri || f.soft)) return;
    let sig = facts.map((f) => (f.type === 'date' ? ['date', f.iso] : f.type === 'percent' ? ['%', f.value] : f.type === 'duration' ? [`${f.working ? 'working ' : ''}${f.unit}`, f.value] : ['n', f.value]));
    if (!sig.length) { const g = passageOf(doc, at); const n = s === 0 && e === g.text.length && !g.date ? cellNumber(g) : null; if (n) sig = [[n.percent ? '%' : 'n', n.value]]; }
    const measure = !sig.length || facts.every((f) => ['number', 'money'].includes(f.type) && !f.currency) ? /^\s*(\d[\d,]*(?:\.\d+)?)\s*(km|kms|kg|kgs|m2|m²|sqm|sq\.? ?m|m|cm|mm|tons?|tonnes?|lit(?:re|er)s?|l|kwh|kw|hp|كم|كغ|كجم|متر(?: مربع)?|طن|لتر|كيلومتر)\.?\s*$/iu.exec(low(text)) : null;
    if (measure) sig = [[measure[2].replace(/s$/, ''), Number(measure[1].replace(/,/g, ''))]];
    // A number that the facts do not know ("Flight EK 203", "Model X-20") is a name.
    const rest = facts.reduceRight((t, f) => t.slice(0, f.s - s) + ' ' + t.slice(f.e - s), text);
    if (!sig.length || sig.length > 4 || (!measure && facts.length && /\d/.test(rest))) return;
    const x = { label: label.trim(), at, s, e, sig, facts, say: text.trim().replace(/[.;,]$/, ''), money: facts.some((f) => f.type === 'money') };
    out.set(key, out.has(key) && String(out.get(key)?.sig) !== String(sig) ? null : out.get(key) ?? x);
  };
  for (const g of doc.passages) {
    if (g.part && g.part !== 'body') continue;
    if (!g.table) for (const m of g.text.matchAll(LINE)) { const s = m.index + m[0].length - m[2].length; put(m[1], g.id, s, s + m[2].trimEnd().length); }
  }
  for (const t of doc.tables) for (const row of t.rows) {
    const c = row.filter((id) => id && passageOf(doc, id).text.trim());
    if (c.length !== 2 || row.length > 3) continue;
    const [a, b] = c.map((id) => passageOf(doc, id));
    if (/\d/.test(a.text) || a.text.length > 50 || !/\d/.test(b.text) || b.text.includes('\n')) continue;
    put(a.text.replace(/[:\s]+$/, ''), b.id, 0, b.text.length);
  }
  return new Map([...out].filter(([, x]) => x));
}
const shape = (x) => x.sig.map(([k]) => k).join('|');
const base = (w) => word(w.replace(/^(?:goes|going|gone|went)$/, 'go')).replace(/(?<=[a-z]{4})(?:ing|ed)$/, '').replace(/^(?:وال|بال|لل|ال)(?=\p{L}{3})/u, '');
const toks = (t) => low(t).split(/[^\p{L}\p{M}]+/u).filter((x) => x && !SMALL.has(x)).map(base);
const unitsOf = (f) => (f.type === 'date' ? ['date', f.iso] : f.type === 'percent' ? ['%', f.value] : f.type === 'duration' ? (f.unit === 'year' ? ['month', f.value * 12] : f.unit === 'week' ? ['day', f.value * 7] : [f.unit, f.value]) : f.type === 'money' ? ['money', f.value] : null);
// "Go-live | 30 June 2027" in the minutes and "The system goes live on 30 June 2027" in the contract.
// The sentence has all words of the label and one value of this kind. A label of one common word is not enough.
function inSentence(doc, x) {
  if (x.facts.length !== 1) return null;
  const [k, v] = unitsOf(x.facts[0]) ?? [];
  const key = toks(x.label.replace(/\([^)]*\)/g, ' '));
  const own = key.filter((w) => !OWN.test(w));
  if (!k || !own.length || (own.length < 2 && (k === 'money' || own[0].length < 5))) return null;
  const hits = [];
  for (const g of doc.passages) {
    if (g.table || (g.part && g.part !== 'body')) continue;
    for (const m of g.text.matchAll(/[^.;؛\n]+(?:\.(?=\S)[^.;؛\n]*)*/gu)) {
      const has = new Set(toks(m[0]));
      if (!key.every((w) => has.has(w))) continue;
      const l = doc.facts.filter((f) => f.at === g.id && f.s >= m.index && f.e <= m.index + m[0].length && unitsOf(f)?.[0] === k && !f.limit && !f.soft && !f.partial && !f.ambiguous && !f.invalid && !BUSY.has(f.role));
      if (l.length > 1) return null;
      if (l.length) hits.push(l[0]);
    }
  }
  if (!hits.length || new Set(hits.map((f) => String(unitsOf(f)))).size > 1) return null;
  const f = hits[0];
  return { label: x.label, at: f.at, s: f.s, e: f.e, same: unitsOf(f)[1] === v, say: passageOf(doc, f.at).text.slice(f.s, f.e), money: k === 'money' };
}
const crossed = (a, b) => { const [A, B] = [labelled(a), labelled(b)]; const out = []; for (const [k, x] of A) if (!B.has(k)) { const y = inSentence(b, x); if (y) out.push([x, y]); } for (const [k, y] of B) if (!A.has(k)) { const x = inSentence(a, y); if (x) out.push([{ ...x, same: undefined }, { ...y, same: x.same }]); } return out; };
export const hasLabels = (a, b) => { if (crossed(a, b).length || sameRows(a, b).length || textRows(a, b).length || listRows(a, b).length || sameNames(a, b).length || takeCheques(a, b)) return true; const B = labelled(b); return B.size > 0 && [...labelled(a)].some(([k, x]) => B.has(k) && shape(B.get(k)) === shape(x)); };

// ---------- Rows with a day ----------
// "Draft report | 15 April 2027" in the contract and in the plan of the project
const DAY_OUT = /actual|invoice|\bpaid\b|receiv|signed|issued|fact|birth|expir|فعلي|فاتوره|استلام|اصدار|ميلاد|انتهاء/;
function dayRows(doc) {
  const out = new Map();
  for (const t of doc.tables) {
    const cell = (r, c) => (t.rows[r]?.[c] ? passageOf(doc, t.rows[r][c]) : null);
    const dateIn = (g) => { const l = g && g.text.length < 40 ? doc.facts.filter((f) => f.at === g.id && f.type === 'date' && f.iso && !f.partial && !f.ambiguous && !f.invalid) : []; return l.length === 1 ? l[0] : null; };
    const wide = Math.max(0, ...t.rows.map((r) => r.length));
    const cols = [...Array(wide).keys()].filter((c) => t.rows.filter((_, r) => r && dateIn(cell(r, c))).length >= Math.max(2, (t.rows.length - 1) * 0.5));
    if (cols.length !== 1 || DAY_OUT.test(low(cell(0, cols[0])?.text ?? ''))) continue;
    t.rows.forEach((row, r) => {
      const f = r ? dateIn(cell(r, cols[0])) : null;
      const name = row.map((id, c) => (c !== cols[0] && id ? passageOf(doc, id) : null)).find((g) => g && /\p{L}{3}/u.test(g.text) && g.text.length < 90 && !cellNumber(g));
      const key = f && name ? fold(name.text) : null;
      if (key) out.set(key, out.has(key) && out.get(key)?.f.iso !== f.iso ? null : { f, label: name.text.trim() });
    });
  }
  return new Map([...out].filter(([, x]) => x));
}
const sameRows = (a, b) => { const B = dayRows(b); return B.size ? [...dayRows(a)].filter(([k]) => B.has(k)).map(([k, x]) => [x, B.get(k)]) : []; };

// "The concept is ready by 15 October 2027, the detailed design by 20 December 2027", and a table with these rows
const FILLER = new Set('the and for with from per all our your من الي علي مع في'.split(' '));
const stemWord = (w) => w.replace(/^و?(?:ال|لل)(?=\p{L}{3})/u, '').replace(/(?<=[\u0621-\u064A]{3})ه$/u, '').replace(/(?<=[a-z]{3})(?<!s)s$/, '');
// "the final match on 20 February": the words between the name and the day
const ON_DAY = new Set('on is was will be are takes take took place held planned set fixed for at the of a an in day date sunday monday tuesday wednesday thursday friday saturday يوم بتاريخ تاريخ في هو هي سيكون ستكون يكون يقام تقام اقيم اقيمت سيقام ستقام يعقد تعقد احد اثنين ثلاثاء ثلاثا اربعاء اربعا خميس جمعه جمع سبت موافق'.split(' '));
const NO_NAME = /^(?:contract|agreement|order|invoice|offer|quotation|quote|letter|e?mail|meeting|call|visit|payment|deliver\w*|date|start\w*|end\w*|begin\w*|until|from|month|week|year|sign\w*|dated|later|than|by|before|after|not|report|request|decision|minutes|note|period|time|work|service|goods|عقد|اتفاقي|طلب|فاتور|عرض|سعر|خطاب|رسال|اجتماع|زيار|دفع|تسليم|بداي|نهاي|حتي|من|الي|قبل|بعد|توقيع|محضر|قرار|شهر|سن|مده|فتر|عمل|خدم|بضاع|يبدا|تبدا|ينتهي|تنتهي|موعد|اقصا|اقصاه|لا|يتجاوز)$/;
const dayNames = (doc) => {
  const out = new Map();
  for (const f of daysOf(doc, (x) => !['issue', 'due', 'valid', 'signed'].includes(x.role))) {
    const t = passageOf(doc, f.at).text;
    if (passageOf(doc, f.at).table && t.length < 60) continue;
    const a = Math.max(0, ...[...t.slice(0, f.s).matchAll(/[.;؛:،,](?=\s)|\n/g)].map((m) => m.index + 1), ...doc.facts.filter((y) => y.type === 'date' && y.at === f.at && y.e <= f.s).map((y) => y.e));
    const seg = t.slice(a, f.s);
    if (!/(?:\bon|\bis|(?:^|\s)(?:يوم|بتاريخ|في))\s*(?:\p{L}+(?:day|,)?,?\s*)?(?:the\s*)?$/iu.test(low(seg))) continue;
    const words = seg.trim().split(/\s+/).filter((x) => fold(x));
    while (words.length && ON_DAY.has(stemWord(fold(words[words.length - 1])))) words.pop();
    const w = words.map((x) => stemWord(fold(x))).filter(Boolean);
    const two = w.slice(-2).filter((x) => x.length > 2);
    if (two.length < 2 || two.some((x) => NO_NAME.test(x) || FILLER.has(x) || ON_DAY.has(x) || /\d/.test(x))) continue;
    const key = two.join(' ');
    out.set(key, out.has(key) && out.get(key)?.f.iso !== f.iso ? null : { f, label: words.slice(-2).join(' ') });
  }
  return new Map([...out].filter(([, x]) => x));
};
const sameNames = (a, b) => { const B = dayNames(b); return B.size ? [...dayNames(a)].filter(([k]) => B.has(k)).map(([k, x]) => [x, B.get(k), k]) : []; };
function textRows(deal, paper) {
  const B = dayRows(paper);
  if (!B.size) return [];
  const A = dayRows(deal);
  const names = [...B].filter(([k]) => !A.has(k)).map(([k, y]) => ({ k, y, w: k.split(' ').filter((w) => w.length > 2 && !FILLER.has(w)).map(stemWord) })).filter((n) => n.w.length);
  const out = new Map();
  for (const g of deal.passages) {
    if (g.table) continue;
    const D = deal.facts.filter((f) => f.type === 'date' && f.at === g.id && f.iso && !f.partial && !f.ambiguous && !f.invalid && f.role !== 'issue').sort((x, y) => x.s - y.s);
    D.forEach((f, i) => {
      const cut = Math.max(0, ...[...g.text.slice(0, f.s).matchAll(/[.;؛](?=\s)|\n/g)].map((m) => m.index + 1), i ? D[i - 1].e : 0);
      const text = g.text.slice(cut, f.s);
      // "a bonus after the final match on 20 February": the day belongs to the words right before it.
      const last = fold(text).split(' ').map(stemWord).filter((w) => w && !ON_DAY.has(w)).slice(-3);
      const far = /\bpay|\bpaid|invoice|after|before|\buntil\b|دفع|تسدد|فاتوره|بعد|قبل/;
      const seg = far.test(low(text)) ? (far.test(low(text).trim().split(/\s+/).slice(-3).join(' ')) ? null : new Set(last)) : new Set(fold(text).split(' ').map(stemWord));
      if (!seg) return;
      const hit = names.filter((n) => n.w.every((w) => seg.has(w))).sort((x, y) => y.w.length - x.w.length);
      if (!hit.length || (hit[1] && hit[1].w.length === hit[0].w.length)) return;
      out.set(hit[0].k, out.has(hit[0].k) && out.get(hit[0].k)?.[0].f.iso !== f.iso ? null : [{ f, label: hit[0].y.label }, hit[0].y]);
    });
  }
  return [...out.values()].filter(Boolean);
}

// ---------- A number of things and their list ----------
// "The Contractor services 6 analysers. The list is in Annex A", and a table with the heading "Analyser"
const bone = (w) => low(w).replace(/^ال(?=\p{L}{3})/u, '').replace(/ies$/, 'y').replace(/(?<=x|s|sh|ch|z)es$/, '').replace(/(?<=[a-z]{3})s$/, '').replace(/(?:ات|ه)$/u, '');
const LISTED = /\b(?:list(?:ed)?|annex|appendix|schedule|attach(?:ed|ment)|enclosed)\b|(?:^|\s)(?:ال)?(?:قايمه|كشف|ملحق|مرفق|جدول)/;
function listRows(deal, d) {
  if (!['annex', 'unknown', 'other', 'record'].includes(d.type)) return [];
  const out = [];
  const plain = plainSums(d);
  // A service report also has a table with a column "Analyser". Only a paper that calls itself a list is one.
  const aList = d.type === 'annex' || LISTED.test(low(`${d.file.replace(/[_.-]+/g, ' ')}\n${d.passages.filter((g) => !g.table).slice(0, 4).map((g) => g.text.slice(0, 80)).join('\n')}`));
  for (const x of countsAt(deal)) {
    // "45 named users", and "Department | Users ... Total | 45"
    const y = plain.filter((p) => p.head.split(/\s+/).some((w) => bone(w) === bone(x.head)));
    if (y.length === 1) { out.push({ x, n: y[0].total, at: y[0].at, sum: true }); continue; }
    if (!aList || !LISTED.test(low(passageOf(deal, x.at).text))) continue;
    for (const t of d.tables) {
      const text = (r, c) => (t.rows[r]?.[c] ? passageOf(d, t.rows[r][c]).text.trim() : '');
      const wide = Math.max(0, ...t.rows.map((r) => r.length));
      const c = [...Array(wide).keys()].find((k) => text(0, k).split(/\s+/).some((w) => bone(w) === bone(x.head)));
      if (c === undefined || [...Array(wide).keys()].some((k) => /qty|quantity|pieces|number of|\bcount\b|الكميه|عدد/.test(low(text(0, k))))) continue;
      const rows = t.rows.map((_, r) => r).filter((r) => r && text(r, c) && !/^(?:total|sum|المجموع|الاجمالي)/.test(low(text(r, 0))) && !/^(?:total|sum|المجموع|الاجمالي)/.test(low(text(r, c))));
      if (rows.length > 1) out.push({ x, n: rows.length, at: t.rows[rows[rows.length - 1]][c] });
    }
  }
  return new Set(out.map((y) => y.x.head)).size === out.length ? out : [];
}

// ---------- The day of an event ----------
const PROGRAMME = /\bagenda\b|\bprogram(?:me)?\b|\binvitation\b|\brun ?sheet\b|\brunning order\b|\bschedule of the (?:day|event)\b|(?:^|\s)(?:ال)?(?:برنامج|دعوه)(?!\p{L})|جدول (?:ال)?(?:اعمال|فعاليات)/u;
const EVENT = /\b(?:event|conference|workshop|ceremony|wedding|dinner|lunch|gala|exhibition|seminar|training|course|meeting|match|tournament|championship|competition|race|performance|premiere|recital|launch|opening|graduation|concert|party|fair|forum|summit|session|celebration|festival|retreat)s?\b|takes? place|\bis held\b|(?:ال)?(?:حفل|حفله|فعاليه|ورشه|موتمر|ندوه|معرض|دوره|تدريب|ملتقي|لقاء|احتفال|مهرجان|مباراه|بطوله|مسابقه|سباق|امسيه|افتتاح|تخرج)(?!\p{L})|(?:ي|ت)قام|(?:ي|ت)عقد/u;
const EVENT_ON = /\b(?:event|conference|workshop|ceremony|wedding|dinner|lunch|gala|exhibition|seminar|match|tournament|championship|competition|race|premiere|recital|launch|opening|graduation|concert|party|fair|forum|summit|celebration|festival|retreat)\s+(?:(?:is|will be|takes place|held)\s+)*on\s*(?:(?:sun|mon|tues|wednes|thurs|fri|satur)day,?\s*)?$|(?:ال)?(?:حفل|حفله|فعاليه|ورشه|موتمر|ندوه|معرض|ملتقي|احتفال|مهرجان|مباراه|بطوله|مسابقه|سباق|امسيه|افتتاح|تخرج)\s+(?:يوم|بتاريخ|في)\s*$/u;
const NOT_EVENT = /\bpay|\bpaid|deliver|invoice|cancel|confirm|deposit|at least|not later|no later|before|until|deadline|notice|\bsend|\bgive|دفع|تسليم|فاتوره|الغاء|تاكيد|قبل|حتي|موعد اقصاه|عربون|اشعار/;
const daysOf = (doc, test) => doc.facts.filter((f) => f.type === 'date' && f.iso && !f.partial && !f.ambiguous && !f.invalid && !f.inGrid && f.part !== 'footer' && !BUSY.has(f.role) && test(f));
const isProgramme = (d) => ['other', 'unknown', 'letter', 'annex', 'record'].includes(d.type) && PROGRAMME.test(low(`${d.file.replace(/[_.-]+/g, ' ')}\n${d.passages.slice(0, 4).map((g) => g.text.slice(0, 80)).join('\n')}`));
const sentence = (doc, f) => { const t = passageOf(doc, f.at).text; const a = Math.max(t.lastIndexOf('. ', f.s) + 1, t.lastIndexOf('\n', f.s) + 1, 0); const m = /[.;؛]\s|\n/.exec(t.slice(f.e)); return low(t.slice(a, m ? f.e + m.index : t.length)); };
// "The regatta is on 14 November": any noun can be the name of an event, when the other paper has a day with this noun, too.
const NAME_ON = /\bthe (?:[a-z-]+ ){0,2}?([a-z-]{4,}(?: (?:day|night|week))?)\s+(?:(?:is|will be|takes place|held|planned)\s+)*on\s*(?:(?:sun|mon|tues|wednes|thurs|fri|satur)day,?\s*)?$|(?:^|\s)(?:ال|لل|بال|وال)([\u0621-\u064A]{3,})\s+(?:(?:هو|هي|(?:ت|ي)قام|(?:ت|ي)عقد|ستقام|سيقام)\s+)?(?:يوم|بتاريخ|في)\s*$/u;
const PLAIN_NOUN = /^(?:starts?|begins?|commences?|ends?|expires?|arrives?|leaves?|opens?|closes?|works?|comes?|goes|signed|agreed|given|made|done|ready|again|only|contract|agreement|lease|order|offer|quotation|goods|work|works|services?|price|rent|date|start|end|first|last|next|same|other|company|firm|supplier|buyer|client|contractor|seller|landlord|tenant|agreed|visit|period|term|months?|weeks?|minutes|letter|mail|invoices?|handover|delivery|payment|report|notice|عقد|طلب|عرض|بضاعه|عمل|اعمال|خدم\u0627?ت?|سعر|ايجار|تاريخ|بدايه|نهايه|شركه|مورد|مشتري|عميل|مقاول|فاتوره|تسليم|دفع|زياره|اجتماع|محضر|خطاب|صباح|مساء)$/;
const nameOn = (doc, f) => { const m = NAME_ON.exec(low(passageOf(doc, f.at).text.slice(Math.max(0, f.s - 90), f.s))); const n = m?.[1] ?? m?.[2]; return n && !PLAIN_NOUN.test(n) && !NOT_EVENT.test(n) ? n : null; };
function namedDays(deal, paper) {
  const mine = daysOf(deal, (f) => !['start', 'end', 'delivery', 'due', 'valid'].includes(f.role)).map((f) => ({ f, n: nameOn(deal, f) })).filter((x) => x.n);
  for (const n of new Set(mine.map((x) => x.n))) {
    const has = (t) => new RegExp(`(?<!\\p{L})(?:ال|لل|بال|وال)?${n}(?!\\p{L})`, 'u').test(t);
    const theirs = paper.facts.filter((f) => f.type === 'date' && f.iso && !f.partial && !f.ambiguous && !f.inGrid && f.part !== 'footer' && (f.role === 'issue' ? !/\bdate|dated|تاريخ/.test(low(passageOf(paper, f.at).text)) : !BUSY.has(f.role)) && has(sentence(paper, f)) && !NOT_EVENT.test(sentence(paper, f)));
    const own = mine.filter((x) => x.n === n).map((x) => x.f);
    if (theirs.length && new Set(theirs.map((f) => f.iso)).size === 1 && new Set(own.map((f) => f.iso)).size === 1) return { mine: own, all: new Set(deal.facts.filter((f) => f.type === 'date' && f.iso).map((f) => f.iso)), theirs, name: n };
  }
  return null;
}
// "Launch | 31 January 2028" in the table of the contract and "launch on 31 January" in a letter, also without the year
function rowDays(deal, paper) {
  for (const [n, x] of dayRows(deal)) {
    if (!/^\p{L}{4,}$/u.test(n) || PLAIN_NOUN.test(n)) continue;
    const re = new RegExp(`(?<!\\p{L})(?:the |ال)?${n.replace(/^ال/, '')}(?: day| date)?\\s*(?::|-|–|is|will be|takes place|planned|on|by|the|يوم|في|بتاريخ|\\s)*$`, 'u');
    const theirs = paper.facts.filter((f) => f.type === 'date' && !f.ambiguous && !f.inGrid && f.part !== 'footer' && re.test(low(passageOf(paper, f.at).text.slice(Math.max(0, f.s - 60), f.s)))).map((f) => (f.iso && !f.partial ? f : f.pd && f.pm ? { ...f, iso: `${x.f.iso.slice(0, 4)}-${String(f.pm).padStart(2, '0')}-${String(f.pd).padStart(2, '0')}` } : null)).filter(Boolean);
    if (theirs.length && new Set(theirs.map((f) => f.iso)).size === 1) return { mine: [x.f], all: new Set([x.f.iso]), theirs, name: n };
  }
  return null;
}
// "Thursday 14 October 2027, from 16:00 to 22:00": the day stands before its hours
const RANGE = /^[\s,،(–-]*(?:(?:from|between|at|من)\s+)?(?:الساعه\s+)?(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm|a\.m\.|p\.m\.|صباحا|مساء)?\s*(?:to|until|till|and|-|–|الي|حتي)\s*(?:الساعه\s+)?(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm|a\.m\.|p\.m\.|صباحا|مساء)?(?![\d:%]|[/.]\d|\s*(?:days?|weeks?|months?|\p{L}+ber|january|february|march|april|may|june|july|august)\b)/u;
function hoursAt(doc, f) {
  const m = RANGE.exec(low(passageOf(doc, f.at).text.slice(f.e, f.e + 60)));
  if (!m || !((m[2] || m[3]) || m[6]) || (!m[5] && !m[6])) return null;
  const t = (h, min, z) => { let v = Number(h); if (v > 24 || Number(min ?? 0) > 59) return null; if (/^p|مساء/.test(z ?? '') && v < 12) v += 12; if (/^a|صباحا/.test(z ?? '') && v === 12) v = 0; return v * 60 + Number(min ?? 0); };
  const [a, b] = [t(m[1], m[2], m[3] ?? (!m[2] ? m[6] : undefined)), t(m[4], m[5], m[6])];
  return a === null || b === null ? null : [a, b];
}
const hourDays = (doc) => doc.facts.filter((f) => f.type === 'date' && !f.ambiguous && !f.invalid && !f.inGrid && f.part !== 'footer' && (f.iso || (f.pd && f.pm))).map((f) => ({ f, h: hoursAt(doc, f) })).filter((x) => x.h);
function timedDays(deal, paper) {
  const [A, B] = [hourDays(deal), hourDays(paper)];
  if (new Set(A.map((x) => x.f.iso)).size !== 1 || !A[0].f.iso || !B.length) return null;
  const L = B.map(({ f, h }) => ({ h, f: f.iso && !f.partial ? f : { ...f, iso: `${A[0].f.iso.slice(0, 4)}-${String(f.pm).padStart(2, '0')}-${String(f.pd).padStart(2, '0')}` } }));
  return new Set(L.map((x) => x.f.iso)).size === 1 ? { mine: [A[0].f], all: new Set([A[0].f.iso]), theirs: [L[0].f], hours: new Set(A.map((x) => x.h.join())).size === 1 && new Set(L.map((x) => x.h.join())).size === 1 ? [A[0].h, L[0].h] : null } : null;
}
const sayHour = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
function eventDays(deal, paper) {
  // "gives the hall for the conference on 14 October": the day stands right after the name of the event.
  const mine = daysOf(deal, (f) => { const t = sentence(deal, f); return EVENT.test(t) && (!NOT_EVENT.test(t) || EVENT_ON.test(low(passageOf(deal, f.at).text.slice(Math.max(0, f.s - 80), f.s)))) || !!hoursAt(deal, f); });
  const all = new Set(deal.facts.filter((f) => f.type === 'date' && f.iso).map((f) => f.iso));
  const titled = paper.facts.filter((f) => f.type === 'date' && f.iso && f.role === 'issue' && !/\bdate|dated|تاريخ/.test(low(passageOf(paper, f.at).text)) && (EVENT.test(low(passageOf(paper, f.at).text)) || /^\s*(?:on )?(?:(?:sun|mon|tues|wednes|thurs|fri|satur)day,?|(?:يوم )?(?:ال)?(?:احد|اثنين|ثلاثاء|اربعاء|خميس|جمعه|سبت)،?)\s*$/.test(low(passageOf(paper, f.at).text.slice(0, f.s)))));
  const theirs = [...daysOf(paper, () => true), ...titled];
  return mine.length && theirs.length && new Set(theirs.map((f) => f.iso)).size <= 5 ? { mine, all, theirs } : null;
}
// "Booking confirmation, Palm Hall, Date: 19 November 2027, 17:00 to 24:00": the day of the event stands beside its hours
const BOOKED = /\bbooking\b|\breservation\b|\bpermit\b|\bhall hire\b|(?:^|\s)(?:ال)?(?:حجز|تصريح)(?!\p{L})/u;
const HOURS = /\b\d{1,2}[:.]\d{2}\b|\b\d{1,2}\s*(?:am|pm)\b|(?:ال)?ساعه/;
function bookedDays(deal, paper) {
  if (!['other', 'unknown', 'record', 'letter', 'annex', 'order'].includes(paper.type) || !BOOKED.test(low(`${paper.file.replace(/[_.-]+/g, ' ')}\n${paper.passages.slice(0, 3).map((g) => g.text.slice(0, 80)).join('\n')}`))) return null;
  const mine = daysOf(deal, (f) => EVENT.test(sentence(deal, f)) && !NOT_EVENT.test(sentence(deal, f)));
  const theirs = paper.facts.filter((f) => f.type === 'date' && f.iso && !f.partial && !f.ambiguous && !f.inGrid && f.part !== 'footer' && HOURS.test(low(passageOf(paper, f.at).text.slice(f.e, f.e + 40))));
  return new Set(mine.map((f) => f.iso)).size === 1 && new Set(theirs.map((f) => f.iso)).size === 1 ? { mine, all: new Set(deal.facts.filter((f) => f.type === 'date' && f.iso && f.role !== 'issue').map((f) => f.iso)), theirs } : null;
}
const TALKS = ['other', 'unknown', 'letter', 'annex', 'record', 'order', 'purchase_request'];
const eventOf = (deal, d) => (isProgramme(d) ? eventDays(deal, d) : null) ?? (TALKS.includes(d.type) ? namedDays(deal, d) ?? rowDays(deal, d) ?? timedDays(deal, d) : null) ?? bookedDays(deal, d);
export const hasEventDay = (deal, d) => !!eventOf(deal, d);

// ---------- Serial numbers ----------
const serials = (doc) => itemsOf(doc).filter((x) => x.line?.serial && !x.cancelled).map((x) => ({ x, no: x.line.serial, key: x.line.serial.toUpperCase().replace(/[^\p{L}\p{N}]/gu, ''), at: x.line.serialAt }));
export const hasSerials = (a, b) => serials(a).length > 0 && serials(b).length > 0;

// ---------- Bank accounts ----------
// Money goes to the account that is written on the bill. It must be the account in the contract.
const ACCOUNT = /\b([A-Z]{2}\d{2}(?:[ -]?[A-Z0-9]{3,4}){3,8})(?![A-Z0-9])|(?:\b(?:account|a\/c|acc\.?)(?: ?(?:no|number|nr)\.?)?|(?:ال)?حساب(?: (?:ال)?(?:بنكي|مصرفي))?(?: رقم)?)\s*[:#.]?\s*(\d[\d -]{5,22}\d)(?![\d.,]*\d)/giu;
export function accounts(doc) {
  const out = [];
  for (const g of doc.passages) {
    const cells = g.table ? doc.tables.flatMap((t) => t.rows).find((r) => r.includes(g.id)) : null;
    const left = cells ? cells.slice(0, cells.indexOf(g.id)).filter(Boolean).map((id) => passageOf(doc, id).text).pop() ?? '' : '';
    // "Account number | 0123 456 789" in two cells
    const lone = /(?:account|a\/c)(?: ?(?:no|number))?\W*$|حساب(?: رقم)?\W*$/i.test(low(left)) && /^\s*\d[\d -]{5,22}\d\s*$/.test(g.text) ? [{ index: 0, 0: g.text, 2: g.text.trim() }] : [];
    for (const m of [...g.text.matchAll(ACCOUNT), ...lone]) {
      const raw = m[1] ?? m[2];
      const key = raw.toUpperCase().replace(/[ -]/g, '');
      if (m[1] && !/\d{6}/.test(key)) continue;
      const s = m.index + m[0].lastIndexOf(raw);
      out.push({ key, raw: raw.trim(), iban: !!m[1], at: g.id, s, e: s + raw.trimEnd().length });
    }
  }
  return out;
}
const sameAccount = (a, b) => a.key === b.key || (a.iban !== b.iban && (a.iban ? a : b).key.endsWith((a.iban ? b : a).key.replace(/^0+/, '')));
export const hasAccounts = (a, b) => accounts(a).length > 0 && accounts(b).length > 0;

export function compareLabels(deal, papers, { amendments = [], findings: seen = [] } = {}) {
  const findings = [];
  const good = [];
  const E = (d, x) => evidence(d, x.at, x.s, x.e);
  // Another check has put these two places side by side already.
  const met = (a, x, b, y) => seen.some((f) => !f.gone && [[a, x], [b, y]].every(([d, z]) => (f.evidence ?? []).some((e) => e.file === d.file && e.at === z.at && e.s < z.e && z.s < (e.e ?? Infinity))));
  const mine = labelled(deal);
  const others = papers.map((d) => ({ d, l: labelled(d), when: d.issued?.iso ?? '' }));
  for (const [key, x] of mine) {
    if (amendments.some((d) => labelled(d).has(key))) continue;
    const l = others.filter((o) => o.l.has(key) && shape(o.l.get(key)) === shape(x));
    const ok = l.filter((o) => String(o.l.get(key).sig) === String(x.sig));
    for (const o of ok) good.push(E(deal, x), E(o.d, o.l.get(key)));
    // The newest paper has the last word.
    const last = ok.reduce((m, o) => (o.when > m ? o.when : m), '');
    for (const o of l.filter((y) => !ok.includes(y) && (!ok.length || y.when > last))) {
      const y = o.l.get(key);
      if (met(deal, x, o.d, y)) continue;
      const [p, q] = [x.sig[0][1], y.sig[0][1]];
      if ((x.money || y.money) && x.sig.length === 1 && [1.05, 1.15].some((k) => Math.abs(p * k - q) < 0.02 || Math.abs(q * k - p) < 0.02)) continue; // with and without tax
      const sure = agreed(o.d);
      findings.push({ key: `label:${deal.file}|${o.d.file}:${key}`, kind: 'term', status: sure ? S.disagrees : S.look, soft: !sure, title: `"${short(x.label, 50)}" is ${short(x.say, 50)} in the ${titleOf(deal)} and ${short(y.say, 50)} in "${o.d.file}"`, detail: sure ? 'Both papers use the same words for it.' : 'The other paper asks for this value. No paper in the folder accepts it.', evidence: [E(deal, x), E(o.d, y)], data: { a: deal.file, b: o.d.file, what: x.label, va: x.say, vb: y.say } });
    }
  }
  for (const o of others) for (const [x, y] of crossed(deal, o.d)) {
    if (y.same) { good.push(E(deal, x), E(o.d, y)); continue; }
    const key = labelKey(x.label) ?? labelKey(y.label);
    if (met(deal, x, o.d, y) || amendments.some((d) => labelled(d).has(key) || inSentence(d, { ...x, facts: x.facts ?? y.facts }))) continue;
    // A newer paper has the value of the contract: it explains the older one.
    if (others.some((z) => z !== o && z.when >= o.when && crossed(deal, z.d).some(([p, q]) => q.same && p.at === x.at && p.s === x.s))) continue;
    if ((x.money || y.money) && [1.05, 1.15].some((k) => { const [p, q] = [x, y].map((z) => Number(z.say.replace(/[^\d.]/g, ''))); return Math.abs(p * k - q) < 0.02 || Math.abs(q * k - p) < 0.02; })) continue;
    const sure = agreed(o.d);
    findings.push({ key: `label:${deal.file}|${o.d.file}:${key}`, kind: 'term', status: sure ? S.disagrees : S.look, soft: !sure, title: `"${short(x.label, 50)}" is ${short(x.say, 50)} in the ${titleOf(deal)} and ${short(y.say, 50)} in "${o.d.file}"`, detail: sure ? 'Both papers use the same words for it.' : 'The other paper asks for this value. No paper in the folder accepts it.', evidence: [E(deal, x), E(o.d, y)], data: { a: deal.file, b: o.d.file, what: x.label, va: x.say, vb: y.say } });
  }
  for (const o of others) {
    const ev = eventOf(deal, o.d);
    if (!ev) continue;
    const iso = ev.mine.map((f) => f.iso).sort();
    const bad = ev.theirs.filter((f) => !ev.all.has(f.iso) && !(iso.length > 1 && f.iso >= iso[0] && f.iso <= iso[iso.length - 1]));
    const F = (d, f) => evidence(d, f.at, f.s, f.e, { value: f.iso });
    // "16:00 to 22:00" in the contract and "from 5 pm to 10 pm" in the mail, for one day
    const h = !bad.length && (ev.hours ?? timedDays(deal, o.d)?.hours);
    if (h && h[0].join() !== h[1].join() && !(BOOKED.test(low(o.d.file.replace(/[_.-]+/g, ' '))) && h[1][0] <= h[0][0] && h[1][1] >= h[0][1])) { findings.push({ key: `hours-of-day:${deal.file}|${o.d.file}`, kind: 'date', status: S.disagrees, title: `The time is ${h[0].map(sayHour).join(' to ')} in the ${titleOf(deal)} and ${h[1].map(sayHour).join(' to ')} in "${o.d.file}"`, detail: 'Both papers speak of one day.', evidence: [F(deal, ev.mine[0]), F(o.d, ev.theirs[0])], data: { a: deal.file, b: o.d.file, what: 'time', va: h[0].map(sayHour).join(' to '), vb: h[1].map(sayHour).join(' to ') } }); continue; }
    if (!bad.length) good.push(F(deal, ev.mine[0]), F(o.d, ev.theirs[0]));
    else findings.push({ key: `event:${deal.file}|${o.d.file}`, kind: 'date', status: S.disagrees, title: `The day is ${sayDate(iso[0])} in the ${titleOf(deal)} and ${sayDate(bad[0].iso)} in "${o.d.file}"`, detail: 'Both papers speak of one event.', evidence: [F(deal, ev.mine[0]), F(o.d, bad[0])], data: { a: deal.file, b: o.d.file, what: 'day of the event', va: iso[0], vb: bad[0].iso } });
  }
  for (const o of others) for (const [x, y] of [...sameRows(deal, o.d), ...textRows(deal, o.d), ...sameNames(deal, o.d).filter(([p]) => !textRows(deal, o.d).some(([q]) => q.f.at === p.f.at && q.f.s === p.f.s))]) {
    const F = (d, z) => evidence(d, z.f.at, z.f.s, z.f.e, { value: z.f.iso });
    if (x.f.iso === y.f.iso) { good.push(F(deal, x), F(o.d, y)); continue; }
    if (amendments.some((d) => d.facts.some((f) => f.iso === y.f.iso))) continue;
    findings.push({ key: `row-day:${deal.file}|${o.d.file}:${fold(x.label)}`, kind: 'date', status: S.disagrees, title: `"${short(x.label, 50)}": ${sayDate(x.f.iso)} in the ${titleOf(deal)} and ${sayDate(y.f.iso)} in "${o.d.file}"`, detail: 'Both papers give a day for this work.', evidence: [F(deal, x), F(o.d, y)], data: { a: deal.file, b: o.d.file, what: x.label, va: x.f.iso, vb: y.f.iso } });
  }
  for (const o of others) for (const { x, n, at, sum } of listRows(deal, o.d)) {
    const E3 = [evidence(deal, x.at, x.s, x.e, { value: x.value }), evidence(o.d, at)];
    if (x.value === n) { good.push(...E3); continue; }
    findings.push({ key: `rows:${deal.file}|${o.d.file}:${x.head}`, kind: 'quantity', status: S.disagrees, title: `The ${titleOf(deal)} says ${plural(x.value, bone(x.word))}, the list in "${o.d.file}" has ${n}`, detail: sum ? 'This is the last row of the list.' : 'Each row of the list was counted.', evidence: E3, data: { a: deal.file, b: o.d.file, what: x.word, va: x.value, vb: n } });
  }
  for (const o of others) { const c = takeCheques(deal, o.d); if (c) { findings.push(...c.findings); good.push(...c.good); } }
  const mineAcc = accounts(deal);
  if (mineAcc.length) for (const o of others) {
    for (const y of accounts(o.d)) {
      const x = mineAcc.find((z) => sameAccount(z, y));
      const E2 = (d, z) => evidence(d, z.at, z.s, z.e);
      if (x) { good.push(E2(deal, x), E2(o.d, y)); continue; }
      const like = mineAcc.filter((z) => z.iban === y.iban);
      if (!like.length || accounts(o.d).some((z) => mineAcc.some((w) => sameAccount(z, w)))) continue;
      findings.push({ key: `account:${deal.file}|${o.d.file}:${y.key}`, kind: 'term', status: S.disagrees, title: `The bank account is ${like[0].raw} in the ${titleOf(deal)} and ${y.raw} in "${o.d.file}"`, detail: 'Ask the other side by a phone number that you already know. A changed account can be a fraud.', evidence: [E2(deal, like[0]), E2(o.d, y)], data: { a: deal.file, b: o.d.file, what: 'bank account', va: like[0].raw, vb: y.raw } });
    }
  }
  const A = serials(deal);
  if (A.length) for (const o of others) {
    const B = serials(o.d);
    if (!B.length) continue;
    const F = (d, z) => evidence(d, z.at, 0, null);
    for (const y of B) {
      if (A.some((z) => z.key === y.key)) { good.push(F(deal, A.find((z) => z.key === y.key)), F(o.d, y)); continue; }
      const same = A.filter((z) => fold(z.x.desc) === fold(y.x.desc) && !B.some((w) => w.key === z.key));
      if (same.length) findings.push({ key: `serial:${deal.file}|${o.d.file}:${y.key}`, kind: 'term', status: S.disagrees, title: `"${short(y.x.desc)}" has the number ${same[0].no} in the ${titleOf(deal)} and ${y.no} in "${o.d.file}"`, detail: 'The number names one piece. The two papers speak of two different pieces, or one number is wrong.', evidence: [F(deal, same[0]), F(o.d, y)], data: { a: deal.file, b: o.d.file, what: 'serial number', va: same[0].no, vb: y.no } });
    }
  }
  if (good.length) findings.push({ key: `label-ok:${deal.file}`, kind: 'term', status: S.agrees, title: `${plural(good.length / 2, 'value')} with the same name ${good.length === 2 ? 'is' : 'are'} the same in the ${titleOf(deal)} and in the other papers`, detail: '', evidence: good.slice(0, 12), data: { a: deal.file } });
  const wrong = findings.filter((f) => f.status !== S.agrees);
  return { result: wrong.length ? `${wrong.map((f) => f.title).join('; ')}.` : good.length ? 'The values with the same name agree.' : 'No value has the same name in two papers.', findings, none: !findings.length };
}
