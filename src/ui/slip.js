// The slip of paper with what the agent needs from a person: a question, or a proposal to approve.

import { h, icon, say, plural } from './el.js';
import { quoteOf, byModel } from './log.js';

const money = (x, cur) => `${cur ? cur + ' ' : ''}${x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// A longer answer gets a wider button.
function choices(options, props, draw) {
  const box = h('div.choices', props, options.map(draw));
  if (options.length < 5) box.style.setProperty('--cols', options.map((o) => `minmax(0, ${Math.sqrt(Math.max(16, Math.min(90, o.label.length))).toFixed(1)}fr)`).join(' '));
  return box;
}

// swap: the pages above lie the other way round, so the quotes do too.
export function drawQuestion(slip, q, finding, { onAnswer, onShow, swap = false }) {
  const [e1, e2] = swap ? [q.evidence[1], q.evidence[0]] : q.evidence;
  // A rule works in other folders too, so a person switches it on.
  const keep = h('input', { type: 'checkbox', id: 'keep-rule' });
  const rules = q.options.filter((o) => o.rule);
  // An amount in Arabic words is read out in figures, for a person who does not read Arabic.
  const read = (e) => (finding?.kind === 'language-amount' && e.lang === 'ar' && typeof e.value === 'number' ? h('p.small', null, `The agent reads: ${money(e.value, finding.data.currency)}`) : null);
  const own = q.evidence.map((e) => e.file);
  const support = q.support.filter((e) => !own.includes(e.file) || q.support.every((x) => own.includes(x.file))).slice(0, 3);
  const two = q.evidence.length > 1;
  // What the question is about, when the quotes are bare numbers from a table, and the calculation.
  const fact = [finding?.data?.item ? `${finding.data.item}.` : null, /^language/.test(finding?.kind) ? null : finding?.detail || null, finding?.calc ? `${finding.calc}.` : null].filter(Boolean).join(' ');
  slip.replaceChildren(...[
    h('p.slip-kind', null, icon('ask'), h('span', null, `Question ${q.id.slice(1)}. ${finding?.support?.lead ? 'The other documents point to one answer, but a person must decide.' : 'The documents do not decide this. You do.'}`)),
    h('h2', { tabindex: '-1', id: 'slip-title' }, say(q.text)),
    h('div.slip-body', null,
      fact ? h('p.fact', null, say(fact)) : null,
      q.evidence.length ? h('div.pair', { data: { n: q.evidence.length, tone: byModel(finding) ? 'look' : 'conflict' } },
        h('div.side-a', null, quoteOf(e1, onShow), read(e1)),
        two ? h('span.join', { 'aria-hidden': 'true' }, icon(byModel(finding) ? 'look' : 'conflict')) : null,
        two ? h('div.side-b', { class: finding?.kind === 'clause-alone' ? 'plain-quote' : null }, quoteOf(e2, onShow), finding?.kind === 'clause-alone' ? h('p.small', null, byModel(finding) ? 'The text before that place in the other language.' : 'The nearest text in the other language. The clause is not here.') : read(e2)) : null) : null,
      support.length ? h('p.support', null, 'Also in: ', support.map((e, i) => [i ? '; ' : '', h('b', null, h('bdi', null, e.mark)), ' ', h('button.link', { type: 'button', onclick: () => onShow(e) }, `${e.doc ?? e.file}, ${e.label.replace(/^sheet "[^"]*", /, '')}`)])) : null),
    choices(q.options, { role: 'group', 'aria-labelledby': 'slip-title' }, (o) => h('button.choice', { type: 'button', data: { option: o.id }, onclick: () => onAnswer(o.id, keep.checked) },
      h('span.choice-text', null, say(o.label)))),
    rules.length ? h('label.keep', { for: 'keep-rule' }, keep, h('span', null, rules.length === 1 ? ['With the answer "', say(rules[0].label.split(', ')[0].replace(/"/g, '')), '", remember this rule: ', say(rules[0].rule.text)] : 'Remember my answer as a rule for the next folder')) : null,
  ].filter(Boolean));
  open(slip, 'question');
}

export function drawFix(slip, fix, state, { onApprove, onShow, onEdit }) {
  const copy = fix.type === 'copy';
  const buttons = h('div.choices.two', null,
    h('button.btn.pen.big', { type: 'button', data: { approve: 'yes' }, onclick: () => onApprove(true) }, copy ? 'Approve and write the copy' : 'Approve the letter'),
    h('button.btn.big', { type: 'button', data: { approve: 'no' }, onclick: () => onApprove(false) }, copy ? 'Do not change the document' : 'No letter'));
  if (copy) {
    slip.replaceChildren(
      h('p.slip-kind', null, icon('fix'), h('span', null, 'For your approval. Nothing is written yet, and the original file stays as it is.')),
      h('h2', { tabindex: '-1', id: 'slip-title' }, `${plural(fix.edits.length, 'change')} in a copy of `, h('bdi', null, fix.file)),
      h('div.scroll', { tabindex: '0', role: 'group', 'aria-label': 'List of changes' }, h('table.edits', null,
        h('thead', null, h('tr', null, h('th', { scope: 'col' }, 'Place'), h('th', { scope: 'col' }, 'Now'), h('th', { scope: 'col' }, 'After'), h('th', { scope: 'col' }, 'Why'))),
        h('tbody', null, fix.edits.map((e, i) => { const a = { dir: e.evidence.dir, lang: e.evidence.lang === 'ar' ? 'ar' : null }; return h('tr', null, h('td', null, h('button.link', { type: 'button', onclick: () => onEdit(i) }, e.label)), h('td', null, h('del', a, e.shown[0])), h('td', null, h('ins', a, e.shown[1])), h('td.small', null, say(e.why ?? ''))); })))),
      buttons);
  } else {
    slip.replaceChildren(
      h('p.slip-kind', null, icon('fix'), h('span', null, 'For your approval. The agent writes the letter. You send it.')),
      h('h2', { tabindex: '-1', id: 'slip-title' }, `Letter to the ${fix.to}`),
      h('div.scroll.letter', { tabindex: '0', role: 'group', 'aria-label': 'Text of the letter' }, drawLetter(fix.letter, onShow)),
      buttons);
  }
  open(slip, 'fix');
}

export function drawLetter(l, onShow) {
  return [h('p', null, h('b', null, l.subject)), h('p', null, l.greeting), h('p', null, l.opening),
    ...l.points.flatMap((p) => [h('p', null, `${p.n}. `, say(p.text)), p.calc ? h('p.small', null, say(p.calc)) : null, h('div.quotes', null, p.evidence.map((e) => quoteOf(e, onShow)))]),
    h('p', null, l.closing), h('p.sign', null, l.sign)].filter(Boolean);
}

function open(slip, kind) {
  slip.dataset.kind = kind;
  slip.hidden = false;
  slip.scrollTop = 0;
  slip.setAttribute('role', 'region');
  slip.setAttribute('aria-labelledby', 'slip-title');
}
export function closeSlip(slip) { slip.hidden = true; slip.replaceChildren(); delete slip.dataset.kind; }
