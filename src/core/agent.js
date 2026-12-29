// The agent loop. next(state) makes one step and returns { state, event }.
// The state is a plain object (it can be saved as JSON). The bytes of the files stay in the desk, not in the state.
//
// goal -> look (3 steps for each file) -> plan -> act / replan ... -> ask -> fix -> check -> act ... -> stop

import { readFile } from './read.js';
import { findValues } from './values.js';
import { takeFacts, evidence, totalsOf } from './facts.js';
import { crc32 } from './zip.js';
import * as C from './checks.js';
import { checkPolicy } from './policy.js';
import { nameOf, dealAmong } from './doctype.js';
import { getEncoder } from './meaning.js';
import { createMemory, signOf, placesOf } from './memory.js';
import { GOALS, readGoal, goalLimits, makePlan, react, planText } from './plan.js';
import { compareTextSums } from './sums.js';
import { compareOffers } from './offers.js';
import { compareShares } from './shares.js';
import { compareVersions } from './versions.js';
import { findLetter, totalsAfter } from './letters.js';
import { comparePrice, compareSaid } from './said.js';
import { comparePayments } from './payments.js';
import { compareRowRates, comparePriced } from './rates.js';
import { compareLoose } from './loose.js';
import { compareAlike } from './alike.js';
import { compareNumbers } from './typo.js';
import { compareConditions } from './conditions.js';
import { comparePersons } from './persons.js';
import { explainChanged, oldFinding, oldVersions } from './changed.js';
import { checkAnnexes } from './annexes.js';
import { compareCounts } from './counts.js';
import { agreed } from './changes.js';
import { compareNamed } from './named.js';
import { compareWorks } from './works.js';
import { compareLog } from './logs.js';
import { compareTrip, compareEach } from './trips.js';
import { compareLabels } from './labels.js';
import { compareInsurance } from './insurance.js';
import { compareProgress } from './progress.js';
import { compareMandate } from './mandate.js';
import { compareLoads } from './loads.js';
import { isInternal } from './doctype.js';
import { needsPerson } from './notes.js';
import { questionFor, plainQuestion, decidedByRule } from './decide.js';
import { correctedCopy } from './writer.js';
import { letterOf, letterText, letterDocx, signSheet, sheetDocx } from './sheet.js';
import { list, plural, sayMoney } from './say.js';

const S = C.STATUS;
const LIMIT = 400;
const plain = (x) => JSON.parse(JSON.stringify(x));
const copyOf = (state) => ({ ...plain({ ...state, docs: null, past: null }), docs: state.docs.slice(), past: state.past.slice() });
const correctedName = (n) => n.replace(/(\.[^.]+)$/, ' (corrected)$1');

