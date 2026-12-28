# Makes the four demo folders. All companies, people, numbers and addresses are invented.
# Run: python -X utf8 demo/make.py [target folder]
# The files are the same on every run: fixed document properties, fixed times inside the zip package.
import datetime
import os
import re
import sys
import zipfile

from docx import Document
from docx.enum.section import WD_ORIENT
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor
from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else HERE
STAMP = datetime.datetime(2026, 12, 21, 9, 0, 0)
NOTE = 'Invented data. Made for a demonstration.'
AR = re.compile(r'[\u0600-\u06FF]')
LTR = re.compile(r'([A-Za-z][A-Za-z0-9]*(?:[-/.][A-Za-z0-9]+)*|\+\d[\d ]+\d)')


# ---------- Word ----------

def rtl_run(run):
    pr = run._r.get_or_add_rPr()
    fonts = pr.find(qn('w:rFonts'))
    if fonts is None:
        fonts = OxmlElement('w:rFonts')
        pr.insert(0, fonts)
    fonts.set(qn('w:cs'), 'Arial')
    size = run.font.size
    if size is not None:
        cs = OxmlElement('w:szCs')
        cs.set(qn('w:val'), str(int(size.pt * 2)))
        pr.append(cs)
    if run.bold:
        pr.append(OxmlElement('w:bCs'))
    pr.append(OxmlElement('w:rtl'))


def write(par, text, size=10, bold=False, color=None):
    """Writes text; **bold** marks bold pieces. An Arabic paragraph is set right to left."""
    arabic = bool(AR.search(text))
    if arabic:
        ppr = par._p.get_or_add_pPr()
        ppr.append(OxmlElement('w:bidi'))
        par.alignment = WD_ALIGN_PARAGRAPH.LEFT  # "left" means the start side in a right-to-left paragraph
    for i, piece in enumerate(re.split(r'\*\*', text)):
        # A code or a telephone number inside Arabic text is a left-to-right run of its own, or Word turns its parts around.
        for k, bit in enumerate(LTR.split(piece) if arabic else [piece]):
            if not bit:
                continue
            run = par.add_run(bit)
            run.font.size = Pt(size)
            run.bold = bool(bold or i % 2)
            if color:
                run.font.color.rgb = RGBColor.from_string(color)
            if arabic and not k % 2:
                rtl_run(run)
    return par


def new_doc(landscape=False):
    d = Document()
    st = d.styles['Normal']
    st.font.name = 'Calibri'
    st.font.size = Pt(10.5)
    st.paragraph_format.space_after = Pt(5)
    s = d.sections[0]
    s.page_width, s.page_height = Cm(21), Cm(29.7)
    if landscape:
        s.orientation = WD_ORIENT.LANDSCAPE
        s.page_width, s.page_height = s.page_height, s.page_width
    s.left_margin = s.right_margin = Cm(2)
    s.top_margin = s.bottom_margin = Cm(1.8)
    write(s.footer.paragraphs[0], NOTE, 8, color='6B6B6B')
    return d


def heading(d, text, size=15, after=6):
    p = write(d.add_paragraph(), text, size, bold=True)
    p.paragraph_format.space_after = Pt(after)
    return p


def para(d, text, size=10.5):
    return write(d.add_paragraph(), text, size)


def shade(cell, color):
    pr = cell._tc.get_or_add_tcPr()
    x = OxmlElement('w:shd')
    x.set(qn('w:val'), 'clear')
    x.set(qn('w:color'), 'auto')
    x.set(qn('w:fill'), color)
    pr.append(x)


def table(d, rows, widths, head=True, size=10, right=()):
    t = d.add_table(rows=len(rows), cols=len(rows[0]))
    t.style = 'Table Grid'
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    for r, row in enumerate(rows):
        for c, value in enumerate(row):
            cell = t.cell(r, c)
            cell.width = Cm(widths[c])
            for i, line in enumerate(value if isinstance(value, list) else [value]):
                p = cell.paragraphs[0] if i == 0 else cell.add_paragraph()
                p.paragraph_format.space_after = Pt(3)
                write(p, str(line), size, bold=head and r == 0)
                if c in right and r and not AR.search(str(line)):
                    p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
            if head and r == 0:
                shade(cell, 'E8ECEA')
    d.add_paragraph().paragraph_format.space_after = Pt(4)
    return t


def bilingual(d, rows):
    """Two columns, English left and Arabic right. Each cell is a list of paragraphs."""
    return table(d, [['English', 'العربية']] + rows, [8.6, 8.6], size=10)


