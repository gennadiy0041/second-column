// A condition that stands in the free text of two papers of one deal: "a plumber is at the building within 3 hours" in the contract
// and "within 6 hours" in a letter to the tenants. Two sentences belong together when they speak of the same things with the same
// words, and when no other sentence comes near. Also: the limit of a temperature, and if the contract renews by itself.

import { evidence, sentenceAt } from './facts.js';
import { fold, low, normal } from './normal.js';
import { passageOf } from './read.js';
import { STATUS as S, titleOf } from './checks.js';
import { stemOf } from './rates.js';
import { otherFirm, BEFORE_OLD, NOW_AFTER, QUESTION } from './said.js';
import { sayNumber } from './say.js';

const ARABIC = /[\u0621-\u064A]{3}/;
const PAPERS = ['letter', 'record', 'quote', 'order', 'annex', 'unknown', 'other', 'purchase_request', 'delivery_note', 'contract', 'purchase_order'];
const DEALS = ['contract', 'order', 'purchase_order', 'annex'];
const body = (d) => d.passages.filter((g) => !g.part || g.part === 'body');
const named = (d) => (['letter', 'unknown', 'other'].includes(d.type) ? `"${d.file}"` : `the ${titleOf(d)}`);

// ---------- Periods ----------
const EASY = new Set(`the and for with from into onto that this these those there here then than within after before until during between about over under each every any all some more most less least only also not and but are was were will shall must can may has have had been being its our your their his her you they she him them who whom which what when where while how why one two three four five six seven eight nine ten first second third last next new
hour hours day days week weeks month months year years minute minutes working calendar business time times period date dates today clause article section annex contract agreement order offer party parties side sides both either contract company client customer buyer seller supplier contractor provider owner tenant landlord agreed agree please per said says
من الي علي عن في مع كل بعد قبل خلال حتي عند او ثم ان هذا هذه ذلك تلك التي الذي ما لا لم لن قد كان تكون يكون هو هي هم كما اذا اي بين غير يوم ايام يوما يومين اسبوع اسابيع اسبوعين شهر اشهر شهرا شهرين سنه سنوات عام ساعه ساعات ساعتين دقيقه واحد واحده ثلاثه ثلاث اربعه اربع خمسه خمس سته ست سبعه سبع ثمانيه ثماني تسعه تسع عشره عشر مده تاريخ وقت عمل بند ماده ملحق عقد اتفاقيه طرف طرفان طرفين شركه عميل مورد مشتري بايع مقاول مستاجر موجر مالك متفق عليه يرجي
january february march april may june july august september october november december يناير فبراير مارس ابريل مايو يونيو يوليو اغسطس سبتمبر اكتوبر نوفمبر ديسمبر`.split(/\s+/).map((w) => stemOf(fold(w))));
const FROM = new Set('the this that its their our your his her date day days time end start each every first last من هذا هذه ذلك تاريخ يوم نهايه بدايه كل'.split(' '));
const anchor = (t) => new Set(fold(t).split(' ').filter((w) => w.length > 2 && !/\d/.test(w) && !FROM.has(w)).slice(0, 5).map(stemOf));
const keys = (t, names) => new Set(fold(t).split(' ').filter((w) => w.length > 2 && !/\d/.test(w)).map((w) => stemOf(w.replace(/^(?:و|ف)(?=ال|(?:ي|ت)\p{L}{3})/u, '').replace(/^(?:ي|ت)(?=\p{L}{3,}(?:كم|هم|ها|ه|نا)$)/u, '').replace(/(?<=\p{L}{4})(?:كم|هم|نا)$/u, ''))).filter((w) => w.length > 2 && !EASY.has(w) && !names.has(w)));
const alike = (a, b) => a === b || (Math.min(a.length, b.length) > 3 && (a.startsWith(b) || b.startsWith(a)) && Math.abs(a.length - b.length) < 4) || (a.length > 4 && a.slice(1) === b) || (b.length > 4 && b.slice(1) === a);
const shared = (a, b) => [...a].filter((w) => [...b].some((v) => alike(w, v)));
const HOURS = { minute: 1 / 60, hour: 1, day: 24, week: 168, month: 720, year: 8640 };
const long = (f) => f.value * HOURS[f.unit];
// Words that stand in most contracts: two of them alone do not make two sentences one.
const USUAL = new Set('pay pays paid payment invoice bill price amount deliver delivery signature sign signed signing goods start end notice written receipt يدفع دفع سداد فاتوره ثمن سعر مبلغ تسليم توقيع بضاعه بدايه نهايه اشعار استلام انتهاء دفعه توريد'.split(' ').map((w) => stemOf(fold(w))));
const SAY_NO = /\b(?:would|could|ask(?:s|ed)?|request(?:s|ed)?|wish|hope|maybe|perhaps|usually|normally|about|around|took|last (?:year|time|week|month))\b|(?<!\p{L})(?:ا|ن)طلب(?!\p{L})|عاده|تقريبا|حوالي|نامل|نود|الماضي/u;
const NOT_DEAL = /\b(?:old|previous|former|other|another) (?:contract|firm|company|supplier|offer)\b|\b(?:exam|holiday|passport|visa|licen[cs]e|guarantee|warranty)\b/;

