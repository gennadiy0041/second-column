// Names of people and companies: reading them from labels and contract wording, and comparing spellings.
// Two spellings of one name are a thing to look at, never an error by themselves.

import { normal, fold } from './normal.js';

const TITLES = /^(?:mr|mrs|ms|miss|dr|eng|prof|professor|sheikh|sheikha|h\.?e|السيد|السيده|الدكتور|الدكتوره|د|م|المهندس|المهندسه)\.?\s+/i;
const PARTICLES = new Set(['al', 'el', 'bin', 'ibn', 'bint', 'ben', 'abu', 'abou', 'bu', 'ال', 'بن', 'ابن', 'بنت', 'ابو']);

const AR2 = { ب: 'b', ت: 't', ث: 't', ج: 'j', ح: 'h', خ: 'x', د: 'd', ذ: 'd', ر: 'r', ز: 'z', س: 's', ش: 'c', ص: 's', ض: 'd', ط: 't', ظ: 'z', غ: 'g', ف: 'f', ق: 'k', ك: 'k', ل: 'l', م: 'm', ن: 'n', ه: 'h', و: '', ي: '', ا: '', ع: '', ء: '', پ: 'b', گ: 'g', چ: 'c' };

// Lists of hundreds of names ask for the same words again and again, so the answers are kept.
function kept(fn, max = 50000) {
  const m = new Map();
  return (k) => {
    let v = m.get(k);
    if (v === undefined) { if (m.size >= max) m.clear(); v = fn(k); m.set(k, v); }
    return v;
  };
}

// Consonants of a word, the same for English and Arabic spellings: Mohammed, Muhammad and محمد give "mhmd".
export const skeleton = kept((word) => {
  let w = fold(word).replace(/\s/g, '');
  if (/[\u0621-\u064A]/.test(w)) {
    w = w.replace(/^ال(?=.{3})/, '').replace(/ه$/, '');
    return squeeze([...w].map((c) => AR2[c] ?? '').join('').replace(/(?<=.)h$/, ''));
  }
  w = w.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/kh/g, 'x').replace(/sh/g, 'c').replace(/gh/g, 'g').replace(/ch/g, 'c').replace(/ph/g, 'f').replace(/th/g, 't').replace(/dh/g, 'd').replace(/ck/g, 'k')
    .replace(/q/g, 'k').replace(/c(?!$)/g, (m, i, s) => (s[i] === 'c' ? 'c' : m)).replace(/v/g, 'f').replace(/p/g, 'b');
  w = w.replace(/h$/, '').replace(/[aeiouwy]/g, '').replace(/[^a-z]/g, '');
  return squeeze(w);
});
function squeeze(s) { return s.replace(/(.)\1+/g, '$1'); }

export const nameTokens = kept((name) => {
  let n = normal(name).n.trim();
  while (TITLES.test(n)) n = n.replace(TITLES, '');
  const raw = n.toLowerCase().replace(/['.]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').filter(Boolean);
  const out = [];
  for (let i = 0; i < raw.length; i++) {
    let w = raw[i];
    // Al Mazmi, Al-Mazmi and Almazmi; Abdul Rahman and Abdulrahman
    if ((w === 'al' || w === 'el') && raw[i + 1]) { w = 'al' + raw[++i]; } else if (/^(abd|abdul|abdel|عبد)$/.test(w) && raw[i + 1]) { w = (w === 'عبد' ? w : 'abdul') + raw[++i].replace(/^(al|el)(?=.{3})/, ''); }
    out.push(w.replace(/^el(?=.{4})/, 'al').replace(/^abdel/, 'abdul'));
  }
  return out;
});

export function editDistance(a, b, max = 99) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = row;
  }
  return prev[b.length];
}

