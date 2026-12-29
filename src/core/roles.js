// Titles of people: "Head of Communications" is the head of a unit, "مديرة المشتريات" is the "Procurement Manager".

import { evidence } from './facts.js';
import { fold, low } from './normal.js';

const RANK = [
  ['deputy', /^(?:deputy|vice|assistant|acting|نايب|مساعد|وكيل)$/], ['board', /^(?:board|council|مجلس)$/], ['committee', /^(?:committee|panel|لجنه)$/], ['chair', /^(?:chair\w*)$/],
  ['chief', /^(?:chief)$/], ['manager', /^(?:manager|mgr)$/], ['director', /^(?:director)$/], ['mudir', /^مدير$/], ['head', /^(?:head|leader|lead|supervisor|رييس|مشرف)$/], ['dean', /^(?:dean|عميد)$/],
  ['president', /^(?:president|rector|chancellor|provost)$/], ['partner', /^(?:partner|principal|owner|founder|شريك)$/], ['secretary', /^(?:secretary|امين)$/], ['treasurer', /^(?:treasurer|controller)$/], ['officer', /^officer$/],
];
const AREA = [
  ['procurement', /^(?:procurement|purchas\w*|buying|sourcing|مشتريات|شراء|شري)$/], ['finance', /^(?:financ\w*|مالي|ماليه)$/], ['general', /^(?:general|عام)$/], ['executive', /^(?:executive|تنفيذي)$/], ['managing', /^(?:managing|منتدب)$/],
  ['it', /^(?:it|ict|technology|تقنيه|تكنولوجيا)$/], ['hr', /^(?:hr|human|personnel|people|بشريه)$/], ['operations', /^(?:operations?|operational|عمليات|تشغيل)$/], ['legal', /^(?:legal|قانوني\S*|شوون القانونيه)$/], ['unit', /^(?:unit|department|dept|division|section|team|branch|function|area|requesting|requester|relevant|own|line|responsible|قسم|اداره|وحده|فرع|دايره|معني|معنيه|طالب|طالبه)$/],
];
const DROP = /^(?:the|a|an|of|for|and|his|her|its|their|or|signature|sign|signed|approved|approval|by|mr|ms|mrs|dr|eng|information|resources|معلومات|موارد|و|في|من|السيد|السيده)$/;
const SHORT = { ceo: ['chief', 'executive'], cfo: ['chief', 'finance'], coo: ['chief', 'operations'], cio: ['chief', 'it'], cto: ['chief', 'it'] };

// "Head of Purchasing" -> { rank: { head }, area: { procurement } }
export function titleKey(text) {
  const rank = new Set();
  const area = new Set();
  for (const raw of fold(text).split(' ')) {
    if (!raw || DROP.test(raw)) continue;
    if (SHORT[raw]) { rank.add('chief'); area.add(SHORT[raw][1]); continue; }
    const w = raw.replace(/^(?:وال|لل|بال|ال)(?=\p{L}{3})/u, '');
    const f = w.replace(/(?<=\p{L}{3})ه$/u, ''); // مديره is مدير
    const r = RANK.find(([, re]) => re.test(w) || re.test(f));
    if (r) { rank.add(r[0]); continue; }
    const k = AREA.find(([, re]) => re.test(w) || re.test(f));
    area.add(k ? k[0] : w.replace(/s$/, ''));
  }
  if (rank.has('chief')) rank.delete('officer');
  return { rank, area };
}
const LEADS = ['head', 'manager', 'director', 'mudir'];
const sameRank = (a, b) => a === b || (a === 'mudir' && ['manager', 'director'].includes(b)) || (b === 'mudir' && ['manager', 'director'].includes(a));
const HIGH = ['general', 'executive', 'managing'];

