// Lists of people: which list holds everybody, and which one names only a few of them (allergies, drivers, who eats no meat).

import { fold, low } from './normal.js';
import { passageOf } from './read.js';
import { compareNames, titledSame } from './names.js';

// The words over a list: the name of the sheet, the lines above the table, the headings of the columns
export function titleOfList(doc, l) {
  const t = l.table ? doc.tables.find((x) => x.id === l.table) : null;
  if (!t) { const i = doc.passages.findIndex((g) => g.id === l.rows[0]?.at); return doc.passages.slice(Math.max(0, i - 1), Math.max(0, i)).filter((g) => !g.table && g.text.length < 140).map((g) => g.text).join(' / '); }
  const first = t.rows.flat().find(Boolean);
  const i = doc.passages.findIndex((g) => g.id === first);
  const above = [];
  for (let k = i - 1; k >= 0 && above.length < 2; k--) { const g = doc.passages[k]; if (g.table || g.part !== 'body') break; if (g.text.trim()) { if (g.text.length > 140) break; above.unshift(g.text.trim()); } }
  const sheet = t.sheet && !/^(?:sheet|лист|ورقه?|table)\s*\d*$/i.test(t.sheet) ? t.sheet : '';
  return [sheet, ...above].filter(Boolean).join(' / ');
}
const headsOfList = (doc, l) => { const t = l.table ? doc.tables.find((x) => x.id === l.table) : null; const s = t && doc.sections.find((x) => x.table === t.id && x.kind === 'people'); return s && s.head >= 0 ? t.rows[s.head].map((id) => (id ? passageOf(doc, id).text : '')).join(' / ') : ''; };

// Lists that are made for some of the people only
export const SOME = /allerg|\bdiets?\b|dietary|vegetarian|vegan|gluten|halal|kosher|please avoid|does not eat|food (?:wish|need|request)|special (?:meals?|needs|requests?)|medic(?:al|ine)|health notes?|asthma|first[- ]?aid|\bdrivers?\b|driving|licen[cs]e holders|wheelchair|swimm|non-?swimmers|\bvisas? (?:needed|required)|who needs|needs? (?:a|an) |reserves?\b|stand-?by|waiting list|absent|not (?:coming|going)|حساسيه|نباتي|حميه|سايق|اسعاف|طبي|ادويه|احتياط|تاشيره مطلوبه|يحتاج|غايب|غياب/;

// Who has an allergy or eats no meat is one of the people of the list. A driver or a replacement can come from somewhere else.
const INSIDE = /allerg|\bdiets?\b|dietary|vegetarian|vegan|gluten|halal|kosher|please avoid|does not eat|food (?:wish|need|request)|special (?:meals?|needs)|asthma|wheelchair|non-?swimmers|حساسيه|نباتي|حميه|نظام غذايي/;
export const isInside = (x) => INSIDE.test(low(`${x.title} / ${headsOfList(x.d, x.l)}`));
export const matches = (a, b) => ['same', 'order', 'spelling', 'shorter'].includes(compareNames(a.name, b.name)) || !!(a.id && a.id === b.id) || titledSame(a.name, b.name);

// [{ d, l, title, rows, live, part }]: part is the list with everybody, when this one names a few of its people.
export function listsOf(docs) {
  const all = docs.flatMap((d) => d.list.map((l) => ({ d, l, title: titleOfList(d, l), rows: l.rows.filter((r) => !r.cancelled), part: null })));
  for (const x of all) {
    const some = SOME.test(low(`${x.title} / ${headsOfList(x.d, x.l)}`));
    for (const y of all) {
      if (x === y || y.rows.length <= x.rows.length || SOME.test(low(y.title))) continue;
      const full = y.l.rows;
      const hit = x.rows.filter((r) => full.some((q) => matches(r, q))).length;
      // A few names of a long list, or a list for some of them. A list that has nearly everybody must have everybody.
      if (hit < x.rows.length * (some ? 0.5 : 0.6) || !hit || !(some || x.rows.length <= y.rows.length * 0.6)) continue;
      if (!x.part || x.part.rows.length < y.rows.length) x.part = y;
    }
    // "Allergies" with a name that stands nowhere else is still not the list of everybody.
    if (!x.part && some) { const y = all.filter((q) => q !== x && q.d === x.d && q.rows.length > x.rows.length && !SOME.test(low(q.title))).sort((p, q) => q.rows.length - p.rows.length)[0]; if (y) x.part = y; }
  }
  return all;
}