def save_doc(d, path, title):
    p = d.core_properties
    p.author, p.last_modified_by, p.title, p.comments = 'Demo', 'Demo', title, NOTE
    p.created = p.modified = STAMP
    p.revision = 1
    d.save(path)
    freeze(path)


# ---------- Excel ----------

class Sheet:
    def __init__(self, name):
        self.wb = Workbook()
        self.ws = self.wb.active
        self.ws.title = name
        self.values = {}

    def put(self, ref, value, fmt=None, bold=False, fill=None, align=None, result=None):
        c = self.ws[ref]
        c.value = value
        if fmt:
            c.number_format = fmt
        c.font = Font(name='Calibri', size=11, bold=bold)
        if fill:
            c.fill = PatternFill('solid', fgColor=fill)
        if align:
            c.alignment = Alignment(horizontal=align, wrap_text=True, vertical='top')
        if result is not None:
            self.values[ref] = result
        return c

    def head(self, row, names):
        thin = Side(style='thin', color='9AA5A0')
        for i, n in enumerate(names):
            c = self.put(f'{chr(65 + i)}{row}', n, bold=True, fill='E8ECEA', align='center')
            c.border = Border(bottom=thin)

    def widths(self, *w):
        for i, x in enumerate(w):
            self.ws.column_dimensions[chr(65 + i)].width = x

    def save(self, path, title):
        p = self.wb.properties
        p.creator, p.lastModifiedBy, p.title, p.description = 'Demo', 'Demo', title, NOTE
        p.created = p.modified = STAMP
        self.wb.save(path)
        freeze(path, self.values)


