// Runs a folder to the end and gives short answers about the result, for the repair tests.
import { openDesk, createMemory, readFile } from '../src/core/index.js';
import { D, T } from './helpers.js';

// pick(question) -> option id; the first option id that exists is taken, else "I will settle it myself"
export async function go(files, goal = 'sign', { pick = () => 'self', memory = createMemory(), left = [], ...more } = {}) {
  const desk = openDesk({ files: await Promise.all(files), left, memory, now: '2027-01-03T10:00:00Z', ...more });
  const s = await desk.run(desk.start(goal), {
    decide: (st) => {
      const w = st.waiting;
      if (w.type === 'fix') return desk.approve(st, w.id, true);
      const q = st.questions.find((x) => x.id === w.id);
      const o = pick(q, st);
      return desk.answer(st, q.id, q.options.some((x) => x.id === o) ? o : 'self');
    },
  });
  const out = s.outputs.find((o) => o.kind === 'copy');
  const copy = out ? (await readFile(desk.output(out.id))).passages.map((g) => g.text) : null;
  return {
    s, desk, memory, copy, verdict: s.sheet.verdict, text: s.sheet.verdictText,
    open: s.sheet.open.map((x) => x.title), kinds: [...new Set(s.sheet.open.map((x) => x.kind))].sort(),
    not: s.sheet.notChecked.map((x) => `${x.title} ${x.why}`),
    has: (re) => s.sheet.open.some((x) => re.test(`${x.title} ${x.detail ?? ''}`)),
  };
}

// A small contract without a mistake. Every part can be changed.
export const contract = (o = {}, name = 'Contract.docx') => D(name,
  { b: `SUPPLY CONTRACT No. ${o.no ?? 'QR-31'}` }, `Date: ${o.date ?? '5 January 2027'}`,
  `between ${o.buyer ?? 'Lamar Trading LLC'} (the "Buyer") and ${o.supplier ?? 'Nadd Tools LLC'} (the "Supplier")`,
  `1. The Supplier sells ${o.goods ?? '10 bench drills'} to the Buyer.`,
  `2. The total contract price is ${o.price ?? 'AED 25,000 (twenty-five thousand dirhams)'}, excluding VAT.`,
  ...(o.pay ?? ['3. The Buyer pays within 30 days after the delivery.']),
  ...(o.delivery === null ? [] : [`4. The goods are delivered by ${o.delivery ?? '1 March 2027'}.`]),
  ...(o.more ?? []));
export const invoice = (no, o = {}, name = `Invoice ${no}.docx`) => D(name,
  { b: `INVOICE No. ${no}` }, `Date: ${o.date ?? '5 March 2027'}`, `Contract No. ${o.contract ?? 'QR-31'}`, `Supplier: ${o.supplier ?? 'Nadd Tools LLC'}`, 'Buyer: Lamar Trading LLC',
  o.rows ?? [[...(o.head ?? ['Description']), 'Qty', 'Unit price', 'Amount'], [...(o.head ? ['1'] : []), 'Bench drill', '10', '2,500.00', '25,000.00'].slice(-4 - (o.head ? o.head.length - 1 : 0)),
    [...(o.head?.slice(1) ?? []).map(() => ''), 'Subtotal', '', '', '25,000.00'], [...(o.head?.slice(1) ?? []).map(() => ''), 'VAT 5%', '', '', '1,250.00'], [...(o.head?.slice(1) ?? []).map(() => ''), 'Total', '', '', 'AED 26,250.00']]);
export const policy = (...lines) => D('Policy.docx', { b: 'PURCHASE POLICY' }, ...lines);
// A contract in two columns: pairs of clauses [English, Arabic]
export const two = (...rows) => D('Contract.docx', { b: 'CONTRACT No. QR-31 / عقد رقم QR-31' }, [['English', 'العربية'], ['1. Price', '١. الثمن'], ['1.1 The total contract price is AED 25,000.', '١-١ القيمة الإجمالية للعقد هي 25,000 درهم.'], ...rows]);
export { D, T, createMemory };
