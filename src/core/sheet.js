// The letter and the sign sheet, as plain objects and as blocks for a .docx file.

import { makeDocx } from './writer.js';
import { STATUS, datesOk } from './checks.js';
import { nameOf, isShared } from './doctype.js';
import { evidence } from './facts.js';
import { sayDate } from './dates.js';
import { low } from './normal.js';
import { cap, list, plural, short } from './say.js';
import { notCompared, nearPairs, meets } from './cover.js';
import { GOALS, mainDoc } from './plan.js';

const place = (e) => `${e.file}, ${e.label}`;
const quote = (e) => [{ style: 'quote', dir: e.dir, text: e.quote }, { style: 'small', text: place(e) }];

// ---------- Letter ----------

// points: [{ finding, text, calc, evidence }]
export function letterOf({ to, about, points, today, hidden = [], goal = 'sign', account = false }) {
  const n = points.length;
  const when = goal === 'pay' ? 'the payment' : 'the signature';
  return {
    to, today: today ?? null, subject: `${about ? `${cap(about)}: ` : ''}${plural(n, 'point')} to correct before ${when}`.replace(/: (\d)/, ': $1'),
    greeting: 'Dear Sir or Madam,',
    opening: `Before ${when}, we compared the documents in the folder. ${n === 1 ? 'One point needs' : `${cap(plural(n, 'point'))} need`} your correction${n === 1 ? '' : 's'}.`,
    points: points.map((p, i) => ({ n: i + 1, finding: p.finding, text: p.text, calc: p.calc ?? null, evidence: p.evidence })),
    closing: 'Please send the corrected document, or tell us if we read something wrong.',
    sign: 'Kind regards,\n[your name]',
    hidden, note: `Draft prepared by Second Column. It was not sent.${account ? ' It speaks of a changed bank account, and such a change can be a fraud. Do not use an address or a phone number from the new paper. Call a number that you already know first.' : ''}${hidden.length ? ` Quotes from your own papers were left out: ${hidden.map((n) => `"${n}"`).join(', ')}. Delete this line and read the text again before you send it.` : ''}`,
  };
}
export function letterText(l) {
  return [l.today ? sayDate(l.today) : null, `Subject: ${l.subject}`, l.greeting, l.opening, ...l.points.flatMap((p) => [`${p.n}. ${p.text}`, ...(p.calc ? [`   ${p.calc}`] : []), ...p.evidence.map((e) => `   "${e.quote}" (${place(e)})`)]), l.closing, l.sign].filter(Boolean).join('\n\n');
}
export function letterDocx(l, { now } = {}) {
  return makeDocx([
    ...(l.today ? [{ text: sayDate(l.today) }] : []),
    { bold: true, text: `Subject: ${l.subject}` }, { text: l.greeting }, { text: l.opening },
    ...l.points.flatMap((p) => [{ keep: true, space: 160, runs: [{ text: `${p.n}. `, bold: true }, { text: p.text }] }, ...(p.calc ? [{ text: p.calc, color: 'muted' }] : []), ...p.evidence.flatMap(quote)]),
    { text: l.closing, space: 200 }, { text: l.sign }, { style: 'small', text: l.note, space: 300 },
  ], { title: l.subject, now });
}

// ---------- Sign sheet ----------

// What the corrected copies change: one entry for each point that was settled in a copy.
// shared: the paper is between two sides, so the other side must agree. Changes in papers of the own organisation need nobody else.
export function changesOf(state) {
  const out = [];
  for (const x of state.fixes.filter((y) => y.type === 'copy' && y.status === 'written')) {
    const d = state.docs.find((y) => y.file === x.file);
    for (const [i, id] of x.findings.entries()) {
      const edits = x.edits.filter((e) => e.finding === id && !(x.failed ?? []).some((f) => f.at === e.at && f.old === e.old));
      if (!edits.length) continue;
      let c = out.find((y) => y.id === id && y.file === x.name);
      if (!c) out.push(c = { id, file: x.name, original: x.file, shared: !!d && isShared(d), title: x.titles[i], edits: [] });
      // The same words in the English and in the Arabic text are one line with two places.
      for (const e of edits) {
        const same = c.edits.find((y) => y.was === e.shown[0] && y.now === e.shown[1]);
        if (same) same.places.push(e.label); else c.edits.push({ places: [e.label], was: e.shown[0], now: e.shown[1], dir: e.evidence?.dir ?? null, lang: e.evidence?.lang ?? null });
      }
    }
  }
  return out;
}