// Where a period stands: its sentence, or its row and the head of its column in a table
function place(d, f) {
  const g = passageOf(d, f.at);
  const t = d.tables?.find((x) => x.id === g.table);
  if (t && g.text.length < 60) {
    const r = t.rows.find((x) => x.includes(g.id));
    const c = r.indexOf(g.id);
    const say = (id) => (id && id !== g.id ? passageOf(d, id).text : '');
    if (t.rows.length < 2 || t.rows.length > 14 || r === t.rows[0]) return null;
    // The other columns with periods of their own are not about this one.
    return { text: g.text, about: [say(r[0]), say(t.rows[0][c]), say(t.rows[0][0])].join(' '), rest: '', s: 0, e: g.text.length };
  }
  if (t && t.rows.length > 14) return null;
  const [a, b] = sentenceAt(g.text, f.s, f.e);
  let [x, y] = [a, b];
  // "urgent calls 2 hours, normal calls 9 hours": only the part up to the next period
  for (const k of d.facts) if (k !== f && k.type === 'duration' && k.at === f.at && k.s >= a && k.e <= b) { const cut = (i, j) => { const m = /[,،;:]|\s(?:and|but|or|و)(?=\s)/.exec(g.text.slice(i, j)); return m ? i + m.index : null; }; if (k.e <= f.s) x = Math.max(x, cut(k.e, f.s) ?? k.e); else if (k.s >= f.e) y = Math.min(y, cut(f.e, k.s) ?? k.s); }
  return { text: g.text.slice(a, b), about: `${g.text.slice(x, f.s)} ${g.text.slice(f.e, y)}`, rest: g.text.slice(f.e, y), s: a, e: b };
}
const DIR = [['after', /^[\s)]*(?:working |calendar |business )?(?:days?|weeks?|months?|hours?|years?)?\s*(?:after|from|following|of)\b|^[\s)]*(?:عمل )?(?:من|بعد)(?!\p{L})/u], ['before', /^[\s)]*(?:working |calendar |business )?(?:days?|weeks?|months?|hours?|years?)?\s*(?:before|prior to|ahead of)\b|^[\s)]*(?:عمل )?قبل(?!\p{L})/u]];
const LEAD = [['before', /قبل\s*$/], ['after', /بعد\s*(?:مرور\s*)?$/]];
function periods(d, names) {
  const out = [];
  const own = new Set(body(d).map((g) => g.id));
  for (const f of d.facts) {
    if (f.type !== 'duration' || !own.has(f.at) || !HOURS[f.unit] || !(f.value > 0) || f.hijri) continue;
    const said = passageOf(d, f.at).text.slice(f.s, f.e);
    if (/^\s*(?:an?|per|each|every)\b/i.test(said) || /^\s*(?:كل|في|لكل)\s/.test(low(said))) continue;
    const p = place(d, f);
    if (!p) continue;
    const t = low(p.text);
    const near = low(passageOf(d, f.at).text.slice(Math.max(0, f.s - 60), f.s));
    if (QUESTION.test(t) || SAY_NO.test(t) || NOT_DEAL.test(t) || BEFORE_OLD.test(near) || NOW_AFTER.test(low(p.rest)) || /(?:more than|over|exceed\w*|longer than|every|each|per|اكثر من|تتجاوز|يتجاوز|كل)\s*$/.test(near) || /^[\s)]*(?:late|overdue|a |per |each |old|تاخير|في (?:ال)?(?:يوم|اسبوع|شهر))/.test(low(p.rest))) continue;
    const dir = DIR.find(([, re]) => re.test(low(p.rest)))?.[0] ?? LEAD.find(([, re]) => re.test(near))?.[0] ?? null;
    // "after the delivery", "before the dinner": from when the time is counted
    const from = dir ? anchor(low(p.rest).replace(DIR.find((z) => z[0] === dir)[1], ' ').split(/[,،;:]|\s(?:and|or|when|if|كما|اذا)(?=\s)/)[0]) : new Set();
    out.push({ d, f, p, dir, from, keys: keys(p.about, names), ar: ARABIC.test(p.text), role: ['term', 'warranty', 'notice', 'payment_days'].includes(f.role) ? f.role : null });
  }
  return out;
}
const FAMILY = { minute: 0, hour: 0, day: 1, week: 1, month: 2, year: 2 };
function periodPairs(docs) {
  const names = new Set(docs.flatMap((d) => (d.parties ?? []).flatMap((p) => fold(p.name).split(' ').map(stemOf))));
  const all = docs.map((d) => periods(d, names));
  const has = (l, x) => l.some((y) => y.f.value === x.f.value && y.f.unit === x.f.unit) || l.some((y) => long(y.f) === long(x.f));
  const out = [];
  docs.forEach((a, i) => docs.forEach((b, j) => {
    if (i === j || !DEALS.includes(a.type) || !PAPERS.includes(b.type) || (DEALS.includes(b.type) && j < i)) return;
    const score = (x, y) => (x.ar === y.ar ? shared(x.keys, y.keys).length : 0);
    for (const x of all[i]) {
      const l = all[j].map((y) => ({ y, n: score(x, y) })).sort((p, q) => q.n - p.n);
      const [best, next] = l;
      if (!best || best.n < 2 || (next && next.n >= best.n)) continue;
      const y = best.y;
      const back = all[i].map((z) => score(z, y));
      if (back.filter((n) => n >= best.n).length > 1) continue;
      // Most of the shorter sentence stands in the other one, too.
      const both = shared(x.keys, y.keys);
      if (best.n < 3 && (best.n / Math.min(x.keys.size, y.keys.size) < 0.5 || best.n / Math.max(x.keys.size, y.keys.size) < 0.2)) continue;
      if (both.filter((w) => !USUAL.has(w)).length < (best.n < 3 ? 2 : 1) && !(x.dir && y.dir && x.dir !== y.dir && shared(x.from, y.from).length)) continue;
      if (x.from.size && y.from.size && !shared(x.from, y.from).length) continue;
      out.push({ x, y, n: best.n, a, b, lone: !has(all[j], x) && !has(all[i], y), change: docs.some((d, k) => k !== i && k !== j && has(all[k], x) && has(all[k], y)) });
    }
  }));
  return out;
}

