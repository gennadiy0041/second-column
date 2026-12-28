// What a person can decide about a finding, and what follows: an edit in a corrected copy, a point in a letter,
// or a rule to remember. Also: how to write a new value in the style of the old one.

import { passageOf } from './read.js';
import { totalsOf, evidence } from './facts.js';
import { wordsEn, wordsAr } from './words.js';
import { round2, findValues } from './values.js';
import { sayDate } from './dates.js';
import { normal, low } from './normal.js';
import { titleOf } from './checks.js';
import { TYPES } from './doctype.js';
import { sayMoney, sayNumber, sayPct, short } from './say.js';

// ---------- New value, old style ----------

const toArabicDigits = (s) => s.replace(/\d/g, (d) => String.fromCharCode(0x660 + Number(d)));

export function figureLike(old, value) {
  const arabic = /[\u0660-\u0669]/.test(old);
  const n = normal(old).n;
  const dec = /[.,](\d{1,2})$/.exec(n) && !/^\d{1,3}(?:,\d{3})+$/.test(n) ? /[.,](\d{1,2})$/.exec(n)[1].length : 0;
  const need = [0, 1, 2, 3].find((k) => Math.abs(value * 10 ** k - Math.round(value * 10 ** k)) < 1e-6) ?? 2;
  const decimals = Math.max(dec, need === 1 && !dec && Math.abs(value) >= 100 ? 2 : need);
  const [i, d] = value.toFixed(decimals).split('.');
  const european = /\d\.\d{3}(?:,\d{1,2})?$/.test(n) && /,\d{1,2}$|\.\d{3}\./.test(n);
  const sep = european ? '.' : /\d[\u00A0]\d{3}/.test(n) ? old.match(/[\u00A0\u202F\u2009]/)?.[0] ?? '\u00A0' : /\d \d{3}/.test(n) ? ' ' : /\d,\d{3}/.test(n) || /[.]\d{2}$/.test(n) ? ',' : n.replace(/\D/g, '').length > 3 ? '' : ',';
  let out = i.replace(/\B(?=(\d{3})+(?!\d))/g, sep) + (d ? (european || (/,\d{1,2}$/.test(n) && !/,\d{3}/.test(n)) ? ',' : '.') + d : '');
  if (arabic) out = toArabicDigits(out).replace(/,/g, /٬/.test(old) || !/[,،]/.test(old) ? '٬' : old.includes('،') ? '،' : ',').replace(/\./g, /٫/.test(old) || !/\./.test(old) ? '٫' : '.');
  return out;
}

export function wordsLike(old, value, next = '') {
  if (!Number.isInteger(value)) return null;
  if (/[\u0621-\u064A]/.test(old)) {
    const w = normal(old).n;
    const f = {
      gender: /(?:^|\s|و)(?:ثلاث|اربع|خمس|ست|سبع|ثماني|تسع)(?!ه|ون|ين|م|ي)(?:\s|$)/.test(w.replace(/(?:ثلاث|اربع|خمس|ست|سبع|ثماني|تسع)\s+(?:ميه|مايه)/g, '')) || /وحد|سن[هو]|نسخ|دفع|دقيق|ساع|قطع|طالبات/.test(normal(next).n.slice(0, 12)) ? 'f' : 'm',
      obl: /(?:عشرين|ثلاثين|اربعين|خمسين|ستين|سبعين|ثمانين|تسعين|الفين|ميتين|مايتين|اثنين)/.test(w), alif: /مائ/.test(old.replace(/[\u064B-\u065F]/g, '')), joined: !/(?:ثلاث|اربع|خمس|ست|سبع|ثماني?|تسع)\s+(?:ميه|مايه)/.test(w), noun: /^\s*[\u0621-\u064A]/.test(next),
    };
    return wordsAr(value, f);
  }
  let s = wordsEn(value, { and: /\band\b/i.test(old) || !/hundred\s+\w/i.test(old), hyphen: /-/.test(old) || !/(?:ty)\s+(?:one|two|three|four|five|six|seven|eight|nine)\b/i.test(old) });
  if (old === old.toUpperCase()) s = s.toUpperCase();
  else if (/^[A-Z]/.test(old)) s = /\s[A-Z]/.test(old) ? s.replace(/\b(?!and\b)[a-z]/g, (c) => c.toUpperCase()) : s[0].toUpperCase() + s.slice(1);
  return s;
}

