// "Transit time: 26 days" in the order and "Transit time: 28 days" in the booking: two papers of one deal give one value the same
// label. The agent does not have to know what the label means: the same words stand for the same thing.
// Also the day of an event in its programme, and the serial numbers of goods in two lists.

import { evidence, round2, sentenceAt } from './facts.js';
import { fold, low } from './normal.js';
import { factsAt, passageOf } from './read.js';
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
    const dateIn = (g) => { const l = g && g.text.length < 40 ? factsAt(doc, g.id).filter((f) => f.type === 'date' && f.iso && !f.partial && !f.ambiguous && !f.invalid) : []; return l.length === 1 ? l[0] : null; };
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
// "The list is in Annex A" and the file "Annex A units.xlsx": the one number of this clause is the number of the things in the list, whatever they are called.
const ANNEX_NO = /(?:\b(?:annex|appendix|schedule|attachment)|(?:^|\s)(?:ال|لل|بال)?(?:ملحق|مرفق|جدول))\s*(?:(?:no\.?|number|رقم)\s*)?\(?([a-z]|\d{1,2}|[\u0621-\u064A])\)?(?![\p{L}\d])/u;
const EACH_TIME = /\b(?:every|each|per|a) (?:\p{L}+ )?(?:day|night|week|month|visit|trip|shift|time)\b|\b(?:daily|nightly|weekly|monthly)\b|(?<!\p{L})(?:كل|في ال|لكل) ?(?:يوم|ليله|اسبوع|شهر|زياره|رحله|ورديه)(?!\p{L})|يوميا|اسبوعيا|شهريا/u;
function listRows(deal, d) {
  if (!['annex', 'unknown', 'other', 'record'].includes(d.type)) return [];
  const out = [];
  const plain = plainSums(d);
  // A service report also has a table with a column "Analyser". Only a paper that calls itself a list is one.
  const aList = d.type === 'annex' || LISTED.test(low(`${d.file.replace(/[_.-]+/g, ' ')}\n${d.passages.filter((g) => !g.table).slice(0, 4).map((g) => g.text.slice(0, 80)).join('\n')}`));
  const mine = countsAt(deal);
  const nameOfList = ANNEX_NO.exec(low(`${d.file.replace(/[_.-]+/g, ' ')} | ${d.passages.filter((g) => !g.table).slice(0, 3).map((g) => g.text.slice(0, 60)).join(' | ')}`))?.[1] ?? null;
  const byName = (x) => nameOfList !== null && mine.filter((y) => y.at === x.at).length === 1 && ANNEX_NO.exec(low(passageOf(deal, x.at).text))?.[1] === nameOfList;
  for (const x of mine) {
    // "45 named users", and "Department | Users ... Total | 45"
    const y = plain.filter((p) => p.head.split(/\s+/).some((w) => bone(w) === bone(x.head)));
    // "empties six bins every day", and a list with one row for each day: the sum of the column is not this number.
    if (y.length === 1 && y[0].values.every((v) => v === x.value)) { out.push({ x, n: x.value, at: y[0].last, sum: true }); continue; }
    if (y.length === 1 && EACH_TIME.test(low(passageOf(deal, x.at).text.slice(...sentenceAt(passageOf(deal, x.at).text, x.s, x.e))))) continue;
    if (y.length === 1) { out.push({ x, n: y[0].total, at: y[0].at, sum: true }); continue; }
    if (!aList || !LISTED.test(low(passageOf(deal, x.at).text))) continue;
    for (const t of d.tables) {
      const text = (r, c) => (t.rows[r]?.[c] ? passageOf(d, t.rows[r][c]).text.trim() : '');
      const wide = Math.max(0, ...t.rows.map((r) => r.length));
      // A column with the number of units: the units are added up, and the row with the sum is not a thing.
      const sums1 = (r) => t.rows[r].some((_, k) => k < wide && !/\d/.test(text(r, k)) && text(r, k).length < 40 && /(?:^|\s)(?:totals?|sum|in all|altogether)(?:\s|$|:)|(?:^|\s)(?:ال)?(?:مجموع|اجمالي)(?:\s|$|:)/.test(low(text(r, k))));
      const body = t.rows.map((_, r) => r).filter((r) => r && t.rows[r].some((_, k) => text(r, k)) && !sums1(r));
      const q = [...Array(wide).keys()].find((k) => /\bunits?\b|\bqty\b|\bquantity\b|\bpieces\b|\bpcs\b|\bnumber of\b|\bhow many\b|\bcount\b|(?:^|\s)(?:ال)?(?:كميه|عدد|وحدات|قطع)(?:\s|$)/.test(low(text(0, k))) && body.length > 1 && body.every((r) => cellNumber(passageOf(d, t.rows[r][k]) ?? { text: '' })));
      if (q !== undefined && (/^(?:unit|piece|pc|item|device|machine|وحد|قطع|جهاز|اجهز)$/.test(bone(x.head)) || text(0, q).split(/\s+/).some((w) => bone(w) === bone(x.head)) || byName(x))) {
        const all = round2(body.reduce((a, r) => a + cellNumber(passageOf(d, t.rows[r][q])).value, 0));
        out.push({ x, n: x.value === body.length ? body.length : all, at: t.rows[body[body.length - 1]][q], added: true });
        continue;
      }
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
const NOT_EVENT = /\bwrote\s*:?|(?:^|\s)(?:كتب|كتبت)(?!\p{L})|\bpay|\bpaid|deliver|invoice|cancel|confirm|deposit|at least|not later|no later|before|until|deadline|notice|\bsend|\bgive|دفع|تسليم|فاتوره|الغاء|تاكيد|قبل|حتي|موعد اقصاه|عربون|اشعار/;
const daysOf = (doc, test) => doc.facts.filter((f) => f.type === 'date' && f.iso && !f.partial && !f.ambiguous && !f.invalid && !f.inGrid && f.part !== 'footer' && !BUSY.has(f.role) && test(f));
const isProgramme = (d) => ['other', 'unknown', 'letter', 'annex', 'record'].includes(d.type) && PROGRAMME.test(low(`${d.file.replace(/[_.-]+/g, ' ')}\n${d.passages.slice(0, 4).map((g) => g.text.slice(0, 80)).join('\n')}`));
const sentence = (doc, f) => { const t = passageOf(doc, f.at).text; const a = Math.max(t.lastIndexOf('. ', f.s) + 1, t.lastIndexOf('\n', f.s) + 1, 0); const m = /[.;؛]\s|\n/.exec(t.slice(f.e)); return low(t.slice(a, m ? f.e + m.index : t.length)); };
// "The regatta is on 14 November": any noun can be the name of an event, when the other paper has a day with this noun, too.
const NAME_ON = /\bthe (?:[a-z-]+ ){0,2}?([a-z-]{4,}(?: (?:day|night|week))?)(?: of (?:the |our |this )?[a-z]+(?: [a-z]+)?)?\s+(?:(?:is|will be|takes place|held|planned)\s+)*on\s*(?:(?:sun|mon|tues|wednes|thurs|fri|satur)day,?\s*)?$|(?:^|\s)(?:ال|لل|بال|وال)([\u0621-\u064A]{3,})\s+(?:(?:هو|هي|(?:ت|ي)قام|(?:ت|ي)عقد|ستقام|سيقام)\s+)?(?:يوم|بتاريخ|في)\s*$/u;
const PLAIN_NOUN = /^(?:starts?|begins?|commences?|ends?|expires?|arrives?|leaves?|opens?|closes?|works?|comes?|goes|signed|agreed|given|made|done|ready|again|only|contract|agreement|lease|order|offer|quotation|goods|work|works|services?|price|rent|date|start|end|first|last|next|same|other|company|firm|supplier|buyer|client|contractor|seller|landlord|tenant|agreed|visit|period|term|months?|weeks?|minutes|letter|mail|invoices?|handover|delivery|payment|report|notice|عقد|طلب|عرض|بضاعه|عمل|اعمال|خدم\u0627?ت?|سعر|ايجار|تاريخ|بدايه|نهايه|شركه|مورد|مشتري|عميل|مقاول|فاتوره|تسليم|دفع|زياره|اجتماع|محضر|خطاب|صباح|مساء)$/;
const nameOn = (doc, f) => { const m = NAME_ON.exec(low(passageOf(doc, f.at).text.slice(Math.max(0, f.s - 90), f.s)).replace(/(?:\d{1,2}(?:st|nd|rd|th)?\s*(?:,|and|to|-|–|و|الي|حتي)\s*)+$/, '')); const n = m?.[1] ?? m?.[2]; return n && !PLAIN_NOUN.test(n) && !NOT_EVENT.test(n) ? n : null; };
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
  const mine = daysOf(deal, (f) => { const t = sentence(deal, f); return f.event || EVENT.test(t) && (!NOT_EVENT.test(t) || EVENT_ON.test(low(passageOf(deal, f.at).text.slice(Math.max(0, f.s - 80), f.s)))) || !!hoursAt(deal, f); });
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
// An order for one day, and a mail with one day: "The trip is on Thursday 21 October". The noun stands in both papers.
const OUTING = /\b(trip|excursion|outing|tour|visit|journey|cruise|hike|camp|event|conference|workshop|ceremony|wedding|dinner|lunch|gala|exhibition|seminar|training|course|match|tournament|race|concert|party|fair|festival|celebration|shoot|transfer|ride|marathon|show|opening|launch|(?<=\b(?:the|city|fun|charity|school|park|night) )run)s?\b|(?:^|\s)(?:و|ل|لل|ب)?(?:ال)?(رحله|جوله|زياره|نزهه|مخيم|حفل|حفله|فعاليه|ورشه|موتمر|ندوه|معرض|دوره|تدريب|مباراه|بطوله|سباق|مهرجان|تصوير|عشاء|غداء)(?!\p{L})/gu;
const HIRED = /\b(hall|room|venue|studio|ballroom|court|pitch|stadium|boat|yacht|bus|van|car|tent)\b[^.;\n]{0,30}\b(?:is|are) (?:free|available|yours|booked|reserved)\b|(?:^|\s)(?:ال)?(قاعه|غرفه|استوديو|ملعب|قارب|يخت|حافله|سياره|خيمه)(?!\p{L})[^.؛\n]{0,30}(?:متاح|شاغر|محجوز)/u;
function oneDay(deal, d) {
  const free = (p) => daysOf(p, (f) => !['issue', 'start', 'end', 'delivery', 'due', 'valid', 'signed'].includes(f.role) && !NOT_EVENT.test(sentence(p, f).replace(/\b(?:we|i) (?:hereby |gladly )?confirm(?:ed)?\b|\bsend(?: us)? (?:an?|one|two|three|\d+) (?:\w+ )?(?:bus(?:es)?|coach(?:es)?|vans?|cars?|drivers?|minibus(?:es)?)\b|(?<!\p{L})نوكد(?!\p{L})/gu, ' ')));
  const [mine, theirs] = [free(deal), free(d)];
  if (new Set(mine.map((f) => f.iso)).size !== 1 || new Set(theirs.map((f) => f.iso)).size !== 1) return null;
  const nouns = (t) => new Set([...t.matchAll(OUTING)].map((m) => m[1] ?? m[2]));
  const own = nouns(low(deal.passages.filter((g) => g.part !== 'footer').map((g) => g.text).join('\n')));
  // "Hall B is free on 9 March": the day for which the hall is rented
  const rented = (f) => { const m = HIRED.exec(sentence(d, f)); return m && mine.some((x) => sentence(deal, x).includes(m[1] ?? m[2])); };
  // One bus that leaves at 8:30 in both papers
  const [T1, T2] = [actTimes(deal), actTimes(d)];
  const oneRide = /\b(?:bus|coach|van|minibus)\b|حافله|باص/.test(low(d.passages.map((g) => g.text).join('\n'))) && [...T1].some(([k, x]) => T2.get(k)?.v === x.v);
  if (mine[0].iso !== theirs[0].iso && !oneRide && !theirs.some((f) => rented(f) || [...nouns(sentence(d, f))].some((n) => own.has(n)))) return null;
  return { mine, all: new Set(deal.facts.filter((f) => f.type === 'date' && f.iso).map((f) => f.iso)), theirs };
}
// "The bus leaves at 7:30 and is back at 15:00": one time for each act, or nothing
const ACTS = [['start', 'starts?|begins?', 'يبدا|تبدا|بدايه|البدايه'], ['departure', 'leaves?|departs?|departure(?: time)?|sets? off', 'تنطلق|ينطلق|(?:ال)?انطلاق|تغادر|يغادر|(?:ال)?مغادره'], ['return', '(?:is |comes? |gets? )?back|returns?', 'تعود|يعود|(?:ال)?عوده'], ['end', 'ends?|finish(?:es)?', 'تنتهي|ينتهي|(?:ال)?نهايه'], ['arrival', 'arrives?|arrival(?: time)?', 'تصل|يصل|(?:ال)?وصول']];
const CLOCK = '(\\d{1,2}[:.]\\d{2}(?!\\d)(?:\\s*(?:am|pm)\\b)?|\\d{1,2}\\s*(?:am\\b|pm\\b|صباحا|مساء|ظهرا|ص(?!\\p{L})|م(?!\\p{L})))(?!\\s*%)';
const clock = (t) => { const m = /(\d{1,2})(?:[:.](\d{2}))?\s*(\S+)?/.exec(t); const h = Number(m[1]); const pm = /^(?:pm|مساء|ظهرا|م)$/.test(m[3] ?? ''); const am = /^(?:am|صباحا|ص)$/.test(m[3] ?? ''); return `${String(pm && h < 12 ? h + 12 : am && h === 12 ? 0 : h).padStart(2, '0')}:${m[2] ?? '00'}`; };
function actTimes(p) {
  const out = new Map();
  const G = p.passages.filter((g) => (!g.part || g.part === 'body') && !g.table);
  const E1 = (g, m, i) => { const at = m.index + m[0].lastIndexOf(m[i]); return { g, v: clock(m[i]), s: at, e: at + m[i].length }; };
  for (const [name, en, ar] of ACTS) {
    const l = G.flatMap((g) => [...low(g.text).matchAll(new RegExp(`(?:\\b(?:${en})\\b(?: (?:(?:is|will be|to|from) ?(?:the )?[a-z]{0,12}|(?:the |our )?(?:school|hotel|airport|station|office|city|university|campus|club|building|port|harbour|gate)))?(?: at|:)?|(?:^|\\s)(?:و)?(?:${ar})(?!\\p{L})(?: \\p{L}+)?(?: (?:في|عند))?(?: (?:ال)?ساعه)?:?)\\s+${CLOCK}`, 'gu'))].map((m) => E1(g, m, 1)));
    if (new Set(l.map((x) => x.v)).size === 1) out.set(name, l[0]);
  }
  // "Service is from 18:00 to 22:00": the start and the end in one place
  const spans = G.flatMap((g) => [...low(g.text).matchAll(new RegExp(`(?:\\bfrom|(?:^|\\s)من)(?: (?:ال)?ساعه)?\\s+${CLOCK}\\s*(?:to|until|till|-|–|(?:و)?(?:الي|حتي))(?: (?:ال)?ساعه)?\\s+${CLOCK}`, 'gu'))].map((m) => { const first = m.index + m[0].indexOf(m[1]); return [{ g, v: clock(m[1]), s: first, e: first + m[1].length }, E1(g, m, 2)]; }));
  if (new Set(spans.map((x) => `${x[0].v}-${x[1].v}`)).size === 1) { if (!out.has('start')) out.set('start', spans[0][0]); if (!out.has('end')) out.set('end', spans[0][1]); }
  return out;
}
const TALKS = ['other', 'unknown', 'letter', 'annex', 'record', 'order', 'purchase_request'];
// "Yearly staff dinner, 18 February 2027" over the list of the guests, and the day in the form of the order
function listDay(deal, d) {
  const mine = deal.facts.filter((f) => f.event);
  if (d.type !== 'people_list' || new Set(mine.map((f) => f.iso)).size !== 1) return null;
  const top = new Set(d.tables.flatMap((t) => t.rows.slice(0, 4).flat()).concat(d.passages.slice(0, 4).map((g) => g.id)));
  const theirs = d.facts.filter((f) => f.type === 'date' && f.iso && !f.partial && !f.ambiguous && !f.invalid && top.has(f.at) && EVENT.test(low(passageOf(d, f.at).text)) && !NOT_EVENT.test(low(passageOf(d, f.at).text)));
  return new Set(theirs.map((f) => f.iso)).size === 1 ? { mine, all: new Set(mine.map((f) => f.iso)), theirs } : null;
}
const eventOf = (deal, d) => (isProgramme(d) ? eventDays(deal, d) : null) ?? listDay(deal, d) ?? (TALKS.includes(d.type) ? namedDays(deal, d) ?? rowDays(deal, d) ?? timedDays(deal, d) ?? oneDay(deal, d) : null) ?? bookedDays(deal, d);
// Borrowed things come back on one day: "until 28 February" in the loan, "Return date: 31 March" in the handover paper.
const LOAN = /\b(?:loan|lends?|lender|borrow\w*)\b|(?:^|\s)(?:ال)?(?:اعاره|استعاره|معير|مستعير)(?!\p{L})/u;
const ASKED = /[?؟]|\b(?:can|could|may|would like|please|extend\w*|chang\w*|instead|last year|old|previous|upgrad\w*|until now|currently|if)\b|(?:^|\s)(?:هل|يمكن|نرجو|ارجو|تمديد|بدلا|تعديل|السابق\S*|سابقا|اذا)(?!\p{L})/u;
const BACK_ON = /\b(?:return(?:s|ed)?|comes? back|gives? back|given back|brings? back|brought back)\b[^.;\n]{0,40}$|(?:^|\s)(?:و|ب)?(?:(?:ال)?(?:اعاده|ارجاع)|(?:ي|ت)عيد\S*|(?:ي|ت)عاد|(?:ي|ت)رجع\S*|(?:ي|ت)رد)(?!\p{L})[^.؛\n]{0,40}$/u;
function returnDays(deal, d) {
  if (!['contract', 'order'].includes(deal.type) || !TALKS.includes(d.type) || !LOAN.test(low(deal.passages.slice(0, 8).map((g) => g.text).join('\n')))) return null;
  const days = (p) => p.facts.filter((f) => f.type === 'date' && f.iso && !f.partial && !f.ambiguous && !f.invalid && !f.inGrid && BACK_ON.test(low(passageOf(p, f.at).text.slice(0, f.s))) && !ASKED.test(sentence(p, f) + passageOf(p, f.at).text.slice(f.e, f.e + 60)));
  const own = days(deal);
  const [A, C] = [own.length ? own : deal.facts.filter((f) => f.type === 'date' && f.iso && !f.partial && f.role === 'end' && f.strong), days(d)];
  return new Set(A.map((f) => f.iso)).size === 1 && new Set(C.map((f) => f.iso)).size === 1 ? [A[0], C[0]] : null;
}
// "the silver package" in the mail and "the bronze package" in the contract
const LEVEL = /\b(gold|golden|silver|bronze|platinum|diamond|basic|standard|premium|business|economy) (package|plan|sponsor(?:ship)?|membership|level|tier)\b|(?:^|\s)(?:ل|ب|و)*(?:ال)?(باقه|حزمه|عضويه|فيه|رعايه) (?:ال)?(ذهبيه|فضيه|برونزيه|ماسيه|بلاتينيه|اساسيه|مميزه)(?!\p{L})/gu;
const LEVEL_EN = { ذهبيه: 'gold', فضيه: 'silver', برونزيه: 'bronze', ماسيه: 'diamond', بلاتينيه: 'platinum', اساسيه: 'basic', مميزه: 'premium', golden: 'gold' };
function levels(deal, d) {
  if (!TALKS.includes(d.type) && d.type !== 'quote') return null;
  const of = (p) => p.passages.filter((g) => !g.table && g.part !== 'footer' && low(g.text).length === g.text.length && !ASKED.test(low(g.text))).flatMap((g) => [...low(g.text).matchAll(LEVEL)].map((m) => ({ g, v: LEVEL_EN[m[1] ?? m[4]] ?? m[1] ?? m[4], s: m.index + (m[0].length - m[0].trimStart().length), e: m.index + m[0].length })));
  const [A, C] = [of(deal), of(d)];
  return new Set(A.map((x) => x.v)).size === 1 && new Set(C.map((x) => x.v)).size === 1 ? [A[0], C[0]] : null;
}
export const hasEventDay = (deal, d) => !!eventOf(deal, d) || !!returnDays(deal, d) || !!levels(deal, d);

// ---------- Serial numbers ----------
const bareNo = (t) => t.toUpperCase().replace(/[^\p{L}\p{N}]/gu, '');
const SERIAL = /^(?:(?:serial|s n|imei|chassis|vin|asset|engine|plate|tag|inventory|batch|lot)(?: (?:no|nos|number|numbers|code|tag))?|(?:ال)?رقم (?:ال)?(?:تسلسلي|متسلسل|مسلسل|شاسيه|لوحه|تشغيله|جرد|اصل))$/;
function serials(doc) {
  const out = itemsOf(doc).filter((x) => x.line?.serial && !x.cancelled).map((x) => ({ x, no: x.line.serial, key: bareNo(x.line.serial), at: x.line.serialAt }));
  // "Item | Serial number | State" in a handover paper: a list without a quantity
  if (!out.length) for (const t of doc.tables) {
    const cell = (r, c) => (t.rows[r]?.[c] ? passageOf(doc, t.rows[r][c]) : null);
    const c = (t.rows[0] ?? []).findIndex((_, i) => SERIAL.test(fold(cell(0, i)?.text ?? '')));
    if (c < 0 || t.rows.length < 2) continue;
    const L = t.rows.slice(1).map((row, i) => ({ g: cell(i + 1, c), name: row.map((_, k) => (k === c ? null : cell(i + 1, k))).find((g) => g && /\p{L}{3}/u.test(g.text)) })).filter((x) => x.g && x.name && /\d/.test(x.g.text) && x.g.text.trim().length >= 4 && x.g.text.trim().length < 30);
    if (L.length >= Math.max(1, (t.rows.length - 1) * 0.7)) out.push(...L.map(({ g, name }) => ({ x: { desc: name.text.trim(), cancelled: false }, no: g.text.trim(), key: bareNo(g.text), at: g.id })));
  }
  return out;
}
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

// ---------- The days of the week and their hours ----------
// "on Mondays and Wednesdays from 16:30 to 20:30": the same days and hours in the contract, in the letter and in the plan
const WEEK = [['Sunday', /^(?:sundays?|(?:ال)?احد)$/], ['Monday', /^(?:mondays?|(?:ال)?اثنين)$/], ['Tuesday', /^(?:tuesdays?|(?:ال)?ثلاثاء)$/], ['Wednesday', /^(?:wednesdays?|(?:ال)?اربعاء)$/], ['Thursday', /^(?:thursdays?|(?:ال)?خميس)$/], ['Friday', /^(?:fridays?|(?:ال)?جمعه)$/], ['Saturday', /^(?:saturdays?|(?:ال)?سبت)$/]];
const WEEKDAY = /(?<!\p{L})(?:(?:sun|mon|tues|wednes|thurs|fri|satur)days?|ال(?:احد|اثنين|ثلاثاء|اربعاء|خميس|جمعه|سبت))(?!\p{L})/gu;
const HOURS2 = /(?<![\d:])(\d{1,2})[:.](\d{2})\s*(?:to|until|till|and|-|–|الي|حتي|و)\s*(\d{1,2})[:.](\d{2})(?!\s*(?:am|pm)|\d|[:.]\d)/gu;
const dayNo = (w) => WEEK.findIndex(([, re]) => re.test(w));
function weekOf(doc) {
  const out = new Map();
  const add = (n, a, b, at, s, e) => { if (b > a && b <= 1440) out.set(n, [...(out.get(n) ?? []), { a, b, at, s, e }]); };
  for (const g of doc.passages) {
    if (g.table || (g.part && g.part !== 'body')) continue;
    const t = low(g.text);
    if (t.length !== g.text.length) continue;
    let from = 0;
    for (const m of t.matchAll(HOURS2)) {
      const cut = Math.max(from, ...[...t.slice(0, m.index).matchAll(/[;؛\n]|\.\s/g)].map((x) => x.index + 1));
      from = m.index + m[0].length;
      const w = [...t.slice(cut, m.index).matchAll(WEEKDAY)];
      if (!w.length || /\d{4}/.test(t.slice(cut, m.index))) continue;
      const days = [];
      w.forEach((x, i) => { const n = dayNo(x[0]); const between = i ? t.slice(cut + w[i - 1].index + w[i - 1][0].length, cut + x.index) : ''; if (/^\s*(?:to|until|-|–|الي|حتي)\s*$/.test(between)) for (let k = (days[days.length - 1] + 1) % 7; k !== n; k = (k + 1) % 7) days.push(k); days.push(n); });
      for (const n of days) add(n, m[1] * 60 + Number(m[2]), m[3] * 60 + Number(m[4]), g.id, cut + w[0].index, m.index + m[0].length);
    }
  }
  return out;
}
function weekRows(doc) {
  const out = [];
  for (const t of doc.tables ?? []) for (const r of t.rows) {
    const c = r.filter(Boolean).map((id) => passageOf(doc, id)).filter(Boolean);
    const d = c.find((g) => dayNo(low(g.text).trim()) >= 0);
    const h = c.map((g) => ({ g, m: new RegExp(`^\\s*${HOURS2.source}\\s*$`, 'u').exec(low(g.text)) })).find((x) => x.m);
    if (d && h) out.push({ n: dayNo(low(d.text).trim()), a: h.m[1] * 60 + Number(h.m[2]), b: h.m[3] * 60 + Number(h.m[4]), d, h: h.g });
  }
  return out;
}
export const hasWeek = (a, b) => weekOf(a).size > 0 && (weekOf(b).size > 0 || weekRows(b).length > 0);
function compareWeek(deal, d, good) {
  const A = weekOf(deal);
  if (!A.size || [...A.values()].some((l) => new Set(l.map((x) => `${x.a}-${x.b}`)).size > 2)) return [];
  const say = (x) => `${sayHour(x.a)} to ${sayHour(x.b)}`;
  const E = (p, x) => evidence(p, x.at, x.s, x.e);
  const out = [];
  const where = `"${d.file}"`;
  const B = weekOf(d);
  const both = [...B.keys()].filter((n) => A.has(n));
  if (both.length) {
    const equal = (n) => B.get(n).every((y) => A.get(n).some((x) => x.a === y.a && x.b === y.b));
    const bad = both.filter((n) => !equal(n));
    const extra = [...B.keys()].filter((n) => !A.has(n));
    const lost = [...A.keys()].filter((n) => !B.has(n));
    if (bad.length && B.get(bad[0]).length === 1 && A.get(bad[0]).length === 1) {
      const [x, y] = [A.get(bad[0])[0], B.get(bad[0])[0]];
      out.push({ key: `week:${deal.file}|${d.file}:${bad[0]}`, kind: 'date', status: S.disagrees, title: `${WEEK[bad[0]][0]} is from ${say(x)} in the ${titleOf(deal)} and from ${say(y)} in ${where}`, detail: 'Both papers give the hours of this day.', evidence: [E(deal, x), E(d, y)], data: { a: deal.file, b: d.file, what: `hours on ${WEEK[bad[0]][0]}`, va: say(x), vb: say(y) } });
    } else if (extra.length === 1 && lost.length && lost.some((n) => A.get(n).some((x) => B.get(extra[0]).some((y) => x.a === y.a && x.b === y.b)))) {
      const n = lost.find((k) => A.get(k).some((x) => B.get(extra[0]).some((y) => x.a === y.a && x.b === y.b)));
      const [x, y] = [A.get(n)[0], B.get(extra[0])[0]];
      out.push({ key: `week:${deal.file}|${d.file}:day`, kind: 'date', status: S.disagrees, title: `The ${titleOf(deal)} names ${WEEK[n][0]}, and ${where} names ${WEEK[extra[0]][0]}`, detail: `The hours are the same: ${say(x)}.`, evidence: [E(deal, x), E(d, y)], data: { a: deal.file, b: d.file, what: 'day of the week', va: WEEK[n][0], vb: WEEK[extra[0]][0] } });
    } else if (!bad.length && !extra.length) for (const n of both) good.push(E(deal, A.get(n)[0]), E(d, B.get(n)[0]));
  }
  // A plan of lessons: every lesson stands in the hours of the contract
  const rows = weekRows(d);
  const inside = (r) => (A.get(r.n) ?? []).some((x) => x.a <= r.a && x.b >= r.b);
  const off = rows.filter((r) => !inside(r));
  if (rows.length > 1 && off.length && off.length <= rows.length / 2) {
    const r = off[0];
    const x = (A.get(r.n) ?? [...A.values()][0])[0];
    out.push({ key: `week:${deal.file}|${d.file}:row`, kind: 'date', status: S.disagrees, title: `${where} has ${WEEK[r.n][0]}, ${say(r)}. ${A.has(r.n) ? `The ${titleOf(deal)} gives ${WEEK[r.n][0]} from ${say(x)}` : `The ${titleOf(deal)} does not name ${WEEK[r.n][0]}`}`, detail: off.length > 1 ? `${off.length} rows are outside the hours of the ${titleOf(deal)}.` : `The other rows are inside the hours of the ${titleOf(deal)}.`, evidence: [E(deal, x), evidence(d, r.h.id, 0, r.h.text.length)], data: { a: deal.file, b: d.file, what: `hours on ${WEEK[r.n][0]}`, va: A.has(r.n) ? say(x) : 'not in the contract', vb: say(r) } });
  } else if (rows.length && !off.length) good.push(E(deal, [...A.values()][0][0]), evidence(d, rows[0].h.id, 0, rows[0].h.text.length));
  return out;
}

// ---------- The days without work ----------
// "There are no lessons from 13 December to 2 January" and "The centre is closed from 13 December to 2 January"
const REST = /\bno (?:lessons?|class(?:es)?|work|service|training|visits?|deliver\w*)\b|\bclosed\b|\bholidays?\b|\b(?:winter|summer|spring) break\b|(?:^|\s)(?:لا (?:توجد )?(?:دروس|حصص|عمل)|بدون (?:دروس|حصص)|(?:م|ت|ي)غلق\S*|(?:ال)?(?:عطله|اجازه (?:ال)?(?:شتاء|صيف|ربيع)))/;
const dm = (f) => (f.iso && !f.ambiguous ? `${Number(f.iso.slice(5, 7))}-${Number(f.iso.slice(8))}` : f.pd && f.pm ? `${f.pm}-${f.pd}` : null);
function breaksOf(doc) {
  const out = [];
  for (const y of doc.facts.filter((f) => f.type === 'date' && !f.inGrid && !f.invalid && dm(f))) {
    const x = doc.facts.filter((f) => f.type === 'date' && f.at === y.at && f.e <= y.s && dm(f)).pop();
    if (!x || !/^\s*(?:to|until|till|-|–|الي|حتي)\s*(?:the |يوم )?$/.test(low(passageOf(doc, x.at).text.slice(x.e, y.s))) || !REST.test(sentence(doc, y))) continue;
    out.push({ x, y, k: [x, y].map(dm), s: x.s, e: y.e, at: x.at });
  }
  return out;
}
export const hasBreaks = (a, b) => breaksOf(a).length === 1 && breaksOf(b).length === 1;
function compareBreaks(deal, d, good) {
  const [A, B] = [breaksOf(deal), breaksOf(d)];
  if (A.length !== 1 || B.length !== 1) return [];
  const [a, b] = [A[0], B[0]];
  const E2 = [evidence(deal, a.at, a.s, a.e), evidence(d, b.at, b.s, b.e)];
  const same = a.k.filter((k, i) => k === b.k[i]).length;
  if (same === 2) { good.push(...E2); return []; }
  if (!same) return [];
  const say = (p, z) => passageOf(p, z.at).text.slice(z.s, z.e);
  return [{ key: `break:${deal.file}|${d.file}`, kind: 'date', status: S.disagrees, title: `The days without work are ${say(deal, a)} in the ${titleOf(deal)} and ${say(d, b)} in "${d.file}"`, detail: 'One day is the same and the other one is not.', evidence: E2, data: { a: deal.file, b: d.file, what: 'days without work', va: say(deal, a), vb: say(d, b) } }];
}

// ---------- Minutes ----------
// "a talk of 40 minutes and 15 minutes for questions" in both papers: one of the two numbers is different
function minutesOf(doc) {
  const out = new Map();
  for (const g of doc.passages) { if (g.table || (g.part && g.part !== 'body')) continue; for (const m of low(g.text).matchAll(/(?<![\d.,:])(\d{1,3})[\s-](?:minutes?|min|دقيقه|دقايق)(?!\p{L})/gu)) if (!out.has(m[1])) out.set(m[1], { at: g.id, s: m.index, e: m.index + m[0].length, t: g.text.slice(m.index, m.index + m[0].length) }); }
  return out;
}
export const hasMinutes = (a, b) => (minutesOf(a).size > 1 && minutesOf(a).size === minutesOf(b).size) || oftenOf(a).some((x) => oftenOf(b).some((y) => x.k === y.k));
// "three days a week", "twice a month", "ثلاثة أيام في الأسبوع": how often, in both papers
const TIMES_EN = { once: 1, twice: 2, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7 };
const TIMES_AR = { ثلاثه: 3, ثلاث: 3, اربعه: 4, اربع: 4, خمسه: 5, خمس: 5, سته: 6, ست: 6, سبعه: 7, يومان: 2, يومين: 2, مرتان: 2, مرتين: 2, زيارتان: 2, زيارتين: 2 };
function oftenOf(doc) {
  const out = [];
  for (const g of doc.passages) {
    if (g.table && !/\p{L}{3}.*\s.*\p{L}{3}/u.test(g.text)) continue;
    if (g.part && g.part !== 'body') continue;
    const t = low(g.text);
    if (t.length !== g.text.length) continue;
    for (const m of t.matchAll(/(?<![\p{L}\d.,-])(?:(one|two|three|four|five|six|seven|\d{1,2}) (days?|times?|visits?|lessons?|cleanings?|deliveries|delivery)|(once|twice)) (?:a|per|each|every|in a) (week|month|year)\b/gu)) out.push({ k: `${(m[2] ?? 'time').replace(/ies$/, 'y').replace(/s$/, '')}|${m[4]}`, v: TIMES_EN[m[1] ?? m[3]] ?? Number(m[1]), at: g.id, s: m.index, e: m.index + m[0].length });
    for (const m of t.matchAll(/(?<![\p{L}\d.,-])(?:(ثلاثه|ثلاث|اربعه|اربع|خمسه|خمس|سته|ست|سبعه|\d{1,2}) (ايام|يوما?|مرات|مره|زيارات|زياره)|(يومان|يومين|مرتان|مرتين|زيارتان|زيارتين)) (?:في ال|كل |ب?ال)(اسبوع|شهر|سنه|عام)(?!\p{L})/gu)) out.push({ k: `${/ايام|يوم/.test(m[2] ?? m[3]) ? 'day' : /زيار/.test(m[2] ?? m[3]) ? 'visit' : 'time'}|${{ اسبوع: 'week', شهر: 'month', سنه: 'year', عام: 'year' }[m[4]]}`, v: TIMES_AR[m[1] ?? m[3]] ?? Number(m[1]), at: g.id, s: m.index, e: m.index + m[0].length });
  }
  return out;
}
function compareOften(deal, d, good) {
  const [A, B] = [oftenOf(deal), oftenOf(d)];
  const out = [];
  for (const k of new Set(A.map((x) => x.k))) {
    const [a, b] = [A, B].map((l) => l.filter((x) => x.k === k));
    if (!b.length || new Set(a.map((x) => x.v)).size !== 1 || new Set(b.map((x) => x.v)).size !== 1) continue;
    const E2 = [evidence(deal, a[0].at, a[0].s, a[0].e), evidence(d, b[0].at, b[0].s, b[0].e)];
    if (a[0].v === b[0].v) { good.push(...E2); continue; }
    const say = (p, z) => passageOf(p, z.at).text.slice(z.s, z.e);
    // "one day a week on site" can be another thing than "five days a week open"
    const words = (p, z) => new Set(sentence(p, z).split(/[^\p{L}]+/u).filter((w) => w.length > 3 && !/^(?:days?|times?|visits?|week|month|year|once|twice|two|three|four|five|seven|from|with|that|this|each|every|ايام|اسبوع|الاسبوع|شهر|الشهر|ثلاثه|اربعه|خمسه|يومين|يومان)$/.test(w)).map((w) => w.replace(/^(?:وال|بال|لل|ال)/, '').slice(0, 5)));
    const [w1, w2] = [words(deal, a[0]), words(d, b[0])];
    if (![...w1].some((w) => w2.has(w))) continue;
    out.push({ key: `often:${deal.file}|${d.file}:${k}`, kind: 'term', status: S.disagrees, title: `The ${titleOf(deal)} says "${say(deal, a[0])}", "${d.file}" says "${say(d, b[0])}"`, detail: 'Both papers say how often.', evidence: E2, data: { a: deal.file, b: d.file, what: 'number for how often', va: say(deal, a[0]), vb: say(d, b[0]) } });
  }
  return out;
}
function compareMinutes(deal, d, good) {
  const [A, B] = [minutesOf(deal), minutesOf(d)];
  if (A.size < 2 || A.size > 4 || A.size !== B.size) return [];
  const [p, q] = [[...A.keys()].filter((k) => !B.has(k)), [...B.keys()].filter((k) => !A.has(k))];
  if (!p.length) { for (const k of A.keys()) good.push(evidence(deal, A.get(k).at, A.get(k).s, A.get(k).e), evidence(d, B.get(k).at, B.get(k).s, B.get(k).e)); return []; }
  if (p.length !== 1) return [];
  const [x, y] = [A.get(p[0]), B.get(q[0])];
  return [{ key: `minutes:${deal.file}|${d.file}`, kind: 'term', status: S.disagrees, title: `The ${titleOf(deal)} says ${p[0]} minutes, "${d.file}" says ${q[0]} minutes`, detail: 'The other times in minutes are the same in both papers.', evidence: [evidence(deal, x.at, x.s, x.e), evidence(d, y.at, y.s, y.e)], data: { a: deal.file, b: d.file, what: 'number of minutes', va: `${p[0]} minutes`, vb: `${q[0]} minutes` } }];
}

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
  for (const o of others) findings.push(...compareWeek(deal, o.d, good), ...compareBreaks(deal, o.d, good), ...compareMinutes(deal, o.d, good), ...compareOften(deal, o.d, good));
  for (const o of others) {
    const [back, lv] = [returnDays(deal, o.d), levels(deal, o.d)];
    if (back) {
      const E3 = [evidence(deal, back[0].at, back[0].s, back[0].e, { value: back[0].iso }), evidence(o.d, back[1].at, back[1].s, back[1].e, { value: back[1].iso })];
      if (back[0].iso === back[1].iso) good.push(...E3);
      else findings.push({ key: `back:${deal.file}|${o.d.file}`, kind: 'date', status: S.disagrees, title: `The things come back on ${sayDate(back[0].iso)} in the ${titleOf(deal)} and on ${sayDate(back[1].iso)} in "${o.d.file}"`, detail: 'Both papers speak of the same things.', evidence: E3, data: { a: deal.file, b: o.d.file, what: 'day of the return', va: back[0].iso, vb: back[1].iso } });
    }
    if (lv) {
      const E3 = [[deal, lv[0]], [o.d, lv[1]]].map(([p, x]) => evidence(p, x.g.id, x.s, x.e, { value: x.v }));
      if (lv[0].v === lv[1].v) good.push(...E3);
      else findings.push({ key: `level:${deal.file}|${o.d.file}`, kind: 'term', status: S.disagrees, title: `"${lv[0].g.text.slice(lv[0].s, lv[0].e)}" in the ${titleOf(deal)} is "${lv[1].g.text.slice(lv[1].s, lv[1].e)}" in "${o.d.file}"`, detail: 'Both papers speak of one deal.', evidence: E3, data: { a: deal.file, b: o.d.file, what: 'package', va: lv[0].v, vb: lv[1].v } });
    }
  }
  for (const o of others) {
    const ev = eventOf(deal, o.d);
    if (!ev) continue;
    const iso = ev.mine.map((f) => f.iso).sort();
    const bad = ev.theirs.filter((f) => !ev.all.has(f.iso) && !(iso.length > 1 && f.iso >= iso[0] && f.iso <= iso[iso.length - 1]));
    const F = (d, f) => evidence(d, f.at, f.s, f.e, { value: f.iso });
    // "start at 19:30" in both papers about one day
    const [s1, s2] = [deal, o.d].map((p) => { const l = p.passages.filter((g) => !g.part || g.part === 'body').flatMap((g) => [...low(g.text).matchAll(/\b(?:starts?|begins?)\b(?: is| will be)?(?: at|:)?\s+(\d{1,2}[:.]\d{2})(?!\d)/g)].map((m) => ({ g, v: m[1].replace('.', ':').padStart(5, '0'), s: m.index + m[0].length - m[1].length, e: m.index + m[0].length }))); return new Set(l.map((x) => x.v)).size === 1 ? l[0] : null; });
    if (!bad.length && s1 && s2 && s1.v !== s2.v) { findings.push({ key: `start-of-day:${deal.file}|${o.d.file}`, kind: 'date', status: S.disagrees, title: `The start is at ${s1.v} in the ${titleOf(deal)} and at ${s2.v} in "${o.d.file}"`, detail: 'Both papers speak of one day.', evidence: [evidence(deal, s1.g.id, s1.s, s1.e, { value: s1.v }), evidence(o.d, s2.g.id, s2.s, s2.e, { value: s2.v })], data: { a: deal.file, b: o.d.file, what: 'start', va: s1.v, vb: s2.v } }); continue; }
    if (!bad.length && !(s1 && s2)) {
      const [t1, t2] = [actTimes(deal), actTimes(o.d)];
      const odd = [...t1].filter(([k, x]) => t2.has(k) && t2.get(k).v !== x.v);
      for (const [k, x] of odd) { const y = t2.get(k); findings.push({ key: `time-of:${deal.file}|${o.d.file}:${k}`, kind: 'date', status: S.disagrees, title: `The ${k} is at ${x.v} in the ${titleOf(deal)} and at ${y.v} in "${o.d.file}"`, detail: 'Both papers speak of one day.', evidence: [evidence(deal, x.g.id, x.s, x.e, { value: x.v }), evidence(o.d, y.g.id, y.s, y.e, { value: y.v })], data: { a: deal.file, b: o.d.file, what: k, va: x.v, vb: y.v } }); }
      if (odd.length) continue;
      for (const [k, x] of t1) if (t2.has(k)) good.push(evidence(deal, x.g.id, x.s, x.e, { value: x.v }), evidence(o.d, t2.get(k).g.id, t2.get(k).s, t2.get(k).e, { value: x.v }));
    }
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
  for (const o of others) for (const { x, n, at, sum, added } of listRows(deal, o.d)) {
    const E3 = [evidence(deal, x.at, x.s, x.e, { value: x.value }), evidence(o.d, at)];
    if (x.value === n) { good.push(...E3); continue; }
    findings.push({ key: `rows:${deal.file}|${o.d.file}:${x.head}`, kind: 'quantity', status: S.disagrees, title: `The ${titleOf(deal)} says ${plural(x.value, bone(x.word))}, the list in "${o.d.file}" has ${n}`, detail: added ? 'The numbers of the units in the list were added up.' : sum ? 'This is the last row of the list.' : 'Each row of the list was counted.', evidence: E3, data: { a: deal.file, b: o.d.file, what: x.word, va: x.value, vb: n } });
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