// ---------- Renewal ----------
const RENEW = [
  ['yes', /\b(?:renews?|extends?|is (?:renewed|extended)|will be (?:renewed|extended)|continues?|goes on|rolls over|runs on)\b[^.;\n]{0,40}\b(?:automatically|by itself|itself|for another (?:year|term|\w+ months?)|for (?:a )?further|each time|year by year|from year to year)\b|\bautomatic(?:ally)? (?:renewal|renew(?:s|ed)|extension|extended)\b|(?:ي|ت)(?:ت)?جدد (?:\p{L}+ )?(?:تلقاييا|تلقايي\p{L}*|من تلقاء نفسه|لسنه اخري|لمده مماثله)|تجديد (?:ال)?تلقايي/u],
  ['no', /\b(?:not|never|no)\b[^.;\n]{0,30}\b(?:renew(?:s|ed|al)?|extended|continue|go on)\b(?![^.;\n]{0,30}\bwithout)|\bwithout (?:an? )?(?:automatic )?renewal\b|\bneeds? a new (?:signature|contract|agreement)\b|\bonly (?:with|by) a new (?:signature|contract|agreement)\b|(?<!\p{L})(?:و)?(?:لا|لن) (?:ي|ت)(?:ت)?جدد(?!\p{L})(?![^.;\n]{0,40}(?<!\p{L})الا(?!\p{L}))|غير قابل\p{L}* للتجديد|دون تجديد|الا بعقد جديد|(?:ي|ت)حتاج\p{L}* الي (?:عقد|توقيع) جديد/u],
];
const OTHER_THING = /\b(?:licen[cs]e|insurance|policy|permit|visa|passport|guarantee|membership|subscription|domain|certificate)\b|رخص|تامين|تصريح|تاشير|جواز|شهاد|ضمان/;
function renewal(d) {
  const hits = [];
  for (const g of body(d)) {
    const N = normal(g.text);
    const t = N.n.toLowerCase();
    if (t.length !== N.n.length || !/renew|extend|continue|go(?:es)? on|roll|new (?:signature|contract|agreement)|جدد|تجديد|جديد/.test(t)) continue;
    for (const [is, re] of [...RENEW].reverse()) {
      const m = re.exec(t);
      if (!m) continue;
      const [k, l] = N.span(m.index, m.index + m[0].length);
      const [a, b] = sentenceAt(g.text, k, l);
      const s = low(g.text.slice(a, b));
      if (OTHER_THING.test(s) || QUESTION.test(s)) break;
      hits.push({ is, at: g.id, s: k, e: l });
      break;
    }
  }
  return new Set(hits.map((h) => h.is)).size === 1 ? hits[0] : null;
}

