// People in two papers: the site engineer "Karim Salman" in the contract and "Karim Sallam" in the notice, a guest who has
// another surname in the passport, and a person who signs although the resolution names somebody else.

import { evidence, sentenceAt } from './facts.js';
import { fold, low, normal } from './normal.js';
import { passageOf } from './read.js';
import { STATUS as S, titleOf } from './checks.js';
import { compareNames, editDistance, looksLikeName, nameTokens, orgKey, orgLike, skeleton } from './names.js';

const ARABIC = /[\u0621-\u064A]/;
const ar = (s) => ARABIC.test(s);
const PART = '(?:al|el|bin|ibn|bint|abu|van|von|de|der|di|da|dos)';
const NAME = new RegExp(`((?:Al|El)[ -])?\\p{Lu}[\\p{L}'’]+(?:[ -](?:${PART}[ -])*\\p{Lu}[\\p{L}'’]+){1,3}`, 'u');
const TITLE_AR = /(?:السيده?|السّ?يدة|المهندسة?|الدكتورة?|الأستاذة?|الآنسة)\s+/u;
const STOP_AR = /^(?:و\p{L}{3,}|في|من|على|عن|إلى|الى|بصفته|بصفتها|بموجب|بناء|نيابة|بالتوقيع|لتوقيع|للتوقيع|بتوقيع|أن|ان|هو|هي|هاتف|رقم|مدير\p{L}*|مهندس\p{L}*|المفوض\p{L}*|المخول\p{L}*|كل|حق|لدى|بحسب|وفق|بأن|يوقع|توقع|تمثل|يمثل)$/u;
const TITLE = /(?:Mr|Mrs|Ms|Miss|Dr|Eng|Engr|Capt|Prof)\.?\s+$/;
const KEEP = /^(?:The|This|Our|Your|Their|Site|Project|General|Safety|Contract|Client|Contractor|Company|Buyer|Seller|Supplier|Owner|Clause|Article|Contact|Signed|Date|Phone|Engineer|Manager|Driver|From|Dear|Kind|Best|Building|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|January|February|March|April|May|June|July|August|September|October|November|December|LLC|FZE|Est|Trading|Permit|Invoice|Order)$/;

// The names of people in a line: [{ name, s, e }]. A name without a title must be two or more words that look like a name.
export function peopleIn(text) {
  const out = [];
  let i = 0;
  while (i < text.length) {
    const m = NAME.exec(text.slice(i));
    if (!m) break;
    let s = i + m.index;
    let name = m[0];
    i = s + name.length;
    const T = /^(?:Mr|Mrs|Ms|Miss|Dr|Eng|Engr|Capt|Prof)\s+/.exec(name);
    if (T) { s += T[0].length; name = name.slice(T[0].length); }
    const titled = !!T || TITLE.test(text.slice(0, s));
    if (/^\s*(?:LLC|FZE|FZCO|LTD|Ltd|Est|Co\b|Company|Inc)/.test(text.slice(s + name.length)) || name.split(/[ -]/).some((w) => KEEP.test(w)) || orgLike(name) || !/[ -]/.test(name) || (!titled && !looksLikeName(name))) continue;
    out.push({ name, s, e: s + name.length, titled });
  }
  for (const m of text.matchAll(new RegExp(`${TITLE_AR.source}((?:[\\u0621-\\u0652]+[ \\t]*){2,5})`, 'gu'))) {
    const s = m.index + m[0].length - m[1].length;
    const words = [];
    for (const w of m[1].trim().split(/[ \t]+/)) { if (STOP_AR.test(w) && words.length >= 2) break; words.push(w); }
    if (words.length < 2) continue;
    const name = words.join(' ');
    const at = text.indexOf(name, s);
    if (at >= 0) out.push({ name, s: at, e: at + name.length, titled: true });
  }
  return out;
}

