// What an amendment or a new version has changed: the old number in the contract and the new number in a bill are then no mistake,
// and the old version of an offer is not compared with the order any more.

import { evidence } from './facts.js';
import { fold, low } from './normal.js';
import { passageOf } from './read.js';
import { STATUS as S, codeKey } from './checks.js';
import { cellNumber } from './tables.js';
import { stemOf } from './rates.js';
import { sayNumber } from './say.js';
import { sayDate } from './dates.js';
import { sameDocument } from './versions.js';

// ---------- "seven cleaners instead of five", "from 96 to 108" ----------
const INSTEAD = /\b(?:instead of|rather than|in place of|not)\b|(?:بدلا من|بدل|عوضا عن)(?!\p{L})/u;
const TO = /^\s*(?:[\p{L}°%.]+\s+){0,3}?(?:to|الي)\s+(?:[a-z]{3}\s+)?$/u;
const FROM = /(?:\bfrom|(?<!\p{L})من)\s+(?:[a-z]{3}\s+)?$/u;
function changesIn(d) {
  const out = [];
  for (const g of d.passages) {
    const t = low(g.text);
    const N = d.facts.filter((f) => f.at === g.id && typeof f.value === 'number' && f.type !== 'date').sort((a, b) => a.s - b.s);
    // "on 3 May 2027 instead of 1 April 2027"
    const D = d.facts.filter((f) => f.at === g.id && f.type === 'date' && f.iso && !f.partial).sort((a, b) => a.s - b.s);
    for (let i = 0; i + 1 < D.length; i++) {
      const [p, q] = [D[i], D[i + 1]];
      const between = low(g.text.slice(p.e, q.s));
      if (between.length > 40 || /[.;؛]\s/.test(between)) continue;
      if (INSTEAD.test(between)) out.push({ now: p.iso, old: q.iso, at: g.id, s: p.s, e: q.e, t });
      else if (TO.test(between) && FROM.test(low(g.text.slice(0, p.s))) && MOVED.test(t)) out.push({ now: q.iso, old: p.iso, at: g.id, s: p.s, e: q.e, t });
    }
    for (let i = 0; i + 1 < N.length; i++) {
      const [p, q] = [N[i], N[i + 1]];
      const between = low(g.text.slice(p.e, q.s));
      if (between.length > 60 || /[.;؛]\s/.test(between)) continue;
      if (INSTEAD.test(between)) out.push({ now: p.value, old: q.value, at: g.id, s: p.s, e: q.e, t });
      else if (TO.test(between) && FROM.test(low(g.text.slice(0, p.s)))) out.push({ now: q.value, old: p.value, at: g.id, s: p.s, e: q.e, t });
    }
  }
  return out;
}
const wordsOf = (t) => new Set(fold(t).split(' ').filter((w) => w.length > 3 && !/\d/.test(w)).map(stemOf).filter((w) => w.length > 2 && !/^(?:number|contract|client|contractor|price|month|day|year|عدد|عقد|سعر|شهر|يوم)$/.test(w)));
const KINDS = ['headcount', 'quantity', 'term', 'date'];
const MOVED = /\b(?:mov|chang|postpon|shift|extend|new)\w*|(?:ي|ت)?(?:وجل|نقل|عدل|غير|مدد)|تاجيل|تعديل|تغيير|تمديد/;

const say = (v) => (typeof v === 'string' ? sayDate(v) : sayNumber(v));

export function explainChanged(findings, docs) {
  const papers = docs.filter((d) => d.type === 'amendment');
  if (!papers.length || !findings.some((f) => f.status === S.disagrees && KINDS.includes(f.kind))) return findings;
  const all = papers.map((d) => ({ d, l: changesIn(d) })).filter((x) => x.l.length);
  const value = (e) => {
    const d = docs.find((x) => x.file === e.file);
    const g = d && passageOf(d, e.at);
    if (!g) return null;
    const day = d.facts.find((x) => x.at === e.at && x.type === 'date' && x.iso && !x.partial && (e.s === undefined || e.s === null || (x.s < (e.e ?? 1e9) && e.s < x.e)));
    if (day) return day.iso;
    const f = d.facts.find((x) => x.at === e.at && typeof x.value === 'number' && (e.s === undefined || e.s === null || (x.s < (e.e ?? 1e9) && e.s < x.e)));
    return typeof e.value === 'number' ? e.value : f?.value ?? cellNumber(g)?.value ?? null;
  };
  return findings.map((f) => {
    if (f.status !== S.disagrees || !KINDS.includes(f.kind) || (f.evidence ?? []).length < 2) return f;
    const E = f.evidence.filter((e) => !papers.some((p) => p.file === e.file)).map((e) => ({ e, v: value(e), deal: ['contract', 'order', 'purchase_order', 'quote'].includes(docs.find((d) => d.file === e.file)?.type) })).filter((x) => x.v !== null);
    for (const x of E.filter((y) => y.deal)) for (const y of E) {
      if (x === y || x.e.file === y.e.file || x.v === y.v) continue;
      const W = wordsOf([f.title, ...f.evidence.map((e) => e.quote ?? '')].join(' '));
      for (const { d, l } of all) {
        const c = l.find((z) => z.old === x.v && z.now === y.v && [...wordsOf(z.t)].some((w) => [...W].some((v) => v === w || (Math.min(v.length, w.length) > 3 && (v.startsWith(w) || w.startsWith(v))))));
        if (c) return { ...f, status: S.explained, title: `${f.title}. "${d.file}" changes ${say(c.old)} to ${say(c.now)}`, detail: `Explained by "${d.file}".`, explainedBy: [d.file], evidence: [...f.evidence, evidence(d, c.at, c.s, c.e)] };
      }
    }
    return f;
  });
}

