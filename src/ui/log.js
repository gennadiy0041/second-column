// The right side: one line for each step, opening to its reason, and the plan.

import { h, icon, say, plural } from './el.js';

const ICON = { goal: 'goal', look: 'look', plan: 'plan', act: 'agree', replan: 'replan', ask: 'ask', fix: 'fix', check: 'check', remember: 'remember', stop: 'stop' };
const WORD = { doubt: 'a question', agree: 'agrees', conflict: 'does not agree', open: 'still open', note: 'worth a look', explained: 'explained', unknown: 'could not check' };
export const NAME = { goal: 'goal', look: 'look', plan: 'plan', act: 'check', replan: 'new plan', ask: 'question', fix: 'fix', check: 'check again', remember: 'rule', stop: 'stop' };

// A point that only the language model raises. It is a question for a person and never shown as a mistake.
export const byModel = (f) => !!f?.data?.model;

// How a step ended, by its findings: conflict > doubt > note > unknown > explained > agree. A note is a doubt that does not stop the signature.
export function toneOf(event, state) {
  if (!['act', 'check'].includes(event.type)) return null;
  const f = event.findings.map((id) => state.findings.find((x) => x.id === id)).filter(Boolean);
  if (f.some((x) => x.status === 'disagrees' || x.status === 'to look at')) return f.some((x) => x.open && !byModel(x)) ? 'conflict' : f.some((x) => x.open) ? 'doubt' : f.some((x) => x.note) ? 'note' : 'agree';
  if (f.length && f.every((x) => x.status === 'could not check' || x.status === 'not found')) return 'unknown';
  if (f.some((x) => x.status === 'explained')) return 'explained';
  return f.length || /agree|same|fit|add up|No difference|No blank|one total/i.test(event.result) ? 'agree' : null;
}

export function quoteOf(e, onShow = null) {
  const place = h('span.place', null, h('span', null, h('bdi', null, e.file), `, ${e.label}`), onShow ? ' ' : null, onShow ? h('span.go', null, 'Show in the document') : null);
  const before = e.quote.slice(0, Math.max(0, e.s - e.qs));
  const after = e.quote.slice(Math.max(0, e.e - e.qs));
  const words = h('span.words', { dir: e.dir, lang: e.lang === 'ar' ? 'ar' : e.lang === 'en' ? 'en' : null }, before === e.quote ? e.quote : [before, h('b', null, e.quote.slice(before.length, e.quote.length - after.length)), after]);
  return onShow ? h('button.quote', { type: 'button', onclick: (x) => onShow(e, x.currentTarget) }, words, place) : h('div.quote', null, words, place);
}

export function createLog({ list, panel, onShow, onSave }) {
  let stick = true;
  let last = null;
  let auto = false;
  panel.addEventListener('scroll', () => { if (!auto) stick = panel.scrollHeight - panel.scrollTop - panel.clientHeight < 60 || (!!last && Math.abs(last.offsetTop - list.offsetTop - panel.scrollTop) < 30); });
  // The new step stays in view from its title, also when it is longer than the panel.
  const down = () => {
    if (!stick) return;
    auto = true;
    const top = last ? last.offsetTop - list.offsetTop : Infinity;
    panel.scrollTop = Math.min(panel.scrollHeight - panel.clientHeight, top);
    requestAnimationFrame(() => { auto = false; });
  };

  function add(event, state) {
    const tone = toneOf(event, state);
    if (last && !last.dataset.kept) last.querySelector('details').open = false;
    const output = event.output && state.outputs.find((o) => o.id === event.output);
    const shown = 2;
    const more = event.evidence.length - shown;
    const fix = event.type === 'fix' && !event.output ? state.fixes.find((x) => x.id === event.fix && x.type === 'copy' && x.status === 'proposed') : null;
    const details = h('details', { open: true },
      h('summary', null, h('span.no', null, event.n), icon(tone === 'doubt' ? 'look' : ['conflict', 'note', 'unknown'].includes(tone) ? tone : ICON[event.type]),
        h('span.title', null, say(event.title), tone && tone !== 'agree' ? h('span.tag', null, ` ${WORD[tone]}`) : null)),
      h('div.why', null,
        event.why ? h('p', null, h('span.k', null, 'Why '), say(event.why)) : null,
        fix ? h('ul.changes', null, fix.edits.map((e) => { const a = { dir: e.evidence.dir, lang: e.evidence.lang === 'ar' ? 'ar' : null }; return h('li', null, h('del', a, e.shown[0]), ' ', h('ins', a, e.shown[1])); })) : event.result ? h('p.result', null, h('span.k', null, 'Result '), say(event.result)) : null,
        event.type === 'plan' && event.added.length ? h('ol.planned', null, event.added.map((t) => h('li', null, say(t)))) : null,
        event.dropped.length ? h('p', null, h('span.k', null, 'Dropped '), say(event.dropped.join('; '))) : null,
        output ? h('button.btn.small-btn', { type: 'button', onclick: () => onSave(output.id) }, icon('down'), h('span', null, `Download ${output.name}`)) : null,
        event.evidence.length && !['ask', 'fix', 'stop', 'remember'].includes(event.type) ? h('div.quotes', null, event.evidence.slice(0, shown).map((e) => quoteOf(e, (x) => onShow(event, x))), more > 0 ? h('p.small', null, `and ${plural(more, 'more place')}`) : null) : null));
    details.querySelector('summary').addEventListener('click', () => { li.dataset.kept = '1'; });
    const li = h('li.step', { data: { type: event.type, tone: tone ?? '', n: event.n } }, details);
    list.append(li);
    last = li;
    down();
  }
  // The answer of a person stands under the question.
  function answered(event) {
    const li = list.querySelector(`[data-n="${event.n}"]`);
    if (!li || !event.answer || li.querySelector('.answer')) return;
    li.append(h('p.answer', null, h('span.k', null, 'You: '), say(event.answer)));
    li.querySelector('details').open = false;
    down();
  }
  const note = (text, bad = false) => { list.append(h('li.step', { data: { type: 'note', tone: bad ? 'conflict' : '' } }, h('p.note', null, text))); down(); };
  return { add, answered, note, clear() { list.replaceChildren(); last = null; stick = true; }, down };
}

