// The rules of a purchase policy: read the ones with a limit, compare the contract with them, and name the rest.

import { evidence, totalsOf, limitOf } from './facts.js';
import { passageOf } from './read.js';
import { fold, low, normal } from './normal.js';
import { findValues, round2 } from './values.js';
import { scaleIn } from './tables.js';
import { STATUS, titleOf, ev, sayTerm, sameSupplier } from './checks.js';
import { list, sayMoney, sayPct, plural, short } from './say.js';
import { firmPrices } from './offers.js';
import { sameTitle, titleKey, titledPeople, titlesIn } from './roles.js';

const S = STATUS;
const NAME = { prepayment: 'advance payment', retention: 'retention', penalty: 'penalty', guarantee: 'guarantee', discount: 'discount', stage: 'stage payment', vat: 'VAT', interest: 'interest' };
const PERIOD = { payment_days: 'payment term', warranty: 'warranty', delivery_days: 'delivery period', notice: 'notice period', probation: 'probation period', leave: 'paid leave' };
const DAYS = { day: 1, week: 7, month: 30, year: 365 };
const days = (f) => f.value * DAYS[f.unit];

// ---------- Reading ----------

const UP = /(?:up to|not (?:more|higher|greater) than|not exceed\w*|at most|\bbelow\b|\bunder\b|less than|\buntil\b|\bto\b|حتي|لا (?:ي|ت)تجاوز|لا (?:ي|ت)زيد|اقل من|الي)\s*(?:aed|usd|eur|sar)?\s*$/;
const OVER = /(?:above|over|more than|exceed\w*|\bfrom\b|greater than|higher than|(?:ي|ت)زيد (?:عن|علي)|يزيد|تزيد|(?:ي|ت)تجاوز|اكثر من|فوق|(?<!\p{L})(?:ما |وما )?زاد(?:ت)? (?:عن|علي))\s*(?:aed|usd|eur|sar)?\s*$/u;
const BELOW = /(?:\bbelow\b|\bunder\b|less than|اقل من|دون|<)\s*(?:aed|usd|eur|sar)?\s*[\d.,]*\s*(?:aed|درهم)?\s*$/;
const WHO_EN = /^(?:the |a |an )?((?:[\p{L}&-]+ ){0,5}?(?:chief (?:[\p{L}&-]+ ){1,3}?officer|head|director|manager|leader|supervisor|dean|president|board|chancellor|provost|rector|officer|committee|chair\w*|cfo|ceo|coo|chief|secretary|treasurer|council)(?: (?:of|for) (?:the )?[\p{L}&-]+(?: [\p{L}&-]+)?)?(?: (?:officer|office|committee|directors|council|board))?)/iu;
const WHO_AR = /^((?:ال)?(?:مدير|رييس|عميد|مجلس|لجنه|امين|نايب|وكيل|مشرف)(?:ه)?(?: [\u0621-\u064A]+){0,3})/;
const BY_AFTER = /^[^:]*:?[^:]*?(?:\b(?:approved|signed|authori[sz]ed|decided|confirmed|accepted) (?:only )?(?:by|from)|(?:approval|signature|consent|decision|authori[sz]ation) (?:of|from|by)|(?:يعتمد\S*|يوافق عليه\S*|يوقع\S*|تعتمد\S*|بموافقه|موافقه|بتوقيع|توقيع|باعتماد|اعتماد|من صلاحيه|من اختصاص)(?: (?:عليه|عليها|علي (?=ال))?(?:(?:ال|لل)?(?:امر|عقد|طلب|اتفاقيه|شراء|مستند|معامله)(?: (?:ال)?شراء)?)?)?(?: الا)?(?: من)?)\s+/;

// The person who may approve, in a line with one or two amounts
// The title ends before the verb: "Head of Purchasing signs", "المدير المالي يعتمد"
const VERB = / (?:approves?|signs?|may|can|must|shall|will|decides?|authori[sz]es?|confirms?|agrees?|has|have|is|are|for|up|when|if)(?= |$)[^]*$| (?:يعتمد|تعتمد|يوافق|توافق|يوقع|توقع|يصدر|له|لها|حتي|علي|عن|في|اذا)(?= |$)[^]*$/i;
// "the Finance Manager and the Principal together": two people for one amount
const AND_WHO = /^ (?:and|&|together with|with) (?:the )?(?:[\p{L}&-]+ ){0,3}?(?:head|director|manager|dean|president|board|chancellor|provost|rector|officer|committee|chair\w*|cfo|ceo|coo|principal|secretary|treasurer|council)(?: (?:of|for) (?:the )?[\p{L}&-]+)?(?![\p{L}])/iu;
function whoIn(text, a, b) {
  const N = normal(text);
  const pick = (from, to) => {
    const part = text.slice(from, to);
    const n = normal(part);
    for (const re of [WHO_EN, WHO_AR]) { const m = re.exec(n.n); if (m) { const i = m.index + m[0].length - m[1].length; const t = m[1].replace(VERB, ''); if (t.length < 3) continue; const t2 = `${t}${t === m[1] ? AND_WHO.exec(n.n.slice(i + t.length))?.[0] ?? '' : ''}`; const [s, e] = n.span(i, i + t2.length); return { who: part.slice(s, e).trim(), s: from + s, e: from + s + part.slice(s, e).trim().length }; } }
    return null;
  };
  const after = normal(text.slice(b));
  const by = BY_AFTER.exec(low(text.slice(b)));
  if (by) { const [, e] = after.span(0, by[0].length); const w = pick(b + e, text.length); if (w) return w; }
  const sep = /^[^:–—|-]{0,30}?[:–—|-]\s*/.exec(text.slice(b));
  if (sep) { const w = pick(b + sep[0].length, text.length); if (w) return w; }
  // "Above AED 60,000: three quotes, and only the General Manager signs."
  const last = /(?:[,;:،]|\band|\bonly|\bthen)\s+(?:only )?((?:the )?(?:[\p{L}&-]+ ){0,4}?[\p{L}&-]+ (?:alone )?(?:signs?|approves?|decides?|must (?:sign|approve)|has to (?:sign|approve)))\b/iu.exec(text.slice(b));
  if (last) { const at = b + last.index + last[0].length - last[1].length; const w = pick(at, at + last[1].length); if (w) return w; }
  const lead = /^\s*(?:(?:article|clause|rule|section|ماده|الماده|مادة|المادة|بند|البند)\s*[(]?\s*[\d٠-٩]+(?:\.\d+)*\s*[)]?\s*[:.)–—-]?\s*)?(?:[(]?[a-z][)]\s*)?[\s\d.)•*-]*/i.exec(text)[0].length;
  // "يعتمد المدير المالي المشتريات حتى 20,000 درهم": the verb, the title, then what he approves
  const verb = /^(?:و)?(?:يعتمد|تعتمد|يوافق|توافق|يوقع|توقع|يصادق|يقر)\s+/.exec(low(text.slice(lead, a)));
  if (verb) {
    const words = [...text.slice(lead + verb[0].length, a).matchAll(/\S+/g)];
    const TITLED = /^(?:ال)?(?:مدير|رييس|عميد|مجلس|لجنه|امين|نايب|وكيل|مشرف)ه?$/;
    const WHAT = /^(?:ال|لل)?(?:مشتريات|شراء|عقود|عقد|مبالغ|طلبات|طلب|اوامر|عمليات|نفقات|مصروفات|قيمه|صفقات|فواتير|عروض|كل|جميع|ما|اي|علي|حتي|من|في|التي|كافه)$/;
    if (words.length && TITLED.test(low(words[0][0]))) {
      let n = 1;
      const own = /^ال/.test(low(words[0][0])); // "المدير المالي", but "مدير المشتريات"
      while (n < Math.min(words.length, 5) && !/[،,]$/.test(words[n - 1][0]) && ((n === 1 && !own) || !WHAT.test(low(words[n][0])))) n++;
      const s = lead + verb[0].length + words[0].index;
      const end = lead + verb[0].length + words[n - 1].index + words[n - 1][0].length;
      return { who: text.slice(s, end).replace(/[،,]$/, ''), s, e: end };
    }
  }
  const w = pick(lead, a);
  return w && /^\s*(?:[:–—|(-]|\b(?:approves?|signs?|may|can|decides?|authori[sz]es?|has|have)\b|يعتمد|يوافق|يوقع|له|حتي)/.test(low(text.slice(w.e, a))) && N ? w : null;
}

