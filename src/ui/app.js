// The page: a desk with the documents, the agent's steps, the slip for the person and the sign sheet.

import { docOf, createMemory, GOALS, readGoal, goalLimits, nameOf } from '../core/index.js';
import { $, h, say, calm, wide, plural, saveFile } from './el.js';
import { FOLDERS, openDemo, takeFiles, dropped, MAX_FILES } from './folders.js';
import { drawDoc, writtenEdits, plannedEdits } from './page.js';
import { createBench } from './bench.js';
import { createLog, drawPlan, toneOf, byModel } from './log.js';
import { drawQuestion, drawFix, closeSlip } from './slip.js';
import { drawDock, drawSheet } from './sheet.js';
import { createRemote } from './remote.js';
import { createModel } from './model.js';
import { MODEL } from './config.js';
import { pace } from './pace.js';

const store = (() => { try { localStorage.getItem('x'); return localStorage; } catch { return null; } })();
const memory = createMemory(store);
// The help has words for both cases. Those of the other case leave the page.
for (const n of document.querySelectorAll('[data-with-model]')) if ((n.dataset.withModel === 'yes') === MODEL) n.hidden = false; else n.remove();
if (!MODEL) for (const id of ['model-line', 'wait']) $(id).remove();
const model = MODEL ? createModel({ tell }) : null;
const desk = createRemote(memory, model);

const app = {
  folder: null, // { name, demo, id }
  files: [], left: [], docs: new Map(), state: null,
  running: false, paused: false, speed: 'normal', timer: 0, turn: 0, busy: false,
  follow: true, view: 'start', last: null, // last: the event that the bench shows
  fromSheet: null, // the quote on the sign sheet that brought a person to this page
};

const root = $('app');
const bench = createBench({ bench: $('bench'), front: $('front'), svg: $('thread') });
const log = createLog({ list: $('log'), panel: $('log-panel'), onShow: (event, e) => look([e], { event }), onSave: save });

// ---------- Start: the four folders and your own files ----------

for (const f of FOLDERS) {
  $('folders').append(h('li', null, h('button.folder', { type: 'button', data: { folder: f.id }, 'aria-describedby': `about-${f.id}`, onclick: () => openFolder(f) },
    h('span.tab', { 'aria-hidden': 'true' }, f.id),
    h('span.sheets', { 'aria-hidden': 'true' }, f.files.slice(0, 3).reverse().map((n) => h('i', null, n.replace(/\.[a-z]+$/, '')))),
    h('span.cover', null, h('span.name', null, f.name), h('span.inside', { id: `about-${f.id}` }, f.about), h('span.meta', null, `${plural(f.files.length, 'file')}. Invented data.`)))));
}

function notice(text) { $('start-notice').textContent = text; if (text) $('start-notice').scrollIntoView({ block: 'nearest' }); }

async function openFolder(f) {
  const turn = ++app.turn;
  notice('');
  try {
    const files = await openDemo(f);
    if (turn === app.turn) await layOut(files, { name: f.name, demo: true, id: f.id, goal: f.goal });
  } catch (e) { notice(`The folder was not opened. ${e.message}`); }
}
async function openOwn(list) {
  if (!list.length) { notice('There are no files to read.'); return; }
  const turn = ++app.turn;
  notice('Reading the files.');
  try {
    const { files, left } = await takeFiles(list);
    if (turn !== app.turn) return;
    if (!files.length) { notice('There are no files to read.'); return; }
    await layOut(files, { name: 'Your folder', demo: false, id: null, goal: 'sign' }, left);
  } catch (e) { notice(`The files were not opened. ${e.message}`); show('start'); }
}

