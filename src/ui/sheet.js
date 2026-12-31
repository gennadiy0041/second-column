// The sign sheet at the bottom: a short line while the agent works, the full sheet at the end.

import { $, h, icon, say } from './el.js';
import { quoteOf, byModel } from './log.js';
import { signSheet } from '../core/sheet.js';

const DATE = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export function drawDock(state) {
  const say1 = $('sheet-say');
  const counts = $('counts');
  const line = $('signline');
  if (!state) {
    say1.textContent = 'Empty. The agent fills it in while it works.';
    counts.hidden = true;
    line.dataset.ready = 'no';
    $('sign-say').textContent = 'Signature. It stays grey until everything is settled.';
    return null;
  }
  const x = state.sheet ?? signSheet(state);
  const w = state.waiting;
  say1.textContent = state.done ? `${x.verdictText}. ${x.summary.split('. ')[0].replace(/\.$/, '')}.` : w ? (w.type === 'question' ? 'Waiting for your answer.' : 'Waiting for your approval.') : ['goal', 'look'].includes(state.phase) ? 'The agent reads the documents.' : 'The agent is working.';
  // A point that was corrected or that a person has closed does not "agree": it is counted apart.
  const settled = x.checked.filter((l) => STATUS(l) === 'settled').length;
  const agree = x.checked.length - settled;
  const n = [[x.open.length, 'open', 'open'], [x.notes.length, x.notes.length === 1 ? 'note' : 'notes', 'note'], [agree, agree === 1 ? 'agrees' : 'agree', 'agree'], ...(settled ? [[settled, 'settled', 'settled']] : []), [state.done || state.phase !== 'look' ? x.notChecked.filter((y) => !/stopped before this step/.test(y.why)).length : 0, 'not checked', 'unknown']];
  counts.hidden = false;
  counts.replaceChildren(...n.map(([k, word, tone]) => h('div', { data: { tone: k ? tone : 'none' } }, h('dt', null, word), h('dd', null, k))));
  // A part of the check, or the values of two languages, is not the whole folder: the line stays grey.
  const part = state.done && x.verdict === 'ready' && (x.part || x.partly || x.preset === 'languages');
  const ready = state.done && x.verdict === 'ready' && !part;
  const send = state.done && x.verdict === 'send back';
  line.dataset.ready = ready ? 'yes' : 'no';
  $('sign-say').textContent = send ? 'Signature. Grey until the other side agrees to the changes.' : part ? (x.partly ? 'Signature. Grey, because not everything was compared. Read what was not checked.' : 'Signature. Grey, because a part of the folder was checked and not all of it.') : ready ? `${x.notes.length || x.notChecked.length ? `No point is open. Read ${[x.notes.length ? (x.notes.length === 1 ? 'the note' : 'the notes') : null, x.notChecked.length ? 'what was not checked' : null].filter(Boolean).join(' and ')}.` : 'Everything is settled.'} The signature is yours.` : state.done ? 'Signature. Grey while a point is open.' : 'Signature. It stays grey until everything is settled.';
  return x;
}

const TONE = (l) => (l.status === 'agrees' || l.status === 'explained' || l.done ? 'agree' : l.status === 'disagrees' ? 'conflict' : 'open');
const STATUS = (l) => (l.done && l.settled && !['agrees', 'explained'].includes(l.status) ? 'settled' : l.status);
const WORD = (l) => l.word ?? STATUS(l);