// "no limit", "above this": the last line of a list of limits
const NO_END = /no (?:upper )?limit|unlimited|without (?:a )?limit|any amount|\babove\b|\bmore\b|\bover\b|بلا حد|بدون حد|دون حد|غير محدود|ما زاد|ما يزيد|اكثر من ذلك|فوق ذلك/;
// "three written quotations", "3 (three) offers", "ثلاثة عروض": how many offers a sentence names
const OFFER = /^\s*(?:\(\s*[\p{L}\d]+\s*\)\s*)?(?:(?!and\b|or\b|days?\b|weeks?\b|months?\b)[a-z-]+\s+){0,2}(?:quot|offers?\b|bids?\b|proposals?\b|(?:suppliers?|vendors?|companies|firms) (?:for|were|was|are|to|and)?)|^\s*(?:\(\s*[\p{L}\d]+\s*\)\s*)?(?:عروض|عرض)/u;
export function offersSaid(text, vals = findValues(text)) {
  const list = vals.filter((v) => ['number', 'count'].includes(v.type) && Number.isInteger(v.value) && v.value >= 1 && v.value <= 10 && !(v.s <= 3 && /^\s*[.)]?\s*$/.test(text.slice(0, v.s)) && v.form !== 'words'));
  return list.find((v) => OFFER.test(low(text.slice(v.core?.[1] ?? v.e))) || (v.noun !== undefined && /offer|quot|bid|عرض|عروض/.test(low(text.slice(v.s, v.e))))) ?? list.find((v) => /(?:quotations?|quotes?|offers?|bids?)(?: (?:needed|required|compared|received|asked for))?\s*[:|=]\s*$|(?:عروض\S*)(?: \S+){0,2}\s*[:|=]\s*$/.test(low(text.slice(0, v.s)))) ?? ofWord(text);
}
// "We cannot quote", "نعتذر عن تقديم عرض": an answer of a supplier without an offer
const DECLINES = /\b(?:cannot|can not|can't|could not|unable to|not able to|do not|don't|will not) (?:\w+ ){0,2}(?:quote|offer|bid)\b|\b(?:no quote|no offer|no bid|declin\w+ to (?:quote|offer|bid))\b|(?:اعتذ|(?:ن|ي|ت)عتذ)\S* (?:\S+ ){0,3}(?:عرض|تقديم|تسعير)|لا (?:ن|ي|ت)(?:ستطيع|مكن)\S* (?:\S+ ){0,3}(?:عرض|تسعير)/;
// "العروض الثلاثة", "all three were compared"
const AR_COUNT = { اثنين: 2, ثلاثه: 3, اربعه: 4, خمسه: 5 };
function ofWord(text) {
  const N = normal(text);
  const m = /عروض (?:ال)?(اثنين|ثلاثه|اربعه|خمسه)(?![\p{L}])/u.exec(N.n) ?? /(?<!\p{L})عرض(?:ان|ين)(?!\p{L})/u.exec(N.n);
  if (!m) return null;
  const [s, e] = N.span(m.index, m.index + m[0].length);
  return { value: AR_COUNT[m[1]] ?? 2, s, e, type: 'number', form: 'words' };
}

const MUST = /\b(?:must|shall|may not|cannot|can not|not allowed|not permitted|only|at least|not more|not less|no more|no less|required?|requires?|needs?|prohibited|forbidden|maximum|minimum|max\.|min\.|limit)\b|^no\b|يجب|لا يجوز|يلزم|يشترط|الحد الا|علي الاقل|لا يقل|لا يزيد|لا يتجاوز|ممنوع|يحظر|فقط/;