// "26 pupils": the list under the heading "Pupils"
const KINDS = [/^(?:pupil|student|scholar|graduate|child|children|learner)s?$|^(?:ال)?(?:طالب|طلاب|طلبه|طالبات|تلميذ|تلاميذ)$/, /^(?:staff|teacher|employee|worker|leader|supervisor|chaperone?|escort|adult)s?$|^(?:ال)?(?:موظف|موظفين|موظفون|معلم|معلمين|معلمات|مشرف|مشرفين|مشرفون|مرافق|مرافقين|مرافقون|عامل|عمال)$/, /^(?:guest|visitor|invitee)s?$|^(?:ال)?(?:ضيف|ضيوف|ضيفا|مدعو|مدعوين|زاير|زوار)$/, /^(?:driver)s?$|^(?:ال)?(?:سايق|سايقين|سايقون)$/, /^(?:player|athlete)s?$|^(?:ال)?(?:لاعب|لاعبين|لاعبون)$/];
export const groupWord = (w) => { const f = fold(w ?? '').split(' ').filter(Boolean); for (const x of f) { const i = KINDS.findIndex((re) => re.test(x)); if (i >= 0) return i; } return -1; };
export const groupsIn = (text) => new Set(fold(text ?? '').split(' ').map((w) => KINDS.findIndex((re) => re.test(w))).filter((i) => i >= 0));

