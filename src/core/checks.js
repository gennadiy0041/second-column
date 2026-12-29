// The checking tools. Every tool gets documents with facts and returns
//   { result: one sentence, findings: [...], evidence: [...], data }
// A finding: { key, kind, status, title, detail, calc, evidence, data, decide? }
// "agrees" is given only when both sides were found. Weak evidence gives "to look at".

import { spanDays } from './daily.js';
import { evidence, totalsOf, vatRate, bilingualColumns, sentenceAt, VALUE_WORD } from './facts.js';
import { explainRow, listOff, moreFor, isCatalogue } from './changes.js';
import { passageOf } from './read.js';
import { fold, low, normal } from './normal.js';
import { findValues, round2 } from './values.js';
import { sayDate, addDays, addMonths, dayDiff, daysIn, compareDates, resolve, orderShown, MONTH_LISTS, monthPattern } from './dates.js';
import { rowLabel, columnSums, plainSums, cellNumber } from './tables.js';
import { compareNames, compareOrgs, orgKey, editDistance, looksLikeName, orgLike, titledSame } from './names.js';
import { listsOf, matches, groupWord, groupsIn, partList, columnTally, groupTables, isInside, titleOfList } from './people.js';
import { pairClauses, compareValues, onlyHere, valuesIn, GLOSSARY } from './clauses.js';
import { compareWording, smallNumbers, dayAndHour, KEY_WORDS } from './phrases.js';
import { ownSides } from './sides.js';
import { compareVerbs, whoPays } from './verbs.js';
import { BACK_ROW, isBackRow } from './returns.js';
import { ownerOf, chosenBy, choice, isComparison } from './offers.js';
import { isProgress } from './progress.js';
import { NOT_LOADED } from './meaning.js';
import { pairWithModel, wholeClause, formal } from './pairing.js';
import { TYPES, asksPayment, nameOf } from './doctype.js';
import { sayMoney, sayNumber, sayPct, plural, list, cap, short } from './say.js';

export const STATUS = { agrees: 'agrees', disagrees: 'disagrees', explained: 'explained', look: 'to look at', unchecked: 'could not check', missing: 'not found' };
const S = STATUS;

// "Diver", "اسم المنشد" over a column of people: then "five divers" and "5 منشدين" in another paper are numbers of people.
const boneOf = (w) => { const t = fold(w); return /[\u0621-\u064A]/.test(t) ? t.replace(/^(?:و|ف)?(?:ال|لل)(?=\p{L}{3})/u, '').replace(/(?:ين|ون|ات|ان|ه)$/u, (m, i) => (i >= 3 ? '' : m)) : t.replace(/ies$/, 'y').replace(/(?<![siu])s$/, ''); };
export function markPeople(docs) {
  const nouns = new Set(docs.flatMap((d) => d.sections.filter((s) => s.kind === 'people' && s.at.name >= 0).flatMap((s) => fold(s.cols[s.at.name]?.label ?? '').split(' ').filter((w) => w.length > 3 && !/^(?:name|names|full|first|last|family|surname|الاسم|اسماء|الاسماء|كامل|الكامل|person|people|with|passport|english|arabic|عربي|انجليزي)$/.test(w)).map(boneOf))).filter((w) => w.length > 2));
  if (!nouns.size) return docs;
  return docs.map((d) => {
    let hit = false;
    const facts = d.facts.map((f) => {
      if (!['number', 'count'].includes(f.type) || !['quantity', 'maybe_people', null, undefined].includes(f.role) || f.inGrid || !Number.isInteger(f.value) || f.value < 2 || f.value > 5000) return f;
      const t = passageOf(d, f.at)?.text ?? '';
      const w = low(t.slice(f.core?.[1] ?? f.e, (f.core?.[1] ?? f.e) + 40)).split(/[.,;:،؛\d\n(]/)[0].trim().split(/\s+/).slice(0, 2).find((x) => nouns.has(boneOf(x))) ?? (f.noun && nouns.has(boneOf(f.noun)) ? f.noun : null);
      if (!w) return f;
      hit = true;
      return { ...f, type: 'count', role: 'headcount', strong: true, noun: w };
    });
    return hit ? { ...d, facts } : d;
  });
}

export const titleOf = (doc) => {
  if (!doc) return '';
  return doc.type === 'unknown' ? `file "${doc.file}"` : `${nameOf(doc)}${doc.number ? ` ${doc.number.code}${doc.twin ? ` ("${doc.file}")` : ''}` : doc.twin ? ` "${doc.file}"` : ''}`;
};
// Two payment certificates without a number: the name alone does not say which one is meant.
export const markTwins = (docs) => docs.map((d) => {
  const twin = d.type !== 'unknown' && docs.some((x) => x !== d && (x.number?.code ?? null) === (d.number?.code ?? null) && nameOf(x) === nameOf(d));
  return !!d.twin === twin ? d : { ...d, twin };
});
const the = (doc) => `the ${titleOf(doc)}`;
export const same = (a, b) => Math.abs(a - b) < 0.005;
const readings = (x) => (x.alts ? [x.value, ...x.alts] : [x.value]);
const eq = (a, b) => readings(a).some((x) => readings(b).some((y) => same(x, y)));
const cur = (a, b) => a.currency || b?.currency || null;
export const ev = (doc, x, more) => evidence(doc, x.at, x.s ?? 0, x.e ?? null, more);

// ---------- 1. Figures and words ----------

export function compareFiguresWords(doc) {
  const findings = [];
  const good = [];
  const rate = vatRate(doc);
  const withVat = (figure, word) => rate !== null && Math.abs(figure * (1 + rate / 100) - word) < 0.02;
  for (const f of doc.facts) {
    if (f.form !== 'both') continue;
    if (f.twin.odd) {
      // Words with a spelling mistake: the figures can be right, but the words must not be guessed.
      const unit = f.type === 'money' ? (x) => sayMoney(x, f.currency) : f.type === 'percent' ? sayPct : (x) => sayNumber(x);
      const core = f.twin.core ?? [f.twin.s, f.twin.e];
      const said = passageOf(doc, f.at).text.slice(core[0], core[1]);
      const likely = f.twin.value !== null && Math.abs(f.twin.value - f.fig.value) < 0.005;
      findings.push({
        key: `words:${doc.file}:${f.at}:${f.s}`, kind: 'words', status: S.disagrees, title: likely ? `The words of ${unit(f.fig.value)} have a spelling mistake: "${short(said, 90)}"` : `The words next to ${unit(f.fig.value)} cannot be read as a number: "${short(said, 90)}"`,
        detail: `"${f.twin.odd[0]}" is not a word of a number.${likely ? ' The rest fits the figures.' : ' So the figures and the words were not compared.'}`, evidence: [evidence(doc, f.at, f.fig.s, f.fig.e, { value: f.fig.value }), evidence(doc, f.at, f.twin.s, f.twin.e)],
        data: { doc: doc.file, at: f.at, type: f.type, currency: f.currency, a: f.fig.value, b: null, odd: said, fig: f.fig, twin: f.twin, unit: f.unit, working: f.working, lang: f.lang },
      });
      continue;
    }
    const word = f.twin.value;
    const nums = readings({ value: f.fig.value, alts: f.alts });
    const e = ev(doc, f, { value: f.fig.value });
    const unit = f.type === 'money' ? (x) => sayMoney(x, f.currency) : f.type === 'percent' ? sayPct : (x) => sayNumber(x);
    if (f.oneCurrency === false && f.fig.currency && f.twin.currency) {
      findings.push({ key: `words:${doc.file}:${f.at}:${f.s}`, kind: 'words', status: S.disagrees, title: `The figures are in ${f.fig.currency}, the words are in ${f.twin.currency}`, detail: 'The amount in figures and the amount in words name different currencies.', evidence: [evidence(doc, f.at, f.fig.s, f.fig.e), evidence(doc, f.at, f.twin.s, f.twin.e)], data: { doc: doc.file, fact: f } });
    } else if (nums.some((x) => same(x, word)) || (f.type === 'money' && withVat(f.fig.value, word))) good.push(e);
    else {
      findings.push({
        key: `words:${doc.file}:${f.at}:${f.s}`, kind: 'words', status: S.disagrees, title: `Figures say ${unit(f.fig.value)}, words say ${unit(word)}`,
        detail: `In ${the(doc)} one ${f.type === 'money' ? 'amount' : 'number'} is written twice, and the two do not match.`, calc: `${sayNumber(f.fig.value)} - ${sayNumber(word)} = ${sayNumber(round2(f.fig.value - word))}`,
        evidence: [evidence(doc, f.at, f.fig.s, f.fig.e, { value: f.fig.value }), evidence(doc, f.at, f.twin.s, f.twin.e, { value: word })], data: { doc: doc.file, at: f.at, type: f.type, currency: f.currency, a: f.fig.value, b: word, fig: f.fig, twin: f.twin, lang: f.lang },
      });
    }
  }
  // "Amount in words: ..." in its own line or cell
  const totals = totalsOf(doc);
  for (const f of doc.facts) {
    if (f.inWords && (f.type === 'oddwords' || f.odd) && f.form === 'words') {
      const t = totals.filter((x) => x.form !== 'words' && !(x.at === f.at && x.s === f.s)).pop();
      const said = passageOf(doc, f.at).text.slice(...(f.core ?? [f.s, f.e]));
      findings.push({ key: `words:${doc.file}:${f.at}:${f.s}`, kind: 'words', status: S.disagrees, title: `The amount in words cannot be read as a number: "${short(said, 90)}"`, detail: `"${f.odd[0]}" is not a word of a number.`, evidence: [...(t ? [ev(doc, t, { value: t.value })] : []), ev(doc, f)], data: { doc: doc.file, at: f.at, type: 'money', currency: t?.currency ?? null, a: t?.value ?? null, b: null, odd: said, twin: { value: null, s: f.s, e: f.e, core: f.core }, lang: f.lang } });
      continue;
    }
    if (f.type !== 'money' || f.form !== 'words' || !f.inWords || f.role === 'part') continue;
    const mine = totals.filter((t) => !(t.at === f.at && t.s === f.s) && t.form !== 'words');
    if (!mine.length) continue;
    const hit = mine.find((t) => eq(t, f)) ?? mine.find((t) => withVat(t.value, f.value));
    if (hit) { good.push(ev(doc, f, { value: f.value }), ev(doc, hit, { value: f.value })); continue; }
    if (doc.bilingual && doc.type === 'contract') continue; // the comparison of the two languages shows this
    const t = mine.filter((x) => x.kind === 'grand').pop() ?? mine[mine.length - 1];
    findings.push({ key: `words:${doc.file}:${f.at}:${f.s}`, kind: 'words', status: S.disagrees, title: `Figures say ${sayMoney(t.value, cur(t, f))}, words say ${sayMoney(f.value, cur(f, t))}`, detail: `The total of ${the(doc)} in figures does not match the amount in words.`, calc: `${sayNumber(t.value)} - ${sayNumber(f.value)} = ${sayNumber(round2(t.value - f.value))}`, evidence: [ev(doc, t, { value: t.value }), ev(doc, f, { value: f.value })], data: { doc: doc.file, at: f.at, type: 'money', currency: cur(f, t), a: t.value, b: f.value, twin: { value: f.value, s: f.s, e: f.e, core: f.core }, lang: f.lang } });
  }
  // One amount in two languages, or in two places, is one amount.
  const once = new Set(good.map((e) => e.value ?? e.mark)).size;
  if (good.length) findings.push({ key: `words-ok:${doc.file}`, kind: 'words', status: S.agrees, title: `${plural(once, 'amount')} in figures and in words ${once === 1 ? 'agrees' : 'agree'} in the ${titleOf(doc)}`, detail: '', evidence: good.slice(0, 6), data: { doc: doc.file, count: good.length } });
  const bad = findings.filter((f) => f.status !== S.agrees);
  return { result: bad.length ? bad.map((f) => f.title).join('; ') + '.' : good.length ? `${plural(once, 'amount is', 'amounts are')} written both ways. The figures and the words agree.` : 'No amount is written both in figures and in words.', findings, none: !findings.length };
}

// ---------- 2. Two languages ----------


// "Date: 7 July 2027 / التاريخ: 7 يوليو 2027": one line, the same fact in two languages
export function twinLines(doc) {
  const out = [];
  for (const g of doc.passages) {
    if (g.text.length > 400 || !/[a-z]/i.test(g.text) || !/[\u0621-\u064A]/.test(g.text)) continue;
    for (const line of [...g.text.matchAll(/[^\n]+/g)]) {
      const m = /\s[/|–-]\s/.exec(line[0]);
      if (!m) continue;
      const at = line.index;
      const cut = [[at, at + m.index], [at + m.index + m[0].length, at + line[0].length]];
      const ar = cut.map(([s, e]) => /[\u0621-\u064A]{2}/.test(g.text.slice(s, e)));
      const en = cut.map(([s, e]) => /[a-z]{3}/i.test(g.text.slice(s, e)));
      if (ar[0] === ar[1] || (ar[0] ? en[0] || !en[1] : en[1] || !en[0])) continue;
      const V = cut.map(([s, e]) => doc.facts.filter((f) => f.at === g.id && f.s >= s && f.e <= e && ['date', 'money', 'percent', 'duration'].includes(f.type)));
      if (V.some((l) => l.length !== 1) || V[0][0].type !== V[1][0].type) continue;
      out.push(ar[0] ? [V[1][0], V[0][0]] : [V[0][0], V[1][0]]);
    }
  }
  // "Delivery by 25 March 2027." and the next paragraph "التسليم قبل 25 مارس 2027."
  const body = doc.bilingual ? [] : doc.passages.filter((g) => (!g.part || g.part === 'body') && !g.table && g.text.trim());
  const tongue = (g) => { const [a, e] = [/[\u0621-\u064A]{3}/.test(g.text), /[a-z]{3}/i.test(g.text)]; return a === e || g.text.length > 400 ? null : a ? 'ar' : 'en'; };
  const only = (g) => { const l = doc.facts.filter((f) => f.at === g.id && ['date', 'money', 'percent', 'duration'].includes(f.type)); return l.length === 1 && l[0].role ? l[0] : null; };
  for (let i = 0; i + 1 < body.length; i++) {
    const [a, b] = [tongue(body[i]), tongue(body[i + 1])];
    if (!a || !b || a === b || out.some((x) => x.some((f) => f.at === body[i].id))) continue;
    const [x, y] = [only(body[i]), only(body[i + 1])];
    if (x && y && x.type === y.type && x.role === y.role) out.push(a === 'en' ? [x, y] : [y, x]);
  }
  return out;
}

export async function compareLanguages(doc, other, more = {}) {
  const twins = other ? [] : twinLines(doc);
  const out = doc.bilingual || other ? await compareTwoLanguages(doc, other, more) : { findings: [], result: '', data: { clauses: 0 } };
  const good = [];
  for (const [x, y] of twins) {
    const val = (f) => (f.type === 'date' ? f.iso : f.type === 'duration' ? termKey(f) : f.value);
    if (!val(x) || !val(y) || (x.alts ?? []).includes(val(y)) || (y.alts ?? []).includes(val(x))) continue;
    const say = (f) => (f.type === 'date' ? sayDate(f.iso) : f.type === 'duration' ? sayTerm(f) : f.type === 'percent' ? sayPct(f.value) : sayMoney(f.value, f.currency));
    if (val(x) === val(y)) { good.push(ev(doc, x), ev(doc, y)); continue; }
    if (out.findings.some((f) => f.status === S.disagrees && f.evidence.some((e) => e.at === x.at))) continue;
    out.findings.push({ key: `lang-line:${doc.file}:${x.at}:${x.s}`, kind: 'language-value', status: S.disagrees, title: `One line says ${say(x)} in English and ${say(y)} in Arabic`, detail: `It stands in ${the(doc)}.`, evidence: [ev(doc, x), ev(doc, y)], data: { doc: doc.file } });
  }
  if (!doc.bilingual && !other) { if (good.length && !out.findings.length) out.findings.push({ key: `lang-line-ok:${doc.file}`, kind: 'language-value', status: S.agrees, title: `${plural(good.length / 2, 'line')} in two languages ${good.length === 2 ? 'agrees' : 'agree'} in ${the(doc)}`, detail: '', evidence: good.slice(0, 6), data: { doc: doc.file } }); out.none = !out.findings.length; }
  const bad = out.findings.filter((f) => f.key.startsWith('lang-line:'));
  if (bad.length || !out.result) out.result = [bad.map((f) => f.title).join('; '), out.result].filter(Boolean).join('; ') || 'The lines in two languages agree.';
  return out;
}

// The rows of a table with English in one cell and Arabic in the next one
const langRows = (doc) => doc.tables.flatMap((t) => t.rows.map((r) => r.filter(Boolean).map((id) => passageOf(doc, id)?.text ?? '')).map((l) => ({ en: l.find((x) => /[a-z]{3}/i.test(x) && !/[\u0621-\u064A]/.test(x)), ar: l.find((x) => /[\u0621-\u064A]{3}/.test(x) && !/[a-z]{3}/i.test(x)) })).filter((x) => x.en && x.ar));

// One table in an English and in an Arabic file: the same row has the same numbers.
function compareGrids(en, ar, good) {
  const T = [en, ar].map((d) => d.tables.filter((t) => t.rows.some((r) => r.filter(Boolean).length > 1)));
  const out = [];
  if (T[0].length !== T[1].length) return out;
  T[0].forEach((t, i) => {
    const u = T[1][i];
    if (t.rows.length !== u.rows.length) return;
    const nums = (d, r) => r.map((id) => (id ? passageOf(d, id) : null)).map((g) => ({ g, v: g ? cellNumber(g) : null })).filter((x) => x.v && !x.g.date);
    const rows = t.rows.map((r, k) => [nums(en, r), nums(ar, u.rows[k]), k]);
    // Most rows must fit, or these are two tables.
    const fits = rows.filter(([x, y]) => x.length && x.length === y.length && x.every((p) => y.some((q) => same(p.v.value, q.v.value))));
    if (rows.filter(([x, y]) => x.length !== y.length).length || fits.length < rows.filter(([x]) => x.length).length * 0.5) return;
    for (const [x, y, k] of rows) {
      const [p, q] = [x.filter((a) => !y.some((b) => same(a.v.value, b.v.value))), y.filter((b) => !x.some((a) => same(a.v.value, b.v.value)))];
      if (!p.length && !q.length) { if (x.length && good.length < 6) good.push(evidence(en, x[0].g.id), evidence(ar, y[0].g.id)); continue; }
      p.forEach((a, n) => { const b = q[n]; if (b) out.push({ key: `lang-cell:${en.file}:${a.g.id}`, kind: 'language-amount', status: S.disagrees, title: `Table ${i + 1}, row ${k + 1}: the English file says ${sayNumber(a.v.value)}, the Arabic file says ${sayNumber(b.v.value)}`, detail: 'The two files say different things in the same place.', calc: `${sayNumber(a.v.value)} - ${sayNumber(b.v.value)} = ${sayNumber(round2(a.v.value - b.v.value))}`, evidence: [evidence(en, a.g.id), evidence(ar, b.g.id)], data: { doc: en.file, cls: 'money', a: a.v.value, b: b.v.value } }); });
    }
  });
  return out;
}

async function compareTwoLanguages(doc, other, { model, order = null } = {}) {
  // The step of the language model has asked for the same texts, so this costs nothing. Without a model the pairs of the rules stay.
  const P = await pairWithModel(doc, other, pairClauses(doc, other), model);
  const docOf = (p) => (other && p.file === other.file ? other : doc);
  const findings = [];
  const E = (p, v = null) => evidence(docOf(p), v?.at ?? p.at, v ? v.s : p.s, v ? v.e : p.e, v ? { value: v.value ?? v.iso ?? null } : {});
  if (P.how === 'none') {
    findings.push({ key: `lang-pairs:${doc.file}`, kind: 'clauses', status: S.unchecked, title: `The two languages in "${doc.file}" could not be put side by side`, detail: `This file has no table with one language next to the other and no clause numbers that match. ${P.failed ?? (model ? '' : NOT_LOADED)}`.trim(), evidence: [], data: { doc: doc.file } });
    return { result: 'The clauses could not be paired by table row or by number.', findings };
  }
  const good = [];
  let values = 0;
  let wording = 0;
  const kinds = new Set(); // the kinds of key words that were really compared
  const unread = []; // clauses that say who pays, and the agent could not tell the two sides apart
  const all = (d, ar) => d.passages.filter((g) => g.part === 'body' && !g.table && /[\u0621-\u064A]{3}/.test(g.text) === ar).map((g) => g.text).join('\n');
  const whole = { en: low(all(doc, false)), ar: low(all(other ?? doc, true)) };
  for (const x of P.pairs) { whole.en += `\n${low(x.en.text)}`; whole.ar += `\n${low(x.ar.text)}`; }
  const own = ownSides(P.pairs.map((x) => ({ en: x.en.text, ar: x.ar.text })), { en: all(doc, false), ar: all(other ?? doc, true) }, other ? [] : [...langRows(doc), ...doc.passages.filter((g) => g.part === 'body' && !g.table && g.text.length < 160 && /[a-z]{3}/i.test(g.text) && /[\u0621-\u064A]{3}/.test(g.text)).map((g) => ({ en: g.text, ar: g.text }))]);
  for (const [i, x] of P.pairs.entries()) {
    if (x.odd) continue; // two subjects: the step of the language model shows them, and their values are not one value
    const c = compareValues(x.en, x.ar, { order });
    values += c.same.length;
    const where = x.en.num ? `Clause ${x.en.num}` : x.row ? `Row ${x.row}` : 'One paragraph';
    for (const [a, b] of c.same.slice(0, 1)) if (a.type !== 'code') good.push(E(x.en, a), E(x.ar, b));
    for (const d of c.differ) {
      const say = (v) => (v.type === 'money' ? sayMoney(v.value, v.currency) : v.type === 'percent' ? sayPct(v.value) : v.type === 'date' ? sayDate(v.iso) || (v.partial ? sayDate(`2000-${String(v.m).padStart(2, '0')}-${String(v.d).padStart(2, '0')}`).slice(0, -5) : '') || docOf(x.en).passages && short(v.alts ? v.alts.map(sayDate).join(' or ') : 'a date', 40) : v.type === 'duration' ? `${sayNumber(v.value)} ${v.working ? 'working ' : ''}${v.unit}${v.value === 1 ? '' : 's'}` : v.type === 'code' ? v.code : sayNumber(v.value));
      const hard = d.why === 'value' && d.sure;
      const title = d.why === 'currency' ? `${where}: English says ${d.a.currency}, Arabic says ${d.b.currency}` : `${where}: English says ${say(d.a)}, Arabic says ${say(d.b)}`;
      findings.push({
        key: `lang:${doc.file}:${d.a.at ?? x.en.at}:${x.en.num ?? x.en.s}:${d.cls}:${d.a.s}`, kind: d.cls === 'money' ? 'language-amount' : 'language-value', status: hard || d.why === 'currency' ? S.disagrees : S.look, soft: d.why === 'unit', title,
        detail: d.why === 'unclear' ? 'One of the dates can be read in two ways.' : d.why === 'working' ? 'One language says working days, the other says days.' : d.why === 'unit' ? 'The two periods are close but not the same.' : d.sure ? (other ? 'The two files say different things in the same place.' : 'The two columns of the same clause give different values.') : 'The two languages have different values here, and it is not certain which belong together.',
        calc: d.cls === 'money' && d.why === 'value' ? `${sayNumber(d.a.value)} - ${sayNumber(d.b.value)} = ${sayNumber(round2(d.a.value - d.b.value))}` : null,
        evidence: [E(x.en, d.a), E(x.ar, d.b)],
        data: { doc: doc.file, clause: x.en.num, cls: d.cls, currency: cur(d.a, d.b), a: d.a.value ?? d.a.iso, b: d.b.value ?? d.b.iso, sideA: side(d.a, x.en, docOf), sideB: side(d.b, x.ar, docOf), total: totalRole(docOf(x.en), d.a.at ?? x.en.at, d.a) || totalRole(docOf(x.ar), d.b.at ?? x.ar.at, d.b) },
      });
    }
    if (!x.en.parts && !x.ar.parts) {
      const w = compareWording(x.en.text, x.ar.text);
      if (![...w.same, ...w.differ].some((k) => k.kind === 'payer' || k[2] === 'payer')) {
        const p0 = own.read(i);
        const p = !p0 || p0.unread ? whoPays(x.en.text, x.ar.text, whole) ?? p0 : p0;
        if (p?.unread) unread.push(x);
        else if (p?.same) w.same.unshift([p.a, p.b, 'payer']);
        else if (p) w.differ.push({ kind: 'payer', a: p.a, b: p.b, say: p.say });
      }
      if (!w.differ.some((k) => k.kind === 'payer')) { const p = own.names(i); if (p) w.differ.push(p); }
      { const p = smallNumbers(x.en.text, x.ar.text); if (p) w.differ.push(p); const q = dayAndHour(x.en.text, x.ar.text); w.differ.push(...q.differ); w.same.push(...q.same); }
      // Verb by verb, when the words of the whole clause gave no difference
      if (!w.differ.some((k) => ['duty', 'not', 'keep', 'without'].includes(k.kind))) w.differ.push(...compareVerbs(x.en.text, x.ar.text).differ.slice(0, 2));
      for (const k of w.same) kinds.add(k[2]);
      wording += w.same.length;
      for (const [a, b] of w.same.slice(0, 1)) if (good.length < 8) good.push(evidence(docOf(x.en), x.en.at, x.en.s + a.s, x.en.s + a.e), evidence(docOf(x.ar), x.ar.at, x.ar.s + b.s, x.ar.s + b.e));
      for (const d of w.differ) {
        findings.push({ key: `lang-word:${doc.file}:${x.en.at}:${x.en.num ?? x.en.s}:${d.kind}${d.verb ? `:${d.verb}` : ''}`, kind: 'language-wording', status: S.disagrees, title: `${where}: ${d.say}`, detail: 'The numbers can be the same while the two texts ask for different things.', evidence: [evidence(docOf(x.en), x.en.at, x.en.s + d.a.s, x.en.s + d.a.e), evidence(docOf(x.ar), x.ar.at, x.ar.s + d.b.s, x.ar.s + d.b.e)], data: { doc: doc.file, clause: x.en.num, word: d.kind, ea: d.a.is, eb: d.b.is } });
      }
    }
    // The value stands in another clause of the other language: "not in the Arabic text" would not be true then.
    const elsewhere = (o) => { const k = o.side === 'en' ? 'ar' : 'en'; const q = o.side === 'en' ? x.en : x.ar; const l = [...P.pairs.map((z) => z[k]), ...P[`${k}Alone`]].filter((z) => z !== x[k]); return valuesIn(q, l, { order }).some((v) => v.s === o.v.s && (v.at ?? q.at) === (o.v.at ?? q.at)); };
    // Each clause has what the other text says in another clause: the order is another one, and no value is missing.
    const moved = ['en', 'ar'].every((k) => c.one.some((o) => o.side === k)) && c.one.every((o) => o.cls === 'code' || elsewhere(o));
    for (const o of c.one) {
      const p = o.side === 'en' ? x.en : x.ar;
      const q = o.side === 'en' ? x.ar : x.en;
      if (o.cls === 'code') continue;
      findings.push({ key: `lang-one:${doc.file}:${p.at}:${o.v.s}`, kind: 'language-value', status: S.look, soft: moved || !['money', 'percent'].includes(o.cls), title: `${where}: "${passageOf(docOf(p), o.v.at ?? p.at).text.slice(o.v.s, o.v.e)}" was found in the ${o.side === 'en' ? 'English' : 'Arabic'} ${elsewhere(o) ? 'clause' : 'text'} and not in the ${o.side === 'en' ? 'Arabic' : 'English'} ${elsewhere(o) ? 'clause' : 'text'}`, detail: elsewhere(o) ? `The ${o.side === 'en' ? 'Arabic' : 'English'} text has it in another clause. The clauses may have another order in the two languages. Read both.` : 'The other text may say it in another way. Read the two side by side.', evidence: [E(p, o.v), E(q)], data: { doc: doc.file, clause: x.en.num, cls: o.cls } });
    }
  }
  // The tables of two files: row after row
  if (other) findings.push(...compareGrids(doc, other, good));
  // Clauses without a pair
  const alone = [...P.enAlone.map((p) => ({ p, from: 'English', to: 'Arabic', rest: P.pairs.map((x) => x.ar) })), ...P.arAlone.map((p) => ({ p, from: 'Arabic', to: 'English', rest: P.pairs.map((x) => x.en) }))];
  for (const { p, from, to, rest } of alone) {
    const t = low(p.text);
    const vals = findValues(p.text).filter((v) => ['money', 'percent', 'date', 'duration'].includes(v.type) && !v.soft);
    const near = rest.filter((q) => q.row === p.row || !p.row);
    const moved = near.find((q) => vals.length >= 2 && vals.every((v) => findValues(q.text).some((w) => w.type === v.type && (w.value === v.value || (w.iso && w.iso === v.iso)))));
    const g = GLOSSARY.find(([en, ar]) => (from === 'English' ? en : ar).test(t));
    const same2 = g && rest.find((q) => (from === 'English' ? g[1] : g[0]).test(low(q.text)) && !g[from === 'English' ? 0 : 1].test(low((P.pairs.find((x) => x.ar === q || x.en === q) || {})[from === 'English' ? 'en' : 'ar']?.text ?? '')));
    const num = p.num ? `Clause ${p.num}` : 'One paragraph';
    const e = [E(p)];
    let status = S.disagrees;
    let detail = `The ${from} text has this clause. ${p.empty ? `The cell for the ${to} text is empty.` : `No ${to} text with this number stands next to it.`}`;
    if (other && !p.num) detail = `The ${to} file does not have this text.`;
    if (p.byModel) {
      // Only the language model says so: a question for a person, not a mistake.
      const E2 = from === 'English';
      const before = P.pairs.filter((x) => { const q = E2 ? x.en : x.ar; return q.file === p.file && inPlace(docOf(p), q, p); }).pop();
      findings.push({ key: `lang-alone:${doc.file}:${p.at}:${p.num ?? p.s}`, kind: 'clause-alone', status: S.look, title: `${num} is in ${from}, and no ${to} text was found for it: "${short(p.text.replace(/^\s*[\d٠-٩.\-)( ]+/, ''), 70)}"`, detail: `Every ${to} clause speaks of the same subject as another ${from} clause, and this one is left. The language model made these pairs, so read the ${to} text before you decide.`, evidence: [E(p), ...(before ? [E(E2 ? before.ar : before.en)] : [])], data: { doc: docOf(p).file, clause: p.num, from, to, at: p.at, s: p.s, e: p.e, model: true } });
      continue;
    }
    if (p.byBoth) {
      // The model finds no text for this clause, and the number of the clauses shows a gap too: code and model say the same.
      const E2 = from === 'English';
      const before = P.pairs.filter((x) => { const q = E2 ? x.en : x.ar; return q.file === p.file && inPlace(docOf(p), q, p); }).pop();
      findings.push({ key: `lang-alone:${doc.file}:${p.at}:${p.num ?? p.s}`, kind: 'clause-alone', status: S.disagrees, title: `${num} is in ${from} and not in ${to}: "${short(p.text.replace(/^\s*[\d٠-٩.\-)( ]+/, ''), 70)}"`, detail: `The ${from} text has more clauses than the ${to} text, and the other clauses have their partners. The language model found no ${to} text with this subject.`, evidence: [E(p), ...(before ? [E(E2 ? before.ar : before.en)] : [])], data: { doc: docOf(p).file, clause: p.num, from, to, at: p.at, s: p.s, e: p.e } });
      continue;
    }
    if (moved || (same2 && !p.empty)) { status = S.look; detail = `No ${to} clause has this number, but ${to} text elsewhere speaks of the same thing. It may be a part of another clause.`; e.push(E(moved || same2)); } else if (p.doubt) {
      status = S.look;
      detail = `No ${to} clause has this number. The language model is not sure that the ${to} text leaves it out: a part of another clause comes near. Read the ${to} text.`;
    } else {
      if (P.used && !p.empty && wholeClause(p)) detail += ` The language model found no ${to} text with this subject.`;
      const n = near.filter((q) => q.num).pop();
      if (n) e.push(E(n, { s: n.s, e: n.e }));
    }
    findings.push({ key: `lang-alone:${doc.file}:${p.at}:${p.num ?? p.s}`, kind: 'clause-alone', status, title: `${num} is in ${from} and not in ${to}: "${short(p.text.replace(/^\s*[\d٠-٩.\-)( ]+/, ''), 70)}"`, detail, evidence: e, data: { doc: docOf(p).file, clause: p.num, from, to, at: p.at, s: p.s, e: p.e } });
  }
  for (const x of P.uneven) findings.push({ key: `lang-uneven:${doc.file}:${x.en.at}`, kind: 'clauses', status: S.unchecked, title: `Row ${x.row} in "${doc.file}": the two languages have a different number of paragraphs`, detail: 'There are no clause numbers in this row, so a missing sentence could not be excluded.', evidence: [E(x.en), E(x.ar)], data: { doc: doc.file } });

  if (unread.length) findings.push({ key: `lang-payer:${doc.file}`, kind: 'clauses', status: S.unchecked, title: `Who pays was not compared in ${unread.length === 1 ? 'one place' : `${unread.length} places`} in "${doc.file}"`, detail: `${unread.length === 1 ? (unread[0].en.num ? `Clause ${unread[0].en.num} says` : 'One paragraph says') : `Clauses ${unread.map((x) => x.en.num ?? 'without a number').join(', ')} say`} who pays, and the agent could not tell which Arabic name stands for which English name. Read both languages there.`, evidence: unread.slice(0, 2).flatMap((x) => [E(x.en), E(x.ar)]), data: { doc: doc.file } });

  const clauses = P.pairs.filter((x) => !x.odd && x.en.text.length > 30).length;
  const aside = P.unsure.length + P.pairs.filter((x) => x.odd).length;
  const out = aside ? ` ${cap(plural(aside, 'clause was', 'clauses were'))} left out, because the language model found no sure partner.` : '';
  const how = { table: 'by table row and clause number', number: 'by clause number', order: 'by order of paragraphs', line: 'line by line', meaning: 'by the language model' }[P.how];
  const bad = findings.filter((f) => [S.disagrees, S.look].includes(f.status));
  const points = [values && plural(values, 'value'), wording && plural(wording, 'key word')].filter(Boolean).join(' and ');
  if (good.length) findings.push({ key: `lang-ok:${doc.file}`, kind: 'language-value', status: S.agrees, title: `${points} ${values + wording === 1 ? 'is' : 'are'} the same in both languages`, detail: `${plural(clauses, 'clause was', 'clauses were')} paired ${how}.${wording ? ` Key words that were compared: ${Object.keys(KEY_WORDS).filter((k) => kinds.has(k)).map((k) => KEY_WORDS[k]).join(', ')}.` : ''}${out}`, evidence: good.slice(0, 8), data: { doc: doc.file, count: values, wording, clauses } });
  else if (!bad.length) findings.push({ key: `lang-ok:${doc.file}`, kind: 'clauses', status: S.unchecked, title: `The two languages in "${doc.file}" have nothing that code can compare`, detail: `${plural(clauses, 'clause was', 'clauses were')} paired ${how}. They have no amount, date, period or key word in both languages.${out} Read them side by side.`, evidence: P.pairs.slice(0, 1).flatMap((x) => [E(x.en), E(x.ar)]), data: { doc: doc.file, count: 0 } });
  return { result: bad.length ? bad.map((f) => f.title).join('; ') + '.' : `${plural(clauses, 'clause')} paired ${how}. ${points ? `${points} agree.` : 'There was nothing to compare by code.'}`, findings, data: { pairs: P, clauses } };
}
const side = (v, p, docOf) => { const off = v.off ?? p.s; return { file: docOf(p).file, at: v.at ?? p.at, s: v.core?.[0] !== undefined && v.type !== 'date' ? off + v.core[0] : v.s, e: v.core?.[1] !== undefined && v.type !== 'date' ? off + v.core[1] : v.e, whole: [v.s, v.e], form: v.form, lang: p.lang, value: v.value ?? v.iso, unit: v.unit, working: !!v.working, type: v.type, ...(v.dual || v.single ? { single: true } : {}), ...(v.fraction ? { fraction: true } : {}), fig: shift(v.fig, off), twin: shift(v.twin, off) }; };
const shift = (x, d) => (x ? { ...x, s: x.s + d, e: x.e + d, core: x.core?.map((n) => n + d) } : undefined);
function totalRole(doc, at, v) {
  return doc.facts.some((f) => f.type === 'money' && f.at === at && f.s === v.s && ['contract_total', 'total', 'grand', 'subtotal'].includes(f.role));
}

// Does the text q stand before the text p in this paper?
const inPlace = (doc, q, p) => { const n = (x) => doc.passages.findIndex((g) => g.id === x.at); const [i, j] = [n(q), n(p)]; return i < j || (i === j && q.s < p.s); };

// The step of the language model: which Arabic clause belongs to which English one. It compares no amounts, dates or names.
export async function compareMeaning(doc, other, { model, order = null } = {}) {
  const R = pairClauses(doc, other);
  const key = `meaning:${doc.file}`;
  const P = await pairWithModel(doc, other, R, model);
  if (!P.used) {
    const why = P.failed ?? (model ? 'The clauses are too few or too short for the language model.' : NOT_LOADED);
    // The next step says already that the two languages of this file could not be compared.
    if (R.how === 'none' && !model) return { result: why, findings: [] };
    return { result: `${why} The clauses are paired by table row, by number and by order.`, findings: [{ key, kind: 'meaning', status: S.unchecked, title: `The meaning of the clauses in "${doc.file}" was not compared`, detail: `${model ? `${why} ` : ''}Amounts, dates, percents and clause numbers were compared by code.${model ? '' : ' The agent did not compare what the sentences say. Read both texts.'}`, evidence: [], data: { doc: doc.file } }] };
  }
  const docOf = (p) => (other && p.file === other.file ? other : doc);
  const E = (p, v = null) => evidence(docOf(p), v?.at ?? p.at, v ? v.s : p.s, v ? v.e : p.e);
  const both = (L) => L.flatMap((x) => [E(x.en), E(x.ar)]);
  const no = (p) => (p.num ? `Clause ${p.num}` : 'One paragraph');
  const findings = [];
  const read = P.pairs.filter((x) => x.score !== undefined);
  const odd = read.filter((x) => x.odd);
  const good = read.filter((x) => !x.odd).sort((x, y) => (y.back ? 1 : 0) - (x.back ? 1 : 0) || y.score - x.score);
  if (good.length) findings.push({ key: `${key}:ok`, kind: 'meaning', status: S.agrees, title: `${plural(good.length, 'pair')} of clauses ${good.length === 1 ? 'speaks' : 'speak'} of the same subject in "${doc.file}"`, detail: `The language model on this computer read ${P.read.en} English and ${P.read.ar} Arabic clauses. ${P.used === 'rules' ? 'It gives the same pairs as the place and the number of the clauses.' : 'The pairs come from the model.'} It does not compare amounts, dates and names: code does that.`, evidence: both(good.slice(0, 2)), data: { doc: doc.file, count: good.length, used: P.used } });
  const words = (x) => passageOf(docOf(x.p), x.v.at).text.slice(x.v.s, x.v.e);
  // "AED 4,000" stands in one language only
  const inOne = (lone) => (lone.length ? `, and ${list([...new Set(lone.map((x) => `"${words(x)}"`))].slice(0, 3))} ${new Set(lone.map(words)).size === 1 ? 'stands' : 'stand'} in one language only` : '');
  // The model may be wrong here, and nothing of the pair was compared: a person must look at it before the signature.
  for (const x of odd) {
    const lone = [[x.en, x.ar], [x.ar, x.en]].flatMap(([p, q]) => onlyHere(p, [q], { order }).map((v) => ({ p, v })));
    findings.push({ key: `${key}:odd:${x.en.at}:${x.en.s}`, kind: 'meaning', status: S.look, title: `${no(x.en)}: the English and the Arabic text seem to speak of different subjects${inOne(lone)}`, detail: 'The language model says so. The two texts stand side by side, and their values were not compared. Read them.', evidence: both([x]), data: { doc: doc.file, clause: x.en.num, model: true } });
  }
  const back = P.pairs.filter((x) => x.back);
  const shift = P.against && P.pairs.filter((x) => x.how === 'meaning' && x.en.num && x.ar.num && x.en.num !== x.ar.num);
  if (P.against || back.length) findings.push({ key: `${key}:order`, kind: 'meaning', status: S.look, soft: true, title: P.against ? `The clause numbers in "${doc.file}" do not match in the two languages` : `The clauses in "${doc.file}" do not stand in the same order in the two languages`, detail: 'The language model put together the clauses that speak of the same subject, and code compares the values of these pairs.', evidence: both((shift?.length ? shift : back).slice(0, 2)), data: { doc: doc.file, model: true } });
  if (P.unsure.length) {
    // The values of these clauses meet no partner. Nobody knows then if one of them is missing, so this is a question. The name of a firm or a heading is a note.
    const parts = (lang) => [...P.pairs.map((x) => x[lang]), ...P.unsure.filter((p) => p.lang === lang), ...(lang === 'en' ? P.enAlone : P.arAlone)];
    const [en, ar] = [parts('en'), parts('ar')];
    const lone = P.unsure.flatMap((p) => onlyHere(p, p.lang === 'ar' ? en : ar, { order }).map((v) => ({ p, v })));
    findings.push({ key: `${key}:unsure`, kind: 'meaning', status: S.look, soft: !lone.length && P.unsure.every(formal), title: `${plural(P.unsure.length, 'clause has', 'clauses have')} no sure partner in the other language in "${doc.file}"${inOne(lone)}`, detail: 'The language model is not sure about them, so their values were not compared. Read them yourself.', evidence: [...lone.map((x) => E(x.p, x.v)), ...P.unsure.filter((p) => !lone.some((x) => x.p === p)).map((p) => E(p))].slice(0, 8), data: { doc: doc.file, count: P.unsure.length, model: true } });
  }
  const alone = [...P.enAlone.filter((p) => long(p)).map((p) => [p, 'Arabic']), ...P.arAlone.filter((p) => long(p)).map((p) => [p, 'English'])];
  if (good.length || odd.length) findings.push({ key: `${key}:wording`, kind: 'meaning', status: S.unchecked, title: `The full wording of the clauses in "${doc.file}" was not compared`, detail: `The language model shows which two clauses speak of the same subject. It does not see a missing "not", two parties that changed places or another number. Code compared the amounts, dates, periods and some key words. Read both texts.`, evidence: [], data: { doc: doc.file } });
  const said = [
    `${good.length} of ${plural(P.read.en, 'English clause')} ${good.length === 1 ? 'has' : 'have'} an Arabic partner${P.used === 'rules' ? ', the same one as by place and number' : ''}.`,
    ...alone.slice(0, 2).map(([p, to]) => `${no(p)} has no ${to} partner.`), alone.length > 2 ? `${alone.length - 2} more have none.` : '',
    P.unsure.length ? `Not sure about ${plural(P.unsure.length, 'clause')}.` : '', odd.length ? `${plural(odd.length, 'pair seems', 'pairs seem')} to speak of different subjects.` : '',
    P.against ? 'The clause numbers do not match in the two languages.' : back.length ? 'The order of the clauses is not the same.' : '',
  ];
  return { result: said.filter(Boolean).join(' '), findings, data: { used: P.used } };
}
const long = (p) => p.text.length > 30;

// ---------- 3. Tables ----------

const near = (a, b, tol = 0.02) => Math.abs(a - b) <= tol + 1e-9;

export function recomputeTable(doc) {
  const findings = [];
  const good = [];
  let lines = 0;
  let sums = 0;
  for (const s of doc.sections) {
    if ((s.kind !== 'items' && s.kind !== 'people') || !s.table) continue;
    const t = doc.tables.find((x) => x.id === s.table);
    const where = (r) => rowLabel(t, r);
    // A row "optional, not included in the total" can be left out of the total.
    const live = s.lines.filter((l) => l.amount && !l.cancelled && !l.optional);
    const extra = s.lines.filter((l) => l.amount && !l.cancelled && l.optional).reduce((a, l) => a + l.amount.value, 0);
    // Without a column for the quantity: "12 months x 18,500". The factor is another number of the row.
    const free = s.lines.filter((l) => !l.cancelled && !(l.qty ?? l.qtyDelivered ?? l.qtyNew) && l.price && l.amount && !l.amount.percent);
    const fits = (l) => [1, ...otherNumbers(doc, s, l)].flatMap((n, i, a) => [n, ...a.slice(i + 1).map((m) => m * n)]).some((n) => near(l.price.value * n, l.amount.value, 0.011));
    const okRows = free.filter((l) => otherNumbers(doc, s, l).length && fits(l));
    for (const l of okRows) { lines++; if (good.length < 3) good.push(evidence(doc, l.amount.at)); }
    if (okRows.length) for (const l of free.filter((x) => otherNumbers(doc, s, x).length && !fits(x))) { lines++; findings.push({ key: `line:${doc.file}:${l.amount.at}`, kind: 'arithmetic', status: S.look, title: `${cap(where(l.r))}: ${sayNumber(l.amount.value, 2)} does not follow from the other numbers of the row`, detail: `"${short(l.desc || l.name)}" in ${the(doc)}.`, calc: null, evidence: [evidence(doc, l.amount.at), evidence(doc, l.price.at)], data: { doc: doc.file, at: l.amount.at, was: l.amount.value } }); }
    for (const l of s.lines) {
      const q = l.qty ?? l.qtyDelivered ?? l.qtyNew;
      if (l.cancelled || !q || !l.price || !l.amount || q.percent || l.amount.percent) continue;
      lines++;
      const f3 = l.factor && !l.factor.percent ? l.factor.value : 1;
      let want = q.value * l.price.value * f3;
      if (l.discount) want = l.discount.percent ? want * (1 - l.discount.value / 100) : want - l.discount.value;
      const tol = Math.max(0.011, 0.0051 * Math.abs(q.value * f3)) * (l.amount.value > 1e6 ? 2 : 1);
      // The product has a column of its own, and the last column is the sum of the row.
      if (l.part) {
        const full = round2(l.part.value + l.rest.reduce((a, b) => a + b, 0));
        const okPart = near(l.part.value, want, tol);
        const okSum = [full, l.part.value, ...l.rest.map((b) => round2(l.part.value + b))].some((w) => near(w, l.amount.value, tol)) || Math.abs(l.amount.value / l.part.value - Math.round(l.amount.value / l.part.value)) < 1e-6;
        if (okPart && okSum) { if (good.length < 3) good.push(evidence(doc, l.amount.at)); continue; }
        const [cell, right, calc] = okPart ? [l.amount, full, [l.part.value, ...l.rest].map((v) => sayNumber(v, 2)).join(' + ')] : [l.part, round2(want), `${sayNumber(q.value)} x ${sayNumber(l.price.value)}`];
        findings.push({ key: `line:${doc.file}:${cell.at}`, kind: 'arithmetic', status: S.disagrees, title: `${cap(where(l.r))}: ${calc} is ${sayNumber(right, 2)}, not ${sayNumber(cell.value, 2)}`, detail: `"${short(l.desc || l.name)}" in ${the(doc)}.`, calc: `${calc} = ${sayNumber(right, 2)}`, evidence: [evidence(doc, cell.at), evidence(doc, okPart ? l.part.at : q.at), evidence(doc, l.price.at)], data: { doc: doc.file, at: cell.at, was: cell.value, right } });
        continue;
      }
      const ways = [want];
      if (l.vat && !l.vat.percent) ways.push(want + l.vat.value);
      for (const n of otherNumbers(doc, s, l)) ways.push(want * n, l.price.value * n);
      // "Month total | Year total": the first is price x quantity, the second is a whole number of the first.
      const cells = Object.keys(s.cols).map(Number).filter((c) => s.cols[c].kind === 'amount' && c !== s.at.amount).map((c) => { const id = doc.tables.find((x) => x.id === s.table).rows[l.r][c]; return id ? cellNumber(passageOf(doc, id)) : null; }).filter((x) => x && !x.percent);
      if (cells.some((x) => near(x.value, want, tol) && x.value > 0 && Math.abs(l.amount.value / x.value - Math.round(l.amount.value / x.value)) < 1e-6)) ways.push(l.amount.value);
      // "Credit for returned cakes | 30 | 3.00 | -90.00"
      if (l.amount.value < 0 && want > 0 && BACK_ROW.test(low(l.desc ?? ''))) ways.push(-want);
      if (ways.some((w) => near(w, l.amount.value, tol)) || eqAlts(l, want, tol)) { if (good.length < 3) good.push(evidence(doc, l.amount.at)); continue; }
      const more = otherNumbers(doc, s, l).length > 0;
      const small = Math.abs(want - l.amount.value) <= 1;
      findings.push({
        key: `line:${doc.file}:${l.amount.at}`, kind: 'arithmetic', status: more || small ? S.look : S.disagrees, soft: small, title: `${cap(where(l.r))}: ${sayNumber(q.value)} x ${sayMoney(l.price.value, l.price.currency)}${f3 !== 1 ? ` x ${sayNumber(f3)}` : ''} is ${sayNumber(round2(want), 2)}, not ${sayNumber(l.amount.value, 2)}`,
        detail: small ? 'The difference is less than one. It can come from rounding.' : `"${short(l.desc || l.name)}" in ${the(doc)}.`, calc: `${sayNumber(q.value)} x ${sayNumber(l.price.value)}${f3 !== 1 ? ` x ${sayNumber(f3)}` : ''} = ${sayNumber(round2(want), 2)}`, evidence: [evidence(doc, l.amount.at), evidence(doc, q.at), evidence(doc, l.price.at)], data: { doc: doc.file, at: l.amount.at, was: l.amount.value, right: round2(want) },
      });
    }
    // "Net | VAT 5% | Gross" in one row
    for (const l of s.lines) {
      if (l.cancelled || !l.amount || !l.vat || !l.incl || l.vat.percent || l.amount.percent || s.at.incl === s.at.amount) continue;
      lines++;
      const want = round2(l.amount.value + l.vat.value);
      if (near(want, l.incl.value, 0.011)) { if (good.length < 3) good.push(evidence(doc, l.incl.at)); continue; }
      const small = Math.abs(want - l.incl.value) <= 1;
      findings.push({ key: `linevat:${doc.file}:${l.incl.at}`, kind: 'arithmetic', status: small ? S.look : S.disagrees, soft: small, title: `${cap(where(l.r))}: ${sayNumber(l.amount.value, 2)} and the tax of ${sayNumber(l.vat.value, 2)} are ${sayNumber(want, 2)}, not ${sayNumber(l.incl.value, 2)}`, detail: small ? 'The difference is less than one. It can come from rounding.' : `"${short(l.desc || l.name)}" in ${the(doc)}.`, calc: `${sayNumber(l.amount.value, 2)} + ${sayNumber(l.vat.value, 2)} = ${sayNumber(want, 2)}`, evidence: [evidence(doc, l.amount.at), evidence(doc, l.vat.at), evidence(doc, l.incl.at)], data: { doc: doc.file, at: l.incl.at, was: l.incl.value, right: want } });
    }
    // Shares: "30% | 144,000" against the total of the same column
    const whole = s.sums.find((x) => ['total', 'subtotal'].includes(x.kind) && x.value !== null && s.at.share >= 0);
    if (whole) for (const l of live.filter((x) => x.share)) {
      const pct = l.share.percent || l.share.value > 1 ? l.share.value : l.share.value * 100;
      const want = round2((whole.value * pct) / 100);
      lines++;
      if (near(want, l.amount.value, 0.51)) { if (good.length < 3) good.push(evidence(doc, l.amount.at)); continue; }
      findings.push({ key: `share:${doc.file}:${l.amount.at}`, kind: 'arithmetic', status: S.disagrees, title: `${cap(where(l.r))}: ${sayPct(pct)} of ${sayMoney(whole.value, whole.currency)} is ${sayNumber(want, 2)}, not ${sayNumber(l.amount.value, 2)}`, detail: `"${short(l.desc || l.name)}" in ${the(doc)}.`, calc: `${sayNumber(whole.value)} x ${sayPct(pct)} = ${sayNumber(want, 2)}`, evidence: [evidence(doc, l.amount.at), evidence(doc, l.share.at), evidence(doc, whole.at)], data: { doc: doc.file, at: l.amount.at, was: l.amount.value, right: want } });
    }
    // "Less retention 5% | -3,000": the percent of a sum of this table
    const whole2 = [];
    for (const x of s.sums.filter((y) => ['retention', 'advance', 'discount', 'extra'].includes(y.kind) && y.rate && y.value && !y.cancelled)) {
      const rows = live.filter((l) => l.r < x.r).map((l) => l.amount.value);
      const all = round2(rows.reduce((a, b) => a + b, 0));
      const ups = s.sums.filter((y) => y.r < x.r && y.value !== null && !y.cancelled);
      const bases = [all, ...ups.filter((y) => ['subtotal', 'total', 'grand'].includes(y.kind)).map((y) => y.value), ups.filter((y) => ['retention', 'advance', 'discount'].includes(y.kind)).reduce((a, y) => a - Math.abs(y.value), all)].filter((b) => b > 0);
      if (!bases.length) continue;
      const want = round2((bases[0] * Number(x.rate)) / 100);
      if (bases.some((b) => near((b * Number(x.rate)) / 100, Math.abs(x.value), 0.51))) { lines++; if (good.length < 3) good.push(evidence(doc, x.at)); } else whole2.push({ x, want, base: bases[0] });
    }
    // Totals
    const col = live.map((l) => l.amount.value);
    const all = s.lines.filter((l) => l.amount).map((l) => l.amount.value);
    const add = (a) => round2(a.reduce((x, y) => x + y, 0));
    const get = (k) => s.sums.filter((x) => x.kind === k && x.value !== null && !x.cancelled);
    const sub = get('subtotal').filter((x) => !x.group);
    const vat = get('vat')[0];
    const mods = [...get('discount').map((x) => -Math.abs(x.value)), ...get('retention').map((x) => -Math.abs(x.value)), ...get('advance').map((x) => -Math.abs(x.value)), ...get('extra').map((x) => x.value)];
    const inclCol = s.lines.filter((l) => l.incl && !l.cancelled).map((l) => l.incl.value);
    const vatCol = s.lines.filter((l) => l.vat && !l.vat.percent && !l.cancelled).map((l) => l.vat.value);
    const tol = 0.011 * Math.max(1, live.length);
    const mix = (base) => { let out = [base]; for (const m of mods.slice(0, 5)) out = out.flatMap((x) => [x, x + m, x - m]); return out; };
    const basesOf = (x) => [add(col), ...(extra ? [round2(add(col) + extra)] : []), ...sub.filter((y) => (y === x && !cutTo(x)) || y.r < x.r).map((y) => round2(y.value + (y === x ? 0 : under(y, x))))];
    // A cost without tax under the tax row belongs to the last sum too.
    const under = (y, x) => add(live.filter((l) => l.noVat && l.r > y.r && l.r < x.r).map((l) => l.amount.value));
    // "Sub total | Discount 10% | Net": the net is the row above less the discount. Its own value proves nothing.
    const cutTo = (x) => { const up = sub.filter((y) => y.r < x.r).pop(); return !!up && x.kind === 'subtotal' && s.sums.some((y) => ['discount', 'advance', 'retention'].includes(y.kind) && y.value !== null && !y.cancelled && y.r > up.r && y.r < x.r) && !live.some((l) => l.r > up.r && l.r < x.r); };
    const vats = vat ? [0, vat.value] : vatCol.length ? [0, add(vatCol)] : [0];
    for (const x of s.sums) {
      if (x.value === null || x.cancelled || ['discount', 'extra', 'retention', 'advance'].includes(x.kind)) continue;
      if (x.kind === 'vat') {
        const rate = Number(x.rate ?? vatRate(doc) ?? 5);
        // The tax is on the sum above it, without the rows that have no tax ("at cost, no VAT") and without the rows below.
        const over = sub.filter((y) => y.r < x.r).pop();
        const taxed = live.filter((l) => !l.noVat);
        const mine = taxed.filter((l) => l.r < x.r);
        const base = over ? over.value : mine.length ? add(mine.map((l) => l.amount.value)) : sub.length ? sub[sub.length - 1].value : add(col);
        const want = [base, ...(over ? [add(mine.map((l) => l.amount.value))] : []), ...(taxed.length < live.length ? [add(taxed.map((l) => l.amount.value))] : [add(col)]), ...(sub.length ? [sub[sub.length - 1].value] : [])].flatMap(mix).map((b) => round2((b * rate) / 100));
        if (!live.length && !sub.length) continue;
        sums++;
        if (want.some((w) => near(w, x.value, 0.011 * Math.max(1, live.length)))) { good.push(evidence(doc, x.at)); continue; }
        findings.push({ key: `sum:${doc.file}:${x.at}`, kind: 'arithmetic', status: x.rate && !mods.length ? S.disagrees : S.look, title: `VAT is ${sayNumber(want[0], 2)}, not ${sayNumber(x.value, 2)}`, detail: `${cap(where(x.r))} of ${the(doc)}.`, calc: `${sayNumber(base, 2)} x ${rate}% = ${sayNumber(want[0], 2)}`, evidence: [evidence(doc, x.at), ...(sub[0] ? [evidence(doc, sub[sub.length - 1].at)] : [])], data: { doc: doc.file, at: x.at, was: x.value, right: want[0] } });
        continue;
      }
      if (!live.length && !(sub.length && x.kind === 'grand')) continue;
      sums++;
      // Rows since the last total: a table can have groups with their own totals.
      const prev = s.sums.filter((y) => y.r < x.r && ['subtotal', 'total'].includes(y.kind)).pop();
      const part = prev ? add(live.filter((l) => l.r > prev.r && l.r < x.r).map((l) => l.amount.value)) : null;
      const above = add(live.filter((l) => l.r < x.r).map((l) => l.amount.value));
      const group = add(s.sums.filter((y) => y.r < x.r && y.group && y.value !== null).map((y) => y.value));
      const subsSum = add(s.sums.filter((y) => y.r < x.r && y.kind === x.kind && !y.group).map((y) => y.value));
      const cands = x.group ? [part ?? above].flatMap(mix) : [...basesOf(x), above, ...(group ? [group] : []), ...(x.kind !== 'subtotal' ? [subsSum, add(sub.map((y) => y.value))].filter(() => !live.some((l) => l.noVat && l.r < x.r)) : [subsSum]), ...(part ? [part] : []), ...(inclCol.length ? [add(inclCol)] : [])].flatMap(mix).flatMap((b) => vats.map((v) => b + v));
      // A total that repeats itself is not a check: remove the value of this row from the candidates.
      const honest = cands.filter((c) => !(sub.length === 1 && sub[0] === x && same(c, x.value) && !near(add(col), x.value, tol) && !mix(add(col)).some((z) => near(z, x.value, tol)) && !near(above, x.value, tol) && !(part && near(part, x.value, tol))));
      if (honest.some((c) => near(c, x.value, tol))) { good.push(evidence(doc, x.at)); continue; }
      const gone = s.lines.filter((l) => l.cancelled && l.amount);
      const withGone = gone.length && (near(add(all), x.value, tol) || vats.some((v) => near(add(all) + v, x.value, tol)));
      const withVat = vat && x.kind !== 'subtotal' && (x.kind === 'grand' || vat.r < x.r) ? vat.value : 0;
      const lastSub = sub.filter((z) => z !== x && z.r < x.r).pop();
      const from = x.group ? part ?? above : x.kind !== 'subtotal' && lastSub ? round2(lastSub.value + add(live.filter((l) => l.r > lastSub.r && l.r < x.r).map((l) => l.amount.value))) : add(col);
      const between = mods.length ? s.sums.filter((y) => y.r < x.r && y.value !== null && ['discount', 'retention', 'advance', 'extra'].includes(y.kind) && y.r > (sub.filter((z) => z !== x && z.r < x.r).pop()?.r ?? 0)).reduce((a, y) => a + (y.kind === 'extra' ? y.value : -Math.abs(y.value)), 0) : 0;
      const base = from + withVat + between;
      const missing = s.lines.filter((l) => !l.amount && !l.cancelled && (l.price || l.qty)).length;
      const small = Math.abs(base - x.value) <= 1;
      findings.push({
        key: `sum:${doc.file}:${x.at}`, kind: 'arithmetic', status: withGone || missing || mods.length > 2 || small ? S.look : S.disagrees, soft: small,
        title: withGone ? `The total ${sayMoney(x.value, x.currency)} still includes a cancelled row` : `The ${x.kind === 'subtotal' ? 'subtotal' : 'total'} is ${sayMoney(round2(base), x.currency)} by calculation, and ${sayMoney(x.value, x.currency)} in the table`,
        detail: withGone ? `Without "${short(gone[0].desc || gone[0].name)}" the total is ${sayNumber(add(col), 2)}.` : small ? 'The difference is less than one. It can come from rounding.' : `${cap(where(x.r))} of ${the(doc)}.`,
        calc: withVat || between ? `${sayNumber(from, 2)}${withVat ? ` + ${sayNumber(vat.value, 2)}` : ''}${between ? ` ${between < 0 ? '-' : '+'} ${sayNumber(Math.abs(between), 2)}` : ''} = ${sayNumber(round2(base), 2)}` : x.group ? `${plural(live.filter((l) => l.r > (prev?.r ?? 0) && l.r < x.r).length, 'row')} = ${sayNumber(from, 2)}` : `${plural(live.length, 'row')} = ${sayNumber(add(col), 2)}`,
        evidence: [evidence(doc, x.at), ...(withGone ? [evidence(doc, gone[0].amount.at)] : live.slice(-1).map((l) => evidence(doc, l.amount.at)))], data: { doc: doc.file, at: x.at, was: x.value, right: round2(base), currency: x.currency },
      });
    }
    // The percent does not fit any sum of the table. It can be a part of the whole contract, so alone it is a doubt; with a total that is wrong too it is a mistake.
    const wrong = findings.some((f) => f.key.startsWith('sum:') && f.status !== S.agrees && s.sums.some((y) => f.key.endsWith(`:${y.at}`)));
    for (const { x, want, base } of whole2) findings.push({ key: `share:${doc.file}:${x.at}`, kind: 'arithmetic', status: wrong ? S.disagrees : S.look, soft: true, title: `${cap(where(x.r))}: ${sayPct(Number(x.rate))} of ${sayMoney(base, x.currency)} is ${sayNumber(want, 2)}, not ${sayNumber(Math.abs(x.value), 2)}`, detail: wrong ? `"${short(x.label)}" in ${the(doc)}.` : 'It can be a part of another sum, for example of the whole price.', calc: `${sayNumber(base, 2)} x ${sayNumber(Number(x.rate))}% = ${sayNumber(want, 2)}`, evidence: [evidence(doc, x.at), evidence(doc, x.labelAt)], data: { doc: doc.file, at: x.at, was: Math.abs(x.value), right: want, currency: x.currency } });
  }
  // One wrong row makes the calculated total wrong too. When the total fits the corrected rows, the total is right and there is one mistake, not two.
  const lineBad = findings.filter((f) => f.status === S.disagrees && f.key.startsWith('line:') && Number.isFinite(f.data.right));
  const shift1 = round2(lineBad.reduce((a, f) => a + f.data.right - f.data.was, 0));
  if (lineBad.length) for (const f of findings.filter((x) => x.kind === 'arithmetic' && x.key.startsWith('sum:') && Number.isFinite(x.data.right) && Math.abs(shift1) > 0.02 && near(x.data.right + shift1, x.data.was, 0.02))) {
    findings.splice(findings.indexOf(f), 1);
    lineBad[0].detail += ` With ${lineBad.length === 1 ? 'this row' : 'these rows'} corrected, the total ${sayNumber(f.data.was, 2)} is right.`;
    lineBad[0].evidence.push(f.evidence[0]);
  }
  // A comparison of offers has one column for each supplier. When the other columns add up, the odd one has a mistake.
  for (const x of columnSums(doc)) {
    const right = (c) => { const v = round2(c.values.reduce((a, b) => a + b, 0)); return near(v, c.total, 0.011 * c.values.length); };
    const ok = x.cols.filter(right);
    if (!ok.length) { if (x.main < 0) findings.push({ key: `cols:${doc.file}:${x.table}`, kind: 'arithmetic', status: S.unchecked, title: `A table of the ${titleOf(doc)} was not calculated`, detail: 'The agent does not understand how its columns add up.', evidence: [evidence(doc, x.cols[0].at)], data: { doc: doc.file } }); continue; }
    for (const c of x.cols) {
      if (c.c === x.main) continue; // calculated above, with the taxes and the discounts
      sums++;
      if (right(c)) { good.push(evidence(doc, c.at)); continue; }
      const v = round2(c.values.reduce((a, b) => a + b, 0));
      findings.push({ key: `sum:${doc.file}:${c.at}`, kind: 'arithmetic', status: S.disagrees, title: `The total is ${sayNumber(v, 2)} by calculation, and ${sayNumber(c.total, 2)} in the table`, detail: `${c.head ? `Column "${short(c.head, 50)}" of ` : ''}${the(doc)}. The other columns add up.`, calc: `${c.values.length > 6 ? plural(c.values.length, 'row') : c.values.map((y) => sayNumber(y, 2)).join(' + ')} = ${sayNumber(v, 2)}`, evidence: [evidence(doc, c.at), evidence(doc, c.last)], data: { doc: doc.file, at: c.at, was: c.total, right: v } });
    }
  }
  for (const x of plainSums(doc)) {
    const v = round2(x.values.reduce((a, b) => a + b, 0));
    sums++;
    // The last row can also repeat one number, or say how many rows there are.
    if (near(v, x.total, 0.011) || x.values.every((y) => same(y, x.total)) || x.total === x.values.length) { good.push(evidence(doc, x.at)); continue; }
    findings.push({ key: `sum:${doc.file}:${x.at}`, kind: 'arithmetic', status: S.disagrees, title: `The numbers under "${short(x.head, 40)}" add up to ${sayNumber(v)}, the table says ${sayNumber(x.total)}`, detail: `The last row of a table in ${the(doc)}.`, calc: `${x.values.length > 8 ? plural(x.values.length, 'row') : x.values.map((y) => sayNumber(y)).join(' + ')} = ${sayNumber(v)}`, evidence: [evidence(doc, x.at), evidence(doc, x.last)], data: { doc: doc.file, at: x.at, was: x.total, right: v } });
  }
  // Totals of quantities
  for (const s of doc.sections) {
    if (s.kind !== 'items' || !s.table) continue;
    const all = s.sums.filter((x) => x.qtyAt && ['total', 'subtotal', 'grand'].includes(x.kind));
    const x = all[all.length - 1];
    const col = { [s.at.qtyDelivered]: 'qtyDelivered', [s.at.qty]: 'qty', [s.at.qtyNew]: 'qtyNew' }[x?.qtyCol];
    const rows = x ? s.lines.filter((l) => !l.cancelled && l[col] && l.r < x.r) : [];
    if (rows.length < 2 || all.length > 1 || s.lines.some((l) => !l.cancelled && !l[col])) continue;
    const sum = round2(rows.reduce((a, l) => a + l[col].value, 0));
    const q = x.qty ?? null;
    if (q === null) continue;
    sums++;
    // Every row is for the same 11 students, and the last row says 11 again.
    if (same(sum, q) || rows.every((l) => same(l[col].value, q))) { good.push(evidence(doc, x.qtyAt)); continue; }
    findings.push({ key: `qtysum:${doc.file}:${x.qtyAt}`, kind: 'arithmetic', status: S.disagrees, title: `The quantities add up to ${sayNumber(sum)}, the table says ${sayNumber(q)}`, detail: `${cap(rowLabel(doc.tables.find((t) => t.id === s.table), x.r))} of ${the(doc)}.`, calc: `${rows.length > 8 ? `${rows.length} rows` : rows.map((l) => sayNumber(l[col].value)).join(' + ')} = ${sayNumber(sum)}`, evidence: [evidence(doc, x.qtyAt), evidence(doc, rows[rows.length - 1][col].at)], data: { doc: doc.file, at: x.qtyAt, was: q, right: sum } });
  }
  const bad = findings.filter((f) => f.status !== S.unchecked).length;
  const all = lines + sums;
  if (all && good.length) findings.push({ key: `table-ok:${doc.file}`, kind: 'arithmetic', status: S.agrees, title: bad ? `${plural(all - bad, 'other calculation')} in the ${titleOf(doc)} ${all - bad === 1 ? 'is' : 'are'} right` : `${linesSums(lines, sums)} in the ${titleOf(doc)} add${lines + sums === 1 ? 's' : ''} up`, detail: `Calculated again from ${the(doc)}.`, evidence: good.slice(-5), data: { doc: doc.file, lines, sums } });
  return { result: bad ? findings.filter((f) => f.status !== S.agrees).map((f) => f.title).join('; ') + '.' : all ? `${linesSums(lines, sums)} ${lines + sums === 1 ? 'was' : 'were'} calculated again. No difference was found.` : 'There is no table with amounts to calculate.', findings, none: !findings.length };
}
const linesSums = (l, s) => [l && plural(l, 'line'), s && plural(s, 'total')].filter(Boolean).join(' and ');
const eqAlts = (l, want, tol) => (l.amount.alts || []).some((x) => near(x, want, tol)) || (l.price.alts || []).some((p) => near(p * (l.qty?.value ?? 1), l.amount.value, tol));
function otherNumbers(doc, s, l) {
  const t = doc.tables.find((x) => x.id === s.table);
  const known = new Set(Object.entries(s.cols).filter(([, c]) => !['date', 'status', 'desc', 'unit'].includes(c.kind)).map(([c]) => Number(c)));
  return t.rows[l.r].flatMap((id, c) => {
    if (!id || known.has(c)) return [];
    const g = passageOf(doc, id);
    if (typeof g.value === 'number') return [g.value];
    return /^\s*[\d.,]+\s*(?:months?|days?|years?|hours?|weeks?)?\s*$/i.test(normal(g.text).n) ? findValues(g.text, { cell: true }).filter((v) => typeof v.value === 'number').map((v) => v.value) : [];
  });
}

// "40% of the contract price, AED 154,400"
export const shareTables = (doc) => doc.sections.filter((s) => s.kind === 'items' && s.at.share >= 0 && s.at.amount >= 0 && s.lines.filter((l) => !l.cancelled && l.share && l.amount && !l.amount.percent).length > 1);

const LEASE = /\b(?:lease|tenant|tenancy|landlord|rental contract)\b|ايجار|مستاجر|موجر/;
const OF_PRICE = /\b(?:of|from) (?:the |our |this )?(?:\p{L}+ )?(?:price|contract|sum|total|value|amount)\b|من (?:ال)?(?:ثمن|سعر|قيمه|مبلغ|مجموع|اجمالي)/u;
function ownBase(doc, f) {
  if (['contract', 'purchase_order', 'order', 'quote', 'amendment'].includes(doc.type)) return false;
  const i = doc.passages.findIndex((g) => g.id === f.at);
  const line = (t, s) => t.slice(t.lastIndexOf('\n', s - 1) + 1, s);
  const own = passageOf(doc, f.at);
  if (OF_PRICE.test(low(line(own.text, f.s)))) return false;
  const before = [own.text.slice(0, f.s), ...doc.passages.slice(Math.max(0, i - 8), i).map((g) => g.text)];
  return before.some((t) => [...normal(t).n.matchAll(/(?<![\d.,/-])\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?(?![\d,/])|(?<![\d.,/-])\d{3,}(?:\.\d{1,2})?(?![\d,/-])/g)].filter((m) => !/%\s*(?:of|من)\s+(?:\p{L}+\s*)?$/u.test(low(normal(t).n.slice(0, m.index)))).some((m) => { const v = Number(m[0].replace(/,/g, '')); return v > Math.abs(f.value) && near((v * f.pct) / 100, Math.abs(f.value), 0.51); }));
}

const PIECE = /\d\s*(?:\p{L}+\s+){0,2}[x×*]\s*(?:[a-z]{3}\s*)?$/u;
const LESS = /\b(?:less|minus|discount|rebate|off)\b|خصم|ناقص|تخفيض/;
function rightHere(doc, f) {
  const lead = passageOf(doc, f.at).text.slice(0, f.s);
  if (!/(?:=|\bthat is|\bi\.e\.?|(?<!\p{L})اي)\s*(?:[a-z]{3}\s*)?$/u.test(low(lead)) || !LESS.test(low(lead))) return false;
  return doc.facts.some((x) => x !== f && x.type === 'money' && x.at === f.at && x.e <= f.s && x.value > f.value && [f.pct, 100 - f.pct].some((p) => near((x.value * p) / 100, f.value, 0.011)));
}

export function recomputeParts(doc, base = null) {
  const findings = [];
  const good = [];
  const T = [...totalsOf(doc), ...(base ? totalsOf(base).map((x) => ({ ...x, from: base })) : [])].filter((t) => t.kind !== 'subtotal' || t.exact);
  if (!T.length) return { result: 'There is no total to compare the parts with.', findings, none: true };
  // "Stage 2 | 40% | 74,400" in a table without a total: the price stands in the text
  for (const s of shareTables(doc)) {
    const L = s.lines.filter((l) => !l.cancelled && l.share && l.amount);
    const pct = (l) => (l.share.percent || l.share.value > 1 ? l.share.value : l.share.value * 100);
    const fits = (t, l) => near((t.value * pct(l)) / 100, l.amount.value, 0.51);
    const t = [...T].sort((a, b) => L.filter((l) => fits(b, l)).length - L.filter((l) => fits(a, l)).length)[0];
    const right = L.filter((l) => fits(t, l));
    if (right.length < L.length * 0.5) continue;
    const E = (l) => evidence(doc, l.amount.at, 0, null, { value: l.amount.value });
    for (const l of L.filter((x) => !fits(t, x))) {
      const want = round2((t.value * pct(l)) / 100);
      findings.push({ key: `part:${doc.file}:${l.amount.at}`, kind: 'part', status: S.disagrees, title: `${sayPct(pct(l))} of ${sayMoney(t.value, cur(t, l.amount))} is ${sayNumber(want, 2)}, not ${sayNumber(l.amount.value, 2)}`, detail: `"${short(l.desc || l.name)}" in ${the(doc)}.`, calc: `${sayNumber(t.value)} x ${sayPct(pct(l))} = ${sayNumber(want, 2)}`, evidence: [E(l), evidence(doc, l.share.at), ev(t.from ?? doc, t, { value: t.value })], data: { doc: doc.file, at: l.amount.at, was: l.amount.value, right: want, currency: cur(t, l.amount) } });
    }
    const sum = round2(L.reduce((a, l) => a + pct(l), 0));
    if (right.length === L.length && L.length === s.lines.filter((l) => !l.cancelled).length && Math.abs(sum - 100) > 0.05 && !doc.facts.some((f) => f.type === 'percent' && ['retention', 'prepayment'].includes(f.role) && !f.inGrid)) findings.push({ key: `shares:${doc.file}:${s.table}`, kind: 'shares', status: S.disagrees, title: `The parts of the payment add up to ${sayPct(sum)}, not 100%`, detail: `They stand in the table of ${the(doc)}.`, calc: `${L.map((l) => sayPct(pct(l))).join(' + ')} = ${sayPct(sum)}`, evidence: L.slice(0, 5).map((l) => evidence(doc, l.share.at)), data: { doc: doc.file, sum } });
    else good.push(...right.slice(0, 3).map(E));
  }
  for (const f of doc.facts) {
    if (f.type !== 'money' || f.role !== 'part' || !f.pct || f.partOf === 'penalty') continue;
    const hit = T.find((t) => readings(t).some((v) => readings(f).some((y) => near((v * f.pct) / 100, y, 0.51))));
    if (hit) { good.push(ev(doc, f)); continue; }
    // "5% discount on 18,000.00 | -900.00": the amount is the sum before the discount, and the discount stands behind it
    if (/%\s*\)?\s*(?:discount|rebate|reduction|off|خصم|تخفيض)\s+(?:on|of|from|من|علي)\s+(?:the\s+)?(?:[a-z]{3}\s*)?$/u.test(low(passageOf(doc, f.at).text.slice(0, f.s))) && doc.passages.slice(doc.passages.findIndex((g) => g.id === f.at), doc.passages.findIndex((g) => g.id === f.at) + 4).some((g, k) => [...normal(k ? g.text : g.text.slice(f.e)).n.matchAll(/\d[\d,]*(?:\.\d+)?/g)].some((m) => near((f.value * f.pct) / 100, Number(m[0].replace(/,/g, '')), 0.011)))) { good.push(ev(doc, f)); continue; }
    // "450 chairs x AED 6.00 = AED 2,700.00, less 10% = AED 2,430.00": the price of one thing, and a calculation that stands there with its own base
    if (PIECE.test(low(passageOf(doc, f.at).text.slice(0, f.s)))) continue;
    if (rightHere(doc, f)) { good.push(ev(doc, f)); continue; }
    // "work done until now 60,000 / retention 10% -6,000": the percent belongs to another sum of this paper
    if (ownBase(doc, f)) { good.push(ev(doc, f)); continue; }
    // "40% of AED 20,800": the amount is the whole price, not the part.
    if (/%\s*\)?\s*(?:of|من)\s+(?:the\s+)?(?:[a-z]{3}\s*)?$/.test(low(passageOf(doc, f.at).text.slice(0, f.s)))) {
      const whole = T.find((t) => readings(t).some((v) => readings(f).some((y) => near(v, y, 0.51))));
      if (whole) { good.push(ev(doc, f)); continue; }
      const t0 = [...T].sort((x, y) => Math.abs(x.value - f.value) - Math.abs(y.value - f.value))[0];
      findings.push({ key: `part:${doc.file}:${f.at}:${f.s}`, kind: 'part', status: S.disagrees, title: `The ${titleOf(doc)} calculates ${sayPct(f.pct)} of ${sayMoney(f.value, cur(f, t0))}, and the price is ${sayMoney(t0.value, cur(t0, f))}`, detail: '', evidence: [ev(doc, f, { value: f.value }), ev(t0.from ?? doc, t0, { value: t0.value })], data: { doc: doc.file } });
      continue;
    }
    // The price is the total that the other parts belong to, and then the biggest one.
    const others = doc.facts.filter((x) => x !== f && x.type === 'money' && x.role === 'part' && x.pct && x.partOf !== 'penalty');
    const fit = (x) => others.filter((o) => readings(x).some((v) => near((v * o.pct) / 100, o.value, 0.51))).length;
    const t = [...T].sort((x, y) => fit(y) - fit(x) || (y.kind === 'contract') - (x.kind === 'contract') || (y.lang === f.lang) - (x.lang === f.lang) || y.value - x.value)[0];
    const right = round2((t.value * f.pct) / 100);
    // "40% (AED 8,000) before the event, the rest (AED 12,000) after it": with the right part, the two make the whole price.
    const rest = doc.facts.some((x) => x !== f && x.type === 'money' && x.at === f.at && near(x.value + right, t.value, 0.51));
    const certain = f.lang === t.lang && (rest || ['contract', 'total', 'subtotal', 'new'].includes(t.kind) || new Set(T.map((x) => x.value)).size === 1);
    findings.push({ key: `part:${doc.file}:${f.at}:${f.s}`, kind: 'part', status: certain ? S.disagrees : S.look, title: f.rest ? `The rest of ${sayMoney(t.value, cur(t, f))} is ${sayNumber(right, 2)}, not ${sayNumber(f.value, 2)}` : `${sayPct(f.pct)} of ${sayMoney(t.value, cur(t, f))} is ${sayNumber(right, 2)}, not ${sayNumber(f.value, 2)}`, detail: `A part of the price in ${the(doc)} does not match its percent.`, calc: `${sayNumber(t.value)} x ${sayPct(f.pct)} = ${sayNumber(right, 2)}`, evidence: [ev(doc, f, { value: f.value }), ev(t.from ?? doc, t, { value: t.value })], data: { doc: doc.file, at: f.at, s: f.core?.[0] ?? f.s, e: f.core?.[1] ?? f.e, was: f.value, right } });
  }
  if (good.length) findings.push({ key: `part-ok:${doc.file}`, kind: 'part', status: S.agrees, title: `${plural(good.length, 'part')} of the price ${good.length === 1 ? 'matches its' : 'match their'} percent in the ${titleOf(doc)}`, detail: `Calculated from the contract price in ${the(doc)}.`, evidence: good.slice(0, 4), data: { doc: doc.file } });
  const bad = findings.filter((f) => f.status !== S.agrees);
  return { result: bad.length ? bad.map((f) => f.title).join('; ') + '.' : good.length ? `${plural(good.length, 'part')} of the price ${good.length === 1 ? 'matches' : 'match'} the percent.` : 'No part of the price is given with its percent.', findings, none: !findings.length };
}

// ---------- 4. Totals of two documents ----------

const STAGE = /advance|pre-?payment|down ?payment|deposit|instal?ment|milestone|progress|partial|\bstage\b|\bphase\b|interim|retention|first payment|second payment|final payment|دفعه|قسط|مرحله|جزيي|مستخلص/;

// Finds comparable totals. { match, a, b, vat } or { a, b, diff }
export function alignTotals(A, B, rate = 5) {
  // A sum before the discount is not what a bill asks for. Between an offer and an order the sum before the discount can be the link.
  const strict = [...A, ...B].some((x) => x.bill) || (A.some((x) => x.pre) && B.some((x) => x.pre));
  const main = (l0) => { const l = l0.filter((x) => ['contract', 'new', 'subtotal', 'total', 'grand'].includes(x.kind) && x.value > 0); return strict && l.some((x) => x.pre) && l.some((x) => !x.pre) ? l.filter((x) => !x.pre) : l; };
  const a = main(A);
  const b = main(B);
  if (!a.length || !b.length) return null;
  const basis = (x) => (x.vat === 'incl' || x.kind === 'grand' ? 'incl' : x.vat === 'excl' || x.kind === 'subtotal' ? 'excl' : null);
  const k = 1 + rate / 100;
  for (const want of [(x, y) => basis(x) && basis(x) === basis(y), (x, y) => !basis(x) || !basis(y)]) for (const x of a) for (const y of b) if (want(x, y) && eq(x, y)) return { match: true, a: x, b: y };
  // Exactly the tax between the two, and at least one of them says on which side of the tax it stands.
  for (const x of a) for (const y of b) {
    if ((basis(x) === 'excl' ? basis(y) !== 'excl' : !basis(x) && basis(y) === 'incl') && near(x.value * k, y.value, 0.011)) return { match: true, a: x, b: y, vat: 'b' };
    if ((basis(y) === 'excl' ? basis(x) !== 'excl' : !basis(y) && basis(x) === 'incl') && near(y.value * k, x.value, 0.011)) return { match: true, a: x, b: y, vat: 'a' };
  }
  const pick = (p) => { for (const x of a) for (const y of b) if (p(x, y)) return { x, y }; return null; };
  const strong = (x) => x.exact || x.strong;
  const byVat = pick((x, y) => near(x.value * k, y.value, 0.011) || near(y.value * k, x.value, 0.011));
  if (byVat) return { match: false, vatOnly: true, a: byVat.x, b: byVat.y };
  const p = pick((x, y) => basis(x) && basis(x) === basis(y) && x.exact && y.exact) ?? pick((x, y) => basis(x) && basis(x) === basis(y) && strong(x) && strong(y))
    ?? pick((x, y) => !basis(x) && !basis(y) && x.exact && y.exact) ?? pick((x, y) => (!basis(x) || !basis(y)) && x.exact && y.exact) ?? pick(() => true);
  const surely = (t) => t.exact || t.said;
  const clear = surely(p.x) && surely(p.y) && (basis(p.x) === basis(p.y) || !basis(p.x) || !basis(p.y));
  return { match: false, a: p.x, b: p.y, clear };
}

const isPart = (doc) => {
  const t = [titleText(doc), ...doc.sections.flatMap((s) => s.lines.map((l) => l.desc)), ...doc.facts.filter((f) => f.type === 'percent' && f.role && f.role !== 'vat').map((f) => passageOf(doc, f.at)?.text ?? '')].join(' ');
  return STAGE.test(low(t));
};
// A bill for the advance, and not a later bill that takes the paid advance off.
const forAdvance = (doc) => { const t = low([doc.file, ...doc.passages.map((g) => g.text)].join('\n')); return /\badvance\b|down payment|prepayment|دفعه مقدمه|الدفعه المقدمه/.test(t) && !/\b(?:less|minus|deduct\w*|balance|remaining|final|second|third|already|paid)\b|المتبقي|الرصيد|النهاييه|الثانيه|خصم|ناقص|بعد خصم/.test(t); };
const titleText = (doc) => doc.passages.slice(0, 6).map((g) => g.text).join(' ');

// "with VAT" is said when one total has the tax inside and the other has not.
const vatBasis = (t) => (t.vat === 'incl' || t.kind === 'grand' ? 'incl' : t.vat === 'excl' || t.kind === 'subtotal' ? 'excl' : null);
const vatWord = (t, other) => (vatBasis(t) && vatBasis(other) && vatBasis(t) !== vatBasis(other) ? (vatBasis(t) === 'incl' ? ' with VAT' : ' without VAT') : '');

// "AED 18,500 per month" against an invoice for three months, or a discount that the order itself gives.
function carried(docA, A, docB, B, rate) {
  const k = 1 + rate / 100;
  const fits = (v) => B.find((t) => near(v, t.value, 0.02) || near(v * k, t.value, 0.02));
  const rent = docA.facts.filter((f) => f.type === 'money' && f.per in AGAIN && f.value > 0);
  // Only for a bill, and only when the contract has no lower total of its own.
  if (docB.type === 'invoice') for (const f of rent) {
    const t = B.filter((x) => !A.length || x.value < Math.max(...A.map((a) => a.value))).find((x) => [x.value, x.value / k].some((v) => { const n = v / f.value; return n > 0.999 && n < 60.01 && Math.abs(n - Math.round(n)) * f.value < 0.02; }));
    if (!t) continue;
    const n = [t.value, t.value / k].map((v) => v / f.value).find((x) => Math.abs(x - Math.round(x)) * f.value < 0.02);
    const tax = near(f.value * Math.round(n), t.value, 0.02) ? '' : ` + ${rate}% VAT`;
    return { f, t, title: `The ${titleOf(docB)} is for ${plural(Math.round(n), f.per)} of the ${AGAIN[f.per]} price`, calc: `${sayNumber(f.value, 2)} x ${Math.round(n)}${tax} = ${sayNumber(t.value, 2)}` };
  }
  const cuts = (d) => [...d.facts.filter((x) => x.role === 'discount' && ['percent', 'money'].includes(x.type) && !x.limit),
    ...d.sections.flatMap((s) => s.sums.filter((x) => x.kind === 'discount' && x.value).map((x) => ({ type: 'money', value: Math.abs(x.value), at: x.at, s: 0, e: null })))];
  // "Less 2% discount agreed by phone" in the order: the order is lower than the quotation by this discount.
  // When both papers name a discount, the two discounts must fit: that is the next step.
  for (const [own, X, other, Y] of [[docA, A, docB, B], [docB, B, docA, A]]) if (!cuts(other).length) for (const f of cuts(own)) for (const y of Y) {
    const v = f.type === 'percent' ? round2(y.value * (1 - f.value / 100)) : round2(y.value - f.value);
    const t = v > 0 && v < y.value && X.find((x) => near(v, x.value, 0.02) && !(x.vat && y.vat && x.vat !== y.vat));
    if (t) return { f, a: own === docA ? t : y, t: own === docA ? y : t, own, title: `The ${titleOf(own)} is the price of the ${titleOf(other)} after the discount`, calc: `${sayNumber(y.value, 2)} - ${f.type === 'percent' ? sayPct(f.value) : sayNumber(f.value, 2)} = ${sayNumber(v, 2)}` };
  }
  for (const f of cuts(docA)) for (const a of A) {
    const v = f.type === 'percent' ? round2(a.value * (1 - f.value / 100)) : round2(a.value - f.value);
    const t = v > 0 && fits(v);
    if (t) return { f, a, t, title: `The ${titleOf(docB)} is the price after the discount in the ${titleOf(docA)}`, calc: `${sayNumber(a.value, 2)} - ${f.type === 'percent' ? sayPct(f.value) : sayNumber(f.value, 2)} = ${sayNumber(v, 2)}` };
  }
  return null;
}

// "AED 45 per hour", "الاجر الشهري عن كل عامل 3,700": a price for one unit in the text, and a column "Rate per hour" in the bill.
const ONE_AR = /(?:سعر|اجره|اجر|تكلفه|ثمن|رسوم)\s+(?:[\u0621-\u064A]{3,}\s+)?(?:ال)?([\u0621-\u064A]{3,})\s+(?:ال)?واحده?(?!\p{L})/u;
const ONE_OF = /(?:\bone\b|\bper\b|\bfor (?:each|every|one)\b|\beach\b|\bevery\b|\bfor an?\b|عن كل|لكل|عن)\s+(?:ال)?([a-z]{3,}|[\u0621-\u064A]{3,})/;
// "A parcel to another country costs AED 60"
const ONE_THE = /(?<!\p{L})(?:سعر|ثمن|اجره|تكلفه) ال(?!اجمالي|كلي|شراء|عرض|عقد|بيع|فاتوره|سوق|اعمال|خدمات|خدمه|مشروع|توريد|كميه|بضاعه|اصناف|صيانه|تنظيف|نقل|تركيب|حراسه|ايجار|اشتراك|توصيل|شحن|تدريب|استيجار|عمل|تنفيذ)([\u0621-\u064A]{3,})\s*(?:هو|هي|:)?\s*$/u; // "سعر النسخة 14.50"
const ONE_FOR = /^\s*(?:[\u0621-\u064A]+\s+)?(?:لل|ل)([\u0621-\u064A]{3,})\s+(?:ال)?واحده?(?!\p{L})/u; // "650 درهما للمصعد الواحد"
// "40 درهما للصفحة"
const ONE_FOR2 = /^\s*(?:[\u0621-\u064A]+\s+)?لل(صفحه|نسخه|قطعه|كلمه|زياره|رحله|ساعه|شخص|فرد|ضيف|طالب|متدرب|مشارك|عامل|حارس|وجبه|لتر|كيلو|كجم|طن|متر|كيلومتر|كم|وحده|عبوه|كرتون|كرتونه|صندوق|كيس|علبه|زجاجه|ليله|غرفه|سياره|شاحنه|حافله|حصه|درس|جلسه|محاضره|شجره|شتله|بطاقه|طرد|كرسي|طاوله|حلقه|لوحه|باقه)(?!\p{L})/u;
const ONE_COSTS = /^\s*(?:and |but )?(?:an?|one|each|every)\s+(?:[a-z-]+\s+){0,2}?([a-z]{3,})\s+(?:(?:inside|outside|within|to|from|in|of|for|with|on|at|by|under|over|up)\s+[^.;]*?)?(?:costs?|will cost)\s*(?:[a-z]{3}\s*)?$/;
const HEADS = /^(?:person|people|participant|guest|attendee|delegate|visitor|student|trainee|employee|شخص|اشخاص|مشارك|مشاركين|ضيف|ضيوف|طالب|طلاب|متدرب|متدربين|موظف|موظفين)$/;
const NOT_UNIT = /^(?:month|year|annum|week|quarter|cent|invoice|contract|order|شهر|سنه|اسبوع|عام|كل|عقد|فاتوره|the|one|other)s?$/;
// "200 for each trainee for the books, that is 5,000 ... the contract is then 80,000", and 80,000 is the total of the contract: the price of a part, not another price
export function partPrice(deal, d, mine, theirs) {
  const whole = [...new Set(totalsOf(deal).filter((t) => t.kind !== 'old').map((t) => t.value))];
  const n = whole.map((v) => v / mine).find((v) => v > 1 && Math.abs(v - Math.round(v)) < 1e-6);
  const has = (v) => d.facts.some((f) => f.type === 'money' && Math.abs(f.value - v) < 0.011);
  return !!n && whole.some(has) && !whole.some((v) => Math.abs(v - theirs * n) < 0.011) && has(theirs * n);
}
export function ratesIn(doc) {
  const out = [];
  for (const f of doc.facts) {
    if (f.type !== 'money' || f.inGrid || f.limit || f.tier || f.role === 'discount' || !(f.value > 0)) continue;
    const g = passageOf(doc, f.at);
    // "credits AED 15 for each empty tub", "a discount of AED 15 for each": money that comes back
    if (/\b(?:credits?|credited|refunds?|refunded|gives? back|pays? back|discount|rebate|reduction)\b[^.;]{0,40}$|(?:خصم|حسم|تخفيض|(?:ت|ي)?(?:رد|عيد|سترد))\S*[^.;؛]{0,40}$/u.test(low(g.text.slice(Math.max(0, f.s - 60), f.s)))) continue;
    // "AED 38 per student per year = AED 34,200": the second sum is the result
    const before = /=\s*(?:[a-z]{3}\s*)?$/.test(low(g.text.slice(Math.max(0, f.s - 8), f.s))) ? '' : low(g.text.slice(Math.max(0, f.s - 60), f.s)).split(/[.;:,،\n]\s|\d/).pop();
    const after = low(g.text.slice(f.e, f.e + 40)).split(/[.;,،\n]|\d/)[0];
    // "insured up to AED 250,000 for each trip", "a fine of AED 50 for each day": not a price
    if (/up to|at most|maximum|not more than|insur|\bcover(?:age)?\s*(?:is\s*|of\s*)?:?\s*(?:[a-z]{3}\s*)?$|damage|penalt|\bfine\b|\bdelay|تامين|تغطيه|غرامه|كحد اقصي/.test(low(g.text.slice(Math.max(0, f.s - 70), f.s)).split(/[.;](?=\s)/).pop())) continue;
    // "Each extra hour costs AED 3,000", "extra hour AED 3,000", "food for 36 guests at AED 185 each"
    const x1 = /(?:^|\s)(?:extra|additional)\s+(hour|day|week|night|guest|person|page|trip|visit|kilomet(?:re|er)|km)\s*(?:costs?|is|at|:|for)?\s*(?:[a-z]{3}\s*)?$/.exec(before);
    if (x1) { out.push({ f, unit: `extra ${x1[1]}` }); continue; }
    const x2 = /^\s*each(?!\s+\p{L})/u.test(low(g.text.slice(f.e, f.e + 12))) ? /(?:^|\s)\d[\d,]*\s+((?:[a-z-]+\s+){0,2}?)([a-z]{3,}s|people|children)\s+(?:at|for|x)\s*(?:[a-z]{3}\s*)?$/.exec(low(g.text.slice(Math.max(0, f.s - 60), f.s))) : null;
    if (x2 && !NOT_UNIT.test(x2[2])) { out.push({ f, unit: x2[2].replace(/(?<![siu])s$/, '') }); continue; }
    const m = ONE_FOR.exec(after) ?? ONE_FOR2.exec(after) ?? ONE_OF.exec(after) ?? ONE_OF.exec(before) ?? ONE_AR.exec(before) ?? ONE_THE.exec(before) ?? ONE_COSTS.exec(before);
    if (!m) continue;
    // "for each teaching hour", "per printed page": the second word is the thing that is counted.
    const next = /[a-z]/.test(m[1]) ? /^(?:teaching|working|training|lecture|flight|machine|labou?r|office|school|standard|printed|written|translated|calendar|business|full|single|metric|square|cubic|cleaning|site)$/.test(m[1]) && /^\s+([a-z]{3,})/.exec(m.input.slice(m.index + m[0].length))?.[1] : null;
    const unit = next || m[1];
    if (!NOT_UNIT.test(unit)) out.push({ f, unit: unit.replace(/(?<![siu])s$/, '') });
  }
  return out;
}
// "A parcel in the country costs AED 29, a parcel abroad AED 60. Express costs 30% extra": each row must have one of these prices.
function manyRates(docA, docB, s, R, over) {
  const units = new Set(R.map((r) => r.unit));
  if (units.size !== 1 || R.length > 6) return null;
  const unit = [...units][0];
  const named = (l) => fold(l.desc ?? '').split(' ').some((w) => { const b = w.replace(/^ال(?=\p{L}{3})/u, ''); return [b, b.replace(/s$/, ''), b.replace(/es$/, '')].includes(unit); });
  const lines = s.lines.filter((l) => l.price && !l.cancelled && (R.some(over) || named(l)));
  if (!lines.length) return null;
  const vals = [...new Map(R.map((r) => [r.f.value, r.f])).values()];
  const more = (l) => { for (const f of vals) { const h = moreFor(docA, f.value, l.price.value, l.desc ?? '', unit); if (h) return { f, h }; } return null; };
  const rows = lines.map((l) => ({ l, f: vals.find((f) => same(f.value, l.price.value)), x: null })).map((r) => (r.f ? r : { ...r, x: more(r.l) }));
  // Rows that have prices of their own in the contract, for other things, are not judged.
  const bad = rows.find((r) => !r.f && !r.x && !docA.facts.some((f) => f.type === 'money' && same(f.value, r.l.price.value)));
  const c = cur(vals[0], lines[0].price);
  const E = (l) => evidence(docB, l.price.at, 0, null, { value: l.price.value });
  const base = { key: `price:${docA.file}|${docB.file}:rate:${unit}`, kind: 'price', data: { a: docA.file, b: docB.file } };
  const word = /[a-z]/.test(unit) ? unit : 'unit';
  if (bad) return { ...base, status: S.disagrees, title: `"${short(bad.l.desc ?? '', 50)}" costs ${sayMoney(bad.l.price.value, c)} in the ${titleOf(docB)}. The ${titleOf(docA)} does not give this price for one ${word}`, detail: `The prices in the ${titleOf(docA)} are ${list(vals.map((f) => sayMoney(f.value, c)))}.`, evidence: [E(bad.l), ...vals.slice(0, 3).map((f) => ev(docA, f, { value: f.value }))] };
  const up = rows.find((r) => r.x);
  if (up) return { ...base, status: S.explained, title: `The prices for one ${word} are those of the ${titleOf(docA)}. "${short(up.l.desc ?? '', 40)}" costs ${sayPct(up.x.h.v.value)} more, as the ${titleOf(docA)} says`, detail: `Explained by "${docA.file}".`, calc: `${sayNumber(up.x.f.value, 2)} + ${sayPct(up.x.h.v.value)} = ${sayNumber(up.l.price.value, 2)}`, explainedBy: [docA.file], evidence: [ev(docA, up.x.f, { value: up.x.f.value }), evidence(docA, up.x.h.at, up.x.h.s + up.x.h.v.s, up.x.h.s + up.x.h.v.e), E(up.l)] };
  return { ...base, status: S.agrees, title: `The prices for one ${word} are the same in the ${titleOf(docA)} and the ${titleOf(docB)}`, detail: '', evidence: [ev(docA, rows[0].f, { value: rows[0].f.value }), E(rows[0].l)] };
}
function compareRates(docA, docB, amendments = []) {
  if (docB.type !== 'invoice' || itemsOf(docA).some((x) => x.price)) return null;
  // "One trip costs AED 3,400" and a bill with a row for each trip: "Trip | AED"
  for (const s of docB.sections.filter((x) => x.kind === 'items' && x.at.price < 0 && x.at.qty < 0 && x.at.amount >= 0 && x.at.desc >= 0)) {
    const head = fold(s.cols[s.at.desc]?.label ?? '').split(' ').map((w) => w.replace(/^ال(?=\p{L}{3})/u, '').replace(/(?<=[a-z]{2})ies$/, 'y').replace(/s$/, ''));
    const R = ratesIn(docA).filter((r) => head.includes(r.unit));
    if (new Set(R.map((r) => r.f.value)).size !== 1) continue;
    const { f, unit } = R[0];
    const L = s.lines.filter((l) => l.amount && !l.cancelled && !/\d\s*(?:\p{L}+\.?\s*)?[x×*]\s*\d/iu.test(l.desc ?? ''));
    const most = [...new Set(L.map((l) => l.amount.value))].map((v) => ({ v, l: L.filter((l) => l.amount.value === v) })).sort((a, b) => b.l.length - a.l.length)[0];
    if (!most || L.length < 2 || most.l.length <= L.length / 2) continue;
    const c = cur(f, most.l[0].amount);
    const base = { key: `price:${docA.file}|${docB.file}:rate:${unit}`, kind: 'price', evidence: [ev(docA, f, { value: f.value }), evidence(docB, most.l[0].amount.at, 0, null, { value: most.v })], data: { a: docA.file, b: docB.file } };
    if (same(most.v, f.value)) return { ...base, status: S.agrees, title: `The price for one ${/[a-z]/.test(unit) ? unit : 'unit'} is the same in the ${titleOf(docA)} and the ${titleOf(docB)}`, detail: '' };
    return { ...base, status: S.disagrees, title: `The price for one ${/[a-z]/.test(unit) ? unit : `unit (${unit})`} is ${sayMoney(f.value, c)} in the ${titleOf(docA)} and ${sayMoney(most.v, c)} in the ${titleOf(docB)}`, detail: 'The two prices must be the same.', calc: `${sayNumber(most.v, 2)} - ${sayNumber(f.value, 2)} = ${sayNumber(round2(most.v - f.value), 2)}`, data: { a: docA.file, b: docB.file, item: unit, pa: f.value, pb: most.v, effect: round2((most.v - f.value) * most.l.length) } };
  }
  for (const s of docB.sections.filter((x) => x.kind === 'items' && x.at.price >= 0)) {
    // "Pages | Rate": the unit stands over the quantity.
    const head = fold(`${s.cols[s.at.price].label} ${s.at.qty >= 0 ? s.cols[s.at.qty].label ?? '' : ''}`).split(' ').map((w) => w.replace(/^ال(?=\p{L}{3})/u, '').replace(/(?<=[a-z]{2})ies$/, 'y').replace(/s$/, ''));
    // "The price of one lunch" and a row "Lunches" under "Price per meal". An hour and a day are other units.
    const goods = new Set(s.lines.filter((l) => l.price && !l.cancelled).flatMap((l) => fold(l.desc ?? '').split(' ').flatMap((w) => { const b = w.replace(/^ال(?=\p{L}{3})/u, ''); return [b, b.replace(/s$/, ''), b.replace(/es$/, '')]; })));
    const timed = head.some((w) => /^(?:hour|day|week|month|year|night|km|kg|m2|hourly|daily|weekly|monthly|ساعه|يوم|شهر|اسبوع|سنه)$/.test(w));
    const all = ratesIn(docA);
    // "for one participant" and a column "Persons": the same people
    const over = (r) => head.includes(r.unit) || (HEADS.test(r.unit) && head.some((w) => HEADS.test(w)));
    const R = all.some(over) ? all.filter(over) : timed ? [] : all.filter((r) => goods.has(r.unit));
    if (new Set(R.map((r) => r.f.value)).size > 1 && !amendments.length) { const x = manyRates(docA, docB, s, R, over); if (x) return x; }
    if (new Set(R.map((r) => r.f.value)).size !== 1) continue;
    // "AED 6 for one window": only the row "Windows", not the row "Cleaning, May"
    const named = (l) => fold(l.desc ?? '').split(' ').some((w) => { const b = w.replace(/^ال(?=\p{L}{3})/u, ''); return R.some((r) => [b, b.replace(/s$/, ''), b.replace(/es$/, '')].includes(r.unit)); });
    const lines = s.lines.filter((l) => l.price && !l.cancelled && (R.some(over) || named(l)));
    if (!lines.length) continue;
    const { f: f0, unit } = R[0];
    // "From 1 April the price is AED 48 per page" in an amendment: the bill after this day has the new price.
    const day = docB.issued?.iso ?? null;
    const later = amendments.flatMap((d) => ratesIn(d).filter((r) => r.unit === unit && !same(r.f.value, f0.value)).map((r) => ({ d, f: r.f, from: d.facts.find((x) => x.type === 'date' && x.role === 'start' && x.at === r.f.at)?.iso ?? d.issued?.iso ?? null }))).filter((x) => !(day && x.from && x.from > day)).sort((x, y) => (x.from ?? '').localeCompare(y.from ?? '')).pop();
    const f = later?.f ?? f0;
    const from = later?.d ?? docA;
    const extra = lines.filter((l) => !same(l.price.value, f.value)).map((l) => ({ l, h: moreFor(from, f.value, l.price.value, l.desc ?? '', unit) })).filter((x) => x.h);
    const bad = lines.find((l) => !same(l.price.value, f.value) && !extra.some((x) => x.l === l));
    const c = cur(f, lines[0].price);
    const l = bad ?? lines[0];
    const e = [...(later ? [ev(docA, f0, { value: f0.value })] : []), ev(from, f, { value: f.value }), evidence(docB, l.price.at, 0, null, { value: l.price.value })];
    const base = { key: `price:${docA.file}|${docB.file}:rate:${unit}`, kind: 'price', evidence: e };
    if (!bad && extra.length) return { ...base, status: S.explained, title: `The price for one ${/[a-z]/.test(unit) ? unit : 'unit'} is ${sayMoney(f.value, c)}. "${short(extra[0].l.desc ?? '', 40)}" costs ${sayPct(extra[0].h.v.value)} more, as the ${titleOf(from)} says`, detail: `Explained by "${from.file}".`, calc: `${sayNumber(f.value, 2)} + ${sayPct(extra[0].h.v.value)} = ${sayNumber(extra[0].l.price.value, 2)}`, explainedBy: [from.file], evidence: [ev(from, f, { value: f.value }), evidence(from, extra[0].h.at, extra[0].h.s + extra[0].h.v.s, extra[0].h.s + extra[0].h.v.e), evidence(docB, extra[0].l.price.at, 0, null, { value: extra[0].l.price.value })], data: { a: docA.file, b: docB.file } };
    if (!bad && later) return { ...base, status: S.explained, title: `The price for one ${/[a-z]/.test(unit) ? unit : 'unit'} is ${sayMoney(f.value, c)}, as the ${titleOf(from)} says`, detail: `Explained by "${from.file}".`, explainedBy: [from.file], data: { a: docA.file, b: docB.file } };
    if (!bad) return { ...base, status: S.agrees, title: `The price for one ${/[a-z]/.test(unit) ? unit : 'unit'} is the same in the ${titleOf(docA)} and the ${titleOf(docB)}`, detail: '', data: { a: docA.file, b: docB.file } };
    const units = round2(lines.reduce((x, y) => x + (same(y.price.value, f.value) ? 0 : (y.qty?.value ?? 1) * (y.price.value - f.value)), 0));
    return { ...base, status: S.disagrees, title: `The price for one ${/[a-z]/.test(unit) ? unit : `unit (${unit})`} is ${sayMoney(f.value, c)} in the ${titleOf(from)} and ${sayMoney(bad.price.value, c)} in the ${titleOf(docB)}`, detail: 'The two prices must be the same.', calc: `${sayNumber(bad.price.value, 2)} - ${sayNumber(f.value, 2)} = ${sayNumber(round2(bad.price.value - f.value), 2)}`, data: { a: docA.file, b: docB.file, item: unit, pa: f.value, pb: bad.price.value, effect: units } };
  }
  return null;
}

// A price that comes again: for a month, a quarter or a week
const AGAIN = { month: 'monthly', quarter: 'quarterly', week: 'weekly' };

// "From 1 May the monthly fee is AED 8,100 instead of AED 7,500": the bill after this day must use the new price.
function newMonthly(docA, docB, amendments) {
  const old = docA.facts.find((f) => f.type === 'money' && f.per in AGAIN && f.value > 0 && !f.limit);
  const T = totalsOf(docB);
  if (!old || !T.length || docB.type !== 'invoice') return null;
  const k = 1 + (vatRate(docA) ?? vatRate(docB) ?? 5) / 100;
  const times = (v) => { for (const t of T) for (const x of [t.value, t.value / k, t.value * k]) { const n = Math.round(x / v); if (n >= 1 && n <= 60 && Math.abs(x / v - n) * v < 0.02) return { t, n }; } return null; };
  const steps = [];
  for (const d of amendments) for (const f of d.facts) {
    if (f.type !== 'money' || same(f.value, old.value) || (f.per && f.per !== old.per) || !(f.per in AGAIN || (['new_total', 'unit_price'].includes(f.role) && d.facts.some((x) => x.at === f.at && x.type === 'money' && same(x.value, old.value))))) continue;
    const g = passageOf(d, f.at);
    if (/\b(?:instead of|from|not|was)\s*$|بدلا من\s*$/.test(low(g.text.slice(0, f.s)))) continue;
    const from = d.facts.find((x) => x.type === 'date' && x.role === 'start' && x.at === f.at)?.iso ?? d.issued?.iso ?? null;
    steps.push({ d, f, from });
  }
  const day = docB.issued?.iso ?? null;
  const valid = steps.filter((x) => !(day && x.from && x.from > day)).sort((x, y) => (x.from ?? '').localeCompare(y.from ?? '')).pop();
  if (!valid) return null;
  const { d, f } = valid;
  const base = { key: `total:${docA.file}|${docB.file}`, kind: 'total' };
  const c = cur(f, T[0]);
  const hit = times(f.value);
  const e = (t) => [ev(docA, old, { value: old.value }), ev(d, f, { value: f.value }), ev(docB, t, { value: t.value })];
  if (hit) return { result: `The amendment changes the ${AGAIN[old.per]} price to ${sayMoney(f.value, c)}. The ${titleOf(docB)} uses it.`, agree: true, findings: [{ ...base, status: S.explained, title: `The ${titleOf(docB)} is for ${plural(hit.n, old.per)} of the new ${AGAIN[old.per]} price`, detail: `Explained by "${d.file}".`, calc: `${sayNumber(f.value, 2)} x ${hit.n}${near(f.value * hit.n, hit.t.value, 0.02) ? '' : ` + VAT`} = ${sayNumber(hit.t.value, 2)}`, explainedBy: [d.file], evidence: e(hit.t), data: { a: docA.file, b: docB.file, va: hit.t.value, vb: hit.t.value } }] };
  const was = times(old.value);
  // Surely the same price only when the amendment names the old one, or the contract has one monthly price of this size.
  const named = d.facts.some((x) => x.type === 'money' && same(x.value, old.value));
  const single = new Set(docA.facts.filter((x) => x.type === 'money' && x.per in AGAIN).map((x) => x.value)).size === 1 && f.value > old.value / 2 && f.value < old.value * 2;
  if (!was || !valid.from || !day || !(named || single)) return null;
  return { result: `The ${titleOf(docB)} uses the old ${AGAIN[old.per]} price.`, findings: [{ ...base, status: S.disagrees, title: `The ${titleOf(docB)} uses the old ${AGAIN[old.per]} price of ${sayMoney(old.value, c)}. The amendment says ${sayMoney(f.value, c)}`, detail: `The new price stands in "${d.file}".`, calc: null, evidence: e(was.t), data: { a: docA.file, b: docB.file, va: round2(f.value * was.n), vb: was.t.value, currency: c, month: true } }] };
}

// The contract has a price for the whole term and a price for one month. The bill is for some months.
const MONTH_NAME = /\b(?:january|february|march|april|may|june|july|august|september|october|november|december)\b(?! \d{1,2}(?:,|th|st|nd|rd))(?<!\d (?:[a-z]+))|(?:شهر|عن) (?:يناير|فبراير|مارس|ابريل|مايو|يونيو|يوليو|اغسطس|سبتمبر|اكتوبر|نوفمبر|ديسمبر|جانفي|شباط|فيفري|اذار|نيسان|افريل|ايار|ماي|يونيه|حزيران|جوان|يوليه|تموز|جويليه|اوت|ايلول)/;
// One row is the price for the quarter. The others have a price in the contract, or their goods stand in a price list, which has its own check.
function withRows(docA, docB, m, T, k, key, lists) {
  const rows = docB.sections.filter((s) => s.kind === 'items').flatMap((s) => s.lines).filter((l) => l.amount && !l.cancelled && !l.optional);
  // "April, May and June, per month | 3 | 2,600 | 7,800"
  const times = (l) => (same(l.amount.value, m.value) ? 1 : l.price && same(l.price.value, m.value) && Number.isInteger(l.qty?.value) && near(l.amount.value, l.qty.value * m.value) ? l.qty.value : 0);
  const main = rows.filter((l) => times(l) > 0);
  if (main.length !== 1 || rows.length < 2) return null;
  const own = main[0].amount.value;
  const listed = lists.flatMap((d) => itemsOf(d)).map((x) => fold(x.desc));
  const papers = lists.filter((d) => d.type !== 'price_schedule');
  const priced = (l) => [docA, ...papers].some((d) => d.facts.some((f) => f.type === 'money' && f !== m && !f.inGrid && (d === docA || !f.limit) && [l.price?.value, l.amount.value].some((v) => typeof v === 'number' && same(Math.abs(v), f.value))));
  const rest = rows.filter((l) => l !== main[0]);
  if (!rest.every((l) => priced(l) || listed.includes(fold(l.desc ?? '')))) return null;
  const sum = round2(rows.reduce((a, l) => a + l.amount.value, 0));
  if (!T.some((t) => [1, k].some((v) => near(sum * v, t.value, 0.03)))) return null;
  return { result: `The invoice has the ${AGAIN[m.per]} price and ${plural(rest.length, 'more row')}.`, agree: true, data: { a: docA.file, b: docB.file }, findings: [{ key, kind: 'total', status: S.agrees, title: `The ${titleOf(docB)} has the ${AGAIN[m.per]} price, and ${plural(rest.length, 'more row')} with a price of the contract or of another paper`, detail: '', calc: `${times(main[0]) > 1 ? `${sayNumber(times(main[0]))} x ${sayNumber(m.value, 2)}` : sayNumber(own, 2)} + ${sayNumber(round2(sum - own), 2)} = ${sayNumber(sum, 2)}`, evidence: [ev(docA, m, { value: m.value }), evidence(docB, main[0].amount.at, 0, null, { value: m.value })], data: { a: docA.file, b: docB.file } }] };
}
function withExtras(docA, docB, m, T, k, key, data) {
  // "Extra km: 250 km x 0.40 | 100.00": a row with a price of the contract on top of the monthly price
  const rows = docB.sections.filter((s) => s.kind === 'items').flatMap((s) => s.lines).filter((l) => l.amount && !l.cancelled && !l.optional);
  const paid = (l) => { const x = /(\d[\d,]*(?:\.\d+)?)\s*(?:\p{L}+\.?\s*)?[x×*]\s*(?:[a-z]{3}\s*)?(\d[\d,]*(?:\.\d+)?)/iu.exec(normal(l.desc ?? '').n); const [q, p] = x ? [Number(x[1].replace(/,/g, '')), Number(x[2].replace(/,/g, ''))] : [l.qty?.value, l.price?.value]; const hit = q && p ? [p, q].find((v) => near(q * p, l.amount.value, 0.02) && docA.facts.some((f) => f.type === 'money' && f !== m && !f.limit && same(f.value, v))) : null; return hit ? docA.facts.find((f) => f.type === 'money' && f !== m && same(f.value, hit)) : null; };
  const more = rows.map((l) => ({ l, f: paid(l) })).filter((x) => x.f);
  const plain = round2(rows.filter((l) => !more.some((x) => x.l === l)).reduce((a, l) => a + l.amount.value, 0));
  const n1 = Math.round(plain / m.value);
  if (more.length && n1 >= 1 && near(plain, n1 * m.value, 0.02) && T.some((t) => [1, k].some((v) => near(round2(rows.reduce((a, l) => a + l.amount.value, 0)) * v, t.value, 0.03)))) {
    return { result: 'The invoice has the monthly price and extra work at the price of the contract.', agree: true, data, findings: [{ key, kind: 'total', status: S.agrees, title: `The ${titleOf(docB)} is for ${plural(n1, 'month')} at the monthly price, and ${plural(more.length, 'extra row')} at a price of the contract`, detail: '', calc: `${sayNumber(plain, 2)} + ${more.map((x) => sayNumber(x.l.amount.value, 2)).join(' + ')} = ${sayNumber(round2(plain + more.reduce((a, x) => a + x.l.amount.value, 0)), 2)}`, evidence: [ev(docA, m, { value: m.value }), ev(docA, more[0].f, { value: more[0].f.value }), evidence(docB, more[0].l.amount.at)], data: { a: docA.file, b: docB.file } }] };
  }
  // The extra rows are right, and the one row that is left is not the monthly price.
  const left = rows.filter((l) => !more.some((x) => x.l === l));
  if (more.length && left.length === 1 && (/month|شهر/.test(low(left[0].desc ?? '')) || MONTH_NAME.test(low(left[0].desc ?? ''))) && plain > m.value * 0.5 && plain < m.value * 2 && !near(plain, m.value, 0.02) && !near(plain, m.value * k, 0.02)) {
    const c = cur(m, left[0].amount);
    return { result: 'The invoice has another monthly price than the contract.', data, findings: [{ key, kind: 'total', status: S.disagrees, title: `The price for one month is ${sayMoney(m.value, c)}, the ${titleOf(docB)} takes ${sayMoney(plain, c)}`, detail: '', calc: `${sayNumber(plain, 2)} - ${sayNumber(m.value, 2)} = ${sayNumber(round2(plain - m.value), 2)}`, evidence: [ev(docA, m, { value: m.value }), evidence(docB, left[0].amount.at, 0, null, { value: plain })], data: { a: docA.file, b: docB.file, va: m.value, vb: plain, currency: c, month: true } }] };
  }
  return null;
}

// "Invoiced in four quarterly parts of AED 25,700", "AED 9,000 each quarter": a bill for one part has this price, or two or three times this price.
const PART_ROW = /\bquarter(?:ly)?\b|\bq[1-4]\b|\binstal?lments?\b|\bparts?\b|\bstage\b|\btranche\b|\bpayment\b|(?:^|\s)(?:ال)?(?:ربع|قسط|دفعه|جزء)(?!\p{L})/u;
function equalParts(docA, docB, r, amendments) {
  if (r.agree || docB.type !== 'invoice' || !(r.data?.vb < r.data?.va) || r.findings.some((f) => f.status === S.disagrees)) return null;
  const M = [...new Map(docA.facts.filter((f) => f.type === 'money' && (f.equal || f.per === 'quarter') && f.value > 0 && !f.limit && !f.inGrid && !['penalty', 'guarantee', 'discount'].includes(f.role)).map((f) => [f.value, f])).values()];
  const T = totalsOf(docB);
  if (M.length !== 1 || !T.length) return null;
  const [m] = M;
  const k = 1 + (vatRate(docA) ?? vatRate(docB) ?? 5) / 100;
  const rows = docB.sections.filter((s) => s.kind === 'items').flatMap((s) => s.lines).filter((l) => l.amount && l.amount.value > 0 && !l.cancelled && !l.optional);
  const named = rows.filter((l) => PART_ROW.test(low(l.desc ?? '')));
  const row = named.length === 1 ? named[0].amount : rows.length === 1 && (/\bquarter|instal?lment|\bpart\b|ربع سن|قسط|دفعه/.test(low(titleText(docB))) || near(rows[0].amount.value / m.value, 1, 0.3)) ? rows[0].amount : null;
  if (!row) return null;
  const c = cur(m, row);
  const key = `total:${docA.file}|${docB.file}`;
  const n = [1, 2, 3, 4, 5, 6].find((i) => [1, k].some((v) => near(i * m.value * v, row.value, 0.02 * i)));
  const evidence = [ev(docA, m, { value: m.value }), ev(docB, row, { value: row.value })];
  if (n) {
    if (rows.length > 1) return null;
    return { result: `The invoice is for ${plural(n, 'part')} of the price, as the contract says.`, agree: true, data: r.data, findings: [{ key, kind: 'total', status: S.agrees, title: `The ${titleOf(docB)} is for ${plural(n, 'part')} of the price, as the ${titleOf(docA)} says`, detail: '', calc: n > 1 ? `${sayNumber(n)} x ${sayNumber(m.value, 2)} = ${sayNumber(round2(n * m.value), 2)}` : null, evidence, data: r.data }] };
  }
  // Another amount can be the advance or other work. An amount near the part, or with the same name, is the part.
  if (row.value > m.value * 2 || row.value < m.value / 2 || amendments.some((d) => d.facts.some((f) => f.type === 'money' && near(f.value, row.value, 0.02)))) return null;
  const data = { a: docA.file, b: docB.file, va: m.value, vb: row.value, currency: c, month: true };
  return { result: 'The invoice for one part has another amount than the contract.', data, findings: [{ key, kind: 'total', status: S.disagrees, title: `One part of the price is ${sayMoney(m.value, c)}, the ${titleOf(docB)} says ${sayMoney(row.value, c)}`, detail: `The ${titleOf(docA)} gives the amount of each part.`, calc: `${sayNumber(row.value, 2)} - ${sayNumber(m.value, 2)} = ${sayNumber(round2(row.value - m.value), 2)}`, evidence, data }] };
}

function months(docA, docB, r) {
  if (!r.lower || docB.type !== 'invoice') return r;
  const M = [...new Map(docA.facts.filter((f) => f.type === 'money' && f.per === 'month' && f.value > 0 && !f.limit && !f.inGrid).map((f) => [f.value, f])).values()];
  const T = totalsOf(docB);
  if (M.length !== 1 || !T.length) return r;
  const [m] = M;
  const k = 1 + (vatRate(docA) ?? vatRate(docB) ?? 5) / 100;
  const key = `total:${docA.file}|${docB.file}`;
  const c = cur(m, T[0]);
  for (const t of T) for (const v of [t.value, t.value / k, t.value * k]) {
    const n = Math.round(v / m.value);
    if (n < 1 || n > 60 || Math.abs(v / n - m.value) > 0.02) continue;
    return { result: `The invoice is for ${plural(n, 'month')} of the contract.`, agree: true, data: r.data, findings: [{ key, kind: 'total', status: S.agrees, title: `The ${titleOf(docB)} is for ${plural(n, 'month')} at the monthly price`, detail: '', calc: n > 1 ? `${sayNumber(n)} x ${sayNumber(m.value, 2)} = ${sayNumber(round2(n * m.value), 2)}` : null, evidence: [ev(docA, m, { value: m.value }), ev(docB, t, { value: t.value })], data: r.data }] };
  }
  const plus = withExtras(docA, docB, m, T, k, key, r.data);
  if (plus) return plus;
  // The rows of the bill name one month, and the bill has another amount.
  const said = new Set(docB.sections.filter((s) => s.kind === 'items').flatMap((s) => s.lines).map((l) => MONTH_NAME.exec(low(l.desc ?? ''))?.[0]).filter(Boolean));
  if (said.size !== 1) return r;
  const t = T.find((x) => x.kind !== 'grand') ?? T[0];
  const near1 = [m.value, m.value / k, m.value * k].sort((a, b) => Math.abs(a - t.value) - Math.abs(b - t.value))[0];
  const data = { a: docA.file, b: docB.file, va: round2(near1), vb: t.value, currency: c, month: true };
  return { result: 'The invoice for one month has another amount than the monthly price.', data, findings: [{ key, kind: 'total', status: S.disagrees, title: `The price for one month is ${sayMoney(m.value, c)}, the ${titleOf(docB)} for one month says ${sayMoney(t.value, c)}`, detail: '', calc: `${sayNumber(t.value, 2)} - ${sayNumber(round2(near1), 2)} = ${sayNumber(round2(t.value - near1), 2)}`, evidence: [ev(docA, m, { value: m.value }), ev(docB, t, { value: t.value })], data }] };
}

// "Attendance, April 2027" -> 2027-04-30
const MONTHS_ = MONTH_LISTS;
export function monthEnd(text) {
  const m = new RegExp(`(?<!\\p{L})(${MONTHS_.flat().map(monthPattern).join('|')})\\s+(20\\d\\d)(?!\\d)`, 'u').exec(low(text));
  if (!m) return null;
  const k = MONTHS_.findIndex((l) => l.includes(m[1].replace(/\s+/g, ' '))) + 1;
  return `${m[2]}-${String(k).padStart(2, '0')}-${daysIn(Number(m[2]), k)}`;
}
// The contract gives a yearly fee of AED 30,000 and AED 8,500 once, the quotation adds them up: AED 38,500.
function addedUp(docA, docB, r) {
  const bad = r.findings.find((f) => f.kind === 'total' && [S.disagrees, S.look].includes(f.status) && typeof f.data?.vb === 'number');
  if (!bad || docB.type === 'invoice') return r;
  const L = [...new Map(docA.facts.filter((f) => f.type === 'money' && !f.inGrid && !f.limit && !f.soft && f.value > 0 && ['total', 'contract_total', 'unit_price', null].includes(f.role)).map((f) => [f.value, f])).values()];
  const theirs = [...docB.facts.filter((f) => f.type === 'money').map((f) => f.value), ...itemsOf(docB).flatMap((x) => [x.amount?.value, x.price?.value])];
  const mine = L.filter((f) => theirs.some((v) => typeof v === 'number' && same(v, f.value)));
  if (mine.length < 2 || mine.length > 8) return r;
  for (let bits = 3; bits < 1 << mine.length; bits++) {
    const l = mine.filter((_, i) => bits & (1 << i));
    if (l.length < 2 || l.length > 4 || !l.some((f) => same(f.value, bad.data.va)) || !same(round2(l.reduce((x, f) => x + f.value, 0)), bad.data.vb)) continue;
    const calc = `${l.map((f) => sayNumber(f.value, 2)).join(' + ')} = ${sayNumber(bad.data.vb, 2)}`;
    return { ...r, higher: false, lower: false, agree: true, result: `The ${titleOf(docB)} adds up the amounts of the ${titleOf(docA)}.`, findings: r.findings.map((f) => (f === bad ? { ...f, status: S.agrees, soft: undefined, title: `The ${titleOf(docB)} adds up the amounts of the ${titleOf(docA)}: ${sayMoney(bad.data.vb, cur(l[0], l[1]))}`, detail: '', calc, evidence: [...l.map((x) => ev(docA, x, { value: x.value })), ...f.evidence.filter((e) => e.file === docB.file)] } : f)) };
  }
  return r;
}
// The invoice counts what the delivery note says was received, at the prices of the order: { short, calc, note }
function billedAsReceived(order, bill, notes, B) {
  const m = matchItems(itemsOf(order), itemsOf(bill));
  if (!m.pairs.length || m.onlyB.length || !m.pairs.every(([x, y]) => x.qty && y.qty && x.price && y.price && same(x.price.value, y.price.value) && y.qty.value <= x.qty.value)) return null;
  const goods = round2(m.pairs.reduce((a, [, y]) => a + y.qty.value * y.price.value, 0));
  const less = [...m.pairs.filter(([x, y]) => y.qty.value < x.qty.value).map(([x, y]) => ({ x, y, got: y.qty.value })), ...m.onlyA.filter((x) => !x.optional && x.qty && x.price).map((x) => ({ x, y: null, got: 0 }))];
  if (!less.length || !B.some((t) => near(t.value, goods, 0.02 * m.pairs.length))) return null;
  for (const n of notes) {
    const L = itemsOf(n, (l) => l.qtyDelivered ?? l.qty);
    const p = matchItems(m.pairs.map(([x]) => x).concat(m.onlyA), L).pairs;
    const at = less.map((l) => ({ ...l, note: p.find(([x]) => x === l.x)?.[1] ?? null }));
    if (!at.every((l) => l.note?.qty && l.note.qty.value === l.got)) continue;
    return { note: n, less: at, short: round2(at.reduce((a, l) => a + (l.x.qty.value - l.got) * l.x.price.value, 0)), calc: at.map((l) => `${sayNumber(l.x.qty.value - l.got)} x ${sayNumber(l.x.price.value, 2)}`).join(' + ') };
  }
  return null;
}
export function compareTotals(docA, docB, amendments = [], lists = [], notes = []) {
  const m = newMonthly(docA, docB, amendments);
  if (m) return m;
  const r = addedUp(docA, docB, wholeTotals(docA, docB, lists, notes));
  const x = compareRates(docA, docB, amendments);
  if (!x) return equalParts(docA, docB, r, amendments) ?? months(docA, docB, r);
  // The bill has the agreed price for one unit, and its total is lower: it is a bill for a part of the work.
  const less = r.lower || (docB.type === 'invoice' && r.findings.some((f) => f.kind === 'total' && f.status === S.look && f.data?.vb < f.data?.va * 0.95));
  if (x.status !== S.disagrees && less) return { ...r, lower: false, agree: true, result: 'The invoice is for a part of the work, at the agreed price.', findings: [x, ...r.findings.map((f) => (f.kind === 'total' && f.status === S.look ? { ...f, status: S.agrees, soft: undefined, title: `The ${titleOf(docB)} is for a part of the work, at the agreed price`, detail: '' } : f))] };
  // The price for one unit is the cause: "not a whole number of months" says nothing more.
  // A contract with a price for one unit has no total: there is nothing more to compare.
  const none = !totalsOf(docA).length;
  const rest = r.findings.filter((f) => !(x.status === S.disagrees && f.data?.month && f.status === S.look) && !(none && f.status === S.unchecked));
  return { ...r, result: x.status === S.disagrees ? `${x.title}.` : r.result, agree: r.agree && x.status === S.agrees, findings: [x, ...rest] };
}
// "The price of window cleaning is AED 620" in the contract, and a row "Window cleaning | 3 | 620.00" in the order: the price of one, not the price of the contract.
const ofOneRow = (doc, other) => {
  const rows = itemsOf(other).filter((x) => x.price && x.qty && x.qty.value !== 1 && !x.cancelled && x.desc);
  return (t) => {
    if (t.table || !rows.length) return false;
    const text = passageOf(doc, t.at)?.text ?? '';
    const w = bareWords(text.slice(Math.max(0, (t.s ?? 0) - 120), t.s ?? 0));
    return /(?:price|cost|fee|rate)s?\b|(?:^|\s)(?:ال)?(?:سعر|اجر|تكلفه|ثمن)/.test(low(text)) && rows.some((x) => near(x.price.value, t.value, 0.002) && (([d]) => d.length > 0 && d.every((y) => w.includes(y)))([bareWords(x.desc)]));
  };
};
function wholeTotals(docA, docB, lists = [], notes = []) {
  const A = totalsOf(docA).filter((t, _, l) => l.length !== 1 || !ofOneRow(docA, docB)(t));
  const B = totalsOf(docB);
  const key = `total:${docA.file}|${docB.file}`;
  const vat = vatRate(docA) ?? vatRate(docB) ?? 5;
  if (B.length && !(A.length && alignTotals(A, B, vat)?.match)) {
    const c = carried(docA, A, docB, B, vat);
    if (c) return { result: `${c.title}.`, agree: true, findings: [{ key, kind: 'total', status: S.agrees, title: c.title, detail: '', calc: c.calc, evidence: [ev(c.own ?? docA, c.f, { value: c.f.value }), ...(c.a ? [ev(docA, c.a, { value: c.a.value })] : []), ev(docB, c.t, { value: c.t.value })], data: { a: docA.file, b: docB.file, va: c.t.value, vb: c.t.value } }] };
  }
  if (A.length && !B.length || B.length && !A.length) {
    // No line says "total". The price can still stand in the table.
    const [has, no, docX, docY] = A.length ? [A, B, docA, docB] : [B, A, docB, docA];
    const cells = docY.tables.flatMap((t) => t.rows.flat().filter(Boolean)).map((id) => passageOf(docY, id)).filter((g) => g.text.length < 30);
    for (const t of has.filter((x) => x.value >= 100)) {
      const g = cells.find((c) => findValues(c.text, { cell: true }).some((v) => ['money', 'number'].includes(v.type) && near(v.value, t.value)));
      if (g) return { result: `The amount ${sayMoney(t.value, t.currency)} stands in both documents.`, agree: true, findings: [{ key, kind: 'total', status: S.agrees, title: `The total of the ${titleOf(docX)} stands in the ${titleOf(docY)}`, detail: `Both say ${sayMoney(t.value, t.currency)}.`, evidence: [ev(docX, t, { value: t.value }), evidence(docY, g.id, 0, null, { value: t.value })], data: { a: docA.file, b: docB.file, va: t.value, vb: t.value } }] };
    }
  }
  // The contract gives a price for a month, and the bill is not a number of months of it.
  const rent = !A.length && docB.type === 'invoice' ? docA.facts.find((f) => f.type === 'money' && f.per in AGAIN && f.value > 0 && !f.limit) : null;
  if (rent && B.length && !B.some((x) => x.value < rent.value)) {
    const k = 1 + vat / 100;
    const m = docB.facts.filter((f) => f.type === 'duration' && f.unit === rent.per && f.role !== 'payment_days' && f.role !== 'warranty').map((f) => f.value);
    const t = B.find((x) => x.kind !== 'grand') ?? B[0];
    const want = m.length === 1 ? round2(rent.value * m[0]) : null;
    if (want === null || !B.some((x) => near(x.value, want, 0.02) || near(x.value, want * k, 0.02))) {
      const plus = (rent.per === 'month' ? withExtras(docA, docB, rent, B, k, key, { a: docA.file, b: docB.file }) : null) ?? withRows(docA, docB, rent, B, k, key, lists);
      if (plus) return plus;
      const c = cur(rent, t);
      const data = { a: docA.file, b: docB.file, va: want ?? rent.value, vb: t.value, currency: c, month: true };
      return { result: `The invoice is not ${want ? plural(m[0], rent.per) : `a whole number of ${rent.per}s`} of the ${AGAIN[rent.per]} price.`, data, findings: [{ key, kind: 'total', status: want ? S.disagrees : S.look, title: want ? `${plural(m[0], rent.per)} of the ${AGAIN[rent.per]} price ${m[0] === 1 ? 'is' : 'are'} ${sayMoney(want, c)}, the invoice says ${sayMoney(t.value, c)}` : `The invoice says ${sayMoney(t.value, c)}, and the price for one ${rent.per} is ${sayMoney(rent.value, c)}`, detail: want ? '' : `The invoice is not a whole number of ${rent.per}s.`, calc: want ? `${sayNumber(rent.value, 2)} x ${m[0]} = ${sayNumber(want, 2)}` : `${sayNumber(t.value, 2)} / ${sayNumber(rent.value, 2)} = ${sayNumber(round2(t.value / rent.value), 2)}`, evidence: [ev(docA, rent, { value: rent.value }), ev(docB, t, { value: t.value })], data }] };
    }
  }
  if (!A.length || !B.length) {
    const no = [!A.length && titleOf(docA), !B.length && titleOf(docB)].filter(Boolean);
    return { result: `No total was found in the ${list(no)}.`, findings: [{ key, kind: 'total', status: S.unchecked, title: `The totals of the ${titleOf(docA)} and the ${titleOf(docB)} were not compared`, detail: `No total was found in the ${list(no)}.`, evidence: [], data: { a: docA.file, b: docB.file } }] };
  }
  const rate = vatRate(docA) ?? vatRate(docB) ?? 5;
  let r = alignTotals(A, B, rate);
  // One paper gives its price in two currencies: the one that both papers have is compared.
  if (r.a.currency && r.b.currency && r.a.currency !== r.b.currency) {
    const both1 = A.map((x) => x.currency).filter((x) => x && B.some((y) => y.currency === x));
    const only = (L) => L.filter((x) => x.currency === both1[0]);
    if (both1.length) r = alignTotals(only(A), only(B), rate) ?? r;
  }
  const c = cur(r.a, r.b);
  const both = [ev(docA, r.a, { value: r.a.value }), ev(docB, r.b, { value: r.b.value })];
  const data = { a: docA.file, b: docB.file, va: r.a.value, vb: r.b.value, currency: c, factA: r.a, factB: r.b, rate };
  if (r.a.currency && r.b.currency && r.a.currency !== r.b.currency) {
    return { result: 'The two totals are in different currencies.', findings: [{ key, kind: 'total', status: r.match ? S.disagrees : S.look, title: `The ${titleOf(docA)} is in ${r.a.currency}, the ${titleOf(docB)} is in ${r.b.currency}`, detail: 'Amounts in different currencies were not compared.', evidence: both, data }] };
  }
  if (r.match) {
    const calc = r.vat ? (r.vat === 'b' ? `${sayNumber(r.a.value, 2)} + ${rate}% VAT = ${sayNumber(r.b.value, 2)}` : `${sayNumber(r.b.value, 2)} + ${rate}% VAT = ${sayNumber(r.a.value, 2)}`) : null;
    return { result: `Both say ${sayMoney(r.a.value, c)}${r.vat ? ` (one of them with ${rate}% VAT)` : ''}.`, agree: true, data, findings: [{ key, kind: 'total', status: S.agrees, title: `The totals of the ${titleOf(docA)} and the ${titleOf(docB)} agree`, detail: r.vat ? 'One total is with VAT, the other is without VAT.' : `Both say ${sayMoney(r.a.value, c)}.`, calc, evidence: both, data }] };
  }
  // "Finished work, 49%", less the retention and less what was paid before: it is a part of the price.
  if (asksPayment(docB) && !asksPayment(docA) && docA.type !== 'invoice' && isProgress(docB) && r.b.value < r.a.value) return { result: `The ${titleOf(docB)} is for the finished work.`, agree: true, data, findings: [{ key, kind: 'total', status: S.unchecked, title: `The ${titleOf(docB)} of ${sayMoney(r.b.value, c)} is for a part of the price`, detail: `It is lower than the whole price of ${sayMoney(r.a.value, c)} in the ${titleOf(docA)}.`, evidence: both, data: { a: docA.file, b: docB.file } }] };
  if (asksPayment(docB) || asksPayment(docA)) {
    const [bill, ask, billDoc, askDoc] = asksPayment(docB) ? [r.a, r.b, docA, docB] : [r.b, r.a, docB, docA];
    // "First payment 30%: AED 5,400" stands in the deal
    const part = billDoc.facts.find((f) => f.type === 'money' && near(f.value, ask.value, 0.02)) ?? itemsOf(billDoc).map((x) => x.line?.amount).find((x) => x && near(x.value, ask.value, 0.02));
    const share = billDoc.facts.find((f) => f.type === 'percent' && ['prepayment', 'stage'].includes(f.role) && !f.limit && [1, 1 + rate / 100].some((k) => near(round2(bill.value * k * f.value / 100), ask.value, 0.02)));
    if (share && !part) return { result: `The request is for ${sayPct(share.value)} of the price.`, agree: true, data, findings: [{ key, kind: 'total', status: S.agrees, title: `The ${titleOf(askDoc)} asks for ${sayPct(share.value)} of the price, as in the ${titleOf(billDoc)}`, detail: '', calc: `${sayPct(share.value)} of ${sayMoney(bill.value, c)} = ${sayMoney(ask.value, c)}`, evidence: [ev(billDoc, share), ...both], data }] };
    const title = `The ${titleOf(billDoc)} says ${sayMoney(bill.value, c)}, the ${titleOf(askDoc)} asks for ${sayMoney(ask.value, c)}`;
    const less = ask.value < bill.value;
    return { result: `${title}.`, agree: !!part, data, findings: [{ key, kind: 'total', status: part ? S.agrees : less && billDoc.type !== 'invoice' ? S.look : S.disagrees, title: part ? `The ${titleOf(askDoc)} asks for a payment that stands in the ${titleOf(billDoc)}` : title, detail: part ? '' : less ? 'The request asks for less.' : 'The request asks for more.', calc: part ? null : `${sayNumber(ask.value, 2)} - ${sayNumber(bill.value, 2)} = ${sayNumber(round2(ask.value - bill.value), 2)}`, evidence: both, data }] };
  }
  // The amount in a request is an estimate: the deal must not be higher. "The budget is USD 8,500" in a decision of the board is one too.
  const budget = (d, o, t) => d.type === 'order' && ['contract', 'quote'].includes(o.type) && !t.table && /\bbudget\b[^.\d]{0,40}$|ميزاني[^.\d]{0,40}$/.test(low(passageOf(d, t.at)?.text.slice(0, t.s ?? 0) ?? ''));
  const [boardA, boardB] = [budget(docA, docB, r.a), budget(docB, docA, r.b)];
  if (docB.type === 'purchase_request' || docA.type === 'purchase_request' || boardA !== boardB) {
    const asksB = boardA !== boardB ? boardB : docB.type === 'purchase_request';
    const [deal, ask] = asksB ? [r.a, r.b] : [r.b, r.a];
    const names = asksB ? [titleOf(docA), titleOf(docB)] : [titleOf(docB), titleOf(docA)];
    // "Price: AED 16,300" for the offer that the request names: this is not an estimate, the two prices are one.
    const [asks, offer1, ask1] = docB.type === 'purchase_request' ? [docB, docA, r.b] : [docA, docB, r.a];
    const line = low(passageOf(asks, ask1.at)?.text.slice(0, ask1.s ?? 0).split(/\n|[.;؛]\s/).pop() ?? '');
    if (offer1.type === 'quote' && !ask1.table && ![1, 1 + rate / 100, 1 / (1 + rate / 100)].some((k) => near(ask.value * k, deal.value)) && /(?:^|\s)(?:total |full |contract |purchase )?(?:price|value|amount|cost|total|sum)\b|(?:^|\s)(?:ال)?(?:سعر|قيمه|مبلغ|تكلفه|اجمالي)/.test(line) && !/budget|estimat|approx|about|up to|max|limit|not (?:more|higher)|ميزاني|تقدير|حوالي|حدود|متوقع|لا يتجاوز|لا تتجاوز/.test(low(passageOf(asks, ask1.at)?.text ?? '')) && chosenBy(asks, offer1)) {
      const d0 = round2(ask.value - deal.value);
      return { result: `The ${titleOf(asks)} gives another price than the offer that it names.`, data, findings: [{ key, kind: 'total', status: S.disagrees, title: `The ${titleOf(asks)} says ${sayMoney(ask1.value, c)}, the offer that it names (${titleOf(offer1)}) says ${sayMoney(deal.value, c)}`, detail: 'The request names this offer, so the two prices must be the same.', calc: `${sayNumber(ask.value, 2)} - ${sayNumber(deal.value, 2)} = ${sayNumber(d0, 2)}`, evidence: both, data: { ...data, diff: d0 } }] };
    }
    const inside = deal.value <= ask.value;
    return { result: `The ${names[0]} is ${inside ? 'inside' : 'above'} the amount of the ${names[1]}.`, agree: inside, data, findings: [{ key, kind: 'total', status: inside ? S.agrees : S.look, title: `The ${names[0]} says ${sayMoney(deal.value, c)}, the ${names[1]} ${boardA !== boardB ? 'has a budget of' : 'asks for'} ${sayMoney(ask.value, c)}`, detail: `The price is ${inside ? 'not ' : ''}higher than the ${boardA !== boardB ? 'budget' : 'request'}.`, calc: `${sayNumber(ask.value, 2)} - ${sayNumber(deal.value, 2)} = ${sayNumber(round2(ask.value - deal.value), 2)}`, evidence: both, data }] };
  }
  // "Rent 5,400" and "Deposit 10,800" in the invoice: each line is an amount of the contract.
  if (docB.type === 'invoice' && ['contract', 'order', 'purchase_order'].includes(docA.type)) {
    const L = docB.sections.filter((s) => s.kind === 'items').flatMap((s) => [...s.lines.filter((l) => l.amount && !l.cancelled), ...s.sums.filter((x) => ['advance', 'extra'].includes(x.kind) && x.value > 0).map((x) => ({ amount: x }))]);
    const named = (v) => docA.facts.find((f) => f.type === 'money' && !f.limit && !['penalty', 'guarantee', 'vat'].includes(f.role) && near(f.value, v));
    if (L.length > 1 && B.some((t) => near(t.value, L.reduce((s, l) => s + l.amount.value, 0), 0.02 * L.length)) && L.every((l) => named(l.amount.value)) && (L.some((l) => A.some((t) => near(t.value, l.amount.value))) || L.every((l) => ['stage', 'prepayment', 'part', 'retention'].includes(named(l.amount.value).role)))) {
      const list1 = L.slice(0, 3).map((l) => named(l.amount.value));
      return { result: 'Each line of the invoice is an amount of the contract.', agree: true, data, findings: [{ key, kind: 'total', status: S.agrees, title: `Each line of the ${titleOf(docB)} is an amount of the ${titleOf(docA)}`, detail: '', calc: `${L.map((l) => sayNumber(l.amount.value, 2)).join(' + ')} = ${sayNumber(L.reduce((s, l) => s + l.amount.value, 0), 2)}`, evidence: list1.map((f) => ev(docA, f, { value: f.value })).concat(L.slice(0, 3).map((l) => evidence(docB, l.amount.at, 0, null, { value: l.amount.value }))), data }] };
    }
  }
  // An annex with the costs of this order, and one total in each paper: both mean the whole amount.
  const lone = (T) => new Set(T.map((t) => t.value)).size === 1;
  // "Payment certificate No. 1": the finished work, less the retention and the advance. It is a part of the price.
  if (docB.type === 'payment_table' && r.b && r.a && r.b.value < r.a.value && (docB.sections.some((s) => s.sums.some((x) => ['advance', 'retention', 'discount'].includes(x.kind))) || /certificate|interim|progress|finished work|مستخلص|شهاده دفع/.test(low(docB.passages.slice(0, 8).map((g) => g.text).join(' '))))) return { result: `The ${titleOf(docB)} is for a part of the price.`, data: null, findings: [{ key: `total:${docA.file}|${docB.file}`, kind: 'total', status: S.unchecked, title: `The ${titleOf(docB)} of ${sayMoney(r.b.value, cur(r.b, r.a))} is for a part of the price`, detail: `It is lower than the whole price of ${sayMoney(r.a.value, cur(r.a, r.b))} in the ${titleOf(docA)}.`, evidence: [ev(docA, r.a, { value: r.a.value }), ev(docB, r.b, { value: r.b.value })], data: { a: docA.file, b: docB.file } }] };
  // "Travel costs of the team", one row for each person, and the contract sells drills: these are other costs.
  const people = docB.sections.filter((s) => s.lines.some((l) => l.amount));
  if (['price_schedule', 'payment_table'].includes(docB.type) && people.length && people.every((s) => s.kind === 'people' || s.at.name >= 0) && !docB.refs.some((x) => docA.number && codeKey(x.code) === codeKey(docA.number.code)) && !docA.facts.some((f) => f.role === 'headcount' || (f.type === 'money' && !['vat', 'penalty'].includes(f.role) && B.some((t) => near(t.value, f.value, 0.02))))) return { result: `The ${titleOf(docB)} is about costs of persons, and the ${titleOf(docA)} does not name them.`, data: null, findings: [{ key, kind: 'total', status: S.unchecked, title: `The total of the ${titleOf(docB)} was not compared with the ${titleOf(docA)}`, detail: `It gives costs of persons, ${sayMoney(r.b.value, c)}. The ${titleOf(docA)} does not name them.`, evidence: [ev(docB, r.b, { value: r.b.value })], data: { a: docA.file, b: docB.file } }] };
  if (!r.clear && ['price_schedule', 'payment_table'].includes(docB.type) && lone(A) && lone(B) && docA.number && docB.refs.some((x) => codeKey(x.code) === codeKey(docA.number.code))) r.clear = true;
  const diff = round2(r.b.value - r.a.value);
  const calc = `${sayNumber(r.b.value, 2)} - ${sayNumber(r.a.value, 2)} = ${sayNumber(diff, 2)}`;
  const got = docB.type === 'invoice' && ['contract', 'purchase_order', 'quote', 'order'].includes(docA.type) && notes.length ? billedAsReceived(docA, docB, notes, B) : null;
  if (got) return { result: 'The invoice counts the goods that were received.', agree: true, data, findings: [{ key, kind: 'total', status: S.agrees, title: `The invoice is lower than the ${titleOf(docA)} by ${sayMoney(got.short, c)}, the price of the goods that were not received`, detail: `The ${titleOf(got.note)} says the same.`, calc: `${got.calc} = ${sayNumber(got.short, 2)}`, evidence: [...both, ...got.less.slice(0, 2).map((l) => evidence(got.note, l.note.qty.at ?? l.note.at))], data }] };
  // An invoice for a stage is lower than the contract, and that is right.
  part: if (docB.type === 'invoice' && ['contract', 'purchase_order', 'quote', 'order'].includes(docA.type) && r.b.value < r.a.value) {
    const ofPart = (t, f, u) => [1, 1 + rate / 100].some((k) => near((t.value * f.value * k) / 100, u.value, 0.51));
    const parts = docA.facts.filter((f) => f.type === 'money' && (f.role === 'part' || f.role === 'stage' || f.role === 'prepayment' || f.role === 'retention'));
    const hit = parts.find((f) => B.some((t) => eq(t, f) || near(f.value * (1 + rate / 100), t.value, 0.02)));
    const adv = [...new Map(docA.facts.filter((f) => f.type === 'percent' && f.role === 'prepayment' && !f.limit).map((f) => [f.value, f])).values()];
    // "The rest is paid after the delivery": the rest is the price without the advance.
    const rest = adv.length === 1 && adv[0].value < 100 && !forAdvance(docB) ? [{ ...adv[0], value: 100 - adv[0].value }] : [];
    const pct = [...docA.facts.filter((f) => f.type === 'percent' && ['prepayment', 'stage', null].includes(f.role)), ...rest].find((f) => A.some((t) => B.some((u) => ofPart(t, f, u))));
    if (hit || pct) {
      const h = hit ?? pct;
      const t = hit ? B.find((x) => eq(x, hit)) ?? r.b : B.find((u) => A.some((x) => ofPart(x, pct, u)));
      return { result: `The invoice is for a part of the contract price, as the contract says.`, agree: true, data, findings: [{ key, kind: 'total', status: S.agrees, title: `The invoice is for a part of the price: ${sayMoney(t.value, c)}`, detail: 'The contract has the same part.', evidence: [ev(docA, h), ev(docB, t)], data }] };
    }
    if (['quote', 'order'].includes(docA.type)) break part;
    const stage = isPart(docB);
    // The contract gives the percent of the advance, and the bill for the advance asks for another amount.
    if (stage && adv.length === 1 && A.length && forAdvance(docB)) {
      const T0 = A.find((x) => x.kind !== 'grand') ?? r.a;
      const want = round2((T0.value * adv[0].value) / 100);
      const said = B.find((x) => x.kind !== 'grand') ?? r.b;
      const d1 = { ...data, va: want, vb: said.value, month: true };
      return { result: `The invoice for the advance is ${sayMoney(said.value, c)}, and ${sayPct(adv[0].value)} of the price is ${sayMoney(want, c)}.`, data: d1, findings: [{ key, kind: 'total', status: S.disagrees, title: `The invoice for the advance is ${sayMoney(said.value, c)}, and ${sayPct(adv[0].value)} of the price is ${sayMoney(want, c)}`, detail: '', calc: `${sayNumber(T0.value, 2)} x ${sayPct(adv[0].value)} = ${sayNumber(want, 2)}`, evidence: [ev(docA, adv[0], { value: adv[0].value }), ev(docB, said, { value: said.value })], data: d1 }] };
    }
    if (stage && !parts.some((f) => f.role === 'part' || f.role === 'stage')) {
      return { result: 'The invoice is for a part of the price. The contract does not give the amount of this part.', data, findings: [{ key, kind: 'total', status: S.unchecked, title: `The invoice of ${sayMoney(r.b.value, c)} is for a part of the price`, detail: `The ${titleOf(docA)} gives no amount for this part. The invoice is lower than the whole price of ${sayMoney(r.a.value, c)}.`, calc: null, evidence: both, data }] };
    }
    // A bill that is much lower is a bill for a part. Near the whole price, or with the same digits, it can be a typing mistake: then the agent asks.
    const figs = (v) => [...String(Math.round(v * 100))].sort().join('');
    const part1 = r.b.value < r.a.value * 0.75 && figs(r.b.value) !== figs(r.a.value) && !/\bfinal\b|full payment|ختامي|نهايي/.test(low(titleText(docB)));
    return { result: `The invoice is lower than the ${titleOf(docA)} by ${sayMoney(-diff, c)}.`, lower: true, data: { ...data, diff }, findings: [{ key, kind: 'total', status: S.look, soft: !stage && (part1 || fewerGoods(docA, docB)), title: `The invoice is ${sayMoney(r.b.value, c)}, the ${titleOf(docA)} is ${sayMoney(r.a.value, c)}`, detail: stage ? 'The invoice is for a part of the price. No part with this amount was found in the contract.' : 'The invoice is lower. It may be for a part of the goods.', calc, evidence: both, data }] };
  }
  // "AED 24,300 per year ... AED 72,900 for the three years", and the order gives the fee of one year
  for (const [whole, one, W, O] of [[docA, docB, r.a, r.b], [docB, docA, r.b, r.a]]) {
    if (!(W.value > O.value)) continue;
    const y = whole.facts.find((f) => f.type === 'money' && !f.limit && near(f.value, O.value) && (f.per === 'year' || /^\s*\)?\s*(?:per|an?|each|every|for (?:one|each|a|the first)) (?:year|annum)\b|^\s*(?:سنويا|(?:في|عن|لكل|كل) (?:ال)?(?:سنه|عام))(?!\p{L})/u.test(low(passageOf(whole, f.at).text.slice(f.e, f.e + 30)))));
    if (y && [2, 3, 4, 5, 10].some((k) => near(O.value * k, W.value, 0.02 * k))) return { result: `The ${titleOf(one)} gives the price of one year, as the ${titleOf(whole)} does.`, agree: true, data, findings: [{ key, kind: 'total', status: S.agrees, title: `The ${titleOf(one)} gives the price of one year: ${sayMoney(O.value, c)}`, detail: `The ${titleOf(whole)} has the same price for a year.`, evidence: [ev(whole, y), ev(one, O)], data }] };
  }
  if (r.vatOnly) {
    return { result: `The totals differ by ${rate}% VAT.`, data, findings: [{ key, kind: 'total', status: S.look, title: `The totals differ by exactly ${rate}% VAT`, detail: `The ${titleOf(docA)} says ${sayMoney(r.a.value, c)} and the ${titleOf(docB)} says ${sayMoney(r.b.value, c)}. One of them does not say if VAT is inside.`, calc, evidence: both, data: { ...data, relation: 'vat' } }] };
  }
  // The deal costs more than the one offer of this supplier. A lower price can be a discount, a higher price is a mistake.
  const [offer, deal] = docB.type === 'quote' ? [r.b, r.a] : docA.type === 'quote' ? [r.a, r.b] : [null, null];
  if (offer && !r.clear && deal.value > offer.value * (offer.vat === deal.vat ? 1 : 1 + rate / 100) + 0.02 && ['contract', 'purchase_order', 'order'].includes((docB.type === 'quote' ? docA : docB).type)) r.clear = true;
  return {
    result: `The ${titleOf(docB)} is ${diff > 0 ? 'higher' : 'lower'} than the ${titleOf(docA)} by ${sayMoney(Math.abs(diff), c)}.`, higher: diff > 0, data: { ...data, diff },
    findings: [{ key, kind: 'total', status: r.clear ? S.disagrees : S.look, title: `The ${titleOf(docA)} says ${sayMoney(r.a.value, c)}${vatWord(r.a, r.b)}, the ${titleOf(docB)} says ${sayMoney(r.b.value, c)}${vatWord(r.b, r.a)}`, detail: r.clear ? 'The two totals must be the same.' : 'The two totals differ. It is not certain that both mean the whole amount.', calc, evidence: both, data: { ...data, diff } }],
  };
}

// Several invoices for one contract: together they must not be higher than the contract.
export function compareInvoiceSum(contract, all) {
  const T = contract ? totalsOf(contract) : [];
  const findings = [];
  const seen = {};
  const invoices = [];
  for (const d of all) {
    const k = d.number ? codeKey(d.number.code) : null;
    if (!(k && seen[k])) invoices.push(d); // one bill in two files is one bill
    if (k && seen[k]) findings.push({ key: `invoice-twice:${k}`, kind: 'invoice-twice', status: S.disagrees, title: `Two invoices have the same number ${d.number.code}`, detail: `"${seen[k].file}" and "${d.file}". One bill can be paid twice.`, evidence: [ev(seen[k], seen[k].number), ev(d, d.number)], data: { a: seen[k].file, b: d.file, code: d.number.code } });
    else if (k) seen[k] = d;
  }
  if (!contract || invoices.length < 2) return { result: findings.length ? findings.map((f) => f.title).join('; ') + '.' : 'Every invoice has its own number.', findings };
  const rate = vatRate(contract) ?? invoices.map(vatRate).find((x) => x !== null) ?? 5;
  const net = (d) => { const L = totalsOf(d); return L.find((t) => t.vat === 'excl') ?? L.find((t) => t.kind === 'total' || t.kind === 'contract') ?? null; };
  const gross = (d) => totalsOf(d).filter((t) => t.kind === 'grand').pop() ?? null;
  const add = (pick) => (invoices.every(pick) ? round2(invoices.reduce((x, d) => x + pick(d).value, 0)) : null);
  const [n, g] = [add(net), add(gross)];
  if (!T.length || (n === null && g === null)) return { result: 'The invoices could not be added up: a total was not found.', findings: [...findings, { key: `invoice-sum:${contract.file}`, kind: 'total', status: S.unchecked, title: 'The sum of the invoices was not compared', detail: 'A total was not found.', evidence: [], data: {} }] };
  const k = 1 + rate / 100;
  const cand = [n, g].filter((x) => x !== null);
  const hit = T.find((t) => cand.some((x) => same(x, t.value) || near(x, t.value * k, 0.02) || near(x * k, t.value, 0.02)));
  const rent = !hit && contract.facts.find((f) => f.type === 'money' && f.per in AGAIN && cand.some((x) => [x, x / k].some((v) => Math.abs(v / f.value - Math.round(v / f.value)) * f.value < 0.05)));
  if (rent) return { result: 'The invoices are for months of the contract.', findings };
  const t = hit ?? T[0];
  const total = t.vat === 'incl' && g !== null ? g : n ?? g;
  const e = [ev(contract, t, { value: t.value }), ...invoices.map((d) => { const x = (total === g ? gross(d) : net(d)) ?? gross(d); return ev(d, x, { value: x.value }); })];
  const calc = `${invoices.map((d) => sayNumber(((total === g ? gross(d) : net(d)) ?? gross(d)).value, 2)).join(' + ')} = ${sayNumber(total, 2)}`;
  const over = total > t.value * (t.vat ? 1 : k) + 0.02;
  findings.push({ key: `invoice-sum:${contract.file}`, kind: 'total', status: hit ? S.agrees : over ? S.disagrees : S.look, soft: true, title: hit ? `${invoices.length} invoices together are the price of the ${titleOf(contract)}` : `${invoices.length} invoices together are ${sayMoney(total, t.currency)}, the ${titleOf(contract)} is ${sayMoney(t.value, t.currency)}`, detail: hit ? '' : over ? 'The invoices are higher than the contract, so a part of the price can be paid twice.' : 'The rest may come in a later invoice.', calc, evidence: e, data: { a: contract.file, va: t.value, vb: total, sum: true } });
  if (hit) for (const d of invoices) { const x = (total === g ? gross(d) : net(d)) ?? gross(d); findings.push({ key: `total:${contract.file}|${d.file}`, kind: 'total', status: S.agrees, title: `The ${titleOf(d)} is a part of the price: ${sayMoney(x.value, x.currency)}`, detail: 'All invoices together are the price.', evidence: [ev(d, x, { value: x.value }), ev(contract, t, { value: t.value })], data: { a: contract.file, b: d.file } }); }
  return { result: findings.filter((f) => !f.key.startsWith('total:')).map((f) => f.title).join('; ') + '.', agree: !!hit, over, findings };
}

// A table of goods without a total of its own: the sum of its rows, for the total that stands in the text.
export function bareTable(doc) {
  const S1 = doc.sections.filter((s) => s.kind === 'items' && s.lines.some((l) => l.amount));
  if (S1.length !== 1 || S1[0].sums.some((x) => x.value !== null) || doc.facts.some((f) => f.type === 'money' && ['discount', 'part', 'stage', 'prepayment', 'change', 'new_total', 'old_total'].includes(f.role))) return null;
  const L = S1[0].lines.filter((l) => !l.cancelled && !l.optional);
  if (L.length < 2 || L.some((l) => !l.amount || l.amount.percent)) return null;
  return { value: round2(L.reduce((a, l) => a + l.amount.value, 0)), n: L.length, last: L[L.length - 1].amount };
}

// Two different totals inside one document
// "The price is 150,000 after the discount in the minutes" under a table with 150,620: the paper that gives the discount of 620.
const AFTER_CUT = /\b(?:after|with|less|including|minus) (?:the |a |an |our |this |agreed |special )*(?:\d+(?:\.\d+)?\s*% )?(?:discount|rebate|reduction)|\bdiscounted\b|بعد (?:ال)?(?:خصم|تخفيض|حسم)/;
function cutBetween(doc, docs, a, b) {
  const [hi, lo] = a.value > b.value ? [a, b] : [b, a];
  const off = round2(hi.value - lo.value);
  const after = !lo.table && AFTER_CUT.test(low(passageOf(doc, lo.at).text));
  for (const d of [doc, ...docs.filter((x) => x !== doc && !['policy', 'invoice'].includes(x.type))]) for (const f of d.facts) {
    if (f.role !== 'discount' || f.limit || (d !== doc && !after)) continue;
    if (f.type === 'money' ? near(f.value, off, 0.02) : f.type === 'percent' && near(round2((hi.value * f.value) / 100), off, 0.51)) return { d, f, hi, lo, off };
  }
  return after ? { hi, lo, off } : null;
}
export function compareOwnTotals(doc, docs = [doc]) {
  // "The total amount is AED 11,400" in an order, over a table with a total
  const said = (t) => ['order', 'purchase_order', 'purchase_request', 'contract'].includes(doc.type) && (t.kind === 'total' || t.kind === 'grand') && !t.table && t.strong && (/\b(?:takes?|buys?|purchases?|orders?|sells?|books?|hires?|acquires?)\b[^.;]{3,110}\bfor (?:the (?:price|sum|amount) of )?(?:[a-z]{3}\s*)?$/.test(low(passageOf(doc, t.at).text.slice(0, t.s))) || /(?:^|[.\d]\s*)(?:the )?(?:(?:contract|total|agreed|full|whole|fixed) )?(?:price|value|fee|cost|sum)(?: of (?:the|this) (?:contract|agreement|order|works?|goods|services?|project))?\s*(?:is|:|=|amounts to)(?: (?:fixed|firm|a lump sum|a fixed price))?(?: (?:at|of))?\s*:?\s*(?:[a-z]{3}\s*)?$/.test(low(passageOf(doc, t.at).text.slice(0, t.s))) || /\btotal\b|اجمالي|المجموع/.test(low(passageOf(doc, t.at).text.slice(0, t.s)).slice(-40)) || /^\s*\)?\s*in total\b/.test(low(passageOf(doc, t.at).text.slice(t.e)))) && !/\b(?:per|an?|each|every|one|single) (?:month|week|quarter|day)\b|monthly|weekly|quarterly|\bper\b|\beach\b|شهري|اسبوعي|لكل|(?:كل|في|عن|لل?)\s?(?:ال)?(?:شهر|اسبوع)(?!\s(?:يناير|فبراير|مارس|ابريل|مايو|يونيو|يوليو|اغسطس|سبتمبر|اكتوبر|نوفمبر|ديسمبر|جانفي|شباط|فيفري|اذار|نيسان|افريل|ايار|ماي|يونيه|حزيران|جوان|يوليه|تموز|جويليه|اوت|ايلول))/.test(low(passageOf(doc, t.at).text.slice(Math.max(0, t.s - 60), t.e + 30)));
  const T = totalsOf(doc).filter((t) => t.exact || t.kind === 'contract' || said(t)).map((t) => (['total', 'grand'].includes(t.kind) && !t.table && !t.exact ? { ...t, kind: 'contract', said: true } : t));
  const rate = vatRate(doc) ?? 5;
  const findings = [];
  const seen = [];
  const good = [];
  const bare = bareTable(doc);
  const text = bare ? totalsOf(doc).filter((t) => !t.table && (t.said || said(t))) : [];
  if (text.length) {
    const hit = text.find((t) => [1, 1 + rate / 100].some((k) => near(bare.value * k, t.value, 0.011 * bare.n)));
    const calc = `${plural(bare.n, 'row')} = ${sayNumber(bare.value, 2)}`;
    if (hit) return { result: 'The rows of the table add up to the total in the text.', findings: [{ key: `own-total-ok:${doc.file}`, kind: 'own-total', status: S.agrees, title: `The rows of the table add up to the total in the text of the ${titleOf(doc)}`, detail: '', calc, evidence: [ev(doc, hit, { value: hit.value }), evidence(doc, bare.last.at)], data: { doc: doc.file } }] };
    if (new Set(text.map((t) => t.value)).size === 1) findings.push({ key: `own-total:${doc.file}:${text[0].at}`, kind: 'own-total', status: S.disagrees, title: `The rows of the table add up to ${sayMoney(bare.value, cur(text[0], bare.last))}, the text of the ${titleOf(doc)} says ${sayMoney(text[0].value, cur(text[0], bare.last))}`, detail: 'Both stand in one document.', calc, evidence: [ev(doc, text[0], { value: text[0].value }), evidence(doc, bare.last.at)], data: { doc: doc.file, a: text[0].value, b: bare.value, currency: cur(text[0], bare.last) } });
  }
  for (const t of T) {
    const twin = seen.find((x) => x.lang === t.lang || t.lang === 'none' || x.lang === 'none' || t.table || x.table);
    seen.push(t);
    if (!twin) continue;
    const rest = seen.slice(0, -1);
    if (rest.some((x) => eq(x, t))) { good.push([rest.find((x) => eq(x, t)), t]); continue; }
    const rel = rest.some((x) => near(x.value * (1 + rate / 100), t.value, 0.02) || near(t.value * (1 + rate / 100), x.value, 0.02));
    const basis = (x) => (x.vat === 'incl' || x.kind === 'grand' ? 'incl' : x.vat === 'excl' || x.kind === 'subtotal' ? 'excl' : null);
    const other = rest.find((x) => (basis(x) === basis(t) || !basis(x) || !basis(t)) && ['contract', 'subtotal', 'total', 'grand'].includes(x.kind) && (x.kind === 'contract' || t.kind === 'contract'));
    // The sum for the whole time next to the sum for one month
    const months = [other, t].some((x) => x?.said) && other && Number.isInteger(round2(Math.max(other.value, t.value) / Math.min(other.value, t.value))) && doc.facts.some((f) => f.per in AGAIN || (f.type === 'duration' && f.unit === 'month'));
    if (rel || months || !other || t.kind === 'new' || other.kind === 'new') continue;
    // Several tables in one document can have totals of their own.
    const sure = other.kind === 'contract' && t.kind === 'contract' && other.lang === t.lang;
    const oneTable = (t.table || other.table) && doc.sections.filter((s) => ['items', 'people'].includes(s.kind) && s.sums.length).length === 1 && t.kind !== 'grand' && other.kind !== 'grand';
    if (doc.bilingual && other.lang !== t.lang && !t.table && !other.table) continue;
    // The Arabic side of a bilingual contract is compared by the language check.
    if (doc.bilingual && (rest.concat(T).some((x) => x !== t && x !== other && (eq(x, t.table ? t : other))))) continue;
    const cut = cutBetween(doc, docs, other, t);
    if (cut?.f) { findings.push({ key: `own-total:${doc.file}:${t.at}`, kind: 'own-total', status: cut.d === doc ? S.agrees : S.explained, title: `The price of the ${titleOf(doc)} is the sum of the table after the discount${cut.d === doc ? '' : ` in "${cut.d.file}"`}`, detail: '', calc: `${sayNumber(cut.hi.value, 2)} - ${cut.f.type === 'percent' ? sayPct(cut.f.value) : sayNumber(cut.f.value, 2)} = ${sayNumber(cut.lo.value, 2)}`, ...(cut.d === doc ? {} : { explainedBy: [cut.d.file] }), evidence: [ev(doc, cut.hi, { value: cut.hi.value }), ev(cut.d, cut.f, { value: cut.f.value }), ev(doc, cut.lo, { value: cut.lo.value })], data: { doc: doc.file } }); continue; }
    findings.push({ key: `own-total:${doc.file}:${t.at}`, kind: 'own-total', status: sure || oneTable ? S.disagrees : S.look, title: `The ${titleOf(doc)} gives two totals: ${sayMoney(other.value, cur(other, t))} and ${sayMoney(t.value, cur(t, other))}`, detail: cut ? `The text speaks of a discount. No paper gives a discount of ${sayMoney(cut.off, cur(other, t))}.` : 'Both stand in one document.', calc: `${sayNumber(other.value, 2)} - ${sayNumber(t.value, 2)} = ${sayNumber(round2(other.value - t.value), 2)}`, evidence: [ev(doc, other, { value: other.value }), ev(doc, t, { value: t.value })], data: { doc: doc.file, a: other.value, b: t.value, factA: other, factB: t, currency: cur(other, t) } });
  }
  // "VAT of 5% is added, together AED 33,390": the price of the same paper with VAT
  for (const f of doc.facts.filter((x) => x.addsVat)) {
    const base = [...new Set(totalsOf(doc).filter((x) => vatBasis(x) !== 'incl' && !near(x.value, f.value, 0.02) && x.kind !== 'new').map((x) => x.value))];
    if (findings.length || base.length !== 1 || near(base[0] * (1 + rate / 100), f.value, 0.51)) continue;
    const t = totalsOf(doc).find((x) => x.value === base[0]);
    const want = round2(base[0] * (1 + rate / 100));
    findings.push({ key: `own-total:${doc.file}:${f.at}:vat`, kind: 'own-total', status: S.disagrees, title: `${sayMoney(base[0], cur(t, f))} with ${rate}% VAT is ${sayMoney(want, cur(t, f))}, and the ${titleOf(doc)} says ${sayMoney(f.value, cur(f, t))}`, detail: 'Both stand in one document.', calc: `${sayNumber(base[0], 2)} + ${rate}% = ${sayNumber(want, 2)}`, evidence: [ev(doc, f, { value: f.value }), ev(doc, t, { value: t.value })], data: { doc: doc.file, a: f.value, b: want, currency: cur(f, t) } });
  }
  if (!findings.length && good.length) findings.push({ key: `own-total-ok:${doc.file}`, kind: 'own-total', status: S.agrees, title: `The total is the same in ${plural(good.length + 1, 'place')} of the ${titleOf(doc)}`, detail: '', evidence: [ev(doc, good[0][0]), ...good.slice(0, 3).map(([, t]) => ev(doc, t))], data: { doc: doc.file } });
  return { result: findings.length ? findings.map((f) => f.title).join('; ') + '.' : good.length ? 'The total is the same in every place.' : T.length ? 'The document gives one total.' : 'No total was found in this document.', findings, none: !findings.length };
}

// How the paper calls its two sides: in a lease the buyer is the tenant, in a work contract the employer.
const sideOf = (doc, role) => {
  const t = low(doc.passages.slice(0, 6).map((g) => g.text).join('\n'));
  if (/employment|\bemployee\b|عقد عمل|الموظف/.test(t)) return { buyer: 'employer', supplier: 'employee' }[role] ?? role;
  if (/\blease\b|tenancy|\btenant\b|\blessee\b|عقد (?:ال)?ايجار|المستاجر/.test(t)) return { buyer: 'tenant', supplier: 'landlord' }[role] ?? role;
  return role;
};
// "Dear Samira Nouri," or the signature "Samira Nouri": a line that is a person with the first name of this one and another family name
const GREETS = /^\s*(?:dear|to|for|attn\.?|name|employee|tenant|عزيزي|عزيزتي|الي|السيد|السيده|الانسه|الاستاذ|الاستاذه|الاسم)?\s*[:,]?\s*(?:mr|ms|mrs|miss|dr|eng)?\.?\s*$/i;
function sameFirst(d, name) {
  const w = (t) => fold(t).split(' ').filter(Boolean);
  const own = w(name);
  if (own.length < 2 || own.length > 4 || /^(?:the|a|an|our)$/.test(own[0]) || own[0].length < 3) return null;
  for (const g of d.passages) {
    if (g.text.length > 400 || (g.table && g.text.length < 60)) continue;
    let at = 0;
    for (const line of g.text.split('\n')) {
      const m = /(\p{L}[\p{L}'’-]+(?: \p{L}[\p{L}'’-]+){1,3})\s*[,،.]?\s*$/u.exec(line);
      for (let n = 4; m && n >= 2; n--) {
        const l = m[1].split(' ').slice(-n);
        if (l.length < n) continue;
        const s = line.lastIndexOf(l.join(' '), m.index + m[1].length);
        const x = w(l.join(' '));
        if (x.length === own.length && x[0] === own[0] && x[x.length - 1] !== own[own.length - 1] && GREETS.test(low(line.slice(0, s))) && (/[\u0621-\u064A]/.test(line) || l.every((z) => /^\p{Lu}/u.test(z)))) return { name: l.join(' '), at: g.id, s: at + s, e: at + s + l.join(' ').length };
      }
      at += line.length + 1;
    }
  }
  return null;
}

// ---------- 4b. Terms: percents and periods with one role in both documents ----------

const LISTED1 = /\b(?:listed|as (?:per|in)|according to|see) (?:in )?(?:the )?(?:list|annex|appendix|schedule|attached|enclosed)|\b(?:annex|appendix|schedule) (?:no\.? ?)?[\da-z]\b|(?:ال)?(?:ملحق|جدول|كشف|قايمه) (?:رقم|المرفق|رقم)/;
export const TERMS = {
  probation: 'probation period', leave: 'paid leave in a year',
  vat: 'VAT rate', prepayment: 'advance payment', retention: 'retention', payment_days: 'payment term', warranty: 'warranty', delivery_days: 'delivery period', shipping_days: 'time until the shipment', contract_term: 'term of the contract', guarantee: 'guarantee', notice: 'notice period', completion: 'time for the work',
};
const length = (f) => (f.unit === 'year' ? ['month', f.value * 12] : f.unit === 'week' ? ['day', f.value * 7] : [f.unit, f.value]);
export function termsOf(doc) {
  const out = {};
  for (const f of doc.facts) {
    const role = f.whole && doc.type !== 'invoice' ? 'contract_term' : f.work ? 'completion' : f.role;
    if (!(role in TERMS) || f.limit || f.soft || f.inGrid || !['percent', 'duration'].includes(f.type) || (f.type === 'percent') === ['payment_days', 'warranty', 'delivery_days', 'shipping_days', 'contract_term', 'notice', 'completion', 'probation', 'leave'].includes(role)) continue;
    (out[role] ||= []).push(f);
  }
  for (const s of doc.sections) for (const x of s.sums) if (x.kind === 'vat' && x.rate && !out.vat) out.vat = [{ type: 'percent', role: 'vat', value: Number(x.rate), at: x.labelAt, s: 0, e: null }];
  // "Less retention 5% | -6,000" in the table of an invoice
  for (const s of doc.sections) for (const x of s.sums) { const role = { retention: 'retention', advance: 'prepayment' }[x.kind]; if (role && x.rate && !out[role]) out[role] = [{ type: 'percent', role, value: Number(x.rate), at: x.labelAt, s: 0, e: null }]; }
  return out;
}
export const termKey = (f) => (f.type === 'percent' ? `${f.value}%` : `${length(f).join(' ')}${f.working ? ' working' : ''}`);
export const sayTerm = (f) => (f.type === 'percent' ? sayPct(f.value) : `${sayNumber(f.value)} ${f.working ? 'working ' : ''}${f.unit}${f.value === 1 ? '' : 's'}`);
// "300 guests" in the offer and "350 guests" in the contract
function groupsOf(doc) {
  const out = {};
  for (const f of doc.facts) if (f.role === 'headcount' && !f.unsure && !f.job && (!f.limit || f.group) && !f.inGrid && f.value > 1 && f.noun) (out[stem(f.noun)] ||= []).push(f);
  for (const k of Object.keys(out)) if (new Set(out[k].map((f) => f.value)).size !== 1) delete out[k]; else out[k].sort((a, b) => !!b.strong - !!a.strong);
  return out;
}
const sameGroup = (a, b) => { const [x, y] = [groupsOf(a), groupsOf(b)]; return Object.keys(x).filter((k) => k && y[k] && (x[k][0].strong || y[k][0].strong) && Math.max(x[k][0].value, y[k][0].value) <= 2 * Math.min(x[k][0].value, y[k][0].value)).map((k) => [x[k][0], y[k][0]]); };
export const hasTerms = (a, b) => { if (sameGroup(a, b).length) return true; const [x, y] = [termsOf(a), termsOf(b)]; return Object.keys(x).some((k) => y[k]) || [deliverBy(a, b), deliverBy(b, a)].some((z) => z && !z.ok); };
// The offer says "four weeks after the order", and the order has a day
const AFTER_ORDER = /^\s*\)?\s*(?:after|from|of) (?:the |your |receipt of (?:the |your )?)?(?:(?:signed|written|firm) )?(?:order|contract|purchase order|signature|p\.?o\b)|^\s*(?:من|بعد) (?:تاريخ |استلام )?(?:ال)?(?:طلب|امر|عقد|توقيع)/;
const DAY_LIST = [['sun', 'احد', 'Sunday'], ['mon', 'اثنين', 'Monday'], ['tue', 'ثلاثاء', 'Tuesday'], ['wed', 'اربعاء', 'Wednesday'], ['thu', 'خميس', 'Thursday'], ['fri', 'جمعه', 'Friday'], ['sat', 'سبت', 'Saturday']];
const DAY_WORD = '(?:sunday|monday|tuesday|wednesday|thursday|friday|saturday|sun|mon|tues?|wed|thurs?|fri|sat)|ال(?:[أا]حد|[إا]ثنين|ثلاثاء|[أا]ربعاء|خميس|جمعة|سبت)';
const MONTH_NAMES = [['jan', 'يناير'], ['feb', 'فبراير'], ['mar', 'مارس'], ['apr', 'ابريل'], ['may', 'مايو'], ['jun', 'يونيو'], ['jul', 'يوليو'], ['aug', 'اغسطس'], ['sep', 'سبتمبر'], ['oct', 'اكتوبر'], ['nov', 'نوفمبر'], ['dec', 'ديسمبر']];
const MONTH_WORD = '(january|february|march|april|may|june|july|august|september|october|november|december|يناير|فبراير|مارس|ابريل|مايو|يونيو|يوليو|اغسطس|سبتمبر|اكتوبر|نوفمبر|ديسمبر)';
const DAY_NO_YEAR = new RegExp(`(?<!\\p{L})(${DAY_WORD})\\s*[,،]?\\s*(?:the\\s+)?(?:(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH_WORD}|${MONTH_WORD}\\s+(\\d{1,2})(?:st|nd|rd|th)?)(?![\\p{L}\\d])(?!\\s*,?\\s*\\d{4})`, 'gu');
const MONTHS_FROM = new RegExp(`(?:\\bfrom|(?:^|\\s)من(?: شهر)?)\\s+${MONTH_WORD}(?:\\s+(20\\d\\d))?\\s+(?:to|until|till|up to|الي|حتي)(?: (?:the end of|شهر|نهايه))?\\s+${MONTH_WORD}\\s+(20\\d\\d)`, 'gu');
function deliverBy(d, q) {
  if (q.type !== 'quote' || !['contract', 'order', 'purchase_order'].includes(d.type) || !d.issued?.iso || termsOf(d).delivery_days || q.facts.some((f) => f.type === 'date' && f.role === 'delivery')) return null; // two days are compared with the other dates
  const l = termsOf(q).delivery_days ?? [];
  const y = l[0];
  const days = d.facts.filter((f) => f.type === 'date' && f.role === 'delivery' && f.iso && !f.partial && !f.ambiguous && !f.invalid && !f.inGrid);
  if (!y || y.working || new Set(l.map(termKey)).size !== 1 || new Set(days.map((f) => f.iso)).size !== 1 || !AFTER_ORDER.test(low(passageOf(q, y.at).text.slice(y.e)))) return null;
  const want = y.unit === 'month' ? addMonths(d.issued.iso, y.value) : addDays(d.issued.iso, y.value * (y.unit === 'week' ? 7 : 1));
  const off = dayDiff(want, days[0].iso);
  return { x: days[0], y, want, off, ok: Math.abs(off) <= (y.unit === 'day' ? 3 : 7) };
}

// "three days before the event" and "30 days after the event"
const turnOf = (d, f) => { const m = /^\s*(?:(after|بعد)|(before|قبل))\s+(?:the\s+|ال)?(\p{L}{3,})/u.exec(low(passageOf(d, f.at).text.slice(f.e, f.e + 60))); return m ? [m[1] ? 'after' : 'before', m[3]] : null; };
const opposed = (a, x, b, y) => { const [p, q] = [turnOf(a, x), turnOf(b, y)]; return !!p && !!q && p[0] !== q[0] && p[1] === q[1]; };
export function compareTerms(docA, docB, { amendments = [] } = {}) {
  const [A, B] = [termsOf(docA), termsOf(docB)];
  const findings = [];
  const good = [];
  const names = [];
  for (const role of Object.keys(TERMS)) {
    if (!A[role] || !B[role]) continue;
    const hit = A[role].flatMap((x) => B[role].map((y) => [x, y])).find(([x, y]) => termKey(x) === termKey(y));
    if (hit) { good.push(ev(docA, hit[0]), ev(docB, hit[1])); names.push(TERMS[role]); continue; }
    // Several values with one role in one document: it is not clear which one belongs to which.
    const one = (l) => new Set(l.map(termKey)).size === 1;
    const [x, y] = [A[role][0], B[role][0]];
    const cites = (p, q) => q.number && p.refs.some((r) => codeKey(r.code) === codeKey(q.number.code));
    // A contract can differ from an offer. When it names the offer, the two must say the same.
    const offered = (docA.type === 'quote' && !cites(docB, docA)) || (docB.type === 'quote' && !cites(docA, docB));
    const changed = amendments.some((d) => termsOf(d)[role]);
    const weak = !one(A[role]) || !one(B[role]) || offered || changed || (role === 'payment_days' && x.from !== y.from && !(cites(docA, docB) || cites(docB, docA) ? opposed(docA, x, docB, y) : false) && !(docB.type === 'invoice' && [x.from, y.from].every((z) => !z || z === 'invoice'))) || !!x.working !== !!y.working || role === 'delivery_days';
    findings.push({ key: `term:${role}:${docA.file}|${docB.file}`, kind: 'term', status: weak ? S.look : S.disagrees, soft: !one(A[role]) || !one(B[role]) || changed, title: `The ${TERMS[role]} is ${sayTerm(x)} in the ${titleOf(docA)} and ${sayTerm(y)} in the ${titleOf(docB)}`, detail: weak ? 'The two texts may speak of different things. Read them together.' : 'The two documents belong to one deal.', evidence: [ev(docA, x, { value: x.value }), ev(docB, y, { value: y.value })], data: { a: docA.file, b: docB.file, va: x.value, vb: y.value, rule: role } });
  }
  for (const [d, q] of [[docA, docB], [docB, docA]]) {
    const z = deliverBy(d, q);
    if (!z) continue;
    const { x, y, want, off } = z;
    if (z.ok) { good.push(ev(d, x), ev(q, y)); names.push('delivery time'); continue; }
    findings.push({ key: `deliver-by:${d.file}|${q.file}`, kind: 'date', status: S.look, soft: off > 0, title: `The ${titleOf(q)} says ${sayTerm(y)} after the order, that is ${sayDate(want)}. The ${titleOf(d)} says ${sayDate(x.iso)}`, detail: off > 0 ? 'The day in the order is later than the supplier needs.' : 'The supplier asked for more time.', calc: `${sayDate(d.issued.iso)} + ${sayTerm(y)} = ${sayDate(want)}`, evidence: [ev(d, x), ev(q, y)], data: { a: d.file, b: q.file } });
  }
  for (const [x, y] of sameGroup(docA, docB)) {
    if (x.value === y.value) { good.push(ev(docA, x), ev(docB, y)); if (!names.includes('number of people')) names.push('number of people'); continue; }
    findings.push({ key: `group:${docA.file}|${docB.file}:${stem(x.noun)}`, kind: 'headcount', status: S.disagrees, title: `The ${titleOf(docA)} is for ${sayNumber(x.value)} ${low(x.noun)}, the ${titleOf(docB)} for ${sayNumber(y.value)}`, detail: 'The two documents belong to one deal.', calc: `${sayNumber(x.value)} - ${sayNumber(y.value)} = ${sayNumber(x.value - y.value)}`, evidence: [ev(docA, x, { value: x.value }), ev(docB, y, { value: y.value })], data: { a: docA.file, b: docB.file, count: x.value, names: y.value } });
  }
  if (good.length) findings.push({ key: `term-ok:${docA.file}|${docB.file}`, kind: 'term', status: S.agrees, title: `The ${list(names)} ${names.length === 1 ? 'is' : 'are'} the same in the ${titleOf(docA)} and the ${titleOf(docB)}`, detail: '', evidence: good.slice(0, 6), data: { a: docA.file, b: docB.file } });
  const bad = findings.filter((f) => f.status !== S.agrees);
  return { result: findings.length ? (bad.length ? bad : findings).map((f) => f.title).join('; ') + '.' : 'The two documents do not give the same kind of term.', findings, none: !findings.length };
}

// ---------- 5. Amendment ----------

export function amendmentFacts(doc) {
  const m = (role) => doc.facts.find((f) => f.type === 'money' && f.role === role);
  const items = doc.sections.filter((s) => s.kind === 'items').flatMap((s) => s.lines.filter((l) => !l.cancelled && (l.qtyNew || l.qtyDelta || l.qty)));
  return { change: m('change'), old: m('old_total'), now: m('new_total') ?? totalsOf(doc).find((t) => ['contract', 'subtotal', 'total'].includes(t.kind)), items };
}

// Applies amendments to the contract total and compares the result with the other total.
export function findAmendment(contract, other, amendments, parent) {
  const d = parent.data;
  if (!amendments.length) {
    return { result: 'There is no amendment in the folder.', findings: [], data: { found: false } };
  }
  const steps = [];
  let total = d.va;
  const evid = [ev(contract, d.factA, { value: d.va })];
  for (const a of [...amendments].sort((x, y) => (x.issued?.iso ?? '').localeCompare(y.issued?.iso ?? ''))) {
    const f = amendmentFacts(a);
    const sign = f.change && /decreas|reduc|lower|تخفيض|يخفض/.test(low(evidence(a, f.change.at, f.change.s, f.change.e).quote)) ? -1 : 1;
    const next = f.now ? f.now.value : f.change ? round2(total + sign * f.change.value) : null;
    if (next === null) continue;
    steps.push({ doc: a, from: total, to: next, change: f.change?.value });
    evid.push(ev(a, f.now ?? f.change, { value: next }));
    total = next;
  }
  if (!steps.length) return { result: 'An amendment was found, but it does not change the price.', findings: [], data: { found: true, changes: false } };
  evid.push(ev(other, d.factB, { value: d.vb }));
  const names = list(steps.map((s) => `${titleOf(s.doc)} ("${s.doc.file}")`));
  const calc = `${sayNumber(steps[0].from, 2)} ${steps.map((s) => `${s.to >= s.from ? '+' : '-'} ${sayNumber(Math.abs(round2(s.to - s.from)), 2)}`).join(' ')} = ${sayNumber(total, 2)}`;
  const rate = d.rate ?? 5;
  const B = totalsOf(other);
  // The bill can take a retention or an advance off: the sum of its rows before that is the price of the work.
  const gross = other.type === 'invoice' ? other.sections.filter((s) => s.kind === 'items' && s.sums.some((x) => ['retention', 'advance', 'discount'].includes(x.kind))).map((s) => ({ s, v: round2(s.lines.filter((l) => l.amount && !l.cancelled && !l.optional).reduce((x, l) => x + l.amount.value, 0)) })).filter((x) => same(x.v, total)).map(({ s, v }) => { const l = s.lines.filter((y) => y.amount && !y.cancelled).pop(); return { value: v, currency: l.amount.currency, at: l.amount.at, s: 0, e: null }; })[0] : null;
  const hit = B.find((t) => same(t.value, total) || near(total * (1 + rate / 100), t.value, 0.02)) ?? gross;
  const base = { key: `total:${contract.file}|${other.file}`, kind: 'total', evidence: evid, data: { ...d, amended: total, by: steps.map((s) => s.doc.file) } };
  if (hit) {
    return { result: `The amendment changes the price to ${sayMoney(total, d.currency)}. This is the total of the ${titleOf(other)}.`, data: { found: true, total }, findings: [{ ...base, status: S.explained, title: `The ${titleOf(other)} is higher than the contract, and the amendment explains it`.replace('higher', d.vb >= d.va ? 'higher' : 'lower'), detail: `Explained by the ${names}.`, calc, explainedBy: steps.map((s) => s.doc.file) }] };
  }
  const left = round2(d.vb - total);
  // The bill is lower than the new price too: this stays what it was, a bill for a part.
  if (left < 0 && parent.status === S.look) return { result: `The amendment changes the price to ${sayMoney(total, d.currency)}. The ${titleOf(other)} is lower.`, data: { found: true, total, left }, findings: [{ ...base, status: S.look, soft: parent.soft, title: parent.title, detail: `With the ${names} the price is ${sayMoney(total, d.currency)}. ${parent.detail}`, calc }] };
  return { result: `The amendment changes the price to ${sayMoney(total, d.currency)}. A difference of ${sayMoney(Math.abs(left), d.currency)} is left.`, data: { found: true, total, left }, findings: [{ ...base, status: S.disagrees, title: `The amendment explains a part of the difference. ${sayMoney(Math.abs(left), d.currency)} is left`, detail: `With the ${names} the price is ${sayMoney(total, d.currency)}. The ${titleOf(other)} says ${sayMoney(d.vb, d.currency)}.`, calc: `${calc}; ${sayNumber(d.vb, 2)} - ${sayNumber(total, 2)} = ${sayNumber(left, 2)}`, data: { ...base.data, left } }] };
}

// The old price in the amendment must be the price of the contract.
export function checkAmendment(contract, a) {
  const f = amendmentFacts(a);
  const findings = [];
  const T = totalsOf(contract);
  // "The monthly fee is AED 8,100 instead of AED 7,900": the old monthly price must be the one in the contract.
  const month = [...new Map(contract.facts.filter((x) => x.type === 'money' && x.per in AGAIN && !x.limit).map((x) => [x.value, x])).values()];
  const was = month.length !== 1 ? null : a.facts.find((x) => x.type === 'money' && a.facts.some((y) => y.at === x.at && y.per in AGAIN) && /\b(?:instead of|from)\s*$|(?:بدلا من|(?:^|\s)من)\s*$/.test(low(passageOf(a, x.at).text.slice(0, x.s))));
  if (was) { const ok = same(was.value, month[0].value); findings.push({ key: `amend-old:${a.file}`, kind: 'amendment', status: ok ? S.agrees : S.disagrees, title: ok ? `The amendment starts from the ${AGAIN[month[0].per]} price in the contract` : `The amendment starts from ${sayMoney(was.value, was.currency)} a ${month[0].per}, the contract says ${sayMoney(month[0].value, month[0].currency)}`, detail: '', evidence: [ev(a, was, { value: was.value }), ev(contract, month[0], { value: month[0].value })], data: { a: contract.file, b: a.file } }); }
  else if (f.old && T.length) {
    const hit = T.find((t) => eq(t, f.old));
    findings.push({ key: `amend-old:${a.file}`, kind: 'amendment', status: hit ? S.agrees : S.disagrees, title: hit ? 'The amendment starts from the price in the contract' : `The amendment starts from ${sayMoney(f.old.value, f.old.currency)}, the contract says ${sayMoney(T[0].value, T[0].currency)}`, detail: '', evidence: [ev(a, f.old, { value: f.old.value }), ev(contract, hit ?? T[0], { value: (hit ?? T[0]).value })], data: { a: contract.file, b: a.file } });
  }
  // "Original sum 250,000. Additional works 12,500. Revised sum 262,500"
  if (f.old && f.now && !f.change && f.now.role === 'new_total') {
    const lead = (x) => low(passageOf(a, x.at).text.slice(Math.max(0, x.s - 90), x.s)).split(/\n|[.;]\s/).pop();
    const sign = (x) => (/omission|omit|deduct|reduc|\bless\b|decreas|minus|credit|حذف|خصم|تخفيض|نقص/.test(lead(x)) ? -1 : /addition|\bextra|increas|\badd|\bplus\b|new work|variation|change order|اضافي|اضافه|زياده/.test(lead(x)) ? 1 : 0);
    const rest = a.facts.filter((x) => x.type === 'money' && x !== f.old && x !== f.now && !x.inGrid && !x.limit && !x.twin && !same(x.value, f.old.value) && !same(x.value, f.now.value) && !['vat', 'unit_price', 'penalty', 'grand'].includes(x.role));
    if (rest.length && rest.length < 6 && rest.every(sign) && !/vat|ضريبه/.test(rest.map(lead).join(' '))) {
      const want = round2(rest.reduce((s, x) => s + sign(x) * x.value, f.old.value));
      const ok = same(want, f.now.value);
      findings.push({ key: `amend-sum:${a.file}`, kind: 'arithmetic', status: ok ? S.agrees : S.disagrees, title: ok ? 'The change and the new price in the amendment add up' : 'The old price and the change do not give the new price', detail: ok ? '' : `The calculation gives ${sayMoney(want, f.now.currency)}, the amendment says ${sayMoney(f.now.value, f.now.currency)}.`, calc: `${sayNumber(f.old.value, 2)}${rest.map((x) => ` ${sign(x) < 0 ? '-' : '+'} ${sayNumber(x.value, 2)}`).join('')} = ${sayNumber(want, 2)}`, evidence: [ev(a, f.old, { value: f.old.value }), ...rest.slice(0, 3).map((x) => ev(a, x, { value: x.value })), ev(a, f.now, { value: f.now.value })], data: { doc: a.file } });
    }
  }
  if (f.old && f.now && f.change && f.now.role === 'new_total') {
    const ok = same(f.old.value + f.change.value, f.now.value) || same(f.old.value - f.change.value, f.now.value);
    findings.push({ key: `amend-sum:${a.file}`, kind: 'arithmetic', status: ok ? S.agrees : S.disagrees, title: ok ? 'The change and the new price in the amendment add up' : 'The old price and the change do not give the new price', detail: '', calc: `${sayNumber(f.old.value, 2)} + ${sayNumber(f.change.value, 2)} = ${sayNumber(round2(f.old.value + f.change.value), 2)}`, evidence: [ev(a, f.change, { value: f.change.value }), ev(a, f.now, { value: f.now.value })], data: { doc: a.file } });
  }
  return { result: findings.length ? findings.map((x) => x.title).join('; ') + '.' : 'The amendment does not name the old price.', findings, none: !findings.length };
}

// ---------- 6. Quantities ----------

const STOP = new Set(['the', 'of', 'for', 'and', 'with', 'per', 'a', 'an', 'in', 'to', 'all', 'new', 'unit', 'units', 'pcs', 'set', 'من', 'مع', 'في']);
const words = (s) => fold(s).split(' ').filter((w) => w && !STOP.has(w)).map((w) => (/^[a-z]{3,}s$/.test(w) ? w.slice(0, -1) : w));
export function likeness(a, b) {
  const A = new Set(words(a));
  const B = new Set(words(b));
  if (!A.size || !B.size) return 0;
  const nums = (X) => [...X].filter((w) => /\d/.test(w));
  let n = 0;
  for (const w of A) if (B.has(w)) n++;
  const small = n / Math.min(A.size, B.size);
  // 75 inch and 65 inch are different goods. "80 gsm, 5 reams" and "5 reams" can be one.
  const [x, y] = [nums(A), nums(B)];
  if (!x.every((w) => B.has(w)) && !y.every((w) => A.has(w))) return 0;
  return Math.max(n / (A.size + B.size - n), small === 1 && Math.min(A.size, B.size) >= 2 ? 0.75 : 0);
}
export function itemsOf(doc, pick) {
  const out = [];
  for (const s of doc.sections) {
    if (s.kind !== 'items') continue;
    for (const l of s.lines) {
      const q = pick ? pick(l) : l.qty ?? l.qtyDelivered ?? l.qtyNew;
      if (!l.desc && !l.code) continue;
      out.push({ desc: l.desc, alt: l.alt, code: l.code, qty: q, price: l.price, discount: l.discount, amount: l.amount, cancelled: l.cancelled, optional: l.optional, at: l.descAt, doc: doc.file, line: l });
    }
  }
  return out;
}
// The invoice has fewer units or fewer rows than the order: it is a bill for a part of the goods.
function fewerGoods(order, bill) {
  const m = matchItems(itemsOf(order), itemsOf(bill));
  return !!m.pairs.length && !m.onlyB.length && (m.onlyA.some((x) => !x.optional) || m.pairs.some(([x, y]) => x.qty && y.qty && y.qty.value < x.qty.value));
}
export function matchItems(A, B) {
  const pairs = [];
  const used = new Set();
  const live = (l) => l.filter((x) => !x.cancelled);
  const a = live(A);
  const b = live(B);
  const take = (test) => { for (const x of a) { if (pairs.some((p) => p[0] === x)) continue; const c = b.filter((y) => !used.has(y) && test(x, y)); if (c.length === 1) { used.add(c[0]); pairs.push([x, c[0]]); } else if (c.length > 1) { const best = c.map((y) => [y, likeness(x.desc, y.desc)]).sort((p, q) => q[1] - p[1]); if (best[0][1] > best[1][1] || fold(best[0][0].desc) === fold(x.desc)) { used.add(best[0][0]); pairs.push([x, best[0][0]]); } } } };
  take((x, y) => x.code && fold(x.code) === fold(y.code) && !/^\d{1,2}$/.test(x.code));
  take((x, y) => x.desc && fold(x.desc) === fold(y.desc));
  take((x, y) => (x.alt && [y.desc, y.alt].some((d) => d && fold(d) === fold(x.alt))) || (y.alt && fold(y.alt) === fold(x.desc)));
  take((x, y) => Math.max(likeness(x.desc, y.desc), x.alt && y.alt ? likeness(x.alt, y.alt) : 0) >= 0.6);
  // "Overtime" in the bill and "Overtime after 10 hours on site" in the contract: the short name is the beginning of the long one, and no other row has it.
  const goesOn = (x, y) => fold(y).startsWith(`${fold(x)} `) && /^(?:after|before|over|above|beyond|outside|on|at|per|during|between|if|when|بعد|قبل|فوق|خارج|خلال|عند|اكثر|في|علي)(?!\p{L})/u.test(fold(y).slice(fold(x).length + 1));
  const starts = (x, y) => { const [p, q] = [words(x), words(y)]; return p.length > 0 && p.length < q.length && p.every((w) => q.includes(w)) && p.some((w) => w.length > 3 && /\p{L}{4}/u.test(w)) && (headWords(x).some((h) => headWords(y).includes(h)) || goesOn(x, y)); };
  const lone = (l, d) => l.filter((z) => words(d).every((w) => words(z.desc ?? '').includes(w))).length === 1;
  take((x, y) => x.desc && y.desc && ((starts(x.desc, y.desc) && lone(b, x.desc) && lone(a, x.desc)) || (starts(y.desc, x.desc) && lone(a, y.desc) && lone(b, y.desc))));
  // One left on each side, with the same number and at least one word in common
  const [la, lb] = [a.filter((x) => !x.optional && !pairs.some((p) => p[0] === x)), b.filter((y) => !y.optional && !used.has(y))];
  const alike = (x, y) => [x.qty && y.qty && same(x.qty.value, y.qty.value), x.price && y.price && same(x.price.value, y.price.value), x.amount && y.amount && same(x.amount.value, y.amount.value)].filter(Boolean).length;
  if (la.length === 1 && lb.length === 1 && likeness(la[0].desc, lb[0].desc) > 0 && alike(la[0], lb[0])) { used.add(lb[0]); pairs.push([la[0], lb[0]]); }
  // Two languages: the rows in the same order, when most of the numbers are equal
  const ar = (l) => l.filter((x) => /[\u0621-\u064A]/.test(x.desc)).length > l.length / 2;
  if (!pairs.length && a.length && a.length === b.length && ar(a) !== ar(b) && a.filter((x, i) => alike(x, b[i])).length >= Math.max(1, a.length * 0.6)) a.forEach((x, i) => { used.add(b[i]); pairs.push([x, b[i]]); });
  return { pairs, onlyA: a.filter((x) => !pairs.some((p) => p[0] === x)), onlyB: b.filter((y) => !used.has(y)) };
}

// Several delivery notes for one order: the units are added up.
function delivered(notes) {
  const out = [];
  for (const d of notes) for (const x of itemsOf(d, (l) => l.kept ?? l.qtyDelivered ?? l.qty)) {
    if (x.cancelled) continue;
    const m = out.length ? matchItems([x], out).pairs[0]?.[1] : null;
    if (m && x.qty && m.qty) { m.parts.push({ d, at: x.qty.at, value: x.qty.value }); m.qty = { ...m.qty, value: round2(m.qty.value + x.qty.value) }; } else out.push({ ...x, parts: x.qty ? [{ d, at: x.qty.at, value: x.qty.value }] : [] });
  }
  return out;
}

// "Pallets 10 | Cartons 400" against a bill for 400 cartons: the column with the same unit counts, or else the column with the same numbers.
function sameUnit(pairs) {
  const unit = (l) => new Set(`${l?.qtyLabel ?? ''} ${l?.unit ?? ''}`.split(/[\s/(),.]+/).map(stem).filter((w) => w.length > 2 && !/^(?:qty|quantity|quantitie|number|count|unit|total|كميه|الكميه|العدد|عدد|الوحده)$/.test(w)));
  for (const [i, j] of [[0, 1], [1, 0]]) {
    const L = pairs.filter((p) => p[i].line?.qtys && p[i].qty && p[j].qty);
    if (!L.length) continue;
    const cols = [...new Map(L.flatMap((p) => p[i].line.qtys.map((q) => [q.col, q.label ?? '']))).entries()];
    const of = (p, c) => p[i].line.qtys.find((q) => q.col === c);
    const count = (c) => L.filter((p) => of(p, c) && same(of(p, c).value, p[j].qty.value)).length;
    const main = L[0][i].line.qtys[0].col;
    const theirs = unit(L[0][j].line);
    const named = cols.filter(([, label]) => label.split(/[\s/(),.]+/).map(stem).some((w) => theirs.has(w))).map(([c]) => c);
    const best = [...(named.length ? named : cols.map(([c]) => c))].sort((a, b) => count(b) - count(a) || (b === main) - (a === main))[0];
    if (best === main || !(named.length || (count(best) > count(main) && count(best) >= L.length / 2))) continue;
    for (const p of L) if (of(p, best)) p[i].qty = of(p, best);
  }
}

// "Usual price | Price for 1,500 pieces or more": the price that belongs to this quantity
function tierOf(label) {
  const t = low(label).replace(/(\d)[,،](?=\d{3})/g, '$1');
  const two = /(\d+)\s*(?:-|–|to|and|الي|حتي)\s*(\d+)/.exec(t);
  if (two) return { min: Number(two[1]), max: Number(two[2]) };
  const n = Number(/(\d+(?:\.\d+)?)/.exec(t)?.[1] ?? NaN);
  if (!Number.isFinite(n)) return { min: 0, max: Infinity, plain: true };
  if (/(?:over|above|more than|greater than|فوق|اكثر من|تزيد عن|يزيد عن)\s*\d/.test(t)) return { min: n + 1e-9, max: Infinity };
  if (/(?:up to|below|under|less than|fewer than|at most|maximum|تحت|حتي|اقل من|لا تزيد عن)\s*\d/.test(t)) return { min: 0, max: /(?:below|under|less than|fewer than|تحت|اقل من)\s*\d/.test(t) ? n - 1e-9 : n };
  return { min: n, max: Infinity };
}
function tierPrice(x, y) {
  const P = x.line?.prices;
  if (!P || P.length < 2 || !y.price || y.line?.prices?.length > 1) return null;
  const T = P.map((p) => ({ ...p, ...tierOf(p.label) }));
  const told = T.some((p) => !p.plain);
  const q = y.qty?.value;
  const fit = told && typeof q === 'number' ? T.filter((p) => q >= p.min && q <= p.max).sort((a, b) => b.min - a.min)[0] : null;
  return { price: fit ?? T.find((p) => same(p.value, y.price.value)) ?? T[0], fit: !!fit, all: T };
}

// "Taken back: 22 empty salt tubs", "أعيدت 22 عبوة فارغة": goods that the driver took with him
const BACK_N = /\b(?:taken back|took back|picked up|returned|sent back|went back|collected|empties|empty)\b|(?:^|\s)(?:(?:ا|ت)?(?:عيد|عيدت)|استرد\S*|استرجع\S*|مرتجع\S*|مسترجع\S*|مرجع\S*|فارغ\S*)(?!\p{L})/u;
const backCounts = (doc) => doc.passages.filter((g) => !g.table).flatMap((g) => g.text.split('\n').length > 6 ? [] : BACK_N.test(low(g.text)) ? doc.facts.filter((f) => f.at === g.id && ['count', 'number'].includes(f.type) && f.value > 0 && !f.inGrid) : []);
// "Gloves | 400 | 14.50" and "Gloves, free | 40 | 0.00": the free ones are the same goods. They came with the others, and nobody pays for them.
const FREE_ROW = /(?:^|[^\p{L}])(?:free(?: of charge)?|gratis|no charge|complimentary|bonus|foc|مجان\p{L}*|هديه|(?:بدون|دون|بلا) مقابل)(?!\p{L})/u;
const unfree = (t) => fold((t ?? '').replace(/(?:و|ب)?(?:free of charge|free|gratis|no charge|complimentary|bonus|foc|مجان\p{L}*|هدي[ةه]|(?:بدون|دون|بلا) مقابل)(?: (?:goods|units|pieces|boxes|packs))?/giu, ' '));
function joinFree(L, other, add) {
  for (const x of [...L]) {
    if (x.cancelled || !x.qty || (x.price?.value ?? 0) > 0 || (x.amount?.value ?? 0) > 0 || !(FREE_ROW.test(low(x.desc ?? '')) || x.price?.value === 0 || x.amount?.value === 0)) continue;
    const name = unfree(x.desc);
    const y = L.filter((z) => z !== x && !z.cancelled && z.qty && !FREE_ROW.test(low(z.desc ?? '')) && fold(z.desc) === name && ((z.price?.value ?? 0) > 0 || !x.price));
    if (y.length !== 1 || other.some((z) => !z.cancelled && FREE_ROW.test(low(z.desc ?? '')) && unfree(z.desc) === name)) continue;
    if (add) L[L.indexOf(y[0])] = { ...y[0], free: x.qty.value, qty: { ...y[0].qty, value: round2(y[0].qty.value + x.qty.value) } };
    L.splice(L.indexOf(x), 1);
  }
}
const qtyHeads = (doc) => doc.sections.filter((s) => s.kind === 'items' && s.at.qty >= 0).map((s) => low(s.cols[s.at.qty]?.label ?? ''));
const VISITS = /\bvisits?\b|\btimes\b|\bfrequency\b|(?:^|\s)(?:ال)?(?:زيارات|زياره|مرات)(?!\p{L})/u;
const visitsOnly = (doc) => { const h = qtyHeads(doc); return h.length > 0 && h.every((x) => VISITS.test(x)); };
// A list with a column of units, and no prices: what stands in the building, not what is bought.
const countsUnits = (doc) => { const h = qtyHeads(doc); return h.length > 0 && !h.some((x) => VISITS.test(x)) && (h.every((x) => /\bunits?\b|\bpcs\b|\bpieces\b|\binstalled\b|وحدات|قطع/.test(x)) || !doc.sections.some((s) => s.kind === 'items' && s.lines.some((l) => l.price || l.amount))); };
export function compareQuantities(docA, docB, { amendments = [], mode = 'equal', more = [], credits = [], deals = [] } = {}) {
  const notes = more.length ? [docB, ...more] : null;
  const delivery = docB.type === 'delivery_note' || docA.type === 'delivery_note';
  let [note, bill] = docB.type === 'delivery_note' ? [docB, docA] : docA.type === 'delivery_note' ? [docA, docB] : [null, null];
  const key = `qty:${docA.file}|${docB.file}`;
  const A = itemsOf(docA, docA.type === 'delivery_note' ? (l) => l.kept ?? l.qtyDelivered ?? l.qty : null);
  const B = notes ? delivered(notes) : itemsOf(docB, docB.type === 'delivery_note' ? (l) => l.kept ?? l.qtyDelivered ?? l.qty : null);
  // Two boxes with one kind of goods in a packing list are one quantity.
  for (const l of [docA.type === 'delivery_note' ? A : null, !notes && docB.type === 'delivery_note' ? B : null]) if (l) for (let i = 0; i < l.length; i++) {
    const same1 = l.filter((x, j) => j > i && !x.cancelled && x.qty && l[i].qty && fold(x.desc) === fold(l[i].desc) && (x.code ?? '') === (l[i].code ?? ''));
    if (l[i].cancelled || !same1.length) continue;
    l[i] = { ...l[i], qty: { ...l[i].qty, value: round2(same1.reduce((s, x) => s + x.qty.value, l[i].qty.value)) } };
    for (const x of same1) l.splice(l.indexOf(x), 1);
  }
  if (delivery || ['within', 'equal'].includes(mode)) { joinFree(A, B, delivery); joinFree(B, A, delivery); }
  // A plan with three deliveries of one thing: the rows are added up.
  if (!notes && !delivery && !['invoice', 'delivery_note'].includes(docB.type)) for (let i = 0; i < B.length; i++) {
    const more = B.filter((x, j) => j > i && !x.cancelled && x.qty && B[i].qty && !x.price && !B[i].price && fold(x.desc) === fold(B[i].desc) && (x.code ?? '') === (B[i].code ?? ''));
    if (B[i].cancelled || !more.length || A.filter((x) => !x.cancelled && likeness(x.desc, B[i].desc) >= 0.6).length !== 1) continue;
    B[i] = { ...B[i], summed: more.length + 1, qty: { ...B[i].qty, value: round2(more.reduce((s, x) => s + x.qty.value, B[i].qty.value)) } };
    for (const x of more) B.splice(B.indexOf(x), 1);
  }
  const nameB = notes ? `${notes.length} delivery notes` : titleOf(docB);
  const none = (why) => ({ result: why, findings: [{ key, kind: 'quantity', status: S.unchecked, title: `The quantities of the ${titleOf(docA)} and the ${titleOf(docB)} were not compared`, detail: why, evidence: [], data: { a: docA.file, b: docB.file } }] });
  const what = delivery ? 'quantities' : 'quantities or prices';
  const has = (x) => x.qty || (x.price && !delivery);
  if (!A.some(has)) return none(`No list of ${what} was found in the ${titleOf(docA)}.`);
  if (!B.some(has)) return none(`No list of ${what} was found in the ${titleOf(docB)}.`);
  // "Visits per year: 4" in the contract and "Units: 2" in the list of equipment: the two columns count different things.
  if (!notes) { const [x, y] = [visitsOnly(docA), visitsOnly(docB)]; if (x !== y && [x ? docB : docA].every((d) => countsUnits(d))) return none(`The ${titleOf(x ? docA : docB)} counts visits, the ${titleOf(x ? docB : docA)} counts units.`); }
  const m = matchItems(A, B);
  if (!notes) sameUnit(m.pairs);
  // The summary at the end of the delivery notes repeats them.
  const summed = delivery ? (notes ?? [note]).flatMap((d) => d.sections.flatMap((s) => (s.summary ?? []).map((x) => ({ ...x, d })))) : [];
  if (!m.pairs.length) {
    const w = wholeQuantity(docA, docB);
    if (w) return w;
    return none('The two lists have no goods with the same name.');
  }
  // "70 seats from March" and "15 new seats from August" in one list, 85 seats in the other: the rows of one product belong together.
  if (!delivery) for (const [i, rest] of [[0, m.onlyA], [1, m.onlyB]]) for (const p of m.pairs) {
    const [mine, theirs] = [p[i], p[1 - i]];
    if (!mine.qty || !theirs.qty || same(mine.qty.value, theirs.qty.value)) continue;
    const name = words(theirs.desc);
    const parts = rest.filter((x) => x.qty && !x.optional && (!x.price || !mine.price || eq(x.price, mine.price)) && name.length && name.every((w) => words(x.desc).includes(w)));
    if (!parts.length || !same(round2(parts.reduce((s, x) => s + x.qty.value, mine.qty.value)), theirs.qty.value)) continue;
    p[i] = { ...mine, qty: { ...mine.qty, value: theirs.qty.value } };
    for (const x of parts) rest.splice(rest.indexOf(x), 1);
  }
  const findings = [];
  const good = [];
  let pairsOk = 0;
  if (summed.length && summed.every((x) => same(x.value, x.want))) good.push(...summed.slice(0, 2).map((x) => evidence(x.d, x.at, 0, null, { value: x.value, item: short(x.desc, 80) })));
  findings.push(...summed.filter((x) => !same(x.value, x.want)).map((x) => ({ key: `summary:${x.d.file}:${x.at}`, kind: 'quantity', status: S.disagrees, title: `"${short(x.desc)}": the ${x.across ? 'total' : 'summary'} of the ${titleOf(x.d)} says ${sayNumber(x.value)}, the deliveries add up to ${sayNumber(x.want)}`, detail: x.across ? 'The last column must be the sum of the row.' : 'The summary must be the sum of the deliveries.', calc: `${x.parts.map((v) => sayNumber(v)).join(' + ')} = ${sayNumber(x.want)}`, evidence: [evidence(x.d, x.at, 0, null, { value: x.value, item: short(x.desc, 80) })], data: { doc: x.d.file, item: x.desc } })));
  const prices = [];
  const back = []; // units of a credit note
  const offs = [];
  // A discount that stands under the bill is not in the prices of its rows.
  const off = docA.type === 'price_schedule' && !docB.sections.some((s) => s.sums.some((x) => x.kind === 'discount')) ? deals.map(listOff).find(Boolean) ?? null : null;
  const E = (doc, x, what) => evidence(doc, (x[what] ?? {}).at ?? x.at, 0, null, { value: x[what]?.value ?? null, item: short(x.desc || x.code, 80) });
  for (const [x0, y] of m.pairs) {
    const tier = tierPrice(x0, y);
    const x = tier ? { ...x0, price: tier.price } : x0;
    // Two papers can speak of one delivery: then one of them has the full quantity.
    if (notes && x.qty && y.qty && y.parts.length > 1) {
      const full = y.parts.find((p) => same(p.value, x.qty.value));
      const from = y.parts.map((p) => evidence(p.d, p.at, 0, null, { value: p.value, item: short(y.desc, 80) }));
      const sum = `${y.parts.map((p) => sayNumber(p.value)).join(' + ')} = ${sayNumber(y.qty.value)}`;
      if (full || same(y.qty.value, x.qty.value)) { good.push(E(docA, x, 'qty'), ...(full ? [evidence(full.d, full.at)] : from)); pairsOk++; continue; }
      const d = round2(x.qty.value - y.qty.value);
      const money = x.price && !x.free ? round2(d * x.price.value) : null;
      // More than ordered: somebody must decide whether the rest is kept. More than billed can be a bill for a part.
      findings.push({ key: `${key}:${fold(x.desc)}`, kind: 'delivery', status: d > 0 ? S.disagrees : S.look, soft: docA.type === 'invoice', title: d > 0 ? `"${short(x.desc || x.code)}": ${sayNumber(x.qty.value)} in the ${titleOf(docA)}, ${sayNumber(y.qty.value)} delivered. ${plural(d, 'unit')} fewer` : `"${short(x.desc || x.code)}": ${sayNumber(y.qty.value)} delivered, ${sayNumber(x.qty.value)} in the ${titleOf(docA)}`, detail: `${plural(y.parts.length, 'delivery note')} added up.${d > 0 && money ? ` The ${plural(d, 'unit')} not delivered cost ${sayMoney(money, x.price.currency ?? docA.currency)} without VAT.` : ''}`, calc: `${sum}; ${sayNumber(x.qty.value)} - ${sayNumber(y.qty.value)} = ${sayNumber(d)}`, evidence: [E(docA, x, 'qty'), ...from], data: { a: docA.file, b: docB.file, item: x.desc, billed: x.qty.value, got: y.qty.value, short: d, money, currency: x.price?.currency ?? docA.currency } });
      continue;
    }
    // "Exercise bike B5" and "Exercise bike B6": all words are the same, and the model is another one
    const [mx, my] = [x, y].map((z) => [...(z.desc ?? '').matchAll(/(?<![\p{L}\d])\p{Lu}{1,4}[- ]?\d{1,5}\p{Lu}?(?![\p{L}\d])/gu)].map((m) => m[0].replace(/[- ]/g, '')));
    if (mx.length === 1 && my.length === 1 && mx[0] !== my[0] && mx[0].replace(/\d+/g, '9') === my[0].replace(/\d+/g, '9')) {
      const rest = (z) => fold((z.desc ?? '').replace(/(?<![\p{L}\d])\p{Lu}{1,4}[- ]?\d{1,5}\p{Lu}?(?![\p{L}\d])/gu, ' ')).split(' ').filter(Boolean).join(' ');
      if (rest(x).length > 3 && rest(x) === rest(y)) findings.push({ key: `model:${docA.file}|${docB.file}:${fold(x.desc)}`, kind: 'quantity', status: S.disagrees, title: `"${short(x.desc || x.code)}" in the ${titleOf(docA)} is "${short(y.desc || y.code)}" in the ${titleOf(docB)}`, detail: 'The two papers name two different goods, or one of the numbers is wrong.', evidence: [E(docA, x, x.qty ? 'qty' : 'price'), E(docB, y, y.qty ? 'qty' : 'price')], data: { a: docA.file, b: docB.file, item: x.desc, what: 'model' } });
    }
    if (notes) { const one = y.parts?.[0]; if (one) { docB = one.d; note = one.d; } }
    // One name, two models: "Air conditioner AC-240" and "Air conditioner AC-180". Two firms can number their goods in two ways: then no code is the same.
    if (x.code && y.code && fold(x.code) !== fold(y.code) && !x.model && fold(x.desc) === fold(y.desc)) {
      const plan = (s) => s.toUpperCase().replace(/[^\p{L}\p{N}]/gu, '').replace(/\d+/g, '9');
      const label = (z) => fold(z.line?.codeLabel ?? '');
      const kin = label(x) === label(y) && plan(x.code) === plan(y.code) && /\d/.test(x.code) && !/^\d{1,3}$/.test(x.code);
      if (kin && (/model|موديل|طراز/.test(label(x)) || m.pairs.some(([p, q]) => p !== x && p.code && fold(p.code) === fold(q.code)) || (m.pairs.length === 1 && x.code.replace(/\d/g, '') === y.code.replace(/\d/g, '')))) findings.push({ key: `model:${docA.file}|${docB.file}:${fold(x.desc)}`, kind: 'quantity', status: S.disagrees, title: `"${short(x.desc || x.code)}" is ${x.code} in the ${titleOf(docA)} and ${y.code} in the ${titleOf(docB)}`, detail: 'The two papers name two different goods, or one of the numbers is wrong.', evidence: [evidence(docA, x.line.codeAt ?? x.at, 0, null, { item: short(x.desc, 80) }), evidence(docB, y.line.codeAt ?? y.at, 0, null, { item: short(y.desc, 80) })], data: { a: docA.file, b: docB.file, item: x.desc } });
    }
    // The contract gives 10% off the price list, and the bill must have the price after it.
    if (off && x.price && y.price && !y.discount) {
      const want1 = round2(x.price.value * (1 - off.value / 100));
      const E3 = [E(docA, x, 'price'), E(docB, y, 'price'), evidence(off.doc, off.at, off.s, off.e)];
      if (near(y.price.value, want1, 0.011)) { offs.push(...E3); offs.first ??= `${sayNumber(x.price.value, 2)} - ${sayPct(off.value)} = ${sayNumber(want1, 2)}`; }
      else findings.push({ key: `price:${docA.file}|${docB.file}:${fold(x.desc)}`, kind: 'price', status: S.disagrees, title: `"${short(x.desc || x.code)}": the price must be ${sayMoney(want1, x.price.currency ?? docA.currency)}, and the ${titleOf(docB)} has ${sayMoney(y.price.value, y.price.currency ?? docB.currency)}`, detail: `The ${titleOf(off.doc)} gives ${sayPct(off.value)} off the price list.`, calc: `${sayNumber(x.price.value, 2)} - ${sayPct(off.value)} = ${sayNumber(want1, 2)}`, evidence: E3, data: { a: docA.file, b: docB.file, item: x.desc, pa: want1, pb: y.price.value, off: true } });
      continue;
    }
    // "120.00 less 10%" in the order and "Price after discount 108.00" in the invoice is one price.
    const paid = (z) => (z.discount && z.price ? round2(z.discount.percent ? z.price.value * (1 - z.discount.value / 100) : z.qty ? z.price.value - z.discount.value / z.qty.value : z.price.value) : null);
    const less = x.price && y.price && [paid(x) ?? x.price.value, paid(y) ?? y.price.value];
    if (less && (x.discount || y.discount) && !(x.discount && y.discount && eq(x.price, y.price)) && near(less[0], less[1], 0.011)) prices.push(E(docA, x, 'price'), E(docB, y, 'price'));
    else if (x.price && y.price && !eq(x.price, y.price) && (guess(docA, x) || guess(docB, y))) {
      // "Estimated price" in a request: the real price can be lower. A higher one is worth a look.
      const [est, real, dE, dR] = guess(docA, x) ? [x, y, docA, docB] : [y, x, docB, docA];
      if (real.price.value > est.price.value * 1.001) findings.push({ key: `price:${docA.file}|${docB.file}:${fold(x.desc)}`, kind: 'price', status: S.look, soft: true, title: `"${short(x.desc || x.code)}": the price is ${sayNumber(real.price.value, 2)} in the ${titleOf(dR)}, the estimate in the ${titleOf(dE)} was ${sayNumber(est.price.value, 2)}`, detail: 'The request gives only an estimate.', evidence: [E(docA, x, 'price'), E(docB, y, 'price')], data: { a: docA.file, b: docB.file } });
    } else if (x.price && y.price && !eq(x.price, y.price)) {
      findings.push({ key: `price:${docA.file}|${docB.file}:${fold(x.desc)}`, kind: 'price', status: S.disagrees, title: `"${short(x.desc || x.code)}": the unit price is ${sayMoney(x.price.value, x.price.currency ?? docA.currency)} in the ${titleOf(docA)} and ${sayMoney(y.price.value, y.price.currency ?? docB.currency)} in the ${titleOf(docB)}`, detail: tier ? `The ${titleOf(docA)} has ${tier.all.length} prices for it: ${list(tier.all.map((p) => sayNumber(p.value, 2)))}.${tier.fit ? ` For ${sayNumber(y.qty.value)} units it is ${sayNumber(tier.price.value, 2)}.` : ''}` : 'The two unit prices must be the same.', calc: `${sayNumber(y.price.value, 2)} - ${sayNumber(x.price.value, 2)} = ${sayNumber(round2(y.price.value - x.price.value), 2)}`, evidence: [E(docA, x, 'price'), E(docB, y, 'price')], data: { a: docA.file, b: docB.file, item: x.desc, pa: x.price.value, pb: y.price.value, effect: y.qty ? round2((y.price.value - x.price.value) * y.qty.value) : null } });
    } else if (x.price && y.price) prices.push(E(docA, x, 'price'), E(docB, y, 'price'));
    // The delivery note also tells how many units were ordered.
    const told0 = docB.type === 'delivery_note' && docA.type !== 'delivery_note' && !(notes?.length > 1) ? y.line?.qtyOrdered : null;
    // A bill for the 56 that came out of 60 is right. A bill for 36 when 30 were ordered is not.
    const told = told0 && docA.type === 'invoice' && x.qty && told0.value > x.qty.value ? null : told0;
    if (told && x.qty && !same(told.value, x.qty.value) && y.qty && !same(told.value, y.qty.value)) findings.push({ key: `${key}:ordered:${fold(x.desc)}`, kind: 'quantity', status: S.disagrees, title: `"${short(x.desc || x.code)}": ${sayNumber(x.qty.value)} in the ${titleOf(docA)}, and the ${titleOf(docB)} says that ${sayNumber(told.value)} were ordered`, detail: 'The delivery note speaks of the same order.', calc: null, evidence: [E(docA, x, 'qty'), evidence(docB, told.at, 0, null, { value: told.value, item: short(y.desc, 80) })], data: { a: docA.file, b: docB.file, item: x.desc } });
    if (!x.qty || !y.qty) continue;
    let want = x.qty.value;
    let by = null;
    if (!same(want, y.qty.value) && !delivery) {
      for (const am of amendments) {
        const it = matchItems([x], itemsOf(am, (l) => l.qtyNew ?? l.qtyDelta ?? l.qty)).pairs[0]?.[1];
        if (!it?.qty) continue;
        const v = it.line.qtyNew ? it.line.qtyNew.value : it.line.qtyDelta ? want + it.line.qtyDelta.value : null;
        const ways = v !== null ? [v] : [it.qty.value, want + it.qty.value];
        const hit = ways.find((z) => same(z, y.qty.value));
        want = hit ?? ways[0];
        by = { am, it, hit: hit !== undefined };
      }
    }
    if (same(x.qty.value, y.qty.value)) { good.push(E(docA, x, 'qty'), E(docB, y, 'qty')); pairsOk++; } else if (by?.hit) {
      findings.push({ key: `${key}:${fold(x.desc)}`, kind: 'quantity', status: S.explained, title: `"${short(x.desc || x.code)}": ${sayNumber(x.qty.value)} in the ${titleOf(docA)}, ${sayNumber(y.qty.value)} in the ${titleOf(docB)}`, detail: `Explained by the ${titleOf(by.am)} ("${by.am.file}").`, explainedBy: [by.am.file], evidence: [E(docA, x, 'qty'), evidence(by.am, by.it.qty.at, 0, null, { value: by.it.qty.value, item: short(by.it.desc, 80) }), E(docB, y, 'qty')], data: { a: docA.file, b: docB.file, item: x.desc, effect: x.price ? round2((y.qty.value - x.qty.value) * x.price.value) : null } });
    } else if (note) {
      const [n, i] = note === docB ? [y, x] : [x, y];
      const got = n.qty.value;
      const billed = i.qty.value;
      const p = i.price ?? null;
      const d = round2(billed - got);
      const money = p && !x.free && !y.free ? round2(d * p.value) : null;
      // The units that went back stand in a credit note.
      const paidBack = d > 0 ? credits.flatMap((c) => itemsOf(c).map((z) => ({ c, z }))).find(({ z }) => z.qty && same(z.qty.value, d) && (fold(z.code) && fold(z.code) === fold(i.code) || likeness(z.desc, i.desc) >= 0.5)) : null;
      if (paidBack) { findings.push({ key: `${key}:${fold(x.desc)}`, kind: 'delivery', status: S.explained, title: `"${short(i.desc || i.code)}": ${sayNumber(billed)} in the ${titleOf(bill)}, ${sayNumber(got)} kept`, detail: `Explained by the ${titleOf(paidBack.c)}: ${plural(d, 'unit')} went back.`, calc: `${sayNumber(billed)} - ${sayNumber(got)} = ${sayNumber(d)}`, explainedBy: [paidBack.c.file], evidence: [E(bill, i, 'qty'), E(note, n, 'qty'), evidence(paidBack.c, paidBack.z.qty.at, 0, null, { value: d })], data: { a: bill.file, b: note.file, item: i.desc } }); continue; }
      findings.push({
        key: `${key}:${fold(x.desc)}`, kind: 'delivery', status: d > 0 ? S.disagrees : S.look, soft: bill.type === 'invoice', title: d > 0 ? `"${short(i.desc || i.code)}": ${sayNumber(billed)} in the ${titleOf(bill)}, ${sayNumber(got)} delivered. ${plural(d, 'unit')} fewer` : `"${short(i.desc || i.code)}": ${sayNumber(got)} delivered, ${sayNumber(billed)} in the ${titleOf(bill)}`,
        detail: d > 0 && money ? `The ${plural(d, 'unit')} not delivered cost ${sayMoney(money, p.currency ?? bill.currency)} without VAT.` : 'The delivery note and the other document give different quantities.',
        calc: `${sayNumber(billed)} - ${sayNumber(got)} = ${sayNumber(d)}${money && d > 0 ? `; ${sayNumber(d)} x ${sayNumber(p.value, 2)} = ${sayNumber(money, 2)}` : ''}`, evidence: [E(bill, i, 'qty'), E(note, n, 'qty')], data: { a: bill.file, b: note.file, item: i.desc, billed, got, short: d, money, currency: p?.currency ?? bill.currency },
      });
    } else {
      if (mode === 'credit' && y.qty.value < want) { back.push(E(docA, x, 'qty'), E(docB, y, 'qty')); continue; }
      const lower = mode === 'within' && y.qty.value < want;
      findings.push({ key: `${key}:${fold(x.desc)}`, kind: 'quantity', status: lower ? S.look : S.disagrees, soft: lower, title: `"${short(x.desc || x.code)}": ${sayNumber(want)} in the ${titleOf(docA)}${by ? ' with the amendment' : ''}, ${sayNumber(y.qty.value)} in the ${titleOf(docB)}`, detail: lower ? 'The invoice has fewer units. It may be for a part of the goods.' : y.summed ? `${y.summed} rows with this name were added up. The two quantities must be the same.` : 'The two quantities must be the same.', calc: `${sayNumber(y.qty.value)} - ${sayNumber(want)} = ${sayNumber(round2(y.qty.value - want))}`, evidence: [E(docA, x, 'qty'), E(docB, y, 'qty')], data: { a: docA.file, b: docB.file, item: x.desc, qa: want, qb: y.qty.value, effect: x.price ? round2((y.qty.value - want) * x.price.value) : null } });
    }
  }
  // Goods that stand in one list only
  const own = (x, d) => (notes && d === docB ? notes.find((n) => n.file === x.doc) ?? d : d);
  const service = (x) => /commission|\btest(?:s|ing)?\b|start-?up|set-?\s?up|configur|\bsupport\b|supervis|project management|consult|\bdesign|\bservice\b|deliver|install|transport|shipping|freight|warrant|maintenance|training|assembl|advance|instal?ment|payment|توصيل|تركيب|نقل|صيانه|تدريب|دفعه/.test(low(x.desc));
  // "50 t mobile crane with operator" and "60 t mobile crane with operator": the same name with another number is another thing.
  if (!delivery) for (const x of [...m.onlyA]) {
    const plain = (d) => words(d).filter((w) => !/\d/.test(w)).join(' ');
    const size = (d) => [...low(d ?? '').matchAll(/(\d+(?:[.,]\d+)?)\s*(\p{L}{0,8}|%)/gu)].map((k) => [k[1], k[2]]);
    const y = m.onlyB.filter((z) => z.desc && x.desc && plain(z.desc) === plain(x.desc) && plain(x.desc).split(' ').length > 1);
    if (y.length !== 1 || x.optional || y[0].optional || m.onlyA.filter((z) => plain(z.desc ?? '') === plain(x.desc)).length > 1) continue;
    const [p, q] = [size(x.desc), size(y[0].desc)];
    const at = p.map((k, i) => i).filter((i) => q[i] && p[i][1] === q[i][1] && p[i][0] !== q[i][0]);
    if (p.length !== q.length || at.length !== 1) continue;
    m.onlyA.splice(m.onlyA.indexOf(x), 1); m.onlyB.splice(m.onlyB.indexOf(y[0]), 1);
    const [d1, d2] = [own(x, docA), own(y[0], docB)];
    findings.push({ key: `${key}:other:${fold(x.desc)}`, kind: 'quantity', status: S.disagrees, title: `"${short(x.desc || x.code)}" in the ${titleOf(d1)} is "${short(y[0].desc)}" in the ${titleOf(d2)}`, detail: 'The names differ in one number, so these can be two different things.', evidence: [evidence(d1, x.at), evidence(d2, y[0].at)], data: { a: docA.file, b: docB.file, item: x.desc, alt: y[0].desc, other: true, sizeA: p[at[0]].join(' '), sizeB: q[at[0]].join(' '), va: x.desc, vb: y[0].desc } });
  }
  for (const [x, inDoc, notIn] of [...m.onlyA.map((x) => [x, docA, docB]), ...m.onlyB.map((x) => [x, docB, docA])]) {
    if (delivery && service(x)) continue;
    if (['within', 'credit'].includes(mode) && inDoc === docA) continue;
    if (x.optional) continue;
    // "Tubs taken back | -15.00 | 22 | -330.00": goods that went back. The note says it in a sentence, if it says it at all.
    if (delivery && inDoc === bill && ((x.price?.value ?? 0) < 0 || (x.amount?.value ?? 0) < 0)) {
      const told = (notes ?? [note]).flatMap((d) => backCounts(d).map((v) => ({ ...v, d })));
      const n = Math.abs(x.qty?.value ?? NaN);
      if (told.length && Number.isFinite(n) && new Set(told.map((v) => v.value)).size === 1) {
        const E2 = [evidence(bill, x.qty.at, 0, null, { value: n, item: short(x.desc, 80) }), evidence(told[0].d, told[0].at, told[0].s, told[0].e, { value: told[0].value })];
        if (same(told[0].value, n)) { good.push(...E2); pairsOk++; continue; }
        findings.push({ key: `${key}:back:${fold(x.desc)}`, kind: 'quantity', status: S.disagrees, title: `"${short(x.desc || x.code)}": ${sayNumber(n)} in the ${titleOf(bill)}, ${sayNumber(told[0].value)} went back by the ${titleOf(told[0].d)}`, detail: 'The two numbers must be the same.', calc: `${sayNumber(n)} - ${sayNumber(told[0].value)} = ${sayNumber(round2(n - told[0].value))}`, evidence: E2, data: { a: docA.file, b: docB.file, item: x.desc, qa: n, qb: told[0].value } });
        continue;
      }
    }
    // "Drums taken back | -12.00", and the contract says "credits AED 12 for each"
    const less0 = x.price?.value < 0 ? x.price : x.amount?.value < 0 && !x.price ? x.amount : null;
    const said0 = less0 && BACK_N.test(low(x.desc ?? '')) ? notIn.facts.find((f) => f.type === 'money' && !f.inGrid && !f.limit && near(f.value, -less0.value, 0.002)) : null;
    if (said0) { prices.push(evidence(inDoc, less0.at, 0, null, { value: less0.value }), ev(notIn, said0)); continue; }
    // "Returned cakes | -30" in the bill: the papers about the return are read in returns.js.
    if (delivery && inDoc === bill && isBackRow(x) && (inDoc === docA ? A : B).some((y) => y !== x && !isBackRow(y))) continue;
    if (isCatalogue(inDoc, notIn)) continue;
    // A price list has more goods than one order takes from it.
    if ((inDoc === docA ? A : B).every((y) => !y.qty && !y.amount) && (inDoc === docA ? B : A).some((y) => y.qty)) continue;
    // "Delivery" is a row with a price in one paper and a charge under the rows in the other one.
    const charge = notIn.sections.flatMap((z) => z.sums).find((z) => z.kind === 'extra' && typeof z.value === 'number' && z.label && fold(z.label) === fold(x.desc ?? ''));
    const sum = x.amount?.value ?? (x.price ? round2(x.price.value * (x.qty?.value ?? 1)) : null);
    if (charge && sum !== null) {
      if (near(sum, charge.value, 0.011)) { prices.push(evidence(inDoc, x.at, 0, null, { value: sum }), evidence(notIn, charge.at, 0, null, { value: charge.value })); continue; }
      findings.push({ key: `price:${docA.file}|${docB.file}:${fold(x.desc)}`, kind: 'price', status: S.disagrees, title: `"${short(x.desc || x.code)}": ${sayMoney(sum, inDoc.currency)} in the ${titleOf(own(x, inDoc))} and ${sayMoney(charge.value, notIn.currency)} in the ${titleOf(notIn)}`, detail: 'The charge must be the same in the two papers.', evidence: [evidence(own(x, inDoc), (x.amount ?? x.price).at, 0, null, { value: sum }), evidence(notIn, charge.at, 0, null, { value: charge.value })], data: { a: inDoc.file, b: notIn.file, item: x.desc, pa: sum, pb: charge.value } });
      continue;
    }
    // Rows without a pair on both sides can be one thing with two names. When only one side has such a row, nobody ordered it or it was forgotten.
    const twin = (notIn === docB ? m.onlyB : m.onlyA).some((y) => !y.optional);
    findings.push({ key: `${key}:only:${fold(x.desc)}`, kind: 'quantity', status: S.look, soft: twin, title: `"${short(x.desc || x.code)}" is in the ${titleOf(own(x, inDoc))} and was not found in the ${notIn === docB ? nameB : titleOf(notIn)}`, detail: twin ? 'It may have another name there.' : 'Every other row has its pair, so this row stands in one of the two lists only.', evidence: [evidence(own(x, inDoc), x.at)], data: { a: docA.file, b: docB.file, item: x.desc, alt: x.alt, only: true, qty: x.qty?.value ?? null, price: x.price?.value ?? null, amount: x.amount?.value ?? (x.qty && x.price ? round2(x.qty.value * x.price.value) : null), effect: x.amount || (x.qty && x.price) ? (inDoc === docB ? 1 : -1) * (x.amount?.value ?? round2(x.qty.value * x.price.value)) : null } });
  }
  // The amendment has a table with this row, or a sentence about it.
  if (amendments.length) findings.forEach((f, i) => {
    if (f.status === S.explained || !['price', 'quantity'].includes(f.kind)) return;
    const am = f.data.only && amendments.find((d) => { const it = matchItems([{ desc: f.data.item, alt: f.data.alt }], itemsOf(d)).pairs[0]?.[1]; return it && (!it.qty || f.data.qty === null || same(it.qty.value, f.data.qty)); });
    if (am) { const it = matchItems([{ desc: f.data.item, alt: f.data.alt }], itemsOf(am)).pairs[0][1]; findings[i] = { ...f, status: S.explained, detail: `Explained by the ${titleOf(am)} ("${am.file}").`, explainedBy: [am.file], evidence: [...f.evidence, evidence(am, it.at)] }; return; }
    findings[i] = explainRow(f, amendments, [...A, ...B]) ?? f;
  });
  const bad = findings.length;
  if (offs.length) findings.push({ key: `${key}:price-off`, kind: 'price', status: S.explained, title: `${plural(offs.length / 3, 'unit price')} ${offs.length === 3 ? 'is' : 'are'} the price of the list less ${sayPct(off.value)}, as the ${titleOf(off.doc)} says`, detail: `Explained by "${off.file}".`, calc: offs.first, explainedBy: [off.file], evidence: offs.slice(0, 6), data: { a: docA.file, b: docB.file } });
  if (prices.length) findings.push({ key: `${key}:price-ok`, kind: 'price', status: S.agrees, title: `${plural(prices.length / 2, 'unit price')} ${prices.length === 2 ? 'is' : 'are'} the same in the ${titleOf(docA)} and the ${titleOf(docB)}`, detail: '', evidence: prices.slice(0, 6), data: { a: docA.file, b: docB.file } });
  if (back.length) findings.push({ key: `${key}:back`, kind: 'quantity', status: S.agrees, title: `The ${titleOf(docB)} has not more units than the ${titleOf(docA)}`, detail: '', evidence: back.slice(0, 6), data: { a: docA.file, b: docB.file } });
  if (good.length) findings.push({ key: `${key}:ok`, kind: delivery ? 'delivery' : 'quantity', status: S.agrees, title: `${plural(pairsOk, 'item')} ${pairsOk === 1 ? 'has' : 'have'} the same quantity in the ${titleOf(docA)} and the ${nameB}`, detail: '', evidence: good.slice(0, 8), data: { a: docA.file, b: docB.file } });
  return { result: bad ? findings.filter((f) => f.status !== S.agrees).map((f) => f.title).join('; ') + '.' : `${plural(m.pairs.length, 'item')} compared. ${[good.length && 'quantities', prices.length && 'unit prices'].filter(Boolean).map((x, i) => (i ? x : cap(x))).join(' and ') || 'Nothing to compare'} agree.`, findings, higher: findings.some((f) => f.kind === 'quantity' && f.status === S.disagrees && f.data.qb > f.data.qa) };
}

// "Weight, kg" week by week in a statement, and one row "Laundry, September | 1,620 kg" in the bill: the sum of the statement is the quantity of the bill.
function wholeQuantity(docA, docB) {
  const [bill, sheet] = docB.type === 'invoice' ? [docB, docA] : docA.type === 'invoice' ? [docA, docB] : [];
  if (!bill || !['record', 'unknown', 'annex', 'price_schedule', 'people_list'].includes(sheet.type)) return null;
  const one = (d) => { const l = d.sections.filter((s) => s.kind !== 'other' && s.at.qty >= 0 && s.lines.some((x) => x.qty && !x.cancelled)); return l.length === 1 ? l[0] : null; };
  const [s, t] = [one(bill), one(sheet)];
  if (!s || !t || t.at.price >= 0) return null;
  const mine = s.lines.filter((l) => l.qty && !l.cancelled);
  const rows = t.lines.filter((l) => l.qty && !l.cancelled);
  const w = (x) => new Set(fold(x.cols[x.at.qty].label ?? '').split(' ').filter((y) => y.length > 2 || /kg|كغ|m2/.test(y)));
  const [ws, wt] = [w(s), w(t)];
  if (mine.length !== 1 || rows.length < 2 || ![...ws].some((x) => wt.has(x) && !/^(?:qty|quantity|number|count|الكميه|كميه|العدد|عدد)$/.test(x))) return null;
  const sum = round2(rows.reduce((a, l) => a + l.qty.value, 0));
  const ok = same(sum, mine[0].qty.value);
  const all = t.sums.find((x) => typeof x.qty === 'number' && x.qtyAt);
  const e = [evidence(bill, mine[0].qty.at, 0, null, { value: mine[0].qty.value }), evidence(sheet, all?.qtyAt ?? rows[rows.length - 1].qty.at, 0, null, { value: sum })];
  const title = ok ? `The quantity in the ${titleOf(bill)} is the sum of the rows in "${sheet.file}"` : `The ${titleOf(bill)} says ${sayNumber(mine[0].qty.value)}, the rows in "${sheet.file}" add up to ${sayNumber(sum)}`;
  return { result: `${title}.`, findings: [{ key: `qty-all:${docA.file}|${docB.file}`, kind: 'quantity', status: ok ? S.agrees : S.disagrees, title, detail: '', calc: `${rows.slice(0, 8).map((l) => sayNumber(l.qty.value)).join(' + ')}${rows.length > 8 ? ' + ...' : ''} = ${sayNumber(sum)}`, evidence: e, data: { a: docA.file, b: docB.file } }] };
}

// A quantity in a sentence against the table: "20 laptops" and a row "Laptop, 14 inch | 25"
// "حاسوباً محمولاً" and "حاسوب محمول", "الطابعة" and "طابعة" are the same words.
const bareWords = (s) => words(s).map((w) => (/^[\u0621-\u064A]/.test(w) ? w.replace(/^ال(?=\p{L}{3})/u, '').replace(/(?<=\p{L}{3})ات$/u, 'ه').replace(/(?<=\p{L}{3})ا$/u, '') : w));

// "The price of one printer is AED 900" and 950 in the table
function textPrices(doc, tableDoc, items) {
  const out = [];
  for (const f of doc.facts) {
    if (f.type !== 'money' || f.inGrid || f.limit || f.value <= 0) continue;
    const g = passageOf(doc, f.at);
    const m = /(?:price|cost|rate) (?:of|for) (?:(?:an?|one|each|every|the|a single) )?([^.;:\d]{3,40}?)\s*(?:is|:|=|will be|amounts to)\s*(?:[A-Z]{3}\s*)?$|(?:^|[\s.:])و?سعر ((?:ال)?[^.;:\d]{3,40}?)\s*(?:هو|:|=|يبلغ)?\s*$/iu.exec(g.text.slice(0, f.s).slice(-90));
    if (!m) continue;
    const w = bareWords(m[1] ?? m[2]).filter((x) => !['واحد', 'واحده', 'one', 'single'].includes(x));
    if (!w.length) continue;
    const hit = items.filter((x) => { const d = bareWords(x.desc); return x.price && w.every((a) => d.includes(a)); });
    if (hit.length === 1) out.push({ f, x: hit[0], ok: same(hit[0].price.value, f.value) });
  }
  return out;
}

// "Cleaning of pool walls" is a kind of cleaning, "Pool pump, 2 kW" is a pump. In Arabic the first word names the thing.
const headWords = (desc) => (desc ?? '').split(/\n|\s\/\s|(?<=[A-Za-z0-9)])\s+(?=[\u0621-\u064A])|(?<=[\u0621-\u064A])\s+(?=[A-Za-z])/).flatMap((x) => { const w = bareWords(x.split(/[,،;(:]|\s(?:of|for|with|in|from|to|without)\s/i)[0]).filter((y) => /\p{L}{3}/u.test(y)); return w.length <= 2 ? w : /[\u0621-\u064A]/.test(x) ? [w[0]] : [w[w.length - 1]]; });

const guess = (d, x) => { if (d.type !== 'purchase_request') return false; const s = d.sections.find((y) => y.lines.includes(x.line)); return !!s && s.at.price >= 0 && /estimat|approx|budget|expected|planned|about|تقدير|متوقع|تقريب/.test(low(s.cols[s.at.price].label ?? '')); };

// The number at the start of a paragraph, when the paragraphs next to it have the numbers before and after it
const startNo = (t) => { const m = /^\s*(\d{1,2})[.)]?\s+(?=[\p{Lu}\u0621-\u064A])/u.exec(normal(t).n); return m ? Number(m[1]) : null; };
function clauseNo(doc, g, f) {
  if (g.text.slice(0, f.s).trim() || startNo(g.text) !== f.value) return false;
  const all = doc.passages.filter((x) => !x.table === !g.table).map((x) => startNo(x.text));
  const others = new Set(all.filter((n) => n !== null));
  return others.has(f.value - 1) || (others.has(f.value + 1) && others.has(1));
}

export function compareTextQuantities(doc, tableDoc) {
  const items = itemsOf(tableDoc).filter((x) => x.qty && !x.cancelled);
  const findings = [];
  const good = [];
  // "The first delivery has 30 desks", "5 desks for each room" next to the document's own table: a part of the quantity
  const PART = /\b(?:first|second|third|fourth|each|every|per|rest|remaining|spare|batch|delivery|phase|floor|room|instalment|half|parts?(?= (?:\d|one|two|three|[a-d]\b))|(?:section|lot|stage|package|chapter|volume)(?= \d))\b|(?:ال)?(?:جزء|مرحله|مجلد|قسم)|الاولي|الثانيه|الثالثه|لكل|كل |دفعه|الباقي|المتبقي|احتياط/;
  // The numbers of one noun in one sentence
  const partsOf = (f, nounAt, noun) => { const g = passageOf(doc, f.at); const line = lineAt1(g.text, f.s); return doc.facts.filter((x) => x.at === f.at && !x.inGrid && ['number', 'count'].includes(x.type) && Number.isInteger(x.value) && x.value > 1 && lineAt1(g.text, x.s) === line && nounAt(x).includes(noun)); };
  for (const f of doc.facts) {
    if (doc === tableDoc && ['number', 'count'].includes(f.type) && !f.inGrid && PART.test(low((passageOf(doc, f.at)?.text ?? '').slice(0, f.s).split(/[.;:\n](?=\s|$)/).pop() + ' ' + (passageOf(doc, f.at)?.text ?? '').slice(f.e).split(/[.;:\n](?=\s|$)/)[0]))) continue;
    // "4 interpreters" in the contract and the row "Interpreters | 4" in the offer
    const crew = f.role === 'headcount' && doc !== tableDoc && ['quote', 'price_schedule', 'annex'].includes(tableDoc.type) && items.some((x) => bareWords(x.desc).length === 1 && bareWords(x.desc)[0] === bareWords(f.noun ?? '').pop());
    if (f.inGrid || !['number', 'count'].includes(f.type) || (f.role === 'headcount' && !crew) || f.limit || !Number.isInteger(f.value) || f.value < 2) continue;
    const g = passageOf(doc, f.at);
    if (!g || (g.table && !['contract', 'order', 'purchase_order'].includes(doc.type))) continue;
    // "2 Transport.", "3 Storage.": the number of a clause
    if (clauseNo(doc, g, f)) continue;
    // "Wall paint, two coats": the number is a part of the name.
    if (items.some((x) => fold(x.desc).includes(fold(g.text.slice(f.s, (f.core?.[1] ?? f.e) + 8)).trim()))) continue;
    // "60 × 60", "100 watt", "250 ml": a size, not a quantity
    if (/\d\s*(?:cm|mm|m)?\s*[x×*]\s*$/i.test(g.text.slice(0, f.s)) || /^\s*(?:(?:cm|mm|m)?\s*[x×*]\s*\d|(?:cm|mm|ml|kg|gb|tb|w|kw|watts?|litres?|liters?|inch(?:es)?|grams?|واط|سم|مم|مل|كغ|لتر|بوصة|غرام)(?![\p{L}]))/iu.test(g.text.slice(f.core?.[1] ?? f.e))) continue;
    const q = evidence(doc, f.at, f.s, f.e);
    if (/\b(?:per|each|every|spare|replacement|additional|at least|up to|more|within)\b/i.test(q.quote.replace(/\bspare parts?\b/gi, ' '))) continue;
    const after = bareWords(g.text.slice(f.core?.[1] ?? f.e, (f.core?.[1] ?? f.e) + 60).split(/[.,;:،؛\n]|\s+و(?=\S)|\s(?:بحال|بشكل|سليم)|\s(?:في|من|الي|إلى|على|لل|مع|خلال)(?=\s)|\b(?:and|in|for|to|at|on|by|with|of the)\b/i)[0]).slice(0, 5);
    // "700 metres of fence": the unit is not a part of the name.
    while (after.length > 1 && /^(?:met(?:re|er)|piece|unit|box|boxe|pack|set|pair|roll|bag|kg|ton|tonne|litre|liter|pcs|متر|قطعه|وحده|صندوق|عبوه)$/.test(after[0])) after.shift();
    if (!after.length) continue;
    const hit = items.filter((x) => { const w = bareWords(x.desc); const n = after.filter((a) => (a.length > 3 || /\d/.test(a)) && w.includes(a)).length; return n >= 2 || (n === 1 && after.length === 1 && headWords(x.desc).includes(after[0])) || (w.length === 1 && w[0] === after[0] && w[0].length > 3); });
    if (!hit.length && crew) continue;
    if (!hit.length) {
      // "45 machines" in the text, a list of machines with 45 units in all
      const all = items.reduce((s, x) => s + x.qty.value, 0);
      const heads = tableDoc.sections.filter((s) => s.kind === 'items' && s.at.qty >= 0);
      const named = heads.length === 1 ? new Set(Object.values(heads[0].cols).map((c) => c.label ?? '').concat((tableDoc.tables.find((t) => t.id === heads[0].table)?.rows[heads[0].head] ?? []).map((id) => (id ? passageOf(tableDoc, id).text : ''))).flatMap((x) => x.split(/\s+/).map(stem)).filter(Boolean)) : new Set();
      // "240 standard pages": the word of the heading can be the second one.
      const nounAt = (x) => (g.text.slice(x.core?.[1] ?? x.e).split(/[.,;:،؛()\n]|\s(?:in|for|to|at|on|by|with|from|of|and|في|من|على|إلى|مع)\s/)[0].match(/[\p{L}]{4,}/gu) ?? []).slice(0, 3).map(stem);
      const noun = nounAt(f).find((w) => named.has(w)) ?? nounAt(f)[0] ?? '';
      if (!noun || items.length < 2 || heads.length !== 1 || !Object.values(heads[0].cols).map((c) => c.label ?? '').concat((tableDoc.tables.find((t) => t.id === heads[0].table)?.rows[heads[0].head] ?? []).map((id) => (id ? passageOf(tableDoc, id).text : ''))).some((x) => x.split(/\s+/).some((w) => stem(w) === noun))) continue;
      // Two rows of one product, "70 seats" and "15 new seats": the text can speak of one of them.
      const one = items.find((x) => same(x.qty.value, f.value));
      const alike = items.every((x) => bareWords(x.desc).slice(0, 2).join(' ') === bareWords(items[0].desc).slice(0, 2).join(' '));
      if (one && alike && !same(all, f.value)) good.push(q, evidence(tableDoc, one.qty.at, 0, null, { value: f.value }));
      else if (same(all, f.value)) good.push(q, evidence(tableDoc, items[items.length - 1].qty.at, 0, null, { value: all }));
      else if (partsOf(f, nounAt, noun).length > 1) {
        // "part 1, 100 pages, and part 2, 140 pages": the parts together are the number of the list.
        const l = partsOf(f, nounAt, noun);
        const sum = l.reduce((s, x) => s + x.value, 0);
        if (f !== l[0]) continue;
        if (same(sum, all)) good.push(q, evidence(tableDoc, items[items.length - 1].qty.at, 0, null, { value: all }));
        else if (sum > all * 0.5 && sum < all * 2) findings.push({ key: `textqty-all:${doc.file}:${f.at}:${f.s}|${tableDoc.file}`, kind: 'quantity', status: S.disagrees, title: `The parts in the text add up to ${sayNumber(sum)}, the list "${tableDoc.file}" has ${sayNumber(all)}`, detail: 'All rows of the list were added up.', calc: `${l.map((x) => sayNumber(x.value)).join(' + ')} = ${sayNumber(sum)}`, evidence: [q, ...l.slice(1, 3).map((x) => evidence(doc, x.at, x.s, x.e)), evidence(tableDoc, items[items.length - 1].qty.at, 0, null, { value: all })], data: { a: doc.file, b: tableDoc.file } });
      }
      else if (f.value < all && PART.test(low(lineAt1(g.text, f.s)))) continue;
      else if (f.value > all * 0.5 && f.value < all * 2) findings.push({ key: `textqty-all:${doc.file}:${f.at}:${f.s}|${tableDoc.file}`, kind: 'quantity', status: S.disagrees, title: `The text says ${sayNumber(f.value)} ${low(g.text.slice(f.core?.[1] ?? f.e).trim().split(/[\s.,;]/)[0])}, the list "${tableDoc.file}" has ${sayNumber(all)}`, detail: 'All rows of the list were added up.', calc: `${items.slice(0, 8).map((x) => sayNumber(x.qty.value)).join(' + ')}${items.length > 8 ? ' + ...' : ''} = ${sayNumber(all)}`, evidence: [q, evidence(tableDoc, items[0].qty.at, 0, null, { value: items[0].qty.value, item: short(items[0].desc, 80) })], data: { doc: doc.file, b: tableDoc.file } });
      continue;
    }
    // "129 pages" in the text and "Book of 192 pages | 2,000" in the table: the number in the name, not the quantity
    const inName = hit.map((x) => [...x.desc.matchAll(/(?<![\d.,])(\d[\d,]*)\s+(\p{L}+)/gu)].find((m) => bareWords(m[2])[0] === after[0])).filter(Boolean);
    if (inName.length === hit.length) {
      const v = Number(inName[0][1].replace(/,/g, ''));
      if (hit.length === 1 && v > 1 && Math.max(v, f.value) <= 2 * Math.min(v, f.value)) findings.push({ key: `textqty:${doc.file}:${f.at}:${f.s}|${tableDoc.file}`, kind: 'quantity', status: S.disagrees, title: `The text says ${sayNumber(f.value)} ${/^\s*([\p{L}-]+)/u.exec(g.text.slice(f.core?.[1] ?? f.e))?.[1] ?? after[0]}, the row in the table says ${inName[0][0]}`, detail: `The text is in the ${titleOf(doc)}, the table is in the ${titleOf(tableDoc)}.`, evidence: [q, evidence(tableDoc, hit[0].descAt ?? hit[0].qty.at)], data: { item: short(hit[0].desc, 80) } });
      continue;
    }
    // "18 rooms x 3 nights | 54": the number is a part of the quantity of its own row.
    const mult = (t, x) => { const m = /(\d+)\s*(?:[\p{L}-]+\s*){0,3}?[x×*]\s*(\d+)/iu.exec(t ?? ''); return m && [m[1], m[2]].map(Number).includes(f.value) && same(x.qty.value, Number(m[1]) * Number(m[2])); };
    if (hit.some((x) => mult(g.text, x) || mult(x.desc, x))) { good.push(q); continue; }
    // "We deliver 100 seats on 30 June and 160 seats on 18 July": the parts make the whole quantity.
    const whole = hit.reduce((s, x) => s + x.qty.value, 0);
    const [from, to] = [Math.max(0, ...[...g.text.slice(0, f.s).matchAll(/[.;\n](?=\s|$)/g)].map((m) => m.index + 1)), f.e + (g.text.slice(f.e).search(/[.;\n](?=\s|$)/) + 1 || g.text.length)];
    const twins = doc.facts.filter((x) => x.at === f.at && !x.inGrid && ['number', 'count'].includes(x.type) && x.s >= from && x.e <= to && bareWords(g.text.slice(x.core?.[1] ?? x.e, (x.core?.[1] ?? x.e) + 30))[0] === after[0]);
    if (twins.length > 1 && twins.every((x) => x.value < whole) && same(twins.reduce((s, x) => s + x.value, 0), whole)) { good.push(q, evidence(tableDoc, hit[0].qty.at, 0, null, { value: hit[0].qty.value, item: short(hit[0].desc, 80) })); continue; }
    // "We confirm 250 seats" over an order for 260 seats in two rows
    const list1 = hit.length > 1 && doc.type !== 'letter' && doc !== tableDoc && LISTED1.test(low(g.text.slice(from, to))) && !/\d{4}/.test(g.text.slice(f.e, to));
    const says = (list1 && !same(f.value, whole) && f.value > whole * 0.5 && f.value < whole * 2) || hit.length > 1 && hit.length === items.length && doc !== tableDoc && !same(f.value, whole) && f.value > whole * 0.5 && f.value < whole * 2 && /\b(?:confirm|order|deliver|supply|buy|sell)\w*\s+(?:you\s+)?$|(?:نوكد|نورد|نطلب|توريد)\s+$/.test(low(g.text.slice(0, f.s))) && !/\d{4}|\bon\b|\bby\b/.test(g.text.slice(f.e, to));
    if (says) { findings.push({ key: `textqty:${doc.file}:${f.at}:${f.s}|${tableDoc.file}`, kind: 'quantity', status: S.disagrees, title: `The text says ${sayNumber(f.value)} ${/^\s*([\p{L}-]+)/u.exec(g.text.slice(f.core?.[1] ?? f.e))?.[1] ?? after[0]}, the table has ${sayNumber(whole)} in ${plural(hit.length, 'row')}`, detail: `The text is in the ${titleOf(doc)}, the table is in the ${titleOf(tableDoc)}.`, calc: `${hit.map((x) => sayNumber(x.qty.value)).join(' + ')} = ${sayNumber(whole)}`, evidence: [q, evidence(tableDoc, hit[0].qty.at, 0, null, { value: hit[0].qty.value, item: short(hit[0].desc, 80) })], data: { a: doc.file, b: tableDoc.file } }); continue; }
    const ok = hit.find((x) => same(x.qty.value, f.value)) ?? (hit.length > 1 && same(hit.reduce((s, x) => s + x.qty.value, 0), f.value) ? hit[0] : null);
    // "two sealing machines SM-5" in the text and "Sealing machine SM-4 | 2" in the table: the number is right, the model is another one
    const model = (t) => [...t.matchAll(/(?<![\p{L}\d-])(\p{Lu}{1,5}[- ]?)(\d{1,5}\p{Lu}{0,2})(?![\p{L}\d.,-]*\d)/gu)].map((m) => ({ lead: m[1].replace(/[- ]/g, ''), code: m[0].replace(/[- ]/g, ''), raw: m[0], s: m.index }));
    const own2 = g.text.slice(f.core?.[1] ?? f.e, (f.core?.[1] ?? f.e) + 60).split(/[.,;:،؛\n]|\b(?:and|as|in|for|to|at|on|by|with|from)\b|\s(?:و|في|من|الي|إلى|على|مع)(?=\s|\S*\d)/i)[0];
    const [m1, m2] = [model(own2), ok ? model(ok.desc) : []];
    if (ok && hit.length === 1 && doc !== tableDoc && m1.length === 1 && m2.length === 1 && m1[0].lead === m2[0].lead && m1[0].code !== m2[0].code && !items.some((x) => x !== ok && model(x.desc).some((z) => z.code === m1[0].code))) {
      const s1 = (f.core?.[1] ?? f.e) + m1[0].s;
      findings.push({ key: `textmodel:${doc.file}:${f.at}:${f.s}|${tableDoc.file}`, kind: 'quantity', status: S.disagrees, title: `The text says ${m1[0].raw}, the table says ${m2[0].raw}: "${short(ok.desc)}"`, detail: `The text is in the ${titleOf(doc)}, the table is in the ${titleOf(tableDoc)}.`, evidence: [evidence(doc, f.at, s1, s1 + m1[0].raw.length, { value: m1[0].raw }), evidence(tableDoc, ok.descAt ?? ok.qty.at, 0, null, { value: m2[0].raw })], data: { doc: doc.file, b: tableDoc.file, item: short(ok.desc, 80) } });
      continue;
    }
    if (ok) { good.push(q, evidence(tableDoc, ok.qty.at, 0, null, { value: ok.qty.value, item: short(ok.desc, 80) })); continue; }
    // A letter can speak of a part of the goods, of broken ones or of more of them: only worth a look.
    if (doc.type === 'letter' && (hit.length > 1 || /\b(?:more|other|broken|missing|damaged|wrong|of (?:the|them|these)|first|second|rest|each|every|per|instead|new|extra|additional|only)\b|اخري|ناقص|مكسور|تالف|بدلا|اضافي|فقط|لكل/.test(low(g.text.slice(from, to))))) continue;
    findings.push({ key: `textqty:${doc.file}:${f.at}:${f.s}|${tableDoc.file}`, kind: 'quantity', status: hit.length === 1 && doc.type !== 'letter' ? S.disagrees : S.look, soft: true, title: `The text says ${sayNumber(f.value)}, the table says ${sayNumber(hit[0].qty.value)}: "${short(hit[0].desc)}"`, detail: `The text is in the ${titleOf(doc)}, the table is in the ${titleOf(tableDoc)}.`, calc: `${sayNumber(f.value)} - ${sayNumber(hit[0].qty.value)} = ${sayNumber(f.value - hit[0].qty.value)}`, evidence: [{ ...q, value: f.value }, evidence(tableDoc, hit[0].qty.at, 0, null, { value: hit[0].qty.value, item: short(hit[0].desc, 80) })], data: { a: doc.file, b: tableDoc.file, qa: f.value, qb: hit[0].qty.value, item: hit[0].desc } });
  }
  if (doc.type !== 'letter') for (const { f, x, ok } of textPrices(doc, tableDoc, items)) {
    const E2 = [evidence(doc, f.at, f.s, f.e, { value: f.value }), evidence(tableDoc, x.price.at, 0, null, { value: x.price.value, item: short(x.desc, 80) })];
    if (ok) { good.push(...E2); continue; }
    findings.push({ key: `textprice:${doc.file}:${f.at}:${f.s}|${tableDoc.file}`, kind: 'price', status: S.disagrees, title: `"${short(x.desc || x.code)}": the text of the ${titleOf(doc)} gives the price ${sayNumber(f.value, 2)}, the ${titleOf(tableDoc)} gives ${sayNumber(x.price.value, 2)}`, detail: '', evidence: E2, data: { doc: doc.file, b: tableDoc.file } });
  }
  if (good.length) findings.push({ key: `textqty-ok:${doc.file}|${tableDoc.file}`, kind: 'quantity', status: S.agrees, title: `${plural(good.length / 2, 'number')} in the text of the ${titleOf(doc)} ${good.length === 2 ? 'agrees' : 'agree'} with the table`, detail: '', evidence: good.slice(0, 6), data: { a: doc.file, b: tableDoc.file } });
  return { result: findings.length ? findings.map((f) => f.title).join('; ') + '.' : 'No quantity in the text matches a row of the table.', findings, none: !findings.length };
}

// ---------- 7. Headcount and lists ----------

const GENERIC = /person|people|participant|guest|visitor|delegate|attendee|member|trainee|intern|volunteer|passenger|travell?er|candidate|individual|\bnames?\b|شخص|مشارك|ضيف|ضيوف|عضو|اعضاء|متدرب|مسافر|فرد|افراد|زاير|زوار/i;
const kindOfPeople = (w) => (/student|scholar|graduate|pupil|طالب|طلاب|طلبه|طالبات/i.test(w) ? 'student' : /staff|employee|worker|teacher|researcher|موظف|عامل|عمال/i.test(w) ? 'staff' : !w || GENERIC.test(low(w)) ? 'person' : 'job');
const stem = (w) => (low(w).match(/[\p{L}]+/gu) ?? []).pop()?.replace(/(?:ies|(?<=s|x|z|ch|sh)es|s)$/, '') ?? '';

// "the camp for 26 pupils. The names are in our file": a booking for a group counts when the same place speaks of the names.
export const namesHere = (d, f) => /\bnames?\b|\blist(?:ed)?\b|\bannex\b|\battached\b|\benclosed\b|(?:^|\s)(?:ال|ب|و)*(?:اسماء|اسماو\S*|قايمه|كشف|مرفق\S*|ملحق)(?!\p{L})/u.test(low(passageOf(d, f.at).text));
// "26 pupils and 4 members of staff" next to the lists "Pupils" and "Staff": each number belongs to the list with its word.
// "Pupils going: 26" under a list: the paper counts its own names.
function countedByName(counts, L) {
  const findings = [];
  const taken = new Set();
  const own = [];
  const live = (x) => x.rows.filter((r) => !r.spare);
  const E = (x) => { const r = live(x)[live(x).length - 1]; return evidence(x.d, r.at, r.s ?? 0, r.e ?? null, { value: live(x).length }); };
  for (const d of new Set(L.map((x) => x.d))) {
    const mine = L.filter((x) => x.d === d && live(x).length);
    if (mine.length > 1) for (const { d: cd, f } of counts) {
      // "4 members of staff"
      const of = /^\s*\)?\s*(?:members? )?of (?:the |our )?([a-z]+)/.exec(low(passageOf(cd, f.at).text.slice(f.e, f.e + 40)))?.[1] ?? '';
      const w = [f.noun, of].map(groupWord).find((x) => x >= 0) ?? -1;
      const hit = w < 0 || f.unsure ? [] : mine.filter((x) => groupsIn(x.title).has(w));
      if (hit.length !== 1 || !mine.some((x) => x !== hit[0] && !groupsIn(x.title).has(w))) continue;
      const [x] = hit;
      const n = live(x).length;
      const head = x.title.split(' / ')[0];
      taken.add(f);
      if (findings.some((y) => y.data.a === cd.file && y.data.fact.value === f.value && y.data.list === head)) continue;
      const data = { a: cd.file, b: d.file, count: f.value, names: n, fact: f, list: head };
      if (f.value === n) findings.push({ key: `count:${cd.file}|${d.file}:${x.l.table}`, kind: 'headcount', status: S.agrees, title: `The ${titleOf(cd)} says ${sayNumber(n)}, and the list "${short(head, 40)}" has ${plural(n, 'name')}`, detail: `List: ${d.file}.`, evidence: [ev(cd, f, { value: n }), E(x)], data });
      else { const gone = x.l.rows.length - x.rows.length; findings.push({ key: `count:${cd.file}|${d.file}:${x.l.table}`, kind: 'headcount', status: S.disagrees, title: `The ${titleOf(cd)} says ${sayNumber(f.value)}, the list "${short(head, 40)}" has ${plural(n, 'name')}`, detail: `The list is in "${d.file}"${gone ? `. ${plural(gone, 'cancelled row was', 'cancelled rows were')} not counted` : ''}. The last name is "${live(x)[n - 1].name}".`, calc: `${n} - ${f.value} = ${n - f.value}`, evidence: [ev(cd, f, { value: f.value }), E(x)], data }); }
    }
    for (const x of mine) {
      const s = d.sections.find((y) => y.table === x.l.table && y.kind === 'people');
      const t = s && s.at.qty < 0 && s.at.amount < 0 && s.at.incl < 0 ? s.sums.find((y) => y.kind === 'total' && Number.isInteger(y.value ?? y.qty) && !y.cancelled) : null;
      const v = t && (t.value ?? t.qty);
      const rows = x.l.rows.length;
      // The number with the cancelled rows, or without the replacements, is right too.
      if (!t || v < 2 || v > rows * 2 || x.l.register || [x.rows.length, rows, live(x).length, x.rows.filter((r) => !r.escort).length].includes(v)) continue;
      own.push({ key: `count:${d.file}:${x.l.table}:own`, kind: 'headcount', status: S.disagrees, title: `"${d.file}" says "${short(t.label.replace(/\s*\/\s*[\d.,]+\s*$/, ''), 40)}: ${sayNumber(v)}", and its list has ${plural(live(x).length, 'name')}`, detail: `The last name is "${live(x)[live(x).length - 1].name}".`, calc: `${live(x).length} - ${v} = ${live(x).length - v}`, evidence: [evidence(d, t.at, 0, null, { value: v }), E(x)], data: { a: d.file, b: d.file, count: v, names: live(x).length } });
    }
  }
  return { findings, taken, own };
}

const PLACES = /^(?:seats?|places?|guests?|persons?|people|pax|covers|(?:ال)?(?:مقاعد|ضيوف|اشخاص|اماكن))$/;
function otherGroup(f, d, l) {
  const t = l.table && d.tables.find((x) => x.id === l.table);
  // "Host | Seats": each row is a table with ten guests
  if (t && t.rows[0].some((id, c) => id && PLACES.test(fold(passageOf(d, id).text)) && t.rows.slice(1).filter((r) => r[c] && /^\s*\d+\s*$/.test(normal(passageOf(d, r[c]).text).n)).length >= l.rows.length * 0.8)) return true;
  const word = fold(f.noun ?? '').split(' ').flatMap((w) => [w, w.replace(/ا$/, '')]).map(groupWord).find((x) => x >= 0) ?? -1;
  if (word < 0) return false;
  const G = groupsIn(`${titleOfList(d, l)} ${titleText(d)} ${d.file.replace(/\.[a-z]+$/i, '').replace(/[_-]/g, ' ')}`);
  return G.size > 0 && !G.has(word);
}

export function compareHeadcount(docs) {
  const counts = [];
  for (const d of docs) {
    // "For 26 students and 2 teachers": both numbers belong to one group
    const paired = (f) => d.facts.some((x) => x !== f && x.role === 'headcount' && (x.strong || x.value === 1) && !x.limit && x.at === f.at && x.s >= f.e && x.s - f.e < 25);
    const mine = d.facts.filter((f) => f.role === 'headcount' && (f.strong || (f.group && (namesHere(d, f) || paired(f)))) && f.value > 1 && !f.inGrid);
    // "nine surveyors": a word that is not in the list of professions counts only when nothing else does.
    const maybe = mine.length ? [] : d.facts.filter((f) => f.role === 'maybe_people' && !f.limit && !f.inGrid && f.value > 2).map((f) => ({ ...f, unsure: true }));
    // "two students, Marko Petrov and Yara Salem, will come": the number belongs to the names behind it, not to the whole list.
    const own = (f) => !d.list.length && /^[^.;:\n]{0,30}?[,:(]\s*(?:(?:mr|ms|mrs|dr|السيد|السيده)\.?\s*)?(?:\p{Lu}[\p{L}'’-]+\s+\p{Lu}[\p{L}'’-]+)/u.test(passageOf(d, f.at).text.slice(f.e, f.e + 90));
    // "140 people have registered" next to a list of three speakers: another group
    const longest = Math.max(0, ...docs.flatMap((x) => x.list.map((l) => l.rows.length)));
    const crowd = (f) => kindOfPeople(f.noun ?? '') === 'person' && longest > 0 && f.value > Math.max(20, longest * 5);
    for (const f of [...mine, ...maybe]) if (!own(f) && !crowd(f)) counts.push({ d, f });
  }
  // "9 students and 1 supervisor": the list can hold all ten.
  const single = (d) => d.facts.filter((f) => f.role === 'headcount' && f.value === 1 && !f.limit && !f.inGrid && counts.some((c) => c.d === d && c.f.at === f.at && Math.abs(c.f.s - f.s) < 80)).map((f) => f.value);
  // One list can stand in two tables: they are added up when they hold different people.
  // A list with a few of the names ("Allergies") is not the list of everybody, and "26 pupils" means the list under the word "Pupils".
  const groups = docs.flatMap((d) => groupTables(d).map((g) => ({ d, ...g })));
  const L = listsOf(docs).filter((x) => !groups.some((g) => g.l === x.l));
  const some = new Set([...L.filter((x) => x.part).map((x) => x.l), ...groups.map((g) => g.l)]);
  const stem = (w) => fold(w).split(' ').pop().replace(/^ال/, '').replace(/s$/, '');
  const wrongSum = groups.filter((g) => g.total && g.total.value !== g.sum).map((g) => ({ key: `groups-sum:${g.d.file}`, kind: 'headcount', status: S.disagrees, title: `The rows in "${g.d.file}" add up to ${sayNumber(g.sum)} ${g.head}, the total says ${sayNumber(g.total.value)}`, detail: '', evidence: [evidence(g.d, g.at, 0, null, { value: g.sum }), evidence(g.d, g.total.at, 0, null, { value: g.total.value })], data: { a: g.d.file, b: g.d.file, what: `number of ${g.head}`, va: sayNumber(g.sum), vb: sayNumber(g.total.value) } }));
  const byGroup = groups.flatMap((g) => {
    const c = counts.filter((x) => x.d !== g.d && stem(x.f.noun ?? '') === stem(g.head));
    if (new Set(c.map((x) => x.f.value)).size !== 1) return [];
    const [{ d, f }] = c;
    const same = f.value === g.sum;
    return [{ key: `groups:${d.file}|${g.d.file}`, kind: 'headcount', status: same ? S.agrees : S.disagrees, title: same ? `The ${titleOf(d)} says ${sayNumber(f.value)} ${g.head}, and the table in "${g.d.file}" adds up to the same number` : `The ${titleOf(d)} says ${sayNumber(f.value)} ${g.head}, the table in "${g.d.file}" adds up to ${sayNumber(g.sum)}`, detail: '', evidence: [evidence(d, f.at, f.s, f.e, { value: f.value }), evidence(g.d, g.at, 0, null, { value: g.sum })], data: { a: d.file, b: g.d.file, what: `number of ${g.head}`, va: sayNumber(f.value), vb: sayNumber(g.sum) } }];
  });
  const { findings: byList, taken, own: tallies } = countedByName(counts, L);
  const lists = docs.filter((d) => d.list.length).flatMap((d) => {
    const all = d.list.filter((l) => !some.has(l)).map((l) => ({ rows: l.rows, live: l.rows.filter((r) => !r.cancelled && !r.escort && !r.spare), spares: l.rows.filter((r) => !r.cancelled && r.spare).length })).filter((l) => l.live.length);
    if (!all.length) return [];
    const again = all.length > 1 && all.slice(1).some((l) => l.live.filter((r) => all[0].live.some((x) => (x.id && x.id === r.id) || fold(x.name) === fold(r.name))).length >= l.live.length * 0.5);
    const one = (l) => ({ d, l, live: l.live, spares: l.spares ?? l.rows.filter((r) => !r.cancelled && r.spare).length, escorts: l.rows.filter((r) => !r.cancelled && r.escort).length });
    return all.length === 1 || again ? all.map(one) : [{ ...one({ rows: all.flatMap((l) => l.rows), live: all.flatMap((l) => l.live) }), tables: all.map((l) => l.live.length) }];
  });
  if (byGroup.length && !lists.length) return { result: `${byGroup.map((f) => f.title).join('; ')}.`, findings: byGroup.concat(wrongSum) };
  if (!counts.length || !lists.length) return { result: !lists.length ? 'The agent found no list of names that it could count.' : 'No number of people was found in the text.', findings: [], none: true };
  const findings = [...byList, ...tallies, ...byGroup, ...wrongSum];
  // "Three guests get a vegetarian menu", and the list "Menus" has three names
  for (const d of docs) for (const f of d.facts.filter((x) => x.role === 'part_of_group')) {
    const x = partList(L, d, f, sentenceAt);
    const n = x?.rows.length;
    if (!n) for (const o of docs) {
      const y = o !== d && o.list.length && !f.limit && columnTally(d, f, o, sentenceAt);
      if (y) findings.push({ key: `tally:${d.file}|${o.file}:${fold(y.word)}`, kind: 'headcount', status: f.value === y.n ? S.agrees : S.disagrees, title: `The ${titleOf(d)} says ${sayNumber(f.value)}, "${short(y.word, 40)}" stands ${plural(y.n, 'time')} in the list`, detail: `The rows in "${o.file}" were counted.`, evidence: [ev(d, f, { value: f.value }), evidence(o, y.at.id, 0, null, { value: y.n })], data: { a: d.file, b: o.file, count: f.value, names: y.n, fact: f, list: y.word, part: true } });
    }
    if (!n || findings.some((y) => y.data.part && y.data.a === d.file && y.data.count === f.value)) continue;
    const name = x.title.split(' / ')[0] || x.d.file;
    const last = x.rows[n - 1];
    findings.push({ key: `part:${d.file}|${x.d.file}:${x.l.table}`, kind: 'headcount', status: f.value === n ? S.agrees : S.disagrees, title: `The ${titleOf(d)} says ${sayNumber(f.value)}, the list "${short(name, 40)}" has ${plural(n, 'name')}`, detail: `The list is in "${x.d.file}". It is a list for some of the people.`, evidence: [ev(d, f, { value: f.value }), evidence(x.d, last.at, last.s ?? 0, last.e ?? null, { value: n })], data: { a: d.file, b: x.d.file, count: f.value, names: n, fact: f, list: name, part: true } });
  }
  for (const { d, l, live, escorts, tables, spares } of lists) {
    const about = `${titleText(d)} ${d.file}`;
    const k0 = kindOfPeople(about);
    const listKind = k0 === 'job' ? 'person' : k0;
    const said = low(`${about} ${d.tables.map((t) => t.rows[0].map((id) => (id ? passageOf(d, id).text : '')).join(' ')).join(' ')} ${l.rows.map((r) => r.about ?? '').join(' ')}`);
    const names = [];
    const dup = [];
    for (const r of live) { const twin = names.find((x) => compareNames(x.name, r.name) === 'same' && (!x.id || !r.id || x.id === r.id)); if (twin) dup.push([twin, r]); else names.push(r); }
    const byDoc = new Map();
    for (const c of counts) {
      const k = kindOfPeople(c.f.noun ?? '');
      // 118 pupils in the contract, and the list has the four drivers
      if (otherGroup(c.f, d, d.list.find((x) => x.rows === l.rows) ?? l)) continue;
      // "a talk for 300 students" next to three names: the group is not the list.
      if (!c.f.strong && (live.length < c.f.value * 0.5 || live.length > c.f.value * 2)) continue;
      if (taken.has(c.f) || (k === 'job' && byList.some((x) => x.data.a === c.d.file && x.data.b === d.file))) continue;
      const named = k === 'job' && stem(c.f.noun).length > 3 && said.includes(stem(c.f.noun));
      if (k === 'job' ? listKind === 'student' && !named : k !== 'person' && listKind !== 'person' && k !== listKind) continue;
      if (!byDoc.has(c.d)) byDoc.set(c.d, []);
      byDoc.get(c.d).push({ ...c.f, job: k === 'job' && !named });
    }
    for (const [cd, all] of byDoc) {
      // "for seven persons" in the order with the list of six players, and seven persons in the booking: the coach is the seventh.
      const fs = cd === d ? all : all.filter((f) => f.value === live.length || kindOfPeople(f.noun ?? '') !== 'person' || !d.facts.some((x) => x.role === 'headcount' && !x.inGrid && x.value === f.value && d.facts.some((y) => y.role === 'headcount' && !y.inGrid && y.value === live.length)));
      if (!fs.length) continue;
      const n = live.length;
      const last = live[live.length - 1];
      const listEv = (r, more) => evidence(d, r.at, r.s ?? 0, r.e ?? null, more);
      const key = `count:${cd.file}|${d.file}${l.table ? '' : ':text'}`;
      const vals = [...new Set(fs.map((f) => f.value))];
      const hit = fs.find((f) => f.value === n || (escorts && f.value === n + escorts) || (spares && f.value === n + spares)) ?? (tables && tables.every((t) => vals.includes(t)) ? fs.find((f) => tables.includes(f.value)) : null);
      const group = [...vals, ...single(cd).slice(0, 1)];
      const sum = (a) => (a.length > 1 ? a.reduce((x, y) => x + y, 0) : null);
      const parts = escorts ? sum(vals) === n || sum(group) === n + escorts : sum(group) === n;
      // "4 students" and a list with 3 students and a teacher: the number fits only with the teacher.
      const one1 = single(cd).reduce((x, y) => x + y, 0);
      const mixed = hit && hit.value !== n && kindOfPeople(hit.noun ?? '') === 'student' && (!one1 || hit.value + one1 !== n + escorts);
      if (mixed) { findings.push({ key, kind: 'headcount', status: one1 ? S.disagrees : S.look, title: `The ${titleOf(cd)} says ${sayNumber(hit.value)} students, the list has ${sayNumber(n)} and ${plural(escorts, 'accompanying person', 'accompanying people')}`, detail: `The number fits only when the accompanying people are counted as students. The list is in "${d.file}".`, calc: `${n} + ${escorts} = ${n + escorts}`, evidence: [ev(cd, hit, { value: hit.value }), listEv(last, { value: n })], data: { a: cd.file, b: d.file, count: hit.value, names: n, fact: hit, escorts } }); continue; }
      if (hit || parts) { findings.push({ key, kind: 'headcount', status: S.agrees, title: `The ${titleOf(cd)} says ${hit ? sayNumber(hit.value) : `${group.map((v) => sayNumber(v)).join(' + ')} people`}, and the list has ${plural(n, 'name')}${spares ? ` and ${plural(spares, 'replacement')}` : ''}${hit && hit.value === n + escorts && escorts ? ` and ${plural(escorts, 'accompanying person', 'accompanying people')}` : ''}`, detail: `List: ${d.file}.`, evidence: [ev(cd, hit ?? fs[0], { value: n }), listEv(last, { value: n })], data: { a: cd.file, b: d.file, names: n } }); continue; }
      // "two drivers" next to a list of ten people is another group.
      const close = fs.filter((f) => !(f.unsure || f.job) || Math.abs(f.value - n) <= (f.unsure ? 1 : Math.max(3, n * 0.3)) || (f.job && fs.length === 1 && f.value > 3));
      if (!close.length) continue;
      const f = close.sort((a, b) => Number(!!(a.unsure || a.job)) - Number(!!(b.unsure || b.job)) || b.value - a.value)[0];
      // "From 1 April there are eight guards" in the amendment, and the list of April has eight names
      const am = cd.type === 'amendment' ? null : counts.find((c) => c.d.type === 'amendment' && c.f.value === n && kindOfPeople(c.f.noun ?? '') === kindOfPeople(f.noun ?? ''));
      if (am) {
        const from = am.d.facts.find((x) => x.type === 'date' && x.role === 'start' && x.iso && !x.partial)?.iso ?? null;
        const last1 = d.facts.filter((x) => x.type === 'date' && x.iso && !x.partial).map((x) => x.iso).concat(monthEnd(`${titleText(d)} ${d.file} ${d.passages.slice(0, 4).map((g) => g.text).join(' ')}`) ?? []).sort().pop() ?? null;
        const early = !!(from && last1 && from > last1);
        findings.push({ key, kind: 'headcount', status: early ? S.disagrees : S.explained, title: early ? `The list has ${plural(n, 'name')}, but ${sayNumber(n)} counts only from ${sayDate(from)}. Before this day the ${titleOf(cd)} says ${sayNumber(f.value)}` : `The ${titleOf(cd)} says ${sayNumber(f.value)}, the amendment and the list ${sayNumber(n)}`, detail: early ? `The list is in "${d.file}".` : `Explained by "${am.d.file}".`, ...(early ? {} : { explainedBy: [am.d.file] }), evidence: [ev(cd, f, { value: f.value }), ev(am.d, am.f, { value: n }), listEv(last, { value: n })], data: { a: cd.file, b: d.file, count: f.value, names: n } });
        continue;
      }
      const twin = dup.length && names.length === f.value;
      const gone = l.rows.filter((r) => r.cancelled).length;
      findings.push({
        key, kind: 'headcount', status: f.unsure || (f.job && fs.length > 1) ? S.look : S.disagrees, title: `The ${titleOf(cd)} says ${sayNumber(f.value)}, the list has ${plural(n, 'name')}`,
        detail: twin ? `One name stands twice in the list: "${dup[0][1].name}". Without it the list has ${names.length}.` : `The list is in "${d.file}"${gone ? `. ${plural(gone, 'cancelled row was', 'cancelled rows were')} not counted` : ''}${escorts ? `. ${plural(escorts, 'accompanying person was', 'accompanying people were')} not counted` : ''}${spares ? `. ${plural(spares, 'replacement was', 'replacements were')} not counted` : ''}. The last name is "${last.name}".`,
        calc: `${n} - ${f.value} = ${n - f.value}`, evidence: [ev(cd, f, { value: f.value }), twin ? listEv(dup[0][1]) : listEv(last, { value: n })], data: { a: cd.file, b: d.file, count: f.value, names: n, fact: f, twin: twin ? dup[0][1].name : null },
      });
    }
  }
  // The same number against two lists of the same length is one finding.
  const out = [];
  for (const f of findings) {
    const twin = out.find((x) => x.status === f.status && x.data.a === f.data.a && x.data.names === f.data.names && x.data.twin === f.data.twin);
    if (!twin) { out.push(f); continue; }
    twin.evidence.push(...f.evidence.slice(1));
    twin.data.lists = [...(twin.data.lists ?? [twin.data.b]), f.data.b];
    if (f.status === S.agrees) twin.detail = `Lists: ${list(twin.data.lists)}.`;
    else { twin.title = twin.title.replace(/the list has|(\w+) lists have/, `${twin.data.lists.length} lists have`); twin.detail = twin.detail.replace(/^The list is in "[^"]*"/, `The lists are in ${list(twin.data.lists.map((n) => `"${n}"`))}`); }
  }
  const bad = out.filter((f) => f.status !== S.agrees);
  return { result: bad.length ? bad.map((f) => f.title).join('; ') + '.' : out.length ? out.map((f) => f.title).join('; ') + '.' : 'The numbers of people are about other groups.', findings: out, none: !out.length };
}

// The people of a list who are named in the sentences of another paper: "Marko Petrov and Yara Selim will come".
export function namesInProse(doc, rows) {
  const out = [];
  if (doc.list.length || doc.type === 'policy') return out;
  const bare = (w) => fold(w);
  const byWord = new Map();
  for (const r of rows) for (const w of r.name.split(/\s+/).map(bare)) if (w.length > 2) byWord.set(w, [...(byWord.get(w) ?? []), r]);
  for (const g of doc.passages) {
    if (g.text.length > 4000) continue;
    const W1 = [...g.text.matchAll(/[\p{L}][\p{L}\p{M}'’-]*/gu)].map((m) => ({ w: m[0], s: m.index, e: m.index + m[0].length }));
    W1.forEach((x, i) => {
      for (const r of byWord.get(bare(x.w)) ?? []) {
        const mine = r.name.split(/\s+/);
        const k = mine.findIndex((w) => bare(w) === bare(x.w));
        const win = W1.slice(i - k, i - k + mine.length);
        if (i - k < 0 || mine.length < 2 || win.length !== mine.length || out.some((o) => o.at === g.id && o.s === win[0].s)) continue;
        const name = g.text.slice(win[0].s, win[win.length - 1].e);
        if (!/^[\p{L}\p{M}'’ -]+$/u.test(name) || (/[a-z]/i.test(name) && !win.every((y) => /^\p{Lu}/u.test(y.w)))) continue;
        const c = compareNames(name, r.name);
        // "وليد" can be "and" with a name: the letter before the word is not a mistake.
        const glued = win.some((y, j) => bare(y.w) !== bare(mine[j]) && new RegExp(`^[ولبف]+${bare(mine[j]).replace(/[^\p{L}]/gu, '.')}$`, 'u').test(bare(y.w)));
        if (c === 'same' || (c === 'spelling' && !glued && win.every((y, j) => bare(y.w) === bare(mine[j]) || (y.w.length > 3 && mine[j].length > 3)))) out.push({ row: r, name, c, at: g.id, s: win[0].s, e: win[win.length - 1].e });
      }
    });
  }
  return out;
}

const BIRTH = /birth|\bborn\b|\bdob\b|expir|valid|issue|الميلاد|الانتهاء|الاصدار|صلاحيه/;
// "Mohamed Refai is the same person as on our list", "two people with the same name": a paper of the folder answers the question about a name.
const ONE_PERSON = /\b(?:is|are) (?:the )?(?:same|one) (?:person|man|woman|student|employee|name)\b|\bone and the same\b|\bpassport (?:writes|spells|says|has|shows)\b|\balso (?:written|spelled|spelt|known)\b|\bboth spellings\b|(?:الشخص|الطالب|الموظف|المتدرب)ه? نفسه|نفس (?:ال)?(?:شخص|طالب|موظف|متدرب)|شخص واحد|(?:ي|ت)كتب\S* (?:الاسم )?في (?:ال)?جواز|كما في (?:ال)?جواز/;
const TWO_PERSONS = /\b(?:two|2) (?:different )?(?:people|persons|men|women|students|pupils|employees|trainees|staff|drivers|guests)\b[^.]{0,60}\b(?:same|one|equal|identical)\b|\b(?:same|identical) name[^.]{0,80}\b(?:two|different) (?:people|persons|men|women|students|pupils|employees|trainees)\b|\bnot the same person\b|\btwo different (?:people|persons|men|women|students|pupils|employees|trainees)\b|شخصان مختلفان|شخصين مختلفين|ليسا (?:ال)?شخص|(?:متدربان|طالبان|موظفان|شخصان|متدربين|طالبين|موظفين)[^.]{0,50}(?:الاسم نفسه|نفس الاسم|باسم واحد|اسم واحد)/;
function answered(docs, names, re) {
  for (const d of docs) {
    if (d.type === 'policy') continue;
    for (const [i, g] of d.passages.entries()) {
      if (g.table || !re.test(low([g.text, d.passages[i + 1] && !d.passages[i + 1].table ? d.passages[i + 1].text : ''].join(' ')))) continue;
      const near = fold([d.passages[i - 1]?.text ?? '', g.text, d.passages[i + 1]?.text ?? ''].join(' '));
      const own = [g, d.passages[i + 1], d.passages[i - 1]].find((x) => x && names.some((n) => ` ${fold(x.text)} `.includes(` ${fold(n)} `)));
      if (names.some((n) => ` ${near} `.includes(` ${fold(n)} `))) return { file: d.file, ev: evidence(d, (own ?? g).id) };
    }
  }
  return null;
}
// Two lists of one file have the names of their sheets or of their tables.
const listName = (x, y) => { const t = x.title.split(' / ')[0]; return x.d === y.d && t ? `the list "${short(t, 50)}"` : `"${x.d.file}"`; };
export function compareNameLists(docs, rules = []) {
  const lists = listsOf(docs);
  const findings = [];
  const one = (a, b) => rules.some((r) => r.kind === 'same-name' && ((r.data.a === a && r.data.b === b) || (r.data.a === b && r.data.b === a)));
  const E = (d, r) => evidence(d, r.at, r.s ?? 0, r.e ?? null);
  const doc1 = (d, id) => d.tables.find((t) => t.id === id);
  const headText = (d, l) => { const s = d.sections.find((x) => x.table === l.table); return low((doc1(d, l.table)?.rows[s?.head ?? 0] ?? []).map((id) => (id ? passageOf(d, id).text : '')).join(' ')); };
  // The one day that stands next to a person: "Aya Haddad - 10 May 2027", or a column "Date of the exam"
  const dayOf = (d, l, r) => {
    const cells = l.table ? doc1(d, l.table)?.rows[r.r] ?? [] : null;
    const g = cells ? null : passageOf(d, r.at);
    const end = g ? (g.text + '\n').indexOf('\n', r.e ?? 0) : 0;
    const f = d.facts.filter((x) => x.type === 'date' && x.iso && !x.invalid && (cells ? cells.includes(x.at) : x.at === r.at && x.s >= (r.e ?? 0) && x.e <= end));
    return f.length === 1 ? f[0] : null;
  };
  // The same name twice in one list
  for (const { d, l, rows } of lists) {
    rows.forEach((r, i) => {
      const t = rows.slice(0, i).find((x) => compareNames(x.name, r.name) === 'same' || (r.id && x.id === r.id));
      // Two rows with two days: a duty plan, not a mistake
      if (t && l.table && !BIRTH.test(headText(d, l)) && [t, r].every((x) => dayOf(d, l, x)) && dayOf(d, l, t).iso !== dayOf(d, l, r).iso && !(r.id && t.id && r.id !== t.id)) return;
      // A timetable: one trainer on Monday and on Wednesday
      if (t && l.table && (() => { const [a, b] = [t, r].map((x) => low((doc1(d, l.table)?.rows.find((y) => y.includes(x.at)) ?? []).filter(Boolean).map((id) => passageOf(d, id).text).join(' ')).match(/\b(?:sun|mon|tues|wednes|thurs|fri|satur)day\b|\b\d{1,2}:\d{2}\b|(?<!\p{L})(?:ال)?(?:احد|اثنين|ثلاثاء|اربعاء|خميس|جمعه|سبت)(?!\p{L})/gu)?.join(' ')); return a && b && a !== b; })()) return;
      const two = t && compareNames(t.name, r.name) === 'same' && t.id && r.id && t.id !== r.id ? answered(docs, [t.name, r.name], TWO_PERSONS) : null;
      if (two) { findings.push({ key: `twice:${d.file}:${l.table}:${r.at}`, kind: 'name-twice', status: S.explained, title: `"${r.name}" stands twice in "${d.file}". "${two.file}" says that these are two people`, detail: `The IDs are ${t.id} and ${r.id}.`, explainedBy: [two.file], evidence: [E(d, t), E(d, r), two.ev], data: { doc: d.file, a: t.name, b: r.name } }); return; }
      if (t) findings.push({ key: `twice:${d.file}:${l.table}:${r.at}`, kind: 'name-twice', status: S.look, title: compareNames(t.name, r.name) === 'same' ? `"${r.name}" stands twice in "${d.file}"` : `"${t.name}" and "${r.name}" have the same ID in "${d.file}"`, detail: r.id && t.id ? (r.id === t.id ? `Both rows have the ID ${r.id}.` : `The IDs are ${t.id} and ${r.id}, so they can be two people.`) : 'Check that this is one person.', evidence: [E(d, t), E(d, r)], data: { doc: d.file, a: t.name, b: r.name } });
    });
  }
  const same2 = new Set(); // one person in three lists is one name
  const good = [];
  for (let i = 0; i < lists.length; i++) for (let j = i + 1; j < lists.length; j++) {
    const A = lists[i];
    const B = lists[j];
    const usedB = new Set();
    const pairs = [];
    const go = (test) => { for (const a of A.rows) { if (pairs.some((p) => p[0] === a)) continue; const b = B.rows.find((x) => !usedB.has(x) && test(a, x)); if (b) { usedB.add(b); pairs.push([a, b]); } } };
    go((a, b) => a.id && a.id === b.id);
    go((a, b) => compareNames(a.name, b.name) === 'same');
    go((a, b) => compareNames(a.name, b.name) === 'order');
    go((a, b) => compareNames(a.name, b.name) === 'spelling');
    go((a, b) => compareNames(a.name, b.name) === 'shorter');
    go((a, b) => titledSame(a.name, b.name));
    // One list names some of the people of the other one: "Allergies" next to "Pupils"
    const [few, whole] = A.part?.l === B.l ? [A, B] : B.part?.l === A.l ? [B, A] : [null, null];
    const inside = few && few.d === whole.d && few.rows.length <= 2 && isInside(few);
    if (!inside && pairs.length < Math.max(few ? 1 : 2, Math.min(A.rows.length, B.rows.length) * 0.5)) continue; // lists of different people
    const days = pairs.map(([a, b]) => ({ a, b, x: dayOf(A.d, A.l, a), y: dayOf(B.d, B.l, b) })).filter((p) => p.x && p.y);
    if (days.length > 1 && days.filter((p) => p.x.iso === p.y.iso).length >= days.length * 0.5) for (const p of days.filter((q) => q.x.iso !== q.y.iso)) findings.push({ key: `day:${p.a.name}:${B.d.file}`, kind: 'date', status: S.disagrees, title: `The day of "${p.a.name}" is ${sayDate(p.x.iso)} in "${A.d.file}" and ${sayDate(p.y.iso)} in "${B.d.file}"`, detail: 'The other days in the two lists are the same.', evidence: [ev(A.d, p.x, { value: p.x.iso }), ev(B.d, p.y, { value: p.y.iso })], data: { a: A.d.file, b: B.d.file } });
    // Student numbers and passport numbers are different kinds of ID: they are compared when most of them are equal.
    const both = pairs.filter(([a, b]) => a.id && b.id);
    const oneKind = both.filter(([a, b]) => a.id === b.id).length >= Math.max(1, both.length * 0.5);
    for (const [a, b] of pairs) {
      const c = compareNames(a.name, b.name);
      const sameId = a.id && a.id === b.id;
      const key = `name:${[a.name, b.name].sort().join('|')}`;
      const base = { key, evidence: [E(A.d, a), E(B.d, b)], data: { a: a.name, b: b.name, docA: A.d.file, docB: B.d.file, id: sameId ? a.id : null } };
      if (oneKind && a.id && b.id && a.id !== b.id) findings.push({ ...base, key: `id:${key}`, kind: 'name-id', status: S.look, title: `"${a.name}" has the ID ${a.id} in one list and ${b.id} in the other`, detail: 'One of the two IDs may be a typing mistake, or these are two people.', evidence: a.idAt && b.idAt ? [evidence(A.d, a.idAt), evidence(B.d, b.idAt)] : base.evidence });
      if (c === 'same' || c === 'order' || one(a.name, b.name) || titledSame(a.name, b.name)) { same2.add(fold(a.name)); if (good.length < 4) good.push(E(A.d, a), E(B.d, b)); continue; }
      // Two lists of the same people, every other name is the same, and one letter differs: surely one person and a typing mistake.
      const [ta, tb] = [a, b].map((x) => fold(x.name).split(' '));
      const typo = c === 'spelling' && ta.length === tb.length && A.rows.length === B.rows.length && pairs.length === A.rows.length && pairs.length > 2 && ta.filter((w, i2) => w !== tb[i2]).length === 1 && ta.every((w, i2) => w === tb[i2] || editDistance(w, tb[i2]) === 1) && pairs.every(([p, q]) => (p === a && q === b) || ['same', 'order'].includes(compareNames(p.name, q.name)));
      findings.push({ ...base, kind: 'name-spelling', status: c === 'different' || typo ? S.disagrees : S.look, title: c === 'spelling' ? `One name is spelled in two ways: "${a.name}" and "${b.name}"` : c === 'shorter' ? `One name is shorter in one list: "${a.name}" and "${b.name}"` : `The ID ${a.id} belongs to "${a.name}" in one list and to "${b.name}" in the other`, detail: c === 'different' ? 'One ID has two different names.' : sameId ? `Both rows have the ID ${a.id}, so this is probably one person. The spelling must match the passport.` : 'This is probably one person. The spelling must match the passport.' });
    }
    for (const [x, inn, out] of [...A.rows.filter((a) => !pairs.some((p) => p[0] === a)).map((x) => [x, A, B]), ...B.rows.filter((b) => !usedB.has(b)).map((x) => [x, B, A])]) {
      if (few || A.part || B.part) {
        // Only a name that the full list does not have is wrong. A person who does not go can still stand in the list of allergies.
        if (inn !== few || whole.l.rows.some((r) => matches(r, x)) || findings.some((f) => f.key === `missing:${x.name}:${whole.d.file}`)) continue;
        findings.push({ key: `missing:${x.name}:${whole.d.file}`, kind: 'name-missing', status: S.disagrees, title: `"${x.name}" is in ${listName(few, whole)} and not in ${listName(whole, few)}`, detail: 'Everybody in the short list must stand in the full list.', evidence: [E(inn.d, x), E(whole.d, whole.rows[whole.rows.length - 1])], data: { name: x.name, a: inn.d.file, b: whole.d.file } });
        continue;
      }
      findings.push({ key: `missing:${x.name}:${out.d.file}`, kind: 'name-missing', status: S.disagrees, title: `"${x.name}" is in "${inn.d.file}" and not in "${out.d.file}"`, detail: 'The two lists must have the same people.', evidence: [E(inn.d, x), E(out.d, out.rows[out.rows.length - 1])], data: { name: x.name, a: inn.d.file, b: out.d.file } });
    }
  }
  // A name in a sentence of another paper. A name that is right somewhere in the same paper proves that the other one is a mistake or another person: it is asked all the same.
  const listed = lists.flatMap(({ d, rows }) => rows.map((r) => ({ d, r })));
  for (const d of docs) for (const x of namesInProse(d, listed.map((y) => y.r))) {
    const from = listed.find((y) => y.r === x.row);
    if (x.c === 'same' || one(x.name, x.row.name) || listed.some((y) => compareNames(y.r.name, x.name) === 'same')) { if (x.c === 'same') { same2.add(fold(x.row.name)); if (good.length < 4) good.push(E(from.d, x.row), evidence(d, x.at, x.s, x.e)); } continue; }
    const key = `name:${[x.row.name, x.name].sort().join('|')}`;
    // "Dr. Omar Salem leads the group" next to the student Omar Saleh: probably two people
    const titled = /(?:^|[^\p{L}])(?:dr|prof|professor|eng|mr|mrs|ms|captain|coach|الدكتوره?|الاستاذه?|المهندسه?|السيده?|د|م)\.?\s*$/iu.test(low(passageOf(d, x.at).text.slice(0, x.s))) && !/\b(?:dr|prof|eng|mr|mrs|ms)\b\.?|الدكتور|الاستاذ|المهندس|السيد/i.test(x.row.name);
    const oneMan = findings.some((f) => f.key === key) ? null : answered(docs, [x.name, x.row.name], ONE_PERSON);
    if (oneMan) { findings.push({ key, kind: 'name-spelling', status: S.explained, title: `"${x.row.name}" and "${x.name}" are one person. "${oneMan.file}" says so`, detail: '', explainedBy: [oneMan.file], evidence: [E(from.d, x.row), evidence(d, x.at, x.s, x.e)], data: { a: x.row.name, b: x.name, docA: from.d.file, docB: d.file, id: null } }); continue; }
    if (!findings.some((f) => f.key === key)) findings.push({ key, kind: 'name-spelling', status: S.look, title: `One name is spelled in two ways: "${x.row.name}" and "${x.name}"`, detail: titled ? 'These can be two people.' : 'This is probably one person.', ...(titled ? { soft: true } : {}), evidence: [E(from.d, x.row), evidence(d, x.at, x.s, x.e)], data: { a: x.row.name, b: x.name, docA: from.d.file, docB: d.file, id: null } });
  }
  if (same2.size) findings.push({ key: 'names-ok', kind: 'names', status: S.agrees, title: `${plural(same2.size, 'name')} ${same2.size === 1 ? 'is' : 'are'} the same in the lists`, detail: '', evidence: good, data: {} });
  const bad = findings.filter((f) => f.status !== S.agrees);
  return { result: bad.length ? bad.map((f) => f.title).join('; ') + '.' : same2.size ? `${plural(same2.size, 'name')} compared. All are the same.` : 'There are no two lists with the same people.', findings, none: !findings.length };
}

// ---------- 8. Parties ----------

const TITLED = /(?:^|[^\p{L}])(?:[Mm]rs?|MRS?|[Mm]s|MS|[Mm]iss|[Dd]r|[Ee]ng|[Pp]rof)\.?\s+((?:\p{Lu}[\p{L}'’-]+[ \t]+){1,2}\p{Lu}[\p{L}'’-]+)|(?:^|[^\p{L}])(?:السيدة?|الآنسة|المهندسة?|الدكتورة?|الأستاذة?)[ \t]+([\u0621-\u064A]{2,}[ \t]+[\u0621-\u064A]{2,})/gu;
const SIGNED = /(?:regards|sincerely|faithfully|yours|truly|thanks|thank you|wishes|تحياتي|التقدير|الاحترام)[,،]?\s+((?:\p{Lu}[\p{L}'’-]+[ \t]+){1,2}\p{Lu}[\p{L}'’-]+)[ \t]*(?:\n|$)/gu;
export function titledNames(doc) {
  const out = [];
  doc.passages.forEach((g, i) => {
    for (const m of g.text.matchAll(TITLED)) { const name = (m[1] ?? m[2]).trim(); const s = m.index + m[0].lastIndexOf(name); out.push({ name, at: g.id, s, e: s + name.length }); }
    if (doc.type !== 'letter') return;
    for (const m of g.text.matchAll(SIGNED)) { const s = m.index + m[0].indexOf(m[1]); out.push({ name: m[1], at: g.id, s, e: s + m[1].length }); }
    // "Kind regards," and the name in the next line
    if (i && /(?:regards|sincerely|faithfully|yours|truly|thanks|wishes|تحياتي|التقدير|الاحترام)[,،]?\s*$/i.test(doc.passages[i - 1].text) && /^\s*(?:\p{Lu}[\p{L}'’-]+[ \t]+){1,2}\p{Lu}[\p{L}'’-]+\s*$/u.test(g.text)) { const s = g.text.search(/\S/); out.push({ name: g.text.trim(), at: g.id, s, e: s + g.text.trim().length }); }
  });
  return out;
}
export function compareParties(docs, main, rules = []) {
  const findings = [];
  const good = [];
  const known = main.parties.filter((p) => ['buyer', 'supplier', 'party1', 'party2'].includes(p.role));
  // "Buyer: Hafeet Consulting LLC" at the top and "Buyer: Maha Al Kaabi" at the end: the person signs for the company.
  const signs = (p) => !isCompany(p.name) && /^[\p{L}.'’ -]{5,40}$/u.test(p.name) && known.some((o) => o !== p && o.role === p.role && o.lang === p.lang && isCompany(o.name) && o.at !== p.at && main.passages.findIndex((g) => g.id === o.at) < main.passages.findIndex((g) => g.id === p.at));
  if (!known.length && !titledNames(main).length) return { result: `No party names were found in the ${titleOf(main)}.`, findings: [], none: true };
  const sameBy = (a, b) => rules.some((r) => r.kind === 'same-name' && ((r.data.a === a && r.data.b === b) || (r.data.a === b && r.data.b === a)));
  for (const d of docs) {
    if (d === main || d.type === 'policy') continue;
    if (d.type === 'quote' && !sameSupplier(main, d)) {
      // The contract names the offer of one company and another company as the supplier.
      const cited = d.number && !d.mailed && main.refs.find((r) => r.strong && r.type === 'quote' && codeKey(r.code) === codeKey(d.number.code));
      const s = cited && known.find((p) => p.role === 'supplier' && (/[\u0621-\u064A]/.test(p.name)) === (/[\u0621-\u064A]/.test(ownerOf(d) ?? '')));
      // "Client: ________   Caterer: Rosa Klein, events": the person who signs for the caterer
      const signer = s && onlySigns(main, s);
      const at = s && !signer && ownerOf(d) && compareOrgs(s.name, ownerOf(d)) === 'different' ? findText(d, ownerOf(d)) : null;
      if (at && !known.some((o) => o !== s && compareOrgs(o.name, ownerOf(d)) !== 'different')) findings.push({ key: `party:${d.file}:supplier`, kind: 'party', status: S.disagrees, title: `The supplier is "${s.name}" in the ${titleOf(main)}, and the ${titleOf(d)} that it names is from "${ownerOf(d)}"`, detail: 'The contract must be with the company that made the offer.', evidence: [ev(main, s), at, ev(main, cited)], data: { a: s.name, b: ownerOf(d), docA: main.file, docB: d.file, role: 'supplier' } });
      continue;
    }
    const seller = ['contract', 'purchase_order', 'order'].includes(main.type) && (['record', 'letter', 'purchase_request', 'order'].includes(d.type) || isComparison(d)) ? known.filter((p) => p.role === 'supplier') : [];
    const pick = seller.length ? choice(d) : null;
    const arabic = (t) => /[\u0621-\u064A]/.test(t);
    const twin1 = pick && seller.find((p) => arabic(p.name) === arabic(pick.name));
    if (twin1 && known.every((p) => compareOrgs(p.name, pick.name) === 'different')) findings.push({ key: `party:${d.file}:choice`, kind: 'party', status: S.disagrees, title: `"${d.file}" chooses "${pick.name}", and the ${titleOf(main)} is with "${twin1.name}"`, detail: 'The contract must be with the firm that was chosen.', evidence: [ev(main, twin1), evidence(d, pick.at, pick.s, pick.e)], data: { a: twin1.name, b: pick.name } });
    const bySide = {};
    for (const p of d.parties) (bySide[p.role] ||= []).push(p);
    // "Second party: Lamaan Est." in the contract and "Supplier: Diyaa Est." on the bill: the other name on the bill is the first party
    if (known.every((k) => /^party/.test(k.role))) for (const k of known) {
      if (bySide[k.role]) continue;
      const script = (t) => /[\u0621-\u064A]/.test(t);
      const o = known.find((x) => x.role !== k.role && script(x.name) === script(k.name));
      const hit = o && d.parties.find((p) => ['supplier', 'buyer'].includes(p.role) && ['same', 'spelling'].includes(compareOrgs(o.name, p.name)));
      const rest = hit ? d.parties.filter((p) => ['supplier', 'buyer'].includes(p.role) && p.role !== hit.role && script(p.name) === script(k.name)) : [];
      if (rest.length) bySide[k.role] = rest;
    }
    for (const k of known.filter((x) => x.lang !== 'ar' || !known.some((y) => y.role === x.role && y.lang !== 'ar'))) {
      const at = findText(d, k.name);
      if (at) {
        // The right name is there, and another line of the same document spells it in another way.
        const odd = (bySide[k.role] ?? []).find((p) => compareOrgs(k.name, p.name) === 'spelling' && !sameBy(k.name, p.name)) ?? (() => { const l = nearLine(d, k.name); return l?.c === 'spelling' && !sameBy(k.name, l.p.name) ? l.p : null; })();
        if (!odd) { good.push(ev(main, k), at); continue; }
        findings.push({ key: `party:${d.file}:${k.role}`, kind: 'party', status: S.look, title: `The ${sideOf(main, k.role)} is written in two ways: "${k.name}" and "${odd.name}"`, detail: 'It may be one company with a typing mistake, or two companies.', evidence: [ev(main, k), ev(d, odd)], data: { a: k.name, b: odd.name, docA: main.file, docB: d.file, role: k.role } });
        continue;
      }
      if (signs(k)) continue;
      // "Client: Mira Santos    Contractor: Fadi Khoury" at the end: the people who sign for the two sides
      const cand = (bySide[k.role] ?? []).filter((p) => !(isCompany(k.name) && signsFor(d, p))).map((p) => ({ p, c: compareOrgs(k.name, p.name) }));
      const hit = cand.find((x) => x.c === 'same');
      if (hit) { good.push(ev(main, k), ev(d, hit.p)); continue; }
      const rest = cand.filter((x) => x.c !== 'other-script');
      let best = rest.sort((a, b) => ['spelling', 'close', 'different'].indexOf(a.c) - ['spelling', 'close', 'different'].indexOf(b.c))[0];
      if (!best || best.c === 'different') { const l = nearLine(d, k.name); if (l) best = l; }
      // A person as a side of the deal: "Dear Samira Nouri" in the offer, "Samira Naoum" in the contract
      if (!best && !isCompany(k.name) && !/^(?:ال)?(?:موسسه|شركه|مدرسه|نادي|جمعيه|مكتب|مركز|روضه|دار|معهد|متحف|بلديه|مطعم|فندق|عياده|مستشفي|مصنع|متجر|مجموعه)(?!\p{L})/u.test(fold(k.name))) { const l = sameFirst(d, k.name); if (l && !known.some((o) => fold(o.name) === fold(l.name))) { findings.push({ key: `party:${d.file}:${k.role}`, kind: 'party', status: S.disagrees, title: `"${k.name}" in the ${titleOf(main)} is "${l.name}" in ${['letter', 'unknown', 'other'].includes(d.type) ? `"${d.file}"` : `the ${titleOf(d)}`}`, detail: 'The first name is the same and the family name is not.', evidence: [ev(main, k), evidence(d, l.at, l.s, l.e)], data: { a: k.name, b: l.name, docA: main.file, docB: d.file, role: k.role } }); continue; } }
      if (!best || sameBy(k.name, best.p.name)) continue;
      // The label can stand for the other side of the deal: check that the name is not the other party.
      if (best.c === 'different' && known.some((o) => o !== k && compareOrgs(o.name, best.p.name) !== 'different')) continue;
      const base = { key: `party:${d.file}:${k.role}`, kind: 'party', evidence: [ev(main, k), ev(d, best.p)], data: { a: k.name, b: best.p.name, docA: main.file, docB: d.file, role: k.role } };
      if (best.c === 'different') findings.push({ ...base, status: S.disagrees, title: `The ${sideOf(main, k.role)} is "${k.name}" in the ${titleOf(main)} and "${best.p.name}" in the ${titleOf(d)}`, detail: 'The two names have nothing in common.' });
      else findings.push({ ...base, status: S.look, title: `The ${sideOf(main, k.role)} is written in two ways: "${k.name}" and "${best.p.name}"`, detail: 'It may be one company with a typing mistake, or two companies.' });
    }
  }
  // Signatories and contact persons
  const people = docs.flatMap((d) => d.people.map((p) => ({ d, p })));
  for (let i = 0; i < people.length; i++) for (let j = i + 1; j < people.length; j++) {
    const [x, y] = [people[i], people[j]];
    if (compareNames(x.p.name, y.p.name) !== 'spelling' || /[\u0621-\u064A]/.test(x.p.name) !== /[\u0621-\u064A]/.test(y.p.name) || sameBy(x.p.name, y.p.name)) continue;
    const key = `person:${[x.p.name, y.p.name].sort().join('|')}`;
    if (!findings.some((f) => f.key === key)) findings.push({ key, kind: 'name-spelling', status: S.look, title: `One name is spelled in two ways: "${x.p.name}" and "${y.p.name}"`, detail: 'This is probably one person.', evidence: [ev(x.d, x.p), ev(y.d, y.p)], data: { a: x.p.name, b: y.p.name, docA: x.d.file, docB: y.d.file } });
  }
  // "The Employee is Ms. Noura Jabr" in the contract, and the letter is signed "Noura Jaber"
  for (const x of titledNames(main)) for (const d of docs) {
    if (d === main || d.type === 'policy' || findText(d, x.name)) continue;
    const latin = (t) => /^[\x20-\x7E]+$/.test(t);
    const kin = (z) => { const c = compareNames(x.name, z.name); return c === 'spelling' || (c === 'same' && latin(x.name) && latin(z.name) && low(x.name) !== low(z.name)); };
    const y = titledNames(d).find((z) => kin(z) && !sameBy(x.name, z.name) && low(z.name).split(/\s+/).some((w) => low(x.name).split(/\s+/).includes(w)));
    if (!y || findText(main, y.name)) continue;
    // "Jaber" and "Jabr" can be one Arabic name in two spellings.
    const small = compareNames(x.name, y.name) === 'same';
    const key = `person:${[x.name, y.name].sort().join('|')}`;
    if (!findings.some((f) => f.key === key)) findings.push({ key, kind: 'name-spelling', status: S.look, ...(small ? { soft: true } : {}), title: `One name is spelled in two ways: "${x.name}" and "${y.name}"`, detail: small ? 'It is probably one person. In a contract the name must be spelled as in the passport.' : 'This is probably one person.', evidence: [evidence(main, x.at, x.s, x.e), evidence(d, y.at, y.s, y.e)], data: { a: x.name, b: y.name, docA: main.file, docB: d.file } });
  }
  const bad = findings.length;
  if (good.length) findings.push({ key: 'party-ok', kind: 'party', status: S.agrees, title: `The names of the parties agree in ${plural(new Set(good.map((e) => e.file)).size, 'document')}`, detail: '', evidence: good.slice(0, 8), data: {} });
  return { result: bad ? findings.filter((f) => f.status !== S.agrees).map((f) => f.title).join('; ') + '.' : good.length ? 'The names of the parties agree.' : 'The other documents do not name the parties.', findings, none: !findings.length };
}
const isCompany = (n) => /(?<![\p{L}])(?:llc|fze|fzco|fzc|dmcc|ltd|limited|inc|co|company|corp|est|gmbh|group|school|university|college|hospital|clinic|centre|center|شركه|موسسه|جامعه|مدرسه|كليه|مستشفي|مركز|مصنع)(?![\p{L}])|l\.l\.c|ذ\.\s?م/u.test(low(n));
// A name of a person after the word for a side of the deal, in the last lines of the paper
function signsFor(doc, p) {
  if (isCompany(p.name) || !looksLikeName(p.name)) return false;
  const body = doc.passages.filter((g) => g.part === 'body' && g.text.trim());
  const i = body.findIndex((g) => g.id === p.at);
  const line = i >= 0 ? body[i].text.split('\n').find((l) => l.includes(p.name)) ?? '' : '';
  return i >= body.length - 3 || (line.match(/\p{L}{3,}\s*:/gu) ?? []).length > 1;
}
export function findText(doc, name) {
  const key = orgKey(name).replace(/ /g, '');
  if (key.length < 4) return null;
  for (const g of doc.passages) {
    if (g.part === 'footer') continue;
    let pos = 0;
    for (const line of g.text.split('\n')) {
      if (orgKey(line).replace(/ /g, '').includes(key)) {
        const i = line.toLowerCase().indexOf(name.toLowerCase());
        return evidence(doc, g.id, pos + Math.max(0, i), i >= 0 ? pos + i + name.length : pos + line.length);
      }
      pos += line.length + 1;
    }
  }
  return null;
}
function nearLine(doc, name) {
  for (const g of doc.passages.slice(0, 40)) {
    const line = g.text.split('\n')[0];
    const lead = /^\s*(?:[^:\n]{1,25}:\s*)?/.exec(line)[0].length; // "To: Alder Pumps Oy"
    const t = line.slice(lead).trim();
    if (t.length < 4 || t.length > 80) continue;
    const c = compareOrgs(name, t);
    if (c === 'spelling' || (c === 'close' && /\b(?:llc|ltd|fze|co|est|company)\b|l\.l\.c|ذ\.م/i.test(low(t)))) return { c, p: { name: t, at: g.id, s: lead, e: lead + line.slice(lead).trimEnd().length } };
  }
  return null;
}
// 'same', 'other', or 'unknown': the contract does not say who sells, or the offer does not say who made it.
const JOB_DEAL = /\bemploy(?:er|ee|ment)\b|\bwork contract\b|\bjob contract\b|عقد (?:ال)?عمل(?!\p{L})|صاحب (?:ال)?عمل/u;
// A person in the line for the signature, without the name of a company
const onlySigns = (main, p) => !isCompany(p.name) && !orgLike(p.name) && (/_{4,}|\.{6,}/.test(passageOf(main, p.at)?.text ?? '') || main.passages.findIndex((g) => g.id === p.at) >= main.passages.length - 2);
export function supplierLink(main, quote) {
  if (sameSupplier(main, quote)) return 'same';
  const s = main.parties.filter((p) => ['supplier', 'party2', 'party1'].includes(p.role));
  const owner = ownerOf(quote);
  // The offer of a job comes from the employer, and he is a party of the contract.
  if (owner && main.parties.some((p) => ['same', 'spelling'].includes(compareOrgs(p.name, owner)))) return JOB_DEAL.test(low(main.passages.slice(0, 12).map((g) => g.text).join('\n'))) ? 'same' : 'unknown';
  const cited = quote.number && main.refs.some((r) => r.type === 'quote' && codeKey(r.code) === codeKey(quote.number.code));
  if (!s.length || !owner) return cited ? 'same' : 'unknown';
  // A Latin and an Arabic name cannot be compared letter by letter.
  const mine = s.filter((p) => isArabic(p.name) === isArabic(owner));
  if (!mine.length || (cited && mine.every((p) => p.role === 'supplier' && onlySigns(main, p)))) return cited ? 'same' : 'unknown';
  return mine.some((p) => compareOrgs(p.name, owner) === 'close') ? 'unknown' : 'other';
}
const isArabic = (x) => /[\u0621-\u064A]/.test(x);
export function sameSupplier(main, quote) {
  const s = main.parties.filter((p) => ['supplier', 'party2', 'party1'].includes(p.role));
  return s.some((p) => findText(quote, p.name) || nearLine(quote, p.name)?.c === 'spelling' || quote.parties.some((q) => q.role === 'supplier' && ['same', 'spelling'].includes(compareOrgs(p.name, q.name))));
}

// ---------- 9. Dates ----------

const AGREE = ['contract', 'purchase_order', 'order', 'price_schedule', 'people_list', 'payment_table', 'amendment'];
const PAST = /\b(?:was|were|had been|has been|have been|already)\b|\bdelivered on\b|(?:^|\s)(?:تم|تمت|سبق)(?:\s|$)/;
const ROLE_NAME = { start: 'start date', end: 'end date', delivery: 'delivery date', due: 'due date', issue: 'date', valid: 'date of validity', signed: 'date of signature' };

const BACKWARDS = /\b(?:from|between)\s+(?:the\s+)?(\d{1,2})(?:st|nd|rd|th)?\s*(?:to|until|till|and|[-–])\s*(?:the\s+)?(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?(?:january|february|march|april|may|june|july|august|september|october|november|december)\b|(?:^|\s)(?:من|بين)\s+(\d{1,2})\s*(?:الي|حتي|و|[-–])\s*(\d{1,2})\s+(?:يناير|فبراير|مارس|ابريل|مايو|يونيو|يوليو|اغسطس|سبتمبر|اكتوبر|نوفمبر|ديسمبر|جانفي|شباط|فيفري|اذار|نيسان|افريل|ايار|ماي|يونيه|حزيران|جوان|يوليه|تموز|جويليه|اوت|ايلول)/g;
export const datesOk = (n) => `${plural(n, 'date or period', 'dates and periods')} compared, no conflict`;
const UNTIL_THEN = /^\s*\)?\s*[,،(–-]?\s*(?:and\s+)?(?:(?:that is|which is|i\.?e\.?|so|meaning|اي)[,:]?\s*)?(?:(?:but\s+)?(?:not|no) later than|by|until|till|ending(?: on)?|ends? on|to|at the latest(?: on| by)?|اي(?: (?:حتي|في))?|(?:و)?(?:في |ب)?(?:موعد|تاريخ) اقصاه|حتي|الي|(?:و)?(?:ي|ت)نتهي)\s*(?:on |the |في |يوم )?$/;
// A first day and a last day in two places: do they belong to one thing? "The contract with Old Town ends on 31 March. Brightstep starts on 1 April."
// "Until 31 January the surcharge stays at 4%. From 1 February it is 6%." Labels ("Start date", "End date") and sentences about the deal do.
const AWAY = /\b(?:old|current|previous|existing|former|last|earlier|other)\s+(?:\p{L}+\s+)?(?:contract|agreement|lease|supplier|provider|company|firm|tenant|price|rate|offer|order)\b|\b(?:contract|agreement|lease|work|order)\s+(?:with|of)\s+\p{L}|(?:عقد|العقد|الاتفاقيه|المورد|الشركه|السعر|عقدنا)\s+(?:ال)?(?:قديم|حالي|سابق)|عقد\S*(?: \S+){0,3} مع |\b(?:is|are|be) closed\b|\bholidays?\b|\bon leave\b|\bour offer\b|\bmeeting\b|\bvacation\b|مغلق|(?:^|\s)اجازه|عطله|عرضنا|اجتماع/iu;
const lineAt1 = (text, i) => { const a = Math.max(0, ...[...text.slice(0, i).matchAll(/[.;؛]\s|\n/g)].map((m) => m.index + 1)); const b = text.slice(i).search(/[.;؛](?:\s|$)|\n/); return text.slice(a, b < 0 ? text.length : i + b); };
function oneThing(d, s, e) {
  const [x, y] = [s, e].map((f) => lineAt1(passageOf(d, f.at).text, f.s));
  if (s.at === e.at && x === y) return true;
  const n = (t) => findValues(t).filter((v) => ['money', 'percent'].includes(v.type)).length;
  if (n(x) && n(y)) return false; // two rates, one after the other
  const label = (t, f) => low(t).replace(/\d.*$/, '').trim().split(/\s+/).length <= 4 && t.length < 60;
  if (AWAY.test(low(x)) !== AWAY.test(low(y))) return false;
  if (label(x, s) && label(y, e)) return true;
  if (['contract', 'order', 'purchase_order', 'amendment', 'annex'].includes(d.type)) return true;
  // In a letter or in minutes both sentences must have a word in common before the verb, or the second one says "it".
  const words = (t, f) => new Set(fold(t.slice(0, Math.max(0, t.indexOf(passageOf(d, f.at).text.slice(f.s, f.e))))).split(' ').filter((w) => w.length > 3 && !/^(?:start|starts|begin|begins|end|ends|from|until|will|shall|this|that|with|and|the|يبدا|ينتهي|تبدا|تنتهي|حتي|اعتبارا|ابتداء)$/.test(w)));
  const [p, q] = [words(x, s), words(y, e)];
  return [...p].some((w) => q.has(w)) || /^\s*(?:and\s+)?(?:it|they|both)\b|^\s*و?(?:ينتهي|تنتهي|يبدا|تبدا)/.test(low(e.s > s.s ? y : x));
}

export function checkDates(docs, { order = null } = {}) {
  const findings = [];
  const good = [];
  // The order of day and month: a person's answer, or another date of the same document that has one reading (25/03/2027).
  const shown = new Map(docs.map((d) => [d, orderShown(d.facts.filter((x) => x.type === 'date'))]));
  const read = (d, x) => resolve(x, order ?? shown.get(d));
  const dayFirst = []; // dates with two readings that agree with another document when the day stands first
  const D = docs.map((d) => ({ d, f: d.facts.filter((x) => x.type === 'date' && !x.partial && x.part !== 'footer').map((x) => read(d, x)) }));
  const E = (d, f) => ev(d, f, { value: f.iso ?? f.alts?.join(' or ') ?? null });
  const say = (f) => (f.iso ? sayDate(f.iso) : f.alts.map(sayDate).join(' or '));
  const lo = (f) => f.iso ?? [...f.alts].sort()[0];
  const hi = (f) => f.iso ?? [...f.alts].sort()[1];
  let unclear = false;
  const push = (f, uses) => { if (uses.some((x) => x.ambiguous && !x.iso)) { unclear = true; f.status = S.look; f.detail = `${f.detail} A date here can be read as day/month or month/day.`.trim(); f.data.ambiguous = true; } findings.push(f); };

  // "from 6 September to 29 October" in the order and "from 6 September to 22 October" in the letter about it
  // "from 6 September to 29 October 2027": the first day has the year of the second one.
  const full = (l) => { const e = l.find((x) => x.role === 'end' && x.iso); return l.map((x) => { if (x.iso || !x.partial || !e || !x.pm) return x; const md = `${String(x.pm).padStart(2, '0')}-${String(x.pd).padStart(2, '0')}`; const y = Number(e.iso.slice(0, 4)); return { ...x, iso: `${md <= e.iso.slice(5) ? y : y - 1}-${md}` }; }); };
  const periods = D.map(({ d, f }) => ({ d, p: d.passages.flatMap((g) => { const x = full([...f, ...d.facts.filter((y) => y.type === 'date' && y.partial && y.part !== 'footer')].filter((y) => y.at === g.id && y.strong && ['start', 'end'].includes(y.role)).sort((p, q) => p.s - q.s)).filter((y) => y.iso); return x.length === 2 && x[0].role === 'start' && x[1].role === 'end' && x[0].iso < x[1].iso ? [{ s: x[0], e: x[1], g }] : []; }) }));
  // "from 18 to 20 October 2027": both days in one month
  for (const x of periods) for (const f of x.d.facts) {
    if (f.type !== 'date' || !f.iso || f.invalid || f.part === 'footer') continue;
    const g = passageOf(x.d, f.at);
    const m = /(?:^|[^\d.,/-])(\d{1,2})(?:st|nd|rd|th)?\s*(?:to|until|till|-|–|and|الي|حتي)\s*(?:the\s*)?$/.exec(low(g.text.slice(0, f.s)));
    if (!m || +m[1] < 1 || +m[1] >= +f.iso.slice(8) || x.p.some((y) => y.g.id === g.id)) continue;
    const iso = `${f.iso.slice(0, 8)}${m[1].padStart(2, '0')}`;
    x.p.push({ s: { ...f, iso, s: f.s - (m[0].length - m[0].search(/\d/)) }, e: f, g });
  }
  // "Pick up on 8 December, return on 10 December": the return comes after the pick up.
  for (const { d, f } of D) for (const x of f) {
    if (!x.iso || !/\breturn(?:ed)?(?: date)?\s*(?:on|by|:)?\s*(?:the )?$|(?:ارجاع|اعاده|ارجاعها)[^.\d]{0,20}$/.test(low(passageOf(d, x.at).text.slice(0, x.s)))) continue;
    const y = f.filter((z) => z.iso && z.at === x.at && z.e <= x.s && /\b(?:pick(?:ed)?[- ]?up|collect(?:ed|ion)?|handed over|hand-?over)(?: date)?\s*(?:on|:)?\s*(?:the )?$|(?:استلام|تسلم)[^.\d]{0,20}$/.test(low(passageOf(d, z.at).text.slice(0, z.s)))).pop();
    if (y && y.iso > x.iso) push({ key: `date-order:${d.file}:${x.at}:return`, kind: 'date-order', status: S.disagrees, title: `The return is on ${say(x)}, before the pick up on ${say(y)}`, detail: `Both dates stand in the ${titleOf(d)}.`, evidence: [E(d, y), E(d, x)], data: { doc: d.file } }, []);
  }
  // "The hire lasts 4 days, from 14 to 16 May 2027"
  for (const d of docs) for (const { ok, n, d: t, x, clock } of d.type === 'policy' ? [] : spanDays(d)) {
    const e = [ev(d, t, { value: t.value }), evidence(d, x.f.at, x.s, x.f.e, { value: `${x.from} to ${x.to}` })];
    if (ok) { good.push(...e); continue; }
    if (findings.some((f) => f.key.startsWith(`span-days:${d.file}`) && f.data.was === t.value)) continue; // the other language says the same
    push({ key: `span-days:${d.file}:${t.at}`, kind: 'date', status: S.disagrees, title: `${sayDate(x.from)} to ${sayDate(x.to)} is ${plural(n, t.unit)}, the text says ${plural(t.value, t.unit)}`, detail: `Both stand in the ${titleOf(d)}. ${clock ? 'The days are counted from hour to hour.' : 'The first and the last day are counted.'}`, evidence: e, data: { doc: d.file, was: t.value } }, []);
  }
  // "start on 14 June 2027 and are completed within 8 weeks, not later than 9 August 2027"
  for (const d of docs) {
    if (!['contract', 'order', 'purchase_order', 'quote', 'amendment'].includes(d.type)) continue;
    const D = d.facts.filter((f) => f.type === 'date' && f.iso && !f.partial && !f.ambiguous && !f.invalid && !f.hijri);
    // "begins on 3 July 2028 and takes 10 working days, until 14 July 2028": Friday or Sunday can be a working day, so all usual weeks are tried
    for (const w of d.facts) {
      if (w.type !== 'duration' || !w.working || w.unit !== 'day' || w.limit || !(w.value > 1 && w.value < 100)) continue;
      const g = passageOf(d, w.at);
      const e = D.filter((f) => f.at === w.at && f.s >= w.e).sort((x, y) => x.s - y.s)[0];
      const s = D.filter((f) => f.at === w.at && f.e <= w.s && w.s - f.e < 80 && f.role === 'start').pop();
      if (!e || !s || s.iso >= e.iso || !UNTIL_THEN.test(low(g.text.slice(w.e, e.s)))) continue;
      const last = (off, first) => { let day = s.iso; let left = w.value - first; while (left > 0) { day = addDays(day, 1); if (!off.includes(new Date(`${day}T00:00:00Z`).getUTCDay())) left--; } return day; };
      const ends = [[0, 6], [5, 6], [0], [5]].flatMap((off) => [last(off, 1), last(off, 0)]).sort();
      const near2 = (x) => dayDiff(ends[0], x) >= 0 && dayDiff(x, ends[ends.length - 1]) >= 0;
      if (near2(e.iso)) { good.push(E(d, s), E(d, e)); continue; }
      const free = Math.max(dayDiff(e.iso, ends[0]), dayDiff(ends[ends.length - 1], e.iso)); // holidays can move the last day a little
      push({ key: `date-work:${d.file}:${w.at}:${w.s}`, kind: 'date', status: e.iso > ends[ends.length - 1] && free <= 3 ? S.look : S.disagrees, title: `${plural(w.value, 'working day')} from ${sayDate(s.iso)} end on ${sayDate(last([0, 6], 1))}, the text says ${sayDate(e.iso)}`, detail: `All three stand in the ${titleOf(d)}. Saturday and Sunday are not counted here. With another weekend the day is not ${sayDate(e.iso)} either.`, evidence: [E(d, s), evidence(d, w.at, w.s, w.e, { value: w.value }), E(d, e)], data: { doc: d.file } }, [s, e]);
    }
    for (const w of d.facts) {
      if (w.type !== 'duration' || w.working || !['day', 'week', 'month'].includes(w.unit) || !Number.isInteger(w.value)) continue;
      const g = passageOf(d, w.at);
      // "start on 28 June 2027 and end on 23 August 2027, that is 8 weeks". The last week may end with its last working day.
      const till = D.filter((f) => f.at === w.at && f.e <= w.s).sort((x, y) => x.s - y.s);
      const [from1, to1] = till.slice(-2);
      if (w.unit !== 'day' && to1 && from1.role === 'start' && to1.role === 'end' && from1.iso < to1.iso && /^\s*(?:[,،(–-]|\bor\b)\s*(?:(?:and )?(?:that|this|which) is|i\.?e\.?|or|so|together|in (?:all|total)|(?:for )?a (?:period|term|time) of|for|(?:و(?:هي|هو)|اي|يعني|بمده|لمده|ومدتها|ومدته))?\s*$/.test(low(g.text.slice(to1.e, w.s)))) {
        const end = w.unit === 'month' ? addMonths(from1.iso, w.value) : addDays(from1.iso, w.value * 7);
        const off = dayDiff(end, to1.iso);
        if (off >= -4 && off <= 1) good.push(E(d, from1), E(d, to1));
        else push({ key: `date-within:${d.file}:${w.at}:${w.s}`, kind: 'date', status: S.disagrees, title: `${plural(w.value, w.unit)} from ${sayDate(from1.iso)} end on ${sayDate(end)}, the text says ${sayDate(to1.iso)}`, detail: `All three stand in the ${titleOf(d)}.`, calc: `${sayDate(from1.iso)} + ${plural(w.value, w.unit)} = ${sayDate(end)}`, evidence: [E(d, from1), E(d, to1), evidence(d, w.at, w.s, w.e, { value: w.value })], data: { doc: d.file } }, [from1, to1]);
        continue;
      }
      const e = D.filter((f) => f.at === w.at && f.s >= w.e).sort((x, y) => x.s - y.s)[0];
      // "The field work is done from 7 to 11 June 2027. The results are ready two weeks after the field work, on 25 June 2027."
      const aft = e && /^\s*(?:after|following|بعد)\s+(?:the\s+)?(?:(?:end|completion|last day)\s+of\s+(?:the\s+)?|(?:نهايه|انتهاء|اخر يوم(?: من)?)\s+)?([\p{L} ]{3,30}?)\s*[,،(–-]\s*(?:(?:that is|i\.?e\.?|اي)\s*)?(?:on|by|في|يوم)?\s*$/u.exec(low(g.text.slice(w.e, e.s)));
      if (aft) {
        const bones = aft[1].split(/\s+/).map((x) => x.replace(/^ال/, '')).filter((x) => x.length > 3);
        const from = bones.length ? D.filter((f) => f !== e && f.iso < e.iso && f.role !== 'issue' && (f.at !== w.at || f.e <= w.s) && (() => { const t = low(passageOf(d, f.at).text); const a = Math.max(0, t.slice(0, f.s).lastIndexOf('. ')); return bones.every((b) => t.slice(a, f.s).includes(b)); })()) : [];
        const last = from.map((f) => f.iso).sort().pop();
        if (last && new Set(from.map((f) => f.at)).size === 1) {
          const end = w.unit === 'month' ? addMonths(last, w.value) : addDays(last, w.value * (w.unit === 'week' ? 7 : 1));
          const x = from.find((f) => f.iso === last);
          if (Math.abs(dayDiff(end, e.iso)) <= 1) good.push(E(d, x), E(d, e));
          else push({ key: `date-within:${d.file}:${w.at}:${w.s}`, kind: 'date', status: S.disagrees, title: `${plural(w.value, w.unit)} after ${sayDate(last)} is ${sayDate(end)}, the text says ${sayDate(e.iso)}`, detail: `All three stand in the ${titleOf(d)}.`, calc: `${sayDate(last)} + ${plural(w.value, w.unit)} = ${sayDate(end)}`, evidence: [E(d, x), evidence(d, w.at, w.s, w.e, { value: w.value }), E(d, e)], data: { doc: d.file } }, [x, e]);
        }
        continue;
      }
      if (!e || !UNTIL_THEN.test(low(g.text.slice(w.e, e.s)))) continue;
      const near1 = D.filter((f) => f.at === w.at && f.e <= w.s && w.s - f.e < 160 && f.role === 'start');
      const all = D.filter((f) => f.role === 'start' && f.strong);
      const s = near1.pop() ?? (new Set(all.map((f) => f.iso)).size === 1 ? all[0] : null);
      if (!s || s.iso >= e.iso) continue;
      const end = w.unit === 'month' ? addMonths(s.iso, w.value) : addDays(s.iso, w.value * (w.unit === 'week' ? 7 : 1));
      if (Math.abs(dayDiff(end, e.iso)) <= 1) { good.push(E(d, s), E(d, e)); continue; }
      push({ key: `date-within:${d.file}:${w.at}:${w.s}`, kind: 'date', status: S.disagrees, title: `${plural(w.value, w.unit)} from ${sayDate(s.iso)} end on ${sayDate(end)}, the text says ${sayDate(e.iso)}`, detail: `All three stand in the ${titleOf(d)}.`, calc: `${sayDate(s.iso)} + ${plural(w.value, w.unit)} = ${sayDate(end)}`, evidence: [E(d, s), evidence(d, w.at, w.s, w.e, { value: w.value }), E(d, e)], data: { doc: d.file } }, [s, e]);
    }
  }
  // "Arrival: 23 September", "Departure: 26 September" in a booking
  for (const x of periods) {
    if (x.p.length) continue;
    const one = (re) => { const l = x.d.facts.filter((f) => f.type === 'date' && f.iso && !f.invalid && re.test(low(passageOf(x.d, f.at).text.slice(0, f.s)).split('\n').pop())); return l.length === 1 ? l[0] : null; };
    const [s, e] = [one(/(?:arrival|check-?\s?in|(?:ال)?وصول)[^\d]{0,20}$/), one(/(?:departure|check-?\s?out|(?:ال)?مغادره)[^\d]{0,20}$/)];
    if (s && e && s.iso < e.iso) x.p.push({ s, e, g: passageOf(x.d, e.at) });
  }
  const base1 = periods.filter((x) => ['contract', 'order', 'purchase_order'].includes(x.d.type) && new Set(x.p.map((y) => y.s.iso + y.e.iso)).size === 1);
  if (base1.length === 1) for (const x of periods.filter((y) => ['letter', 'annex', 'unknown', 'other', 'record', 'people_list'].includes(y.d.type) && new Set(y.p.map((z) => z.s.iso + z.e.iso)).size === 1)) {
    const [p, q] = [base1[0].p[0], x.p[0]];
    if (p.s.iso === q.s.iso && p.e.iso === q.e.iso) { good.push(E(base1[0].d, p.e), E(x.d, q.e)); continue; }
    if ((p.s.iso !== q.s.iso && p.e.iso !== q.e.iso) || /chang|instead|extend|postpon|shorten|new (?:date|period|term)|تمديد|تاجيل|بدلا|تعديل/.test(low(q.g.text))) continue;
    const [u, v] = p.s.iso === q.s.iso ? [p.e, q.e] : [p.s, q.s];
    push({ key: `date-period:${base1[0].d.file}|${x.d.file}`, kind: 'date', status: S.disagrees, title: `The period ${u === p.e ? 'ends' : 'starts'} on ${say(u)} in the ${titleOf(base1[0].d)} and on ${say(v)} in the ${titleOf(x.d)}`, detail: `Both ${u === p.e ? 'start' : 'end'} on one day.`, evidence: [E(base1[0].d, u), E(x.d, v)], data: { a: base1[0].d.file, b: x.d.file } }, []);
  }

  for (const { d, f } of D) {
    // "from 20 to 12 September": the first day is later than the last day.
    for (const g of d.passages) for (const m of low(g.text).matchAll(BACKWARDS)) {
      const [p, q] = m[1] ? [m[1], m[2]] : [m[3], m[4]];
      if (Number(p) <= Number(q) || Number(p) > 31) continue;
      const quote1 = g.text.length === low(g.text).length ? [m.index, m.index + m[0].length] : [0, null];
      findings.push({ key: `date-back:${d.file}:${g.id}:${m.index}`, kind: 'date', status: S.disagrees, title: `The period goes back in time: from ${p} to ${q} of one month`, detail: `It stands in the ${titleOf(d)}.`, evidence: [evidence(d, g.id, ...quote1)], data: { doc: d.file } });
    }
    // "Friday, 23 March 2028": the name of the day and the date
    for (const x of f) {
      if (!x.iso || x.invalid || x.hijri) continue;
      const t = passageOf(d, x.at).text;
      const [p, q] = [new RegExp(`(?:^|[^\\p{L}])(${DAY_WORD})\\s*[,،]?\\s*(?:the\\s+)?$`, 'iu').exec(t.slice(0, x.s)), new RegExp(`^\\s*[(,،]?\\s*(${DAY_WORD})(?![\\p{L}])(?!\\s*,?\\s*(?:the\\s+)?\\d)`, 'iu').exec(t.slice(x.e))];
      const [w, a, b] = p ? [p[1], x.s - (p[0].length - p[0].indexOf(p[1])), x.e] : q ? [q[1], x.s, x.e + q[0].length] : [null];
      if (!w) continue;
      const n = DAY_LIST.findIndex(([en, ar]) => fold(w).startsWith(en) || fold(w).endsWith(ar));
      const real = new Date(`${x.iso}T00:00:00Z`).getUTCDay();
      if (n < 0 || n === real) continue;
      const own = x.role === 'issue' && d.type === 'letter'; // the day on which a letter was written changes nothing in the deal
      findings.push({ key: `date-weekday:${d.file}:${x.at}:${x.s}`, kind: 'date', status: own ? S.look : S.disagrees, soft: own, title: `"${t.slice(a, b).replace('(', '').trim()}": this day is a ${DAY_LIST[real][2]}`, detail: `The name of the day and the date do not fit. They stand in the ${titleOf(d)}.`, evidence: [evidence(d, x.at, a, b, { value: x.iso })], data: { doc: d.file } });
    }
    // "on Wednesday, 21 October": no year stands there, so the year next to the date of the paper counts
    const born = f.find((x) => x.role === 'issue' && x.iso)?.iso;
    if (born) for (const g of d.passages) {
      const t = low(g.text);
      if (t.length !== g.text.length) continue;
      for (const m of t.matchAll(DAY_NO_YEAR)) {
        const n = DAY_LIST.findIndex(([en, ar]) => fold(m[1]).startsWith(en) || fold(m[1]).endsWith(ar));
        const mo = MONTH_NAMES.findIndex((l) => l.some((w) => fold(m[3] ?? m[4]).startsWith(w)));
        const day = Number(m[2] ?? m[5]);
        const all = [-1, 0, 1].map((k) => new Date(Date.UTC(Number(born.slice(0, 4)) + k, mo, day))).filter((x) => x.getUTCDate() === day);
        const real = all.sort((x, y) => Math.abs(x - new Date(`${born}T00:00:00Z`)) - Math.abs(y - new Date(`${born}T00:00:00Z`)))[0];
        if (n < 0 || mo < 0 || !real || real.getUTCDay() === n || f.some((x) => x.at === g.id && x.s < m.index + m[0].length && m.index < x.e)) continue;
        // Half a year away it can be the day of another year.
        if (Math.abs(real - new Date(`${born}T00:00:00Z`)) > 150 * 864e5) continue;
        findings.push({ key: `date-weekday:${d.file}:${g.id}:${m.index}`, kind: 'date', status: S.disagrees, title: `"${g.text.slice(m.index, m.index + m[0].length).trim()}": this day is a ${DAY_LIST[real.getUTCDay()][2]} in ${real.getUTCFullYear()}`, detail: `The name of the day and the date do not fit. They stand in the ${titleOf(d)}.`, evidence: [evidence(d, g.id, m.index, m.index + m[0].length)], data: { doc: d.file } });
      }
    }
    // "from October 2027 to January 2028, that is 4 months"
    for (const g of d.passages) for (const m of normal(g.text).n.toLowerCase().matchAll(MONTHS_FROM)) {
      const no = (w) => MONTH_NAMES.findIndex((l) => l.some((n) => w.startsWith(n)));
      const [m1, m2, y2] = [no(m[1]), no(m[3]), Number(m[4])];
      const y1 = m[2] ? Number(m[2]) : m1 > m2 ? y2 - 1 : y2;
      const all = (y2 - y1) * 12 + m2 - m1 + 1;
      const [from, at] = normal(g.text).span(m.index, m.index + m[0].length);
      const dur = d.facts.filter((x) => x.type === 'duration' && x.unit === 'month' && x.at === g.id && !x.limit && !['notice', 'warranty', 'probation'].includes(x.role) && ((x.s >= at && x.s - at < 30 && !/[.;؛]/.test(g.text.slice(at, x.s))) || (x.e <= from + 2 && from - x.e < 4)));
      if (m1 < 0 || m2 < 0 || all < 2 || all > 60 || dur.length !== 1) continue;
      if (dur[0].value === all) { good.push(ev(d, dur[0])); continue; }
      findings.push({ key: `date-months:${d.file}:${g.id}:${from}`, kind: 'date', status: dur[0].value === all - 1 ? S.look : S.disagrees, title: `"${g.text.slice(from, at).trim()}" is ${plural(all, 'month')}, the text says ${plural(dur[0].value, 'month')}`, detail: `Both stand in the ${titleOf(d)}. The first and the last month were counted.`, evidence: [evidence(d, g.id, from, at), ev(d, dur[0])], data: { doc: d.file } });
    }
    for (const x of f) if (x.invalid) findings.push({ key: `date-bad:${d.file}:${x.at}:${x.s}`, kind: 'date', status: S.disagrees, title: `"${passageOf(d, x.at).text.slice(x.s, x.e)}" is not a date in the calendar`, detail: `It stands in the ${titleOf(d)}.`, evidence: [ev(d, x)], data: { doc: d.file } });
    const ok = f.filter((x) => !x.invalid && !x.hijri && (x.iso || x.alts));
    // Start and end that stand in one sentence or in one document
    let broken = false;
    for (const lang of ['en', 'ar', 'none']) {
      const S1 = ok.filter((x) => x.role === 'start' && x.strong && x.lang === lang);
      // "for 24 months, from 1 August 2027 to 31 July 2029" before "Effective date: 1 August 2027"
      const s = S1.find((x) => ok.some((y) => y.role === 'end' && y.strong && y.at === x.at && y.lang === lang) && d.facts.some((y) => y.type === 'duration' && y.role === 'term' && y.at === x.at)) ?? S1[0];
      const e = s && ok.find((x) => x.role === 'end' && x.strong && x.lang === lang && (x.at === s.at || ok.filter((y) => y.role === 'end' && y.lang === lang).length === 1));
      if (!s || !e) continue;
      if (hi(e) < lo(s) && !oneThing(d, s, e)) continue;
      if (hi(e) < lo(s)) broken = true;
      if (hi(e) < lo(s)) push({ key: `date-order:${d.file}:${e.at}`, kind: 'date', status: S.disagrees, title: `The end ${say(e)} is before the start ${say(s)}`, detail: `Both dates stand in the ${titleOf(d)}.`, calc: s.iso && e.iso ? `${dayDiff(s.iso, e.iso)} days` : null, evidence: [E(d, s), E(d, e)], data: { doc: d.file } }, []);
      else if (lo(e) < hi(s)) push({ key: `date-order:${d.file}:${e.at}`, kind: 'date', status: S.look, title: `The end can be before the start: ${say(s)} and ${say(e)}`, detail: '', evidence: [E(d, s), E(d, e)], data: { doc: d.file } }, [s, e]);
      else {
        good.push(E(d, s), E(d, e));
        const term = d.facts.find((x) => x.type === 'duration' && x.role === 'term' && (!x.soft || (x.at === s.at && ((s.s >= x.e && s.s - x.e < 16) || (x.s >= e.s && e.at === x.at && x.s - e.e < 16)))) && ((x.at === s.at && Math.abs(x.s - s.s) < 220) || (x.whole && s.at !== e.at)) && ['month', 'year'].includes(x.unit));
        if (term && s.iso && e.iso) {
          const m = term.unit === 'year' ? term.value * 12 : term.value;
          const end = addMonths(s.iso, m);
          const gap = Math.abs(dayDiff(end, e.iso));
          // One year that ends on 28 February of a leap year: nobody means another day
          if (gap <= 1 || (/-02-28$/.test(e.iso) && /-03-01$/.test(end) && gap === 2)) good.push(ev(d, term));
          else push({ key: `date-term:${d.file}:${term.at}`, kind: 'date', status: gap > 5 ? S.disagrees : S.look, title: `${plural(m, 'month')} from ${sayDate(s.iso)} end on ${sayDate(addDays(end, -1))}, the text says ${sayDate(e.iso)}`, detail: `Both stand in the ${titleOf(d)}.`, calc: `${sayDate(s.iso)} + ${plural(m, 'month')} = ${sayDate(addDays(end, -1))}`, evidence: [ev(d, term), E(d, e)], data: { doc: d.file, was: e.iso, right: [end, addDays(end, -1)] } }, []);
        }
      }
    }
    // "The work starts on 8 February 2027 and takes 10 weeks. The handover is on 18 April 2027."
    for (const w of ['contract', 'purchase_order', 'order', 'quote', 'amendment'].includes(d.type) ? d.facts : []) {
      if (w.type !== 'duration' || w.working || w.limit || !['day', 'week', 'month'].includes(w.unit) || !Number.isInteger(w.value) || w.value < 1) continue;
      const t = passageOf(d, w.at).text;
      if (!/\b(?:takes?|lasts?|needs?|(?:is|are|will be) (?:done|finished|completed|carried out|ready) (?:in|within)|(?:time|period|duration) (?:for the (?:works?|job|project) )?(?:is|of))\s*$|(?:^|\s)(?:و)?(?:(?:ت|ي)ستغرق|(?:ت|ي)ستمر|مدتها|مدته|(?:خلال|في) مده)\s*$/.test(low(t.slice(0, w.s)))) continue;
      const s = ok.filter((x) => x.at === w.at && x.e <= w.s && w.s - x.e < 60 && x.role === 'start' && x.iso && !x.partial).pop();
      const lang = passageOf(d, w.at).lang;
      const last = ok.filter((x) => x.iso && !x.partial && !x.inGrid && passageOf(d, x.at).lang === lang && /\b(?:hand-?\s?over|completion|the works? (?:ends?|is (?:ready|finished|complete[d]?)))\b(?: date| day| of (?:the )?[a-z]+)?\s*(?:(?:is|takes place|will be|planned)\s*)*(?:on|:)?\s*(?:the )?$|(?:^|\s)(?:و|ي|ت)*(?:يكون )?(?:ال)?(?:تسليم|انجاز)(?: (?:ال)?(?:نهايي|اعمال|مشروع))?\s*(?:يكون |هو |يتم )?(?:في|يوم|بتاريخ|:)?\s*$/.test(low(passageOf(d, x.at).text.slice(Math.max(0, x.s - 60), x.s))));
      if (!s || new Set(last.map((x) => x.iso)).size !== 1 || last[0].iso <= s.iso || findings.some((f) => f.key.startsWith(`date-within:${d.file}`))) continue;
      const end = w.unit === 'month' ? addMonths(s.iso, w.value) : addDays(s.iso, w.value * (w.unit === 'week' ? 7 : 1));
      const off = dayDiff(end, last[0].iso);
      if (off >= -4 && off <= 1) { good.push(E(d, s), E(d, last[0])); continue; }
      push({ key: `date-within:${d.file}:${w.at}:${w.s}`, kind: 'date', status: S.disagrees, title: `${plural(w.value, w.unit)} from ${sayDate(s.iso)} end on ${sayDate(addDays(end, -1))}, the handover is on ${sayDate(last[0].iso)}`, detail: `All three stand in the ${titleOf(d)}.`, calc: `${sayDate(s.iso)} + ${plural(w.value, w.unit)} = ${sayDate(addDays(end, -1))}`, evidence: [E(d, s), evidence(d, w.at, w.s, w.e, { value: w.value }), E(d, last[0])], data: { doc: d.file } }, [s, last[0]]);
    }
    // Delivery inside the term
    const del = ok.filter((x) => x.role === 'delivery' && x.strong);
    const end = ok.find((x) => x.role === 'end' && x.strong);
    const start = ok.find((x) => x.role === 'start' && x.strong);
    if (['contract', 'purchase_order'].includes(d.type) && !broken) for (const x of del) {
      if (end && lo(x) > hi(end)) push({ key: `date-late:${d.file}:${x.at}`, kind: 'date', status: S.disagrees, title: `Delivery on ${say(x)} is after the end of the contract on ${say(end)}`, detail: '', evidence: [E(d, x), E(d, end)], data: { doc: d.file } }, []);
      else if (end && hi(x) > lo(end) && (x.ambiguous || end.ambiguous)) push({ key: `date-late:${d.file}:${x.at}`, kind: 'date', status: S.look, title: `Delivery can be after the end of the contract: ${say(x)} and ${say(end)}`, detail: '', evidence: [E(d, x), E(d, end)], data: { doc: d.file } }, [x, end]);
      else if (start && hi(x) < lo(start) && /\b(?:complet(?:ed?|ion)|finish(?:ed)?)\b|(?:ي|ت)?نجز|انجاز|(?:ي|ت)نتهي|الانتهاء من/.test(low(passageOf(d, x.at).text.slice(Math.max(0, x.s - 60), x.s))) && !PAST.test(low(ev(d, x).quote))) push({ key: `date-early:${d.file}:${x.at}`, kind: 'date', status: S.disagrees, title: `The work must be complete on ${say(x)}, before its start on ${say(start)}`, detail: `Both dates stand in the ${titleOf(d)}.`, calc: x.iso && start.iso ? `${dayDiff(start.iso, x.iso)} days` : null, evidence: [E(d, x), E(d, start)], data: { doc: d.file } }, []);
      // The tenant gets the shop some weeks before the year begins, to prepare it.
      else if (start && hi(x) < lo(start) && LEASE.test(low(`${titleText(d)} ${d.passages.slice(0, 6).map((g) => g.text).join(' ')}`)) && dayDiff(lo(x), lo(start)) <= 120) good.push(E(d, x));
      else if (start && hi(x) < lo(start)) push({ key: `date-early:${d.file}:${x.at}`, kind: 'date', status: S.look, title: `Delivery on ${say(x)} is before the start of the contract on ${say(start)}`, detail: '', evidence: [E(d, x), E(d, start)], data: { doc: d.file } }, []);
      else if (end) good.push(E(d, x));
    }
    // "Stage | Ready by": the launch or the handover stands before a stage above it
    for (const t of ['contract', 'purchase_order', 'order', 'quote', 'annex'].includes(d.type) ? d.tables : []) {
      const cell1 = (r, c) => (t.rows[r]?.[c] ? passageOf(d, t.rows[r][c]) : null);
      if (!/\b(?:stage|phase|milestone|step)s?\b|(?:ال)?(?:مرحله|مراحل)(?!\p{L})/u.test(low(`${cell1(0, 0)?.text ?? ''} ${cell1(0, 1)?.text ?? ''}`))) continue;
      const rows1 = t.rows.map((row, r) => { const l = r ? row.map((id) => ok.filter((x) => x.at === id && x.iso && !x.partial)) : []; const name = row.map((_, c) => cell1(r, c)).find((g) => g && /\p{L}{3}/u.test(g.text) && !d.facts.some((x) => x.at === g.id && x.type === 'date')); return l.flat().length === 1 && name ? { f: l.flat()[0], name: name.text.trim() } : null; }).filter(Boolean);
      const last = rows1[rows1.length - 1];
      if (rows1.length < 3 || !/\blaunch|\bfinal|hand-?\s?over|\bopening\b|go-?\s?live|\bcompletion\b|اطلاق|افتتاح|(?:ال)?نهايي|(?:ال)?تسليم/.test(low(last.name))) continue;
      const over = rows1.slice(0, -1).filter((x) => x.f.iso > last.f.iso);
      if (over.length === 1) push({ key: `date-order:${d.file}:${t.id ?? t.rows[0][0]}:stage`, kind: 'date-order', status: S.look, title: `"${short(last.name, 40)}" on ${say(last.f)} is before "${short(over[0].name, 40)}" on ${say(over[0].f)}`, detail: `Both dates stand in one table of the ${titleOf(d)}.`, evidence: [E(d, last.f), E(d, over[0].f)], data: { doc: d.file } }, [last.f, over[0].f]);
    }
    // A delivery or an end before the date of the document itself
    const own = d.issued && ok.find((x) => x.at === d.issued.at && x.s === d.issued.s);
    if (own && ['contract', 'purchase_order', 'order', 'quote', 'purchase_request'].includes(d.type)) for (const x of [...del, ...(end && !broken ? [end] : [])]) {
      if (hi(x) >= lo(own) || PAST.test(low(ev(d, x).quote)) || findings.some((f) => f.key === `date-early:${d.file}:${x.at}`)) { if (hi(x) >= lo(own)) good.push(E(d, x)); continue; }
      const what = x === end ? 'end' : /need|requir|want|مطلوب/.test(low(ev(d, x).quote)) ? 'date when the goods are needed' : 'delivery';
      push({ key: `date-early:${d.file}:${x.at}`, kind: 'date', status: x === end ? S.look : S.disagrees, title: `The ${what}, ${say(x)}, is before the date of the ${titleOf(d)}, ${say(own)}`, detail: 'Both dates stand in one document.', calc: x.iso && own.iso ? `${dayDiff(own.iso, x.iso)} days` : null, evidence: [E(d, x), E(d, own)], data: { doc: d.file } }, []);
    }
    // Due date of an invoice
    if (d.type === 'invoice') {
      const issue = d.issued && ok.find((x) => x.at === d.issued.at && x.s === d.issued.s);
      const due = ok.find((x) => x.role === 'due' && x.strong);
      if (issue && due) {
        const terms = [];
        for (const x of docs) if (x === d || ['contract', 'purchase_order', 'order'].includes(x.type)) for (const t of x.facts) if (t.type === 'duration' && t.role === 'payment_days' && !t.soft) terms.push({ x, t });
        const usable = terms.filter(({ t }) => t.unit === 'day' && !t.working && t.from !== 'other');
        // "30 days after the delivery": the days are counted from the one delivery note of the folder
        const late = terms.filter(({ x, t }) => t.unit === 'day' && !t.working && t.from === 'other' && /^\s*\)?\s*(?:days?|يوما|ايام)?\s*(?:after|from|of|following|من|بعد)\s+(?:the )?(?:date of |day of |تاريخ )?(?:the )?(?:receipt|delivery|receiving|acceptance|(?:ال)?استلام|(?:ال)?تسليم|(?:ال)?توريد)(?! (?:of )?(?:the |an? )?(?:tax )?(?:invoice|bill|(?:ال)?فاتوره))/.test(low(passageOf(x, t.at).text.slice(t.e, t.e + 70))));
        const came = [...new Map(docs.filter((x) => x.type === 'delivery_note' && x.issued?.iso).map((x) => [x.issued.iso, x])).values()];
        if (!usable.length && issue.iso && due.iso && came.length === 1 && new Set(late.map((u) => u.t.value)).size === 1 && docs.filter((x) => x.type === 'delivery_note').length === 1) {
          const { x, t } = late[0];
          const want = addDays(came[0].issued.iso, t.value);
          const eDay = E(came[0], came[0].issued);
          if (want === due.iso) good.push(E(d, due), eDay);
          else if (due.iso < want) push({ key: `due:${d.file}`, kind: 'due', status: dayDiff(due.iso, want) > 2 ? S.disagrees : S.look, title: `${sayNumber(t.value)} days from the delivery on ${sayDate(came[0].issued.iso)} is ${sayDate(want)}, the invoice says ${sayDate(due.iso)}`, detail: `The payment term stands in the ${TYPES[x.type]}.`, calc: `${sayDate(came[0].issued.iso)} + ${t.value} days = ${sayDate(want)}`, evidence: [E(d, due), ev(x, t), eDay], data: { doc: d.file } }, []);
        }
        // "14 days after the installation": any paper of the folder can give this day
        const other = terms.filter(({ t }) => t.unit === 'day' && !t.working && t.from === 'other');
        if (!usable.length && other.length && issue.iso && due.iso && !findings.some((f) => f.key === `due:${d.file}`)) {
          const days = docs.flatMap((x) => [x.issued?.iso ? E(x, x.issued) : null, ...x.facts.filter((f) => f.type === 'date' && f.iso && !f.partial && !f.ambiguous && f.part !== 'footer' && !(x === d && f.s === due.s && f.at === due.at)).map((f) => ({ ...E(x, f), iso1: f.iso }))].filter(Boolean).map((e, i) => ({ e, iso: e.iso1 ?? x.issued.iso })));
          const hit = days.find((z) => other.some(({ t }) => addDays(z.iso, t.value) === due.iso));
          if (hit) good.push(E(d, due), hit.e);
          else if (!late.length || came.length !== 1) push({ key: `due:${d.file}`, kind: 'due', status: S.unchecked, title: `The due date ${sayDate(due.iso)} was not calculated`, detail: `The ${TYPES[other[0].x.type]} counts the ${other[0].t.value} days from another day than the date of the invoice.`, evidence: [E(d, due), ev(other[0].x, other[0].t)], data: { doc: d.file } }, []);
        }
        if (issue.iso && due.iso && usable.length) {
          const hit = usable.find(({ t }) => addDays(issue.iso, t.value) === due.iso);
          if (hit) good.push(E(d, due), ev(hit.x, hit.t));
          else {
            const { x, t } = usable.find((u) => u.x === d) ?? usable[0];
            const want = addDays(issue.iso, t.value);
            const one = new Set(usable.map((u) => u.t.value)).size === 1; // the folder has one payment term
            push({ key: `due:${d.file}`, kind: 'due', status: x === d || t.from === 'invoice' || one ? S.disagrees : S.look, title: `${sayNumber(t.value)} days from ${sayDate(issue.iso)} is ${sayDate(want)}, the invoice says ${sayDate(due.iso)}`, detail: `The payment term stands in the ${x === d ? 'invoice' : TYPES[x.type]}.`, calc: `${sayDate(issue.iso)} + ${t.value} days = ${sayDate(want)}`, evidence: [E(d, due), ev(x, t), E(d, issue)], data: { doc: d.file, was: due.iso, right: want } }, []);
          }
        } else if (usable.length && !(issue.iso && due.iso)) {
          // The term shows which reading fits. When none fits, the date is wrong in both readings.
          const fits = (o) => usable.find(({ t }) => { const [a, b] = [resolve(issue, o), resolve(due, o)]; return a.iso && b.iso && addDays(a.iso, t.value) === b.iso; });
          const hit = fits('dmy') ?? fits('mdy');
          if (hit) good.push(E(d, due), ev(hit.x, hit.t));
          else {
            const { x, t } = usable.find((u) => u.x === d) ?? usable[0];
            push({ key: `due:${d.file}`, kind: 'due', status: S.look, title: `The due date is not ${sayNumber(t.value)} days after the invoice date`, detail: 'This is so in both readings of the dates.', evidence: [E(d, due), ev(x, t), E(d, issue)], data: { doc: d.file } }, []);
          }
        } else if (hi(due) < lo(issue)) push({ key: `due:${d.file}`, kind: 'due', status: S.disagrees, title: `The invoice is due on ${say(due)}, before its own date ${say(issue)}`, detail: '', evidence: [E(d, due), E(d, issue)], data: { doc: d.file } }, []);
      }
    }
  }
  // The same date in two documents
  const amended = docs.some((d) => d.type === 'amendment' && d.facts.some((f) => f.type === 'date' && ['end', 'delivery', 'start'].includes(f.role)));
  for (const role of ['start', 'end', 'delivery']) {
    const all = D.filter(({ d }) => AGREE.includes(d.type) && d.type !== 'amendment').map(({ d, f }) => ({ d, x: f.filter((y) => y.role === role && y.strong && !y.invalid && !y.hijri && (y.iso || y.alts)) })).filter((q) => q.x.length);
    for (let i = 1; i < all.length; i++) {
      const [a, b] = [all[0], all[i]];
      const pair = a.x.flatMap((x) => b.x.map((y) => [x, y, compareDates(x, y)]));
      const hit = pair.find((p) => p[2] === 'same');
      if (hit) { good.push(E(a.d, hit[0]), E(b.d, hit[1])); continue; }
      const df = pair.find((p) => p[2] === 'day-first');
      if (df) { good.push(E(a.d, df[0]), E(b.d, df[1])); dayFirst.push(df[0].iso ? E(b.d, df[1]) : E(a.d, df[0])); continue; }
      const un = pair.find((p) => p[2] === 'unclear');
      const [x, y] = un ?? pair[0];
      const key = `date-pair:${role}:${a.d.file}|${b.d.file}`;
      const single = a.x.filter((q, k, l) => l.findIndex((z) => z.iso === q.iso) === k).length === 1 && b.x.filter((q, k, l) => l.findIndex((z) => z.iso === q.iso) === k).length === 1;
      // An amendment that names the new date explains the difference.
      const fresh = a.d.type === 'contract' ? y : b.d.type === 'contract' ? x : null;
      const am = !un && fresh?.iso && D.filter(({ d }) => d.type === 'amendment').map(({ d, f }) => ({ d, z: f.find((q) => q.iso === fresh.iso && !['issue', 'signed', 'ref_date'].includes(q.role)) })).find((q) => q.z);
      if (am) {
        findings.push({ key, kind: 'date', status: S.explained, title: `The ${ROLE_NAME[role]} is ${say(x)} in the ${titleOf(a.d)} and ${say(y)} in the ${titleOf(b.d)}`, detail: `Explained by the ${titleOf(am.d)} ("${am.d.file}").`, explainedBy: [am.d.file], evidence: [E(a.d, x), E(am.d, am.z), E(b.d, y)], data: { a: a.d.file, b: b.d.file, role, va: x.iso, vb: y.iso } });
        continue;
      }
      // The end that was calculated from the term stands in the other paper: one wrong date, one point.
      const known = !un && role === 'end' && findings.find((f) => f.key.startsWith('date-term:') && ((f.data.doc === a.d.file && f.data.was === x.iso && f.data.right.includes(y.iso)) || (f.data.doc === b.d.file && f.data.was === y.iso && f.data.right.includes(x.iso))));
      if (known) { const [d2, z] = known.data.doc === a.d.file ? [b.d, y] : [a.d, x]; known.status = S.disagrees; known.detail += ` The ${titleOf(d2)} says ${say(z)} too.`; known.evidence.splice(1, 0, E(d2, z)); continue; }
      push({ key, kind: 'date', status: un || amended || !single ? S.look : S.disagrees, title: `The ${ROLE_NAME[role]} is ${say(x)} in the ${titleOf(a.d)} and ${say(y)} in the ${titleOf(b.d)}`, detail: amended ? 'There is an amendment that changes dates. Read the three together.' : '', evidence: [E(a.d, x), E(b.d, y)], data: { a: a.d.file, b: b.d.file, role, va: x.iso, vb: y.iso } }, un ? [x, y] : []);
    }
  }
  // The goods came after the date of delivery in the contract
  const promised = D.filter(({ d }) => ['contract', 'purchase_order', 'order'].includes(d.type)).map(({ d, f }) => ({ d, x: f.filter((y) => y.role === 'delivery' && y.strong && !y.invalid && !y.hijri && y.iso).sort((p, q) => q.iso.localeCompare(p.iso))[0] })).find((q) => q.x);
  if (promised) for (const { d, f } of D.filter((q) => q.d.type === 'delivery_note')) {
    const came = f.filter((y) => y.iso && !y.invalid && ['delivery', 'signed', 'issue', null].includes(y.role)).sort((p, q) => ['delivery', 'issue', 'signed', null].indexOf(p.role) - ['delivery', 'issue', 'signed', null].indexOf(q.role))[0];
    if (!came) continue;
    const late = dayDiff(promised.x.iso, came.iso);
    if (late <= 0) { good.push(E(d, came), E(promised.d, promised.x)); continue; }
    const am = D.filter((q) => q.d.type === 'amendment').map((q) => ({ d: q.d, z: q.f.find((y) => y.iso && y.iso >= came.iso && ['delivery', 'end', null].includes(y.role)) })).find((q) => q.z);
    const base = { key: `date-came:${d.file}`, kind: 'date', title: `The ${titleOf(d)} is dated ${say(came)}, ${plural(late, 'day')} after the delivery date ${say(promised.x)}`, calc: `${sayDate(came.iso)} - ${sayDate(promised.x.iso)} = ${plural(late, 'day')}`, data: { doc: d.file, a: promised.d.file, b: d.file, late } };
    if (am) findings.push({ ...base, status: S.explained, detail: `Explained by the ${titleOf(am.d)} ("${am.d.file}"), with the date ${say(am.z)}.`, explainedBy: [am.d.file], evidence: [E(d, came), E(am.d, am.z), E(promised.d, promised.x)] });
    else push({ ...base, status: S.disagrees, detail: `The delivery date stands in the ${titleOf(promised.d)}.`, evidence: [E(d, came), E(promised.d, promised.x)] }, []);
  }
  // "Contract No. ... dated ..." against the date of that contract
  for (const { d, f } of D) for (const x of f) {
    if (x.role !== 'ref_date' || !(x.iso || x.alts)) continue;
    const t = docs.find((y) => y !== d && y.number && codeKey(y.number.code) === codeKey(x.refCode) && y.issued);
    if (!t) continue;
    const own = read(t, t.issued);
    const signed = t.facts.filter((y) => y.type === 'date' && ['signed', 'issue'].includes(y.role)).map((y) => read(t, y));
    const c = compareDates(x, own);
    if (c === 'same' || signed.some((y) => compareDates(x, y) === 'same')) good.push(E(d, x), E(t, own));
    else if (c === 'day-first') { good.push(E(d, x), E(t, own)); dayFirst.push(x.iso ? E(t, own) : E(d, x)); }
    else push({ key: `ref-date:${d.file}:${x.at}`, kind: 'date', status: c === 'unclear' ? S.look : S.disagrees, title: `The ${titleOf(d)} says the ${titleOf(t)} is dated ${say(x)}, the document says ${say(own)}`, detail: '', evidence: [E(d, x), E(t, own)], data: { a: d.file, b: t.file } }, c === 'unclear' ? [x, own] : []);
  }
  // Order of documents
  const contract = docs.find((d) => d.type === 'contract');
  const issued = (d) => (d?.issued ? read(d, d.issued) : null);
  const ci = issued(contract);
  if (ci?.iso) for (const d of docs) {
    const x = issued(d);
    if (!x?.iso) continue;
    if (['invoice', 'amendment', 'delivery_note'].includes(d.type)) {
      // A proforma invoice is an offer with the form of a bill: it comes before the contract.
      if (x.iso < ci.iso && !(d.type === 'invoice' && d.passages.slice(0, 6).some((g) => /^\s*(?:pro-? ?forma\b|فاتوره (?:اوليه|مبدييه|مبدايه))/.test(low(g.text))))) push({ key: `before:${d.file}`, kind: 'date', status: S.look, title: `The ${titleOf(d)} is dated ${sayDate(x.iso)}, before the contract of ${sayDate(ci.iso)}`, detail: '', evidence: [E(d, x), E(contract, ci)], data: { doc: d.file } }, []);
      else good.push(E(d, x));
    }
    if (d.type === 'quote' && sameSupplier(contract, d)) {
      const v = D.find((q) => q.d === d).f.find((q) => q.role === 'valid' && q.iso);
      if (v && v.iso < ci.iso) push({ key: `valid:${d.file}`, kind: 'date', status: S.look, soft: true, title: `The quotation was valid until ${sayDate(v.iso)}, the contract is dated ${sayDate(ci.iso)}`, detail: '', evidence: [E(d, v), E(contract, ci)], data: { doc: d.file } }, []);
      else if (v) good.push(E(d, v));
    }
  }
  // Dates with two readings. The agent says it, and it does not choose one silently.
  const amb = D.flatMap(({ d, f }) => f.filter((x) => x.ambiguous && !x.iso).map((x) => ({ d, x })));
  const text = (e) => passageOf(e.d, e.x.at).text.slice(e.x.s, e.x.e);
  if (amb.length && !unclear) {
    findings.push({
      key: 'date-ambiguous', kind: 'date-order', status: S.unchecked, title: amb.length === 1 ? `"${text(amb[0])}" can be ${say(amb[0].x)}` : `${amb.length} dates have two readings, for example "${text(amb[0])}": ${say(amb[0].x)}`,
      detail: `The document does not say which part is the day. ${dayFirst.length ? `When the day stands first, ${plural(dayFirst.length, 'date agrees', 'dates agree')} with the other documents.` : 'No result depends on it.'}`, evidence: amb.slice(0, 6).map((e) => E(e.d, e.x)), data: { ambiguous: true, dayFirst: dayFirst.length },
    });
  }
  const fromDoc = order ? [] : D.filter(({ d, f }) => shown.get(d) && f.some((x) => x.byOrder));
  for (const { d, f } of fromDoc) {
    const proof = d.facts.find((x) => x.type === 'date' && x.order);
    findings.push({ key: `date-shown:${d.file}`, kind: 'date-order', status: S.agrees, title: `In the ${titleOf(d)} the ${shown.get(d) === 'dmy' ? 'day' : 'month'} stands first`, detail: `"${passageOf(d, proof.at).text.slice(proof.s, proof.e)}" has one reading, so the other dates of this document were read in the same way.`, evidence: [ev(d, proof), ...f.filter((x) => x.byOrder).slice(0, 3).map((x) => E(d, x))], data: { doc: d.file } });
  }
  const hijri = D.flatMap(({ d, f }) => f.filter((x) => x.hijri).map((x) => ({ d, x })));
  if (hijri.length) findings.push({ key: 'date-hijri', kind: 'date', status: S.unchecked, title: `${plural(hijri.length, 'date')} in the Hijri calendar ${hijri.length === 1 ? 'was' : 'were'} not compared`, detail: 'The agent compares dates of the Gregorian calendar.', evidence: hijri.slice(0, 4).map((e) => ev(e.d, e.x)), data: {} });
  const bad = findings.filter((f) => f.status !== S.agrees && f.status !== S.unchecked);
  const uniq = good.filter((e, i) => good.findIndex((x) => x.file === e.file && x.at === e.at && x.s === e.s) === i);
  if (uniq.length) findings.push({ key: 'date-ok', kind: 'date', status: S.agrees, title: datesOk(uniq.length), detail: '', evidence: uniq.slice(0, 8), data: { all: uniq.map((e) => ({ file: e.file, at: e.at, s: e.s, e: e.e })) } });
  return { result: bad.length ? bad.map((f) => f.title).join('; ') + '.' : uniq.length ? 'The dates fit together.' : 'There are no dates to compare.', findings, none: !findings.length };
}
export const codeKey = (c) => normal(c).n.toUpperCase().replace(/[^A-Z0-9\u0621-\u064A]/g, '');

// ---------- 11. Blanks ----------

export function findBlanks(docs) {
  const findings = [];
  let sign = 0;
  for (const d of docs) {
    if (d.type === 'policy') continue;
    for (const b of d.blanks) {
      if (b.sign) { sign++; continue; }
      // "TBD", "XX", "[cost centre]", or an empty line after "price": nobody writes this on purpose in a final text.
      const g = passageOf(d, b.at);
      const mark = g.text.slice(b.s, b.e);
      const [before, after] = [g.text.slice(g.text.lastIndexOf('\n', b.s - 1) + 1, b.s), g.text.slice(b.e).split('\n')[0]];
      const letters = (t) => (t.match(/\p{L}/gu) ?? []).length;
      // "Mr ........ travels with the group", "Site manager: ______", "..../..../2027": something is missing in the sentence or in the field.
      const inside = letters(before) >= 3 && letters(after) >= 3 && !/[_.…]{3,}/.test(after);
      const field = /\p{L}\s*:\s*$/u.test(before) && !/(?:remark|note|comment|other|ملاحظ)\S*\s*:\s*$/i.test(low(before));
      const sure = !/^[\s_.…-]*$/.test(mark) || inside || field || VALUE_WORD.test(low(g.text.slice(Math.max(0, b.s - 40), b.s)));
      findings.push({ key: `blank:${d.file}:${b.at}:${b.s}`, kind: 'blank', status: sure ? S.disagrees : S.look, soft: true, title: `A blank was left in the ${titleOf(d)}: "${short(evidence(d, b.at, b.s, b.e).quote, 80)}"`, detail: 'Fill it in or remove it before the signature.', evidence: [evidence(d, b.at, b.s, b.e)], data: { doc: d.file, at: b.at, s: b.s, e: b.e } });
    }
  }
  if (!findings.length) findings.push({ key: 'blank-ok', kind: 'blank', status: S.agrees, title: 'No blank places were found', detail: `Every passage was read in ${plural(docs.filter((d) => d.type !== 'policy').length, 'document')}. ` + (sign ? `${plural(sign, 'empty line')} for a signature or a date of signature ${sign === 1 ? 'is' : 'are'} empty, as before a signature.` : ''), evidence: docs.flatMap((d) => d.blanks.filter((b) => b.sign).slice(0, 1).map((b) => evidence(d, b.at, b.s, b.e))).slice(0, 3), data: { sign } });
  return { result: findings[0].status === S.agrees ? 'No blank places were found.' : `${plural(findings.length, 'blank place')} found.`, findings };
}

// ---------- 12. References ----------

// 118 and 120 are two papers of one row of numbers. 5988 and 5898 are one number with a typing mistake.
function inRow(a, b) {
  const [x, y] = [a, b].map((c) => /^(.*?)(\d+)$/.exec(codeKey(c)));
  return !!x && !!y && x[1] === y[1] && x[2].length === y[2].length && Math.abs(Number(x[2]) - Number(y[2])) <= 5;
}

export function compareReferences(docs) {
  const findings = [];
  const good = [];
  const suppliers = (d) => d.parties.filter((p) => p.role === 'supplier').map((p) => p.name);
  // Two bidders: each of them has a quotation with its own number.
  const strangers = (x, y) => { const [a, b] = [suppliers(x), suppliers(y)]; return a.length > 0 && b.length > 0 && a.every((p) => b.every((q) => compareOrgs(p, q) === 'different')); };
  for (const type of ['contract', 'purchase_order', 'order', 'purchase_request', 'invoice', 'delivery_note', 'quote']) {
    const every = docs.filter((d) => d.type === type && d.number);
    const tooClose = (code) => every.some((o) => { const k = codeKey(o.number.code); return k === codeKey(code) || (editDistance(codeKey(code), k, 3) <= 2 && !inRow(code, o.number.code)); });
    // An offer that came by e-mail: "Subject: our quotation K-20". The number is its own, and it is another offer.
    if (type === 'quote') for (const d of docs) {
      if (!['letter', 'unknown', 'other'].includes(d.type) || d.number) continue;
      const head = new Set(d.passages.slice(0, 8).map((g) => g.id));
      const mine = d.refs.filter((r) => r.strong && r.type === 'quote');
      if (mine.length && new Set(mine.map((r) => codeKey(r.code))).size === 1 && head.has(mine[0].at) && !tooClose(mine[0].code)) every.push({ ...d, number: mine[0], mailed: d });
    }
    for (const d of docs) {
      if (every.some((o) => o.mailed === d)) continue;
      const owners = every.filter((o) => o === d || type !== 'quote' || o.mailed || !strangers(d, o));
      const cited = d.refs.filter((r) => r.strong && (r.type === type || (type === 'order' && r.type === 'booking' && every.some((o) => o.label === 'booking')) || (type === 'contract' && r.type === 'policy' && every.some((o) => /insurance|تامين/.test(low(titleText(o))))) || (type === 'purchase_order' && r.type === 'order' && !docs.some((x) => x.type === 'order' && x.number))) && !(d.number && codeKey(r.code) === codeKey(d.number.code) && d.type === type));
      if (!cited.length || !owners.length) continue;
      if (owners.includes(d) && owners.length === 1) continue;
      const hit = cited.find((r) => owners.some((o) => o !== d && codeKey(o.number.code) === codeKey(r.code)));
      if (hit) { const o = owners.find((x) => codeKey(x.number.code) === codeKey(hit.code)); good.push(ev(d, hit), ev(o.mailed ?? o, o.number)); }
      const wrong = cited.filter((r) => !owners.some((o) => codeKey(o.number.code) === codeKey(r.code)));
      for (const r of wrong) {
        const far = (x) => editDistance(codeKey(r.code), codeKey(x.number.code), 3);
        const all = owners.filter((x) => x !== d);
        const free = all.filter((x) => !cited.some((c) => c !== r && codeKey(c.code) === codeKey(x.number.code)));
        // The order is with one bidder: his offer is the one that it must name.
        const his = type === 'quote' && !hit && cited.length === 1 && all.length > 1 && d.type !== 'quote' ? all.filter((x) => !x.mailed && sameSupplier(d, x)) : [];
        const others = his.length === 1 ? his : hit && free.length ? free : all;
        const o = others.slice().sort((x, y) => far(x) - far(y))[0] ?? owners[0];
        if (/^\d{1,2}$/.test(codeKey(r.code)) && codeKey(o.number.code).length >= 4) continue; // "and its annex No. 1"
        const digits = (c) => [...codeKey(c)].sort().join('');
        const typo = far(o) <= 2 && (codeKey(r.code).length >= 4 || (codeKey(r.code).length === 3 && free.length === 1 && o === free[0] && digits(r.code) === digits(o.number.code)));
        // "Delivery notes: 771, 802 and 815" on the bill, and 815 is not here
        if (hit && !typo && type === 'delivery_note' && d.type === 'invoice') { findings.push({ key: `ref:${d.file}:${type}:${codeKey(r.code)}`, kind: 'reference', status: S.unchecked, title: `The ${titleOf(d)} names ${TYPES[type]} ${r.code}, and it is not in the folder`, detail: 'What came with it was not compared.', evidence: [ev(d, r)], data: { a: d.file, code: r.code } }); continue; }
        if (hit && !typo) continue; // a second contract can be cited next to the right one
        // Delivery notes, quotations and invoices have numbers in a row: 118 and 119 are two papers.
        const row = ['delivery_note', 'quote', 'invoice'].includes(type);
        if (hit && row && (inRow(r.code, o.number.code) || cited.some((x) => codeKey(x.code) === codeKey(o.number.code)))) continue;
        if (findings.some((f) => f.key === `ref:${d.file}:${type}:${codeKey(r.code)}`)) continue;
        // One number is almost the number of a paper in the folder, and of no other paper.
        const near2 = others.filter((x) => far(x) <= 2).length;
        const sure = typo ? near2 === 1 && (others.length <= 1 || !row || !inRow(r.code, o.number.code)) : others.length <= 1 && cited.length === 1;
        if (!typo && ['letter', 'unknown', 'other', 'record'].includes(d.type) && row) {
          findings.push({ key: `ref:${d.file}:${type}:${codeKey(r.code)}`, kind: 'reference', status: S.unchecked, title: `The ${titleOf(d)} names ${TYPES[type]} ${r.code}, and it is not in the folder`, detail: 'It may be another offer or an earlier paper.', evidence: [ev(d, r)], data: { a: d.file, code: r.code } });
          continue;
        }
        findings.push({ key: `ref:${d.file}:${type}:${codeKey(r.code)}`, kind: 'reference', status: sure ? S.disagrees : S.look, title: `The ${titleOf(d)} names ${TYPES[type]} ${r.code}, the ${TYPES[type]} in the folder is ${o.number.code}`, detail: typo ? 'The two numbers are almost the same. One of them is probably a typing mistake.' : 'It may belong to another deal.', evidence: [ev(d, r), ev(o.mailed ?? o, o.number)], data: { a: d.file, b: o.file, code: r.code, want: o.number.code, at: r.at, s: r.s, e: r.e } });
      }
    }
    // "Reference: GBA-2027-038" on the bill, and the contract is GBA-2027-083: the same digits in another order.
    if (['contract', 'purchase_order', 'order'].includes(type)) for (const o of every) for (const d of docs) {
      const k = codeKey(o.number.code);
      if (d === o || o.mailed || k.length < 6 || d.refs.some((r) => codeKey(r.code) === k)) continue;
      const sorted = (c) => [...codeKey(c)].sort().join('');
      const r = d.refs.find((x) => !x.type && codeKey(x.code) !== k && sorted(x.code) === sorted(o.number.code) && editDistance(codeKey(x.code), k, 3) <= 2 && !docs.some((y) => y.number && codeKey(y.number.code) === codeKey(x.code)));
      if (r) findings.push({ key: `ref:${d.file}:${type}:${codeKey(r.code)}`, kind: 'reference', status: S.disagrees, title: `The ${titleOf(d)} has the number ${r.code}, the ${TYPES[type]} in the folder is ${o.number.code}`, detail: 'The two numbers have the same digits in another order. One of them is probably a typing mistake.', evidence: [ev(d, r), ev(o, o.number)], data: { a: d.file, b: o.file, code: r.code, want: o.number.code, at: r.at, s: r.s, e: r.e } });
    }
    for (const o of every) {
      if (o.mailed) continue;
      // The number of the document itself, written differently in another place of the same document
      const own = o.refs.filter((r) => r.type === type && codeKey(r.code) !== codeKey(o.number.code) && editDistance(codeKey(r.code), codeKey(o.number.code), 2) <= 2 && codeKey(r.code).length >= 5);
      for (const r of own.slice(0, 2)) if (!every.some((x) => codeKey(x.number.code) === codeKey(r.code))) findings.push({ key: `ref-own:${o.file}:${codeKey(r.code)}`, kind: 'reference', status: S.disagrees, title: `The ${TYPES[type]} has two numbers: ${o.number.code} and ${r.code}`, detail: 'Both stand in one document.', evidence: [ev(o, o.number), ev(o, r)], data: { a: o.file, b: o.file, code: r.code, want: o.number.code } });
    }
  }
  // "offer BL-309" in the contract and "offer BL-390" in the approval, and the offer itself is not in the folder: the same digits in another order
  for (const type of ['quote', 'contract', 'purchase_order']) {
    if (docs.some((d) => d.type === type && d.number)) continue;
    const named = docs.map((d) => ({ d, l: [...new Map(d.refs.filter((r) => r.strong && r.type === type && !(d.number && codeKey(r.code) === codeKey(d.number.code))).map((r) => [codeKey(r.code), r])).values()] })).filter((x) => x.l.length === 1);
    for (let i = 0; i < named.length; i++) for (let j = i + 1; j < named.length; j++) {
      const [x, y] = [named[i], named[j]];
      const [p, q] = [codeKey(x.l[0].code), codeKey(y.l[0].code)];
      if (p === q || p.length !== q.length || p.length < 3 || [...p].sort().join('') !== [...q].sort().join('') || strangers(x.d, y.d)) continue;
      findings.push({ key: `refs:${type}:${x.d.file}|${y.d.file}`, kind: 'term', status: S.disagrees, title: `The ${titleOf(x.d)} names ${TYPES[type]} ${x.l[0].code}, the ${titleOf(y.d)} names ${TYPES[type]} ${y.l[0].code}`, detail: 'The digits are the same in another order.', evidence: [ev(x.d, x.l[0]), ev(y.d, y.l[0])], data: { a: x.d.file, b: y.d.file, what: `number of the ${TYPES[type]}` } });
    }
  }
  if (good.length) findings.push({ key: 'ref-ok', kind: 'reference', status: S.agrees, title: `${plural(good.length / 2, 'document')} ${good.length === 2 ? 'names' : 'name'} the right number`, detail: '', evidence: good.slice(0, 8), data: {} });
  const bad = findings.filter((f) => ![S.agrees, S.unchecked].includes(f.status));
  return { result: bad.length ? bad.map((f) => f.title).join('; ') + '.' : good.length ? 'The documents name the right numbers.' : 'No document names the number of another one.', findings, none: !findings.length };
}

// ---------- 13. A third place for a value ----------

export function findSupport(finding, [a, b], docs) {
  const own = finding.evidence.map((e) => `${e.file}:${e.at}`);
  const out = { a: [], b: [] };
  for (const d of docs) {
    if (d.type === 'quote' && !docs.some((m) => m.type === 'contract' && sameSupplier(m, d))) continue;
    for (const t of totalsOf(d)) {
      if (own.includes(`${d.file}:${t.at}`)) continue;
      for (const [k, v] of [['a', a], ['b', b]]) if (t.value !== null && (typeof v === 'number' ? same(t.value, v) : t.value === v)) out[k].push({ ...ev(d, t, { value: v }), doc: titleOf(d) });
    }
    if (finding.kind === 'headcount') {
      for (const f of d.facts) if (f.role === 'headcount' && !f.limit && !own.includes(`${d.file}:${f.at}`)) for (const [k, v] of [['a', a], ['b', b]]) if (f.value === v) out[k].push({ ...ev(d, f, { value: v }), doc: titleOf(d) });
      for (const x of itemsOf(d)) if (x.qty && !x.cancelled && !own.includes(`${d.file}:${x.qty.at}`) && /person|people|student|guest|participant|ticket|visa|seat|insurance|hotel|شخص|طالب|طلاب|تذكره|تذاكر|تاشير/.test(low(x.desc))) for (const [k, v] of [['a', a], ['b', b]]) if (x.qty.value === v) out[k].push({ ...evidence(d, x.qty.at, 0, null, { value: v, item: short(x.desc, 80) }), doc: titleOf(d) });
      continue;
    }
    if (typeof a === 'number') for (const f of d.facts) if (f.role === 'part' && f.pct) for (const [k, v] of [['a', a], ['b', b]]) if (near((v * f.pct) / 100, f.value, 0.51)) out[k].push({ ...ev(d, f, { value: f.value }), doc: titleOf(d), part: `${sayPct(f.pct)} of ${sayNumber(v)} = ${sayNumber(f.value)}` });
  }
  // Other documents say more than another place in the same document, so they stand in front.
  const inside = (e) => finding.evidence.some((x) => x.file === e.file);
  for (const l of [out.a, out.b]) l.sort((x, y) => inside(x) - inside(y));
  const files = (l) => [...new Set(l.map((e) => e.doc))];
  const fmt = (v) => (typeof v === 'number' ? sayNumber(v) : sayDate(v));
  const say = (v, l) => `${fmt(v)} also stands in ${plural(l.length, 'other place')} (${list(files(l))})`;
  const lead = out.a.length && !out.b.length ? 'a' : out.b.length && !out.a.length ? 'b' : null;
  return { result: lead ? `${say(lead === 'a' ? a : b, out[lead])}. ${fmt(lead === 'a' ? b : a)} stands in no other place.` : out.a.length || out.b.length ? `Both values stand in other places, so this does not decide it.` : 'Neither value stands in another place.', findings: [], evidence: [...out.a, ...out.b].slice(0, 6), data: { lead, a: out.a, b: out.b } };
}

export { bilingualColumns, pairClauses };