export function dateLike(old, iso) {
  const [y, m, d] = iso.split('-');
  const n = normal(old).n;
  const ar = /[\u0660-\u0669]/.test(old);
  const fix = (s) => (ar ? toArabicDigits(s) : s);
  const num = /^(\d{1,4})([-/.])(\d{1,2})\2(\d{1,4})$/.exec(n);
  if (num) return fix(num[1].length === 4 ? [y, m, d].join(num[2]) : [d, m, y].join(num[2]));
  if (/[\u0621-\u064A]/.test(n)) return fix(`${Number(d)} ${['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'][Number(m) - 1]} ${y}`);
  const en = sayDate(iso);
  const mon = en.split(' ')[1];
  return /^[A-Za-z]/.test(n) ? `${mon} ${Number(d)}, ${y}` : en;
}

// Edits that put `value` in the place of one found value. place: { at, s, e, core?, form, fig?, twin?, type }
// "AED 1.3 million", or 1,200 in a table in thousands: how many times the written figure is smaller than the value.
function unitOf(old, now) {
  if (typeof now !== 'number' || !now) return 1;
  const raw = findValues(old, { cell: true }).find((x) => typeof x.value === 'number')?.value;
  return [1000, 1e6, 1e9].find((k) => raw && Math.abs(raw * k - now) < k / 1000) ?? 1;
}

export function editsFor(doc, place, value, why) {
  const g = passageOf(doc, place.at);
  const out = [];
  const add = (span, form, now) => {
    if (!span) return;
    const old = g.text.slice(span[0], span[1]);
    const unit = form === 'words' ? 1 : unitOf(old, now);
    if (unit > 1 && Math.abs((value / unit) * 1000 - Math.round((value / unit) * 1000)) > 1e-6) return; // it cannot be written in this unit
    const neu = typeof value === 'string' ? dateLike(old, value) : form === 'words' ? wordsLike(old, value, g.text.slice(span[1], span[1] + 20)) : figureLike(old, value / unit);
    if (neu === null || neu === old) return;
    const pct = /^\s?[%\u066A]/.test(g.text.slice(span[1])) ? '%' : '';
    out.push({ file: doc.file, at: place.at, s: span[0], e: span[1], old, new: neu, shown: [old + pct, neu + pct], why });
  };
  if (place.form === 'both' && place.fig && place.twin) {
    if (Math.abs(place.fig.value - value) > 0.005) add(place.fig.core ?? [place.fig.s, place.fig.e], 'figures', place.fig.value);
    if (Math.abs(place.twin.value - value) > 0.005) add(place.twin.core ?? [place.twin.s, place.twin.e], 'words');
  } else add(place.core ?? [place.s, place.e], place.form, place.value);
  return out;
}

// ---------- Options ----------

const canEdit = (doc) => doc?.kind === 'docx';
const OUTSIDE = new Set(['invoice', 'quote', 'delivery_note']);
const SELF = { id: 'self', label: 'I will settle it myself', effect: { type: 'self' } };
const fileOf = (docs, name) => docs.find((d) => d.file === name);

const letterTo = (doc) => (doc && OUTSIDE.has(doc.type) ? 'supplier' : 'author');
const letter = (doc, text) => ({ type: 'letter', to: letterTo(doc), file: doc?.file ?? null, text });
const place = (d) => (d.fig ? { form: 'both', at: d.at, fig: d.fig, twin: d.twin } : { form: 'words', at: d.at, s: d.twin.s, e: d.twin.e, core: d.twin.core });

function correct(doc, edits, fallback) {
  return canEdit(doc) && !OUTSIDE.has(doc.type) && edits.length ? { type: 'edit', file: doc.file, edits } : letter(doc, fallback);
}