// ---------- One role in two papers ----------
const WORKERS = [
  ['engineer', /\bengineer\b|(?<!\p{L})(?:ال)?مهندس(?:ه)?(?!\p{L})/u], ['manager', /\bmanager\b|(?<!\p{L})(?:ال)?مدير(?:ه)?(?!\p{L})/u], ['driver', /\bdriver\b|(?<!\p{L})(?:ال)?سايق(?!\p{L})/u],
  ['supervisor', /\bsupervisor\b|(?<!\p{L})(?:ال)?مشرف(?:ه)?(?!\p{L})/u], ['foreman', /\bforeman\b/], ['trainer', /\b(?:trainer|instructor|coach)\b|(?<!\p{L})(?:ال)?مدرب(?:ه)?(?!\p{L})/u], ['teacher', /\bteacher\b|(?<!\p{L})(?:ال)?معلم(?:ه)?(?!\p{L})/u],
  ['doctor', /\bdoctor\b|(?<!\p{L})(?:ال)?طبيب(?:ه)?(?!\p{L})/u], ['photographer', /\bphotographer\b|(?<!\p{L})(?:ال)?مصور(?:ه)?(?!\p{L})/u], ['guide', /\btour guide\b|\bguide\b|(?<!\p{L})(?:ال)?مرشد(?:ه)?(?!\p{L})/u], ['chef', /\bchef\b/],
  ['contact', /\bcontact(?: person)?\b|(?:شخص|جهه|مسوول) (?:ال)?(?:اتصال|تواصل)/], ['coordinator', /\bco-?ordinator\b|(?<!\p{L})(?:ال)?منسق(?:ه)?(?!\p{L})/u], ['architect', /\barchitect\b/], ['captain', /\bcaptain\b|(?<!\p{L})(?:ال)?قبطان(?!\p{L})/u],
  ['technician', /\btechnician\b|(?<!\p{L})(?:ال)?فني(?!\p{L})/u], ['accountant', /\baccountant\b|(?<!\p{L})(?:ال)?محاسب(?:ه)?(?!\p{L})/u], ['translator', /\b(?:translator|interpreter)\b|(?<!\p{L})(?:ال)?مترجم(?:ه)?(?!\p{L})/u], ['consultant', /\bconsultant\b|(?<!\p{L})(?:ال)?استشاري(?!\p{L})/u],
  ['nurse', /\bnurse\b|(?<!\p{L})(?:ال)?ممرض(?:ه)?(?!\p{L})/u], ['officer', /\bofficer\b/], ['auditor', /\bauditor\b/], ['surveyor', /\bsurveyor\b/], ['designer', /\bdesigner\b|(?<!\p{L})(?:ال)?مصمم(?:ه)?(?!\p{L})/u],
];
const KIND = /\b(electrical|mechanical|structural|civil|safety|quality|project|general|sales|account|store|shop|hotel|office|night|day|second|assistant|deputy|senior|junior|security|fire|bus|truck|van|crane|event|hr|human resources|design|chief|training)\b|(?<!\p{L})(?:ال)?(كهربا\p{L}*|ميكانيك\p{L}*|سلامه|مشروع|عام|مبيعات|مساعد|نايب|ليل\p{L}*|جوده|تدريب|فرع)(?!\p{L})/gu;
const AR_KIND = [['project', /^مشروع/], ['general', /^عام/], ['electrical', /^كهرب/], ['mechanical', /^ميكان/], ['safety', /^سلام/], ['sales', /^مبيع/], ['assistant', /^مساعد/], ['deputy', /^نايب/], ['quality', /^جود/], ['training', /^تدريب/]];
const NEW = /\b(?:replac\w*|instead|new|former|old|previous|until now|no longer|left|leaves|takes? over|from today|same person|also written)\b|(?:ي|ت)حل محل|بدلا|بدل|الجديد|السابق|سابقا|لم يعد/;
const OF_SIDE = /\bof the (client|buyer|owner|employer|contractor|supplier|seller|company|tenant|landlord|consultant)\b|لدي (?:ال)?(\p{L}+)/u;
function workers(d) {
  const out = [];
  const add = (role, p, at, side) => out.push({ role, ...p, at, side });
  const roleOf = (t) => { const w = WORKERS.filter(([, re]) => re.test(t)); if (w.length !== 1) return null; const k = [...t.matchAll(KIND)].map((m) => m[1] ?? AR_KIND.find(([, re]) => re.test(m[2]))?.[0] ?? m[2]); return [w[0][0], ...new Set(k)].sort().join(' '); };
  const whole = (g) => { const s = g.text.search(/\S/); const name = g.text.trim().replace(/^(?:Mr|Mrs|Ms|Miss|Dr|Eng|Engr|Capt|Prof)\.?\s+/, ''); const words = name.split(/\s+/); return words.length >= 2 && words.length <= 5 && !/\d/.test(name) && !orgLike(name) && looksLikeName(name) ? { name, s: s + g.text.trim().length - name.length, e: s + g.text.trim().length } : null; };
  for (const g of d.passages) {
    if (g.text.length > 1500 || (g.part && g.part !== 'body')) continue;
    // "Site engineer | Karim Salman", "Driver: Rafiq Miah"
    const t = g.table && d.tables.find((x) => x.id === g.table);
    if (t) {
      const r = t.rows.find((x) => x.includes(g.id));
      const c = r.indexOf(g.id);
      const label = r.filter(Boolean).length <= 3 && c + 1 < r.length && r[c + 1] ? passageOf(d, r[c + 1]) : null;
      const role = label && g.text.length < 50 ? roleOf(low(g.text)) : null;
      const p = role && (peopleIn(label.text).length === 1 ? peopleIn(label.text)[0] : whole(label));
      if (p) add(role, p, label.id, OF_SIDE.exec(low(g.text))?.[0] ?? null);
    }
    const people = peopleIn(g.text);
    const lab = /^\s*([^:\n]{4,45})[:：]\s*(\S[^\n]*)$/.exec(g.text);
    if (lab && !people.length) { const w = whole({ text: lab[2] }); const role = w && roleOf(low(lab[1])); if (role) { const off = g.text.length - lab[2].length; add(role, { name: w.name, s: off + w.s, e: off + w.e }, g.id, OF_SIDE.exec(low(lab[1]))?.[0] ?? null); } continue; }
    for (const p of people) {
      const [a, b] = sentenceAt(g.text, p.s, p.e);
      // The end of "Mr." is not the end of a sentence.
      const from = Math.max(g.text.lastIndexOf('\n', p.s) + 1, /(?:Mr|Mrs|Ms|Dr|Eng|Prof)\.?\s+$/.test(g.text.slice(0, p.s)) ? sentenceAt(g.text, Math.max(0, p.s - 6), Math.max(1, p.s - 5))[0] : a);
      const others = people.filter((q) => q !== p);
      const left = g.text.slice(Math.max(from, ...others.filter((q) => q.e <= p.s).map((q) => q.e)), p.s);
      const right = g.text.slice(p.e, Math.min(b, ...others.filter((q) => q.s >= p.e).map((q) => q.s)));
      if (NEW.test(low(g.text.slice(from, b)))) continue;
      const before = low(left);
      const after = low(right);
      const role = (/(?:\bis|:|,|-|–|(?<!\p{L})(?:هو|هي))\s*(?:(?:mr|mrs|ms|miss|dr|eng|prof)\.?|السيده?|المهندسه?|الدكتوره?)?\s*$/u.test(before) && before.length < 90 ? roleOf(before) : null)
        ?? (/^\s*(?:,|\(|-|–|is (?:the|our|your)|هو|هي)\s/.test(after) ? roleOf(after.replace(/^\s*(?:,|\(|-|–)\s*/, '').split(/[,.;()]|\s(?:and|who|has|will|و)\s/)[0]) : null);
      if (role) add(role, p, g.id, OF_SIDE.exec(low(g.text.slice(from, b)))?.[0] ?? null);
    }
  }
  return out;
}
const words = (n) => nameTokens(n).map((w) => w.replace(/^(?:al|ال)(?=.{3})/, ''));
// Not the same person by the letters: a word is equal, and another word is another name and not another spelling.
export function nearNames(a, b) {
  if (ar(a) !== ar(b)) return false;
  const [A, B] = [words(a), words(b)];
  if (A.length !== B.length) return false;
  if (!A.some((w) => B.includes(w))) return false;
  const [x, y] = [A.filter((w) => !B.includes(w)), B.filter((w) => !A.includes(w))];
  return x.length === 1 && y.length === 1 && skeleton(x[0]) !== skeleton(y[0]);
}
function rolePairs(docs) {
  const all = docs.map((d) => ({ d, l: workers(d) }));
  const out = [];
  const text = docs.map((d) => fold(d.passages.map((g) => g.text).join('\n')));
  const stands = (i, n) => ` ${text[i]} `.includes(` ${fold(n)} `);
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) for (const x of all[i].l) for (const y of all[j].l) {
    if (x.role !== y.role || !nearNames(x.name, y.name) || stands(i, y.name) || stands(j, x.name)) continue;
    // A surname that two brothers have: the first names must be close, too.
    const [A, B] = [words(x.name), words(y.name)];
    if (A[0] !== B[0] && editDistance(A.find((w) => !B.includes(w)), B.find((w) => !A.includes(w)), 3) > 2) continue;
    if ([all[i], all[j]].some((q, k) => new Set(q.l.filter((z) => z.role === x.role && ar(z.name) === ar(x.name)).map((z) => fold(z.name))).size > 1 && k < 2)) continue;
    if (x.side && y.side && x.side !== y.side && ar(x.side) === ar(y.side)) continue;
    // A third paper knows both people, or says that one follows the other.
    if (docs.some((_, k) => stands(k, x.name) && stands(k, y.name))) continue;
    if (!out.some((o) => fold(o.x.name) === fold(x.name) && fold(o.y.name) === fold(y.name))) out.push({ a: all[i].d, b: all[j].d, x, y });
  }
  return out;
}

// ---------- Two lists of one group ----------
const HEAD = /\bnames?\b|guest|passenger|travell?er|participant|student|pupil|employee|driver|player|member|delegate|attendee|visitor|worker|اسم|الاسماء|ضيف|راكب|مسافر|مشارك|طالب|موظف|سايق|لاعب|عضو|عامل|زاير/;
const turn = (v) => { const m = /^\s*([^,،\d]{2,40})[,،]\s*([^,،\d]{2,40})\s*$/.exec(v); return m ? `${m[2]} ${m[1]}` : v; };
function rosters(d) {
  const out = [];
  for (const t of d.tables ?? []) {
    const cell = (r, c) => (t.rows[r]?.[c] ? passageOf(d, t.rows[r][c]) : null);
    const top = t.rows.findIndex((r) => r.filter(Boolean).length > 1 || t.rows[0].length === 1);
    if (top < 0) continue;
    const rows = [];
    for (let c = 0; c < Math.max(...t.rows.map((r) => r.length)); c++) {
      if (!HEAD.test(low(cell(top, c)?.text ?? '')) || /signature|توقيع/.test(low(cell(top, c)?.text ?? ''))) continue;
      const cells = t.rows.slice(top + 1).map((_, k) => cell(top + 1 + k, c)).filter((g) => g?.text.trim());
      const names = cells.filter((g) => { const n = turn(g.text.trim()); return n.split(/\s+/).length >= 2 && !/\d/.test(n) && !orgLike(n) && (looksLikeName(n) || looksLikeName(n.replace(/\p{L}+/gu, (w) => w[0] + w.slice(1).toLowerCase()))); });
      if (names.length >= 2 && names.length >= cells.length * 0.7) rows.push(...names.map((g) => ({ name: g.text.trim(), as: turn(g.text.trim()), at: g.id, s: g.text.search(/\S/), e: g.text.trimEnd().length })));
    }
    if (rows.length >= 4) out.push({ d, rows });
  }
  return out;
}
function rosterPairs(docs) {
  const all = docs.flatMap(rosters);
  const out = [];
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const [A, B] = [all[i], all[j]];
    if (A.d === B.d) continue;
    const same = (p, q) => ['same', 'order'].includes(compareNames(p.as, q.as));
    const left = A.rows.filter((p) => !B.rows.some((q) => same(p, q)));
    const right = B.rows.filter((q) => !A.rows.some((p) => same(p, q)));
    const n = Math.min(A.rows.length, B.rows.length);
    if (n < 4 || A.rows.length - left.length < n * 0.7 || left.length > 3 || right.length > 3) continue;
    for (const p of left) {
      const near = right.filter((q) => { const [x, y] = [words(p.as), words(q.as)]; return ar(p.as) === ar(q.as) && (['spelling'].includes(compareNames(p.as, q.as)) || (x.length === y.length && x.filter((w) => !y.includes(w)).length === 1 && y.some((w) => x.includes(w)))); });
      if (near.length !== 1 || left.filter((z) => z !== p && words(z.as).some((w) => words(near[0].as).includes(w))).length) continue;
      const q = near[0];
      // Several names in another spelling: two ways to write Arabic names. One name alone: a mistake.
      const spelled = compareNames(p.as, q.as) === 'spelling' && !nearNames(p.as, q.as);
      out.push({ a: A.d, b: B.d, x: p, y: q, look: spelled && left.length > 1 });
    }
  }
  return out;
}