// left: names of files that the page did not take, because the folder has too many. The sheet must name them.
export function openDesk({ files = [], left = [], memory = null, encoder = null, now = null, limit = LIMIT } = {}) {
  const bytes = new Map(); // name of the input file -> bytes that are read now (the corrected copy after a fix)
  const outputs = new Map(); // id -> { name, bytes }
  const originals = new Map();
  const mem = memory ?? createMemory();
  const names = [];
  for (const f of files) {
    let name = f.name;
    for (let i = 2; bytes.has(name); i++) name = f.name.replace(/(\.[^.]*)?$/, ` (${i})$1`);
    names.push(name);
    bytes.set(name, f.bytes);
    originals.set(name, f.bytes);
  }
  const model = () => encoder ?? getEncoder();
  const time = () => now ?? new Date().toISOString();

  // ---------- Start ----------

  function start(goal = 'sign') {
    bytes.clear();
    outputs.clear();
    for (const [n, b] of originals) bytes.set(n, b);
    return {
      v: 1, goal: { ...readGoal(goal), asked: typeof goal === 'string' ? goal : goal?.text ?? '' }, today: time().slice(0, 10), phase: 'goal', step: 0, limit, done: false, stopped: null, waiting: null,
      files: names.map((name) => ({ name, status: 'waiting', stage: 0, rev: 0, current: null, kind: null, size: null, print: null, reason: null })),
      docs: [], past: [], plan: [], outside: [], findings: [], questions: [], fixes: [], outputs: [], rules: [], inbox: [], seen: [], asked: [], log: [], dateOrder: null, sheet: null, left: left.map((x) => (typeof x === 'string' ? x : x.name)), aside: [], used: [], paper: null,
    };
  }

  // ---------- One step ----------

  async function next(state) {
    if (state.done || state.waiting) return { state, event: null };
    const s = copyOf(state);
    let e;
    if (s.step >= s.limit) { s.stopped = 'limit'; s.phase = 'stop'; }
    if (s.inbox.length) e = s.inbox.shift();
    else {
      switch (s.phase) {
        case 'goal': e = goalStep(s); break;
        case 'look': e = await lookStep(s); break;
        case 'plan': e = planStep(s); break;
        case 'act': e = await actStep(s); break;
        case 'fix': e = await fixStep(s); break;
        case 'check': e = await rereadStep(s); break;
        default: e = await stopStep(s);
      }
    }
    if (!e) return next(s); // a change of phase without a step of its own
    return { state: s, event: record(s, e) };
  }

  function record(s, e) {
    s.step++;
    const event = plain({ n: s.step, type: e.type, tool: e.tool ?? null, title: e.title, why: e.why ?? '', input: e.input ?? '', result: e.result ?? '', evidence: e.evidence ?? [], findings: e.findings ?? [], task: e.task ?? null, question: e.question ?? null, fix: e.fix ?? null, output: e.output ?? null, file: e.file ?? null, added: e.added ?? [], dropped: e.dropped ?? [], again: !!e.again });
    s.log.push(event);
    return event;
  }

  function goalStep(s) {
    s.phase = 'look';
    const g = s.goal;
    const G = GOALS[g.preset];
    const how = { preset: 'You chose this goal.', words: `The word "${g.word}" in your text shows the goal.`, default: g.asked ? 'The text does not name a known goal, so the agent checks if the folder is ready to sign.' : 'No goal was given, so the agent checks if the folder is ready to sign.' }[g.how];
    const part = goalLimits(g);
    return { type: 'goal', tool: 'understand the goal', title: G.text, why: how, input: g.asked || g.text, result: `${G.says}${part ? ` ${part}` : ''} ${plural(s.files.length, 'file is', 'files are')} in the folder.` };
  }

  // A file that breaks the reader must not stop the other files, and it must not look as if it was read.
  async function lookStep(s) {
    const f = s.files.find((x) => x.status !== 'unreadable' && x.stage < 3);
    if (!f) { s.phase = 'plan'; return null; }
    try {
      return await lookAt(s, f);
    } catch (err) {
      f.status = 'unreadable'; f.stage = 3; f.reason = `The agent could not read the facts in this file (${String(err?.message ?? err).slice(0, 120)}).`;
      s.docs = s.docs.filter((d) => d.file !== f.name);
      const x = upsert(s, null, { key: `file:${f.name}`, kind: 'file', status: S.unchecked, title: `"${f.name}" was not read`, detail: f.reason, evidence: [], data: { doc: f.name } });
      return { type: 'look', tool: 'open file', title: `Open "${f.name}"`, why: 'The agent reads every file in the folder.', input: f.name, result: f.reason, findings: [x.id], file: f.name };
    }
  }
  async function lookAt(s, f) {
    if (f.stage === 0) {
      const d = await readFile({ name: f.name, bytes: bytes.get(f.name) });
      f.kind = d.kind; f.size = d.size;
      const base = { type: 'look', tool: 'open file', title: `Open "${f.name}"`, why: 'The agent reads every file in the folder, because the same fact can stand in any of them.', input: f.name, file: f.name };
      if (!d.ok) {
        f.status = 'unreadable'; f.reason = d.reason; f.stage = 3;
        const x = upsert(s, null, { key: `file:${f.name}`, kind: 'file', status: S.unchecked, title: `"${f.name}" was not read`, detail: d.reason, evidence: [], data: { doc: f.name } });
        return { ...base, result: d.reason, findings: [x.id] };
      }
      f.status = 'read'; f.stage = 1; f.print = printOf(bytes.get(f.name));
      s.docs.push(plain(d));
      const n = d.passages.length;
      return { ...base, result: `Read ${plural(n, d.kind === 'xlsx' || d.kind === 'csv' ? 'cell' : 'passage')}${d.tables.length ? ` and ${plural(d.tables.length, 'table')}` : ''}. ${languages(d)}${d.notes.length ? ' ' + d.notes.join(' ') : ''}` };
    }
    const i = s.docs.findIndex((d) => d.file === f.name);
    if (f.stage === 1) {
      const d = plain(takeFacts(s.docs[i]));
      s.docs[i] = d;
      f.stage = 2; f.type = d.type;
      return { type: 'look', tool: 'name the document', title: d.type === 'unknown' ? `"${f.name}" is not a known kind of document` : `"${f.name}" is ${/^[aeiou]/.test(nameOf(d)) ? 'an' : d.label === 'minutes' ? 'the' : 'a'} ${nameOf(d)}${d.number ? `, No. ${d.number.code}` : ''}`, why: 'What a document is decides what it must agree with.', input: f.name, result: d.typeReason, evidence: d.typeAt ? [evidence(d, d.typeAt)] : [], file: f.name };
    }
    f.stage = 3;
    const d = s.docs[i];
    const c = (t) => d.facts.filter((x) => x.type === t).length;
    const lines = d.sections.reduce((n, x) => n + x.lines.length, 0);
    const people = d.list.reduce((n, l) => n + l.rows.length, 0);
    const got = [[c('money'), 'amount'], [c('percent'), 'percent', 'percents'], [c('date'), 'date'], [c('duration'), 'period'], [c('count'), 'quantity in the text', 'quantities in the text'], [people ? 0 : lines, 'table line'], [people, 'name in a list', 'names in a list'], [d.refs.filter((r) => r.strong).length, 'document number'], [d.parties.length, 'party name']].filter(([n]) => n).map(([n, one, many]) => plural(n, one, many));
    const t = totalsOf(d)[0];
    return { type: 'look', tool: 'take facts', title: `Take the facts from "${f.name}"`, why: 'Facts are compared by code: amounts, dates, periods, names, numbers of documents.', input: f.name, result: got.length ? `Found ${list(got)}.${t ? ` Total: ${sayMoney(t.value, t.currency)}.` : ''}` : 'No amounts, dates or names were found.', evidence: t ? [evidence(d, t.at, t.s, t.e)] : [], file: f.name };
  }
  const languages = (d) => { const l = new Set(d.passages.map((g) => (g.lang === 'none' ? null : g.lang)).filter(Boolean)); return l.has('mixed') || (l.has('en') && l.has('ar')) ? 'Languages: English and Arabic.' : l.has('ar') ? 'Language: Arabic.' : l.has('en') ? 'Language: English.' : 'It has numbers and no words.'; };

  const live = (s) => s.docs.filter((d) => !s.aside.includes(d.file));
  const planOf = (s) => makePlan(live(s), s.goal.preset, { encoder: !!model(), rules: mem.list(), goal: s.goal });

  function planStep(s) {
    s.phase = 'act';
    const lead = ['sign', 'pay'].includes(s.goal.preset) ? dealAmong(live(s)) : null;
    if (lead) {
      const i = s.docs.indexOf(lead.d);
      s.docs[i] = plain(takeFacts({ ...lead.d, forced: lead.forced }));
      const f = s.files.find((x) => x.name === lead.d.file);
      if (f) f.type = s.docs[i].type;
    }
    s.docs = C.markPeople(C.markTwins(s.docs));
    for (const o of oldVersions(live(s))) { s.aside.push(o.old.file); (s.replaced ??= {})[o.old.file] = o.by.file; upsert(s, null, oldFinding(o)); }
    const p = planOf(s);
    s.outside = p.outside;
    s.paper = p.paper;
    s.used = p.used;
    s.rules = mem.list();
    const order = s.rules.find((r) => r.kind === 'date-order');
    if (order) s.dateOrder = order.data.order;
    for (const t of p.tasks) addTask(s, t, 'plan');
    const missing = p.missing.map((m) => upsert(s, null, { ...m, kind: 'document', status: S.missing, needed: true, evidence: [], data: {} }).id);
    if (s.left.length) missing.push(upsert(s, null, { key: 'left-out', kind: 'file', status: S.unchecked, title: `${plural(s.left.length, 'file of the folder was', 'files of the folder were')} not read`, detail: `The folder has more files than the agent takes at one time. Not read: ${list(s.left.slice(0, 8).map((n) => `"${n}"`))}${s.left.length > 8 ? ` and ${s.left.length - 8} more` : ''}.`, evidence: [], data: { doc: list(s.left.slice(0, 3)), many: s.left.length } }).id);
    const used = p.used.length ? ` ${plural(p.used.length, 'saved rule fits', 'saved rules fit')} this folder: ${p.used.map((r) => `${r.id}, "${r.text}" (${r.how})`).join('; ')}.` : s.rules.length ? ` ${s.rules.length === 1 ? 'Your saved rule does' : `Your ${s.rules.length} saved rules do`} not change the plan for this folder.` : '';
    return { type: 'plan', tool: 'make a plan', title: `Plan: ${plural(p.tasks.length, 'check')}`, why: `The plan follows from the goal and from what is in the folder.${used}`, input: s.docs.map((d) => C.titleOf(d)).join(', ') || 'no documents', result: planText(p.tasks, p.outside), findings: missing, added: p.tasks.map((t) => t.title) };
  }

  function addTask(s, t, from) {
    const x = { id: `T${s.plan.length + 1}`, state: 'waiting', from, again: false, result: null, ...plain(t) };
    s.plan.push(x);
    return x;
  }

  // ---------- Act ----------

  async function actStep(s) {
    if (s.next) {
      const { why, add, drop, task } = s.next;
      s.next = null;
      const added = add.map((t) => addTask(s, t, task));
      for (const d of drop) { const t = s.plan.find((x) => x.key === d.key && x.state !== 'dropped'); if (t) { t.state = 'dropped'; t.result = d.why; } }
      return { type: 'replan', tool: 'change the plan', title: added.length ? `New step: ${list(added.map((t) => t.title[0].toLowerCase() + t.title.slice(1)))}` : `${plural(drop.length, 'step')} dropped`, why, input: s.plan.find((t) => t.id === task)?.title ?? '', result: `${plural(s.plan.filter((t) => t.state === 'waiting').length, 'check')} left.`, added: added.map((t) => t.title), dropped: drop.map((d) => s.plan.find((x) => x.key === d.key)?.title ?? d.key), task };
    }
    const t = s.plan.filter((x) => x.state === 'waiting').sort((a, b) => b.weight - a.weight || Number(a.id.slice(1)) - Number(b.id.slice(1)))[0];
    if (!t) { s.phase = 'fix'; return null; }
    // A step with the same input gives the same result: it is not made twice.
    const step = [t.key, ...t.files.map((f) => s.files.find((x) => x.name === f)?.rev ?? 0), s.dateOrder ?? '', t.args.parent ? signOf(byKey(s, t.args.parent) ?? { kind: '', evidence: [{}] }) : ''].join('~');
    if (s.seen.includes(step)) { t.state = 'done'; t.result = 'Nothing changed since the last time.'; return null; }
    s.seen.push(step);
    t.state = 'done';
    let res;
    try {
      res = await runTool(s, t);
    } catch (err) {
      // An error in one tool must not stop the others, and it must not look like "agrees".
      res = { result: 'This step failed, so nothing was checked here.', findings: [{ key: `failed:${t.key}`, kind: 'failed', status: S.unchecked, title: `This check did not work: ${t.title}`, detail: `Error in the tool: ${String(err?.message ?? err).slice(0, 160)}`, evidence: [], data: {} }] };
    }
    // The other checks look for an amendment themselves.
    if (['terms', 'headcount', 'textqty', 'counts', 'said', 'labels', 'loose', 'alike', 'each'].includes(t.tool)) res.findings = explainChanged(res.findings, live(s));
    t.result = res.result;
    const ids = [];
    for (const f of res.findings) {
      const x = upsert(s, t, f);
      if (x) ids.push(x.id);
    }
    // After a second look: points that this step does not find any more.
    const gone = s.findings.filter((f) => !f.gone && f.task === t.id && !ids.includes(f.id) && t.again);
    for (const f of gone) {
      const wasOpen = f.open;
      f.gone = true;
      f.open = false;
      if (wasOpen || f.pending) f.settled = t.because ? { how: 'answer', text: t.because } : { how: 'fix', text: fixedText(s, f) };
      f.pending = null;
    }
    const plan = react(t, res, live(s), s.plan);
    if (plan) s.next = { ...plain(plan), task: t.id };
    const ev = res.evidence ?? res.findings.filter((f) => f.status !== S.agrees).concat(res.findings.filter((f) => f.status === S.agrees)).flatMap((f) => f.evidence).slice(0, 8);
    return { type: t.again ? 'check' : 'act', tool: t.tool === 'meaning' && !model() ? 'compare the meaning' : TOOL[t.tool], title: t.title, why: t.again ? t.because ?? 'The file was corrected, so the check is made again on the new copy.' : t.why, input: list(t.files), result: res.result, evidence: ev, findings: ids, task: t.id, again: t.again };
  }
  // What the correction did, in the words of the document.
  function fixedText(s, f) {
    const e = s.fixes.filter((x) => x.type === 'copy' && x.status === 'written').flatMap((x) => x.edits).filter((x) => x.finding === f.id);
    const say = [...new Set(e.map((x) => `"${x.shown[0]}" is now "${x.shown[1]}"`))];
    return `Corrected in the new copy and checked again${say.length ? `: ${say.slice(0, 3).join(', ')}${say.length > 3 ? ` and ${plural(say.length - 3, 'more change')}` : ''}` : ''}.`;
  }
  const byKey = (s, key) => s.findings.find((f) => f.key === key && !f.gone);

  async function runTool(s, t) {
    const d = t.files.map((n) => s.docs.find((x) => x.file === n)).filter(Boolean);
    const rules = mem.list();
    switch (t.tool) {
      case 'words': return C.compareFiguresWords(d[0]);
      case 'languages': return C.compareLanguages(d[0], d[1], { model: model(), order: s.dateOrder });
      case 'meaning': return C.compareMeaning(d[0], d[1], { model: model(), order: s.dateOrder });
      case 'table': return C.recomputeTable(d[0]);
      case 'parts': return C.recomputeParts(d[0], s.docs.find((x) => x.file === t.args.base) ?? null);
      case 'own': return C.compareOwnTotals(d[0], live(s));
      case 'sums': return compareTextSums(d[0]);
      case 'offers': return compareOffers(d[0], d.slice(1), s.docs);
      case 'works': return compareWorks(d[0], d[1]);
      case 'payments': return comparePayments(d[0], d[1]);
      case 'shares': return compareShares(d[0]);
      case 'versions': return compareVersions(d[0], d[1]);
      case 'find-letter': {
        const open = t.args.parents.map((k) => byKey(s, k)).filter((f) => f && [S.disagrees, S.look].includes(f.status) && !f.settled);
        const r = findLetter(open, d.filter((x) => t.args.letters.includes(x.file)), d.filter((x) => !t.args.letters.includes(x.file)));
        const more = totalsAfter(r.out, s.findings.filter((f) => !f.gone && !f.settled));
        const all = [...r.out, ...more].map((f) => ({ key: f.key, kind: f.kind, status: f.status, title: f.title, detail: f.detail, calc: f.calc, soft: f.soft, explainedBy: f.explainedBy, evidence: f.evidence, data: f.data }));
        const done = all.filter((f) => f.status === S.explained).length;
        return { result: done ? `${plural(done, 'difference is', 'differences are')} explained by ${list([...new Set(r.seen.map((x) => `"${x.file}"`))])}.` : all.length ? all[0].detail : 'The new value stands in none of these files.', findings: all };
      }
      case 'totals': return C.compareTotals(d[0], d[1], live(s).filter((x) => x.type === 'amendment' || (x.type === 'letter' && agreed(x))), live(s).filter((x) => x.type === 'price_schedule' || (['purchase_request', 'letter', 'order', 'record'].includes(x.type) && !d.includes(x) && agreed(x))), live(s).some((x) => x.type === 'amendment') ? [] : live(s).filter((x) => x.type === 'delivery_note'));
      case 'terms': return C.compareTerms(d[0], d[1], { amendments: live(s).filter((x) => x.type === 'amendment') });
      case 'said': return compareSaid(d[0], d.slice(1), { amendments: live(s).filter((x) => x.type === 'amendment'), signed: t.args.signed, lists: t.args.lists, all: live(s) });
      case 'invoice-sum': return t.args.alone ? C.compareInvoiceSum(null, d) : C.compareInvoiceSum(d[0], d.slice(1));
      case 'find-amendment': { const p = byKey(s, t.args.parent); return p ? C.findAmendment(d[0], d[1], d.slice(2).filter((x) => x.type === 'amendment'), p) : { result: 'The difference is gone.', findings: [] }; }
      case 'amendment': return C.checkAmendment(d[0], d[1]);
      case 'quantities': {
        const r = C.compareQuantities(d[0], d[1], { credits: live(s).filter((x) => x.type === 'credit_note'), mode: t.args.mode, more: t.args.notes ? d.slice(2) : [], amendments: t.args.amended ? d.slice(2) : [], deals: d[0].type === 'price_schedule' ? live(s).filter((x) => x !== d[1] && ['contract', 'order', 'purchase_order'].includes(x.type)) : [] });
        // The amendment changed some rows: these changes can make the difference of the totals.
        if (t.args.amended) r.findings.push(...totalsAfter(r.findings.filter((f) => f.status === S.explained), s.findings.filter((f) => !f.gone && !f.settled)).map((f) => ({ key: f.key, kind: f.kind, status: f.status, title: f.title, detail: f.detail, calc: f.calc, explainedBy: f.explainedBy, evidence: f.evidence, data: f.data })));
        return r;
      }
      case 'rates': return compareRowRates(d[0], d[1], d.slice(2), s.findings.filter((f) => !f.gone && f.key.startsWith(`price:${d[0].file}|${d[1].file}:rate:`)).flatMap((f) => f.evidence.filter((e) => e.file === d[1].file && typeof e.value === 'number').map((e) => e.value)));
      case 'priced': return comparePriced(d, live(s), s.findings);
      case 'annexes': return checkAnnexes(d[0], d, { unread: s.files.filter((f) => f.status === 'unreadable') });
      case 'alike': return compareAlike(d[0], d.slice(1), { findings: s.findings.filter((f) => !f.key.startsWith('alike')), amendments: live(s).filter((x) => x.type === 'amendment') });
      case 'persons': return comparePersons(d, { findings: s.findings.filter((f) => !f.key.startsWith('role:')), rules });
      case 'conditions': return compareConditions(d, { findings: s.findings.filter((f) => !f.key.startsWith('cond:')), all: live(s) });
      case 'typo': return compareNumbers(d, { findings: s.findings.filter((f) => !f.key.startsWith('slip:')) });
      case 'loose': return compareLoose(d[0], d.slice(1), { all: s.docs, findings: s.findings, signed: t.args.signed });
      case 'textqty': return C.compareTextQuantities(d[0], d[1]);
      case 'counts': return compareCounts(d[0], d[1], live(s).filter((x) => x.type === 'amendment' || x.type === 'letter'));
      case 'log': return compareLog(d[0], d[1], live(s));
      case 'trip': return compareTrip(d);
      case 'each': return compareEach(d);
      case 'loads': return compareLoads(d);
      case 'price': return comparePrice(d[0], d.slice(1), { signed: t.args.signed });
      case 'insurance': return compareInsurance(d[0], d[1]);
      case 'progress': return compareProgress(d[0], d[1], d.slice(2));
      case 'mandate': return compareMandate(d[0], d[1]);
      case 'labels': return compareLabels(d[0], d.slice(1), { amendments: live(s).filter((x) => x.type === 'amendment'), findings: s.findings.filter((f) => !f.key.startsWith('label')) });
      case 'headcount': return C.compareHeadcount(d);
      case 'names': return C.compareNameLists(d, rules);
      case 'named': return compareNamed(d[0], d[1]);
      case 'parties': return C.compareParties(d, d[0], rules);
      case 'dates': return C.checkDates(d, { order: s.dateOrder });
      case 'references': return C.compareReferences(d);
      case 'policy': return checkPolicy(d[0], live(s), d[1], { rules });
      case 'blanks': return C.findBlanks(d);
      case 'support': {
        const p = byKey(s, t.args.parent);
        if (!p) return { result: 'The question is settled already.', findings: [] };
        const r = C.findSupport(p, t.args.values, d);
        for (const k of [t.args.parent, ...(t.args.also ?? [])]) { const f = byKey(s, k); if (f) f.support = plain(r.data); }
        return r;
      }
      default: throw new Error(`unknown tool ${t.tool}`);
    }
  }

  // Do two findings differ only by values that a written copy has changed?
  function ownChange(s, a, b) {
    const edits = s.fixes.filter((x) => x.status === 'written' && x.type === 'copy').flatMap((x) => x.edits);
    const has = (text, v) => findValues(text, { cell: true }).some((x) => (typeof v === 'number' ? typeof x.value === 'number' && Math.abs(x.value - v) < 0.006 : x.iso === v));
    const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => ['number', 'string'].includes(typeof a[k]) && typeof a[k] === typeof b[k] && a[k] !== b[k] && !['effect', 'diff', 'rate'].includes(k));
    return keys.length > 0 && ['a', 'b', 'item', 'rule', 'what', 'said'].every((k) => a[k] === b[k]) && keys.every((k) => edits.some((e) => has(e.old, a[k]) && has(e.new, b[k])));
  }

  // Puts a finding on the desk. A later result with the same key replaces the earlier one and keeps its number.
  function upsert(s, task, f) {
    const old = s.findings.find((x) => x.key === f.key);
    const x = { id: old?.id ?? `F${s.findings.length + 1}`, detail: '', calc: null, ...plain(f), task: task?.id ?? null, step: s.step + 1, settled: null, pending: null, gone: false };
    // One mistake that two checks have seen in the same words is one point.
    const twin = old || !['term', 'date', 'price'].includes(f.kind) || f.status !== S.disagrees ? null : s.findings.find((y) => !y.gone && y.title === f.title && y.status === f.status && y.key !== f.key);
    if (twin) return twin;
    // The minutes give one price for the firm: the check of the letters and the check of the offers both see the same two places.
    const two = (f.evidence ?? []).slice(0, 2);
    const seen = old || !['total', 'price'].includes(f.kind) || f.status !== S.disagrees || two.length < 2 || two.some((e) => typeof e.value !== 'number') || !/^(?:said-price|offer):/.test(f.key) ? null
      : s.findings.find((y) => !y.gone && y.status === S.disagrees && /^(?:said-price|offer):/.test(y.key) && y.key !== f.key && two.every((e) => (y.evidence ?? []).some((z) => z.file === e.file && z.at === e.at && z.value === e.value)));
    if (seen) return seen;
    // "The contract ends on 31 January 2029": the order gives another day, and so does the term of 12 months. One wrong date is one point.
    const ends = (k) => /^said:.*:(?:start|end)$/.test(k);
    const term = (k) => /^date-(?:term|period|within):/.test(k);
    const same3 = (y) => /^row-day:/.test(f.key) && /^row-day:/.test(y.key) && f.data?.vb === y.data?.vb;
    const day = old || f.status !== S.disagrees || !(ends(f.key) || term(f.key) || /^row-day:/.test(f.key)) ? null : s.findings.find((y) => !y.gone && y.status === S.disagrees && y.key !== f.key && (same3(y) || (ends(f.key) && term(y.key)) || (term(f.key) && (ends(y.key) || term(y.key)))) && (f.evidence ?? []).some((e) => e.value && (y.evidence ?? []).some((z) => z.file === e.file && z.at === e.at && z.value === e.value)));
    if (day) { day.evidence = [...day.evidence, ...f.evidence.filter((e) => !day.evidence.some((z) => z.file === e.file && z.at === e.at && z.value === e.value))].slice(0, 6); day.calc ??= f.calc ?? null; return day; }
    const wants = needsPerson(f);
    x.open = wants;
    x.note = f.status === S.look && !wants;
    x.where = placesOf(x, s.docs);
    const sign = signOf(x);
    if (old && signOf(old) === sign) { x.support = old.support; if (old.settled && old.settled.how !== 'fix' && wants) { x.settled = old.settled; x.open = false; } if (wants && (old.failedFix || old.pending)) x.failedFix = true; }
    // "Both are right", and then the person's own correction changed one of the two values: the answer still holds.
    if (old && wants && !x.settled && old.settled?.how === 'answer' && signOf(old) !== sign && ownChange(s, old.data ?? {}, x.data ?? {})) { x.settled = old.settled; x.open = false; }
    const rule = wants && !x.settled && mem.list().find((r) => r.kind === 'dismiss' && r.data.sign === sign && r.data.where === x.where);
    if (rule) { x.open = false; x.settled = { how: 'rule', rule: rule.id, text: `Not a problem, by your rule ${rule.id}: ${rule.text}` }; }
    if (old) {
      if (old.open && !wants && x.status !== S.unchecked && f.status === S.agrees) x.settled = { how: 'fix', text: fixedText(s, old) };
      s.findings[s.findings.indexOf(old)] = x;
    } else s.findings.push(x);
    return x;
  }

  // ---------- Ask and fix ----------

  const ORDER = ['versions', 'document', 'file', 'date-order', 'language-amount', 'words', 'own-total', 'invoice-twice', 'total', 'delivery', 'quantity', 'price', 'arithmetic', 'part', 'policy', 'headcount', 'clause-alone', 'language-value', 'language-wording', 'shares'];
  const rank = (f) => (ORDER.indexOf(f.kind) + 1 || 50) + (f.status === S.disagrees ? 0 : 0.5);

  async function fixStep(s) {
    // 1. Questions, one at a time.
    const open = s.findings.filter((f) => f.open && !f.pending && !f.failedFix && !s.asked.includes(`${f.key}~${signOf(f)}`)).sort((a, b) => rank(a) - rank(b));
    if (open.length) return ask(s, open[0]);
    // 2. Decisions become proposals: one corrected copy for each file, one letter for each reader.
    if (!s.fixes.some((x) => ['proposed', 'approved'].includes(x.status))) makeFixes(s);
    const ok = s.fixes.find((x) => x.status === 'approved');
    if (ok) return ok.type === 'copy' ? writeCopy(s, ok) : writeLetter(s, ok);
    const fix = s.fixes.find((x) => x.status === 'proposed');
    if (fix) {
      s.waiting = { type: 'fix', id: fix.id };
      const about = fix.type === 'copy' ? `${plural(fix.edits.length, 'change')} in "${fix.file}"` : `a letter to the ${fix.to} with ${plural(fix.letter.points.length, 'point')}`;
      return { type: 'fix', tool: fix.type === 'copy' ? 'write a corrected copy' : 'draft a letter', title: `Proposal: ${about}`, why: `This follows from your answers. Nothing is written before you approve it.${fix.letter?.hidden?.length ? ` Quotes from your own papers are not in the letter: ${list(fix.letter.hidden.map((n) => `"${n}"`))}.` : ''}`, input: fix.findings.map((id) => s.findings.find((f) => f.id === id)?.title).join('; '), result: fix.type === 'copy' ? fix.edits.map((e) => `${e.label}: "${e.shown[0]}" becomes "${e.shown[1]}"`).join('; ') + '.' : fix.letter.points.map((p) => `${p.n}. ${p.text}`).join(' '), evidence: fix.type === 'copy' ? fix.edits.map((e) => e.evidence) : fix.letter.points.flatMap((p) => p.evidence), findings: fix.findings, fix: fix.id };
    }
    s.phase = 'stop';
    return null;
  }

  function ask(s, f) {
    s.asked.push(`${f.key}~${signOf(f)}`);
    const support = f.support ?? null;
    if (f.kind === 'total') { f.data.typeA = s.docs.find((d) => d.file === f.data.a)?.type; f.data.typeB = s.docs.find((d) => d.file === f.data.b)?.type; }
    let q;
    try { q = questionFor(f, s.docs, support); } catch { q = plainQuestion(f, s.docs); }
    const x = { id: `Q${s.questions.length + 1}`, finding: f.id, text: q.text, options: plain(q.options), suggest: q.suggest ?? null, evidence: f.evidence.slice(0, 2), support: support ? [...support.a, ...support.b].slice(0, 4) : [], status: 'asked', answer: null, rule: null };
    s.questions.push(x);
    const known = decidedByRule(f, x, mem.list(), support);
    if (known) {
      apply(s, x, known.option);
      x.rule = known.rule.id;
      return { type: 'remember', tool: 'use a saved rule', title: `No question: your rule ${known.rule.id} answers it`, why: known.rule.text, input: x.text, result: `Answer: ${x.options.find((o) => o.id === known.option).label}.`, evidence: x.evidence, findings: [f.id], question: x.id };
    }
    s.waiting = { type: 'question', id: x.id };
    return { type: 'ask', tool: 'ask one question', title: x.text, why: support?.lead ? 'The documents point to one answer, but a person must decide.' : support ? 'Other documents do not decide which value is right.' : 'The documents do not say what is right. A person must decide.', input: f.title, result: `Waiting for your answer: ${x.options.map((o) => o.label).join(' / ')}.`, evidence: x.evidence, findings: [f.id], question: x.id };
  }

  function apply(s, q, choice) {
    const f = s.findings.find((x) => x.id === q.finding);
    const o = q.options.find((x) => x.id === choice);
    if (!o) throw new Error(`Question ${q.id} has no option "${choice}".`);
    q.status = 'answered';
    q.answer = choice;
    const kind = o.effect.type;
    if (kind === 'accept') { f.open = false; f.settled = { how: 'answer', text: `You decided: ${o.label}.` }; } else if (kind === 'edit' || kind === 'letter') f.pending = q.id;
    else if (kind === 'date-order') {
      f.open = false; f.settled = { how: 'answer', text: `You decided: ${o.label}.` };
      s.dateOrder = o.effect.order;
      for (const t of s.plan) if (['dates', 'languages'].includes(t.tool) && t.state === 'done') { t.state = 'waiting'; t.again = true; t.because = 'You said how the dates are written, so the dates are checked again.'; }
      s.phase = 'act';
    } else if (kind === 'version') {
      f.open = false; f.settled = { how: 'answer', text: `You decided: "${o.effect.keep}" is the right file. "${o.effect.drop}" was put aside.` };
      putAside(s, o.effect.keep, o.effect.drop, f.task);
    } else f.self = true;
    return o;
  }

  // One of two versions is not the document to sign: the plan is made again without it.
  function putAside(s, keep, name, task) {
    s.aside.push(name);
    const out = s.plan.filter((t) => t.files.includes(name) && t.state !== 'dropped' && t.tool !== 'versions');
    for (const f of s.findings) if (!f.settled && out.some((t) => t.id === f.task)) { f.gone = true; f.open = false; f.pending = null; }
    const p = planOf(s);
    s.outside = p.outside;
    s.paper = p.paper;
    const have = new Set(s.plan.filter((t) => t.state !== 'dropped' && !out.includes(t)).map((t) => t.key));
    s.next = plain({ why: `"${keep}" is the right file, so the checks with "${name}" are made again without it.`, add: p.tasks.filter((t) => !have.has(t.key)), drop: out.map((t) => ({ key: t.key, why: `"${name}" was put aside.` })), task });
    s.phase = 'act';
  }

  function makeFixes(s) {
    const taken = new Set(s.fixes.flatMap((x) => x.questions));
    const free = s.questions.filter((q) => q.status === 'answered' && !taken.has(q.id));
    const groups = new Map();
    for (const q of free) {
      const f = s.findings.find((x) => x.id === q.finding);
      const o = q.options.find((x) => x.id === q.answer);
      if (!f || !f.open || !['edit', 'letter'].includes(o.effect.type)) continue;
      const k = o.effect.type === 'edit' ? `copy:${o.effect.file}` : `letter:${o.effect.to}`;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push({ q, f, o });
    }
    for (const [k, l] of [...groups].sort(([a], [b]) => a.localeCompare(b))) {
      const fix = { id: `X${s.fixes.length + 1}`, type: k.startsWith('copy') ? 'copy' : 'letter', status: 'proposed', findings: l.map((x) => x.f.id), titles: l.map((x) => x.f.title), questions: l.map((x) => x.q.id), output: null };
      if (fix.type === 'copy') {
        fix.file = l[0].o.effect.file;
        fix.name = correctedName(fix.file);
        const d = s.docs.find((x) => x.file === fix.file);
        fix.edits = l.flatMap((x) => x.o.effect.edits.map((e) => ({ ...e, finding: x.f.id }))).filter((e, i, all) => all.findIndex((y) => y.at === e.at && y.s < e.e && e.s < y.e) === i)
          .map((e) => ({ ...e, label: d.passages.find((g) => g.id === e.at).label, evidence: evidence(d, e.at, e.s, e.e) }));
      } else {
        fix.to = l[0].o.effect.to;
        const about = [...new Set(l.map((x) => x.o.effect.file).filter(Boolean))].map((n) => C.titleOf(s.docs.find((d) => d.file === n))).filter(Boolean);
        // The other side must not read the minutes, the orders and the rules of the house.
        const mine = new Set(s.docs.filter((d) => isInternal(d) && !l.some((x) => x.o.effect.file === d.file)).map((d) => d.file));
        const kept = l.map((x) => x.f.evidence.filter((e) => !mine.has(e.file)).slice(0, 2));
        const hidden = [...new Set(l.flatMap((x) => x.f.evidence.slice(0, 2)).filter((e) => mine.has(e.file)).map((e) => e.file))];
        fix.letter = letterOf({ goal: s.goal.preset, to: fix.to, about: about.length === 1 ? about[0] : null, today: s.today, hidden, account: l.some((x) => x.f.key.startsWith('account:')), points: l.map((x, i) => ({ finding: x.f.id, text: x.o.effect.text, calc: x.f.calc, evidence: kept[i] })) });
        fix.text = letterText(fix.letter);
        fix.name = `Letter to the ${fix.to}${s.fixes.filter((x) => x.type === 'letter' && x.to === fix.to).length ? ` ${s.fixes.length + 1}` : ''}.docx`;
      }
      s.fixes.push(fix);
    }
  }

  function save(s, kind, name, data, more = {}) {
    let n = name;
    for (let i = 2; s.outputs.some((o) => o.name === n && o.kind !== kind); i++) n = name.replace(/(\.[^.]*)?$/, ` (${i})$1`);
    const old = s.outputs.find((o) => o.name === n);
    const o = { id: old?.id ?? `O${s.outputs.length + 1}`, name: n, kind, size: data.length, ...more };
    if (old) s.outputs[s.outputs.indexOf(old)] = o; else s.outputs.push(o);
    outputs.set(o.id, { name: n, bytes: data });
    return o;
  }

  async function writeCopy(s, fix) {
    const base = { type: 'fix', tool: 'write a corrected copy', title: `Write "${fix.name}"`, why: 'You approved the changes. The original file stays as it is.', input: `${fix.file}: ${plural(fix.edits.length, 'change')}`, findings: fix.findings, fix: fix.id, file: fix.file };
    let r;
    try {
      r = await correctedCopy(bytes.get(fix.file), fix.edits, { now: time() });
    } catch (err) {
      fix.status = 'failed';
      for (const id of fix.findings) { const f = s.findings.find((x) => x.id === id); if (f) { f.pending = null; f.failedFix = true; } }
      return { ...base, result: `The copy could not be written. ${err.reason ?? err.message}` };
    }
    fix.status = 'written';
    fix.failed = r.failed.map((x) => ({ at: x.edit.at, old: x.edit.old, new: x.edit.new, reason: x.reason }));
    fix.output = save(s, 'copy', fix.name, r.bytes, { of: fix.file }).id;
    bytes.set(fix.file, r.bytes);
    const f = s.files.find((x) => x.name === fix.file);
    f.current = fix.name;
    s.reread = fix.file;
    s.phase = 'check';
    return { ...base, result: `${plural(r.applied.length, 'change')} written as tracked changes by "Second Column".${r.failed.length ? ` ${plural(r.failed.length, 'change')} could not be written: ${r.failed.map((x) => x.reason).join(' ')}` : ''}`, evidence: fix.edits.map((e) => e.evidence), output: fix.output };
  }

  async function rereadStep(s) {
    const f = s.files.find((x) => x.name === s.reread);
    const i = s.docs.findIndex((d) => d.file === f.name);
    s.reread = null;
    s.phase = 'act';
    const d = await readFile({ name: f.name, bytes: bytes.get(f.name) });
    if (!d.ok) return { type: 'check', tool: 're-read files', title: `Read "${f.current}" again`, why: 'The agent checks the new file, not its memory of it.', input: f.current, result: `The new copy could not be read: ${d.reason}`, file: f.name };
    s.past.push({ file: f.name, rev: f.rev, doc: s.docs[i] });
    f.rev++;
    f.print = printOf(bytes.get(f.name));
    s.docs[i] = plain({ ...takeFacts(d), rev: f.rev, notes: d.notes.filter((n) => !/^Tracked changes/.test(n)) });
    s.docs = C.markPeople(C.markTwins(s.docs));
    const again = s.plan.filter((t) => t.state === 'done' && t.files.includes(f.name));
    for (const t of again) {
      // Steps that another step had called are called again when they are needed.
      if (t.tool === 'meaning' && !model()) continue; // nothing new to learn without the model
      if (['support', 'find-amendment', 'find-letter'].includes(t.tool) || t.args.child) { t.state = 'dropped'; t.key += `#${f.rev}`; } else { t.state = 'waiting'; t.again = true; t.because = null; }
    }
    const fix = s.fixes.find((x) => x.output && x.file === f.name && x.status === 'written' && !x.checked);
    let back = '';
    if (fix) {
      fix.checked = true;
      const there = fix.edits.filter((e) => s.docs[i].passages.find((g) => g.id === e.at)?.text.includes(e.new)).length;
      back = ` ${there} of ${fix.edits.length} new values stand in the new copy.`;
    }
    return { type: 'check', tool: 're-read files', title: `Read "${f.current}" again`, why: 'The agent checks the new file, not its memory of it.', input: f.current, result: `Read ${plural(d.passages.length, 'passage')} from the new copy.${back} ${plural(again.filter((t) => t.state === 'waiting').length, 'check')} will be made again.`, file: f.name, evidence: fix ? fix.edits.slice(0, 6).map((e) => { const g = s.docs[i].passages.find((x) => x.id === e.at); const at = g ? g.text.indexOf(e.new) : -1; return at < 0 ? e.evidence : evidence(s.docs[i], e.at, at, at + e.new.length); }) : [] };
  }

  async function writeLetter(s, fix) {
    const data = await letterDocx(fix.letter, { now: time() });
    fix.status = 'written';
    const o = save(s, 'letter', fix.name, data, { to: fix.to });
    fix.output = o.id;
    for (const id of fix.findings) { const f = s.findings.find((x) => x.id === id); if (f) { f.pending = null; f.letter = o.name; f.detail = `${f.detail ? f.detail + ' ' : ''}The letter to the ${fix.to} is ready. The point stays open until the answer comes.`; } }
    return { type: 'fix', tool: 'draft a letter', title: `Write "${o.name}"`, why: 'You approved the letter. The agent does not send it.', input: plural(fix.letter.points.length, 'point'), result: `The letter is ready to send by you. ${plural(fix.findings.length, 'point stays', 'points stay')} open until the answer comes.`, evidence: fix.letter.points.flatMap((p) => p.evidence), findings: fix.findings, fix: fix.id, output: o.id };
  }

  async function stopStep(s) {
    s.phase = 'stop';
    s.sheet = plain(signSheet(s));
    const data = await sheetDocx(s.sheet, { now: time() });
    const o = save(s, 'sheet', 'Sign sheet.docx', data);
    s.done = true;
    const x = s.sheet;
    return { type: 'stop', tool: 'write the sign sheet', title: x.verdictText, why: s.stopped === 'limit' ? `The agent stops after ${s.limit} steps.` : x.open.length ? 'The open points need a person or an answer from outside.' : x.verdict === 'send back' ? 'No question is open. The other side has not seen the changes yet.' : 'There is nothing left to check, and no question is open.', input: `${plural(x.checked.length, 'checked point')}, ${plural(x.open.length, 'open point')}, ${x.notes.length ? `${plural(x.notes.length, 'note')}, ` : ''}${plural(x.notChecked.length, 'point')} not checked`, result: x.summary, evidence: x.open.flatMap((l) => l.evidence).slice(0, 6), findings: x.open.map((l) => l.id), output: o.id };
  }

  // ---------- What a person does ----------

  // remember: false answers this time without saving a rule.
  function answer(state, questionId, choice, { remember = true } = {}) {
    const s = copyOf(state);
    const q = s.questions.find((x) => x.id === questionId);
    if (!q || q.status !== 'asked') throw new Error(`Question ${questionId} is not open.`);
    const o = apply(s, q, choice);
    if (s.waiting?.id === questionId) s.waiting = null;
    const e = s.log.find((x) => x.question === questionId);
    if (e) e.answer = o.label;
    if (o.rule && remember) {
      const r = mem.add({ ...o.rule, made: s.today });
      s.rules = mem.list();
      s.inbox.push({ type: 'remember', tool: 'save a rule', title: `Rule ${r.id} is saved`, why: 'Your answer can decide the same question next time. You can delete the rule.', input: q.text, result: r.text, findings: [q.finding], question: q.id });
    }
    return s;
  }

  function approve(state, fixId, yes = true) {
    const s = copyOf(state);
    const x = s.fixes.find((f) => f.id === fixId);
    if (!x || x.status !== 'proposed') throw new Error(`Proposal ${fixId} is not open.`);
    x.status = yes ? 'approved' : 'rejected';
    if (!yes) for (const id of x.findings) { const f = s.findings.find((y) => y.id === id); if (f) { f.pending = null; f.failedFix = true; } }
    if (s.waiting?.id === fixId) s.waiting = null;
    const e = s.log.find((y) => y.fix === fixId);
    if (e) e.answer = yes ? 'Approved' : 'Not approved';
    return s;
  }

  // "This is not a problem." The finding is closed and a rule is saved for the same values.
  function dismiss(state, findingId, reason = '', { remember = true } = {}) {
    const s = copyOf(state);
    const f = s.findings.find((x) => x.id === findingId);
    if (!f) throw new Error(`There is no finding ${findingId}.`);
    f.open = false;
    f.pending = null;
    f.settled = { how: 'dismiss', reason, text: `You marked it as not a problem${reason ? `: ${reason}` : ''}.` };
    for (const q of s.questions) if (q.finding === findingId && q.status === 'asked') { q.status = 'closed'; if (s.waiting?.id === q.id) s.waiting = null; }
    for (const x of s.fixes) {
      if (x.status !== 'proposed' || !x.findings.includes(findingId)) continue;
      x.status = 'closed';
      if (s.waiting?.id === x.id) s.waiting = null;
      x.questions = []; // the other answers go into a new proposal
    }
    if (remember) {
      const r = mem.add({ kind: 'dismiss', text: `${f.title}. ${reason || 'Not a problem.'}`, data: { sign: signOf(f), where: placesOf(f, s.docs) }, made: s.today });
      s.rules = mem.list();
      s.inbox.push({ type: 'remember', tool: 'save a rule', title: `Rule ${r.id} is saved`, why: 'You marked this point as not a problem. In the same documents, with the same values, it will not be asked again.', input: f.title, result: r.text, findings: [f.id] });
    }
    if (s.done) { s.done = false; s.phase = 'fix'; }
    return s;
  }

  // Runs until a person is needed or the end. decide(state) may return a new state instead of waiting.
  async function run(state, { onEvent = null, decide = null } = {}) {
    let s = state;
    for (;;) {
      if (s.waiting && decide) { const n = await decide(s, api); if (!n || n === s) return s; s = n; }
      const r = await next(s);
      if (!r.event) return r.state;
      s = r.state;
      if (onEvent) await onEvent(r.event, s);
    }
  }

  const printOf = (b) => crc32(b).toString(16).padStart(8, '0').toUpperCase();
  const api = {
    start, next, answer, approve, dismiss, run, memory: mem,
    // Bytes of a written file: output(id) -> { name, bytes }
    output: (id) => outputs.get(id) ?? null,
    // Bytes of the file as it was given
    original: (name) => originals.get(name) ?? null,
  };
  return api;
}