async function layOut(files, folder, left = []) {
  stop();
  const turn = app.turn;
  const { names, docs, ahead } = await desk.read(files);
  if (turn !== app.turn) return;
  model?.ahead(ahead);
  Object.assign(app, { files, left, folder, names, docs: new Map(names.map((n, i) => [n, docs[i]])), state: null, last: null, follow: true });
  notice('');
  $('left-out').textContent = left.length ? `The agent takes ${MAX_FILES} files at a time. Left out: ${left.slice(0, 5).join(', ')}${left.length > 5 ? ` and ${left.length - 5} more` : ''}. The sign sheet will name them.` : '';
  $('left-out').hidden = !left.length;
  resetRun();
  setGoal(folder.goal);
  $('goal-text').value = '';
  readOwnGoal();
  $('where').hidden = false;
  $('where').replaceChildren(h('b', null, folder.name), folder.demo ? ' Invented data' : '');
  drawSpread(true);
  show('spread');
  scrollTo({ top: 0, behavior: 'instant' });
  $('go').focus({ preventScroll: true });
  tell(`${plural(files.length, 'document')} on the desk. Choose the goal and start the agent.`);
}

// ---------- What is on the desk ----------

function show(view) {
  app.view = view;
  root.dataset.view = view === 'start' ? 'start' : 'desk';
  $('start').hidden = view !== 'start';
  $('desk').hidden = view === 'start';
  $('side').hidden = view === 'start';
  $('spread').hidden = view !== 'spread';
  $('bench').hidden = view !== 'front';
  $('strip').hidden = view !== 'front';
  if (view === 'start') { $('where').hidden = true; drawDock(null); }
  if (view === 'front') bench.draw();
}

const docNow = (name) => app.state?.docs.find((d) => d.file === name) ?? app.docs.get(name);
const fileNow = (name) => app.state?.files.find((f) => f.name === name) ?? { name, status: 'waiting' };
const shortName = (name) => { const d = app.state?.docs.find((x) => x.file === name); return d?.type && d.type !== 'unknown' ? `${nameOf(d)[0].toUpperCase()}${nameOf(d).slice(1)}${d.number ? ` ${d.number.code}` : ''}` : name.replace(/\.[a-z]+$/i, ''); };
const openIn = (name) => app.state?.findings.filter((f) => f.open && !f.gone && f.evidence.some((e) => e.file === name)).length ?? 0;

