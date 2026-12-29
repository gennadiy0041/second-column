// Prices for one thing times the number of the things, when both stand in the text: "142 square metres" in one clause and
// "AED 170,400, that is AED 1,200 for each square metre" in another one. Then the places and the sizes that a paper names:
// "office 1507", "142 sqm". They must be the same in every paper about the place.

import { evidence } from './facts.js';
import { low, fold, normal } from './normal.js';
import { passageOf } from './read.js';
import { round2 } from './values.js';
import { sayNumber } from './say.js';
import { termMonths } from './spans.js';
import { between } from './names.js';
import { STATUS as S, titleOf } from './checks.js';

const near = (a, b, tol = 0.011) => Math.abs(a - b) <= tol;
const say = (v) => sayNumber(v, Number.isInteger(v) ? 0 : 2);

// "142 square metres", "1,530 sq ft", "142 متر مربع"
const AREA = /(?<![\d.,/-])(\d[\d,]*(?:\.\d+)?)\s*(square met(?:re|er)s?|sq\.?\s?m(?:t|tr|trs|ts)?\b\.?|sqm\b|m2(?!\p{L})|m²|square f(?:ee|oo)t|sq\.?\s?ft\b\.?|sqft\b|(?:متر|مترا|امتار|م)\s?(?:مربع(?:ا|ه)?|2|²)(?!\p{L})|قدم(?:ا)?\s?مربع(?:ا|ه)?|hectares?\b|ha\b|acres?\b|هكتار(?:ا|ات)?|فدان(?:ا)?|دونم(?:ا|ات)?)/gu;
const kindOf = (w) => (/^h|هكتار/.test(w) ? 'hectare' : /^acre|فدان/.test(w) ? 'acre' : /دونم/.test(w) ? 'dunam' : /f(?:ee|oo)?t|قدم/.test(w) ? 'foot' : 'metre');
export function areasOf(doc) {
  const out = [];
  for (const g of doc.passages) {
    if (g.part && g.part !== 'body') continue;
    const t = low(g.text);
    // "420 متراً مربعاً": the signs of the vowels are left out in t.
    const N = t.length === g.text.length ? null : normal(g.text);
    if (N && N.n.length !== t.length) continue;
    for (const m of t.matchAll(AREA)) {
      const [s, e] = N ? N.span(m.index, m.index + m[0].length) : [m.index, m.index + m[0].length];
      const value = Number(m[1].replace(/,/g, ''));
      const near1 = /(?:about|approx\w*|around|circa|حوالي|نحو|تقريبا)\s*$/.test(t.slice(Math.max(0, m.index - 24), m.index));
      if (!(value > 1) || /(?:per|each|every|for|لكل|عن كل|up to|at least)\s*(?:\(\s*)?$/.test(t.slice(Math.max(0, m.index - 24), m.index)) && !/\bfor\s*$/.test(t.slice(0, m.index))) continue;
      out.push({ at: g.id, s, e, value, near1, kind: kindOf(m[2]), text: g.text.slice(s, e) });
    }
  }
  return out;
}
const PER_AREA = /^\s*\)?\s*(?:per|a|for (?:each|every|one|a)|each|\/|لكل|عن كل|للمتر|لل)\s*(square met|sq\.?\s?m|sqm|m2|m²|square f|sq\.?\s?ft|sqft|متر|المتر|قدم|مربع)/;
const LINK = /that is|\bi\.?e\.?\b|which is|equal|\bat\b|\bor\b|=|\(|\btotal|\btogether|\bin all|\baltogether|\bmakes?\b|\bcomes to|(?:^|[\s(])(?:اي|بواقع|بمعدل|وهو|يعادل|(?:و|ب)?(?:ال)?اجمال\S*|(?:و|ب)?(?:ال)?مجموع\S*)(?!\p{L})/u;

// rates: [{ f, unit }], things: [{ f, b }], one(unit) -> the word without its ending. -> the form of sums.js
// "a guide of 180 pages. Part 1 has 110 pages, part 2 has 70 pages": the number of the unit that the price counts
export const PARTLY = /(?:\b(?:first|last|next|up to|at least|at most|minimum|maximum|more than|less than|over|under|each|per|every|about|every|extra|additional|page|part|no\.?|than)|(?:^|\s)(?:اول|اخر|حتي|كل|لكل|من|عن|حوالي|نحو|اضافي\p{L}*))\s*$/u;
function numberOf(doc, unit, one) {
  const b = one(unit);
  const out = [];
  for (const g of doc.passages) {
    if ((g.table && g.text.length < 24) || (g.part && g.part !== 'body') || !/\d/.test(g.text)) continue;
    const t = low(g.text);
    if (t.length !== g.text.length) continue;
    for (const m of t.matchAll(/(?<![\d.,/-])(\d{1,3}(?:,\d{3})+|\d+)\s+(?:[a-z-]+\s+)?(\p{L}{3,})/gu)) {
      const words = m[0].replace(m[1], '').trim().split(/\s+/);
      const w = words.find((x) => one(x) === b);
      if (!w || (words[0] !== w && /^(?:for|per|a|each|every|and|or|of|in|to|x)$/.test(words[0])) || PARTLY.test(t.slice(Math.max(0, m.index - 24), m.index))) continue;
      out.push({ value: Number(m[1].replace(/,/g, '')), at: g.id, s: m.index, e: m.index + m[1].length });
    }
  }
  const v = [...new Set(out.map((x) => x.value))].sort((p, q) => q - p);
  if (v.length === 1 || (v.length > 2 && near(v.slice(1).reduce((p, q) => p + q, 0), v[0]))) return out.find((x) => x.value === v[0]);
  return null;
}
const f2unit = (doc, f) => /^\s*\)?\s*(?:per|a|each|for (?:each|every|one|a)|\/)\s*(day|night|week)\b/.exec(low(passageOf(doc, f.at).text.slice(f.e, f.e + 24)))?.[1] ?? (/^\s*(?:في |لكل |عن كل )(?:ال)?(يوم|اسبوع|ليله)(?!\p{L})/u.exec(low(passageOf(doc, f.at).text.slice(f.e, f.e + 24)).replace(/^\s*(?:درهم\S*|ريال\S*)/, '')) ? { يوم: 'day', اسبوع: 'week', ليله: 'night' }[/(يوم|اسبوع|ليله)/.exec(low(passageOf(doc, f.at).text.slice(f.e, f.e + 30)))[1]] : null);
export function unitSums(doc, { rates, things, one, done = [], rate = null, E }) {
  const out = [];
  const money = doc.facts.filter((f) => f.type === 'money' && !f.inGrid && !f.limit && f.value > 0 && f.role !== 'vat');
  const areas = areasOf(doc);
  // The Arabic word without its vowels can have two letters: ضيف, ضيوف
  const word = (b) => b.length > 2 || /^[\u0621-\u064A]{2}$/.test(b);
  const list = rates.map((r) => ({ f: r.f, u: r.unit, n: [...new Set(things.filter((x) => x.b === one(r.unit) && word(x.b)).map((x) => x.f.value))], at: things.find((x) => x.b === one(r.unit))?.f }));
  // "AED 900 per day, AED 1,800 in total" and "2 days" in another sentence
  for (const p of money.filter((f) => !list.some((x) => x.f === f) || !list.find((x) => x.f === f).n.length)) {
    const u = f2unit(doc, p);
    if (!u) continue;
    const l = doc.facts.filter((f) => f.type === 'duration' && f.unit === u && !f.limit && !f.per && !f.inGrid && !f.work && [null, 'term'].includes(f.role) && f.value > 1 && !/(?:within|after|before|every|each|at least|up to|than)\s*(?:the )?$/.test(low(passageOf(doc, f.at).text.slice(Math.max(0, f.s - 20), f.s))));
    if (new Set(l.map((f) => f.value)).size !== 1) continue;
    const y = list.find((x) => x.f === p);
    if (y) { y.n = [l[0].value]; y.at = l[0]; y.total = true; y.u = u; } else list.push({ f: p, n: [l[0].value], at: l[0], total: true, u });
  }
  for (const x of list) if (x.n.length !== 1) { const u = rates.find((r) => r.f === x.f).unit; const c = word(one(u)) && numberOf(doc, u, one); if (c) { x.n = [c.value]; x.at = c; } }
  for (const f of money) {
    const k = PER_AREA.exec(low(passageOf(doc, f.at).text.slice(f.e, f.e + 40)));
    if (!k) continue;
    const l = areas.filter((x) => x.kind === (/f|قدم/.test(k[1]) ? 'foot' : 'metre'));
    list.push({ f, n: [...new Set(l.map((x) => x.value))], at: l[0] });
  }
  for (const { f: p, n, at, total, u } of list) {
    if (n.length !== 1 || !at) continue;
    const g = passageOf(doc, p.at);
    if (g.table && g.text.length < 40) continue;
    const cut = [...g.text.matchAll(/[.;؛]\s|\n/g)].map((m) => m.index + 1);
    const [a, b] = [Math.max(0, ...cut.filter((i) => i <= p.s)), Math.min(g.text.length, ...cut.filter((i) => i >= p.e))];
    // "for each bus in a year" in a contract for some years: the sum can be for one year or for all of them
    const months = /^[^.,;،]{0,40}(?:\b(?:a|per|each|every)\s+year\b|(?:في|لكل|كل) (?:ال)?(?:سنه|عام)(?!\p{L}))/u.test(low(g.text.slice(p.e, b))) ? termMonths(doc) : null;
    // "for each student and month": two units, and only one of them is counted here
    const second = /^[^.,;،]{0,40}\b(?:and|per|a|each|every)\s+(?:\w+ )?(hour|day|week|month|night|year|visit)\b|^[^.,;،]{0,40}(?:في|لكل|كل) (?:ال)?(ساعه|يوم|اسبوع|شهر|ليله)(?!\p{L})/u.exec(low(g.text.slice(p.e, b)));
    const here = money.filter((x) => x !== p && x.at === p.at && x.s >= a && x.e <= b);
    if (!here.length || here.length > 3) continue;
    const big = [...here].sort((x, y) => y.value - x.value)[0];
    // "AED 650 for one lift in a month, that is AED 2,600 a month for the four lifts"
    const per2 = second && ({ شهر: 'month', اسبوع: 'week', يوم: 'day' }[second[2]] ?? second[1]);
    // "AED 38 per student and year, AED 34,200 for the first year"
    const said2 = second && new RegExp(`^\\s*(?:for|in) (?:the |each |every )?(?:first |whole |full |one )?${per2}\\b`).test(low(g.text.slice(big.e, b)));
    // "A cook costs AED 400 per day, in total AED 2,400" with 3 cooks and "for two days": the days count too
    const overall = second && !total && p.e <= big.s && /\b(?:in total|in all|altogether|total)\b|اجمال|مجموع/.test(low(g.text.slice(p.e, big.s))) && !/^\s*(?:درهم\S*\s*)?(?:per|a|each|every|في|كل|لكل)\s/.test(low(g.text.slice(big.e, b)));
    const span9 = overall ? [...new Set(doc.facts.filter((x) => x.type === 'duration' && x.unit === per2 && !x.inGrid && !x.limit && !x.working && !['payment_days', 'notice', 'warranty', 'probation', 'leave'].includes(x.role)).map((x) => x.value))] : [];
    if (overall && span9.length !== 1) continue;
    const times9 = overall ? span9[0] : 1;
    if (second && big.per !== per2 && !said2 && !overall && !(total && per2 === u)) continue;
    const rest = here.filter((x) => x !== big);
    if (rest.length && !/\btotal|\bin all|altogether|together|اجمال|مجموع/.test(low(g.text.slice(a, b)))) continue;
    // "AED 540 per user, AED 24,300 per year"
    const beside = p.s < big.s && /^\s*(?:each(?=\s*,)|(?:per|for (?:each|one|every)|each|لكل|عن كل)\s+\p{L}+)\s*[,،]\s*(?:[a-z]{3}\s*)?$/u.test(low(g.text.slice(p.e, big.s)).replace(/^(\s*(?:per|for (?:each|one|every)|each)\s+\p{L}+)\s+(?:and|per|a|each|in a)\s+(?:year|month|week|day)(?=\s*[,،])/u, '$1')) && !rest.length;
    // "7,200 dirhams for one bus, and the rent of the five buses 36,000 dirhams": the words before the sum count the same things
    const lead = p.e <= big.s ? low(g.text.slice(p.e, big.s)).replace(/[^\p{L}\d ]/gu, ' ').trim().split(/\s+/).slice(-6) : [];
    const word = rates.find((r) => r.f === p)?.unit;
    const counted = !!word && !rest.length && lead.some((w) => { const x = w.replace(/^و?(?:ال)?(?=[\u0621-\u064A]{3})/, ''); return [x, x.replace(/ات$/, 'ه'), x.replace(/ات$/, '')].some((y) => one(y) === one(word)); }) && lead.some((w) => (WORD[w.replace(/^(?:و|ب|ل)?(?:ال)?/, '')] ?? Number(w)) === n[0]);
    if (!beside && !counted && !LINK.test(low(g.text.slice(Math.min(p.e, big.e), Math.max(p.s, big.s)))) && !LINK.test(low(g.text.slice(big.e, Math.min(b, big.e + 14)))) || done.concat(out).some((d) => d.at === big.at && d.s < big.e && d.e > big.s)) continue;
    if (total && !/\btotal|\bin all\b|altogether|together|اجمال|مجموع/.test(low(g.text.slice(Math.min(p.e, big.e), Math.max(p.s, big.s)) + g.text.slice(big.e, Math.min(b, big.e + 20))))) continue;
    const own = round2(n[0] * p.value * times9);
    const want = round2(own + rest.reduce((z, x) => z + x.value, 0));
    const ks = [1, 1 + (rate ?? 5) / 100];
    const ok = ks.some((k) => near(want * k, big.value, 0.51));
    // 840 and 480: the same digits in another order
    const turned = [...String(big.value)].sort().join('') === [...String(want)].sort().join('');
    if (!ok && ((months ?? 0) > 13 || (!turned && (big.value > want * 1.6 || big.value < want / 1.6)))) continue;
    out.push({ ok, keep: 'sure', sure: true, want, was: big.value, currency: big.currency, calc: `${sayNumber(n[0])} x ${times9 > 1 ? `${sayNumber(times9)} x ` : ''}${say(p.value)}${rest.map((x) => ` + ${say(x.value)}`).join('')} = ${say(want)}`, at: big.at, s: big.s, e: big.e, more: [E(p), evidence(doc, at.at, at.s, at.e, { value: n[0] })] });
  }
  return out;
}

const WORD = { two: 2, three: 3, four: 4, five: 5, six: 6, twelve: 12, دفعتين: 2, قسطين: 2, شيكين: 2, ثلاث: 3, ثلاثه: 3, اربع: 4, اربعه: 4, خمس: 5, خمسه: 5, ست: 6, سته: 6 };
const PARTS = /(?<!\p{L})(two|three|four|five|six|ثلاث|ثلاثه|اربع|اربعه|خمس|خمسه|ست|سته|\d)\s+(?:equal |separate )?(?:parts|instal?ments|payments|stages|transfers|دفعات|اقساط|مراحل)(?!\p{L})|(?<!\p{L})(?:علي |في )?(دفعتين|قسطين)(?!\p{L})/u;
const EACH = /(?<!\p{L})(?:ب|علي |في )?(two|three|four|five|six|twelve|شيكين|ثلاثه|اربعه|خمسه|سته|\d{1,2})\s+(?:post-?dated |bank |equal )?(cheques|checks|instal?ments|payments|شيكات|اقساط|دفعات)(?!\p{L})/u;
// "pays in three parts: 90,000 after the signature, 54,000 after the first report and 36,000 at the end" and
// "with four cheques of AED 42,600 each": the parts must make the one sum of the contract.
// "The Club pays a deposit of two monthly rents, AED 7,480" and the rent of one month in the text or in the total of the table
// "The price is AED 21,000 for six hours. ... Food, AED 6,660. ... All together AED 27,660": the parts of the text make the sum
const ALL9 = /\b(?:all together|altogether|in all|in total|together|the sum of both|both together)\s*(?:is|are|this is|it is|that is|:|makes?)?\s*(?:[a-z]{3}\s*)?$|(?:^|[.;\n]\s*)(?:the )?sum\s*(?:is|:)?\s*(?:[a-z]{3}\s*)?$|(?:^|\s)(?:(?:ال)?مجموع(?: (?:ال)?(?:كلي|مبلغين))?|معا)\s*(?:هو|:)?\s*$/;
const NOT_PART9 = /deposit|insur|penalt|\bfine\b|guarantee|refund|advance|\blate\b|delay|limit|discount|until|instead|budget|\bextra\b|additional|\bper\b|\beach\b|\bevery\b|half|third|quarter|%|عربون|تامين|غرام|ضمان|خصم|مقدم|تاخير|اضافي|لكل|نصف|ربع/;
// "The rent is AED 95 per hour. For 12 hours a week this is AED 1,140 per week."
export function forSums(doc, { done = [], E }) {
  if (!['contract', 'purchase_order', 'order', 'invoice'].includes(doc.type)) return [];
  const out = [];
  const M = doc.facts.filter((f) => f.type === 'money' && !f.inGrid && !f.limit && f.value > 0 && f.form !== 'words');
  // "in total AED 2,400", "the oven AED 900", "The Client pays AED 3,800"
  if (doc.paidFrom && !done.some((d) => d.at === doc.paidFrom.whole.at)) {
    const { whole: w, parts } = doc.paidFrom;
    const want = round2(parts.reduce((s, x) => s + x.value, 0));
    out.push({ ok: near(want, w.value), keep: 'sure', sure: true, want, was: w.value, currency: w.currency, calc: `${parts.map((x) => say(x.value)).join(' + ')} = ${say(want)}`, at: w.at, s: w.s, e: w.e, more: parts.map(E) });
  }
  // "50% of AED 84,000 | AED 42,000": a row of a bill that says how it was calculated
  for (const t of doc.tables ?? []) for (const r of t.rows) {
    const c = r.filter(Boolean).map((id) => passageOf(doc, id)).filter((g) => g?.text.trim());
    const m = c.length === 2 ? /(?:^|\s)(\d{1,2}(?:\.\d+)?)\s?% (?:of|من) (?:[a-z]{3} )?(\d[\d,]*(?:\.\d+)?)(?: (?:aed|درهم\S*))?\s*$/.exec(low(c[0].text)) : null;
    const v = m && doc.facts.find((f) => f.type === 'money' && f.at === c[1].id) ;
    const n = m && (v?.value ?? Number(/^\s*(?:[a-z]{3} )?(\d[\d,]*(?:\.\d+)?)\s*$/.exec(low(c[1].text))?.[1]?.replace(/,/g, '')));
    if (!m || !(n > 0) || done.some((d) => d.at === c[1].id)) continue;
    const base = Number(m[2].replace(/,/g, ''));
    const want = round2(base * Number(m[1]) / 100);
    if (n > want * 2 || n < want / 2) continue;
    out.push({ ok: near(want, n, 0.02 * Math.max(1, want / 1000)), keep: 'sure', sure: true, want, was: n, currency: v?.currency ?? doc.currency, calc: `${m[1]}% of ${say(base)} = ${say(want)}`, at: c[1].id, s: v?.s ?? 0, e: v?.e ?? c[1].text.length, more: [evidence(doc, c[0].id, 0, c[0].text.length)] });
  }
  for (const f of M) {
    const g = passageOf(doc, f.at).text;
    const m = /(?:\bfor|\bwith|\bin|(?:^|\s)(?:ل|عن|مقابل))\s*(\d{1,4})\s+(hours?|days?|weeks?|months?|visits?|lessons?|nights?|ساعه|ساعات|يوما?|ايام|شهرا?|اشهر|زياره|زيارات|درسا?|دروس)[^.;؛\d]{0,24}?\s(?:this|that|it) (?:is|makes|gives|comes to|will be)\s*(?:[a-z]{3}\s*)?$|(?:^|\s)(?:ل|عن|مقابل)\s*(\d{1,4})\s+(ساعه|ساعات|يوما?|ايام|شهرا?|اشهر|زياره|زيارات|درسا?|دروس)[^.;؛\d]{0,24}?\s(?:يكون|يصبح|يبلغ)(?: (?:ال)?(?:مبلغ|مجموع|اجر))?\s*$/u.exec(low(g.slice(Math.max(0, f.s - 90), f.s)));
    if (!m) continue;
    const u = (m[2] ?? m[4]).replace(/s$/, '');
    const unit = { ساعه: 'hour', ساعات: 'hour', يوم: 'day', يوما: 'day', ايام: 'day', شهر: 'month', شهرا: 'month', اشهر: 'month', زياره: 'visit', زيارات: 'visit', درس: 'lesson', درسا: 'lesson', دروس: 'lesson' }[u] ?? u;
    const each = M.filter((x) => x !== f && (x.per === unit || new RegExp(`^\\s*\\)?\\s*(?:درهم\\S*\\s*)?(?:per|an?|each|every|for (?:each|every|one|an?)) (?:\\w+ )?${unit}\\b`).test(low(passageOf(doc, x.at).text.slice(x.e, x.e + 40)))));
    if (new Set(each.map((x) => x.value)).size !== 1 || done.some((d) => d.at === f.at && d.s < f.e && d.e > f.s)) continue;
    const n = Number(m[1] ?? m[3]);
    const want = round2(n * each[0].value);
    if (f.value > want * 2 || f.value < want / 2) continue;
    out.push({ ok: near(want, f.value, 0.51), keep: 'sure', sure: true, want, was: f.value, currency: f.currency, calc: `${sayNumber(n)} x ${say(each[0].value)} = ${say(want)}`, at: f.at, s: f.s, e: f.e, more: [E(each[0])] });
  }
  return out;
}
export function clauseSums(doc, { done = [], rate = null, E }) {
  if (!['contract', 'purchase_order', 'order'].includes(doc.type)) return [];
  const L = doc.facts.filter((f) => f.type === 'money' && !f.inGrid && f.value > 0 && f.role !== 'vat' && f.form === 'figures' && !(f.fig && f.twin === undefined && f.inWords));
  const T = L.filter((f) => ALL9.test(low(passageOf(doc, f.at).text.slice(Math.max(0, f.s - 40), f.s))));
  if (T.length !== 1 || (L[L.length - 1].value > T[0].value && L[L.length - 1].at !== T[0].at)) return [];
  const t = T[0];
  const i = L.indexOf(t);
  const part = (f) => { const g = passageOf(doc, f.at).text; const [a, b] = [Math.max(0, ...[...g.slice(0, f.s).matchAll(/[.;؛]\s|\n/g)].map((m) => m.index + 1)), f.e + ((/[.;؛](?=\s|$)|\n/.exec(g.slice(f.e))?.index) ?? g.length)]; return low(g.slice(a, b)); };
  const turned9 = L.slice(0, i).every((f) => f.at === t.at);
  const l = L.slice(0, i).filter((f) => !f.limit && (f.role !== 'unit_price' || (f.at === t.at && f.per === 'month')) && (f.value < t.value || turned9));
  const good = l.filter((f) => { const m = part(f); const own = m.replace(/(?:\bat )?(?:[a-z]{3} )?[\d.,]+ (?:each|per \w+)/g, ' ').replace(/\bper (?:month|year)\s*:/g, ' '); return !NOT_PART9.test(own); });
  if (good.length < 2 || good.length > 5 || good.length !== l.filter((f) => !/deposit|insur|penalt|\bextra\b|additional|عربون|تامين|غرام|اضافي/.test(part(f))).length || new Set(good.map((f) => f.value)).size !== good.length || new Set([t, ...good].map((f) => f.currency ?? doc.currency)).size !== 1) return [];
  if (done.some((d) => d.at === t.at && d.s < t.e && d.e > t.s)) return [];
  const want = round2(good.reduce((z, f) => z + f.value, 0));
  const ok = [1, 1 + (rate ?? 5) / 100].some((k) => near(want * k, t.value, 0.51));
  if (!ok && [...String(t.value)].sort().join() !== [...String(want)].sort().join() && (t.value > want * 1.4 || t.value < want / 1.4)) return [];
  return [{ ok, keep: 'sure', sure: true, want, was: t.value, currency: t.currency, calc: `${good.map((f) => say(f.value)).join(' + ')} = ${say(want)}`, at: t.at, s: t.s, e: t.e, more: good.slice(0, 3).map(E) }];
}
export function rentSums(doc, { done = [], E }) {
  const out = [];
  const texts = doc.facts.filter((f) => f.type === 'money' && !f.limit && !f.inGrid && f.value > 0);
  const R = [...new Set(texts.filter((f) => f.per === 'month' && !['penalty', 'discount'].includes(f.role)).map((f) => f.value))];
  const heads = (s) => (s.at?.amount >= 0 ? low(s.cols?.[s.at.amount]?.label ?? '') : '');
  const T = doc.sections.filter((s) => /per month|monthly|a month|each month|شهري|في الشهر|للشهر/.test(heads(s))).flatMap((s) => s.sums.filter((x) => x.kind === 'total' && x.value > 0));
  const one = T.length ? (new Set(T.map((x) => x.value)).size === 1 ? { value: T[0].value, at: T[0].at, s: 0, e: null } : null) : R.length === 1 ? texts.find((f) => f.per === 'month' && f.value === R[0]) : null;
  if (!one) return out;
  for (const f of texts.filter((x) => !x.per && x.value > one.value)) {
    if (done.some((d) => d.at === f.at && d.s < f.e && d.e > f.s)) continue;
    const m = /(?<!\p{L})(two|three|four|five|six|\d{1,2})\s+(?:monthly (?:rents?|payments?|fees?)|months?['’]? (?:of )?(?:the )?(?:rent|fee)|months of (?:the )?(?:rent|fee))[^\d.;]{0,30}$|(?:(?<!\p{L})(ثلاثه|اربعه|\d{1,2}) (?:اشهر|شهور)|(ايجار|اجره) شهرين)[^\d.;]{0,30}$/u.exec(low(passageOf(doc, f.at).text.slice(Math.max(0, f.s - 80), f.s)));
    if (!m || /\b(?:total|whole)\b|اجمالي/.test(m[0])) continue;
    const n = m[3] ? 2 : WORD[m[1] ?? m[2]] ?? Number(m[1] ?? m[2]);
    const want = round2(n * one.value);
    if (f.value > want * 1.6 || f.value < want / 1.6) continue;
    out.push({ ok: near(want, f.value, 0.51), keep: 'sure', sure: true, want, was: f.value, currency: f.currency, calc: `${sayNumber(n)} x ${say(one.value)} = ${say(want)}`, at: f.at, s: f.s, e: f.e, more: [evidence(doc, one.at, one.s, one.e, { value: one.value })] });
  }
  return out;
}
const TIMES = /\d\s*[x×]\s*\d|\b(?:increase|discount|instead|until|before|after that|penalt|late|deposit|guarantee)|خصم|بدلا|غرامه|ضمان/;
const SHARE = /(?<![\p{L}\d-]|\b(?:first|second|last|third) )(?:((?:one |a )?half)|((?:one|a) quarter)|((?:one|a) third)|(two thirds)|(three quarters))(?=\s+(?:is|are|will be|shall be|must be|of the (?:price|fee|total|amount|sum)|in advance|at|on|now|before|after|with)\b|\s*[(,:])|(?<!\p{L})(?:و|ب)?(?:(?:ال)?(نصف)|(?:ال)?(ربع)|(?:ال)?(ثلث)|(ثلثا|ثلثي|الثلثان|الثلثين)|(ثلاثه ارباع))(?!\p{L})(?!\s*(?:ساعه|سنوي|قرن|شهر|يوم))/u;
const SHARES = [1 / 2, 1 / 4, 1 / 3, 2 / 3, 3 / 4];
// "AED 2,500 is paid now, and AED 7,000 on the day of the wedding": each sum has its own time, and together they are the price
const WHEN = /\b(?:now|today|at once|in advance|before|after|when|on|at|within|by|balance|rest|remaining)\b|(?<!\p{L})(?:الان|مقدما|عند|بعد|قبل|خلال|يوم|(?:ال)?(?:باقي|متبقي))(?!\p{L})/u;
function timedParts(doc, t, mine, start, total) {
  if (mine.length < 2 || mine.length > 5 || !/\bpa(?:id|ys?|yable)\b|(?<!\p{L})(?:ي|ت)?دفع/u.test(t) || /\b(?:each|every|per|or|if|late|penalt\w*|refund\w*|deposit|instead|fine|extra|additional|month|monthly)\b|لكل|غرام|تامين|شهري/.test(t)) return false;
  return mine.every((f, i) => f.value < total.value && !f.per && [null, 'part', 'prepayment', 'stage', 'total'].includes(f.role) && WHEN.test(t.slice(f.e - start, mine[i + 1] ? mine[i + 1].s - start : t.length)));
}
export function partSums(doc, { done = [], rate = null, E }) {
  const out = [];
  const money = doc.facts.filter((f) => f.type === 'money' && !f.inGrid && !f.limit && f.value > 0 && !['vat', 'penalty', 'guarantee'].includes(f.role));
  const taken = (f) => done.concat(out).some((d) => (d.at === f.at && d.s < f.e && d.e > f.s) || (d.more ?? []).some((m) => m.at === f.at && m.s === f.s));
  for (const g of doc.passages) {
    if (g.table && g.text.length < 60) continue;
    for (const m of g.text.matchAll(/[^.;؛\n]+(?:[.](?!\s|$)[^.;؛\n]*)*/g)) {
      const t = low(m[0]);
      const mine = money.filter((f) => f.at === g.id && f.s >= m.index && f.e <= m.index + m[0].length).sort((x, y) => x.s - y.s);
      if (!mine.length || mine.some(taken) || /%/.test(t)) continue;
      const rest = (l) => [...new Map(money.filter((f) => !l.includes(f) && f.value > Math.max(...l.map((x) => x.value)) && !['unit_price', 'deposit', 'prepayment', 'part'].includes(f.role) || (!l.includes(f) && f.per === 'year')).map((f) => [f.value, f])).values()];
      const ks = [1, 1 + (rate ?? 5) / 100, 1 / (1 + (rate ?? 5) / 100)];
      // "The fee is AED 27,300: field work AED 16,000, map AED 7,500, posts AED 3,800": the parts make the sum in front of the colon
      const list0 = mine.slice(1);
      const gap = (a, b) => t.slice(a.e - m.index, b.s - m.index);
      if (list0.length > 1 && /^\s*(?:\([^)]{0,40}\)|[a-z ]{0,24}|[\u0621-\u064A ]{0,24})\s*(?::|(?:made up|consist\w*|composed) of|(?:و?(?:تتكون|يتكون|تتالف|يتالف|موزعه?)) (?:من|علي))/u.test(gap(mine[0], mine[1])) && list0.every((f, i) => f.value < mine[0].value && !f.per && !['unit_price', 'deposit'].includes(f.role) && (!i || !/[()]|\b(?:or|per|each|up to)\b|(?<!\p{L})(?:او|لكل)(?!\p{L})/u.test(gap(list0[i - 1], f)))) && !/^\s*(?:per|each|a|for (?:each|one)|لكل)(?!\p{L})/u.test(t.slice(list0[list0.length - 1].e - m.index)) && !TIMES.test(t) && new Set(mine.map((f) => f.currency ?? doc.currency)).size === 1) {
        const want = round2(list0.reduce((z, f) => z + f.value, 0));
        const f = mine[0];
        const ok = ks.some((k) => near(f.value * k, want, 0.51));
        if (ok || (want < f.value * 1.5 && want > f.value / 1.5)) out.push({ ok, keep: true, sure: true, want, was: f.value, currency: f.currency, calc: `${list0.map((x) => say(x.value)).join(' + ')} = ${say(want)}`, at: f.at, s: f.s, e: f.e, more: list0.slice(0, 3).map(E) });
        continue;
      }
      // "One third is paid in advance (AED 9,100)": the part of the one price of the contract
      // "One third (AED 8,200) at the start, two thirds (AED 16,400) after the work": each part has its own sum
      const F = [...t.matchAll(new RegExp(SHARE.source, 'gu'))];
      const own1 = F.map((x, i) => mine.filter((f) => f.s - m.index > x.index && f.s - m.index < (F[i + 1]?.index ?? 1e9)));
      const each1 = F.length > 1 && own1.every((l) => l.length === 1) && mine.length === F.length;
      let hits = 0;
      for (const [i, fr] of (each1 ? F : F.slice(0, 1)).entries()) if ((each1 || (F.length === 1 && mine.length === 1)) && own1[i][0] && !own1[i][0].per && /\b(?:pa(?:id|ys?|yable|yment)|advance|due|deposit)\b|دفع|مقدم|سدد|عربون/.test(t)) {
        const share = SHARES[fr.slice(1).findIndex((x) => x !== undefined) % 5];
        const f = own1[i][0];
        const T = rest(mine).filter((x) => ['total', 'contract_total', 'grand'].includes(x.role));
        const hit = T.find((x) => ks.some((k) => near(x.value * k * share, f.value, 1)));
        const want = T.length === 1 ? round2(T[0].value * share) : 0;
        if (hit || (want && f.value < want * 1.4 && f.value > want / 1.4)) out.push({ ok: !!hit, sure: true, want: hit ? f.value : want, was: f.value, currency: f.currency, calc: `${fr[0].trim()} of ${say((hit ?? T[0]).value)} = ${say(hit ? f.value : want)}`, at: f.at, s: f.s, e: f.e, more: [E(hit ?? T[0])] });
        if (hit || want) hits++;
      }
      if (hits) continue;
      const T0 = rest(mine).filter((x) => ['total', 'contract_total', 'grand'].includes(x.role));
      if (['contract', 'purchase_order', 'order'].includes(doc.type) && T0.length === 1 && !PARTS.test(t) && timedParts(doc, t, mine, m.index, T0[0]) && new Set([T0[0], ...mine].map((f) => f.currency ?? doc.currency)).size === 1) {
        const want = round2(mine.reduce((z, f) => z + f.value, 0));
        const ok = ks.some((k) => near(T0[0].value * k, want, 0.51));
        if (ok || (T0[0].value < want * 1.4 && T0[0].value > want / 1.4)) { out.push({ ok, keep: true, sure: true, want, was: T0[0].value, currency: T0[0].currency, calc: `${mine.map((x) => say(x.value)).join(' + ')} = ${say(want)}`, at: T0[0].at, s: T0[0].s, e: T0[0].e, more: mine.slice(0, 3).map(E) }); continue; }
      }
      const p = PARTS.exec(t);
      const n = p ? WORD[p[1] ?? p[2]] ?? Number(p[1]) : 0;
      const list = mine.filter((f) => p && f.s - m.index > p.index);
      if (n > 1 && list.length === n && new Set(list.map((f) => f.currency ?? doc.currency)).size === 1) {
        const T = rest(list);
        const want = round2(list.reduce((z, f) => z + f.value, 0));
        const hit = T.find((f) => ks.some((k) => near(f.value * k, want, 0.51)));
        if (hit || (T.length === 1 && T[0].value < want * 1.5 && T[0].value > want / 1.5)) {
          const f = hit ?? T[0];
          // Which of the parts is wrong is not known when another calculation gives the whole sum.
          const known = !hit && done.some((d) => d.ok && d.at === f.at && d.s === f.s);
          out.push({ ok: !!hit, ...(known ? { keep: true } : {}), sure: true, want, was: f.value, currency: f.currency, calc: `${list.map((x) => say(x.value)).join(' + ')} = ${say(want)}`, at: f.at, s: f.s, e: f.e, more: list.slice(0, 3).map(E) });
        }
        continue;
      }
      const q = EACH.exec(t);
      const k0 = q ? WORD[q[1]] ?? Number(q[1]) : 0;
      const one = q && mine.filter((f) => f.s - m.index > q.index);
      if (k0 > 1 && one.length === 1 && (/^\s*(?:each|every one|لكل|كل)\b|^\s*(?:لكل|كل)(?!\p{L})/u.test(low(g.text.slice(one[0].e, one[0].e + 12))) || /(?:cheques|checks|instal?ments|payments) of (?:[a-z]{3}\s*)?$|(?:قيمه|مبلغ) كل(?: \S+)?\s*$|\beach (?:cheque |one |payment |instal?ment )?(?:is |for |of |over )?(?:[a-z]{3}\s*)?$|كل (?:منها|شيك|دفعه|قسط)[^\d]{0,12}$/.test(low(g.text.slice(m.index, one[0].s))))) {
        const T = rest(one);
        const want = round2(k0 * one[0].value);
        const hit = T.find((f) => ks.some((k) => near(f.value * k, want, 0.51 * k0)));
        if (hit || (T.length === 1 && T[0].value < want * 1.5 && T[0].value > want / 1.5)) {
          const f = hit ?? T[0];
          const x = one[0];
          out.push({ ok: !!hit, sure: true, want: round2(f.value / k0), was: x.value, currency: x.currency, calc: `${sayNumber(k0)} x ${say(x.value)} = ${say(want)}${hit ? '' : `, not ${say(f.value)}`}`, at: x.at, s: x.s, e: x.e, more: [E(f)] });
        }
      }
    }
  }
  return out;
}

// ---------- Places ----------

const PLACE = /(?<!\p{L})(berth|booth|stand|stall|bay|slot|pitch|classroom|suite|cabin|locker|gate|jetty|pier|mooring|lot|site|court|(?:ال)?مرسي|(?:ال)?رصيف|(?:ال)?موقف|(?:ال)?جناح|(?:ال)?كشك|(?:ال)?غرفه|(?:ال)?فصل|(?:ال)?ملعب|office|flat|apartment|villa|shop|showroom|warehouse|plot|unit|kiosk|hall|room|studio|(?:ال)?مكتب|(?:ال)?شقه|(?:ال)?فيلا|(?:ال)?محل|(?:ال)?مستودع|(?:ال)?قطعه|(?:ال)?وحده|(?:ال)?قاعه)\s*(?:no\.?|number|nr\.?|#|رقم)?\s*[:#]?\s*((?:[a-z]{1,2}-?)?\d{1,5}(?:-?[a-z]{1,2})?|[a-z]\d{0,4})(?![\p{L}\d]|[.,]\d|\s*%)/gu;
const KIND = { مكتب: 'office', شقه: 'flat', apartment: 'flat', فيلا: 'villa', محل: 'shop', مستودع: 'warehouse', قطعه: 'plot', وحده: 'unit', قاعه: 'hall', غرفه: 'room', كشك: 'kiosk', جناح: 'stand', booth: 'stand', stall: 'stand', موقف: 'bay', رصيف: 'berth', مرسي: 'berth', mooring: 'berth' };
const NOT_AFTER = /^\s*(?:x\b|×|square|sq\b|m2|people|guests|persons|seats|days|months|years|aed|dirham|متر|شخص|درهم)/;
export function placesOf(doc) {
  const out = [];
  for (const g of doc.passages) {
    if (g.part && g.part !== 'body') continue;
    const t = low(g.text);
    if (t.length !== g.text.length) continue;
    for (const m of t.matchAll(PLACE)) {
      if (NOT_AFTER.test(t.slice(m.index + m[0].length)) || (/^[a-z]$/.test(m[2]) && !/[A-Z]$/.test(g.text.slice(m.index, m.index + m[0].length)))) continue;
      const w = m[1].replace(/^ال/, '');
      out.push({ at: g.id, s: m.index, e: m.index + m[0].length, kind: KIND[w] ?? w, no: m[2].replace(/-/g, ''), text: g.text.slice(m.index, m.index + m[0].length) });
    }
  }
  // "Berth | C-17": the word and the number in two cells
  for (const t of doc.tables ?? []) for (const r of t.rows) {
    const c = r.filter(Boolean).map((id) => passageOf(doc, id));
    if (c.length !== 2 || c[0].text.length > 30) continue;
    const m = [...low(`${c[0].text.trim()} ${c[1].text.trim()}`).matchAll(PLACE)][0];
    if (m && m.index + m[0].length === `${c[0].text.trim()} ${c[1].text.trim()}`.length && c[1].text.trim().length <= 8) { const w = m[1].replace(/^ال/, ''); out.push({ at: c[1].id, s: 0, e: c[1].text.length, kind: KIND[w] ?? w, no: m[2].replace(/-/g, ''), text: `${c[0].text.trim()} ${c[1].text.trim()}` }); }
  }
  return out;
}
// "length 14.6 m", "Length of the boat | 14.6 m", "14.6 m long": one measure of one thing
const DIM = /(?<!\p{L})(length|width|height|depth|diameter|thickness|draught|capacity|(?:ال)?طول|(?:ال)?ارتفاع|(?:ال)?عمق|(?:ال)?قطر|(?:ال)?سماكه|(?:ال)?سعه)(?:\s+(?:of|ال)(?:\s?(?:the|each))?\s?\p{L}+){0,2}\s*(?:[:|,]|is|of)?\s*(\d+(?:\.\d+)?)\s*(m|cm|mm|km|ft|litres?|l|kw|hp|kg|tons?|tonnes?|met(?:er|re)s?|متر\p{L}*|سم|ملم|لتر|طن)(?![\p{L}\d²])/gu;
const LONG = /(?<![\d.,])(\d+(?:\.\d+)?)\s*(m|cm|mm|met(?:er|re)s?)\s+(?:in\s+)?(long|wide|high|deep|thick|length|width|height)(?!\p{L})/gu;
const DIMS = { long: 'length', wide: 'width', high: 'height', deep: 'depth', thick: 'thickness', طول: 'length', ارتفاع: 'height', عمق: 'depth', قطر: 'diameter', سماكه: 'thickness', سعه: 'capacity' };
const TO_M = { cm: 0.01, mm: 0.001, سم: 0.01, ملم: 0.001 };
const thingsNear = (t) => new Set(fold(t).split(' ').filter((w) => w.length > 3 && !/\d/.test(w) && !DIMS[w] && !/^(?:length|width|height|depth|diameter|thickness|capacity|with|from|this|that|than|metres?|meters?|details|item|value)$/.test(w)).map((w) => w.replace(/^ال/, '').replace(/s$/, '')));
export function dimsOf(doc) {
  const out = [];
  const read = (t, at, off, end) => {
    const put = (m, d, n, u) => { const w = d.replace(/^ال/, ''); const s = m.index + m[0].lastIndexOf(n); out.push({ at, s: Math.max(0, s - off), e: Math.min(end, s - off + n.length + (m[0].slice(m[0].lastIndexOf(n) + n.length).startsWith(' ') ? 1 : 0) + u.length), kind: DIMS[w] ?? w, value: Number(n) * (TO_M[u] ?? 1), text: `${n} ${u}`, near: thingsNear(t) }); };
    for (const m of t.matchAll(DIM)) put(m, m[1], m[2], m[3]);
    for (const m of t.matchAll(LONG)) put(m, m[3], m[1], m[2]);
  };
  const cells = new Set();
  for (const t of doc.tables ?? []) for (const r of t.rows) { const c = r.filter(Boolean).map((id) => passageOf(doc, id)); c.forEach((g) => cells.add(g.id)); if (c.length === 2 && c[0].text.length < 50 && c[1].text.length < 40) read(low(`${c[0].text} | ${c[1].text}`), c[1].id, c[0].text.length + 3, c[1].text.length); }
  for (const g of doc.passages) if (!cells.has(g.id) && (!g.part || g.part === 'body') && low(g.text).length === g.text.length) read(low(g.text), g.id, 0, g.text.length);
  return out;
}
function compareDims(deal, d, E, where, out, good) {
  const [A, B] = [dimsOf(deal), dimsOf(d)];
  for (const kind of new Set(A.map((x) => x.kind))) {
    const [a, b] = [A, B].map((l) => l.filter((x) => x.kind === kind));
    if (!b.length || new Set(a.map((x) => x.value)).size !== 1 || new Set(b.map((x) => x.value)).size !== 1 || ![...a[0].near].some((w) => b[0].near.has(w))) continue;
    if (Math.abs(a[0].value - b[0].value) < 1e-9) { good.push(E(deal, a[0]), E(d, b[0])); continue; }
    if (Math.max(a[0].value, b[0].value) > 3 * Math.min(a[0].value, b[0].value)) continue;
    out.push({ key: `place:${deal.file}|${d.file}:size:${kind}`, kind: 'term', status: S.disagrees, title: `The ${kind} is ${a[0].text} in the ${titleOf(deal)} and ${b[0].text} in ${where}`, detail: 'The two papers must give the same size.', evidence: [E(deal, a[0]), E(d, b[0])], data: { a: deal.file, b: d.file, what: 'size' } });
  }
}
// "the drawings A-01 to A-06", and a list with A-01 ... A-07
function codeRanges(doc) {
  const out = [];
  for (const g of doc.passages) {
    if (g.part && g.part !== 'body') continue;
    for (const m of g.text.matchAll(/(?<![\p{L}\d])([A-Z]{1,4}-?)(\d{1,3})\s*(?:to|until|through|-|–|إلى|الى|حتى)\s*\1(\d{1,3})(?![\p{L}\d])/gu)) if (Number(m[3]) > Number(m[2])) out.push({ at: g.id, s: m.index, e: m.index + m[0].length, head: m[1], from: Number(m[2]), to: Number(m[3]), text: m[0] });
  }
  return out;
}
// "a map at the scale 1:500"
const scales = (doc) => doc.passages.flatMap((g) => [...g.text.matchAll(/(?<![\d:.,])1\s?:\s?(\d{2,3}(?:,\d{3})+|\d{2,6})(?![\d:])/g)].map((m) => ({ at: g.id, s: m.index, e: m.index + m[0].length, value: Number(m[1].replace(/,/g, '')), text: m[0] })));
// "plate D 48210", "Vehicle D 48210": the mark of one vehicle or machine
const plates = (doc) => doc.passages.flatMap((g) => [...g.text.matchAll(/(?<![\p{L}\d])(?:plate|vehicle|car|van|truck|bus|machine|boat|crane|registration|(?:ال)?لوحة|(?:ال)?مركبة|(?:ال)?سيارة|(?:ال)?شاحنة)\s*(?:no\.?|number|رقم|plate)?\s*:?\s*(\p{Lu}{1,3}[ -]?\d{3,6}|\d{3,6}[ -]?\p{Lu}{1,3})(?![\p{L}\d])/giu)].filter((m) => /\p{Lu}|[\u0621-\u064A]/u.test(m[1])).map((m) => { const s = m.index + m[0].lastIndexOf(m[1]); return { at: g.id, s, e: s + m[1].length, value: m[1].replace(/[ -]/g, '').toUpperCase(), text: m[1] }; }));
// "chassis number JX9VB22K7P0041836", and the same in two cells of a table
const FRAME = /(?:\b(?:chassis|vin|frame|serial|engine|imei|hull)(?: (?:no|number|nr|code))?\.?|(?:رقم )?(?:ال)?(?:شاسيه|هيكل|قاعدة|تسلسلي|محرك)|الرقم التسلسلي)\s*[:#]?\s*$/iu;
const inCells = (doc) => (doc.tables ?? []).filter((t) => !doc.sections?.some((s) => s.table === t.id && ['items', 'people'].includes(s.kind))).flatMap((t) => t.rows).map((r) => r.filter(Boolean).map((id) => passageOf(doc, id)).filter((g) => g?.text.trim())).filter((c) => c.length === 2);
function frames(doc) {
  const out = [];
  const add = (g, s, raw) => { const v = raw.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (v.length >= 6 && /\d{3}/.test(v)) out.push({ at: g.id, s, e: s + raw.length, value: v, text: raw }); };
  for (const g of doc.passages) if (!g.table && (!g.part || g.part === 'body')) for (const m of g.text.matchAll(/(?<![\p{L}\d])([A-Z0-9][A-Z0-9-]{5,24})(?![\p{L}\d])/gu)) if (FRAME.test(g.text.slice(Math.max(0, m.index - 40), m.index))) add(g, m.index, m[1]);
  for (const [a, b] of inCells(doc)) if (FRAME.test(a.text.trim()) && /^\s*[A-Z0-9][A-Z0-9 -]{5,24}\s*$/.test(b.text)) add(b, b.text.search(/\S/), b.text.trim());
  return out;
}
const VEHICLE = /\b(?:vehicle|car|van|truck|bus|lorry|chassis|forklift|tractor|motorcycle|boat|machine)s?\b|سياره|مركبه|شاحنه|حافله/;
function builtIn(doc) {
  const out = [];
  if (!VEHICLE.test(low(doc.passages.slice(0, 40).map((g) => g.text).join('\n')))) return out;
  for (const g of doc.passages) if (!g.table && (!g.part || g.part === 'body')) for (const m of g.text.matchAll(/(?:\b(?:model(?: year)?|year of (?:manufacture|construction|make)|made in|built in|year)|موديل|سنة الصنع)\s*:?\s*((?:19|20)\d\d)(?![\d-])/giu)) { const s = m.index + m[0].length - 4; if (VEHICLE.test(low(g.text)) || !/year\s*:?\s*\d+$/i.test(m[0])) out.push({ at: g.id, s, e: s + 4, value: m[1], text: m[1] }); }
  for (const [a, b] of inCells(doc)) if (/^(?:model|year|model year|year of (?:manufacture|construction|make)|built|موديل|سنة الصنع|السنة)$/iu.test(a.text.trim()) && /^\s*(?:19|20)\d\d\s*$/.test(b.text)) out.push({ at: b.id, s: 0, e: b.text.length, value: b.text.trim(), text: b.text.trim() });
  return out;
}
function compareMarks(deal, d, E, where, out, good) {
  for (const [what, read] of [['scale', scales], ['number of the vehicle', plates], ['chassis or serial number', frames], ['year of the vehicle', builtIn]]) {
    const [A, B] = [read(deal), read(d)];
    if (!A.length || !B.length || A.some((x) => B.some((y) => y.value === x.value))) { if (A.length && B.length) good.push(E(deal, A.find((x) => B.some((y) => y.value === x.value))), E(d, B.find((y) => A.some((x) => y.value === x.value)))); continue; }
    if (new Set(A.map((x) => x.value)).size !== 1 || new Set(B.map((x) => x.value)).size !== 1) continue;
    out.push({ key: `place:${deal.file}|${d.file}:${what}`, kind: 'term', status: S.disagrees, title: `The ${what} is ${A[0].text} in the ${titleOf(deal)} and ${B[0].text} in ${where}`, detail: 'The two papers must name the same one.', evidence: [E(deal, A[0]), E(d, B[0])], data: { a: deal.file, b: d.file, what } });
  }
}
function codeList(doc, head) {
  for (const t of doc.tables ?? []) for (let c = 0; c < 3; c++) {
    const l = t.rows.map((r) => (r[c] ? { id: r[c], m: new RegExp(`^\\s*${head}(\\d{1,3})\\s*$`).exec(passageOf(doc, r[c]).text) } : null)).filter((x) => x?.m).map((x) => ({ id: x.id, n: Number(x.m[1]) }));
    if (l.length >= 2 && l.length >= t.rows.length - 2) return l;
  }
  return null;
}
function compareRanges(deal, d, E, where, out, good) {
  for (const x of codeRanges(deal)) {
    const l = codeList(d, x.head);
    if (!l) continue;
    const miss = Array.from({ length: x.to - x.from + 1 }, (_, i) => x.from + i).filter((n) => !l.some((y) => y.n === n));
    const more = l.filter((y) => y.n > x.to || y.n < x.from);
    const say = (n) => `${x.head}${String(n).padStart(String(x.to).length > 1 || /0/.test(x.text) ? 2 : 1, '0')}`;
    const last = l[l.length - 1];
    if (!miss.length && !more.length) { good.push(E(deal, x), evidence(d, last.id)); continue; }
    out.push({ key: `range:${deal.file}|${d.file}:${x.head}`, kind: 'term', status: S.disagrees, title: `The ${titleOf(deal)} names ${x.text}, ${where} has ${say(Math.min(...l.map((y) => y.n)))} to ${say(Math.max(...l.map((y) => y.n)))}${miss.length && miss.length < 4 && !(miss.includes(x.to)) ? ` without ${miss.map(say).join(', ')}` : ''}`, detail: 'The two papers must name the same numbers.', evidence: [E(deal, x), evidence(d, (more[0] ?? last).id)], data: { a: deal.file, b: d.file, what: 'numbers' } });
  }
}
const PAPERS = ['quote', 'letter', 'record', 'purchase_request', 'other', 'unknown', 'order', 'purchase_order', 'annex', 'invoice', 'amendment', 'delivery_note'];
// Two digits that changed their places in a number that names one thing: flat 1204 and 1240, parking place B2-117 and B2-171.
// Only a number with letters in it, or a number after a word such as "flat" or "parking". Numbers of papers have a check of their own.
const NAMED = /(?<![\p{L}\p{N}.,/:_@#-])(?=[A-Z\d/-]*[A-Z])(?=(?:[A-Z/-]*\d){3})[A-Z\d]+(?:[-/][A-Z\d]+)*(?![\p{L}\p{N}_@%]|[.,:/-][\p{L}\p{N}])/gu;
const SLOT = /(?<!\p{L})(?:flat|apartment|unit|villa|office|room|shop|plot|suite|locker|parking(?: (?:place|space|bay|spot|slot))?|meter|building|(?:ال)?(?:شقه|وحده|فيلا|مكتب|غرفه|محل|قطعه|موقف|مبني|عداد))[ \t]*(?:no\.?|number|nr\.?|#|رقم)?[ \t]*[:|]?[ \t]*(\d{3,8})(?![\p{L}\p{N}%]|[.,/-]\p{N}|[ \t]*(?:x\b|×|sq|m2|aed|usd|people|persons|units|متر|درهم))/gu;
const PAPER_NO = /(?:invoice|contract|agreement|order|quot\w*|offer|ref\w*|receipt|permit|licen[cs]e|trn|iban|p\.?o\.?|note|policy|project|document|فاتوره|عقد|اتفاقيه|امر|عرض|مرجع|رخصه)[^\n.]{0,12}$/;
function namedNumbers(doc) {
  const out = [];
  const put = (at, s, text) => { if (text.replace(/-/g, '') !== (doc.number?.code ?? '').replace(/-/g, '')) out.push({ at, s, e: s + text.length, text, no: text.replace(/[-/]/g, '') }); };
  for (const g of doc.passages) {
    if (g.part && g.part !== 'body') continue;
    const t = low(g.text);
    if (t.length !== g.text.length) continue;
    for (const m of g.text.matchAll(NAMED)) if (!PAPER_NO.test(t.slice(Math.max(0, m.index - 40), m.index))) put(g.id, m.index, m[0]);
    for (const m of t.matchAll(SLOT)) put(g.id, m.index + m[0].lastIndexOf(m[1]), m[1]);
  }
  for (const t of doc.tables ?? []) for (const r of t.rows) {
    const c = r.filter(Boolean).map((id) => passageOf(doc, id)).filter((g) => g.text.trim());
    if (c.length === 2) for (const m of `${low(c[0].text).trim().replace(/:$/, '')}: ${low(c[1].text).trim()}`.matchAll(SLOT)) { const s = c[1].text.indexOf(m[1]); if (s >= 0) put(c[1].id, s, m[1]); }
  }
  return out;
}
const shapeOf = (x) => x.no.replace(/\d/g, '9');
const turned = (a, b) => { const d = [...a].flatMap((c, i) => (c === b[i] ? [] : [i])); return a.length === b.length && d.length === 2 && d[1] === d[0] + 1 && a[d[0]] === b[d[1]] && a[d[1]] === b[d[0]] && /^\d\d$/.test(a.slice(d[0], d[1] + 1)); };
export function turnedNumbers(deal, d) {
  const [A, B] = [namedNumbers(deal), namedNumbers(d)];
  const out = [];
  for (const shape of new Set(A.map(shapeOf))) {
    const [a, b] = [A, B].map((l) => l.filter((x) => shapeOf(x) === shape));
    // A list of numbers with one form is a list of things. One number on each side is one thing.
    if ([a, b].every((l) => new Set(l.map((x) => x.no)).size === 1) && turned(a[0].no, b[0].no)) out.push([a[0], b[0]]);
  }
  return out;
}
export const hasPlaces = (deal, docs) => docs.some((d) => d !== deal && PAPERS.includes(d.type) && (turnedNumbers(deal, d).length > 0 || (placesOf(d).length > 0 && placesOf(deal).length > 0) || (dimsOf(d).length > 0 && dimsOf(deal).length > 0) || codeRanges(deal).some((x) => codeList(d, x.head)) || [scales, plates, frames, builtIn].some((f) => f(deal).length && f(d).length) || (areasOf(d).length > 0 && areasOf(deal).length > 0)));
export function comparePlaces(deal, docs, all = docs) {
  const out = [];
  const good = [];
  const mine = { place: placesOf(deal), area: areasOf(deal) };
  const E = (d, x) => evidence(d, x.at, x.s, x.e, { value: x.no ?? x.value });
  for (const d of docs) {
    if (d === deal || !PAPERS.includes(d.type)) continue;
    const where = ['letter', 'unknown', 'other'].includes(d.type) ? `"${d.file}"` : `the ${titleOf(d)}`;
    const yours = { place: placesOf(d), area: areasOf(d) };
    compareDims(deal, d, E, where, out, good);
    compareRanges(deal, d, E, where, out, good);
    compareMarks(deal, d, E, where, out, good);
    for (const what of ['place', 'area']) for (const kind of new Set(mine[what].map((x) => x.kind))) {
      const val = (x) => (what === 'place' ? x.no : x.value);
      const A = mine[what].filter((x) => x.kind === kind);
      const B = yours[what].filter((x) => x.kind === kind);
      if (!B.length) continue;
      const fits = (x, y) => val(x) === val(y) || ((x.near1 || y.near1) && what === 'area' && Math.abs(x.value - y.value) <= 0.05 * x.value);
      const both = A.find((x) => B.some((y) => fits(x, y)));
      if (both) { good.push(E(deal, both), E(d, B.find((y) => fits(both, y)))); continue; }
      // One place on each side: then both papers speak of the same one
      if (new Set(A.map(val)).size !== 1 || new Set(B.map(val)).size !== 1) continue;
      if (what === 'area' && !(Math.max(A[0].value, B[0].value) <= 2 * Math.min(A[0].value, B[0].value))) continue;
      out.push({ key: `place:${deal.file}|${d.file}:${what}:${kind}`, kind: 'term', status: S.disagrees, title: what === 'place' ? `The ${titleOf(deal)} is for ${A[0].text.replace(/\s*:\s*/, ' ')}, ${where} is about ${B[0].text.replace(/\s*:\s*/, ' ')}` : `The size is ${A[0].text} in the ${titleOf(deal)} and ${B[0].text} in ${where}`, detail: what === 'place' ? 'The two papers must name the same place.' : 'The two papers must give the same size.', evidence: [E(deal, A[0]), E(d, B[0])], data: { a: deal.file, b: d.file, what } });
    }
  }
  for (const d of docs) if (d !== deal && PAPERS.includes(d.type)) for (const [x, y] of turnedNumbers(deal, d)) {
    // The number of a paper in the folder: the check of the references has said it already.
    if (all.some((o) => [x.no, y.no].includes((o.number?.code ?? '').replace(/[-/]/g, '')))) continue;
    if (out.some((f) => f.evidence.some((e) => e.file === d.file && e.at === y.at && e.s < y.e && y.s < (e.e ?? 1e9)))) continue;
    out.push({ key: `place:${deal.file}|${d.file}:turned:${x.no}`, kind: 'term', status: S.look, title: `${x.text} in the ${titleOf(deal)} is ${y.text} in ${['letter', 'unknown', 'other'].includes(d.type) ? `"${d.file}"` : `the ${titleOf(d)}`}`, detail: 'Two digits changed their places. It may be one number with a mistake, or two different numbers.', evidence: [E(deal, x), E(d, y)], data: { a: deal.file, b: d.file, what: 'number' } });
  }
  if (good.length) out.push({ key: `place-ok:${deal.file}`, kind: 'term', status: S.agrees, title: `The place and its size are the same in the ${titleOf(deal)} and in the other papers`, detail: '', evidence: good.slice(0, 6), data: { a: deal.file } });
  return out;
}

// ---------- Names ----------

const TAIL = /^(?:llc|l\.l\.c\.?|ltd\.?|limited|fze|fzco|fzc|inc\.?|est\.?|gmbh|co\.?|company|plc|ذ\.?م\.?م\.?|ش\.?م\.?ك\.?)$/i;
// "Mangrove Watch Society" in the contract and "Mangrove Watch Association" in the decision: all words but one are the same,
// and the paper does not have the right name anywhere.
export function compareNames(deal, docs, { findings = [] } = {}) {
  const out = [];
  const names = [...new Map([...(deal.parties ?? []), ...between(deal)].map((p) => [p.name, p])).values()].map((p) => ({ p, w: p.name.split(/\s+/).filter((x) => x && !TAIL.test(x)) })).filter((x) => x.w.length >= 3 && x.w.length <= 7);
  for (const d of docs) {
    if (d === deal || !['letter', 'record', 'order', 'unknown', 'other', 'purchase_request', 'annex', 'quote'].includes(d.type) || (d.type === 'quote' && docs.filter((x) => x.type === 'quote').length > 1)) continue;
    const all = ` ${d.passages.map((g) => fold(g.text)).join(' ')} `;
    for (const { p, w } of names) {
      if (all.includes(` ${fold(w.join(' '))} `) || findings.some((f) => !f.gone && f.kind === 'party' && [S.disagrees, S.look, S.explained].includes(f.status) && (f.data?.docB === d.file || (f.evidence ?? []).some((e) => e.file === d.file)))) continue;
      const hits = [];
      for (const g of d.passages) {
        const T = [...g.text.matchAll(/[\p{L}\p{N}][\p{L}\p{N}&'’.-]*/gu)].map((m) => ({ t: m[0].replace(/[.'’]+$/, ''), s: m.index, e: m.index + m[0].replace(/[.'’]+$/, '').length }));
        for (let i = 0; i + w.length <= T.length; i++) {
          const x = T.slice(i, i + w.length);
          const off = x.map((y, k) => (fold(y.t) === fold(w[k]) ? -1 : k)).filter((k) => k >= 0);
          if (off.length !== 1 || off[0] === 0 && w.length < 4) continue;
          const y = x[off[0]].t;
          const ar = /[\u0621-\u064A]/.test(y);
          if (/^[a-z]/.test(y) || (ar && (y.length < 4 || /^(?:على|الى|إلى|التي|الذي|هذه|هذا|خلال|لمدة|بعد|قبل)$/.test(y) || (/^ال/.test(w[off[0]]) !== /^ال/.test(y)))) || y.length < 3 || TAIL.test(y) || (/^لل/.test(y) && off[0] === w.length - 1 && !/^\s*(?:$|[.,،؛\n)])/.test(g.text.slice(x.at(-1).e))) || /[\n.;:]/.test(g.text.slice(x[0].s, x.at(-1).s))) continue;
          hits.push({ at: g.id, s: x[0].s, e: x.at(-1).e, text: g.text.slice(x[0].s, x.at(-1).e) });
        }
      }
      if (new Set(hits.map((h) => fold(h.text))).size !== 1) continue;
      const h = hits[0];
      out.push({ key: `name:${deal.file}|${d.file}:${fold(p.name)}`, kind: 'party', status: S.look, title: `"${p.name}" in the ${titleOf(deal)} is "${h.text}" in ${['letter', 'unknown', 'other'].includes(d.type) ? `"${d.file}"` : `the ${titleOf(d)}`}`, detail: 'It may be one name with a mistake, or two different organisations.', evidence: [evidence(deal, p.at, p.s, p.e, { value: p.name }), evidence(d, h.at, h.s, h.e, { value: h.text })], data: { a: p.name, b: h.text, docA: deal.file, docB: d.file, role: p.role } });
    }
  }
  return out;
}
// "dinner for 170 guests", "the price for one guest is AED 85" and "the total is AED 15,300" in three sentences:
// one price for one, one number of them and one total, and no other sum of money
export function plainSums(doc, { rates, things, one, done = [], rate = null, E }) {
  if (!['contract', 'purchase_order', 'order', 'quote'].includes(doc.type) || doc.sections.some((s) => s.kind === 'items')) return [];
  const M = doc.facts.filter((f) => f.type === 'money' && !f.inGrid && f.value > 0 && !f.limit && !['vat', 'penalty', 'guarantee'].includes(f.role) && f.form !== 'words');
  const R = rates.filter((r) => !r.f.limit && !r.f.per);
  const T = M.filter((f) => ['total', 'contract_total', 'grand'].includes(f.role) && f.strong && !f.per);
  if (!R.length && T.length === 1) return monthsSum(doc, { M, t: T[0], things, done, rate, E });
  if (R.length !== 1 || T.length !== 1 || M.some((f) => f !== R[0].f && f !== T[0] && f.value !== T[0].value) || T[0] === R[0].f) return [];
  const [r, t] = [R[0], T[0]];
  if (done.some((d) => d.at === t.at && d.s < t.e && d.e > t.s)) return [];
  // "for each guest and night", "a month": the price has a second measure
  const g = passageOf(doc, r.f.at).text;
  const line = low(g.slice(Math.max(0, g.lastIndexOf('\n', r.f.s) + 1), (g.indexOf('\n', r.f.e) + 1 || g.length + 1) - 1));
  if (/\b(?:hours?|days?|nights?|weeks?|months?|years?|visits?|daily|monthly|weekly|yearly)\b|(?:^|\s)(?:في |لكل |كل |عن كل )?(?:ال)?(?:ساعه|يوم|ليله|اسبوع|شهر|سنه|زياره)(?!\p{L})|شهريا|يوميا|سنويا/u.test(line)) return [];
  const b = one(r.unit);
  const N = things.filter((x) => x.b === b && b.length > 1 && x.f.value > 1);
  if (new Set(N.map((x) => x.f.value)).size !== 1 || N.some((x) => x.f.limit)) return [];
  const n = N[0].f;
  const want = round2(n.value * r.f.value);
  const ok = [1, 1 + (rate ?? 5) / 100].some((k) => near(want * k, t.value, 0.51));
  if (!ok && (t.value > want * 1.6 || t.value < want / 1.6)) return [];
  return [{ ok, keep: 'sure', sure: true, want, was: t.value, currency: t.currency, calc: `${sayNumber(n.value)} x ${say(r.f.value)} = ${say(want)}`, at: t.at, s: t.s, e: t.e, more: [E(r.f), evidence(doc, n.at, n.s, n.e, { value: n.value })] }];
}
// "a scholarship to 6 students", "AED 1,500 a month", "4 months" and "the total is AED 36,000": a price for a month, the months and the persons
function monthsSum(doc, { M, t, things, done, rate, E }) {
  const P = M.filter((f) => f.per === 'month');
  if (new Set(P.map((f) => f.value)).size !== 1 || M.some((f) => f.per !== 'month' && f.value !== t.value) || done.some((d) => d.at === t.at && d.s < t.e && d.e > t.s)) return [];
  const D = doc.facts.filter((f) => f.type === 'duration' && ['month', 'year'].includes(f.unit) && !f.limit && !f.inGrid && !f.soft && [null, 'term'].includes(f.role));
  const N = things.filter((x) => x.f.value > 1 && !x.f.limit);
  if (new Set(D.map((f) => f.value * (f.unit === 'year' ? 12 : 1))).size !== 1 || new Set(N.map((x) => x.f.value)).size !== 1) return [];
  const [p, m, n] = [P[0], D[0].value * (D[0].unit === 'year' ? 12 : 1), N[0].f];
  const same = (v) => [1, 1 + (rate ?? 5) / 100].some((k) => near(v * k, t.value, 0.51));
  if ([p.value * m, p.value * n.value].some(same)) return []; // the price is for all of them, or for one month
  const want = round2(p.value * m * n.value);
  const ok = same(want);
  if (!ok && (t.value > want * 1.35 || t.value < want / 1.35)) return [];
  return [{ ok, keep: 'sure', sure: true, want, was: t.value, currency: t.currency, calc: `${sayNumber(n.value)} x ${sayNumber(m)} x ${say(p.value)} = ${say(want)}`, at: t.at, s: t.s, e: t.e, more: [E(p), evidence(doc, n.at, n.s, n.e, { value: n.value }), evidence(doc, D[0].at, D[0].s, D[0].e, { value: m })] }];
}