// The document that an evidence belongs to: the text can be from before a correction.
export function docOf(state, e) {
  const all = [state.docs.find((d) => d.file === e.file), ...state.past.filter((p) => p.file === e.file).map((p) => p.doc).reverse()].filter(Boolean);
  return all.find((d) => d.passages.find((g) => g.id === e.at)?.text.slice(e.qs, e.qe) === e.quote) ?? all[0] ?? null;
}

const TOOL = {
  words: 'compare figures and words', languages: 'compare both languages', meaning: 'pair the clauses with the language model', table: 'recompute a table', parts: 'recompute parts of the price', own: 'compare totals inside a document', totals: 'compare totals between documents', terms: 'compare the terms', 'invoice-sum': 'add up the invoices',
  shares: 'add up the payment parts', versions: 'compare two versions', 'find-letter': 'look for a letter', said: 'compare letters with the contract',
  'find-amendment': 'look for an amendment', amendment: 'check the amendment', quantities: 'compare quantities', rates: 'compare prices in the text', priced: 'look for prices that met nothing', loose: 'compare values that met nothing', alike: 'compare one thing with two names', typo: 'look for numbers that are almost the same', conditions: 'compare the conditions in the text', persons: 'compare the people in the papers', annexes: 'look for the annexes', textqty: 'compare text with a table', counts: 'compare counted things', log: 'add up a log', trip: 'compare the days of a trip', each: 'compare rows with the number of people', loads: 'compare a load', headcount: 'compare headcount with the list', names: 'compare names', parties: 'compare names of the parties', dates: 'check dates', references: 'compare references', policy: 'check against the policy', blanks: 'find blanks', support: 'look for a third place',
};
export { TOOL as TOOLS };