function thumb(name, { now = false, marks = [] } = {}) {
  const d = docNow(name);
  const f = fileNow(name);
  const type = f.type ? shortName(name) : null;
  const n = openIn(name);
  return [
    h('span.thumb-page', { 'aria-hidden': 'true', inert: true }, d?.ok === false ? h('span.unread', null, d.reason) : drawDoc(d, { marks, max: 36 })),
    h('span.thumb-text', null, h('span.thumb-name', null, h('bdi', null, f.current ?? name)), h('span.thumb-type', null, d?.ok === false ? 'Not read' : type ?? (now ? 'reading' : '')), n ? h('span.thumb-open', null, `${n} open`) : null),
  ];
}
function drawSpread(fresh = false, at = null, marks = []) {
  const box = $('spread');
  box.dataset.n = app.names.length;
  if (fresh || box.children.length !== app.names.length) {
    box.replaceChildren(...app.names.map((n) => h('button.thumb', { type: 'button', data: { file: n }, onclick: () => openPage(n) }, thumb(n))));
    if (!calm()) [...box.children].forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(40px) rotate(-2deg)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: i * 55, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' }));
  } else for (const el of box.children) {
    const now = el.dataset.file === at;
    if (now || el.dataset.now === 'yes' || at === null) el.replaceChildren(...thumb(el.dataset.file, { now, marks: now ? marks : [] }));
    el.dataset.now = now ? 'yes' : '';
    if (now) {
      const page = el.querySelector('.thumb-page');
      const m = page.querySelector('mark');
      if (m) page.scrollTop += m.getBoundingClientRect().top - page.getBoundingClientRect().top - page.clientHeight * 0.4;
      if (box.scrollHeight > box.clientHeight + 4) el.scrollIntoView({ block: 'nearest' });
    }
  }
}
function drawStrip(front) {
  $('strip').replaceChildren(
    h('div.strip-docs', { data: { many: app.names.length > 7 ? 'yes' : '' }, role: 'group', 'aria-label': 'Documents in the folder' }, app.names.map((n) => {
      const k = openIn(n);
      const f = fileNow(n);
      const el = h('button.doc-tab', { type: 'button', title: f.current ?? n, 'aria-pressed': String(front.includes(n)), data: { bad: f.status === 'unreadable' ? 'yes' : '' }, onclick: () => openPage(n) }, h('span', null, shortName(n)), k ? h('b', null, h('span.only-read', null, 'open points: '), k) : null);
      el.style.flexShrink = Math.max(0, shortName(n).length - 9); // short names stay whole
      return el;
    })),
    app.follow ? '' : app.fromSheet ? h('button.btn.small-btn.follow', { type: 'button', id: 'follow', onclick: backToSheet }, 'Back to the sign sheet')
      : h('button.btn.small-btn.follow', { type: 'button', id: 'follow', onclick: backToAgent }, app.state?.waiting ? (app.state.waiting.type === 'question' ? 'Back to the question' : 'Back to the proposal') : app.last ? 'Back to the agent' : 'All documents'));
  const row = $('strip').firstChild;
  const on = row.querySelector('[aria-pressed="true"]');
  if (on && row.scrollWidth > row.clientWidth) row.scrollLeft = on.offsetLeft - row.offsetLeft - 8;
}
function backToAgent() {
  app.follow = true;
  if (app.state?.waiting) $('slip').hidden = false;
  if (app.last) followEvent(app.last, true);
  // A step without passages draws nothing: then the folder is the place to go back to.
  if (!app.last || (app.view === 'front' && $('follow'))) backToSpread();
  if (!app.state?.waiting) return;
  $('slip-title').focus({ preventScroll: true });
  if (!wide()) $('slip').scrollIntoView({ block: 'end', behavior: 'instant' });
}
function backToSpread() { drawSpread(false, null); show('spread'); }