// "14 guests ... Three guests get a vegetarian menu", "of whom 3 need a parking place": a number inside the group, not the size of the group.
const PART_AFTER = /^\s*of (?:the|them|whom|these|our)\b|^\s*(?:of (?:the |them|whom|these|our )\S*(?: \p{L}+)?\s+)?(?:(?:will |can |must )?(?:gets?|needs?|wants?|eats?|drinks?|require|requires|prefers?|uses?|brings?|cannot|sleep|stays? (?:at|in)|comes? (?:by|with|from|alone|later))|ask(?:ed|s)? for|(?:have|has) (?:an?|no|the|to|ordered|chosen|asked)|do(?:es)? not|will not|is (?!planned|expected)|are (?:vegetarians?|vegans?|allergic|not|under|children|women|men|new|from))\b|^\s*(?:من(?:هم| ال\p{L}+)\s+)?(?:نباتي\p{L}*|(?:ي|ت)حتاج\p{L}*|لا (?:ي|ت)\p{L}+|لدي\p{L}+|(?:ي|ت)عاني\p{L}*)/u;
const PART_BEFORE = /\b(?:of (?:them|whom|these|the \p{L}+)|among them|including|incl\.?|thereof)\s*[,:]?\s*$|(?:^|\s)(?:منهم|بينهم|منها|(?:و|ف)?(?:ي|ت)حتاج)\s*$/u;
export function markPartsOfGroup(facts, textOf, sentence) {
  const L = facts.filter((f) => f.role === 'headcount' && f.value > 0 && (!f.limit || f.group) && !f.inGrid);
  const top = Math.max(0, ...L.filter((f) => f.strong || f.group).map((f) => f.value));
  for (const f of L) {
    if (f.value >= top) continue;
    const t = textOf(f);
    const [a, b] = sentence(t, f.s, f.e);
    const [before, after] = [low(t.slice(a, f.s)).replace(/^\s*\(?\d{1,2}[.)-]+\s+/, ''), low(t.slice(f.e, b))];
    const some = SOME.test(`${before} ${after}`);
    if (!some && f.value > top * 0.7) continue;
    if (PART_AFTER.test(after) || PART_BEFORE.test(before) || (some && /^[^\d]*$/.test(before + after) && f.value <= top * 0.7)) { f.type = 'part_count'; f.role = 'part_of_group'; f.strong = false; }
  }
}
// "5 guests have the vegetarian menu", and the column "Meal" of the list has the word "Vegetarian" in some rows: the rows are counted.
const EMPTY_WORDS = /^(?:no|not|none|without|with|yes|the|and|or|of|for|a|an|ok|standard|normal|regular|usual|menu|meal|food|guests?|persons?|people|names?|total|بدون|بلا|لا|نعم|عادي|قياسي|وجبه|قايمه)$/;
// "Class | Pupils | Teacher" with 22 pupils in each row: a table of groups. The names in it are not the people that the text counts.
const GROUP_HEAD = /^(?:(?:number|no) of )?(?:pupils?|students?|guests?|children|kids|persons?|people|participants?|employees|workers|staff|passengers?|visitors?|players?|pax|headcount)$|^(?:عدد )?(?:ال)?(?:طلاب|طلبه|تلاميذ|ضيوف|اشخاص|مشاركين|موظفين|عمال|ركاب|زوار|لاعبين)$/;
export function groupTables(d) {
  const out = [];
  for (const l of d.list) {
    const tab = d.tables.find((x) => x.rows.some((r) => l.rows.some((p) => r.includes(p.at))));
    if (!tab || l.rows.length < 2) continue;
    const first = tab.rows.findIndex((r) => l.rows.some((p) => r.includes(p.at)));
    const rows = l.rows.filter((p) => !p.cancelled).map((p) => tab.rows.find((r) => r.includes(p.at))).filter(Boolean);
    const col = (tab.rows[first - 1] ?? []).findIndex((id) => id && GROUP_HEAD.test(fold(passageOf(d, id).text)));
    if (col < 0) continue;
    const cells = rows.map((r) => (r[col] ? passageOf(d, r[col]) : null));
    const v = cells.map((g) => (g && /^\s*\d{1,4}\s*$/.test(g.text) ? Number(g.text) : null));
    const last = tab.rows.slice(tab.rows.indexOf(rows[rows.length - 1]) + 1).find((r) => r[col] && r.some((id) => id && /^(?:grand |sub-?)?total\b|^(?:ال)?(?:مجموع|اجمالي)/.test(low(passageOf(d, id).text).trim())));
    const total = last && /^\s*\d{1,5}\s*$/.test(passageOf(d, last[col]).text) ? { value: Number(passageOf(d, last[col]).text), at: last[col] } : null;
    if (v.every((x) => x !== null) && v.some((x) => x > 1)) out.push({ l, total, head: fold(passageOf(d, tab.rows[first - 1][col]).text), sum: v.reduce((a, b) => a + b, 0), at: cells[cells.length - 1].id });
  }
  return out;
}
export function columnTally(doc, f, d, sentence) {
  const t = passageOf(doc, f.at).text;
  const [, b] = sentence(t, f.s, f.e);
  // up to the next number of people: "5 guests have the vegetarian menu and 2 guests have a menu without nuts"
  const stops = doc.facts.filter((x) => x !== f && x.at === f.at && x.s > f.e && x.s < b && ['part_of_group', 'headcount', 'maybe_people'].includes(x.role)).map((x) => x.s);
  const said = new Set(fold(t.slice(f.e, Math.min(b, ...stops))).split(' '));
  const hits = [];
  for (const l of d.list) {
    const tab = d.tables.find((x) => x.rows.some((r) => l.rows.some((p) => r.includes(p.at))));
    if (!tab) continue;
    const rows = l.rows.filter((p) => !p.cancelled).map((p) => tab.rows.find((r) => r.includes(p.at))).filter(Boolean);
    if (rows.length < 3 || rows.length < f.value) continue;
    for (let c = 0; c < Math.max(...rows.map((r) => r.length)); c++) {
      const cells = rows.map((r) => (r[c] ? passageOf(d, r[c]) : null)).filter((g) => g?.text.trim());
      if (cells.length < 2 || cells.some((g) => /\d/.test(g.text) || g.text.length > 40 || l.rows.some((p) => p.at === g.id))) continue;
      const vals = new Map();
      for (const g of cells) { const k = fold(g.text); vals.set(k, [...(vals.get(k) ?? []), g]); }
      if (vals.size > Math.max(6, cells.length / 3) && cells.length === rows.length) continue;
      const good = [...vals].filter(([k]) => { const w = k.split(' ').filter((x) => x.length > 2 && !EMPTY_WORDS.test(x)); return w.length && w.every((x) => said.has(x) || said.has(`${x}s`) || said.has(x.replace(/s$/, ''))); });
      if (good.length === 1) hits.push({ word: good[0][1][0].text.trim(), n: good[0][1].length, at: good[0][1][good[0][1].length - 1] });
    }
  }
  return hits.length === 1 ? hits[0] : null;
}
// The list for some of the people that a sentence means: "Three guests get a vegetarian menu" and the list with "vegetarian" in it.
export function partList(lists, doc, f, sentence) {
  const t = passageOf(doc, f.at).text;
  const [a, b] = sentence(t, f.s, f.e);
  const root = (w) => w.replace(/(?:ies|ing|ed|es|s)$/, '').slice(0, 7);
  const own = new Set(fold(t.slice(a, b)).split(' ').filter((w) => w.length > 3 && !/^(?:guest|people|person|pupil|student|staff|member|participant|need|gets?|have|with|from|them|whom|ضيوف|ضيف|اشخاص|طلاب|مشارك)/.test(w)).map(root));
  const hit = lists.filter((x) => x.part && x.d !== doc).filter((x) => { const table = x.d.tables.find((y) => y.id === x.l.table); const words = fold(`${x.title} ${(table?.rows ?? []).flat().filter(Boolean).map((id) => passageOf(x.d, id).text).join(' ')}`).split(' ').map(root); return words.some((w) => own.has(w)); });
  return hit.length === 1 ? hit[0] : null;
}