// ---------- Who may sign ----------
const MAY_SIGN = /\b(?:authori[sz]e[sd]?|empower(?:s|ed)?|entitled|allowed|appoint(?:s|ed)?|given the right|has the right|gives?)\b[^.;\n]{0,80}\bto sign\b|\bmay (?:each |alone |also )?sign\b|\bsigns? (?:for|on behalf of|in the name of)\b|(?:(?:ي|ت)?فوض\p{L}*|(?:ال)?مفوض|(?:ال)?مخول|تفويض|توكيل|تخويل|يحق)[^.؛\n]{0,80}(?:توقيع|يوقع|توقع)/u;
const MAY_NOT = /\b(?:not|no longer|never)\b|(?<!\p{L})(?:لا|لم يعد|ليس)(?!\p{L})/u;
const STANDS_FOR = /\brepresented (?:here(?:in)? )?by\b|(?<!\p{L})(?:و)?(?:(?:ي|ت)مثل(?:ه|ها)?)(?!\p{L})/u;
const sameMan = (a, b) => ar(a) !== ar(b) || ['same', 'order', 'shorter'].includes(compareNames(a, b)) || (compareNames(a, b) === 'spelling' && !nearNames(a, b));
// "Signed for the Client: Mr. Salem Rashid"
const SIGNS_FOR = /(?:\b(?:for|on behalf of) (?:and on behalf of )?(?:the )?|(?<!\p{L})(?:عن|نيابه عن) (?:ال)?)(?:(client|customer|buyer|purchaser|tenant|عميل|مشتري|مستاجر)|(contractor|supplier|seller|landlord|developer|مقاول|مورد|بايع|موجر))\s*:/u;
function signers(deal, docs) {
  const reps = [];
  const known = (deal.parties ?? []).filter((p) => orgKey(p.name).length > 3);
  for (const g of deal.passages) {
    const t = normal(g.text);
    for (const m of t.n.toLowerCase().matchAll(new RegExp(STANDS_FOR.source, 'gu'))) {
      const [s, e] = t.span(m.index, m.index + m[0].length);
      const p = peopleIn(g.text).find((x) => x.s >= e && x.s - e < 90);
      if (!p) continue;
      const near = known.map((k) => ({ k, i: fold(g.text.slice(0, s)).lastIndexOf(orgKey(k.name)) })).filter((x) => x.i >= 0).sort((a, b) => b.i - a.i)[0]?.k ?? known.find((k) => ` ${fold(g.text.slice(s, p.s))} `.includes(` ${orgKey(k.name)} `));
      if (near) reps.push({ ...p, at: g.id, org: near.name });
    }
  }
  for (const g of deal.passages) {
    const t = normal(g.text);
    const m = SIGNS_FOR.exec(t.n.toLowerCase());
    if (!m) continue;
    const e = t.span(m.index, m.index + m[0].length)[1];
    const p = peopleIn(g.text).find((x) => x.s >= e && x.s - e < 12);
    const own = known.filter((k) => k.role === (m[1] ? 'buyer' : 'supplier'));
    if (p && own.length === 1 && !reps.some((r) => r.org === own[0].name)) reps.push({ ...p, at: g.id, org: own[0].name });
  }
  if (!reps.length) return [];
  const papers = docs.filter((d) => d !== deal && d.type !== 'contract').map((d) => {
    const allowed = [];
    for (const g of d.passages) {
      const l = low(g.text).replace(/\b(mrs?|ms|dr|engr?|capt|prof)\./g, '$1 ');
      if (!MAY_SIGN.test(l) || MAY_NOT.test(l)) continue;
      allowed.push(...peopleIn(g.text).map((p) => ({ ...p, at: g.id })));
    }
    // The company of the paper is the one that it names before the others.
    const text = ` ${fold(d.passages.map((g) => g.text).join(' '))} `;
    const of = known.map((k) => ({ k, i: text.indexOf(` ${orgKey(k.name)} `) })).filter((x) => x.i >= 0).sort((a, b) => a.i - b.i)[0]?.k.name ?? null;
    return { d, allowed, of };
  }).filter((x) => x.allowed.length);
  const out = [];
  for (const r of reps) {
    const mine = papers.filter((p) => p.of === r.org || (!p.of && deal.passages.some((g) => g.id === r.at && /resolution|power of attorney|قرار|توكيل|وكاله/.test(low(g.text)) && papers.length === 1)));
    if (!mine.length || mine.some((p) => p.allowed.some((a) => sameMan(a.name, r.name)))) continue;
    const q = mine[0].allowed.find((a) => ar(a.name) === ar(r.name));
    if (q && !out.some((o) => o.org === r.org)) out.push({ a: deal, b: mine[0].d, x: r, y: q, org: r.org });
  }
  return out;
}