const onFront = () => bench.papers().map((p) => p.key.replace(/#[ab]$/, ''));

// A page that a person opens by hand.
function openPage(name) {
  const d = docNow(name);
  if (!d || d.ok === false) return;
  app.follow = false;
  bench.show({ pages: [page(name, [])], tone: null });
  drawStrip([name]);
  show('front');
  bench.show(bench.view());
}
// Passages that a person wants to see: from the log, the slip or the sheet.
// asked: the quote that was pressed, when its pair is shown with it. from: its button on the sheet.
function look(list, { event = null, finding = null, asked = list[0], from = null } = {}) {
  app.fromSheet = from;
  closeSheet();
  app.follow = false;
  const f = finding ?? (event && list.length > 1 ? state().findings.find((x) => event.findings.includes(x.id)) : null);
  present(list, { finding: f, tone: list.length > 1 ? toneFor(f) : null, force: list.length === 1 || f?.note || byModel(f) ? 'look' : null, here: asked });
  // The slip would cover the page that a person wants to read. It comes back with the button above the page.
  if (state()?.waiting) $('slip').hidden = true;
  requestAnimationFrame(() => { if (bench.view()) bench.show(bench.view(), { quick: true }); });
  $('follow')?.focus({ preventScroll: true });
  if (!wide()) scrollTo({ top: 0, behavior: 'instant' });
}
const state = () => app.state;
const toneFor = (f) => (!f ? null : f.status === 'explained' ? 'agree' : f.note || byModel(f) ? null : f.open || ['disagrees', 'to look at'].includes(f.status) ? 'conflict' : null);

const live = (e) => { const d = docOf(app.state, e); return d && d === docNow(e.file); };
// Words that a correction has replaced: the clause is still at its place, only the words are not. Its frame shows where to look.
const placeOf = (e) => (docNow(e.file)?.passages.some((g) => g.id === e.at) ? { at: e.at, s: 0, e: 0, tone: 'look', here: true } : null);

// One page with everything that is known about it now.
function page(name, marks, edits = null) {
  const st = app.state;
  const f = fileNow(name);
  const d = docNow(name);
  const all = [...marks];
  if (st) for (const x of st.findings) if (x.open && !x.gone) for (const e of x.evidence) if (e.file === name && live(e)) all.push({ at: e.at, s: e.s, e: e.e, tone: byModel(x) ? 'look' : 'open' });
  const written = st?.fixes.filter((x) => x.type === 'copy' && x.status === 'written' && x.file === name && x.output) ?? [];
  // Changes of one correction can be shown at their place. After a second correction the places have moved, so the last one is shown.
  // Until the agent has read the new copy, the page still holds the old words: the changes are shown as before.
  const last = written.length && f.current ? written[written.length - 1].edits : [];
  const done = st?.reread === name ? plannedEdits(last) : writtenEdits(last);
  return { key: name, file: f.current ?? name, title: f.current ?? name, note: f.current ? 'Changes in blue' : d.type ? shortName(name) : '', doc: d, marks: all, edits: edits ?? done };
}

// Where a passage stands on its page from left to right: 0..1.
function across(e) {
  const d = docOf(app.state, e);
  const g = d?.passages.find((x) => x.id === e.at);
  const cols = d?.tables.find((x) => x.id === g?.table)?.cols;
  return cols ? (g.c - 0.5) / cols : 0.5;
}

// Puts one or two passages on the front of the desk and joins them.
function present(list, { finding = null, tone = null, force = null, edits = null, quick = false, here = null } = {}) {
  const ev = list.filter(Boolean);
  // The page whose passage is nearer to its right side lies on the left, so the line crosses as little text as possible.
  const files = [...new Set(ev.map((e) => e.file))].slice(0, 2).map((n) => [n, across(ev.find((e) => e.file === n))]).sort((x, y) => y[1] - x[1]).map(([n]) => n);
  const mark = (e, i) => ({ at: e.at, s: e.s, e: e.e, tone: force ?? (tone === 'conflict' ? (finding?.kind === 'clause-alone' && i === 1 ? 'gap' : 'conflict') : 'agree'), end: tone && i < 2 ? 'ab'[i] : force ? 'a' : null, here: !!here });
  const marks = ev.map((e, i) => (live(e) ? mark(e, i) : here ? placeOf(e) : null));
  const pages = files.map((n) => page(n, marks.filter((m, i) => m && ev[i].file === n), edits && edits.file === n ? edits.list : null));
  // Above the page stands the place that a person asked for.
  const where = (e) => (live(e) ? e.label : `${e.label}. A correction has changed the words.`);
  if (here) for (const p of pages) { p.note = where(here.file === p.key ? here : ev.find((e) => e.file === p.key)); p.ends = { a: where(ev[0]), b: where(ev[1] ?? ev[0]) }; }
  if (app.view !== 'front') show('front');
  bench.show({ pages, tone: tone && ev.length > 1 ? tone : null }, { quick });
  drawStrip(files);
}

// The passages of a step.
function followEvent(event, quick = false) {
  const st = app.state;
  app.last = event;
  if (event.type === 'goal' || event.type === 'plan') { if (app.view === 'spread') drawSpread(false, null); return; }
  if (event.type === 'look') { drawSpread(false, event.file, event.evidence.map((e) => ({ at: e.at, s: e.s, e: e.e, tone: 'look' }))); if (app.view !== 'spread') show('spread'); return; }
  const found = event.findings.map((id) => st.findings.find((x) => x.id === id)).filter(Boolean);
  const opt = { quick };
  if (event.type === 'fix' && event.fix) {
    const fix = st.fixes.find((x) => x.id === event.fix);
    if (fix.type === 'copy') {
      const list = fix.edits.map((e) => e.evidence);
      if (fix.status === 'written') { bench.show({ pages: [page(fix.file, [])], tone: null }, opt); drawStrip([fix.file]); if (app.view !== 'front') show('front'); return; }
      present([list[0]], { ...opt, force: 'look', edits: { file: fix.file, list: plannedEdits(fix.edits) } });
      return;
    }
  }
  if (event.file && event.type === 'check' && !event.task) { bench.show({ pages: [page(event.file, [])], tone: null }, opt); drawStrip([event.file]); if (app.view !== 'front') show('front'); return; }
  const bad = found.find((f) => ['disagrees', 'to look at'].includes(f.status) && f.open && f.evidence.length) ?? null;
  const why = bad ?? found.find((f) => f.status === 'explained' && f.evidence.length > 1) ?? null;
  if (why) {
    let pair = why.evidence.slice(0, 2);
    if (why.status === 'explained' && why.explainedBy?.length) {
      const by = why.evidence.find((e) => why.explainedBy.includes(e.file));
      const other = [...why.evidence].reverse().find((e) => !why.explainedBy.includes(e.file));
      if (by && other) pair = [by, other];
    }
    present(pair, { ...opt, finding: why, tone: toneFor(why), force: byModel(why) ? 'look' : null });
    return;
  }
  // A doubt: the two places side by side, without the red line of a conflict.
  const doubt = found.find((f) => f.note && f.evidence.length);
  if (doubt) { present(doubt.evidence.slice(0, 2), { ...opt, finding: doubt, force: 'look' }); return; }
  if (event.evidence.length) {
    // Agreement: two documents side by side, the places in green, without a line.
    const files = [...new Set(event.evidence.map((e) => e.file))].slice(0, 2);
    present(event.evidence.filter((e) => files.includes(e.file)).slice(0, 8), opt);
    return;
  }
  const task = st.plan.find((t) => t.id === event.task);
  if (event.type === 'act' && task) { const files = task.files.slice(0, 2); bench.show({ pages: files.map((n) => page(n, [])), tone: null }, opt); drawStrip(files); if (app.view !== 'front') show('front'); }
}

// ---------- The run ----------

function resetRun() {
  log.clear();
  Object.assign(app, { fromSheet: null, last: null, follow: true });
  closeSlip($('slip'));
  closeSheet(false);
  $('sheet-body').replaceChildren();
  $('sheet-toggle').hidden = true;
  $('goal').hidden = false;
  $('controls').hidden = true;
  $('run').hidden = true;
  $('again').hidden = true;
  root.dataset.run = 'no';
  tab('log');
  drawDock(null);
  showRules();
}
function stop() { clearTimeout(app.timer); app.running = false; app.busy = false; app.turn++; desk.drop(); }

async function start() {
  stop();
  const turn = app.turn;
  const own = $('goal-text').value.trim();
  model?.fresh();
  let first;
  try { first = await desk.start(app.files, app.left, own || app.goal); } catch (e) { if (turn === app.turn) $('goal-read').textContent = `The agent did not start: ${e.message}`; return; }
  if (turn !== app.turn) return;
  resetRun();
  app.state = first;
  Object.assign(app, { running: true, paused: false, follow: true, last: null });
  $('goal').hidden = true;
  $('controls').hidden = false;
  $('run').hidden = false;
  $('again').hidden = false;
  root.dataset.run = 'yes';
  drawSpread(true);
  show('spread');
  update();
  toDesk();
  $('pause').focus({ preventScroll: true });
  tick();
}

// On a small screen the desk is above the buttons: bring it into view.
function toDesk() { if (!wide()) scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); }

function later(ms) { clearTimeout(app.timer); if (app.running && !app.paused) app.timer = setTimeout(tick, ms); }

async function tick() {
  clearTimeout(app.timer);
  if (!app.running || app.busy || app.state.done || app.state.waiting) return;
  const turn = app.turn;
  app.busy = true;
  let r;
  try { r = await desk.next(app.state); } catch (e) {
    if (turn !== app.turn) return;
    app.busy = false; app.running = false;
    log.note(`The agent stopped because of an error: ${e.message}. Press "Start again".`, true);
    update();
    return;
  }
  if (turn !== app.turn) return;
  app.busy = false;
  app.state = r.state;
  const event = r.event;
  if (event) {
    log.add(event, app.state);
    // A question or a proposal always brings its passages to the front.
    if (app.state.waiting) app.follow = true;
    if (app.follow) followEvent(event); else { app.last = event; }
    announce(event);
  }
  update(event);
  if (app.state.waiting) { ask(); return; }
  if (app.state.done) { finish(); return; }
  later(event ? pace(event, app.state, toneOf(event, app.state), app.speed) : 0);
}

function update(event = null) {
  const st = app.state;
  drawDock(st);
  drawPlan(st, { cells: $('plan-cells'), line: $('plan-say'), panel: $('plan-panel'), current: event?.task ?? null });
  const wait = !!st.waiting;
  $('pause').disabled = wait || st.done || !app.running;
  $('pause').replaceChildren(app.paused ? 'Continue' : 'Pause');
  $('next').disabled = wait || st.done || !app.running;
  $('now').replaceChildren(...(event ? [h('span.k', null, `Step ${event.n} `), h('span', null, say(event.title))] : []));
  root.dataset.wait = wait ? 'yes' : 'no';
}

// ---------- A person decides ----------

function ask() {
  const st = app.state;
  const w = st.waiting;
  const slip = $('slip');
  if (w.type === 'question') {
    const q = st.questions.find((x) => x.id === w.id);
    const f = st.findings.find((x) => x.id === q.finding);
    drawQuestion(slip, q, f, { swap: q.evidence.length > 1 && onFront().length > 1 && onFront()[0] === q.evidence[1].file && q.evidence[0].file !== q.evidence[1].file, onAnswer: (o, keep) => decide(() => desk.answer(app.state, q.id, o, { remember: keep }), (e) => e.question === q.id), onShow: (e) => look([e]) });
  } else {
    const fix = st.fixes.find((x) => x.id === w.id);
    drawFix(slip, fix, st, {
      onApprove: (yes) => decide(() => desk.approve(app.state, fix.id, yes), (e) => e.fix === fix.id),
      onShow: (e) => look([e]),
      onEdit: (i) => present([fix.edits[i].evidence], { force: 'look', edits: { file: fix.file, list: plannedEdits(fix.edits) } }),
    });
  }
  // The slip takes room from the pages: put the passages back in view.
  requestAnimationFrame(() => { if (bench.view()) bench.show(bench.view(), { quick: true }); });
  const title = $('slip-title');
  title.focus({ preventScroll: true });
  if (!wide()) slip.scrollIntoView({ block: 'end', behavior: calm() ? 'auto' : 'smooth' });
}
async function decide(act, of) {
  if (app.busy) return; // a second click on the same slip
  const turn = app.turn;
  app.busy = true;
  let next;
  try { next = await act(); } catch (e) { if (turn === app.turn) { app.busy = false; log.note(`Your answer was not saved: ${e.message}. Press "Start again".`, true); } return; }
  if (turn !== app.turn) return;
  app.busy = false;
  app.state = next;
  const event = app.state.log.find(of);
  if (event) log.answered(event);
  closeSlip($('slip'));
  app.follow = true;
  update();
  showRules();
  drawStrip(onFront());
  toDesk();
  $(app.paused ? 'next' : 'pause').focus({ preventScroll: true });
  later(app.speed === 'none' ? 0 : 260);
}

function finish() {
  app.running = false;
  const slow = app.speed === 'none' || calm() ? 0 : 900;
  update(app.last);
  $('sheet-toggle').hidden = false;
  drawSheet($('sheet-body'), app.state, {
    onSave: save, print: () => print(),
    onShow: (l, { asked, alone = false, from }) => { const f = app.state.findings.find((x) => x.id === l.id); const pair = alone ? [asked] : l.evidence.slice(0, 2); look(pair.filter(live).length ? pair : [asked], { finding: f, asked, from }); },
    onDismiss: async (id, reason, remember) => { const turn = app.turn; const next = await desk.dismiss(app.state, id, reason, { remember }); if (turn !== app.turn) return; app.state = next; app.running = true; app.paused = false; app.fromSheet = null; app.follow = true; closeSheet(false); $('sheet-toggle').hidden = true; update(); showRules(); $('pause').focus({ preventScroll: true }); later(200); },
  });
  const turn = app.turn;
  setTimeout(() => { if (turn === app.turn && app.state?.done) openSheet(); }, slow);
}

async function save(id) { const o = await desk.output(id); if (o) saveFile(o.name, o.bytes); }

// ---------- The sheet ----------

function openSheet(focus = true) {
  $('sheet-body').hidden = false;
  $('sheet').dataset.open = 'yes';
  $('sheet-toggle').setAttribute('aria-expanded', 'true');
  $('sheet-toggle').firstChild.textContent = 'Back to the desk';
  $('sheet-body').scrollTop = 0;
  if (focus) $('sheet-title').focus({ preventScroll: true });
  if (!wide()) $('sheet').scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' });
}
// Back to the quote that was pressed, not to the top of a long sheet.
function backToSheet() {
  const from = app.fromSheet;
  openSheet(false);
  if (!from?.isConnected) return;
  // On a wide screen only the sheet moves. scrollIntoView would push the whole page up with it.
  const body = $('sheet-body');
  if (wide()) body.scrollTop += from.getBoundingClientRect().top - body.getBoundingClientRect().top - (body.clientHeight - from.offsetHeight) / 2;
  else from.scrollIntoView({ block: 'center', behavior: 'instant' });
  from.focus({ preventScroll: true });
}
function closeSheet() {
  $('sheet').dataset.open = 'no';
  $('sheet-body').hidden = true;
  $('sheet-toggle').setAttribute('aria-expanded', 'false');
  $('sheet-toggle').firstChild.textContent = 'Open the sheet';
}

// ---------- Goal ----------

const GO = { sign: 'Get this folder ready to sign', pay: 'Get this folder ready to pay', languages: 'Compare both languages' };
for (const [key, g] of Object.entries(GOALS)) {
  $('presets').append(h('label.preset', null, h('input', { type: 'radio', name: 'goal', value: key, onchange: () => { setGoal(key); $('goal-text').value = ''; readOwnGoal(); } }), h('span', null, h('b', null, g.text), h('span.small', null, g.says))));
}
function setGoal(key) {
  app.goal = key;
  for (const x of $('presets').querySelectorAll('input')) x.checked = x.value === key;
  $('go').textContent = GO[key];
}
function readOwnGoal() {
  const text = $('goal-text').value.trim();
  const g = text ? readGoal(text) : null;
  $('goal-read').textContent = !g ? '' : g.how === 'default' ? 'No known goal in this text. The agent will check if the folder is ready to sign.' : `The agent reads this as: ${GOALS[g.preset].text} ${goalLimits(g)}`.trim();
  if (g) setGoal(g.preset);
}
$('goal-text').addEventListener('input', readOwnGoal);
$('goal').addEventListener('submit', (e) => { e.preventDefault(); start(); });

// ---------- Rules ----------

function showRules() {
  const rules = memory.list();
  $('open-rules').textContent = rules.length ? `Remembered rules (${rules.length})` : 'Remembered rules';
  $('rules-list').replaceChildren(...(rules.length ? rules.map((r) => h('li', null, h('span', null, h('b', null, r.id), ' ', say(r.text), r.made ? h('span.small', null, ` Saved ${r.made}.`) : null),
    h('button.btn.small-btn', { type: 'button', 'aria-label': `Delete rule ${r.id}`, onclick: () => { memory.remove(r.id); showRules(); $('rules-close').focus(); } }, 'Delete')))
    : [h('li.empty', null, 'There are no rules yet. The agent saves one when your answer can be used again.')]));
}
$('open-rules').addEventListener('click', () => { showRules(); $('rules').showModal(); });
$('rules-close').addEventListener('click', () => $('rules').close());
$('rules').addEventListener('click', (e) => { if (e.target === $('rules')) $('rules').close(); });

// ---------- Buttons ----------

$('home').addEventListener('click', () => { stop(); closeSheet(); closeSlip($('slip')); app.state = null; root.dataset.run = 'no'; show('start'); scrollTo({ top: 0 }); $('folders').querySelector('button').focus({ preventScroll: true }); });
$('again').addEventListener('click', () => { stop(); app.state = null; resetRun(); setGoal(app.goal); drawSpread(true); show('spread'); toDesk(); $('go').focus({ preventScroll: true }); });
$('pause').addEventListener('click', () => { app.paused = !app.paused; $('pause').textContent = app.paused ? 'Continue' : 'Pause'; if (app.paused) clearTimeout(app.timer); else tick(); });
$('next').addEventListener('click', () => { if (!app.paused) { app.paused = true; $('pause').textContent = 'Continue'; } tick(); });
$('sheet-toggle').addEventListener('click', () => ($('sheet').dataset.open === 'yes' ? closeSheet() : openSheet(false)));

for (const [key, name] of [['normal', 'Normal'], ['fast', 'Fast'], ['none', 'No pauses']]) $('speed').append(h('label', null, h('input', { type: 'radio', name: 'speed', value: key, checked: key === 'normal', onchange: () => { app.speed = key; if (app.running && !app.paused && !app.busy) later(0); } }), h('span', null, name)));

function tab(which) {
  for (const k of ['log', 'plan']) { const on = k === which; $(`tab-${k}`).setAttribute('aria-selected', String(on)); $(`tab-${k}`).tabIndex = on ? 0 : -1; $(`${k}-panel`).hidden = !on; }
  if (which === 'log') log.down();
}
for (const k of ['log', 'plan']) {
  $(`tab-${k}`).addEventListener('click', () => tab(k));
  $(`tab-${k}`).addEventListener('keydown', (e) => { if (['ArrowLeft', 'ArrowRight'].includes(e.key)) { const o = k === 'log' ? 'plan' : 'log'; tab(o); $(`tab-${o}`).focus(); } });
}

// ---------- Files ----------

$('pick-files').addEventListener('click', () => $('in-files').click());
$('pick-folder').addEventListener('click', () => $('in-folder').click());
for (const id of ['in-files', 'in-folder']) $(id).addEventListener('change', (e) => { const l = [...e.target.files]; e.target.value = ''; openOwn(l); });
let depth = 0;
const hasFiles = (e) => [...(e.dataTransfer?.types ?? [])].includes('Files');
addEventListener('dragenter', (e) => { if (hasFiles(e)) { depth++; $('drop').hidden = false; } });
addEventListener('dragleave', (e) => { if (hasFiles(e) && --depth <= 0) { depth = 0; $('drop').hidden = true; } });
addEventListener('dragover', (e) => { if (hasFiles(e)) e.preventDefault(); });
addEventListener('drop', async (e) => {
  if (!hasFiles(e)) return;
  e.preventDefault();
  depth = 0;
  $('drop').hidden = true;
  try { openOwn(await dropped(e.dataTransfer)); } catch (x) { notice(`The files were not opened. ${x.message}`); }
});

// ---------- For screen readers: the steps that matter ----------

function tell(text) { $('live').textContent = text; }
function announce(event) {
  const tone = toneOf(event, app.state);
  if (event.type === 'plan' || event.type === 'replan' || event.type === 'stop') tell(`${event.title}. ${event.type === 'plan' ? '' : event.result}`);
  else if (tone === 'conflict') tell(`Does not agree: ${event.result}`);
}

showRules();
show('start');
// The page is on the screen before the download of the model begins.
if (model) requestAnimationFrame(() => setTimeout(() => (window.requestIdleCallback ?? setTimeout)(() => model.early()), 300));