const SEND = { sign: 'Ready to send back', pay: 'Not ready to pay', languages: 'The two languages agree in the corrected copy' };
const SAY = { ready: { sign: 'Ready to sign', pay: 'Ready to pay', languages: 'The amounts, dates and periods agree in both languages' }, 'not ready': { sign: 'Not ready to sign', pay: 'Not ready to pay', languages: 'The two languages do not say the same yet' } };

export function sheetDocx(s, { now } = {}) {
  const row = (x) => [[{ text: x.title }, ...(x.detail ? [{ style: 'small', text: x.detail }] : []), ...(x.calc ? [{ style: 'small', text: x.calc }] : []), ...(x.settled ? [{ style: 'small', text: x.settled }] : [])],
    [{ text: cap(x.word ?? x.status), color: x.status === STATUS.agrees || x.status === STATUS.explained || x.done ? 'good' : x.status === STATUS.disagrees ? 'bad' : 'muted' }],
    // A point without a problem needs only the exact value and its place. An open point keeps the whole sentence.
    x.evidence.length && x.done ? [...x.evidence.slice(0, 2).map((e) => ({ style: 'small', runs: [{ text: `${place(e)}: ` }, { text: e.mark && e.mark.length <= 90 ? e.mark : `${e.quote.slice(0, 90)}${e.quote.length > 90 ? '...' : ''}`, color: 'ink', dir: e.dir }] })), ...(x.evidence.length > 2 ? [{ style: 'small', text: `and ${x.evidence.length - 2} more ${x.evidence.length === 3 ? 'place' : 'places'}` }] : [])]
      : x.evidence.length ? x.evidence.slice(0, 3).flatMap((e) => [{ text: e.quote.length > 220 ? e.mark : e.quote, dir: e.dir }, { style: 'small', text: place(e) }]) : [{ text: '' }]];
  const table = (title, rows, empty) => [{ style: 'heading', text: title }, ...(rows.length ? [{ table: true, widths: [42, 14, 44], rows: [['Point', 'Result', 'Where it stands'], ...rows.map(row)] }] : [{ text: empty }])];
  return makeDocx([
    { style: 'title', text: 'Sign sheet' },
    { bold: true, color: s.partly || s.verdict === 'send back' ? 'ink' : s.verdict === 'ready' ? 'good' : 'bad', text: `${s.verdictText}.` },
    { text: s.summary },
    { style: 'small', text: `Goal: ${s.goal}${s.today ? `${/[.?!]$/.test(s.goal) ? '' : '.'} Date: ${sayDate(s.today)}` : ''}` },
    { style: 'heading', text: 'Documents' },
    { table: true, widths: [46, 24, 30], rows: [['File', 'What it is', 'Read'], ...s.files.map((f) => [f.file, f.what, f.read ? `Yes, ${f.print}${f.old ? '. An old version' : f.aside ? '. Put aside by you' : ''}` : `No. ${f.reason}`])] },
    ...table('Open points', s.open, 'There are no open points.'),
    ...(s.changes.length ? [{ style: 'heading', text: 'Changes that the other side must agree to' }, { text: s.changesSay }, ...s.changes.flatMap((c, i) => [{ keep: true, space: 120, runs: [{ text: `${i + 1}. `, bold: true }, { text: c.title }] },
      ...c.edits.flatMap((e) => [{ runs: [{ text: 'Was: ', color: 'muted' }, { text: e.was, dir: e.dir }] }, { runs: [{ text: 'Now: ', color: 'muted' }, { text: e.now, dir: e.dir }] }, { style: 'small', text: `${c.file}, ${e.places.join('; ')}` }])])] : []),
    ...(s.notes.length ? [...table('Worth a look', s.notes), { style: 'small', text: 'These are doubts, not mistakes. They do not stop the signature. Read them before you sign.' }] : []),
    ...table('What was checked', s.checked, 'Nothing was compared.'),
    { style: 'heading', text: 'What was not checked' }, ...s.notChecked.flatMap((x) => [{ runs: [{ text: `${x.title}. ` }, { text: x.why, color: 'muted' }] }, ...(x.evidence ?? []).map((e) => ({ style: 'small', runs: [{ text: `${place(e)}: ` }, { text: e.quote.length > 160 ? e.mark : e.quote, color: 'ink', dir: e.dir }] }))]),
    ...(s.decisions.length ? [{ style: 'heading', text: 'Your decisions' }, ...s.decisions.map((t) => ({ text: t }))] : []),
    ...(s.outputs.length ? [{ style: 'heading', text: 'Files prepared' }, ...s.outputs.map((t) => ({ text: t }))] : []),
    { space: 500, text: 'Name: ______________________     Signature: ______________________     Date: ______________' },
    { style: 'small', text: 'Prepared by Second Column. The agent compares facts between documents. It does not give legal advice, does not sign and does not send.' },
  ], { title: 'Sign sheet', now });
}

