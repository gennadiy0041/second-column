// "1,500 copies" in the contract and "1,300 copies" in the delivery note: the same things, counted in two papers that
// have no table of goods. A kind of things is compared only when each paper gives exactly one number for it.

import { evidence } from './facts.js';
import { low, normal } from './normal.js';
import { passageOf } from './read.js';
import { STATUS as S, titleOf } from './checks.js';
import { sayNumber } from './say.js';

// Units of time and size, people (they have their own check) and parts of a paper are not goods.
const NOT_GOODS = /^(?:without|plus|incl|excl|including|excluding|before|after|within|working|calendar|business|more|less|each|other|times|dollar|euro|square|metre|meter|litre|gram|january|february|march|april|june|july|august|september|october|november|december|يناير|فبراير|مارس|ابريل|مايو|يونيو|يوليو|اغسطس|سبتمبر|اكتوبر|نوفمبر|ديسمبر|جانفي|شباط|فيفري|اذار|نيسان|افريل|ايار|ماي|يونيه|حزيران|جوان|يوليه|تموز|جويليه|اوت|ايلول|شامل|غير|دون|بدون|متر|كيلو|day|week|month|year|hour|minute|night|time|percent|per|and|the|for|from|with|copy of|page|clause|article|annex|floor|building|room|tower|part|party|person|people|employee|student|participant|guest|staff|worker|worker|trainee|dirham|aed|usd|eur|sar|fils|box|carton|package|pallet|parcel|kg|km|cm|mm|x|يوم|ايام|شهر|اشهر|سنه|سنوات|ساعه|ساعات|اسبوع|اسابيع|درهم|دراهم|شخص|موظف|موظفين|طالب|طلاب|مشارك|مشاركين|صفحه|صفحات|بند|نسخه من|صندوق|صناديق|كرتون|طابق|طوابق|غرفه|غرف|و\S*)$/;
export const noun = (w) => w.replace(/^ال(?=\p{L}{3})/u, '').replace(/ies$/, 'y').replace(/(?<=x|s|sh|ch|z)es$/, '').replace(/(?<=[a-z]{3})s$/, '').replace(/(?<=[\u0621-\u064A]{3})ا$/u, '');