export function readPolicy(p) {
  const rules = [];
  const used = new Set();
  // "Retention: 5% at least for building works", "Contracts for services need a warranty of 12 months": the rule is only for some deals.
  const onlyFor = (f) => {
    const g = passageOf(p, f.at);
    const [a, b] = g.table ? [0, g.text.length] : lineSpan(g.text, f.s);
    const m = ONLY_FOR.exec(low(g.text.slice(a, b)));
    return m ? (m[1] ?? m[2]).trim() : null;
  };
  const take = (r) => { if (['percent', 'duration'].includes(r.f.type)) r.only = onlyFor(r.f); rules.push(r); used.add(`${r.f.at}:${lineAt(p, r.f.at, r.f.s)}`); };
  for (const f of p.facts) {
    if (f.type === 'percent' && f.role && f.limit) take({ what: f.role, limit: f.limit, value: f.value, f });
    if (f.type === 'duration' && f.role in PERIOD && f.unit in DAYS) {
      const g = passageOf(p, f.at);
      const [a, b] = lineSpan(g.text, f.s);
      const q = low(g.text.slice(a, b));
      const lim = f.limit ?? limitOf(low(g.text.slice(a, f.s)), low(g.text.slice(f.e, b))) ?? (/at least|not less|no less|minimum|not shorter|لا يقل|لا تقل|علي الاقل/.test(q) ? 'min' : /not exceed|at most|no more|not more|maximum|within|not longer|لا يتجاوز|لا يزيد|خلال/.test(q) ? 'max' : null);
      if (lim) take({ what: f.role, limit: lim, value: f.value, unit: f.unit, f });
    }
  }
  // Quotations: "Three written quotations are required for a purchase above AED 50,000"
  for (const g of p.passages) for (const [a, b] of spans(g.text)) {
    const line = g.text.slice(a, b);
    const t = low(line);
    if (!/quot|offers|bids|عروض|عرض (?:ال)?(?:سعر|اسعار)/.test(t)) continue;
    const vals = findValues(line);
    const n = offersSaid(line, vals);
    const M = vals.filter((v) => v.type === 'money' || (v.type === 'number' && v.grouped));
    const m = M[0];
    const over = m && /above|over|more than|exceed|from|greater|تزيد|يزيد|تتجاوز|يتجاوز|اكثر|فوق|زاد/.test(t);
    // "Above 10,000 and up to 60,000: three offers"
    const to = over && M.length === 2 && M[1].value > m.value && UP.test(low(line.slice(0, M[1].s))) ? M[1].value : m && !over && M.length === 1 && UP.test(low(line.slice(0, m.s))) ? m.value : undefined;
    if (n && n.value >= 2) take({ what: 'quotes', limit: 'min', value: n.value, above: over ? m.value : 0, ...(to ? { to } : {}), f: { at: g.id, s: a + n.s, e: a + n.e } });
  }
  // Approvals in a table: "Up to 50,000 | Head of Department"
  for (const s of p.tables.map((x) => { const own = p.sections.find((y) => y.kind === 'rules' && y.table === x.id); const two = limitTable(p, x); return two && (!own || two.to >= 0) ? two : own; }).filter(Boolean)) {
    const t = p.tables.find((x) => x.id === s.table);
    let floor = 0;
    for (let r = s.head + 1; r < t.rows.length; r++) {
      const cells = t.rows[r].map((id) => (id ? passageOf(p, id) : null));
      for (const c of cells) if (c) used.add(`${c.id}:0`);
      const who = cells[s.at.approver]?.text.trim();
      // "Limit, AED thousand"
      const scale = (g) => { const c = cells.indexOf(g); const h = s.head >= 0 && t.rows[s.head]?.[c] ? passageOf(p, t.rows[s.head][c]).text : ''; return h && !/\d{4}|\d[,. ]\d{3}/.test(normal(g.text).n) ? scaleIn(h) : 1; };
      const asks = s.head < 0 ? -1 : t.rows[s.head].findIndex((id) => id && /quot|offer|\bbids?\b|عروض/.test(low(passageOf(p, id).text)));
      const range = cells.find((g, c) => g && c !== s.at.approver && c !== asks && /\d/.test(normal(g.text).n)) ?? cells.find((g, c) => g && c !== s.at.approver && c !== asks && NO_END.test(low(g.text)));
      if (!who || !range) continue;
      const q = low(range.text);
      const nums = findValues(range.text, { cell: true }).filter((v) => ['money', 'number'].includes(v.type)).map((v) => v.value * (v.value < 10000 ? scale(range) : 1));
      // "From | To" in two columns
      if (s.to >= 0) { const v = (c) => { const n = cells[c] ? findValues(cells[c].text, { cell: true }).find((y) => ['money', 'number'].includes(y.type))?.value : undefined; return n === undefined ? n : n * scale(cells[c]); }; nums.splice(0, nums.length, v(s.from) ?? floor, v(s.to) ?? Infinity); }
      if (!nums.length && !NO_END.test(q)) continue;
      // "Offers needed | 3" in the row of this person
      const want = asks >= 0 && cells[asks] ? findValues(cells[asks].text, { cell: true }).find((v) => v.type === 'number' && v.value >= 1 && v.value <= 10) : null;
      const quotes = (min, max) => { if (want && want.value >= 2) rules.push({ what: 'quotes', limit: 'min', value: want.value, above: min, to: max, f: { at: cells[asks].id, s: 0, e: cells[asks].text.length } }); };
      if (!nums.length) { rules.push({ what: 'approval', min: floor, max: Infinity, open: true, who, f: { at: cells[s.at.approver].id, s: 0, e: cells[s.at.approver].text.length }, range: { at: range.id, s: 0, e: range.text.length } }); quotes(floor, Infinity); continue; }
      const up = nums.length === 1 && /above|over|more than|exceed|from|greater|>|اكثر|فوق|تزيد|يزيد|تتجاوز/.test(q) && !/not exceed|لا/.test(q);
      const min = nums.length > 1 ? nums[0] : up ? nums[0] : floor;
      const max = nums.length > 1 ? nums[1] : up ? Infinity : nums[0];
      rules.push({ what: 'approval', min, max, strict: nums.length === 1 && BELOW.test(q), open: up, who, f: { at: cells[s.at.approver].id, s: 0, e: cells[s.at.approver].text.length }, range: { at: range.id, s: 0, e: range.text.length } });
      quotes(min, max);
      floor = max;
    }
  }
  // Approvals in a line or a sentence: "Up to AED 20,000: Head of Department", "Contracts above AED 100,000 are approved by the Finance Director."
  const lines = [];
  for (const g of p.passages) {
    if (g.table) continue;
    for (const [a, b] of spans(g.text)) {
      const text = g.text.slice(a, b);
      const vals = findValues(text).filter((v) => v.type === 'money' || (v.type === 'number' && v.grouped));
      if (!vals.length || vals.length > 2) continue;
      const w = whoIn(text, vals[0].s, vals[vals.length - 1].e);
      if (!w) continue;
      const lead = low(text.slice(0, vals[0].s));
      if (/\binsur\w* (?:value|sum)|(?:value|sum) insured|قيمه (?:ال)?تامين/.test(lead)) continue; // not the price of the deal
      const tail = low(text.slice(vals[vals.length - 1].e, vals[vals.length - 1].e + 24));
      // "AED 10,000 and above", "10,000 or less"
      const [more, less] = [/^\s*(?:and|or) (?:above|over|more|higher|up)|^\s*(?:upwards?|\+)|^\s*(?:فاكثر|فما فوق|او اكثر|واكثر)/.test(tail), /^\s*(?:and|or) (?:below|less|under|lower)|^\s*(?:فاقل|او اقل|واقل)/.test(tail)];
      const [up, over] = [UP.test(lead) || less, more || (OVER.test(lead) && !/not (?:more|exceed)|لا (?:ي|ت)/.test(lead.slice(-24)))];
      if (vals.length === 1 && !up && !over) continue;
      lines.push({ signs: /\bsign(?:s|ed|ature)?\b|(?:ي|ت)وقع|توقيع/.test(low(text)) && !/approv|authori|decid|يعتمد|تعتمد|يوافق|موافق|اعتماد/.test(low(text)), strict: up && BELOW.test(lead), up: up && !over, vals: vals.map((v) => v.value), who: w.who, f: { at: g.id, s: a + w.s, e: a + w.e }, range: { at: g.id, s: a + vals[0].s, e: a + vals[vals.length - 1].e } });
      used.add(`${g.id}:${a}`);
    }
  }
  let floor = 0;
  for (const l of lines.sort((x, y) => x.vals[0] - y.vals[0] || Number(y.up) - Number(x.up))) {
    const two = l.vals.length > 1;
    rules.push({ what: 'approval', min: two ? l.vals[0] : l.up ? floor : l.vals[0], max: two ? l.vals[1] : l.up ? l.vals[0] : Infinity, strict: !two && l.strict, open: !two && !l.up, signs: l.signs, who: l.who, f: l.f, range: l.range });
    floor = two ? l.vals[1] : l.vals[0];
  }
  // Sentences that sound like a rule and were not read
  const unread = [];
  p.passages.forEach((g, i) => {
    if (g.part && g.part !== 'body') return;
    for (const [a, b] of spans(g.text)) {
      const text = g.text.slice(a, b);
      if (text.trim().split(/\s+/).length < 4 || !(MUST.test(low(text)) || (/approv|authori[sz]|\bsign(?:s|ed)?\b|يعتمد|يوافق|يوقع|اعتماد|موافقه/.test(low(text)) && findValues(text).some((v) => v.type === 'money'))) || used.has(`${g.id}:${a}`) || (DECLINES.test(low(text)) && rules.some((r) => r.what === 'quotes')) || (i === 0 && !/[.]\s*$/.test(text))) continue;
      const s = a + /^\s*/.exec(text)[0].length;
      unread.push({ at: g.id, s, e: s + text.trim().length });
    }
  });
  rules.unread = unread;
  return rules;
}
const ONLY_FOR = /\b(?:for|in|with|of)\s+((?!(?:all|any|each|every|the|this|these|our|its|a|an)\s)(?:[a-z-]+\s+){0,2}(?:works?|services?|projects?|rent|leases?|software|construction|building|consultants?|consulting|training|travel|maintenance))\b|(?:^|\s)(?:ل|في |عقود |لعقود |لاعمال )((?:ال)?(?:مقاولات|انشاء\p{L}*|بناء|خدمات|برامج|صيانه|ايجار|استشار\p{L}*|اشغال))/u;
// The rule is for some deals, and the paper does not say that it is one of them.
const otherDeal = (r, host) => {
  if (!r.only) return false;
  const w = r.only.split(/\s+/).map((x) => x.replace(/^ال/, '').replace(/s$/, '')).filter((x) => x.length > 1 && !/^(?:work|project|new|small|large|big)$/.test(x));
  const t = low(host.passages.map((g) => g.text).join('\n'));
  return !w.some((x) => t.includes(x));
};
// Sentences of a passage: [start, end]. "max. 30%" and "4.1 The" do not end a sentence.
function spans(text) {
  const out = [];
  let a = 0;
  for (const m of text.matchAll(/(?<!\b(?:max|min|no|art|incl|excl|approx|ref|e\.g|i\.e)|(?:^|\n)\s*\d{1,2}(?:\.\d+)*)[.;؛](?=\s|$)|\n/giu)) { if (text.slice(a, m.index).trim()) out.push([a, m.index + (m[0] === '\n' ? 0 : 1)]); a = m.index + 1; }
  if (text.slice(a).trim()) out.push([a, text.length]);
  return out;
}
const lineSpan = (text, i) => spans(text).find(([a, b]) => i >= a && i < b) ?? [0, text.length];
const lineAt = (p, at, i) => { const g = passageOf(p, at); return g.table ? 0 : lineSpan(g.text, i)[0]; };

// ---------- The advance of a contract ----------

const AGAIN = /second|another|further|additional|two (?:advance|payment)|ثاني|اخري|دفعتين/;
const ADVANCE = /advance|pre-?\s?pay|prepaid|down ?-?payment|deposit|up-?front|دفعه مقدمه|الدفعه المقدمه|مقدما|عربون|سلفه/;