// ---------- The plan ----------

const doneTone = (t, state) => {
  const f = state.findings.filter((x) => x.task === t.id && !x.gone);
  if (f.some((x) => x.open)) return f.some((x) => x.open && !byModel(x)) ? 'conflict' : 'doubt';
  if (f.some((x) => x.note)) return 'note';
  if (f.length && f.every((x) => ['could not check', 'not found'].includes(x.status))) return 'unknown';
  return 'agree';
};
const planOrder = (plan) => plan.filter((t) => t.state !== 'dropped').sort((a, b) => b.weight - a.weight || Number(a.id.slice(1)) - Number(b.id.slice(1)));

export function drawPlan(state, { cells, line, panel, current = null }) {
  const plan = planOrder(state.plan);
  if (!plan.length) { cells.replaceChildren(); line.textContent = 'The plan is not made yet.'; panel.replaceChildren(h('p.empty', null, 'The agent makes the plan after it has read the folder.')); return; }
  const done = plan.filter((t) => t.state === 'done').length;
  const added = plan.filter((t) => t.from !== 'plan').length;
  line.textContent = `Plan: ${done} of ${plural(plan.length, 'check')} done${added ? `, ${added} added on the way` : ''}`;
  const tone = (t) => (t.state === 'waiting' ? (t.again ? 'again' : 'waiting') : doneTone(t, state));
  cells.replaceChildren(...plan.map((t) => h('i', { data: { tone: tone(t), now: t.id === current ? 'yes' : '' } })));
  const word = { waiting: 'waiting', again: 'will be checked again', agree: 'agrees', conflict: 'open', doubt: 'a question', note: 'worth a look', unknown: 'could not check' };
  const glyph = { agree: 'agree', doubt: 'look', conflict: 'conflict', note: 'note', unknown: 'unknown', again: 'check' };
  const row = (t) => h('li', { data: { tone: tone(t) } }, glyph[tone(t)] ? icon(glyph[tone(t)]) : h('span.dot'), h('div', null, h('p', null, say(t.title), t.from !== 'plan' ? h('span.tag', null, ' added') : null), h('p.small', null, t.state === 'done' && t.result ? say(t.result) : say(t.why)), h('span.only-read', null, word[tone(t)])));
  const dropped = state.plan.filter((t) => t.state === 'dropped' && !/#/.test(t.key));
  panel.replaceChildren(...[
    h('ol.plan', null, plan.map(row)),
    dropped.length ? h('p.small', null, `Dropped: ${dropped.map((t) => t.title).join('; ')}.`) : null,
    state.outside.length ? h('div.outside', null, h('h3', null, 'Left out of the plan'), h('ul', null, state.outside.map((x) => h('li', null, h('b', null, say(x.title)), h('span.small', null, ' ', say(x.why)))))) : null,
  ].filter(Boolean));
}
