// Who pays, when a contract gives its two sides names of its own: "the Theatre" and "the Costume House", "المسرح"
// and "دار الأزياء". No list can hold these names. They are read from the contract: from the lines that name the
// sides, from the lines for the signatures, and from the clauses where both names stand together.

import { normal } from './normal.js';

const NOUN = "[A-Z][\\p{L}&'-]*(?: (?:of |and |& )?[A-Z][\\p{L}&'-]*){0,3}";
const NOT_SIDE = /^(?:contract|agreement|annex|schedule|clause|part(?:y|ies)|both parties|services?|goods|works?|project|price|fee|amount|total|date|period|term|court|law|laws|vat|emirate|united arab emirates|uae|day|month|year|deposit|rent|equipment|premises|site|order|invoice|notice|english|arabic|event|programme|both|each|this|that|it|they|either|neither|no|all|any)$/i;
const NOT_SIDE_AR = /^(?:العقد|الاتفاقيه|الملحق|البند|الطرفان|الطرفين|التاريخ|المده|السعر|الثمن|المبلغ|الاجره|الخدمات|البضاعه|الاعمال|المشروع|القانون|المحكمه|الضريبه|الموقع|الموضوع|المكان|التوقيع|العربيه|الانجليزيه|الدفع|التسليم|المجموع|الاجمالي)$/;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+');
const squash = (s) => s.replace(/\s+/g, ' ').trim();
const okEn = (w) => w.length > 2 && w.length < 45 && !NOT_SIDE.test(w);
const okAr = (w) => w.length > 2 && w.length < 40 && !NOT_SIDE_AR.test(w) && w.split(' ').length < 5;

// The names in the order in which one text defines them: "The Theatre: Saffron ...", "X LLC (the Theatre)", "For the Theatre: ____"
function definedEn(t) {
  const out = [];
  for (const re of [new RegExp(`(?:^|[.;/\\n]\\s*|\\d[.)]\\s*)(?:(?:[Ff]or|[Oo]n behalf of)\\s+)?(?:[Tt]he\\s+)?(${NOUN})\\s*:`, 'gu'), new RegExp(`\\((?:[^()]{0,40}?\\s)?(?:the\\s+)?["']?(${NOUN})["']?\\s*\\)`, 'gu'), new RegExp(`(?:hereinafter|hereafter|referred to as|called)[^,.;()"]{0,30}["']\\s*(?:[Tt]he\\s+)?(${NOUN})\\s*["']`, 'gu')]) {
    for (const m of t.matchAll(re)) if (okEn(m[1])) out.push([m.index, m[1]]);
  }
  return [...new Set(out.sort((a, b) => a[0] - b[0]).map((x) => x[1]))];
}
function definedAr(t) {
  const W = '[\\u0621-\\u064A]{2,}(?: [\\u0621-\\u064A]{2,}){0,3}';
  const out = [];
  for (const re of [new RegExp(`(?:^|[.;؛/\\n]\\s*|\\d[.)]\\s*)(?:(?:عن|نيابه عن|لصالح)\\s+)?(${W})\\s*:`, 'gu'), new RegExp(`\\((?:[^()]{0,40}?\\s)??(?:ب(?=ال|["']))?["']?\\s*(${W})\\s*["']?\\s*\\)`, 'gu'), new RegExp(`(?:يشار|المشار|يسمي|تسمي|يعرف|تعرف)[^,،.;()"]{0,40}"\\s*(${W})\\s*"`, 'gu')]) {
    for (const m of t.matchAll(re)) if (okAr(m[1])) out.push([m.index, m[1]]);
  }
  return [...new Set(out.sort((a, b) => a[0] - b[0]).map((x) => x[1]))];
}

const inEn = (n, w) => new RegExp(`(?<![\\p{L}])${esc(w)}(?![\\p{L}])`, 'iu').test(n);
// "للمسرح" is ل and "المسرح"
const inAr = (n, w) => { const k = esc(w.replace(/^ال/, '')); return new RegExp(`(?<![\\p{L}])(?:و|ف)?(?:ال|لل|بال|كال|ل|ب)?${k}(?![\\p{L}])`, 'u').test(n); };

const PAY = '(?:pays?|bears?|covers?|settles?|reimburses?|meets?)';
const PAY_DONE = '(?:paid|borne|covered|settled|met|reimbursed)';
const MAY = '(?:(?:shall|must|will|should|has to|is to|agrees to)\\s+)?(?:(?:also|alone|then|itself|always)\\s+)?';
const COST = '(?:تكلفه|تكاليف|نفقات|نفقه|مصاريف|مصروفات|رسوم|اجور|اجره|ثمن|قيمه)';

