// "1,500 copies" in the contract and "1,300 copies" in the delivery note: the same things, counted in two papers that
// have no table of goods. A kind of things is compared only when each paper gives exactly one number for it.

import { evidence } from './facts.js';
import { low, normal } from './normal.js';
import { STATUS as S, titleOf } from './checks.js';
import { sayNumber } from './say.js';

// Units of time and size, people (they have their own check) and parts of a paper are not goods.
const NOT_GOODS = /^(?:without|plus|incl|excl|including|excluding|before|after|within|working|calendar|business|more|less|each|other|times|dollar|euro|square|metre|meter|litre|gram|january|february|march|april|june|july|august|september|october|november|december|يناير|فبراير|مارس|ابريل|مايو|يونيو|يوليو|اغسطس|سبتمبر|اكتوبر|نوفمبر|ديسمبر|شامل|غير|دون|بدون|متر|كيلو|day|week|month|year|hour|minute|night|time|percent|per|and|the|for|from|with|copy of|page|clause|article|annex|floor|building|room|tower|part|party|person|people|employee|student|participant|guest|staff|worker|worker|trainee|dirham|aed|usd|eur|sar|fils|box|carton|package|pallet|parcel|kg|km|cm|mm|x|يوم|ايام|شهر|اشهر|سنه|سنوات|ساعه|ساعات|اسبوع|اسابيع|درهم|دراهم|شخص|موظف|موظفين|طالب|طلاب|مشارك|مشاركين|صفحه|صفحات|بند|نسخه من|صندوق|صناديق|كرتون|طابق|طوابق|غرفه|غرف|و\S*)$/;
const noun = (w) => w.replace(/^ال(?=\p{L}{3})/u, '').replace(/ies$/, 'y').replace(/(?<=x|s|sh|ch|z)es$/, '').replace(/(?<=[a-z]{3})s$/, '').replace(/(?<=[\u0621-\u064A]{3})ا$/u, '');

const COUNT = /(?<![\d.,/:-])(\d{1,3}(?:,\d{3})+|\d{1,6})[ \t]+([a-z]{4,}|[\u0621-\u064A]{3,})(?![a-z\u0621-\u064A])/giu;
export function countsIn(doc) {
  const out = new Map();
  for (const g of doc.passages) {
    if (g.table || (g.part && g.part !== 'body')) continue;
    const N = normal(g.text);
    for (const m of N.n.matchAll(COUNT)) {
      const value = Number(m[1].replace(/,/g, ''));
      if (value < 2 || (!m[1].includes(',') && value >= 1900 && value <= 2100)) continue;
      // "30 boxes of 50 copies": 50 is the size of a box. "clause 5 copies" is a number of a clause, "AED 5 plus" is money.
      if (/(?:^|\s)(?:of|per|each|every|x|with|no\.?|number|clause|article|item|aed|usd|eur|sar|kzt|dhs|max|min|least|most|to|than|within|رقم|البند|الماده|من|في كل|لكل|خلال|عن)\s*$|[x×*/#-]\s*$/.test(low(N.n.slice(Math.max(0, m.index - 24), m.index)))) continue;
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
  for (const [n, x] of a) {
    const y = b.get(n);
    if (!y || amendments.some((d) => countsIn(d).has(n))) continue;
    const e = [evidence(deal, x.at, x.s, x.e, { value: x.value }), evidence(note, y.at, y.s, y.e, { value: y.value })];
    if (x.value === y.value) { good.push(...e); continue; }
    findings.push({ key: `count:${deal.file}|${note.file}:${n}`, kind: 'quantity', status: S.disagrees, title: `The ${titleOf(deal)} says ${sayNumber(x.value)}, the ${titleOf(note)} says ${sayNumber(y.value)}: "${y.word}"`, detail: 'Both papers count the same things.', calc: `${sayNumber(x.value)} - ${sayNumber(y.value)} = ${sayNumber(x.value - y.value)}`, evidence: e, data: { a: deal.file, b: note.file } });
  }
  if (good.length) findings.push({ key: `count-ok:${deal.file}|${note.file}`, kind: 'quantity', status: S.agrees, title: `The number of units is the same in the ${titleOf(deal)} and the ${titleOf(note)}`, detail: '', evidence: good.slice(0, 6), data: { a: deal.file, b: note.file } });
  return { result: findings.length ? `${findings.map((f) => f.title).join('; ')}.` : 'The two papers do not count the same things.', findings, none: !findings.length };
}