// "25% after the signature and a second advance of 25%" is an advance of 50%.
function advances(doc, type) {
  const fs = doc.facts.filter((x) => x.type === type && x.role === 'prepayment' && !x.limit);
  const groups = [];
  for (const f of fs) {
    const g = groups.find((x) => x[0].at === f.at && x[0].lang === f.lang && lineSpan(passageOf(doc, f.at).text, f.s)[0] === lineSpan(passageOf(doc, f.at).text, x[0].s)[0]);
    if (g) g.push(f); else groups.push([f]);
  }
  return groups.map((g) => {
    const text = low(passageOf(doc, g[0].at).text);
    const many = g.length > 1 && (new Set(g.map((x) => x.value)).size > 1 || AGAIN.test(text) || !ADVANCE.test(text));
    return { facts: many ? g : g.slice(0, 1), value: round2(many ? g.reduce((a, x) => a + x.value, 0) : g[0].value) };
  }).concat(AGAIN.test(low(fs.map((f) => passageOf(doc, f.at).text).join(' '))) && groups.length > 1 && groups.every((g) => g.length === 1) && new Set(groups.map((g) => g[0].lang)).size === 1 && groups.some((g) => AGAIN.test(low(passageOf(doc, g[0].at).text)))
    ? [{ facts: groups.map((g) => g[0]), value: round2(groups.reduce((a, g) => a + g[0].value, 0)) }] : []);
}

// ---------- Checking ----------

