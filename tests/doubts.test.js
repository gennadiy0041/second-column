// The second repair: a program that cries wolf on a correct folder is not used. Every cause has clean folders that must
// be ready and folders with one mistake that must stay open. All folders are invented for this file, no folder of a
// measured set was copied. Notes are allowed on a clean folder, open points are not.
import test from 'node:test';
import assert from 'node:assert/strict';
import { xlsx, esc } from './helpers.js';
import { go, contract, invoice, policy, two, D, T } from './desk.js';

const clean = (r) => { assert.deepEqual(r.open, []); assert.equal(r.verdict, 'ready'); };
const sheet = async (name, rows) => ({ name, bytes: await xlsx(rows.map((r, i) => `<row r="${i + 1}">${r.map((v, c) => (v === '' ? '' : `<c r="${String.fromCharCode(65 + c)}${i + 1}" ${typeof v === 'number' ? `><v>${v}</v>` : `t="inlineStr"><is><t>${esc(v)}</t></is>`}</c>`)).join('')}</row>`).join('')) });
// [name, folder, null | what must be open, goal]
const run = (cause, list) => test(cause, async (t) => {
  for (const [name, files, bad = null, goal = 'sign'] of list) await t.test(name, async () => {
    const r = await go(await Promise.all(files()), goal);
    if (!bad) return clean(r);
    assert.equal(r.verdict, 'not ready');
    assert.ok(bad instanceof RegExp ? r.has(bad) : r.kinds.includes(bad), `not open: ${bad}\n${r.open.join('\n') || 'no open point'}`);
  });
});

// ---------- 1. A list, a record or a payment sheet is not a second version ----------

const camp = (n = 'three (3)', more = []) => D('Order 58.docx', { b: 'ORDER No. 58/C' }, 'Date: 4 March 2027', `1. To send ${n} employees to the safety camp from 10 May 2027 to 12 May 2027.`, '2. The allowance is AED 1,200 in total.', ...more);
const campers = [['No', 'Name', 'Days', 'Per day, AED', 'AED'], ['1', 'Dana Murad', '2', '200', '400'], ['2', 'Sami Qasem', '2', '200', '400'], ['3', 'Huda Nasser', '2', '200', '400'], ['Total', '', '', '', '1,200']];
const service = (o = {}) => D('Contract.docx', { b: 'SERVICE CONTRACT No. GS-90' }, 'Date: 3 February 2027', 'Client: Lamar Trading LLC', 'Contractor: Nadd Tools LLC', '1. The Contractor services 6 lifts.', `2. The contract price is ${o.price ?? 'AED 30,000'}, excluding VAT.`, '3. The work is completed by 30 April 2027.');
const amer = (n = 'ثلاثة (3)') => D('قرار.docx', { b: 'قرار إداري رقم 58/ج' }, 'التاريخ: 4 مارس 2027', `1. إيفاد ${n} موظفين إلى الدورة التدريبية من 10 مايو 2027 إلى 12 مايو 2027.`, '2. قيمة البدل الإجمالية 1,200 درهم.');
const amerList = [['م', 'الاسم', 'الوظيفة'], ['1', 'دانة مراد', 'محاسبة'], ['2', 'سامي قاسم', 'فني'], ['3', 'هدى ناصر', 'مهندسة']];
run('papers that name the number of the order', [
  ['a payment sheet under the order', () => [camp(), D('Pay.docx', { b: 'Allowances under Order No. 58/C' }, campers)]],
  ['a list to the order as a table file', () => [camp(), T('list.csv', 'Travel list;May 2027\nOrder;58/C\nNo;Name;Room\n1;Dana Murad;12\n2;Sami Qasem;14\n3;Huda Nasser;15')]],
  ['a record of work under a contract', () => [service(), D('Record.docx', { b: 'Work completion report' }, 'Contract No. GS-90', 'Date: 28 April 2027', 'The Contractor serviced 6 lifts. The Client has no remarks.')]],
  ['Arabic list with "attached to the order"', () => [amer(), D('كشف.docx', { b: 'كشف المشاركين، مرفق بالقرار رقم 58/ج' }, amerList)]],
  ['Arabic record of work', () => [D('عقد.docx', { b: 'عقد صيانة رقم GS-90' }, 'التاريخ: 3 فبراير 2027', 'العميل: شركة لمار للتجارة', 'المقاول: شركة ند للأدوات', '1. قيمة العقد 30,000 درهم دون ضريبة القيمة المضافة.'), D('محضر.docx', { b: 'محضر أعمال' }, 'العقد رقم GS-90', 'التاريخ: 28 أبريل 2027', 'أنجز المقاول الأعمال ولا توجد ملاحظات.')]],
  ['the list has one name less', () => [camp('four (4)'), D('Pay.docx', { b: 'Allowances under Order No. 58/C' }, campers)], 'headcount'],
  ['the Arabic list has one name less', () => [amer('أربعة (4)'), D('كشف.docx', { b: 'كشف المشاركين، مرفق بالقرار رقم 58/ج' }, amerList)], 'headcount'],
  ['the record names another contract', () => [service(), D('Record.docx', { b: 'Work completion report' }, 'Contract No. GS-09', 'Date: 28 April 2027', 'The Contractor serviced 6 lifts.')], 'reference'],
  ['two real versions with two prices', () => [service(), service({ price: 'AED 33,000' }).then((x) => ({ ...x, name: 'Contract v2.docx' }))], 'versions'],
]);

test('a payment sheet, a list and a record get their own type', async () => {
  const r = await go([camp(), D('Pay.docx', { b: 'Allowances under Order No. 58/C' }, campers), D('Report.docx', { b: 'Site inspection report' }, 'Order No. 58/C', 'All is well.')]);
  assert.deepEqual(r.s.docs.map((d) => [d.type, d.number?.code ?? null]), [['order', '58/C'], ['payment_table', null], ['record', null]]);
});

// ---------- 2. Negation at the start of the sentence ----------

const clause = (en, ar) => () => [two([`2.1 ${en}`, `٢-١ ${ar}`])];
run('negation in English and in Arabic', [
  ['No ... may', clause('No equipment may leave the site without a permit.', 'لا يجوز إخراج أي معدات من الموقع دون تصريح.')],
  ['Neither party may', clause('Neither party may assign this contract.', 'لا يجوز لأي من الطرفين التنازل عن هذا العقد.')],
  ['Nothing ... shall', clause('Nothing in this clause shall limit the warranty.', 'لا يجوز أن يحد هذا البند من الضمان.')],
  ['may only and must not except', clause('The Buyer may use the drawings only for repairs.', 'لا يجوز للمشتري استخدام الرسومات إلا لأعمال الإصلاح.')],
  ['a condition with "no" is not a negation', clause('If no objection comes, the Buyer may accept the goods.', 'إذا لم يرد اعتراض، يجوز للمشتري قبول البضاعة.')],
  ['quarterly and every three months', clause('The Supplier sends a report quarterly.', 'يرسل المورد تقريراً كل ثلاثة أشهر.')],
  ['the Arabic allows what the English forbids', clause('No equipment may leave the site without a permit.', 'يجوز إخراج المعدات من الموقع دون تصريح.'), 'language-wording'],
  ['the English allows what the Arabic forbids', clause('Either party may assign this contract.', 'لا يجوز لأي من الطرفين التنازل عن هذا العقد.'), 'language-wording'],
  ['nobody may against may', clause('Nobody may change the seals.', 'يجوز للمشتري تغيير الأختام.'), 'language-wording'],
]);