// The usual names of the two sides. The first word is the group: a client and a buyer are one side.
const FIXED = [
  ['buyer', ['buyer', 'client', 'customer', 'purchaser'], ['المشتري', 'العميل', 'الزبون']],
  ['seller', ['seller', 'supplier', 'vendor', 'contractor', 'provider', 'service provider'], ['البايع', 'المورد', 'المقاول', 'المتعهد', 'مقدم الخدمه', 'مزود الخدمه']],
  ['landlord', ['landlord', 'lessor'], ['الموجر']],
  ['tenant', ['tenant', 'lessee'], ['المستاجر']],
  ['employer', ['employer'], ['صاحب العمل', 'رب العمل']],
  ['employee', ['employee', 'worker'], ['الموظف', 'العامل']],
];

// pairs: [{ en, ar }] texts of the paired clauses -> { read(i) -> { a, b, same } | { unread: true } | null }
export function ownSides(pairs, whole = null, rows = []) {
  const EN = pairs.map((p) => normal(p.en).n);
  const AR = pairs.map((p) => normal(p.ar).n);
  const lead = (t) => t.replace(/^\s*\(?[\d.]{1,6}[).]?\s+/, '');
  const map = new Map(); // ar -> en, told by the contract itself
  const terms = new Set();
  const shown = new Map(); // "costume house" -> "Costume House"
  const learn = (w) => { const k = w.toLowerCase(); terms.add(k); if (!shown.has(k)) shown.set(k, w); };
  const arabic = new Set();
  EN.forEach((n, i) => {
    const a = definedEn(n);
    const b = definedAr(AR[i]);
    if (a.length && a.length === b.length && a.length <= 3) b.forEach((u, k) => { if (!map.has(u)) map.set(u, a[k].toLowerCase()); });
    for (const w of a) learn(w);
    for (const w of b) arabic.add(w);
    for (const m of lead(n).matchAll(new RegExp(`(?:^|[.;,]\\s+|\\b(?:and|but|that)\\s+)[Tt]he\\s+(${NOUN})\\s+(?:shall|must|will|may|has|is|does|[a-z]+s)\\b`, 'gu'))) if (okEn(m[1])) learn(m[1]);
    for (const m of n.matchAll(new RegExp(`\\b${PAY_DONE}\\s+by\\s+[Tt]he\\s+(${NOUN})`, 'gu'))) if (okEn(m[1])) learn(m[1]);
  });
  // A row that names the sides and is not a clause: "X LLC (the Studio) and Y LLC (the Lamp House)"
  for (const x of rows) {
    const [a, b] = [definedEn(normal(x.en).n), definedAr(normal(x.ar).n)];
    if (a.length && a.length === b.length && a.length <= 3) b.forEach((u, k) => { if (!map.has(u)) map.set(u, a[k].toLowerCase()); });
    for (const w of a) learn(w);
    for (const w of b) arabic.add(w);
  }
  if (whole) {
    const [a, b] = [definedEn(normal(whole.en).n), definedAr(normal(whole.ar).n)];
    if (a.length === 2 && b.length === 2) b.forEach((u, k) => { if (!map.has(u)) map.set(u, a[k].toLowerCase()); });
    for (const w of a) learn(w);
    for (const w of b) arabic.add(w);
  }
  // The word after "pays" in Arabic, one word or two: "المسرح", "دار الازياء"
  for (const n of AR) for (const m of n.matchAll(/(?<![\p{L}])(?:و)?(?:ي|ت)(?:دفع|سدد|تحمل|غطي|لتزم|سلم|قدم|جوز|حق)\s+(?:ل)?([\u0621-\u064A]{3,})(?:\s+([\u0621-\u064A]{3,}))?/gu)) {
    for (const w of [m[1], m[2] ? `${m[1]} ${m[2]}` : null]) if (w && okAr(w) && (/^ال/.test(w) || / ال/.test(w)) && !/ ال/.test(/^ال/.test(w) ? w : '')) arabic.add(w);
  }
  const named = new Set([...map.values()]);
  const T = [...terms].filter((w) => named.has(w) || EN.filter((n) => inEn(n, w)).length > 1).sort((a, b) => b.length - a.length);
  const U = [...arabic].filter((w) => map.has(w) || AR.filter((n) => inAr(n, w)).length > 1).sort((a, b) => b.length - a.length);
  const has = new Map();
  for (const w of T) has.set(w, EN.map((n) => inEn(n, w)));
  for (const w of U) has.set(`ar ${w}`, AR.map((n) => inAr(n, w)));
  // Which English name stands for this Arabic name, without the clause that is being read
  const partner = (u, skip) => {
    const told = map.get(u) ?? map.get(`ال${u}`);
    if (told && T.includes(told)) return told;
    const y = has.get(`ar ${u}`);
    if (!y) return null;
    const list = T.map((t) => {
      const x = has.get(t);
      let both = 0;
      let one = 0;
      x.forEach((v, i) => { if (i === skip) return; if (v && y[i]) both++; else if (v || y[i]) one++; });
      return { t, both, score: both / Math.max(1, both + one) };
    }).sort((p, q) => q.score - p.score);
    return list[0] && list[0].both > 1 && list[0].score >= 0.6 && (!list[1] || list[0].score - list[1].score >= 0.2) ? list[0].t : null;
  };
  const payersEn = (i) => {
    if (!T.length) return [];
    const w = `(${T.map(esc).join('|')})`;
    const out = [];
    for (const re of [new RegExp(`(?<![\\p{L}])${w}\\s+${MAY}${PAY}(?![\\p{L}])`, 'giu'), new RegExp(`(?<![\\p{L}])${PAY_DONE}\\s+(?:in full\\s+)?by\\s+(?:the\\s+)?${w}(?![\\p{L}])`, 'giu'), new RegExp(`\\bat\\s+the\\s+(?:expense|cost)\\s+of\\s+(?:the\\s+)?${w}(?![\\p{L}])|\\bat\\s+the\\s+${w}['’]s\\s+(?:own\\s+)?(?:expense|cost)`, 'giu'), new RegExp(`(?<![\\p{L}])${w}\\s+${MAY}(?!${PAY}\\b)[a-z]+(?:(?!${w})[^.;\\n]){0,120}?\\bat\\s+(?:its|his|her|their)\\s+(?:own\\s+)?(?:expense|cost)\\b`, 'giu')]) {
      for (const m of EN[i].matchAll(re)) out.push({ is: squash((m[1] ?? m[2]).toLowerCase()), s: m.index, e: m.index + m[0].length });
    }
    return out.sort((a, b) => a.s - b.s);
  };
  const payersAr = (i) => {
    if (!U.length) return [];
    const w = `(${U.map(esc).join('|')})`;
    const out = [];
    for (const re of [new RegExp(`(?<![\\p{L}])(?:و|ف)?(?:س)?(?:ي|ت)(?:دفع|سدد|تحمل|غطي)\\s+${w}(?![\\p{L}])`, 'gu'), new RegExp(`(?:ي|ت)(?:لتزم|قوم|تعهد)\\s+${w}\\s+ب(?:دفع|سداد|تحمل)`, 'gu'), new RegExp(`(?<![\\p{L}])(?:و)?${w}\\s+(?:هو من\\s+|هي من\\s+|وحده\\s+|وحدها\\s+)?(?:ي|ت)(?:دفع|سدد|تحمل)(?![\\p{L}])`, 'gu'), new RegExp(`علي\\s+(?:نفقه|حساب|عاتق)\\s+${w}(?![\\p{L}])`, 'gu'), new RegExp(`${COST}[^.;؛\\n]{0,40}?\\s+علي\\s+${w}(?![\\p{L}])`, 'gu'), new RegExp(`(?<![\\p{L}])(?:و|ف)?(?:س)?(?!(?:ي|ت)(?:دفع|سدد|تحمل|غطي))(?:ي|ت)[\\u0621-\\u064A]{2,}\\s+${w}(?![\\p{L}])(?:(?!${w})[^.;؛\\n]){0,120}?علي\\s+(?:نفقته|نفقتها|حسابه|حسابها)(?![\\p{L}])`, 'gu')]) {
      for (const m of AR[i].matchAll(re)) if (!out.some((x) => m.index < x.e && m.index + m[0].length > x.s)) out.push({ is: squash(m[1]), s: m.index, e: m.index + m[0].length });
    }
    return out.sort((a, b) => a.s - b.s);
  };
  const says = (i) => new RegExp(`\\b[Tt]he\\s+(?:${NOUN})\\s+${MAY}${PAY}\\b|\\b${PAY_DONE}\\s+by\\s+[Tt]he\\s+(?:${NOUN})|\\bat\\s+(?:the|its|their|his)\\s+(?:own\\s+)?(?:expense|cost)\\b`, 'u').test(EN[i])
    && /(?<![\p{L}])(?:و|ف)?(?:س)?(?:ي|ت)(?:دفع|سدد|تحمل|غطي)(?![\p{L}])|علي\s+(?:نفقه|نفقته|نفقتها|حساب|حسابه|حسابها|عاتق)(?![\p{L}])/u.test(AR[i]);
  // Who acts in a clause, and to whom something goes: "the rights go back to the Illustrator" and "إلى الناشر"
  const wordsEn = [...new Set([...T, ...FIXED.flatMap((x) => x[1])])].sort((a, b) => b.length - a.length);
  const wordsAr = [...new Set([...U, ...FIXED.flatMap((x) => x[2])])].sort((a, b) => b.length - a.length);
  const fixed = (w, k) => FIXED.find((x) => x[k].includes(w))?.[0] ?? null;
  const once = (n, res) => { const l = res.flatMap((re) => [...n.matchAll(re)]).map((m) => ({ is: squash(m[1].toLowerCase()), s: m.index + m[0].length - m[1].length, e: m.index + m[0].length })); return new Set(l.map((x) => x.is)).size === 1 ? l[0] : null; };
  const slots = (i) => {
    const E = `(${wordsEn.map(esc).join('|')})(?![\\p{L}])`;
    const A = wordsAr.map((w) => esc(w.replace(/^ال/, ''))).join('|');
    const out = [];
    const en = EN[i];
    const ar = AR[i];
    if (!wordsEn.length || !wordsAr.length) return out;
    const back = (x) => { const w = x?.is; return w ? { ...x, is: U.find((u) => u === w || u === `ال${w}`) ?? FIXED.flatMap((f) => f[2]).find((u) => u === w || u === `ال${w}`) ?? w } : null; };
    out.push(['to', once(en, [new RegExp(`\\b(?:to)\\s+the\\s+${E}(?!\\s*['’]s)`, 'giu')]), back(once(ar, [new RegExp(`(?<![\\p{L}])(?:الي|الى)\\s+(?:ال)?(${A})(?![\\p{L}])`, 'gu')]))]);
    // The first words of the clause: "The Illustrator may show", "يجوز للرسامة"
    const e0 = new RegExp(`^\\s*(?:\\(?[\\d.]{1,5}[.)]?\\s+)?the\\s+${E}\\s+(?:shall|must|will|may|can|has to|is|[a-z]+s)\\b`, 'iu').exec(en);
    const a0 = new RegExp(`^\\s*(?:\\(?[\\d.]{1,5}[.)]?\\s+)?(?:لا\\s+)?(?:(?:س)?(?:ي|ت)[\\u0621-\\u064A]{2,}|علي|علي\\s+ان)\\s+(?:ال|لل)?(${A})(?![\\p{L}])`, 'u').exec(ar);
    const at = (m) => (m ? { is: squash(m[1].toLowerCase()), s: m.index + m[0].indexOf(m[1]), e: m.index + m[0].indexOf(m[1]) + m[1].length } : null);
    out.push(['acts', at(e0), back(at(a0))]);
    return out;
  };
  return {
    // -> { a, b, say } when the two languages name different sides in one place of the clause
    names(i) {
      for (const [what, a, b] of slots(i)) {
        if (!a || !b) continue;
        const own = partner(b.is, i);
        const [fa, fb] = [fixed(a.is, 1), fixed(b.is, 2)];
        const same = own ? own === a.is : fa && fb ? fa === fb : null;
        if (same !== false || (!own && !AR.some((n, k) => k !== i && inAr(n, b.is) && !inEn(EN[k], a.is)))) continue;
        const [en, ar] = [pairs[i].en, pairs[i].ar];
        const span = (x, t) => { const [s, e] = normal(t).span(x.s, x.e); return { s, e }; };
        const sb = span(b, ar);
        const nameB = own ? `the ${shown.get(own) ?? own}` : `"${ar.slice(sb.s, sb.e)}"`;
        return { kind: what === 'to' ? 'receiver' : 'actor', a: span(a, en), b: sb, say: what === 'to' ? `English says to the ${shown.get(a.is) ?? a.is}, Arabic says to ${nameB}` : `The sentence is about the ${shown.get(a.is) ?? a.is} in English and about ${nameB} in Arabic` };
      }
      return null;
    },
    read(i) {
      const a = payersEn(i);
      const b = payersAr(i).map((x) => ({ ...x, en: partner(x.is, i) }));
      const back = (x, t) => { const [s, e] = normal(t).span(x.s, x.e); return { is: x.is, s, e }; };
      const [en, ar] = [pairs[i].en, pairs[i].ar];
      if (a.length && a.length === b.length && b.every((x) => x.en)) {
        const at = a.findIndex((x, k) => x.is !== b[k].en);
        if (at < 0) return { same: true, a: back(a[0], en), b: back(b[0], ar) };
        const sorted = (l) => l.slice().sort().join('|');
        if (sorted(a.map((x) => x.is)) !== sorted(b.map((x) => x.en))) return { same: false, a: back(a[at], en), b: back(b[at], ar), say: `English says that the ${shown.get(a[at].is)} pays, Arabic says that the ${shown.get(b[at].en)} pays` };
      }
      return says(i) ? { unread: true } : null;
    },
  };
}