export function checkPolicy(policy, docs, main, { rules = [] } = {}) {
  const R = readPolicy(policy);
  const findings = [];
  const unread = R.unread;
  const rest = unread.length ? [{ key: `policy-unread:${policy.file}`, kind: 'policy', status: S.unchecked, title: `${plural(unread.length, 'rule')} of the policy ${unread.length === 1 ? 'was' : 'were'} not compared`, detail: `The agent cannot read ${unread.length === 1 ? 'it' : 'them'} as a limit. Check ${unread.length === 1 ? 'it' : 'them'} yourself: ${unread.slice(0, 5).map((x) => `"${short(passageOf(policy, x.at).text.slice(x.s, x.e), 140)}"`).join(' ')}`, evidence: unread.slice(0, 5).map((x) => evidence(policy, x.at, x.s, x.e)), data: { doc: policy.file, count: unread.length } }] : [];
  if (!R.length) return { result: 'No rule with a limit could be read in the policy.', findings: rest.length ? rest : [{ key: `policy:${policy.file}`, kind: 'policy', status: S.unchecked, title: 'No rule with a limit could be read in the policy', detail: 'Read it yourself.', evidence: [], data: { doc: policy.file } }] };
  // The limits are without VAT, or the policy says that VAT is inside.
  const gross = policy.vatBasis === 'incl';
  const net = (d) => { const all = totalsOf(d); const T = all.filter((t) => (t.kind === 'grand') === gross); return T.find((t) => t.exact) ?? T[0] ?? all[0] ?? null; };
  const from = priceIn(docs, main, net);
  const ap0 = R.find((r) => r.what === 'approval');
  const limitCur = (r) => findValues(passageOf(policy, r.range.at).text.slice(r.range.s, r.range.e)).find((v) => v.currency)?.currency ?? policy.currency ?? null;
  const first = from ? net(from) : null;
  // "USD 10,000, that is AED 36,725": the policy speaks of dirhams.
  const total = first && ap0 && limitCur(ap0) && first.currency && limitCur(ap0) !== first.currency ? equivalent(docs, first, limitCur(ap0)) ?? first : first;
  const at = total?.doc ?? from;
  const supplier = main?.parties.find((p) => p.role === 'supplier' && p.lang !== 'ar')?.name ?? main?.parties.find((p) => p.role === 'supplier')?.name ?? null;
  const where = main ? main.number?.code ?? main.file : null;
  const seen = new Set();
  for (const r of R) {
    if (r.what === 'approval') continue;
    const once = `${r.what}:${r.limit}:${r.value}:${r.above ?? ''}`;
    if (seen.has(once)) continue; // the same rule in the other language
    seen.add(once);
    const P = ev(policy, r.f, { value: r.value });
    if (r.what === 'quotes') {
      if (r.above && !total) { findings.push({ key: 'policy:quotes', kind: 'policy', status: S.unchecked, title: `The rule about ${r.value} quotations was not compared`, detail: 'No total was found, so the agent cannot say if the limit applies.', evidence: [P], data: { rule: 'quotes' } }); continue; }
      if (total && (total.value <= r.above || total.value > (r.to ?? Infinity))) continue;
      const q = docs.filter((d) => d.type === 'quote' || (d.type === 'letter' && /\bquot|\boffer|عرض (?:ال)?(?:سعر|اسعار)/.test(low(d.passages.slice(0, 8).map((g) => g.text).join(' '))) && totalsOf(d).length));
      // "A written answer that a supplier cannot quote counts as a quote": such an answer in the folder is one of the wanted papers.
      const no = policy.passages.some((g) => spans(g.text).some(([a, b]) => { const t = low(g.text.slice(a, b)); return DECLINES.test(t) && /\bcounts?\b|\bcounted\b|\bas (?:a|an|one) (?:quot|offer)|\bis enough\b|(?:ي|ت)حسب|(?:ي|ت)عد |(?:ي|ت)عتبر|بمثابه/.test(t); }))
        ? docs.filter((d) => !q.includes(d) && d !== policy && d !== main && ['letter', 'quote', 'unknown', 'other'].includes(d.type) && d.passages.some((g) => DECLINES.test(low(g.text)))) : [];
      if (no.length && q.length < r.value && q.length + no.length >= r.value) { findings.push({ key: 'policy:quotes', kind: 'policy', status: S.agrees, title: `The policy asks for ${r.value} quotations. ${plural(q.length, 'quotation')} and ${plural(no.length, 'answer')} without an offer are in the folder`, detail: `The policy counts such an answer: ${list(no.map((d) => `"${d.file}"`))}.`, evidence: [P, ...(total ? [ev(at, total)] : []), ...[...q, ...no].slice(0, 4).map((d) => evidence(d, d.typeAt ?? d.passages[0].id))], data: { rule: 'quotes', want: r.value, have: q.length + no.length } }); continue; }
      const ok = q.length >= r.value;
      if (!q.length && !main) continue;
      const base = { key: 'policy:quotes', kind: 'policy', title: `The policy asks for ${r.value} quotations, and the folder has ${q.length}`, detail: r.above ? `The price ${sayMoney(total.value, total.currency)} is above the limit of ${sayMoney(r.above, total.currency)}.` : '', evidence: [P, ...(total ? [ev(at, total)] : []), ...q.slice(0, 4).map((d) => evidence(d, d.typeAt ?? d.passages[0].id))], data: { rule: 'quotes', want: r.value, have: q.length } };
      if (ok) { findings.push({ ...base, status: S.agrees }); continue; }
      const papers = docs.filter((d) => d !== policy && d.type !== 'policy');
      // A comparison of the offers, or the minutes, lists them all with their prices.
      const listed = papers.map((d) => ({ d, x: offersListed(d) })).filter((y) => y.x && y.x.count >= r.value)[0];
      const only = papers.find((d) => d.type !== 'quote' && SINGLE.test(low(d.passages.map((g) => g.text).join('\n'))) && d.passages.some((g) => g.text.length >= 60 && !g.table && WHY.test(low(g.text))));
      const said = papers.map((d) => ({ d, x: countSaid(d) })).filter((y) => y.x && y.x.value >= r.value)[0];
      if (listed) findings.push({ ...base, status: S.agrees, title: `The policy asks for ${r.value} quotations. ${q.length ? `${plural(q.length, 'quotation')} ${q.length === 1 ? 'is' : 'are'} in the folder, and ` : ''}"${listed.d.file}" compares ${listed.x.count} offers`, evidence: [P, evidence(listed.d, listed.x.at), ...base.evidence.slice(1)] });
      else if (only && SINGLE.test(low(policy.passages.map((g) => g.text).join('\n')))) findings.push({ ...base, status: S.explained, title: `The policy asks for ${r.value} quotations or a reason for one supplier. The reason is in "${only.file}"`, detail: 'Read the reason before you sign.', explainedBy: [only.file], evidence: [P, evidence(only, only.passages.find((g) => g.text.length >= 60 && WHY.test(low(g.text))).id)] });
      else if (said) findings.push({ ...base, status: S.look, soft: true, title: `The policy asks for ${r.value} quotations. The folder has ${q.length}, and "${said.d.file}" speaks of ${said.x.value}`, detail: 'The other offers are not in the folder.', evidence: [P, evidence(said.d, said.x.at, said.x.s, said.x.e), ...base.evidence.slice(1)] });
      else {
        // "Quotes received | 2": the request itself says that there are fewer offers than the policy wants.
        const few = papers.map((d) => ({ d, x: offersTold(d) })).filter((y) => y.x && y.x.value < r.value && y.x.value >= q.length).sort((x, y) => y.x.value - x.x.value)[0];
        if (few) findings.push({ ...base, status: S.disagrees, title: `The policy asks for ${r.value} quotations, the ${titleOf(few.d)} says ${few.x.value}`, detail: `${base.detail} The folder has ${q.length}.`.trim(), evidence: [P, evidence(few.d, few.x.at, few.x.s, few.x.e, { value: few.x.value }), ...base.evidence.slice(1)] });
        else findings.push({ ...base, status: S.missing, needed: true });
      }
      continue;
    }
    const word = r.limit === 'max' ? 'not more' : 'not less';
    const deal = main && main.type !== 'quote' ? main : docs.find((d) => d.type === 'purchase_request') ?? main;
    if (deal && r.only && otherDeal(r, deal) && !docs.some((d) => d.type !== 'policy' && d.facts.some((x) => x.type === r.f.type && x.role === r.what && !x.limit))) {
      findings.push({ key: `policy:${r.what}`, kind: 'policy', status: S.unchecked, title: `The rule about the ${NAME[r.what] ?? PERIOD[r.what] ?? r.what} is for "${r.only}"`, detail: `The ${titleOf(deal)} does not say that it is such a deal, so the rule was not compared.`, evidence: [P], data: { rule: r.what } });
      continue;
    }
    if (r.what in PERIOD) {
      // A request for approval gives the terms before there is a contract.
      const ask = docs.find((d) => d.type === 'purchase_request');
      const has = (d) => d.facts.some((x) => x.type === 'duration' && x.role === r.what && x.unit in DAYS && !x.soft);
      const host = main && main.type !== 'quote' ? main : ask && has(ask) ? ask : main ?? ask;
      if (!host) continue;
      const fs = host.facts.filter((x) => x.type === 'duration' && x.role === r.what && x.unit in DAYS && !x.soft);
      const want = `${r.value} ${r.unit}${r.value === 1 ? '' : 's'}`;
      const key = `policy:${r.what}`;
      if (!fs.length && !main) continue;
      if (!fs.length) {
        const need = r.limit === 'min' && r.what === 'warranty';
        findings.push({ key, kind: 'policy', status: S.missing, title: need ? `The policy asks for a ${PERIOD[r.what]} of at least ${want}. None was found in the ${titleOf(host)}` : `No ${PERIOD[r.what]} was found in the ${titleOf(host)}`, detail: need ? '' : `The policy allows ${word} than ${want}.`, evidence: [P], needed: need, data: { rule: r.what } });
        continue;
      }
      const bad = fs.find((f) => (r.limit === 'max' ? days(f) > r.value * DAYS[r.unit] : days(f) < r.value * DAYS[r.unit]));
      const f = bad ?? fs[0];
      const near = f.unit !== r.unit && Math.abs(days(f) / (r.value * DAYS[r.unit]) - 1) < 0.03; // 1 month and 30 days, 12 months and 1 year
      const ok2 = bad && !near ? allowedBy(docs, policy, host, r, f.value) : null;
      if (ok2) findings.push({ key, kind: 'policy', status: S.explained, title: `The ${PERIOD[r.what]} is ${sayTerm(f)}, the policy allows ${word} than ${f.unit === r.unit ? r.value : want}. "${ok2.doc.file}" allows it`, detail: 'Look at the person who signed this paper.', explainedBy: [ok2.doc.file], evidence: [ev(host, f, { value: f.value }), ok2.ev, P], data: { rule: r.what, a: f.value, limit: r.value, period: true } });
      else if (bad && !near) findings.push({ key, kind: 'policy', status: S.disagrees, title: `The ${PERIOD[r.what]} is ${sayTerm(f)}, the policy allows ${word} than ${f.unit === r.unit ? r.value : want}`, detail: '', evidence: [ev(host, f, { value: f.value }), P], data: { rule: r.what, a: f.value, limit: r.value, period: true } });
      else findings.push({ key, kind: 'policy', status: S.agrees, title: `The ${PERIOD[r.what]} of ${sayTerm(f)} fits the policy`, detail: '', evidence: [ev(host, f, { value: f.value }), P], data: { rule: r.what, a: f.value, limit: r.value } });
      continue;
    }
    // A request can ask for another advance than the offer gives: the request is the paper that somebody approves.
    const asks = docs.find((d) => d.type === 'purchase_request' && d.facts.some((x) => x.type === 'percent' && x.role === r.what && !x.limit));
    const host = main?.type === 'quote' && asks ? asks : main;
    const name = NAME[r.what] ?? r.what;
    const key = `policy:${r.what}`;
    const advance = r.what === 'prepayment' && host;
    const groups = advance ? advances(host, 'percent') : (host?.facts ?? []).filter((x) => x.type === 'percent' && x.role === r.what && !x.limit).map((x) => ({ facts: [x], value: x.value }));
    if (!groups.length) {
      // "The Buyer pays an advance of AED 20,000": the share is calculated.
      const sums = advance ? advances(host, 'money') : [];
      if (sums.length && total) {
        const T = totalsOf(from).map((t) => t.value);
        const share = (v) => round2((v / total.value) * 100);
        const top = sums.sort((a, b) => b.value - a.value)[0];
        const bad = r.limit === 'max' ? Math.min(...T.map((t) => (top.value / t) * 100)) > r.value + 0.01 : share(top.value) < r.value;
        const base = { key, kind: 'policy', calc: `${top.facts.map((x) => x.value.toLocaleString('en-US')).join(' + ')}${top.facts.length > 1 ? ` = ${top.value.toLocaleString('en-US')}` : ''}; ${top.value.toLocaleString('en-US')} / ${total.value.toLocaleString('en-US')} = ${sayPct(share(top.value))}`, evidence: [...top.facts.map((x) => ev(host, x, { value: x.value })), ev(at, total, { value: total.value }), P].slice(0, 5), data: { rule: r.what, doc: host.file, policy: policy.file, a: share(top.value), limit: r.value, supplier, where, facts: [], many: top.facts.length > 1, amount: top.value, currency: total.currency ?? null, total: total.value } };
        push(findings, rules, r, base, bad, `The ${name} is ${sayMoney(top.value, total.currency)}, which is ${sayPct(share(top.value))} of the price`, name, word);
      } else if (sums.length) findings.push({ key, kind: 'policy', status: S.unchecked, title: `The ${name} was not compared with the policy limit of ${sayPct(r.value)}`, detail: 'The contract gives an amount, and no total was found to calculate the share.', evidence: [ev(host, sums[0].facts[0]), P], data: { rule: r.what } });
      else if (advance) {
        const g = host.passages.find((x) => ADVANCE.test(low(x.text)) && !/\bno (?:advance|deposit|prepayment)|without (?:any )?advance|لا (?:تدفع|يدفع)|بدون دفعه/.test(low(x.text)));
        findings.push(g ? { key, kind: 'policy', status: S.unchecked, title: `The ${name} in the ${titleOf(host)} was not read as a number`, detail: `The policy limit is ${sayPct(r.value)}. Compare it yourself.`, evidence: [evidence(host, g.id), P], data: { rule: r.what } }
          : { key, kind: 'policy', status: S.missing, title: `No ${name} was found in the ${titleOf(host)}`, detail: `The policy limit is ${sayPct(r.value)}.`, evidence: [P], needed: false, data: { rule: r.what } });
      } else if (r.limit === 'min' && host) findings.push({ key, kind: 'policy', status: S.missing, title: `The policy asks for a ${name} of at least ${sayPct(r.value)}. None was found in the ${titleOf(host)}`, detail: '', evidence: [P], needed: true, data: { rule: r.what } });
      else if (host) findings.push({ key, kind: 'policy', status: S.missing, title: `No ${name} was found in the ${titleOf(host)}`, detail: `The policy limit is ${sayPct(r.value)}.`, evidence: [P], needed: false, data: { rule: r.what } });
      continue;
    }
    const top = groups.sort((a, b) => (r.limit === 'max' ? b.value - a.value : a.value - b.value))[0];
    const bad = r.limit === 'max' ? top.value > r.value + 0.001 : top.value < r.value - 0.001;
    const points = (x) => `${round2(x)} ${round2(x) === 1 ? 'point' : 'points'}`; // the difference of two percents
    const many = top.facts.length > 1;
    const sum = many ? `${top.facts.map((x) => sayPct(x.value)).join(' + ')} = ${sayPct(top.value)}; ` : '';
    const all = host.facts.filter((x) => x.type === 'percent' && x.role === r.what && !x.limit && x.value === top.value);
    const base = {
      key, kind: 'policy', evidence: [...top.facts.map((x) => ev(host, x, { value: x.value })), P], calc: sum + (r.limit === 'max' ? `${sayPct(top.value)} - ${sayPct(r.value)} = ${points(top.value - r.value)} above the limit` : `${sayPct(r.value)} - ${sayPct(top.value)} = ${points(r.value - top.value)} below the limit`),
      data: { rule: r.what, doc: host.file, policy: policy.file, a: top.value, limit: r.value, supplier, where, many, facts: many ? [] : all.map((x) => ({ at: x.at, s: x.s, e: x.e, core: x.core, value: x.value, form: x.form, fig: x.fig, twin: x.twin, lang: x.lang, fraction: x.fraction })), currency: total?.currency ?? null, total: total?.value ?? null },
    };
    if (!bad) base.calc = many ? sum.replace(/; $/, '') : null;
    push(findings, rules, r, base, bad, many ? `The ${name}s add up to ${sayPct(top.value)}` : `The ${name} is ${sayPct(top.value)}`, name, word, bad ? allowedBy(docs, policy, host, r, top.value) : null);
  }
  const ap = R.filter((r) => r.what === 'approval');
  const other = ap.length && total?.currency && limitCur(ap[0]) && limitCur(ap[0]) !== total.currency ? limitCur(ap[0]) : null;
  if (other) findings.push({ key: 'policy:approval', kind: 'policy', status: S.unchecked, title: 'Who must approve the purchase was not checked', detail: `The limits are in ${other}, the price is in ${total.currency}.`, evidence: [ev(policy, ap[0].range), ev(at, total, { value: total.value })], data: { rule: 'approval' } });
  else if (ap.length && !total) findings.push({ key: 'policy:approval', kind: 'policy', status: S.unchecked, title: 'Who must approve the purchase was not checked', detail: 'The policy has limits for approval, and no total was found in the folder.', evidence: [ev(policy, ap[0].f)], data: { rule: 'approval' } });
  if (ap.length && total && !other) {
    // AED 75,000 is inside "up to AED 75,000" and not inside "below AED 75,000". The lowest line that holds the price counts.
    let r = ap.filter((x) => total.value >= x.min && (x.strict ? total.value < x.max : total.value <= x.max)).sort((a, b) => a.max - b.max || a.min - b.min)[0];
    // The person and the limit often stand in one sentence: it is quoted once.
    const P = (x) => [...(x.f.at === x.range.at ? [] : [ev(policy, x.f)]), ev(policy, x.range), ev(at, total, { value: total.value })];
    if (r) {
      const names = [...new Set(ap.filter((x) => x.min === r.min && x.max === r.max).map((x) => x.who))]; // the same line in two languages
      const say = sayMoney(total.value, total.currency);
      const all = titledPeople(docs);
      const as = (people, who, sure = 'yes') => { const k = titleKey(who); return people.find((x) => sameTitle(k, x.key) === sure)?.ev ?? null; };
      // The person in the line for the approval counts first, then everybody with a title.
      let [own, over, less, maybe] = [null, null, null, null];
      for (const people of [all.filter((x) => x.approves), all]) {
        if (own || over || less || !people.length && people !== all) continue;
        const one = (n) => as(people, n) ?? (people === all ? findWho(docs, n) : null);
        own = names.flatMap(titlesIn).map((p) => { const at = p.map(one); return at.every(Boolean) && at; }).find(Boolean) ?? null;
        // A person with a higher limit may sign too.
        over = own ? null : ap.filter((x) => x.max > r.max || (x.open && x !== r && x.min > r.min)).map((x) => ({ x, at: as(people, x.who) })).find((q) => q.at) ?? null;
        // Another person of the list is named, whose limit is lower.
        less = own || over ? null : ap.filter((x) => x.max < total.value).map((x) => ({ x, at: as(people, x.who) ?? (people === all ? findWho(docs, x.who) : null) })).filter((q) => q.at).sort((a, b) => b.x.max - a.x.max)[0] ?? null;
        maybe ??= own || over || less ? null : names.map((n) => as(people, n, 'maybe')).find(Boolean) ?? null;
      }
      // Two people sign together, and one of them is named.
      const pair = names.flatMap(titlesIn).find((p) => p.length > 1);
      if (pair && !/[\u0600-\u06ff]/.test(r.who)) r = { ...r, who: pair.join(' and the ') };
      const gone = pair?.filter((n) => !as(all, n) && !findWho(docs, n)) ?? [];
      const there = pair && gone.length && gone.length < pair.length ? pair.filter((n) => !gone.includes(n)) : [];
      const base = { key: 'policy:approval', kind: 'policy', data: { rule: 'approval', who: r.who } };
      if (own) findings.push({ ...base, status: S.agrees, title: `${say} needs the ${r.who}, and the ${r.who} ${own.length > 1 ? 'are' : 'is'} named`, detail: '', evidence: [...own.filter((e, i) => own.findIndex((y) => y.file === e.file && y.at === e.at && y.s === e.s) === i), ...P(r)].slice(0, 5) });
      else if (over) findings.push({ ...base, status: S.agrees, title: `${say} needs the ${r.who}. The ${over.x.who} is named and may approve more`, detail: '', evidence: [over.at, ev(policy, over.x.range), ...P(r)].slice(0, 5) });
      else if (less) findings.push({ ...base, status: S.disagrees, title: `${say} is above the limit of the ${less.x.who}, ${sayMoney(less.x.max, total.currency)}. The ${r.who} must approve it`, detail: `The ${there.length ? gone.join(' and the ') : r.who} was not found in the folder.`, evidence: [less.at, ev(policy, less.x.range), ...P(r)].slice(0, 5) });
      else if (maybe) findings.push({ ...base, status: S.look, soft: true, title: `${say} needs the ${r.who}. The paper names "${maybe.quote.trim()}"`, detail: 'It can be the same post with another name.', evidence: [maybe, ...P(r)] });
      else if (there.length) findings.push({ ...base, status: S.missing, title: `${say} needs the ${r.who}. The ${gone.join(' and the ')} was not found in the folder`, detail: 'The policy names them together for this amount.', evidence: [...there.map((n) => as(all, n) ?? findWho(docs, n)), ...P(r)], needed: true });
      // "The managing director signs a lease above AED 200,000": before the signature nobody has signed. The lines for the signature are empty, so this is a word to the person who signs.
      else if (r.signs && main && !all.length && ['contract', 'order', 'purchase_order'].includes(main.type) && main.passages.some((g) => /_{4,}|\.{6,}|…{2,}/.test(g.text))) findings.push({ ...base, status: S.look, soft: true, title: `By the policy the ${r.who} signs this contract of ${say}`, detail: 'The folder does not say who will sign.', evidence: P(r) });
      else findings.push({ ...base, status: S.missing, title: `${say} needs the approval of the ${r.who}. It was not found in the folder`, detail: 'The policy names this person for this amount.', evidence: P(r), needed: true });
    } else if (!ap.every((x) => x.max < total.value)) {
      const near = ap.slice().sort((a, b) => Math.min(Math.abs(a.min - total.value), Math.abs(a.max - total.value)) - Math.min(Math.abs(b.min - total.value), Math.abs(b.max - total.value)))[0];
      findings.push({ key: 'policy:approval', kind: 'policy', status: S.unchecked, title: 'Who must approve the purchase was not checked', detail: `No limit of the policy that the agent could read holds ${sayMoney(total.value, total.currency)}.`, evidence: P(near), data: { rule: 'approval' } });
    } else {
      const top = ap.slice().sort((a, b) => b.max - a.max)[0];
      findings.push({ key: 'policy:approval', kind: 'policy', status: S.disagrees, title: `${sayMoney(total.value, total.currency)} is above every approval limit of the policy`, detail: `The highest limit is ${sayMoney(top.max, total.currency)}, for the ${top.who}.`, evidence: P(top), data: { rule: 'approval', who: top.who } });
    }
  }
  const bad = findings.filter((f) => ![S.agrees, S.explained].includes(f.status));
  const n = findings.length;
  findings.push(...rest);
  const tail = rest.length ? ` ${rest[0].title}.` : '';
  return { result: (bad.length ? bad.map((f) => f.title).join('; ') + '.' : n ? `${plural(n, 'rule')} of the policy ${n === 1 ? 'was' : 'were'} checked. The folder fits ${n === 1 ? 'it' : 'them'}.` : 'The rules of the policy do not apply to this folder.') + tail, findings, none: !findings.length };
}