// ---------- Temperature ----------
const HEAT = /(?<![\d.,])((?:minus|سالب|ناقص|-)\s?)?(\d{1,3}(?:\.\d)?)\s?(?:°\s?c?|degrees?(?: celsius| c)?|(?:درجه|درجات)(?: مييويه)?)(?![a-z\d])(\s+تحت الصفر|\s+below zero)?/gu;
const HEAT_LIMIT = /\b(?:limit|agreed|maximum|minimum|at all times|always|stores?|kept at|keeps?\b[^.]{0,40}\bat|must|or (?:colder|below|less|lower|warmer|higher)|not (?:above|below|over|warmer|higher|more)|at most|up to)\b|حد|متفق|(?:ي|ت)حفظ|(?:ي|ت)خزن|لا (?:ي|ت)(?:زيد|تجاوز|قل)|او اقل|دايما/;
function heats(d) {
  const out = [];
  for (const g of body(d)) {
    const N = normal(g.text);
    const t = N.n.toLowerCase();
    if (t.length !== N.n.length || !/°|degree|درج/.test(t)) continue;
    for (const m of t.matchAll(HEAT)) {
      const [k, l] = N.span(m.index, m.index + m[0].length);
      const [a, b] = sentenceAt(g.text, k, l);
      const s = low(g.text.slice(a, b));
      if (!HEAT_LIMIT.test(s) || QUESTION.test(s) || /\b(?:was|rose|fell|reading|measured|highest|lowest)\b(?![^.]{0,30}\bkept)|قراءه|بلغت|ارتفع/.test(s.replace(/\blimit\b[^.]{0,40}\bwas kept\b/, ' '))) continue;
      out.push({ v: (m[1] || m[3] ? -1 : 1) * Number(m[2]), at: g.id, s: k, e: l });
    }
  }
  return out;
}