// All places in a document where a total with this value stands
function totalEdits(doc, was, right, why) {
  const seen = new Set();
  return doc.facts.filter((f) => f.type === 'money' && !f.inGrid && ['contract_total', 'total', 'subtotal', 'grand', 'new_total'].includes(f.role) && (Math.abs(f.value - was) < 0.005 || (f.twin && Math.abs(f.twin.value - was) < 0.005)))
    .flatMap((f) => { const k = `${f.at}:${f.s}`; if (seen.has(k)) return []; seen.add(k); return editsFor(doc, f, right, why); });
}

// finding -> { text, options: [{ id, label, effect, rule? }], suggest?, why } or null when nothing is to be decided
export function questionFor(finding, docs, support = null) {
  const d = finding.data ?? {};
  const [e1, e2] = finding.evidence;
  const S = support?.lead ?? null;
  const also = (side) => (support?.[side]?.length ? `, as in the ${[...new Set(support[side].map((e) => e.doc))].slice(0, 2).join(' and the ')}` : '');
  const accept = (label, rule = null) => ({ id: 'accept', label, effect: { type: 'accept' }, rule });
  const supportRule = (side) => (S === side ? { kind: 'source', text: 'When two amounts in one contract differ, the one that also stands in the other documents is right.', data: { topic: 'amount', prefer: 'support' } } : null);

  switch (d.ambiguous && finding.status !== 'could not check' ? 'date-order' : finding.kind) {
    case 'words': {
      const doc = fileOf(docs, d.doc);
      if (d.a === undefined) break;
      const say = (x) => (d.type === 'money' ? sayMoney(x, d.currency) : sayNumber(x));
      const fix = (v) => correct(doc, d.fig || d.twin ? editsFor(doc, d.fig ? place(d) : { form: 'words', at: d.at, s: d.twin.s, e: d.twin.e, core: d.twin.core }, v, `The right value is ${say(v)}.`) : [], `Please correct the amount to ${say(v)} in figures and in words.`);
      return { text: `Which value is right: ${say(d.a)} (figures) or ${say(d.b)} (words)?`, options: [{ id: 'a', label: `${say(d.a)}, the figures${also('a')}`, effect: fix(d.a), rule: supportRule('a') }, { id: 'b', label: `${say(d.b)}, the words${also('b')}`, effect: fix(d.b), rule: supportRule('b') }, SELF], suggest: S };
    }
    case 'language-amount':
    case 'language-value': {
      if (!d.sideA || !d.sideB || d.a === undefined) break;
      const doc = fileOf(docs, d.sideA.file);
      const docB = fileOf(docs, d.sideB.file);
      const say = (x) => (d.cls === 'money' ? sayMoney(x, d.currency) : d.cls === 'percent' ? sayPct(x) : d.cls === 'date' ? sayDate(x) : sayNumber(x));
      if (d.a === null || d.b === null || d.a === d.b || d.cls === 'code') break;
      const why = (v) => `Both languages must say ${say(v)}.`;
      return {
        text: `The English text says ${say(d.a)} and the Arabic text says ${say(d.b)}. Which one is right?`,
        options: [
          { id: 'a', label: `${say(d.a)}, the English text${also('a')}`, effect: correct(docB, editsFor(docB, d.sideB, d.a, why(d.a)), `Please correct the Arabic text to ${say(d.a)}.`), rule: supportRule('a') },
          { id: 'b', label: `${say(d.b)}, the Arabic text${also('b')}`, effect: correct(doc, editsFor(doc, d.sideA, d.b, why(d.b)), `Please correct the English text to ${say(d.b)}.`), rule: supportRule('b') }, SELF],
        suggest: S,
      };
    }
    case 'own-total': {
      const doc = fileOf(docs, d.doc);
      const say = (x) => sayMoney(x, d.currency);
      return { text: `The ${titleOf(doc)} gives two totals. Which one is right?`, options: [
        { id: 'a', label: `${say(d.a)}${also('a')}`, effect: correct(doc, totalEdits(doc, d.b, d.a, `The right total is ${say(d.a)}.`), `Please correct the total to ${say(d.a)}.`), rule: supportRule('a') },
        { id: 'b', label: `${say(d.b)}${also('b')}`, effect: correct(doc, totalEdits(doc, d.a, d.b, `The right total is ${say(d.b)}.`), `Please correct the total to ${say(d.b)}.`), rule: supportRule('b') },
        accept('Both are right: they are two different amounts'), SELF], suggest: S };
    }
    case 'total': {
      const A = fileOf(docs, d.a);
      const B = fileOf(docs, d.b);
      if (!A || !B || d.va === undefined) break;
      const say = (x) => sayMoney(x, d.currency);
      if (d.relation === 'vat') return { text: `The two totals differ by exactly ${d.rate}% VAT. Is that right?`, options: [accept('Yes, one total is with VAT and the other is without'), { id: 'letter', label: 'No, ask the author to say it clearly', effect: letter(B, `Please say if ${say(d.vb)} is with VAT or without VAT.`) }, SELF], suggest: 'accept' };
      // One total is with VAT and the other is without: the value is carried over with the tax.
      const basis = (t) => (!t ? null : t.vat === 'incl' || t.kind === 'grand' ? 'incl' : t.vat === 'excl' || t.kind === 'subtotal' ? 'excl' : null);
      const [ba, bb] = [basis(d.factA), basis(d.factB)];
      const k = ba && bb && ba !== bb ? 1 + (d.rate ?? 5) / 100 : 1;
      const carry = (v, from) => (k === 1 ? v : round2(from === 'excl' ? v * k : v / k));
      const va = d.amended ?? d.va;
      const fixB = correct(OUTSIDE.has(B.type) ? null : B, OUTSIDE.has(B.type) ? [] : totalEdits(B, d.vb, carry(va, ba), `The ${titleOf(A)} says ${say(va)}.`), '');
      const askB = letter(B, `Please correct the total ${say(d.vb)}. The ${titleOf(A)} says ${say(va)}${d.amended ? ' with the amendment' : ''}.`);
      const fixA = correct(A, totalEdits(A, d.va, carry(d.vb, bb), `The ${titleOf(B)} says ${say(d.vb)}.`), `Please correct the total ${say(d.va)}. The ${titleOf(B)} says ${say(d.vb)}.`);
      if (B.type === 'invoice') return { text: `${finding.title}. Is the invoice right?`, options: [
        { id: 'a', label: `No, ${say(carry(va, ba))} is right${also('a')}. Write to the supplier`, effect: askB, rule: { kind: 'source', text: `The ${TYPES[A.type]} is the source for the total.`, data: { topic: 'total', prefer: A.type } } },
        accept(d.vb < va ? 'Yes, it is for a part of the price' : 'Yes, both amounts are right'), SELF], suggest: S === 'a' ? 'a' : null };
      const src = (doc) => ({ kind: 'source', text: `The ${TYPES[doc.type]} is the source for the total.`, data: { topic: 'total', prefer: doc.type } });
      return { text: `Which total is right: ${say(va)} in the ${titleOf(A)} or ${say(d.vb)} in the ${titleOf(B)}?`, options: [
        { id: 'a', label: `${say(va)}, the ${titleOf(A)}${also('a')}`, effect: fixB.type === 'edit' ? fixB : askB, rule: src(A) }, { id: 'b', label: `${say(d.vb)}, the ${titleOf(B)}${also('b')}`, effect: fixA, rule: src(B) }, accept('Both are right'), SELF], suggest: S };
    }
    case 'delivery': {
      const B = fileOf(docs, d.a);
      if (!(d.short > 0)) return { text: `${finding.title}. Is this right?`, options: [accept('Yes, this is right'), { id: 'letter', label: 'No, write to the supplier', effect: letter(fileOf(docs, d.b), `Please check the quantity of "${d.item}": ${sayNumber(d.got)} in the delivery note, ${sayNumber(d.billed)} in the ${titleOf(B)}.`) }, SELF], suggest: null };
      return { text: `${sayNumber(d.got)} were delivered and ${sayNumber(d.billed)} are in the ${titleOf(B)}. Which number is right?`, options: [
        { id: 'a', label: `${sayNumber(d.got)}, the delivery note. Write to the supplier`, effect: letter(B, `The ${titleOf(B)} has ${sayNumber(d.billed)} units of "${d.item}". The delivery note has ${sayNumber(d.got)}. Please send a corrected invoice for ${sayNumber(d.got)} units${d.money ? `, which is ${sayMoney(d.money, d.currency)} less without VAT` : ''}, or deliver the missing ${sayNumber(d.short)} units and send a delivery note.`), rule: null },
        { id: 'b', label: `${sayNumber(d.billed)}. The missing units came later`, effect: { type: 'accept' } }, SELF], suggest: 'a' };
    }
    case 'quantity':
    case 'price': {
      const A = fileOf(docs, d.a);
      const B = fileOf(docs, d.b);
      const a = d.qa ?? d.pa;
      const b = d.qb ?? d.pb;
      if (a === undefined || !A || !B) return { text: `${finding.title}. Is this right?`, options: [accept('Yes, this is right'), { id: 'letter', label: 'No, write to the author', effect: letter(B, `Please check: ${finding.title}.`) }, SELF], suggest: null };
      const what = finding.kind === 'price' ? 'unit price' : 'quantity';
      return { text: `"${short(d.item)}": which ${what} is right?`, options: [
        { id: 'a', label: `${sayNumber(a)}, the ${titleOf(A)}`, effect: letter(B, `Please correct the ${what} of "${d.item}" to ${sayNumber(a)}, as in the ${titleOf(A)}.`) },
        { id: 'b', label: `${sayNumber(b)}, the ${titleOf(B)}`, effect: letter(A, `Please correct the ${what} of "${d.item}" to ${sayNumber(b)}, as in the ${titleOf(B)}.`) }, accept('Both are right'), SELF], suggest: null };
    }
    case 'headcount': {
      const A = fileOf(docs, d.a);
      const B = fileOf(docs, d.b);
      const n = d.names;
      return { text: `The ${titleOf(A)} says ${sayNumber(d.count)} people, the list has ${sayNumber(n)} names. Which is right?`, options: [
        { id: 'a', label: `${sayNumber(n)}, the list`, effect: correct(A, editsFor(A, d.fact, n, `The list has ${sayNumber(n)} names.`), `Please correct the number of people to ${sayNumber(n)}.`) },
        { id: 'b', label: `${sayNumber(d.count)}, the ${titleOf(A)}`, effect: letter(B, `The ${titleOf(A)} says ${sayNumber(d.count)} people, and the list "${d.b}" has ${sayNumber(n)} names. Please send the right list.`) }, SELF], suggest: null };
    }
    case 'name-spelling':
    case 'party': {
      const A = fileOf(docs, d.docA);
      const B = fileOf(docs, d.docB);
      if (!A || !B || !e1 || !e2) break;
      const swap = (doc, e, from, to) => correct(doc, [{ file: doc.file, at: e.at, s: e.s, e: e.e, old: e.mark, new: to, shown: [e.mark, to], why: `The name is written "${to}" in the other document.` }].filter((x) => x.old === from), `Please correct the name "${from}" to "${to}" in "${doc.file}".`);
      const person = finding.kind === 'name-spelling';
      return { text: person ? `Which spelling is right: "${d.a}" or "${d.b}"?` : `Which name is right: "${d.a}" or "${d.b}"?`, options: [
        { id: 'a', label: `"${d.a}", as in "${d.docA}"`, effect: swap(B, e2, d.b, d.a) }, { id: 'b', label: `"${d.b}", as in "${d.docB}"`, effect: swap(A, e1, d.a, d.b) },
        accept('Both spellings are fine: this is one name', { kind: 'same-name', text: `"${d.a}" and "${d.b}" are the same name.`, data: { a: d.a, b: d.b } }), SELF], suggest: null };
    }
    case 'policy': {
      const main = fileOf(docs, d.doc);
      if (!main || d.a === undefined || d.limit === undefined) {
        return { text: `${finding.title}. What should happen?`, options: [{ id: 'letter', label: 'Write to the author of the contract', effect: { type: 'letter', to: 'author', file: null, text: `${finding.title}.` } }, accept('I have it in another place'), SELF], suggest: null };
      }
      const edits = policyEdits(main, d);
      const opts = [];
      if (canEdit(main) && edits.length) opts.push({ id: 'edit', label: `Change it to ${sayPct(d.limit)} in a corrected copy`, effect: { type: 'edit', file: main.file, edits } });
      opts.push({ id: 'letter', label: `Write to the supplier and ask for ${sayPct(d.limit)}`, effect: { type: 'letter', to: 'supplier', file: main.file, text: `The ${d.rule === 'prepayment' ? 'advance payment' : d.rule} in the ${titleOf(main)} is ${sayPct(d.a)}. Our purchase policy allows ${sayPct(d.limit)}. Please confirm that it can be changed to ${sayPct(d.limit)}.` } });
      opts.push(accept('An exception was approved', { kind: 'policy-exception', text: `${sayPct(d.a)} ${d.rule === 'prepayment' ? 'advance payment' : d.rule} is approved${d.supplier ? ` for ${d.supplier}` : ''}.`, data: { rule: d.rule, value: d.a, supplier: d.supplier } }), SELF);
      return { text: `${finding.title}. What should happen?`, options: opts, suggest: null };
    }
    case 'clause-alone': {
      const doc = fileOf(docs, d.doc);
      return { text: `${d.clause ? `Clause ${d.clause}` : 'One clause'} is missing in the ${d.to} text. What should happen?`, options: [
        { id: 'letter', label: `Ask the author to add the ${d.to} text`, effect: letter(doc, `${d.clause ? `Clause ${d.clause}` : 'One clause'} stands in the ${d.from} text of "${d.doc}" and has no ${d.to} text: "${short(e1.mark || e1.quote, 260)}" Please add the ${d.to} text of this clause, or remove the clause from both languages.`) },
        accept(`Leave it. The ${d.to} text says this in another place`), SELF], suggest: 'letter' };
    }
    case 'arithmetic':
    case 'part': {
      const doc = fileOf(docs, d.doc);
      if (d.right === undefined || !doc) break;
      const g = passageOf(doc, d.at);
      const n = normal(g.text).n;
      const m = d.s !== undefined ? [d.s, d.e] : (() => { const r = /[\d][\d.,'\u00A0 ]*\d|\d/.exec(n); return r ? normal(g.text).span(r.index, r.index + r[0].length) : null; })();
      const edits = m ? editsFor(doc, { at: d.at, s: m[0], e: m[1], form: 'figures', value: d.was }, d.right, 'Calculated again.') : [];
      return { text: `${finding.title}. What should happen?`, options: [
        { id: 'a', label: OUTSIDE.has(doc.type) ? 'Ask the author to correct it' : `Correct it to ${sayNumber(d.right, 2)}`, effect: OUTSIDE.has(doc.type) ? letter(doc, `${finding.title}. Please correct it.`) : correct(doc, edits, `${finding.title}. Please correct it.`) }, accept('It is right as it is'), SELF], suggest: 'a' };
    }
    case 'document':
      return { text: `${finding.title}. What should happen?`, options: [accept('Go on without it'), SELF], suggest: null };
    case 'date-order':
      return { text: `${finding.title}. How are the dates written in these documents?`, options: [
        { id: 'dmy', label: 'Day first: 03/04 is 3 April', effect: { type: 'date-order', order: 'dmy' }, rule: { kind: 'date-order', text: 'Dates like 03/04/2027 are day/month/year.', data: { order: 'dmy' } } },
        { id: 'mdy', label: 'Month first: 03/04 is 4 March', effect: { type: 'date-order', order: 'mdy' }, rule: { kind: 'date-order', text: 'Dates like 03/04/2027 are month/day/year.', data: { order: 'mdy' } } }, SELF], suggest: null };
    case 'reference': {
      const doc = fileOf(docs, d.a);
      if (!doc || !e1) break;
      const own = d.a === d.b;
      return { text: own ? `Which number is right: ${d.want} or ${d.code}?` : `Which number is right in the ${titleOf(doc)}?`, options: [
        { id: 'a', label: `${d.want}`, effect: own ? correct(doc, [{ file: doc.file, at: e2.at, s: e2.s, e: e2.e, old: e2.mark, new: d.want, shown: [e2.mark, d.want], why: 'The number of the document.' }], `The ${titleOf(doc)} has two numbers: ${d.want} and ${e2.mark}. Please correct it.`) : OUTSIDE.has(doc.type) ? letter(doc, `The ${titleOf(doc)} names the number ${d.code}. The right number is ${d.want}. Please correct it.`) : correct(doc, [{ file: doc.file, at: d.at, s: d.s, e: d.e, old: e1.mark, new: d.want, shown: [e1.mark, d.want], why: 'The number of the document in the folder.' }], `Please correct the number ${d.code} to ${d.want}.`) },
        accept(`${d.code} is right: it is another document`), SELF], suggest: 'a' };
    }
    case 'blank':
      return { text: `${finding.title}. What should happen?`, options: [{ id: 'letter', label: 'Ask the author to fill it in', effect: letter(fileOf(docs, d.doc), `A place in "${d.doc}" is not filled in: "${short(e1.quote, 160)}". Please fill it in.`) }, accept('It is empty on purpose'), SELF], suggest: null };
    case 'file':
      return { text: `"${d.doc}" was not read. Did you check it yourself?`, options: [accept('Yes, I read it myself'), SELF], suggest: null };
    default:
  }
  const doc = fileOf(docs, d.doc ?? d.b ?? d.docB ?? e1?.file);
  return { text: `${finding.title}. What should happen?`, options: [{ id: 'letter', label: doc && OUTSIDE.has(doc.type) ? 'Write to the supplier' : 'Write to the author', effect: letter(doc, `${finding.title}. Please check and correct it.`) }, accept('This is right as it is'), SELF], suggest: null };
}

// 40% -> 30% in both languages, with the amounts that follow from it, and the rest of the price.
function policyEdits(doc, d) {
  const out = [];
  const why = `The policy limit is ${sayPct(d.limit)}.`;
  const T = totalsOf(doc).filter((t) => t.kind !== 'grand');
  const totalFor = (f) => T.find((t) => Math.abs((t.value * f.pct) / 100 - f.value) < 0.51)?.value;
  const rest = 100 - d.a;
  const next = 100 - d.limit;
  for (const p of d.facts) {
    out.push(...editsFor(doc, p, d.limit, why));
    // The other parts in the same clause: "The remaining 60%"
    const pcts = doc.facts.filter((f) => f.type === 'percent' && f.at === p.at && f.role !== 'vat' && f.s !== p.s);
    const other = pcts.filter((f) => f.value === rest);
    const parts = doc.facts.filter((f) => f.type === 'money' && f.at === p.at && f.role === 'part');
    for (const f of parts) if (f.pct === d.a) { const t = totalFor(f); if (t) out.push(...editsFor(doc, f, round2((t * d.limit) / 100), why)); }
    if (other.length === 1 && pcts.filter((f) => f.role === null || f.role === 'stage').length === 1) {
      out.push(...editsFor(doc, other[0], next, `The rest of the price is now ${sayPct(next)}.`));
      for (const f of parts) if (f.pct === rest) { const t = totalFor(f); if (t) out.push(...editsFor(doc, f, round2((t * next) / 100), `${sayPct(next)} of the price.`)); }
    }
  }
  return out.filter((e, i) => out.findIndex((x) => x.at === e.at && x.s === e.s) === i);
}

// Does a saved rule answer the question? -> { option, rule } or null
export function decidedByRule(finding, question, rules, support) {
  for (const r of rules) {
    if (r.kind === 'source' && r.data.topic === 'amount' && ['words', 'language-amount', 'own-total'].includes(finding.kind) && support?.lead) { const o = question.options.find((x) => x.id === support.lead); if (o) return { option: o.id, rule: r }; }
    if (r.kind === 'source' && r.data.topic === 'total' && finding.kind === 'total' && finding.data.factA) {
      if (finding.data.typeA === r.data.prefer && finding.data.typeB !== r.data.prefer) return { option: 'a', rule: r };
      if (finding.data.typeB === r.data.prefer && finding.data.typeA !== r.data.prefer) return { option: 'b', rule: r };
    }
    if (r.kind === 'date-order' && finding.kind === 'date-order') return { option: r.data.order, rule: r };
  }
  return null;
}

export { evidence, low };