// The paper with the price of this deal
function priceIn(docs, main, net) {
  if (main && net(main)) return main;
  const c = docs.filter((d) => d !== main && ['purchase_request', 'quote', 'price_schedule', 'purchase_order', 'invoice'].includes(d.type) && net(d) && (!main || d.type !== 'quote' || sameSupplier(main, d)));
  const own = c.find((d) => d.type !== 'quote');
  if (own || c.length < 2 || !main) return own ?? c[0] ?? null;
  // The request names several suppliers. The offer is the one whose price the text of the request names.
  const said = c.filter((d) => main.facts.some((f) => f.type === 'money' && !f.inGrid && totalsOf(d).some((t) => Math.abs(t.value - f.value) < 0.011)));
  return said.length === 1 ? said[0] : new Set(c.map((d) => net(d).value)).size === 1 ? c[0] : null;
}
const EQUALS = /equivalent|equal to|equals|\bi\.?e\.?\b|that is|approximately|about|converted|=|≈|يعادل|اي(?![\p{L}])|يساوي|تقريبا/u;
function equivalent(docs, total, currency) {
  for (const doc of docs) if (doc.type !== 'policy') for (const g of doc.passages) for (const [a, b] of spans(g.text)) {
    const f = doc.facts.filter((x) => x.type === 'money' && x.at === g.id && x.s >= a && x.e <= b);
    const [x, y] = [f.find((z) => z.currency === total.currency && Math.abs(z.value - total.value) < 0.011), f.find((z) => z.currency === currency && z.form !== 'words')];
    if (x && y && EQUALS.test(low(g.text.slice(a, b)))) return { ...total, doc, value: y.value, currency, at: g.id, s: y.s, e: y.e };
  }
  return null;
}

