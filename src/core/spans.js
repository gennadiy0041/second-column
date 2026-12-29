// "The Client pays AED 4,200 a month" in one clause, "The fee for the year is AED 50,400" in another: the price of one month
// or one quarter, times the months, must be the sum for the whole time. Clauses far from each other are compared here,
// sums.js calculates inside one sentence.

import { low } from './normal.js';
import { passageOf } from './read.js';
import { round2 } from './values.js';
import { sayNumber } from './say.js';
import { addMonths, addDays } from './dates.js';

const NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, nine: 9, twelve: 12, eighteen: 18, 'twenty-four': 24, 'thirty-six': 36 };
const Q = /\b(?:quarterly|per quarter|a quarter|(?:each|every) quarter|(?:each|every) (?:3|three) months|for (?:3|three) months)\b|ربع سنوي|كل (?:3|ثلاثه) (?:اشهر|شهور)|كل ربع|عن الربع|للربع/;
const M = /\b(?:monthly|per month|a month|(?:each|every) month|one month)\b|شهريا|شهريه?|كل شهر|في الشهر|للشهر|عن الشهر|لكل شهر|عن كل شهر/;
const Y = /\b(?:annual|annually|yearly|per (?:year|annum)|a year|(?:each|every|one|full|whole|entire) year|for the year|for (?:12|twelve) months)\b|سنويا|سنوي|(?:في|عن|لل|ل)\s?(?:ال)?سنه|للسنه|(?:ال)?سنه (?:كامله|واحده|كلها)|للعام|عن العام|طوال السنه/;
const TERM = /\b(?:whole|entire|full|total|complete)\s+(?:contract |rental |lease )?(?:term|period|duration|time)\b|\bfor the (?:contract )?(?:term|period|duration)\b|\bfor (?:all|the whole) of (?:it|the (?:term|period))\b|(?:كامل|طوال|كل|لكامل|عن) (?:ال)?(?:مده|فتره)|(?:المده|الفتره) (?:كلها|كامله|باكملها)/;
// What is paid: another word is another price
const OTHER = [/service charge|رسوم الخدم/, /deposit|guarantee|تامين نقدي|عربون|ضمان/, /insur|تامين/, /parking|موقف|مواقف/, /clean|تنظيف|نظاف/, /mainten|صيان/, /licen[cs]e|ترخيص|رخص/, /salar|wage|راتب|اجور/, /allowance|بدل/, /electric|water|utilit|كهرباء|مياه/, /install|setup|set-up|تركيب/, /train|تدريب/, /budget|limit|ceiling|ميزاني|سقف/, /penalt|fine|damage|غرام/, /turnover|revenue|sales|مبيعات|ايراد/, /advance|prepay|مقدم/, /\bsav(?:e|es|ing|ings)\b|توفير/, /transport|نقل/, /support|دعم/, /host|استضاف/, /storage|تخزين/];
const topics = (t) => OTHER.map((re, i) => (re.test(t) ? i : -1)).filter((i) => i >= 0);
const OFF = /discount|\bfree\b|reduc|rebate|\bless\b|instead|\bfrom the (?:second|third|\d)|\bincreas|\brais|\bafter that\b|\bthen\b|خصم|مجان|تخفيض|بدلا من|زياده|يرتفع|ابتداء من الشهر/;

// The words of the sentence around an amount, without the other amounts
function around(g, f) {
  const t = g.text;
  const cut = [...t.matchAll(/[.;؛]\s|\n/g)].map((m) => m.index + 1);
  const a = Math.max(0, ...cut.filter((i) => i <= f.s));
  const b = Math.min(t.length, ...cut.filter((i) => i >= f.e));
  return { a, b, all: low(t.slice(a, b)), before: low(t.slice(a, f.s)), after: low(t.slice(f.e, b)) };
}
function monthsOf(text) {
  const m = /(?:\bfor|\bover|\bof|\bin|\ball|عن|لمده|خلال|مده|ل)\s*(?:the |all |a period of )?(\d{1,3}|[a-z]+(?:-[a-z]+)?)\s+(months?|years?|quarters?|شهرا?|اشهر|شهور|سنوات|سنه|اعوام)(?!\p{L})/u.exec(text);
  const n = m ? Number(m[1]) || NUM[m[1]] : null;
  if (n && n < 121) return n * (/^(?:year|سن|اعوام)/.test(m[2]) ? 12 : /^quarter/.test(m[2]) ? 3 : 1);
  if (/(?:عن|لمده|خلال) (?:سنتين|عامين)/.test(text)) return 24;
  return null;
}
// The months of the contract: from its words, or from the first and the last day
export function termMonths(doc) {
  const said = [...new Set(doc.facts.filter((f) => f.type === 'duration' && f.role === 'term' && !f.limit && !f.soft && ['month', 'year'].includes(f.unit)).map((f) => f.value * (f.unit === 'year' ? 12 : 1)))];
  if (said.length) return said.length === 1 ? said[0] : null;
  const one = (r) => { const l = [...new Set(doc.facts.filter((f) => f.type === 'date' && f.role === r && f.iso && !f.inGrid).map((f) => f.iso))]; return l.length === 1 ? l[0] : null; };
  const [s, e] = [one('start'), one('end')];
  if (!s || !e || e <= s) return null;
  for (let n = 1; n <= 120; n++) { const last = addMonths(s, n); if (last === e || addDays(last, -1) === e) return n; if (last > addDays(e, 1)) return null; }
  return null;
}