const isAr = (s) => /[\u0621-\u064A]/.test(s);
const pairs = new Map();
function wordsAlike(a, b) {
  if (a === b) return 2;
  const k = `${a} ${b}`;
  let v = pairs.get(k);
  if (v === undefined) { if (pairs.size > 200000) pairs.clear(); v = alike(a, b); pairs.set(k, v); }
  return v;
}
function alike(a, b) {
  if (isAr(a) !== isAr(b)) return skeleton(a) && skeleton(a) === skeleton(b) ? 1 : 0;
  const bare = (w) => w.replace(/^al(?=.{3})/, '');
  if (bare(a) === bare(b)) return 1;
  const sa = skeleton(bare(a));
  const n = Math.min(a.length, b.length);
  if (sa && sa === skeleton(bare(b)) && (sa.length > 2 || (n >= 5 && editDistance(a, b) <= 2))) return 1;
  const d = editDistance(a, b, 2);
  return (n >= 4 && d <= 1) || (n >= 7 && d <= 2) ? 1 : 0;
}

// 'same'     the same words in the same order
// 'order'    the same words in another order
// 'spelling' every word has a partner, some are spelled in another way
// 'shorter'  one name leaves out a word of the other
// 'different'
export function compareNames(a, b) {
  const A = nameTokens(a);
  const B = nameTokens(b);
  if (!A.length || !B.length) return 'different';
  if (A.join(' ') === B.join(' ')) return 'same';
  const [S, L] = A.length <= B.length ? [A, B] : [B, A];
  const used = new Set();
  let exact = 0;
  let near = 0;
  for (const w of S) {
    let best = -1;
    let score = 0;
    L.forEach((x, i) => { if (used.has(i)) return; const k = wordsAlike(w, x); if (k > score) { score = k; best = i; } });
    if (best < 0) continue;
    used.add(best);
    if (score === 2) exact++; else near++;
  }
  const rest = L.filter((_, i) => !used.has(i)).filter((w) => !PARTICLES.has(w));
  const missed = S.length - exact - near;
  if (missed) return 'different';
  if (!rest.length) return near ? 'spelling' : 'order';
  // A short form needs at least two full words in common.
  return S.length >= 2 && exact + near >= 2 && rest.length <= 2 ? 'shorter' : 'different';
}