// ---------- An old version ----------
const REV = /\b(?:rev(?:ision)?|version|ver|issue|draft)\.?\s*(?:no\.?\s*)?([a-z]|\d{1,2})\b|\bv\s?(\d{1,2})\b|(?:النسخه|نسخه|الاصدار|اصدار|المراجعه|مراجعه|التعديل)\s*(?:رقم\s*)?\(?\s*(\d{1,2})/u;
const rank = (r) => (r === null ? null : /^\d/.test(r) ? Number(r) : r.charCodeAt(0) - 96);
const revOf = (t) => { const m = REV.exec(low(t)); return m ? m[1] ?? m[2] ?? m[3] : null; };
const revOfDoc = (d) => revOf(d.passages.slice(0, 3).map((g) => g.text.slice(0, 160)).join('\n')) ?? revOf(d.file.replace(/\.[a-z]+$/i, '').replace(/[_-]/g, ' '));
const PLACE = /\b(?:takes? the place of|replaces?|supersedes?|cancels?|in place of|instead of)\b|(?<!\p{L})(?:و)?(?:(?:ي|ت)لغي|(?:ي|ت)حل محل|بدلا من|الغاء)(?!\p{L})/u;
const EARLIER = /\b(?:the|our|all) (?:previous|earlier|old|former|last|first) (?:revision|version|offer|quotation|quote|draft|ones?)s?\b|(?:النسخه|العرض|الاصدار) (?:السابقه?|القديمه?|الاولي?)/;

// [{ old, by, doc, at, s, e }]: an offer or a contract whose new version says so, or whose new version is the one that the order names
export function oldVersions(docs) {
  const out = [];
  docs.forEach((a, i) => docs.forEach((b, j) => {
    if (i === j || a.type === 'invoice' || !sameDocument(a, b) || out.some((x) => x.old === a || x.old === b)) return;
    const [ra, rb] = [revOfDoc(a), revOfDoc(b)];
    const later = ra !== null && rb !== null ? rank(rb) > rank(ra) : ra === null && rb !== null ? rank(rb) > 1 : false;
    const newer = !(a.issued?.iso && b.issued?.iso) || a.issued.iso <= b.issued.iso;
    if (!later || !newer) return;
    const say = (d, test) => { for (const g of d.passages) { const t = low(g.text); if (g.text.length < 900 && test(t, g)) return { doc: d, at: g.id }; } return null; };
    const names = (t, r) => [...t.matchAll(new RegExp(REV.source, 'gu'))].some((m) => (m[1] ?? m[2] ?? m[3]) === r);
    // "This version replaces the order of 2 June 2027": the old one is named by its day
    const byDay = (t, g) => !!a.issued?.iso && a.issued.iso !== b.issued?.iso && b.facts.some((f) => f.type === 'date' && f.at === g.id && f.s > t.search(PLACE) && (f.iso === a.issued.iso || (f.partial && a.issued.iso.endsWith(`-${String(f.pm).padStart(2, '0')}-${String(f.pd).padStart(2, '0')}`))));
    const said = say(b, (t, g) => PLACE.test(t) && (names(t.slice(t.search(PLACE)), ra ?? '1') || EARLIER.test(t) || byDay(t, g)));
    const code = b.number && codeKey(b.number.code);
    const cited = !said && code ? docs.filter((d) => d !== a && d !== b && ['order', 'purchase_order', 'contract'].includes(d.type)).map((d) => say(d, (t) => fold(t).replace(/ /g, '').includes(code.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')) && names(t, rb) && !names(t, ra ?? ''))).find(Boolean) : null;
    const hit = said ?? cited;
    if (hit) out.push({ old: a, by: b, ...hit });
  }));
  return out;
}
export const oldFinding = (o) => ({ key: `old-version:${o.old.file}`, kind: 'versions', status: S.explained, title: `"${o.old.file}" is an old version. "${o.by.file}" takes its place`, detail: o.doc === o.by ? 'The new version says so.' : `"${o.doc.file}" names the new version.`, explainedBy: [o.doc.file], evidence: [evidence(o.doc, o.at), evidence(o.old, o.old.number?.at ?? o.old.passages[0].id)], data: { a: o.old.file, b: o.by.file } });