const what = (d) => (d ? cap(nameOf(d)) + (d.number ? ` ${d.number.code}` : '') : 'Unknown');

export function signSheet(state) {
  const live = state.findings.filter((f) => !f.gone);
  // A corrected point is not a problem any more, so it does not say "disagrees".
  const word = (f) => (f.kind === 'meaning' && f.status === STATUS.agrees ? 'paired' : f.open || !f.settled || f.status === STATUS.agrees ? null : f.settled.how === 'fix' ? 'corrected' : f.settled.how === 'rule' ? 'settled by your rule' : 'settled by you');
  const line = (f) => ({ id: f.id, kind: f.kind, title: f.title, detail: f.detail || null, calc: f.calc ?? null, status: f.status, word: word(f), evidence: f.evidence, done: !f.open, settled: f.settled ? f.settled.text : null, explainedBy: f.explainedBy ?? null, ...(f.data?.model ? { data: { model: true } } : {}) });
  const open = live.filter((f) => f.open).map(line);
  // A date that stands in an open point is not a date without a conflict, also when another check was content with it.
  const inOpen = (e) => live.some((f) => f.open && f.status !== STATUS.agrees && f.evidence.some((x) => x.file === e.file && x.at === e.at && x.s < e.e && e.s < x.e));
  const fit = (f) => (f.key === 'date-ok' && f.data?.all?.some(inOpen) ? { ...f, title: datesOk(f.data.all.filter((e) => !inOpen(e)).length), evidence: f.evidence.filter((e) => !inOpen(e)) } : f);
  const unchecked = live.filter((f) => !f.open && [STATUS.unchecked, STATUS.missing].includes(f.status) && !f.settled);
  // A file that the agent did not read is not a checked point, also when a person has read it.
  const checked = live.filter((f) => !f.open && !f.note && !unchecked.includes(f) && f.kind !== 'file').map(fit).filter((f) => f.key !== 'date-ok' || f.evidence.length || !f.data?.all).map(line);
  // Doubts that do not stop the signature. The sheet shows them under their own heading, with their quotes.
  const notes = live.filter((f) => f.note && !f.open).map((f) => ({ ...line(f), done: false }));
  const fixed = state.findings.filter((f) => f.gone && f.settled?.how === 'fix').map(line);
  const preset = state.goal.preset;
  // The document that the goal is about is not in the folder: no answer of a person can make it ready.
  const without = live.find((f) => ['need:contract', 'need:invoice', 'need:languages'].includes(f.key));
  // Two languages: something must have been compared.
  const compared = (preset !== 'languages' && state.goal.also !== 'languages') || live.concat(state.findings.filter((f) => f.settled?.how === 'fix')).some((f) => ['language-value', 'language-amount', 'language-wording', 'clause-alone'].includes(f.kind) && (f.status === STATUS.agrees || f.settled));
  const noTwo = preset === 'languages' && without;
  // The page asks for the sheet while the agent still reads: then there is nothing to say about the comparisons.
  const known = state.docs.filter((d) => d.facts && !(state.aside ?? []).includes(d.file));
  const bare = !state.done && state.phase !== 'stop' || preset === 'languages' || state.goal.only || state.goal.avoid ? [] : notCompared(known, live, preset === 'pay' ? null : mainDoc(known) ?? known.find((d) => d.file === state.paper) ?? null);
  // The paper that the goal names met nothing in the other files: nobody can say that it is right.
  const lonely = !!state.paper && state.docs.length > 1 && !meets(known, live, state.paper);
  const blocked = open.length || state.stopped === 'limit' || !state.docs.length || without || !compared || lonely;
  const all = changesOf(state);
  const changes = all.filter((c) => c.shared);
  // The own copy is right now, and the other side has not seen it: that is not "ready to sign".
  const verdict = blocked ? 'not ready' : changes.length ? 'send back' : 'ready';
  const part = state.goal.only || state.goal.avoid;
  const said = verdict !== 'not ready' && part ? 'No open points in the part that you asked for' : verdict === 'not ready' && (noTwo || (!compared && !open.length)) ? 'The two languages were not compared' : verdict === 'send back' ? SEND[preset] ?? SEND.sign : SAY[verdict][preset] ?? cap(verdict);
  const agreeTo = changes.length ? `The other side must agree to ${plural(changes.length, 'change')}` : '';
  // A person must hear at once that a paper met nothing: "ready" does not speak of it.
  const unmet = bare.filter((x) => x.paper).length;
  const open2 = live.filter((f) => typeof f.data?.prices === 'number' && f.status === STATUS.unchecked).reduce((n, f) => n + (f.data?.prices ?? 1), 0);
  // Two values that can mean one thing, and no check could say so: the first line of the sheet must speak of them.
  const near2 = verdict !== 'not ready' && (state.done || state.phase === 'stop') && preset !== 'languages' && !part ? nearPairs(known, live, mainDoc(known)) : [];
  // One paper alone: its own numbers were checked, and nothing stands beside it.
  const single = !bare.length && (state.done || state.phase === 'stop') && preset === 'sign' && !part && state.files.length === 1 && known.length === 1;
  // "Is the amount of the third cheque right?": the agent did not understand the question, so the sheet is no answer to it.
  const asks = state.goal.how === 'default' ? state.goal.text ?? '' : '';
  const unknownGoal = asks && asks !== GOALS.sign.text && !/\b(?:check|papers?|folders?|files?|documents?|everything|all|mistakes?|errors?|wrong|problems?|differences?|review|look|help)\b|(?:افحص|راجع|تحقق|اوراق|مستندات|ملفات|اخطاء|مشاكل)/.test(low(asks)) ? (/[?؟]/.test(asks) ? 'Your own question was not answered' : 'Your own goal was not understood') : '';
  const read = [unknownGoal, single ? 'Only one paper was read' : '', near2.length ? `${plural(near2.length, 'value')} to compare yourself` : '', notes.length ? `${plural(notes.length, 'note')} to read` : '', unmet ? `${plural(unmet, 'file')} to read yourself` : '', open2 ? `${plural(open2, 'price')} of the invoice to compare yourself` : ''].filter(Boolean).join('. ');
  // Something that can matter met nothing: "ready" would say more than the agent knows. A note alone does not change the words.
  const partly = verdict === 'ready' && !part && preset !== 'languages' && !!(unknownGoal || single || near2.length || unmet || open2);
  const verdictText = [partly ? 'No open points, but not everything was compared' : said, verdict === 'send back' ? agreeTo : '', verdict !== 'not ready' ? read : ''].filter(Boolean).join('. ');
  const copies = (l) => list([...new Set(l.map((c) => `"${c.file}"`))]);
  const letters = state.fixes.filter((x) => x.type === 'letter' && x.status === 'written').length;
  const aside = state.aside ?? [];
  const leftOut = state.left ?? [];
  const notChecked = [
    ...leftOut.slice(0, 40).map((n) => ({ title: `The file "${n}"`, why: `It was not read: the folder has more files than the agent takes at one time.${live.some((x) => x.key === 'left-out' && x.settled) ? ' You said that you read it yourself.' : ''}` })),
    ...aside.map((n) => ({ title: `The file "${n}"`, why: state.replaced?.[n] ? `It is an old version. "${state.replaced[n]}" takes its place.` : 'You put it aside, because another file is the right version.' })),
    ...state.files.filter((f) => f.status === 'unreadable').map((f) => ({ title: `The file "${f.name}"`, why: `${f.reason}${live.some((x) => x.kind === 'file' && x.data?.doc === f.name && x.settled?.how === 'answer' && !x.open) ? ' You said that you read it yourself.' : ''}` })),
    // "Read them side by side" stands there already: the line about the meaning says nothing new.
    ...unchecked.filter((f) => f.kind !== 'file' && !(f.kind === 'meaning' && unchecked.some((x) => x.key === `lang-ok:${f.data?.doc}`))).map((f) => ({ id: f.id, title: f.title, why: f.detail ?? '' })),
    ...state.plan.filter((t) => t.state === 'waiting').map((t) => ({ title: t.title, why: 'The agent stopped before this step.' })),
    ...state.docs.flatMap((d) => d.notes.filter((n) => /picture|hidden|not read|left out/i.test(n)).map((n) => ({ title: `A part of "${d.file}"`, why: n }))),
    ...state.outside.filter((x) => !bare.some((y) => x.title === y.title.replace(/^What stands in (.*)$/, 'What $1 is'))).map((x) => ({ title: x.title, why: x.why })),
    ...(unknownGoal ? [{ title: /question/.test(unknownGoal) ? 'Your own question' : 'Your own goal', why: `The agent did not understand "${short(state.goal.text, 120)}". It checked if the folder is ready to sign.${/question/.test(unknownGoal) ? ' Look for the answer in the papers yourself.' : ''}` }] : []),
    ...near2.map((p) => ({ title: `${p.x.say} and ${p.y.say}`, why: `The first stands in "${p.a}", the second in "${p.b}". They are values of one kind, and the agent does not know if they mean one thing. Compare them yourself.`, evidence: [[p.a, p.x.f], [p.b, p.y.f]].map(([file, f]) => evidence(known.find((d) => d.file === file), f.at, f.s, f.e)) })),
    ...(single ? [{ title: `The other papers of the deal`, why: `Only "${known[0].file}" was read. Its own numbers and dates were checked. No price, name or date was compared with another paper.` }] : []),
    // Papers, columns and values that met nothing in another file. When a person asked for a part of the check, the parts left out are named already.
    ...bare,
  ];
  return {
    verdict, verdictText, partly, part: !!part, goal: state.goal.text, preset, today: state.today,
    summary: verdict !== 'not ready' ? `${plural(checked.length + fixed.length, 'point was', 'points were')} checked in ${plural(state.docs.length, 'document')}. ${partly ? `Read what was not checked before you ${preset === 'pay' ? 'pay' : 'sign'}.` : 'There are no open points.'}${all.length ? ` ${verdict === 'send back' ? 'When the other side agrees, accept' : 'Accept'} the tracked changes in ${copies(all)} before ${preset === 'pay' ? 'you pay' : 'the signature'}.` : ''}`
      : !state.docs.length ? 'No document was read.' : without && !open.length ? `${without.title}. ${without.detail}` : lonely && !open.length ? `Nothing in "${state.paper}" could be compared with the other files. Read it yourself.` : !compared && !open.length ? 'The agent found nothing in the two languages that code can compare. Read the texts side by side.' : state.stopped === 'limit' ? 'The agent reached the limit of steps before the end.' : `${plural(open.length, 'point is', 'points are')} open.${letters ? ` ${plural(letters, 'letter is', 'letters are')} ready for you to send.` : ''}${agreeTo ? ` ${agreeTo} in the corrected copy.` : ''}${read ? ` ${cap(read)}.` : ''}`,
    files: state.files.map((f) => ({ file: f.current ?? f.name, original: f.name, what: what(state.docs.find((d) => d.file === f.name)), read: f.status === 'read', reason: f.reason ?? null, print: f.print ?? null, corrected: !!f.current, ...(aside.includes(f.name) ? { aside: true, ...(state.replaced?.[f.name] ? { old: true } : {}) } : {}) }))
      .concat(leftOut.slice(0, 40).map((n) => ({ file: n, original: n, what: 'Unknown', read: false, reason: 'Too many files.', print: null, corrected: false }))),
    // The changes in a paper between two sides, and what has to happen with them
    changes, changesSay: changes.length ? `The changes stand in ${copies(changes)} as tracked changes. Send ${new Set(changes.map((c) => c.file)).size === 1 ? 'this copy' : 'these copies'} to the other side. When both sides agree, accept the tracked changes. Then sign.` : null,
    open, notes, checked: [...fixed, ...checked], notChecked,
    decisions: state.questions.filter((q) => q.status === 'answered').map((q) => `${q.text} ${q.options.find((o) => o.id === q.answer)?.label ?? q.answer}.${q.rule ? ` Decided by your rule ${q.rule}.` : ''}`)
      .concat(state.findings.filter((f) => f.settled?.how === 'dismiss').map((f) => `${f.title}. Marked as not a problem${f.settled.reason ? `: ${f.settled.reason}` : ''}.`)),
    outputs: state.outputs.filter((o) => o.kind !== 'sheet').map((o) => o.name),
  };
}