const LEGAL = /(?<![\p{L}])(?:l\.?\s?l\.?\s?c|f\.?z\.?\s?e|fzco|fz-?llc|fz|l\.?t\.?d|limited|co|company|corp|inc|est|establishment|llp|plc|pjsc|psc|oy|ab|gmbh|b\.?v|s\.?r\.?l|a\.?s|pte|branch|the|ذ\.?\s?م\.?\s?م|ش\.?\s?م\.?\s?[حعم]|شركه|موسسه)\.?(?![\p{L}])/giu;
export const orgKey = (s) => normal(s).n.toLowerCase().replace(LEGAL, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

// 'same' | 'spelling' | 'close' | 'different'
export function compareOrgs(a, b) {
  const A = orgKey(a).split(' ').filter(Boolean);
  const B = orgKey(b).split(' ').filter(Boolean);
  if (!A.length || !B.length) return 'different';
  if (A.join('') === B.join('')) return 'same';
  if (isAr(a) !== isAr(b)) return 'other-script';
  const [S, L] = A.length <= B.length ? [A, B] : [B, A];
  const hit = S.map((w) => Math.max(...L.map((x) => wordsAlike(w, x))));
  const good = hit.filter(Boolean).length;
  if (good === S.length && S.length === L.length) return hit.every((x) => x === 2) ? 'same' : 'spelling';
  if (good === S.length || (good >= 2 && good / L.length >= 0.5)) return 'close';
  return 'different';
}

// ---------- Reading parties ----------

const BUYER = "buyer|purchaser|client|customer|employer|bill(?:ed)?\\s+to|sold\\s+to|deliver(?:ed)?\\s+to|ship\\s+to|consignee|owner|lessee|tenant|المشتري|العميل|الزبون|صاحب العمل|المستاجر|فاتوره الي|تسليم الي";
const SELLER = "supplier|seller|vendor|contractor|service\\s+provider|provider|consultant|lessor|landlord|المورد|البايع|المقاول|مقدم الخدمه|المتعهد|المزود|الموجر";
const FIRST = 'first\\s+party|الطرف الاول';
const SECOND = 'second\\s+party|الطرف الثاني';
const roleOf = (w) => (new RegExp(`^(?:${BUYER})$`, 'i').test(w) ? 'buyer' : new RegExp(`^(?:${SELLER})$`, 'i').test(w) ? 'supplier' : new RegExp(`^(?:${FIRST})$`, 'i').test(w) ? 'party1' : 'party2');
const ANY = `${BUYER}|${SELLER}|${FIRST}|${SECOND}`;
const DEFINED = new RegExp(`\\((?:[^()]{0,70}?[\\s"'])?(${ANY})["']?\\s*[^()]{0,3}\\)|,?\\s*(?:hereinafter|hereafter)[^,.;()]{0,40}["']\\s*(?:the\\s+)?(${ANY})["']`, 'giu');
const LABEL = new RegExp(`(?:^|\\n|\\t|\\s{2,}|;\\s*|[.]\\s+|\\d[.)]\\s*)[ \\t]*(?:the\\s+)?(${ANY})(?:\\s+name)?\\s*(?:\\(\\s*(?:the\\s+)?["']?(${ANY})["']?\\s*\\)\\s*)?(?:/\\s*[^:\\n/]{2,25})?\\s*:\\s*([^\\n;]{3,120})`, 'giu');

const NEXT = new RegExp(`(?:[.,;]|\\s)\\s*(?:and\\s+)?(?:the\\s+)?(?:${ANY})\\s*:`, 'iu');
const ONLY_ROLE = new RegExp(`^(?:the\\s+)?(?:${ANY}|party [ab12])$`, 'iu');

function cleanOrg(s) {
  return s.replace(/^[\s,:;."'-]+|[\s,:;"'-]+$/g, '');
}

// text -> [{ role, name, s, e }]
export function partiesIn(text, labelFromTable = '') {
  const N = normal(text);
  const src = N.n;
  const out = [];
  const add = (role, ns, ne) => {
    const raw = src.slice(ns, ne);
    const t = cleanOrg(raw);
    if (t.length < 3 || t.length > 110 || /_{3,}|\.{5,}|…{2,}/.test(t) || !/\p{L}{2}/u.test(t) || ONLY_ROLE.test(t)) return;
    const a = ns + raw.indexOf(t);
    const [s, e] = N.span(a, a + t.length);
    if (out.some((x) => x.s === s)) return;
    out.push({ role, name: text.slice(s, e), s, e });
  };
  for (const m of src.matchAll(DEFINED)) {
    const role = roleOf((m[1] || m[2]).replace(/\s+/g, ' '));
    let from = Math.max(src.lastIndexOf('\n', m.index - 1), src.lastIndexOf(')', m.index - 1), src.lastIndexOf(';', m.index - 1), src.lastIndexOf(':', m.index - 1)) + 1;
    let seg = src.slice(from, m.index);
    const cut = /^[\s\S]*(?:\bbetween\b|\bby and between\b|(?<![\p{L}])بين(?![\p{L}]))\s*:?\s*/iu.exec(seg);
    if (cut) { from += cut[0].length; seg = seg.slice(cut[0].length); }
    const lead = /^[\s,.]*(?:and\s+|&\s*|\(?\d\)?[.)]?\s+|و(?=\s|شركه|موسسه|معهد|جامعه|مدرسه|مركز|السيد|ال|(?!زار|كال|ادي|احه|حد|قف|طن|رش|سط|سيط|لاي|جه|رد)\p{L}{4,}\s))/iu.exec(seg);
    if (lead) { from += lead[0].length; seg = seg.slice(lead[0].length); }
    // "X LLC, a company registered in ..., (the Buyer)": the name ends at the comma.
    const comma = seg.search(/,|،|\s+(?:a|an)\s+company\b|\s+(?:registered|located|having|represented|with\s+(?:its|registered))\b/i);
    add(role, from, from + (comma > 2 ? comma : seg.length));
  }
  LABEL.lastIndex = 0;
  for (let m = LABEL.exec(src); m; m = LABEL.exec(src)) {
    const s = m.index + m[0].length - m[3].length;
    let v = m[3];
    const next = v.search(NEXT); // "Supplier: X LLC. Buyer: Y Est."
    if (next > 2) { v = v.slice(0, next); LABEL.lastIndex = s + next; }
    const stop = v.search(/,|،|\s\(|\t|\s{3,}|\b(?:P\.?O\.?|Tel|Phone|TRN|Address)\b|ص\.ب|هاتف/i);
    if (stop > 2) v = v.slice(0, stop);
    if (/^(?:tel|phone|telephone|p\.?o|email|address|ص\.|هاتف)/i.test(v.trim()) || /^[\d+(]/.test(v.trim())) continue;
    if (/\b(?:shall|will|must|pays?|may|agrees?|sends?|is|are)\b/i.test(v)) continue;
    const roles = [m[2], m[1]].filter(Boolean).map((w) => roleOf(w.replace(/\s+/g, ' ')));
    add(roles.find((r) => r === 'buyer' || r === 'supplier') ?? roles[0], s, s + v.length);
  }
  if (labelFromTable) {
    const l = fold(labelFromTable);
    const m = new RegExp(`^(?:the )?(${ANY})(?: name)?$`, 'iu').exec(l) || (l.length < 40 && new RegExp(`(?:^| )(${ANY})(?: name)?(?: |$)`, 'iu').exec(l));
    if (m && !/^for\b|on behalf|^عن |\b(?:address|phone|tel|no|number|trn|email|date|signature)\b|هاتف|عنوان|رقم|توقيع/.test(l)) {
      const line = src.split('\n')[0];
      const stop = line.search(/,|،|\s\(/);
      const v = stop > 2 ? line.slice(0, stop) : line;
      if (/\p{L}{2}/u.test(v) && !/^[\d+(]/.test(v.trim())) add(roleOf(m[1]), 0, v.length);
    }
  }
  return out;
}

// People named by a label: "Name: ...", "Dean: Dr. ..."
const PERSON_LABEL = /(?:^|\n|\t|;\s*)[ \t]*(?:(?:full\s+)?name|signed\s+by|approved\s+by|represented\s+by|contact(?:\s+person)?|attention|attn|received\s+by|prepared\s+by|الاسم|وقعه|يمثله|يمثلها|المستلم|استلمه)\s*(?:\/\s*[^:\n/]{2,25})?\s*[:.]\s*([^\n;,،(]{4,60})/giu;
export function peopleIn(text) {
  const N = normal(text);
  const out = [];
  for (const m of N.n.matchAll(PERSON_LABEL)) {
    const v = m[1].trim();
    if (!looksLikeName(v)) continue;
    const a = m.index + m[0].length - m[1].length + m[1].indexOf(v);
    const [s, e] = N.span(a, a + v.length);
    out.push({ name: text.slice(s, e), s, e });
  }
  return out;
}

const NOT_NAME = /\b(?:director|manager|head|department|office|finance|buyer|supplier|company|llc|total|date|signature|position|university|school|institute|centre|center|trading|number|student|list|table|annex|order|contract)\b|المدير|مدير|قسم|شركه|الاجمالي|المجموع|التاريخ|التوقيع/iu;
const AR_SMALL = /^(?:في|من|إلى|الى|على|عن|مع|وفق|وفقا|حسب|خلال|قبل|بعد|بين|هذا|هذه|بهذا|بهذه|لهذا|ذلك|كل|لكل|أو|او|ثم|التي|الذي|لا|لم|لن|يتم|تم|هو|هي|كما|حتى|عند|غير)$/;
export function looksLikeName(v) {
  const t = normal(v).n.trim();
  if (/[\d_@:/\\]/.test(t) || NOT_NAME.test(t)) return false;
  const w = t.replace(TITLES, '').split(/\s+/);
  if (w.length < 2 || w.length > 7) return false;
  // A sentence has small words, a name has none.
  if (isAr(t)) return w.every((x) => /^[\u0621-\u064A.-]+$/.test(x)) && !w.some((x) => AR_SMALL.test(x));
  return w.every((x) => /^(?:\p{Lu}[\p{L}'.-]*|al|el|bin|ibn|bint|de|van|von|da|abu)$/u.test(x)) || (t === t.toUpperCase() && w.every((x) => /^[\p{L}'.-]+$/u.test(x)));
}