const SINGLE = /single[- ]source|(?:sole|exclusive)[- ](?:source|supplier|agent|dealer|distributor)|(?:وكيل|موزع|مورد)\S* (?:ال)?(?:وحيد|حصري)|(?:only|just) one supplier|one supplier only|only supplier|المورد الوحيد|مورد وحيد|مصدر وحيد|مورد واحد فقط/;
const WHY = /because|reason|\bonly\b|exclusive|cannot|would have to|\bno other\b|\bnobody else\b|لان|بسبب|السبب|حصري|الوحيد|وحده/;
const ORG = /(?<![\p{L}])(?:llc|fze|fzco|fzc|ltd|limited|inc|company|est|gmbh|شركه|موسسه)(?![\p{L}])|l\.l\.c|ذ\.\s?م\.\s?م|م\.\s?م\.\s?ح/u;
const BIDDER = /^(?:supplier|bidder|vendor|company|contractor|consultant|firm|agency|provider|seller|offer(?: from)?|name of (?:the )?(?:supplier|bidder|company|contractor|firm)|المورد|الشركه|المقاول|المكتب|مقدم العرض|مقدم الخدمه|اسم (?:المورد|الشركه|المقاول))s?$/;
// A table with one line or one column for each offer: { count, at }
function offersListed(doc) {
  if (['quote', 'invoice', 'delivery_note', 'contract'].includes(doc.type)) return null;
  const firms = firmPrices(doc);
  if (firms.length >= 2) return { count: firms.length, at: firms[0].at };
  for (const t of doc.tables) {
    const cell = (r, c) => (t.rows[r]?.[c] ? passageOf(doc, t.rows[r][c]) : null);
    const num = (r, c) => { const g = cell(r, c); return !!g && findValues(g.text, { cell: true }).some((v) => ['money', 'number'].includes(v.type) && v.value >= 10); };
    const wide = Math.max(...t.rows.map((x) => x.length));
    for (let r = 0; r < Math.min(3, t.rows.length); r++) {
      const cols = [...Array(wide).keys()].filter((c) => cell(r, c) && ORG.test(low(cell(r, c).text)) && t.rows.some((_, k) => k > r && num(k, c)));
      if (cols.length >= 2) return { count: cols.length, at: cell(r, cols[0]).id };
    }
    for (let c = 0; c < wide; c++) {
      const head = t.rows.findIndex((_, r) => cell(r, c) && BIDDER.test(fold(cell(r, c).text)));
      const rows = t.rows.map((_, r) => r).filter((r) => r > head && cell(r, c) && (head >= 0 ? /\p{L}{2}/u.test(cell(r, c).text) : ORG.test(low(cell(r, c).text))) && [...Array(wide).keys()].some((k) => k !== c && num(r, k)));
      const names = new Set(rows.map((r) => fold(cell(r, c).text)));
      if (names.size >= 2) return { count: names.size, at: cell(rows[0], c).id };
    }
  }
  return null;
}
// "Quotes received | 2 (Orla, Brightwood)", "We received two quotes": how many offers a request or a memo has.
const GOT_LABEL = /^(?:(?:number|no\.?) of )?(?:written )?(?:quotes?|quotations?|offers?|bids?)(?: (?:received|obtained|collected|compared|attached|taken))?\s*:?$|^(?:عدد )?(?:ال)?عروض(?: (?:ال)?(?:اسعار|سعر))?(?: (?:ال)?(?:مستلمه|وارده|مرفقه|مقدمه))?\s*:?$/;
const GOT = /\b(?:received|obtained|collected|got|compared|have|attached)\b|استلم|تسلم|وصل|حصل|ورد|قارن/;
function offersTold(doc) {
  if (['quote', 'invoice', 'delivery_note', 'policy', 'contract'].includes(doc.type)) return null;
  for (const t of doc.tables) for (const row of t.rows) for (let c = 0; c + 1 < row.length; c++) {
    const [a, b] = [row[c], row[c + 1]].map((id) => (id ? passageOf(doc, id) : null));
    if (!a || !b || !GOT_LABEL.test(low(a.text).trim())) continue;
    const v = findValues(b.text, { cell: true }).find((x) => ['number', 'count'].includes(x.type) && Number.isInteger(x.value) && x.value >= 1 && x.value <= 10 && x.s < 3);
    if (v) return { value: v.value, at: b.id, s: v.s, e: v.e };
  }
  for (const g of doc.passages) if (!g.table) for (const [a, b] of spans(g.text)) {
    const t = low(g.text.slice(a, b));
    if (!GOT.test(t) || /\b(?:must|needs?|required|should|policy|rule)\b|يجب|(?:ال)?سياسه|لائحه/.test(t)) continue;
    const n = offersSaid(g.text.slice(a, b));
    if (n) return { value: n.value, at: g.id, s: a + n.s, e: a + n.e };
  }
  return null;
}
// "the cheapest of three offers"
function countSaid(doc) {
  if (['quote', 'invoice', 'delivery_note'].includes(doc.type)) return null;
  for (const g of doc.passages) for (const [a, b] of spans(g.text)) { const n = offersSaid(g.text.slice(a, b)); if (n && n.value >= 2) return { value: n.value, at: g.id, s: a + n.s, e: a + n.e }; }
  return null;
}