// "60 (sixty) chairs"
const COUNT = /(?<![\d.,/:-])(\d{1,3}(?:,\d{3})+|\d{1,6})[ \t]+(?:\([a-z][a-z -]*\)[ \t]+|\([\u0621-\u064A][\u0621-\u064A ]*\)[ \t]+)?([a-z]{4,}|[\u0621-\u064A]{3,})(?![a-z\u0621-\u064A])/giu;
export function countsIn(doc) {
  const out = new Map();
  for (const g of doc.passages) {
    if (g.table || (g.part && g.part !== 'body')) continue;
    const N = normal(g.text);
    for (const m of N.n.matchAll(COUNT)) {
      const value = Number(m[1].replace(/,/g, ''));
      if (value < 2 || (!m[1].includes(',') && value >= 1900 && value <= 2100)) continue;
      // "30 boxes of 50 copies": 50 is the size of a box. "clause 5 copies" is a number of a clause, "AED 5 plus" is money.
      if (/(?:^|\s)(?:of|per|each|every|x|with|no\.?|number|clause|article|item|aed|usd|eur|sar|kzt|dhs|max|min|least|most|to|than|within|رقم|البند|الماده|من|في كل|لكل|خلال|عن)\s*$|[x×*/#-]\s*$/.test(low(N.n.slice(Math.max(0, m.index - 24), m.index)).replace(/(?:^|\n)\s*[-–•*]\s*$/, '\n'))) continue;
      const w = low(m[2]);
      const n = noun(w);
      if (n.length < 3 || NOT_GOODS.test(n) || NOT_GOODS.test(w)) continue;
      const [s, e] = N.span(m.index, m.index + m[0].length);
      if (!out.has(n)) out.set(n, []);
      out.get(n).push({ at: g.id, s, e, value, word: m[2] });
    }
  }
  return new Map([...out].filter(([, l]) => new Set(l.map((f) => f.value)).size === 1).map(([n, l]) => [n, l[0]]));
}

// "48 air conditioning units", "8 bench drills", "48 وحدة تكييف": every number in the sentences with the thing it counts.
const NP = /(?<![\d.,/:-])(\d{1,3}(?:,\d{3})+|\d{1,6})[ \t]+(?:\([a-z][a-z -]*\)[ \t]+|\([\u0621-\u064A][\u0621-\u064A ]*\)[ \t]+)?((?:[a-z][a-z-]{1,}[ \t]+){0,4}[a-z][a-z-]{2,}|[\u0621-\u064A]{3,})(?![a-z\u0621-\u064A])/giu;
const PRINTED = /\bcop(?:y|ies)\b|catalogue|brochure|booklet|\bbook\b|magazine|manual|thesis|translat|\bprint/;
const NP_END = /^(?:in|to|for|at|of|on|by|with|and|or|from|is|are|was|were|will|shall|must|can|may|per|each|as|the|that|which|who|a|an|this|these|those|until|before|after|within|has|have|had|go|goes|start|starts|cost|costs|instead|not|than|more|less|only|now|again|today|ready|new|there|here|if|when|we|you|it|they|our|your|his|her|their|belong|come|stay|get|take|stand|hang|arrive|remain|begin|end|live|join|receive|include|make|bring|look|fit|lie)$/;
export function countsAt(doc) {
  const out = [];
  for (const g of doc.passages) {
    if (g.table || (g.part && g.part !== 'body')) continue;
    const N = normal(g.text);
    for (const m of N.n.matchAll(NP)) {
      const value = Number(m[1].replace(/,/g, ''));
      if (value < 2 || (!m[1].includes(',') && value >= 1900 && value <= 2100)) continue;
      if (/(?:^|\s)(?:(?<!(?:price|cost|order|delivery|supply|purchase|sale|total|number|lot|set|hire|rental|maintenance|installation|quantity) )of|per|each|every|x|no\.?|clause|article|item|page|room|floor|gate|building|street|box|aed|usd|eur|sar|kzt|dhs|max|min|least|most|than|up to|within|رقم|البند|الماده|في كل|لكل|خلال|شارع|مبني|طابق)\s*$|[x×*/#-]\s*$/.test(low(N.n.slice(Math.max(0, m.index - 24), m.index)).replace(/(?:^|\n)\s*[-–•*]\s*$/, '\n'))) continue;
      const w = low(m[2]).split(/[ \t]+/);
      const stop = w.findIndex((x) => NP_END.test(x));
      const words = stop < 0 ? w : w.slice(0, stop);
      const word = words[words.length - 1];
      const head = word ? noun(word) : '';
      const printed = head === 'page' && PRINTED.test(low(N.n)); // "a catalogue of 48 pages"
      if (head.length < 3 || !printed && words.some((x) => NOT_GOODS.test(noun(x)) || NOT_GOODS.test(x))) continue;
      const [s, e] = N.span(m.index, m.index + m[1].length);
      out.push({ type: 'count', at: g.id, s, e, value, head, word, form: 'figures', lang: g.lang });
    }
  }
  for (const f of doc.facts) {
    if (f.type !== 'number' || f.form !== 'words' || !(f.value > 1 && f.value < 1000) || f.inGrid || f.limit) continue;
    const g = passageOf(doc, f.at);
    if (g.table || (g.part && g.part !== 'body') || /(?:per|each|every|لكل|كل)\s*$/.test(low(g.text.slice(Math.max(0, f.s - 24), f.s)))) continue;
    const m = /^\s*(?:\(\s*\d+\s*\)\s*)?((?:[a-z][a-z-]+[ \t]+){0,4}[a-z][a-z-]{2,}|[\u0621-\u064A]{3,})(?![a-z\u0621-\u064A])/i.exec(normal(g.text.slice(f.e, f.e + 200)).n);
    if (!m) continue;
    const w = low(m[1]).split(/[ \t]+/);
    const stop = w.findIndex((x) => NP_END.test(x));
    const words = stop < 0 ? w : w.slice(0, stop);
    const word = words[words.length - 1];
    const head = word ? noun(word) : '';
    if (head.length < 3 || words.some((x) => NOT_GOODS.test(noun(x)) || NOT_GOODS.test(x)) || /^(?:cop|offer|quotation|quote|original|signature|file|document|list|عرض|عروض|نسخ|نسخه)/.test(head)) continue;
    out.push({ type: 'count', at: g.id, s: f.s, e: f.e, value: f.value, head, word, form: 'words', lang: g.lang });
  }
  // "Episode No. | Date | Topic" with the numbers 1 to 52: 52 episodes
  for (const t of doc.tables) for (let c = 0; c < Math.max(0, ...t.rows.map((r) => r.length)); c++) {
    const cell = (r) => (t.rows[r]?.[c] ? doc.passages.find((x) => x.id === t.rows[r][c]) : null);
    const h = [0, 1, 2].find((r) => cell(r) && !/\d/.test(cell(r).text) && /^\s*1\s*$/.test(normal(cell(r + 1)?.text ?? '').n));
    if (h === undefined) continue;
    const part = low(cell(h).text).split(/\s*[/|\n]\s*/).map((x) => (/^(?:no\.?|nr\.?|number|#|رقم)\s*(?:of )?(?:the )?([a-z]{4,}|[\u0621-\u064A]{3,})$/.exec(x) ?? /^([a-z]{4,}|[\u0621-\u064A]{3,})\s*(?:no\.?|nr\.?|number|#)?$/.exec(x))?.[1]).filter(Boolean);
    const heads = part.map(noun).filter((n) => n.length > 2 && !NOT_GOODS.test(n) && !/^(?:number|item|line|row|serial|order|invoice|contract|room|phone|cheque|check|passport|document|page|clause|annex|بند|صف|طلب|فاتوره|عقد|غرفه|هاتف|شيك|جواز|مستند|صفحه|ملحق|تسلسل|مسلسل)$/.test(n));
    if (!heads.length) continue;
    let n = 0;
    let last = null;
    for (let r = h + 1; r < t.rows.length; r++) { const g = cell(r); if (!g) continue; if (Number(normal(g.text).n.trim()) !== n + 1) { if (/\d/.test(g.text)) n = -1e9; break; } n++; last = g; }
    if (n < 3) continue;
    for (const head of heads) out.push({ type: 'count', at: last.id, s: 0, e: last.text.length, value: n, head, word: head, form: 'figures', lang: last.lang, told: true, rows: true });
  }
  // A table with one row and the heading "Users": 35 users
  const rows = doc.sections.filter((x) => x.kind === 'items').flatMap((x) => x.lines).filter((l) => !l.cancelled && l.qty && l.qtyLabel);
  if (rows.length === 1) {
    const w = low(rows[0].qtyLabel).replace(/\([^)]*\)/g, ' ').replace(/^\s*(?:number|no\.?) of |^\s*عدد /, '').trim().split(/\s+/);
    const g = doc.passages.find((x) => x.id === rows[0].qty.at);
    const m = g && /\d[\d,]*/.exec(normal(g.text).n);
    const head = noun(w[w.length - 1]);
    if (m && w.length < 3 && head.length > 2 && !NOT_GOODS.test(head) && !NOT_GOODS.test(w[w.length - 1]) && !/^(?:qty|quantity|quantitie|number|count|unit|amount|total|كميه|عدد|وحده|وحدات)$/.test(head) && rows[0].qty.value > 1) { const [s, e] = normal(g.text).span(m.index, m.index + m[0].length); out.push({ type: 'count', at: g.id, s, e, value: rows[0].qty.value, head, word: w[w.length - 1], form: 'figures', lang: g.lang, told: true }); }
  }
  return out;
}

// A note about a part of the goods has another number, and that is right.
const PARTLY = /\b(?:part(?:ial|ly)?|first|second|third|batch|remaining|rest|so far)\b(?! (?:of the contract|party))|دفعه|جزء|جزيي|الجزء|المتبقي/;
export function hasCounts(deal, note) {
  if (PARTLY.test(low(note.passages.map((g) => g.text).join('\n')))) return false;
  const [a, b] = [countsIn(deal), countsIn(note)];
  return [...a.keys()].some((k) => b.has(k));
}

export function compareCounts(deal, note, amendments = []) {
  const [a, b] = [countsIn(deal), countsIn(note)];
  const findings = [];
  const good = [];
  const same = new Set();
  for (const [n, x] of a) {
    const y = b.get(n);
    if (!y || amendments.some((d) => countsIn(d).has(n))) continue;
    const e = [evidence(deal, x.at, x.s, x.e, { value: x.value }), evidence(note, y.at, y.s, y.e, { value: y.value })];
    if (x.value === y.value) { good.push(...e); same.add(x.word.toLowerCase()); continue; }
    findings.push({ key: `count:${deal.file}|${note.file}:${n}`, kind: 'quantity', status: S.disagrees, title: `The ${titleOf(deal)} says ${sayNumber(x.value)}, the ${titleOf(note)} says ${sayNumber(y.value)}: "${y.word}"`, detail: 'Both papers count the same things.', calc: `${sayNumber(x.value)} - ${sayNumber(y.value)} = ${sayNumber(x.value - y.value)}`, evidence: e, data: { a: deal.file, b: note.file } });
  }
  if (good.length) findings.push({ key: `count-ok:${deal.file}|${note.file}`, kind: 'quantity', status: S.agrees, title: `The number of ${same.size === 1 && !/^(?:item|good|piece|pc)/.test([...same][0]) ? `"${[...same][0]}"` : 'units'} is the same in the ${titleOf(deal)} and the ${titleOf(note)}`, detail: '', evidence: good.slice(0, 6), data: { a: deal.file, b: note.file } });
  return { result: findings.length ? `${findings.map((f) => f.title).join('; ')}.` : 'The two papers do not count the same things.', findings, none: !findings.length };
}