export const hasConditions = (docs) => find(docs).length > 0;
function find(docs) {
  const out = [];
  for (const p of periodPairs(docs)) {
    const { x, y } = p;
    const apart = x.dir && y.dir && x.dir !== y.dir;
    if (p.change || (long(x.f) === long(y.f) && !apart) || (!p.lone && !apart)) continue;
    // One month and 30 days, a year and 12 months
    if (!apart && FAMILY[x.f.unit] !== FAMILY[y.f.unit] && Math.abs(long(x.f) / long(y.f) - 1) < 0.1) continue;
    out.push({ what: 'period', ...p, apart });
  }
  const deal = docs.find((d) => ['contract', 'purchase_order', 'order'].includes(d.type));
  if (!deal) return out;
  for (const [what, read] of [['renewal', renewal], ['heat', heats]]) {
    const mine = read(deal);
    if (!mine || mine.length === 0) continue;
    for (const d of docs) {
      if (d === deal || !PAPERS.includes(d.type) || d.type === 'contract') continue;
      const yours = read(d);
      if (what === 'renewal') { if (yours && yours.is !== mine.is && !docs.some((o) => o.type === 'amendment' && read(o))) out.push({ what, a: deal, b: d, x: mine, y: yours }); continue; }
      const [A, B] = [mine, yours].map((l) => [...new Set(l.map((z) => z.v))]);
      const [p, q] = [A.filter((v) => !B.includes(v)), B.filter((v) => !A.includes(v))];
      if (B.length && A.length === B.length && p.length === 1 && q.length === 1) out.push({ what, a: deal, b: d, x: mine.find((z) => z.v === p[0]), y: yours.find((z) => z.v === q[0]) });
    }
  }
  return out;
}

export function compareConditions(docs, { findings: before = [], all = docs } = {}) {
  const live = before.filter((f) => !f.gone && ![S.unchecked, S.missing].includes(f.status));
  // Another check has put this value next to the other paper, or into a question.
  const asked = (d, z, o, apart) => live.some((f) => !(apart && f.status === S.agrees) && (f.evidence ?? []).some((e) => e.file === d.file && e.at === z.at && (e.s === undefined || e.s === null || (e.s < z.e && z.s < (e.e ?? 1e9)))) && (f.status !== S.agrees || (f.evidence ?? []).some((e) => e.file === o.file)));
  const deal = docs.find((d) => ['contract', 'purchase_order', 'order'].includes(d.type));
  const findings = [];
  const said = new Set();
  for (const p of find(docs)) {
    const [x, y] = p.what === 'period' ? [p.x.f, p.y.f] : [p.x, p.y];
    if (asked(p.a, x, p.b, p.apart) || asked(p.b, y, p.a, p.apart) || said.has(`${p.b.file}|${y.at}|${y.s}`) || (deal && otherFirm(p.b, deal, passageOf(p.b, y.at).text))) continue;
    said.add(`${p.b.file}|${y.at}|${y.s}`);
    const word = (d, z, more = 0) => passageOf(d, z.at).text.slice(z.s, z.e + more).trim();
    const E = [evidence(p.a, x.at, x.s, x.e), evidence(p.b, y.at, y.s, y.e)];
    const base = { key: `cond:${p.a.file}|${p.b.file}:${x.at}:${x.s}`, status: S.disagrees, evidence: E, data: { a: p.a.file, b: p.b.file } };
    if (p.what === 'renewal') findings.push({ ...base, kind: 'term', title: `The contract ${x.is === 'yes' ? 'renews by itself' : 'does not renew by itself'} in ${named(p.a)}, and ${y.is === 'yes' ? 'it does' : 'it does not'} in ${named(p.b)}`, detail: 'Both papers speak of one deal.' });
    else if (p.what === 'heat') findings.push({ ...base, kind: 'term', title: `The temperature is ${sayNumber(x.v)} °C in ${named(p.a)} and ${sayNumber(y.v)} °C in ${named(p.b)}`, detail: 'Both papers speak of the agreed limit.' });
    else {
      const say = (z) => `${sayNumber(z.f.value)} ${z.f.working ? 'working ' : ''}${z.f.unit}${z.f.value === 1 ? '' : 's'}${p.apart ? ` ${z.dir}` : ''}`;
      findings.push({ ...base, kind: 'term', title: `${named(p.a).replace(/^the /, 'The ')} says ${say(p.x)}, ${named(p.b)} says ${say(p.y)}: "${passageOf(p.b, y.at).text.slice(p.y.p.s, p.y.p.e).replace(/\s+/g, ' ').trim().slice(0, 90)}"`, detail: 'The two sentences speak of the same thing.' });
    }
  }
  return { result: findings.length ? `${findings.map((f) => f.title).join('; ')}.` : 'No condition says something else.', findings, none: !findings.length };
}