export function drawSheet(body, state, { onSave, onShow, onDismiss, print }) {
  const x = state.sheet;
  if (!x) { body.replaceChildren(h('p', null, 'The sheet is ready when the agent stops.')); return; }
  const ready = x.verdict === 'ready' && !x.part && !x.partly && x.preset !== 'languages';
  const sheetFile = state.outputs.find((o) => o.kind === 'sheet');

  const openLine = (l) => {
    const form = h('form.dismiss', { hidden: true, onsubmit: (e) => { e.preventDefault(); onDismiss(l.id, form.querySelector('[type=text]').value.trim(), form.querySelector('[type=checkbox]').checked); } },
      h('label', null, 'Why is it not a problem? ', h('input', { type: 'text', maxlength: '160', autocomplete: 'off' })), h('button.btn.small-btn', { type: 'submit' }, 'Close this point'),
      h('label.keep', null, h('input', { type: 'checkbox' }), h('span', null, 'Remember this for these documents')));
    const b = h('button.btn.small-btn', { type: 'button', 'aria-expanded': 'false', onclick: () => { form.hidden = !form.hidden; b.setAttribute('aria-expanded', String(!form.hidden)); if (!form.hidden) form.querySelector('input').focus(); } }, 'This is not a problem');
    return h('li', { data: { tone: byModel(l) ? 'doubt' : 'conflict' } }, h('p.line', null, icon(byModel(l) ? 'look' : 'conflict'), h('b', null, say(l.title))), l.detail ? h('p', null, say(l.detail)) : null, l.calc ? h('p.calc', null, say(l.calc)) : null,
      l.evidence.length ? h('div.quotes', null, l.evidence.slice(0, 2).map((e) => quoteOf(e, (x, from) => onShow(l, { asked: e, from })))) : null, h('div.row', null, b), form);
  };
  // A doubt that does not stop the signature: with its quotes, and without a button, because nothing has to be closed.
  const noteLine = (l) => h('li', { data: { tone: 'note' } }, h('p.line', null, icon('note'), h('b', null, say(l.title))), l.detail ? h('p', null, say(l.detail)) : null, l.calc ? h('p.calc', null, say(l.calc)) : null,
    l.evidence.length ? h('div.quotes', null, l.evidence.slice(0, 2).map((e) => quoteOf(e, (x, from) => onShow(l, { asked: e, from })))) : null);
  // A change in a paper between two sides: what it settles, and the words before and after.
  const changeLine = (c) => h('li', { data: { tone: 'change' } }, h('p.line', null, icon('fix'), h('b', null, say(c.title))), h('ul.changes', null, c.edits.map((e) => { const a = { dir: e.dir, lang: e.lang === 'ar' ? 'ar' : null }; return h('li', null, h('del', a, e.was), ' ', h('ins', a, e.now), h('span.place', null, e.places.join('; '))); })));
  const checkedLine = (l) => h('li', { data: { tone: TONE(l) } }, h('details', null, h('summary', null, icon(TONE(l) === 'agree' ? 'agree' : 'unknown'), h('span', null, say(l.title)), h('span.status', null, WORD(l))),
    h('div.more', null, l.detail ? h('p', null, say(l.detail)) : null, l.calc ? h('p.calc', null, say(l.calc)) : null, l.settled ? h('p', null, say(l.settled)) : null, l.evidence.length ? h('div.quotes', null, l.evidence.slice(0, 4).map((e) => quoteOf(e, (x, from) => onShow(l, { asked: e, alone: true, from })))) : h('p.small', null, 'There is no quote, because nothing was found.'))));

  body.replaceChildren(h('div.paper-sheet', { data: { verdict: x.partly ? 'partly' : x.verdict } },
    h('div.verdict', null, h('p.big', null, x.verdictText), h('p', null, x.summary), h('p.small', null, `Goal: ${x.goal.replace(/[.\s]+$/, '')}${x.today ? `${/[?!]$/.test(x.goal.trim()) ? '' : '.'} Date: ${DATE(x.today)}` : ''}`)),
    h('div.sheet-actions', null,
      sheetFile ? h('button.btn.pen', { type: 'button', id: 'save-sheet', onclick: () => onSave(sheetFile.id) }, icon('down'), h('span', null, 'Download the sign sheet (.docx)')) : null,
      h('button.btn', { type: 'button', onclick: print }, 'Print')),
    h('div.cols', null,
      h('div', null,
        h('section', null, h('h3', null, 'Open points'), x.open.length ? h('ul.lines.open', null, x.open.map(openLine)) : h('p', null, 'There are no open points.')),
        x.changes.length ? h('section', { id: 'changes' }, h('h3', null, `Changes that the other side must agree to (${x.changes.length})`), h('p.small', null, x.changesSay), h('ul.lines.open', null, x.changes.map(changeLine))) : null,
        x.notes.length ? h('section', { id: 'notes' }, h('h3', null, `Worth a look (${x.notes.length})`), h('p.small', null, 'These are doubts, not mistakes. They do not stop the signature. Read them before you sign.'), h('ul.lines.open', null, x.notes.map(noteLine))) : null,
        h('section', { id: 'made-files' }, h('h3', null, 'Files prepared'), state.outputs.some((o) => o.kind !== 'sheet') ? h('ul.plain.files', null, state.outputs.filter((o) => o.kind !== 'sheet').map((o) => h('li', null, h('button.btn.small-btn', { type: 'button', data: { output: o.id }, onclick: () => onSave(o.id) }, icon('down'), h('span', null, o.name))))) : h('p', null, 'The agent did not have to prepare a file.')),
        h('section', { id: 'not-checked' }, h('h3', null, 'What was not checked'), x.notChecked.length ? h('ul.plain', null, x.notChecked.map((y) => h('li', null, h('b', null, say(y.title)), h('p.small', null, say(y.why)), y.evidence ? h('div.quotes', null, y.evidence.map((e) => quoteOf(e, (x, from) => onShow({ title: y.title, status: 'to look at', evidence: y.evidence }, { asked: e, alone: true, from })))) : null))) : h('p', null, 'Every step of the plan was made and every file was read.')),
        x.decisions.length ? h('section', null, h('h3', null, 'Your decisions'), h('ul.plain', null, x.decisions.map((t) => h('li', null, say(t))))) : null,
      ),
      h('div', null,
        h('section', null, h('h3', null, `What was checked (${x.checked.length})`), x.checked.length ? h('ul.lines', null, x.checked.map(checkedLine)) : h('p', null, 'Nothing was compared.')),
        h('section', null, h('h3', null, 'Documents'), h('ul.plain.docs', null, x.files.map((f) => h('li', null, h('b', null, f.what), h('p.small', null, h('bdi', null, f.file), f.read ? '' : `. Not read. ${f.reason}`)))))),
    ),
    h('div.sign', { data: { ready: ready ? 'yes' : 'no' } }, ['Name', 'Signature', 'Date'].map((t) => h('div', null, h('span.rule'), h('span', null, t)))),
    h('p.small', null, 'This is a first check. It does not replace a careful reading of the documents. The agent compares facts between documents. It does not give legal advice, does not sign and does not send.')));
}