// 'yes', 'maybe' or null: is the person with this title the one the rule names?
export function sameTitle(rule, person) {
  if (!rule.rank.size || !person.rank.size || rule.rank.has('deputy') !== person.rank.has('deputy')) return null;
  const R = [...rule.rank].filter((x) => x !== 'deputy');
  const P = [...person.rank].filter((x) => x !== 'deputy');
  const rank = R.every((x) => P.some((y) => sameRank(x, y)));
  const area = [...rule.area].filter((x) => x !== 'unit');
  if (!area.length && (rule.area.has('unit') || R.every((x) => LEADS.includes(x)))) {
    // "The head of the unit" is the head of any unit, not the general manager.
    if (!R.some((x) => LEADS.includes(x)) || !P.some((x) => LEADS.includes(x)) || [...person.area].some((x) => HIGH.includes(x))) return null;
    return rank ? 'yes' : 'maybe';
  }
  if (!area.every((x) => person.area.has(x))) return null;
  if (rank) return 'yes';
  return R.some((x) => LEADS.includes(x)) && P.some((x) => LEADS.includes(x)) && !area.some((x) => HIGH.includes(x)) ? 'maybe' : null;
}

// "The Finance Manager and the Principal": every one of them. "The dean or the president": one of them. -> [[a, b], [c]]
export function titlesIn(who) {
  const has = (x) => titleKey(x).rank.size > 0;
  const cut = (x, re) => { const p = x.split(re).map((y) => y.trim().replace(/^(?:by )?(?:the )?/i, '')).filter(Boolean); return p.length > 1 && p.every(has) ? p : [x]; };
  return cut(who, /\s+(?:or|او|أو)\s+|\s*\/\s*/i).map((x) => cut(x, /\s+(?:and|together with|with)\s+|\s*[&+،]\s*|\s+و\s*(?=(?:ال)?(?:مدير|رئيس|عميد|مجلس|لجنة|أمين|نائب|وكيل|مشرف))/i));
}

const TITLE = /(?<![\p{L}])(?:head|director|manager|dean|president|board|chancellor|provost|rector|council|committee|chair\w*|cfo|ceo|coo|cio|cto|chief|secretary|treasurer|controller|partner|supervisor|leader|lead(?! time| to))(?![\p{L}])|(?<![\p{L}])(?:ال)?(?:مدير|رييس|عميد|مجلس|لجنه|امين|نايب|مشرف)ه?(?![\p{L}])/u;
const APPROVES = /approv|authori[sz]|\bsign(?:ed|s|ature|atory)?\b|\bagreed by\b|اعتمد|يعتمد|اعتماد|موافق|الموقع|توقيع|يوقع/;
const OTHER_JOB = /(?:request|prepar|check|review|receiv|contact|deliver|submitt|proposed|written|compiled)\w*(?: by)?\b|attention|\bto\b|\bfrom\b|\bcc\b|مقدم الطلب|طلبه|اعد|اعده|راجع|استلم|الي السيد|عنايه/;
const THEIRS = ['policy', 'quote', 'invoice', 'delivery_note', 'price_schedule'];

// The people with a title in the papers of the buyer: [{ key, text, approves, ev }]
export function titledPeople(docs) {
  const out = [];
  for (const d of docs) {
    if (THEIRS.includes(d.type)) continue;
    d.passages.forEach((g, i) => {
      const row = g.table ? d.passages.filter((x) => x.table === g.table && x.r === g.r) : null;
      let from = 0;
      for (const line of g.text.split('\n')) {
        const at = from;
        from += line.length + 1;
        if (!TITLE.test(low(line))) continue;
        let pos = 0;
        for (const part of line.split(/([,،;:|()]|\s[–—-]\s|\s\/\s)/)) {
          const s = at + pos;
          pos += part.length;
          if (!TITLE.test(low(part)) || part.trim().length > 90) continue;
          const text = part.trim();
          const lead = low([row && row[0] !== g ? row[0].text : '', at === 0 && !row ? d.passages[i - 1]?.text.length < 60 && /:\s*$/.test(d.passages[i - 1].text) ? d.passages[i - 1].text : '' : '', line.slice(0, s - at), text].join(' '));
          const t = s + part.indexOf(text);
          out.push({ key: titleKey(text), text, approves: APPROVES.test(lead) && !OTHER_JOB.test(lead.replace(/\bfor approval\b|to be (?:signed|approved)/g, ' ')), ev: evidence(d, g.id, t, t + text.length) });
        }
      }
    });
  }
  return out;
}
