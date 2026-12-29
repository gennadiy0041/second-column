// What was compared with nothing. A person must know which paper, which column and which value nobody looked at.
// Every line here follows from the findings and from the facts, so it cannot promise a check that was not made.

import { STATUS as S, itemsOf } from './checks.js';
import { sentenceAt } from './facts.js';
import { clocksIn, rangesIn, sizesIn } from './alike.js';
import { passageOf } from './read.js';
import { cellNumber, headKind } from './tables.js';
import { low } from './normal.js';
import { sayDate } from './dates.js';
import { cap, list, plural, sayMoney, sayNumber, short } from './say.js';

const near = (a, b) => Math.abs(a - b) < 0.006;
// Findings that list places of many files without comparing them with each other
const LOOSE = new Set(['date-ok', 'blanks-ok', 'date-ambiguous', 'date-hijri']);
const done = (f) => !f.gone && ![S.unchecked, S.missing].includes(f.status);

// The cells and passages that a finding put next to a place in another file
function compared(findings) {
  const at = new Set();
  const files = new Set();
  for (const f of findings) {
    if (!done(f) || f.kind === 'blank') continue;
    const e = f.evidence ?? [];
    const met = LOOSE.has(f.key) ? e.filter((x) => e.some((y) => y.file !== x.file && y.value && y.value === x.value)) : new Set(e.map((x) => x.file)).size > 1 ? e : [];
    for (const x of met) { at.add(`${x.file}|${x.at}`); files.add(x.file); }
  }
  return { at, files };
}

