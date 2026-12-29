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
const SOME = /allerg|\bdiets?\b|dietary|vegetarian|vegan|gluten|halal|kosher|please avoid|does not eat|food (?:wish|need|request)|special (?:meals?|needs|requests?)|medic(?:al|ine)|health notes?|asthma|first[- ]?aid|\bdrivers?\b|driving|licen[cs]e holders|wheelchair|swimm|non-?swimmers|\bvisas? (?:needed|required)|who needs|needs? (?:a|an) |reserves?\b|stand-?by|waiting list|absent|not (?:coming|going)|حساسيه|نباتي|حميه|سايق|اسعاف|طبي|ادويه|احتياط|تاشيره مطلوبه|يحتاج|غايب|غياب/;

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
