// The folders of fresh.js: a clean folder is ready, and one wrong value gives an open point.
// What the program does not find yet stands in LATER, so nobody can believe that it finds everything.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { go, D, T } from './desk.js';
import { FRESH } from './fresh.js';

// The folder with one text changed in one file
function build(files, m = null) {
  let hit = 0;
  const swap = (x) => {
    if (Array.isArray(x)) return x.map(swap);
    if (x && typeof x === 'object') return { ...x, b: swap(x.b) };
    if (typeof x !== 'string' || hit || !x.includes(m[1])) return x;
    hit = 1;
    return x.replace(m[1], m[2]);
  };
  const out = Object.entries(files).map(([n, b]) => { const l = m && m[0] === n ? swap(b) : b; return n.endsWith('.docx') ? D(n, ...l) : T(n, l.join('\n')); });
  assert.ok(!m || hit, `the text "${m?.[1]}" is not in the folder`);
  return out;
}

// Three folders have a real point of their own, and the program must say it.
const REAL = { c2: /insurance ends on 31 December 2027/, g1: /insurance ends on 31 December 2027/, h3: /4 days after the delivery date/ };

// Not found yet: [folder, right, wrong]
const LATER = [
  ['b1', '170400', '107400'],
  ['b2', '9 March 2027', '19 March 2027'],
  ['c1', '4 October 2027', '4 December 2027'],
  ['c2', '3 hours', '5 hours'],
  ['c6', '11 مارس 2027', '11 أبريل 2027'],
  ['d2', 'five gardeners', 'three gardeners'],
  ['d2', 'Water is paid by the Community', 'Water is paid by the Gardener'],
  ['e5', 'الراحة هو الاثنين', 'الراحة هو الأربعاء'],
  ['g1', '1 September 2027', '1 December 2027'],
  ['g1', '1 March 2027 to', '1 May 2027 to'],
  ['g2', '12348,2023', '12348,2019'],
  ['g3', '38,500', '35,800'],
  ['g4', 'AED 400', 'AED 300'],
  ['h5', '220 درهما', '200 درهم'],
  ['i1', '14 visitor', '24 visitor'],
  ['i2', '18 مايو', '18 يونيو'],
  ['k1', 'offer 88', 'offer 68'],
  ['k3', 'within 30 days', 'within 60 days'],
  ['l6', '4 مارس', '14 مارس'],
  ['m2', '4 April', '28 March'],
  ['m2', '21 March', '28 March'],
  ['m3', '3,300', '6,600'],
  ['m3', '1 يونيو', '1 يوليو'],
  ['m3', 'موقفان', 'ثلاثة مواقف'],
  ['m5', '1 July', '1 August'],
  ['m5', 'AED 1,800', 'AED 1,300'],
  ['m6', '7 يونيو', '17 يونيو'],
  ['m7', '19:30', '18:30'],
  ['m7', '20 free', '10 free'],
  ['m7', '4 banners', '2 banners'],
  ['m7', '5 x 5 m', '3 x 3 m'],
  ['m8', '30 m', '50 m'],
  ['n1', '5 medicine', '6 medicine'],
  ['n1', 'four visits', 'three visits'],
  ['n1', 'AED 2,400', 'AED 2,040'],
  ['n3', '28 October', '20 October'],
  ['n4', '300 شتلة', '200 شتلة'],
  ['n4', 'يدفع المالك ثمن الماء', 'يدفع المنفذ ثمن الماء'],
  ['n6', '14 June', '24 June'],
  ['n6', '61,400', '41,600'],
  ['n6', 'white', 'silver'],
  ['n7', '23 November', '25 November'],
  ['n7', '11:15', '10:15'],
  ['n7', '9 November', '19 November'],
  ['n7', 'Vienna', 'Berlin'],
  ['n8', '320 قميصا', '340 قميصا'],
  ['n8', '28,000', '26,000'],
  ['n8', '45 درهما', '54 درهما'],
  ['o1', '18 October', '28 October'],
  ['o1', '29 November', '19 November'],
  ['o1', '16:00', '18:00'],
  ['o5', '17 December', '7 January'],
  ['o5', '6 December', '9 December'],
];

const id = (f) => f.name.split(' ')[0];
for (const f of FRESH) {
  test(`fresh ${f.name}`, async () => {
    const r = await go(build(f.files), f.goal);
    if (REAL[id(f)]) { assert.equal(r.open.length, 1, r.open.join('\n')); assert.match(r.open[0], REAL[id(f)]); } else { assert.deepEqual(r.open, []); assert.equal(r.verdict, 'ready'); }
    for (const m of f.bad) {
      const q = await go(build(f.files, m), f.goal);
      const found = q.open.some((o) => !r.open.includes(o));
      const later = LATER.some((x) => x[0] === id(f) && x[1] === m[1] && x[2] === m[2]);
      assert.equal(found, !later, `${m.join(' -> ')}: ${found ? 'found now, take it out of LATER' : 'not found'}`);
      if (found) assert.notEqual(q.verdict, 'ready', m.join(' -> '));
    }
  });
}