// Numbers that only name a thing
const ID = /\b(?:no|nr|number|id|code|ref\w*|serial|phone|mobile|tel|room|passport|licen[cs]e|plate|page)\b\.?|^#|رقم|كود|رمز|هاتف|جوال|تسلسل|جواز|لوحه/;
// Did a fact of this paper meet a fact of another file?
export const meets = (docs, findings, file) => compared(findings.filter((f) => !['reference', 'party'].includes(f.kind))).files.has(file);
const unitDays = { hour: 1 / 24, day: 1, week: 7, month: 30, year: 365 };
const SKIP = new Set(['issue', 'signed', 'ref_date', 'vat', 'due']);
// The values of a paper as a signer thinks of them: money, percents, days and periods
function valuesOf(doc) {
  const out = [];
  for (const f of doc.facts) {
    if (f.part === 'footer' || f.inGrid || f.hijri || f.invalid || f.partial || SKIP.has(f.role) || f.refCode) continue;
    if (f.type === 'money' && f.value >= 1) out.push({ f, rank: 0, key: `m${f.value}`, say: sayMoney(f.value, f.currency ?? doc.currency) });
    else if (f.type === 'date' && f.iso) out.push({ f, rank: 1, key: `d${f.iso}`, say: sayDate(f.iso) });
    else if (f.type === 'percent') out.push({ f, rank: 2, key: `p${f.value}`, say: `${sayNumber(f.value)}%` });
    else if (f.type === 'duration' && Number.isFinite(f.value) && unitDays[f.unit]) out.push({ f, rank: 3, key: `t${f.value}${f.unit}`, say: plural(f.value, f.working ? `working ${f.unit}` : f.unit) });
    else if (['count', 'part_count'].includes(f.type) && f.value > 1 && Number.isFinite(f.value) && !passageOf(doc, f.at).table && !(f.value > 1900 && f.value < 2100)) out.push({ f, rank: 4, key: `c${f.value}`, say: `${sayNumber(f.value)}${f.noun ? ` ${asWritten(doc, f)}` : ''}` });
  }
  return out.filter((x, i) => out.findIndex((y) => y.key === x.key) === i);
}
const low1 = (t) => String(t).trim().slice(0, 24);
// The noun with the letters of the paper, not in the plain form that the agent compares
const asWritten = (doc, f) => { const t = passageOf(doc, f.at).text; const w = (t.slice(f.s, f.e + 40).match(/[\p{L}\u064B-\u0652]+(?:[ '’-][\p{L}\u064B-\u0652]+)*/gu) ?? []).join(' ').split(' '); const n = String(f.noun).trim().split(/\s+/); const i = w.findIndex((_, k) => low(w.slice(k, k + n.length).join(' ')) === low(n.join(' '))); return low1(i >= 0 ? w.slice(i, i + n.length).join(' ') : f.noun); };
// Every number, date and period of a paper, in its text and in its tables
function everything(doc) {
  const nums = [];
  const dates = new Set();
  const terms = [];
  const days = new Set(); // "keys on 28 January": a day without its year
  for (const f of doc.facts) {
    if (f.type === 'date') { if (f.iso) dates.add(f.iso); if (f.partial && f.pd && f.pm) days.add(`${String(f.pm).padStart(2, '0')}-${String(f.pd).padStart(2, '0')}`); for (const a of f.alts ?? []) dates.add(a); } else if (f.type === 'duration') terms.push(f.value * (unitDays[f.unit] ?? 0)); else if (Number.isFinite(f.value)) nums.push(f.value);
  }
  for (const g of doc.passages) if (g.table) { const n = cellNumber(g); if (n && Number.isFinite(n.value)) nums.push(n.value); if (g.date) dates.add(String(g.date).slice(0, 10)); }
  return { nums, dates, terms, days };
}
const standsIn = (x, all) => (x.f.type === 'date' ? all.dates.has(x.f.iso) || all.days.has(String(x.f.iso).slice(5)) : x.f.type === 'duration' ? all.terms.some((t) => t === x.f.value * unitDays[x.f.unit]) || all.nums.includes(x.f.value) : all.nums.some((n) => near(n, x.f.value)));

// Two values of one kind that stand near each other, one in the paper to sign and one in another paper, and nothing was compared with either of them:
// "Kitchen ready on 4 May" and "The kitchen comes on 14 May". The agent cannot say if they mean one thing. The person must look.
const UNIT = { hour: 'h', day: 'd', week: 'd', month: 'm', year: 'm' };
const DULL = /^(?:contract|agreement|order|party|parties|supplier|buyer|client|customer|company|contractor|landlord|tenant|seller|owner|provider|this|that|with|from|will|shall|must|each|every|before|after|within|until|their|they|have|been|than|more|less|price|amount|total|days?|weeks?|months?|years?|date|time|january|february|march|april|june|july|august|september|october|november|december|monday|tuesday|wednesday|thursday|friday|saturday|sunday|dirhams?|without|include[sd]?|including|valid|validity|costs?|works?|worked|need(?:s|ed)?|gives?|takes?|comes?|offers?|quotations?|invoices?|paid|pays?|payment|signed|يناير|فبراير|مارس|ابريل|مايو|يونيو|يوليو|اغسطس|سبتمبر|اكتوبر|نوفمبر|ديسمبر|عرض|العرض|صالح|ساري|يوما|شهرا|درهما|يدفع|يوم|ايام|شهر|سنه|درهم|عقد|العقد|خلال|قبل|بعد|الطرف|المورد|المشتري)$/;
// The cells above a cell: the words of its column
const heads = (doc, g) => { const t = doc.tables.find((x) => x.id === g.table); const r = t.rows.findIndex((x) => x.includes(g.id)); const c = t.rows[r].indexOf(g.id); return t.rows.slice(0, Math.min(r, 5)).map((x) => x[c]).filter((id) => id && !/\d/.test(passageOf(doc, id).text)); };
const about = (doc, f) => { const g = passageOf(doc, f.at); const row = g.table ? doc.tables.find((t) => t.id === g.table)?.rows.find((r) => r.includes(g.id)) : null; const [a, b] = sentenceAt(g.text, f.s, f.e); return new Set(low(row && g.text.length < 60 ? [...row, ...heads(doc, g)].filter(Boolean).map((id) => passageOf(doc, id).text).join(' ') : g.text.slice(a, b)).split(/[^\p{L}]+/u).filter((w) => w.length > 3 && !DULL.test(w)).map((w) => w.replace(/^(?:و|ب|ل)?ال/, '').replace(/(?:ing|ed|es|s)$/, '').slice(0, 7))); };
export function nearPairs(docs, findings, main) {
  if (!main || docs.length < 2) return [];
  const all = new Map(docs.map((d) => [d, everything(d)]));
  const seen = (d, f) => findings.some((x) => !x.gone && done(x) && !LOOSE.has(x.key) && (x.evidence ?? []).some((e) => e.file === d.file && e.at === f.at && (e.s === undefined || e.s === null || (e.s < f.e && f.s < (e.e ?? 1e9)))));
  // The steps of a timetable have many days, and each of them is another day.
  const steps = (d, f) => { const g = passageOf(d, f.at); return !!g.table && f.type === 'date' && new Set(d.facts.filter((z) => z.type === 'date' && z.iso && passageOf(d, z.at).table === g.table).map((z) => z.iso)).size > 3; };
  // A budget is no price. The price can be lower.
  const budget = (d, f) => f.type === 'money' && /\bbudget|\bestimate|ميزاني|موازن|تقدير/.test(low(`${passageOf(d, f.at).text} ${d.passages.slice(0, 2).map((g) => g.text.slice(0, 80)).join(' ')}`));
  const plain = (d) => [...valuesOf(d).filter((x) => !budget(d, x.f)), ...sizesIn(d), ...rangesIn(d), ...clocksIn(d)].filter((x, i, l) => l.findIndex((z) => z.key === x.key) === i).filter((x) => !steps(d, x.f) && x.f.type !== 'count' && x.f.type !== 'part_count' && !x.f.limit);
  const alone = (d) => plain(d).filter((x) => !seen(d, x.f) && !docs.some((o) => o !== d && stands(x, o)));
  const kind = (x) => `${x.f.type}${UNIT[x.f.unit] ?? x.f.unit ?? ''}`;
  const stands = (x, d) => (['size', 'time', 'clock'].includes(x.f.type) ? plain(d).some((z) => z.key === x.key) : standsIn(x, all.get(d)));
  const firms = new Set(docs.flatMap((d) => (d.parties ?? []).flatMap((p) => low(p.name).split(/[^\p{L}]+/u))).map((w) => w.replace(/^(?:و|ب|ل)?ال/, '').replace(/(?:ing|ed|es|s)$/, '').slice(0, 7)));
  const mine = plain(main).map((x) => ({ ...x, w: about(main, x.f) }));
  const out = [];
  for (const d of docs) if (d !== main && d.type !== 'policy') for (const y of alone(d)) {
    const w = about(d, y.f);
    // A day of the paper to sign that a third paper repeats is settled. A price or a period must be the same in every paper.
    const left = mine.filter((z) => kind(z) === kind(y) && !stands(z, d) && (z.f.type !== 'date' || (!seen(main, z.f) && ![...all].some(([o, v]) => o !== main && standsIn(z, v)))));
    // "AED 3,200 without VAT" is the only price in the order, and "AED 3,600 without VAT" the only one in the mail.
    const one = (['money', 'percent', 'size', 'time'].includes(y.f.type) || (y.f.type === 'clock' && d.type !== 'letter') || kind(y) === 'durationm') && left.length === 1 && plain(d).filter((z) => kind(z) === kind(y) && !stands(z, main)).length === 1;
    const x = left.find((z) => (one || [...w].some((k) => z.w.has(k) && !firms.has(k))) && (z.f.type === 'date' ? Math.abs(Date.parse(z.f.iso) - Date.parse(y.f.iso)) < 60 * 864e5 : ['duration', 'time', 'clock'].includes(z.f.type) ? true : z.f.value < y.f.value * 5 && y.f.value < z.f.value * 5));
    if (x) out.push({ a: main.file, b: d.file, x, y });
  }
  return out.filter((p, i) => out.findIndex((q) => q.x.key === p.x.key && q.b === p.b) === i);
}

export function notCompared(docs, findings, main = null) {
  const out = [];
  const D = docs.filter((d) => d.type !== 'policy');
  if (docs.length < 2) return out;
  const met = compared(findings);
  const said = findings.filter((f) => !f.gone && f.status === S.unchecked);
  const cited = new Set(findings.filter((f) => done(f) && !LOOSE.has(f.key)).flatMap((f) => (f.evidence ?? []).map((e) => `${e.file}|${e.at}`)));
  const all = new Map(docs.map((d) => [d, everything(d)]));
  // A total under the column was compared: then the column was compared.
  const column = (d, id) => { const g = passageOf(d, id); return g?.table ? `${g.table}|${g.c}` : null; };
  const metCols = new Map(D.map((d) => [d, new Set([...met.at].filter((x) => x.startsWith(`${d.file}|`)).map((x) => column(d, x.slice(d.file.length + 1))).filter(Boolean))]));
  const metColumn = (d, id) => metCols.get(d).has(column(d, id));
  for (const d of D) {
    const name = `"${d.file}"`;
    const items = itemsOf(d).filter((x) => !x.cancelled);
    // 1. Quantities and unit prices of a list of goods
    const open = [['qty', 'quantities'], ['price', 'unit prices']].filter(([k]) => {
      const cells = items.filter((x) => x[k]?.at);
      return cells.length && !cells.some((x) => met.at.has(`${d.file}|${x[k].at}`) || metColumn(d, x[k].at)) && !said.some((f) => f.kind === 'quantity' && [f.data?.a, f.data?.b].includes(d.file));
    }).map((x) => x[1]);
    if (open.length) out.push({ title: `The ${open.join(' and ')} in ${name}`, why: `They were compared with nothing. The agent did not find ${open.length === 2 ? 'them' : open[0] === 'quantities' ? 'quantities for these rows' : 'prices for these rows'} in another file.` });
    const lines = [];
    // 2. Columns with numbers that the agent does not understand
    for (const t of d.tables) {
      if (d.sections.some((s) => s.table === t.id && s.summary)) continue;
      const secs = d.sections.filter((s) => s.table === t.id && s.kind !== 'other');
      const head = secs[0]?.head ?? 0;
      const wide = Math.max(0, ...t.rows.map((r) => r.length));
      // The weeks of a log were added up and compared.
      if (findings.some((f) => done(f) && /^log/.test(f.key) && f.evidence.some((e) => e.file === d.file && passageOf(d, e.at)?.table === t.id))) continue;
      const names = [];
      const strange = [];
      for (let c = 0; c < wide; c++) {
        const k = secs.length ? secs.map((s) => s.cols?.[c]?.kind).find(Boolean) : null;
        if (k && !['info', 'other'].includes(k)) continue;
        const h = t.rows[head]?.[c] && passageOf(d, t.rows[head][c]);
        if (!h || !/\p{L}{2}/u.test(h.text) || h.text.length > 60) continue;
        const cells = t.rows.slice(head + 1).map((r) => r[c]).filter((id) => id && passageOf(d, id));
        if (ID.test(low(h.text).trim())) continue;
        const nums = cells.filter((id) => { const g = passageOf(d, id); return !g.date && cellNumber(g) && !/^\s*0\d{4,}/.test(g.text); });
        if (nums.length < 2 || nums.length < cells.length * 0.6 || nums.every((id, i) => cellNumber(passageOf(d, id)).value === i + 1) || cells.some((id) => cited.has(`${d.file}|${id}`))) continue;
        if (!headKind(h.text)) strange.push(h.id);
        names.push(`"${short(h.text.trim(), 40)}"`);
      }
      if (names.length) lines.push({ title: `${names.length === 1 ? 'The column' : 'The columns'} ${list(names.slice(0, 4))}${names.length > 4 ? ` and ${names.length - 4} more` : ''} in ${name}`, why: strange.length === names.length ? 'The agent does not know what these numbers mean, so it compared them with nothing.' : 'These numbers were compared with nothing.' });
    }
    // 3. Values that only this paper has. In the paper to sign the person reads them anyway.
    if (d === main) {
      out.push(...lines);
      // A day without a known meaning, in no other paper: "the final match on 20 February"
      const days = d.facts.filter((f) => f.type === 'date' && f.iso && !f.role && !f.inGrid && !f.partial && !f.invalid && !f.hijri && f.part !== 'footer' && !met.at.has(`${d.file}|${f.at}`) && ![...all].some(([o, y]) => o !== d && standsIn({ f }, y)));
      const said1 = [...new Set(days.map((f) => sayDate(f.iso)))];
      // The price and the days of the paper to sign: no other file has them, and no check put them beside another file
      const ROLES = ['total', 'contract_total', 'grand', 'new_total', 'subtotal'];
      const lone = d.facts.filter((f) => (f.type === 'money' ? ROLES.includes(f.role) && f.value >= 100 && f.form !== 'words' : f.type === 'date' && f.iso && f.role && !['issue', 'signed', 'ref_date'].includes(f.role) && !f.partial) && !f.inGrid && !f.limit && !f.invalid && !f.hijri && f.part !== 'footer' && !met.at.has(`${d.file}|${f.at}`)).filter((f) => ![...all].some(([o, y]) => o !== d && standsIn({ f }, y)));
      const said2 = [...new Set(lone.map((f) => (f.type === 'date' ? sayDate(f.iso) : sayMoney(f.value, f.currency ?? d.currency))))];
      if (said2.length) out.push({ title: `${said2.length === 1 ? 'One value' : cap(plural(said2.length, 'value'))} in ${name}`, why: `No other file has ${said2.length === 1 ? 'it' : 'them'}, so ${said2.length === 1 ? 'it was' : 'they were'} compared with no other file: ${list(said2.slice(0, 6))}${said2.length > 6 ? ` and ${said2.length - 6} more` : ''}.` });
      // "Two guests come by train", and no list says who they are
      const some = [...new Set(valuesOf(d).filter((x) => x.f.type === 'part_count' && !met.at.has(`${d.file}|${x.f.at}`)).map((x) => x.say))];
      if (some.length) out.push({ title: `${some.length === 1 ? 'A number' : 'Some numbers'} of people in ${name}`, why: `No list for ${some.length === 1 ? 'it' : 'them'} was found, so ${some.length === 1 ? 'it was' : 'they were'} compared with nothing: ${list(some.slice(0, 5))}.` });
      if (said1.length) out.push({ title: `${said1.length === 1 ? 'One date' : `${cap(plural(said1.length, 'date'))}`} in ${name}`, why: `The agent does not know what ${said1.length === 1 ? 'it belongs' : 'they belong'} to, and no other file has ${said1.length === 1 ? 'it' : 'them'}, so ${said1.length === 1 ? 'it was' : 'they were'} compared with nothing: ${list(said1.slice(0, 5))}.` });
      continue;
    }
    // The total under a table was calculated with its rows.
    const sums = d.sections.flatMap((s) => s.sums).map((x) => x.amount?.value ?? x.value).filter(Number.isFinite);
    const counted = (id) => { const t = passageOf(d, id)?.table; return t && findings.some((f) => done(f) && /^log/.test(f.key) && f.evidence.some((e) => e.file === d.file && passageOf(d, e.at)?.table === t)); };
    const alone = valuesOf(d).filter((x) => !counted(x.f.at)).filter((x) => !findings.some((f) => done(f) && f.evidence?.some((e) => e.file === d.file && e.at === x.f.at && e.s < x.f.e && x.f.s < e.e))).filter((x) => !(x.f.type === 'money' && sums.some((n) => near(n, x.f.value)))).filter((x) => ![...all].some(([o, y]) => o !== d && standsIn(x, y))).sort((a, b) => a.rank - b.rank);
    const values = `${list(alone.slice(0, 6).map((x) => x.say))}${alone.length > 6 ? ` and ${alone.length - 6} more` : ''}`;
    // A paper where nothing met another file
    if (!met.files.has(d.file) && !open.length && !said.some((f) => (f.evidence ?? []).some((e) => e.file === d.file) || [f.data?.a, f.data?.b, f.data?.doc].includes(d.file))) {
      out.push({ paper: true, title: `What stands in ${name}`, why: `${d.type === 'unknown' ? 'The agent does not know this kind of paper. ' : ''}Nothing in it was compared with another file.${alone.length ? ` It has values that stand in no other file: ${values}.` : ''} Read it yourself.` });
      continue;
    }
    out.push(...lines);
    if (alone.length) out.push({ title: `${alone.length === 1 ? 'One value' : `${cap(plural(alone.length, 'value'))}`} in ${name}`, why: `${alone.length === 1 ? 'It stands' : 'They stand'} in no other file, so ${alone.length === 1 ? 'it was' : 'they were'} compared with nothing: ${values}.` });
  }
  return out;
}