def freeze(path, values=None):
    """Fixed times in the package; saved results next to the formulas, as Excel writes them."""
    with zipfile.ZipFile(path) as z:
        parts = [(n, z.read(n)) for n in z.namelist()]
    with zipfile.ZipFile(path, 'w', zipfile.ZIP_DEFLATED) as z:
        for name, data in parts:
            if name == 'docProps/core.xml':
                s = data.decode('utf-8')
                s = re.sub(r'(<dcterms:(created|modified)[^>]*>)[^<]*', r'\g<1>' + STAMP.strftime('%Y-%m-%dT%H:%M:%SZ'), s)
                data = s.encode('utf-8')
            if values and re.match(r'xl/worksheets/sheet\d+\.xml', name):
                s = data.decode('utf-8')
                for ref, v in values.items():
                    s, n = re.subn(rf'(<c r="{ref}"[^>]*>\s*<f>[^<]*</f>)\s*(?:<v\s*/>|<v></v>)', rf'\g<1><v>{v}</v>', s)
                    assert n == 1, (path, ref)
                data = s.encode('utf-8')
            info = zipfile.ZipInfo(name, (2026, 12, 21, 9, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o600 << 16
            z.writestr(info, data)


def folder(name):
    p = os.path.join(OUT, name)
    os.makedirs(p, exist_ok=True)
    return lambda f: os.path.join(p, f)


MONEY = '#,##0.00'


def price_table(s, row, items, vat=True):
    """Writes a price table with formulas. Returns the total before VAT."""
    first = row
    total = 0
    for i, (name, ar, qty, price) in enumerate(items):
        r = row + i
        s.put(f'A{r}', i + 1, align='center')
        s.put(f'B{r}', name, align='left')
        s.put(f'C{r}', ar, align='right')
        s.put(f'D{r}', qty)
        s.put(f'E{r}', price, MONEY)
        s.put(f'F{r}', f'=D{r}*E{r}', MONEY, result=qty * price)
        total += qty * price
    r = row + len(items)
    s.put(f'B{r}', 'Total before VAT', bold=True)
    s.put(f'C{r}', 'الإجمالي قبل الضريبة', bold=True, align='right')
    s.put(f'F{r}', f'=SUM(F{first}:F{r - 1})', MONEY, bold=True, result=total)
    if vat:
        s.put(f'B{r + 1}', 'VAT 5%')
        s.put(f'C{r + 1}', 'ضريبة القيمة المضافة 5%', align='right')
        s.put(f'F{r + 1}', f'=ROUND(F{r}*5%,2)', MONEY, result=round(total * 0.05, 2))
        s.put(f'B{r + 2}', 'Total with VAT', bold=True)
        s.put(f'C{r + 2}', 'الإجمالي شامل الضريبة', bold=True, align='right')
        s.put(f'F{r + 2}', f'=F{r}+F{r + 1}', MONEY, bold=True, result=round(total * 1.05, 2))
    return total


# ---------- A. Bilingual supply contract ----------

def folder_a():
    at = folder('A-supply-contract')
    items = [
        ('Split air-conditioning unit, 24,000 BTU', 'وحدة تكييف منفصلة، 24,000 وحدة حرارية', 40, 6200),
        ('Wall controller', 'وحدة تحكم جدارية', 40, 450),
        ('Installation and testing, per unit', 'التركيب والاختبار للوحدة الواحدة', 40, 1900),
        ('Maintenance visit, all units', 'زيارة صيانة لجميع الوحدات', 4, 11000),
    ]
    d = new_doc()
    heading(d, 'SUPPLY CONTRACT No. SC-2027-014', 15, 0)
    heading(d, 'عقد توريد رقم SC-2027-014', 15, 6)
    para(d, 'Date: 5 January 2027')
    bilingual(d, [
        [['**Parties**', 'This contract is made between Rimal Learning Institute (the "Buyer") and Falaj Cooling Systems LLC (the "Supplier").'],
         ['**الطرفان**', 'أُبرم هذا العقد بين معهد رمال للتعليم («المشتري») وشركة فلج لأنظمة التبريد ذ.م.م («المورد»).']],
        [['**1. Subject**', '1.1 The Supplier sells, installs and tests 40 split air-conditioning units in the study building of the Buyer.', '1.2 The full list of goods and services is in the Price Schedule to this contract.'],
         ['**١. موضوع العقد**', '١-١ يبيع المورد 40 وحدة تكييف منفصلة ويركّبها ويختبرها في مبنى الدراسة التابع للمشتري.', '١-٢ ترد القائمة الكاملة للسلع والخدمات في جدول الأسعار الملحق بهذا العقد.']],
        [['**2. Contract price**', '2.1 The total contract price is AED 386,000.00 (three hundred and eighty-six thousand UAE dirhams).', '2.2 The price does not include value added tax. VAT of 5% is added to each invoice.'],
         ['**٢. قيمة العقد**', '٢-١ القيمة الإجمالية للعقد هي ثلاثمئة وثمانية وستون ألف درهم إماراتي فقط لا غير.', '٢-٢ لا تشمل القيمة ضريبة القيمة المضافة. وتضاف الضريبة بنسبة 5% إلى كل فاتورة.']],
        [['**3. Payment**', '3.1 The Buyer pays an advance of 40% of the contract price, AED 154,400.00, within 10 days after the signature of this contract.', '3.2 The remaining 60%, AED 231,600.00, is paid within 30 days after the acceptance of the goods.'],
         ['**٣. الدفع**', '٣-١ يدفع المشتري دفعة مقدمة بنسبة 40% من قيمة العقد، أي 154,400.00 درهم، خلال 10 أيام من توقيع هذا العقد.', '٣-٢ تُدفع النسبة المتبقية وقدرها 60%، أي 231,600.00 درهم، خلال 30 يومًا من قبول البضاعة.']],
        [['**4. Delivery**', '4.1 The Supplier delivers and installs all units on or before 28 March 2027.', '4.2 The Buyer checks the units and signs the acceptance report within 5 working days after the installation.', '4.3 If the delivery is late, the Supplier pays a penalty of 0.5% of the contract price for each full week of delay, up to 5% of the contract price.'],
         ['**٤. التسليم**', '٤-١ يسلّم المورد جميع الوحدات ويركّبها في موعد أقصاه 28 مارس 2027.', '٤-٢ يفحص المشتري الوحدات ويوقّع محضر القبول خلال 5 أيام عمل من تاريخ التركيب.']],
        [['**5. Warranty**', '5.1 The Supplier repairs or replaces a faulty unit without charge for 24 months after the acceptance.', '5.2 The Supplier answers a fault report within 2 working days.'],
         ['**٥. الضمان**', '٥-١ يصلح المورد أي وحدة معيبة أو يستبدلها دون مقابل لمدة 24 شهرًا من تاريخ القبول.', '٥-٢ يرد المورد على بلاغ العطل خلال يومي عمل.']],
        [['**6. Term**', '6.1 This contract starts on 10 January 2027 and ends on 31 December 2027.', '6.2 A Party may end the contract with 30 days written notice if the other Party breaks it and does not correct the breach.'],
         ['**٦. مدة العقد**', '٦-١ يبدأ هذا العقد في 10 يناير 2027 وينتهي في 31 ديسمبر 2027.', '٦-٢ يجوز لأي طرف إنهاء العقد بإشعار خطي مدته 30 يومًا إذا أخلّ الطرف الآخر به ولم يصحح الإخلال.']],
        [['**7. Notices**', '7.1 Notices are sent in writing. Buyer: P.O. Box 38600, telephone +971 4 555 0168. Supplier: P.O. Box 15440, telephone +971 4 555 0142.'],
         ['**٧. الإشعارات**', '٧-١ تُرسل الإشعارات خطيًا. المشتري: ص.ب 38600، هاتف ‎+971 4 555 0168. المورد: ص.ب 15440، هاتف ‎+971 4 555 0142.']],
        [['**8. Copies**', '8.1 This contract is made in two (2) original copies, one for each Party.'],
         ['**٨. النسخ**', '٨-١ حُرر هذا العقد من نسختين أصليتين (2)، لكل طرف نسخة.']],
    ])
    table(d, [
        ['For the Buyer / عن المشتري', 'For the Supplier / عن المورد'],
        [['Rimal Learning Institute', 'Name: Salma Idris Marwan', 'Position: Finance Director', 'Signature: ____________________', 'Date: ____________________'],
         ['Falaj Cooling Systems LLC', 'Name: Nabil Farid Qasem', 'Position: General Manager', 'Signature: ____________________', 'Date: ____________________']],
    ], [8.6, 8.6])
    save_doc(d, at('Supply contract SC-2027-014.docx'), 'Supply contract')

    s = Sheet('Price schedule')
    s.widths(6, 40, 40, 10, 14, 16)
    s.put('A1', 'Price Schedule to Contract No. SC-2027-014', bold=True)
    s.put('A2', 'Supplier: Falaj Cooling Systems LLC')
    s.put('A3', 'All prices in AED')
    s.head(5, ['No.', 'Description', 'الوصف', 'Quantity', 'Unit price', 'Amount'])
    assert price_table(s, 6, items) == 386000
    s.put('A14', NOTE)
    s.save(at('Price schedule SC-2027-014.xlsx'), 'Price schedule')

    contacts = {'Falaj Cooling Systems LLC': ('15440', '0142'), 'Sahel Airworks LLC': ('27390', '0153'), 'Dune Comfort Trading LLC': ('41870', '0124')}

    def quote(name, number, date, supplier, rows, extra, valid):
        d = new_doc()
        heading(d, supplier, 14, 0)
        para(d, 'P.O. Box {}, telephone +971 4 555 {}'.format(*contacts[supplier]), 9)
        heading(d, f'QUOTATION No. {number}', 13)
        para(d, f'Date: {date}')
        para(d, 'To: Rimal Learning Institute')
        para(d, 'We offer the supply and installation of air-conditioning units for the study building:')
        total = sum(q * p for _, q, p in rows)
        table(d, [['No.', 'Description', 'Qty', 'Unit price (AED)', 'Amount (AED)']]
              + [[str(i + 1), n, str(q), f'{p:,.2f}', f'{q * p:,.2f}'] for i, (n, q, p) in enumerate(rows)]
              + [['', 'Total before VAT', '', '', f'{total:,.2f}']], [1.2, 7.6, 1.6, 3.4, 3.4], right=(2, 3, 4))
        for x in extra:
            para(d, x)
        para(d, f'This quotation is valid until {valid}.')
        save_doc(d, at(name), 'Quotation')
        return total

    assert quote('Quotation Q-1187 Falaj.docx', 'Q-1187', '2 December 2026', 'Falaj Cooling Systems LLC',
                 [(n, q, p) for n, _, q, p in items], ['Prices do not include VAT.', 'Delivery within 11 weeks after the order.'], '31 January 2027') == 386000
    quote('Quotation 2026-355 Sahel.docx', '2026-355', '4 December 2026', 'Sahel Airworks LLC',
          [('Split air-conditioning unit, 24,000 BTU', 40, 6550), ('Wall controller', 40, 480), ('Installation and testing, per unit', 40, 2000), ('Maintenance visit, all units', 4, 11500)],
          ['Prices do not include VAT.'], '31 January 2027')
    quote('Quotation DC-88 Dune.docx', 'DC-88', '7 December 2026', 'Dune Comfort Trading LLC',
          [('Split air-conditioning unit, 24,000 BTU', 40, 6400), ('Wall controller', 40, 520), ('Installation and testing, per unit', 40, 2150), ('Maintenance visit, all units', 4, 12000)],
          ['Prices do not include VAT. Payment in advance is not required.'], '15 February 2027')

    d = new_doc()
    heading(d, 'Rimal Learning Institute', 12, 0)
    heading(d, 'PURCHASE POLICY')
    para(d, 'In force from 1 September 2025')
    for x in ['1. This policy applies to every purchase of goods and services by the Institute.',
              '2. Three written quotations are required for a purchase above AED 50,000.',
              '3. An advance payment may not exceed 30% of the contract price.',
              '4. A contract is signed for the Institute by the person named in the table below. The amounts are without VAT.']:
        para(d, x)
    table(d, [['Value of the purchase (AED)', 'Approved and signed by'], ['Up to 50,000', 'Head of Department'], ['50,001 to 500,000', 'Finance Director'], ['Above 500,000', 'General Director']], [8, 8])
    para(d, '5. The contract, the price schedule and the quotations are kept in one folder.')
    save_doc(d, at('Purchase policy.docx'), 'Purchase policy')


# ---------- B. Invoice to pay ----------

def folder_b():
    at = folder('B-invoice-to-pay')
    d = new_doc()
    heading(d, 'SUPPLY AGREEMENT No. EQ-2026-207')
    para(d, 'Date: 14 September 2026')
    for x in ['This agreement is made between Tala Study Centre (the "Buyer") and Mirsad Display Trading LLC (the "Supplier").',
              '1. The Supplier supplies the goods listed in the table below and installs them in the classrooms of the Buyer.']:
        para(d, x)
    table(d, [['No.', 'Description', 'Quantity', 'Unit price (AED)', 'Amount (AED)'],
              ['1', 'Interactive display, 75 inch', '20', '6,000.00', '120,000.00'],
              ['2', 'Wall bracket for display', '20', '350.00', '7,000.00'],
              ['', 'Total without VAT', '', '', '127,000.00']], [1.2, 7.4, 2, 3.3, 3.3], right=(2, 3, 4))
    for x in ['2. The contract price is AED 127,000.00 (one hundred and twenty-seven thousand UAE dirhams) without VAT. VAT of 5% is added to the invoice.',
              '3. The Supplier delivers the goods on or before 15 December 2026.',
              '4. The Buyer pays for the goods that were delivered and accepted, within 30 days after the date of the invoice.',
              '5. The warranty period is 36 months from the date of delivery.',
              '6. Changes to this agreement are made in a written amendment signed by both Parties.']:
        para(d, x)
    table(d, [['For the Buyer', 'For the Supplier'], [['Huda Sami Rashwan', 'Director', 'Signed 14 September 2026'], ['Tarek Walid Sabbagh', 'Sales Manager', 'Signed 14 September 2026']]], [8, 8])
    save_doc(d, at('Supply agreement EQ-2026-207.docx'), 'Supply agreement')

    d = new_doc()
    heading(d, 'AMENDMENT No. 1')
    para(d, 'to Supply Agreement No. EQ-2026-207')
    para(d, 'Date: 2 November 2026')
    for x in ['Tala Study Centre (the "Buyer") and Mirsad Display Trading LLC (the "Supplier") agree as follows:',
              '1. The Buyer orders 3 more classrooms. The quantities change as shown in the table.']:
        para(d, x)
    table(d, [['No.', 'Description', 'Old quantity', 'New quantity', 'Unit price (AED)'],
              ['1', 'Interactive display, 75 inch', '20', '23', '6,000.00'], ['2', 'Wall bracket for display', '20', '23', '350.00']], [1.2, 7.4, 2.6, 2.6, 3.4], right=(2, 3, 4))
    for x in ['2. The contract price is increased by AED 19,050.00, from AED 127,000.00 to AED 146,050.00, without VAT.',
              '3. All other terms of the agreement stay the same.']:
        para(d, x)
    table(d, [['For the Buyer', 'For the Supplier'], [['Huda Sami Rashwan', 'Signed 2 November 2026'], ['Tarek Walid Sabbagh', 'Signed 2 November 2026']]], [8, 8])
    save_doc(d, at('Amendment No. 1 to EQ-2026-207.docx'), 'Amendment No. 1')

    d = new_doc()
    heading(d, 'Mirsad Display Trading LLC', 12, 0)
    heading(d, 'DELIVERY NOTE No. DN-5521')
    for x in ['Date: 10 December 2026', 'Agreement No.: EQ-2026-207', 'Deliver to: Tala Study Centre, Building 4']:
        para(d, x)
    table(d, [['No.', 'Description', 'Ordered', 'Delivered', 'Remarks'],
              ['1', 'Interactive display, 75 inch', '23', '21', '2 to follow'], ['2', 'Wall bracket for display', '23', '23', '']], [1.2, 7.4, 2.2, 2.2, 4], right=(2, 3))
    para(d, 'Received by: Rami Zaki Haddad, 10 December 2026')
    save_doc(d, at('Delivery note DN-5521.docx'), 'Delivery note')

    s = Sheet('Invoice')
    s.widths(6, 42, 12, 16, 18)
    for ref, v in [('A1', 'Mirsad Display Trading LLC'), ('A2', 'TAX INVOICE'), ('A4', 'Invoice No.'), ('A5', 'Invoice date'), ('A6', 'Due date'), ('A7', 'Agreement No.'), ('A8', 'Bill to')]:
        s.put(ref, v, bold=ref in ('A1', 'A2'))
    s.put('C4', 'INV-20418')
    s.put('C5', datetime.date(2026, 12, 14), 'd mmmm yyyy')
    s.put('C6', datetime.date(2027, 1, 13), 'd mmmm yyyy')
    s.put('C7', 'EQ-2026-207')
    s.put('C8', 'Tala Study Centre')
    s.head(10, ['No.', 'Description', 'Quantity', 'Unit price (AED)', 'Amount (AED)'])
    for r, n, name, q, p in [(11, 1, 'Interactive display, 75 inch', 23, 6000), (12, 2, 'Wall bracket for display', 23, 350)]:
        s.put(f'A{r}', n)
        s.put(f'B{r}', name)
        s.put(f'C{r}', q)
        s.put(f'D{r}', p, MONEY)
        s.put(f'E{r}', f'=C{r}*D{r}', MONEY, result=q * p)
    s.put('B13', 'Subtotal')
    s.put('E13', '=SUM(E11:E12)', MONEY, result=146050)
    s.put('B14', 'VAT 5%')
    s.put('E14', '=ROUND(E13*5%,2)', MONEY, result=7302.5)
    s.put('B15', 'Total due', bold=True)
    s.put('E15', '=E13+E14', MONEY, bold=True, result=153352.5)
    s.put('A17', 'Payment terms: 30 days from the invoice date.')
    s.put('A19', NOTE)
    s.save(at('Invoice INV-20418.xlsx'), 'Invoice')


# ---------- C. University order ----------

def folder_c():
    at = folder('C-university-order')
    names = ['Aisha Rashid Salem', 'Omar Khalid Nasser', 'Mohammed Yousef Saleh', 'Layla Hamad Jaber', 'Timur Bolat Askarov', 'Dana Serik Omarova', 'Hessa Majid Obaid', 'Faisal Tariq Anwar', 'Noura Adel Hashim', 'Karim Samir Haddad']
    d = new_doc()
    heading(d, 'Nahda Coast University', 12, 0)
    heading(d, 'ORDER No. 118-S')
    para(d, 'Date: 11 January 2027')
    para(d, 'About the exchange semester in the spring of 2027')
    for x in ['1. To send nine (9) students of the Faculty of Engineering to the exchange semester at Lake City Technical University. The students are named in the Student List (Annex 1).',
              '2. The exchange semester starts on 1 February 2027 and ends on 18 June 2027.',
              '3. To pay each student a scholarship from the exchange fund as shown in the Scholarship Table (Annex 2). The total amount is AED 82,000.',
              '4. The students give a written report to the Dean within 14 days after the end of the semester.',
              '5. The International Office is responsible for this order.']:
        para(d, x)
    para(d, 'Vice-Rector for Academic Affairs: Dr. Samira Fadel Aziz')
    save_doc(d, at('Order 118-S exchange semester.docx'), 'Order')

    s = Sheet('Students')
    s.widths(6, 34, 16, 34, 10)
    s.put('A1', 'Annex 1 to Order No. 118-S. Student list', bold=True)
    s.head(3, ['No.', 'Full name', 'Student ID', 'Programme', 'Year'])
    prog = ['Civil Engineering', 'Electrical Engineering', 'Mechanical Engineering']
    ids = [f'NCU-{24000 + 137 * (i + 1)}' for i in range(10)]
    for i, n in enumerate(names):
        for c, v in zip('ABCDE', [i + 1, n, ids[i], prog[i % 3], 2 + i % 2]):
            s.put(f'{c}{4 + i}', v)
    s.put('A16', NOTE)
    s.save(at('Student list 118-S.xlsx'), 'Student list')

    s = Sheet('Scholarships')
    s.widths(6, 34, 16, 20)
    s.put('A1', 'Annex 2 to Order No. 118-S. Scholarship table', bold=True)
    s.head(3, ['No.', 'Student', 'Student ID', 'Scholarship (AED)'])
    pay = [8000, 8000, 8500, 8000, 8500, 8000, 8000, 8500, 8000, 8500]
    assert sum(pay) == 82000
    for i, n in enumerate(names):
        s.put(f'A{4 + i}', i + 1)
        s.put(f'B{4 + i}', n.replace('Mohammed', 'Muhammad'))
        s.put(f'C{4 + i}', ids[i])
        s.put(f'D{4 + i}', pay[i], MONEY)
    s.put('B14', 'Total', bold=True)
    s.put('D14', '=SUM(D4:D13)', MONEY, bold=True, result=82000)
    s.put('A16', NOTE)
    s.save(at('Scholarship table 118-S.xlsx'), 'Scholarship table')


# ---------- D. A clean folder ----------

def folder_d():
    at = folder('D-clean-folder')
    items = [
        ('Laboratory table with sink, 180 cm', 'طاولة مختبر مع حوض، 180 سم', 12, 4250),
        ('Laboratory stool, adjustable', 'كرسي مختبر قابل للتعديل', 48, 310),
        ('Fume cupboard', 'خزانة شفط الأبخرة', 3, 18700),
        ('Delivery and assembly', 'التوصيل والتجميع', 1, 6020),
    ]
    total = sum(q * p for _, _, q, p in items)
    assert total == 128000
    d = new_doc()
    heading(d, 'CONTRACT FOR THE SUPPLY OF FURNITURE No. LF-2027-009', 14, 0)
    heading(d, 'عقد توريد أثاث رقم LF-2027-009', 14, 6)
    para(d, 'Date: 12 January 2027')
    bilingual(d, [
        [['This contract is made between Yaqeen Science School (the "Buyer") and Harf Laboratory Furniture LLC (the "Supplier").'],
         ['أُبرم هذا العقد بين مدرسة يقين للعلوم («المشتري») وشركة حرف لأثاث المختبرات ذ.م.م («المورد»).']],
        [['**1. Goods**', '1.1 The Supplier delivers and assembles furniture for three (3) laboratories, as listed in the Price Schedule.', '1.2 The goods are new and were not used before.'],
         ['**١. البضاعة**', '١-١ يورّد المورد أثاثًا لثلاثة (3) مختبرات ويجمّعه وفقًا لجدول الأسعار.', '١-٢ تكون البضاعة جديدة ولم يسبق استعمالها.']],
        [['**2. Price**', '2.1 The contract price is AED 128,000.00 (one hundred and twenty-eight thousand UAE dirhams), excluding VAT.', '2.2 VAT at 5% is AED 6,400.00. The total including VAT is AED 134,400.00.'],
         ['**٢. الثمن**', '٢-١ قيمة العقد ١٢٨٬٠٠٠٫٠٠ درهم (مئة وثمانية وعشرون ألف درهم إماراتي)، غير شاملة ضريبة القيمة المضافة.', '٢-٢ تبلغ ضريبة القيمة المضافة بنسبة ٥٪ مبلغ ٦٬٤٠٠٫٠٠ درهم، ويبلغ الإجمالي شاملًا الضريبة ١٣٤٬٤٠٠٫٠٠ درهم.']],
        [['**3. Payment**', '3.1 The Buyer pays an advance of 25% of the contract price, AED 32,000.00, within 7 days after the signature.', '3.2 The Buyer pays 70% of the contract price, AED 89,600.00, within 30 days after the delivery.', '3.3 The Buyer keeps 5% of the contract price, AED 6,400.00, as retention for 12 months after the delivery.'],
         ['**٣. الدفع**', '٣-١ يدفع المشتري دفعة مقدمة بنسبة ٢٥٪ من قيمة العقد، أي ٣٢٬٠٠٠٫٠٠ درهم، خلال ٧ أيام من التوقيع.', '٣-٢ يدفع المشتري ٧٠٪ من قيمة العقد، أي ٨٩٬٦٠٠٫٠٠ درهم، خلال ثلاثين يومًا من التسليم.', '٣-٣ يحتجز المشتري ٥٪ من قيمة العقد، أي ٦٬٤٠٠٫٠٠ درهم، كضمان لمدة سنة واحدة من التسليم.']],
        [['**4. Delivery**', '4.1 The goods are delivered by 20 March 2027.', '4.2 If the delivery is late, the Supplier pays 1% of the contract price for each week of delay, up to 10%.'],
         ['**٤. التسليم**', '٤-١ تُسلَّم البضاعة في موعد أقصاه ٢٠ آذار/مارس ٢٠٢٧.', '٤-٢ إذا تأخر التسليم، يدفع المورد غرامة قدرها ١٪ من قيمة العقد عن كل أسبوع تأخير، وبحد أقصى ١٠٪.']],
        [['**5. Term**', '5.1 The contract starts on 17 January 2027 and ends on 16 January 2028.', '5.2 Each Party receives one of the two original copies.'],
         ['**٥. المدة**', '٥-١ يبدأ العقد في ١٧ يناير ٢٠٢٧ وينتهي في ١٦ يناير ٢٠٢٨.', '٥-٢ يحصل كل طرف على نسخة من النسختين الأصليتين.']],
        [['**6. Contacts**', '6.1 Buyer: P.O. Box 12800, telephone +971 4 555 0131. Supplier: P.O. Box 64000, telephone +971 4 555 0186.'],
         ['**٦. بيانات الاتصال**', '٦-١ المشتري: ص.ب 12800، هاتف ‎+971 4 555 0131. المورد: ص.ب 64000، هاتف ‎+971 4 555 0186.']],
    ])
    table(d, [['For the Buyer / عن المشتري', 'For the Supplier / عن المورد'],
              [['Yaqeen Science School', 'Name: Maha Anis Darwish', 'Position: Finance Director', 'Signature: ____________________'], ['Harf Laboratory Furniture LLC', 'Name: Ziad Hani Mansour', 'Position: Director', 'Signature: ____________________']]], [8.6, 8.6])
    save_doc(d, at('Contract LF-2027-009.docx'), 'Contract')

    s = Sheet('Prices')
    s.widths(6, 38, 34, 10, 14, 16)
    s.put('A1', 'Price Schedule', bold=True)
    s.put('A2', 'Contract No. LF-2027-009')
    s.put('A3', 'Supplier: Harf Laboratory Furniture LLC')
    s.head(5, ['No.', 'Description', 'الوصف', 'Quantity', 'Unit price (AED)', 'Amount (AED)'])
    price_table(s, 6, items)
    s.put('A14', NOTE)
    s.save(at('Price schedule LF-2027-009.xlsx'), 'Price schedule')

    d = new_doc()
    heading(d, 'Yaqeen Science School', 12, 0)
    heading(d, 'PURCHASE ORDER No. PO-3307')
    for x in ['Date: 14 January 2027', 'Supplier: Harf Laboratory Furniture LLC', 'Contract No.: LF-2027-009', 'Delivery date: 20/03/2027']:
        para(d, x)
    table(d, [['No.', 'Description', 'Qty', 'Unit price', 'Total']]
          + [[str(i + 1), n, str(q), f'{p:,.2f}', f'{q * p:,.2f}'] for i, (n, _, q, p) in enumerate(items)]
          + [['', 'Subtotal', '', '', '128,000.00'], ['', 'VAT 5%', '', '', '6,400.00'], ['', 'Grand total (AED)', '', '', '134,400.00']], [1.2, 7.8, 1.6, 3.2, 3.4], right=(2, 3, 4))
    para(d, 'Amount in words: one hundred and thirty-four thousand four hundred UAE dirhams only.')
    save_doc(d, at('Purchase order PO-3307.docx'), 'Purchase order')

    d = new_doc()
    heading(d, 'Harf Laboratory Furniture LLC', 12, 0)
    heading(d, 'TAX INVOICE No. HF-771 (advance payment)')
    for x in ['Invoice date: 18 January 2027', 'Due date: 25 January 2027', 'Bill to: Yaqeen Science School', 'Contract No.: LF-2027-009']:
        para(d, x)
    table(d, [['Description', 'Amount (AED)'], ['Advance payment, 25% of the contract price', '32,000.00'], ['VAT 5%', '1,600.00'], ['Total due', '33,600.00']], [12, 5], right=(1,))
    para(d, 'Payment within 7 days after the invoice date.')
    save_doc(d, at('Invoice HF-771 advance.docx'), 'Invoice')

    d = new_doc()
    heading(d, 'Yaqeen Science School', 12, 0)
    heading(d, 'PURCHASING RULES')
    for x in ['1. These rules are in force from 1 January 2026.',
              '2. The advance payment is not more than 30% of the contract price.',
              '3. Every contract has a retention of at least 5% until the end of the warranty period.',
              '4. Contracts above AED 100,000 are approved by the Finance Director. Smaller contracts are approved by the Head of Purchasing.']:
        para(d, x)
    save_doc(d, at('Purchasing rules.docx'), 'Purchasing rules')


if __name__ == '__main__':
    for f in (folder_a, folder_b, folder_c, folder_d):
        f()
    n = 0
    for root, _, files in os.walk(OUT):
        for x in sorted(files):
            if x.endswith(('.docx', '.xlsx')):
                n += 1
                print(os.path.relpath(os.path.join(root, x), OUT))
    print(n, 'files')