// -> [{ ok, want, was, ... }] in the form of sums.js
export function spanSums(doc, { rate = null, done = [], E }) {
  const out = [];
  const money = doc.facts.filter((f) => f.type === 'money' && !f.limit && !f.inGrid && f.value > 0 && !f.partOf && !['vat', 'penalty', 'deposit', 'prepayment', 'guarantee'].includes(f.role));
  const seen = money.map((f) => {
    const w = around(passageOf(doc, f.at), f);
    // The words that belong to this amount: up to the next amount on each side
    const mine = money.filter((x) => x !== f && x.at === f.at && x.s >= w.a && x.e <= w.b);
    const g = passageOf(doc, f.at).text;
    const left = Math.max(w.a, ...mine.filter((x) => x.e <= f.s).map((x) => x.e));
    const right = Math.min(w.b, ...mine.filter((x) => x.s >= f.e).map((x) => x.s));
    const after = low(g.slice(f.e, right)).split(/[,،]|\s(?:and|or)\s/)[0];
    const near1 = `${low(g.slice(left, f.s))} | ${after}`;
    const each = /^\s*\)?\s*(?:per|an?|each|every|for (?:each|every|one|a)|\/)\s+(?!month|year|quarter|annum)[a-z]+|\b(?:each|every|one|per) (?!month|year|quarter|three|3)[a-z]{3,}|(?:لكل|عن كل|كل) (?!شهر|سنه|ربع|3|ثلاثه)\p{L}{3,}|\p{L}{3,} (?:ال)?واحده?(?!\p{L})/u.test(near1);
    const n = Q.test(near1) && !/\bin (?:four|4)\b/.test(near1) ? 3 : f.per === 'month' || M.test(near1) ? 1 : null;
    const many = monthsOf(near1);
    const whole = n === null || (many && f.per !== 'month' && f.role !== 'unit_price') ? many ?? (f.per === 'year' || Y.test(near1) ? 12 : TERM.test(near1) ? termMonths(doc) : null) : null;
    return { f, n: whole ? null : n, whole, each, topic: topics(w.before + ' ' + after), off: OFF.test(w.all) };
  }).filter((x) => !x.each);
  const parts = seen.filter((x) => x.n);
  if (!parts.length || parts.some((x) => x.off)) return out;
  // "The rent is 5,000 a month from July" next to "4,500 a month": two prices, and nobody knows for how long
  for (const k of [1, 3]) if (new Set(parts.filter((x) => x.n === k).map((x) => `${x.topic}|${x.f.value}`)).size > 1) return out;
  const vat = [1, 1 + (rate ?? 5) / 100, 1 / (1 + (rate ?? 5) / 100)];
  const add = (p, y, months, sure) => {
    const { f } = y;
    if (f === p.f || done.some((d) => d.at === f.at && d.s < f.e && d.e > f.s) || out.some((d) => d.at === f.at && d.s === f.s) || f.value <= p.f.value) return;
    if ((f.currency ?? doc.currency) !== (p.f.currency ?? doc.currency) || y.off || String(y.topic) !== String(p.topic)) return;
    const times = months / p.n;
    if (!Number.isInteger(times) || times < 2) return;
    const want = round2(times * p.f.value);
    const ok = vat.some((k) => near(want * k, f.value, 0.51 * Math.max(1, times / 12)));
    if (!ok && (!sure || f.value > want * 1.5 || f.value < want / 1.5)) return;
    out.push({ ok, sure: true, want, was: f.value, currency: f.currency, calc: `${sayNumber(times)} x ${say(p.f.value)} = ${say(want)}`, at: f.at, s: f.s, e: f.e, more: [E(p.f)] });
  };
  for (const p of parts) for (const y of seen.filter((x) => x.whole && x.whole > p.n)) add(p, y, y.whole, true);
  // "AED 24,300 per year. The total for the three years is AED 72,900"
  const yearly = [...new Map(seen.filter((x) => x.whole === 12 && !x.off).map((x) => [x.f.value, x])).values()];
  if (yearly.length === 1) for (const y of seen.filter((x) => x.whole > 12 && x.whole % 12 === 0)) add({ f: yearly[0].f, n: 12, topic: yearly[0].topic }, y, y.whole, true);
  // "AED 4,200 every month for 12 months" and "The total price is AED 50,400": only when the contract has no other amount.
  const term = termMonths(doc);
  const main = seen.filter((x) => !x.n && !x.whole && ['total', 'contract_total', 'grand'].includes(x.f.role));
  const values = new Set(money.map((f) => f.value));
  if (term && parts.length === 1 && main.length && new Set(main.map((x) => x.f.value)).size === 1 && !doc.sections.some((s) => s.kind === 'items')) {
    const known = [parts[0].f.value, main[0].f.value];
    const rest = [...values].filter((v) => !known.includes(v));
    for (const y of main) add(parts[0], y, term, !rest.length);
  }
  return out;
}
const near = (a, b, tol) => Math.abs(a - b) <= tol;
const say = (v) => (Number.isInteger(v) ? sayNumber(v) : sayNumber(v, 2));