// A table of limits without the usual headings: one column has titles of people, another one has amounts.
const FROM = /^(?:from|min(?:imum)?|above|over|more than|من|الحد الادني|اكثر من)\b|^(?:من|الحد الادني|اكثر من)/;
const TO = /^(?:to|max(?:imum)?|up to|until|الي|حتي|الحد الاعلي|الحد الاقصي)/;
function limitTable(p, t) {
  if (p.sections.some((s) => s.table === t.id && s.kind === 'people') || t.rows.length < 3) return null;
  const text = (r, c) => (t.rows[r]?.[c] ? passageOf(p, t.rows[r][c]).text.trim() : '');
  const wide = Math.max(...t.rows.map((x) => x.length));
  const cols = [...Array(wide).keys()];
  const share = (c, test) => { const v = t.rows.map((_, r) => text(r, c)).slice(1).filter(Boolean); return v.length >= 2 ? v.filter(test).length / v.length : 0; };
  const isTitle = (x) => x.length < 80 && !/\d/.test(normal(x).n) && titleKey(x).rank.size > 0;
  const isSum = (x) => findValues(x, { cell: true }).some((v) => v.type === 'money' || (v.type === 'number' && v.value >= 100)) || (x.length < 60 && NO_END.test(low(x)));
  const who = cols.map((c) => [c, share(c, isTitle)]).filter(([, k]) => k >= 0.6).sort((a, b) => b[1] - a[1])[0]?.[0];
  if (who === undefined) return null;
  const sums = cols.filter((c) => c !== who && share(c, isSum) >= 0.6);
  if (!sums.length || sums.length > 2) return null;
  const head = isTitle(text(0, who)) && sums.some((c) => isSum(text(0, c))) ? -1 : 0;
  const [from, to] = [sums.find((c) => FROM.test(low(text(0, c)))), sums.find((c) => TO.test(low(text(0, c))))];
  if (sums.length === 2 && (from === undefined || to === undefined)) return null;
  return { kind: 'rules', table: t.id, head, at: { approver: who }, ...(sums.length === 2 ? { from, to } : { from: -1, to: -1 }) };
}

// "The director may allow a higher advance", "unless the board agrees": the policy itself lets a person decide otherwise.
const LETS = /\bmay (?:allow|approve|accept|agree|decide|permit|authori[sz]e|make)\b|\bcan (?:allow|approve|accept|agree|decide|permit)\b|\bexcept(?:ions?|ional\w*)?\b|\bunless\b|without (?:the |a )?(?:written )?(?:approval|consent|decision)|يجوز ل\S+(?: \S+){0,4} (?:ان )?(?:يسمح|تسمح|يوافق|توافق|يعتمد|تعتمد|يقرر|تقرر|الموافقه|السماح|تجاوز)|استثناء|الا (?:ب|اذا)|ما لم/;
const ALLOWS = /\b(?:allow\w*|approv\w*|agree\w*|accept\w*|permit\w*|authori[sz]e\w*|decid\w*|grant\w*|exception\w*|resolved?)\b|(?:^|\s)و?(?:[اينت]?سمح\S*|[اينت]?وافق\S*|موافق\S*|[اينت]?عتمد\S*|اعتماد|قرر\S*|[اينت]قرر|اجاز\S*|[اينت]جيز|استثنا\S*)(?!\p{L})/u;
const REFUSES = /\b(?:not|never|cannot|refus\w*|reject\w*|declin\w*|den(?:y|ies|ied))\b|n't\b|(?:^|\s)(?:لا|لم|لن|ليس|رفض\S*|[ينت]رفض)(?!\p{L})/u;
// A decision, a letter or minutes in the folder that allow this value for this deal
function allowedBy(docs, policy, main, r, value) {
  if (!main) return null;
  const lets = policy.passages.some((g) => spans(g.text).some(([a, b]) => LETS.test(low(g.text.slice(a, b)))));
  const own = main.number?.code ? fold(main.number.code) : null;
  const names = main.parties.map((p) => fold(p.name ?? '').replace(/\b(?:llc|fze|ltd|limited|inc|company|co|est)\b|شركه|موسسه|ذ م م/g, ' ').replace(/\s+/g, ' ').trim()).filter((n) => n.length > 3);
  for (const d of docs) {
    if (d === policy || d === main || ['policy', 'quote', 'invoice', 'contract', 'price_schedule', 'delivery_note'].includes(d.type)) continue;
    const text = ` ${fold(d.passages.map((g) => g.text).join('\n'))} `;
    if (d.refs.some((x) => ['contract', 'order'].includes(x.type) && own && fold(x.code) !== own) && !(own && text.includes(` ${own} `))) continue;
    if (!(own && text.includes(` ${own} `)) && !names.some((n) => text.includes(` ${n} `))) continue;
    for (const f of d.facts) {
      if (f.type !== r.f.type || f.inGrid || (f.type === 'duration' && f.unit !== r.unit)) continue;
      const fits = same2(f.value, value) || (f.limit === (r.limit === 'max' ? 'max' : 'min') && (r.limit === 'max' ? f.value > value : f.value < value));
      if (!fits) continue;
      const g = passageOf(d, f.at);
      const [a, b] = lineSpan(g.text, f.s);
      const t = low(g.text.slice(a, b));
      if (!ALLOWS.test(t) || REFUSES.test(t) || !(f.role === r.what || (r.what === 'prepayment' && ADVANCE.test(t)))) continue;
      if (!lets && !/policy|rule|exception|limit|سياسه|قاعده|قواعد|استثناء|حد/.test(low(d.passages.map((x) => x.text).join('\n')))) continue;
      return { doc: d, ev: evidence(d, f.at, f.s, f.e, { value: f.value }) };
    }
  }
  return null;
}
const same2 = (x, y) => Math.abs(x - y) < 0.001;

function push(findings, rules, r, base, bad, lead, name, word, allowed = null) {
  if (!bad) { findings.push({ ...base, status: STATUS.agrees, title: base.data.many || base.data.amount ? `${lead}, inside the policy limit of ${sayPct(r.value)}` : `The ${name} of ${sayPct(base.data.a)} is inside the policy limit of ${sayPct(r.value)}` }); return; }
  const ex = rules.find((x) => exceptionFits(x, base.data));
  if (!ex && allowed) findings.push({ ...base, status: STATUS.explained, title: `${lead}, ${r.limit === 'max' ? 'above' : 'below'} the policy limit of ${sayPct(r.value)}. "${allowed.doc.file}" allows it`, detail: 'Look at the person who signed this paper.', explainedBy: [allowed.doc.file], evidence: [base.evidence[0], allowed.ev, ...base.evidence.slice(1)] });
  else if (ex) findings.push({ ...base, status: STATUS.explained, title: `${lead}, ${r.limit === 'max' ? 'above' : 'below'} the policy limit of ${sayPct(r.value)}. You approved this exception`, detail: `Your rule: ${ex.text}`, rule: ex.id });
  else findings.push({ ...base, status: STATUS.disagrees, title: `${lead}, the policy allows ${word} than ${sayPct(r.value)}`, detail: 'The contract is outside the purchase policy.' });
}

// An exception belongs to one supplier. Without a known supplier it belongs to one document.
export function exceptionFits(rule, d) {
  if (rule.kind !== 'policy-exception' || rule.data.rule !== d.rule || rule.data.value !== d.a) return false;
  if (rule.data.supplier) return rule.data.supplier === d.supplier;
  return !!rule.data.where && rule.data.where === d.where;
}

function findWho(docs, who) {
  const want = fold(who);
  for (const d of docs) {
    if (d.type === 'policy') continue;
    for (const g of d.passages) if (` ${fold(g.text)} `.includes(` ${want} `)) { const i = low(g.text).indexOf(low(who)); return evidence(d, g.id, Math.max(0, i), i >= 0 ? i + who.length : null); }
  }
  return null;
}