const PAPERS = ['policy'];
function find(docs) {
  const l = docs.filter((d) => !PAPERS.includes(d.type));
  const deal = l.find((d) => ['contract', 'purchase_order', 'order'].includes(d.type));
  return { roles: rolePairs(l), lists: rosterPairs(l), signs: deal ? signers(deal, l) : [] };
}
export const hasPersons = (docs) => { const f = find(docs); return f.roles.length + f.lists.length + f.signs.length > 0; };

export function comparePersons(docs, { findings: before = [], rules = [] } = {}) {
  const live = before.filter((f) => !f.gone && f.status !== S.unchecked && f.status !== S.missing);
  const known = (a, b) => rules.some((r) => r.kind === 'same-name' && ((r.data.a === a && r.data.b === b) || (r.data.a === b && r.data.b === a)))
    || live.some((f) => /^(?:name|missing|party|person)/.test(f.key) && [a, b].filter((n) => (f.evidence ?? []).some((e) => fold(e.quote ?? '').includes(fold(n)))).length === 2);
  const f = find(docs);
  const findings = [];
  const E = (d, z) => evidence(d, z.at, z.s, z.e);
  const add = (p, more) => {
    if (known(p.x.name, p.y.name) || findings.some((z) => z.data.a === p.x.name && z.data.b === p.y.name)) return;
    findings.push({ key: `role:${p.a.file}|${p.b.file}:${p.x.at}:${p.y.at}`, kind: 'name-spelling', status: S.disagrees, detail: '', evidence: [E(p.a, p.x), E(p.b, p.y)], data: { a: p.x.name, b: p.y.name, docA: p.a.file, docB: p.b.file }, ...more });
  };
  for (const p of f.signs) add(p, { kind: 'party', title: `${p.x.name} signs for ${p.org} in the ${titleOf(p.a)}, and "${p.b.file}" gives the right to sign to ${p.y.name}`, detail: 'The person who signs must be the person in this paper.' });
  for (const p of f.roles) add(p, { title: `The ${p.x.role.split(' ').reverse().join(' ')} is "${p.x.name}" in "${p.a.file}" and "${p.y.name}" in "${p.b.file}"`, detail: 'The two names are close and not the same.' });
  for (const p of f.lists) add(p, { title: `One person has two names: "${p.x.name}" in "${p.a.file}" and "${p.y.name}" in "${p.b.file}"`, detail: 'The other names in the two lists are the same.', ...(p.look ? { status: S.look } : {}) });
  return { result: findings.length ? `${findings.map((x) => x.title).join('; ')}.` : 'No person has two names.', findings, none: !findings.length };
}
