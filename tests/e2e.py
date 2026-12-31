"""Goes through the four demo folders in the page, like a person: opens a folder, watches the steps,
answers, approves, downloads, and checks the final sheet.

    python -X utf8 tests/e2e.py            run the checks (under 2 minutes)
    python -X utf8 tests/e2e.py --shots    save the pictures for docs/shots as well
    python -X utf8 tests/e2e.py --look DIR save pictures of the small screen into a folder

Needs Python with Playwright and Microsoft Edge. It starts a local server and one browser and closes both.
"""
import functools
import http.server
import io
import re
import sys
import threading
import time
import zipfile
from pathlib import Path
from xml.dom import minidom

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SHOTS = ROOT / 'docs' / 'shots'
TAKE = '--shots' in sys.argv
LOOK = Path(sys.argv[sys.argv.index('--look') + 1]) if '--look' in sys.argv else None
ONLY = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else None  # names of parts, while one part is being written
checks, failed = 0, []


def check(ok, what, more=''):
    global checks
    checks += 1
    if not ok:
        failed.append(what)
    print(f"{'ok  ' if ok else 'FAIL'} {what}{'' if ok or more == '' else f' ({more})'}", flush=True)


def wait_for_memory(need=1.2):
    try:
        import psutil
    except ImportError:
        return
    for _ in range(20):
        free = psutil.virtual_memory().available / 2 ** 30
        if free >= need:
            return
        print(f'{free:.2f} GB of memory is free, waiting', flush=True)
        time.sleep(30)
    sys.exit('Not enough free memory for a browser.')


class Quiet(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2'}
    asked = []  # every path that a browser asked this server for, also from a worker
    model = 'quick'  # quick; slow: the model comes in small parts until this changes; gone: the files of the model are not there
    switch = 'as it is'  # off: src/ui/config.js says that the page has no model

    def log_message(self, *a):
        pass

    def do_GET(self):
        Quiet.asked.append(self.path)
        if Quiet.switch == 'off' and self.path.endswith('/src/ui/config.js'):
            body = b'export const MODEL = false;'
            self.send_response(200)
            self.send_header('Content-Type', 'text/javascript')
            self.send_header('Content-Length', str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        big = self.path.endswith('e5-small-en-ar.onnx.gz')
        if big and Quiet.model == 'gone':
            self.send_error(404)
            return
        super().do_GET()

    def copyfile(self, source, out):
        if self.path.endswith('e5-small-en-ar.onnx.gz') and Quiet.model == 'slow':
            while Quiet.model == 'slow':
                part = source.read(300_000)
                if not part:
                    return
                out.write(part)
                time.sleep(0.05)
        try:
            super().copyfile(source, out)
        except OSError:
            pass  # the page was closed


# The two ends of the line and the two marked passages: how far apart they are, in pixels.
LINE = '''() => {
  const g = document.querySelector('#thread .thread-g');
  if (g.getAttribute('visibility') !== 'visible') return null;
  const dots = [...g.querySelectorAll(':scope > g > circle')].map((c) => { const r = c.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  const far = (end, p) => Math.min(...[...document.querySelectorAll(`#front [data-end="${end}"]`)].flatMap((x) => [...x.getClientRects()]).map((r) => Math.hypot(Math.max(r.left - p[0], 0, p[0] - r.right), Math.max(r.top - p[1], 0, p[1] - r.bottom))));
  return Math.min(Math.max(far('a', dots[0]), far('b', dots[1])), Math.max(far('a', dots[1]), far('b', dots[0])));
}'''


class Desk:
    def __init__(self, pg):
        self.pg = pg

    def until(self, f, what, t=15):
        end = time.time() + t
        while time.time() < end:
            if f():
                return True
            time.sleep(0.03)
        raise TimeoutError(f'{what}; {self.text("#model-line")}')

    def text(self, sel):
        return self.pg.locator(sel).inner_text()

    def steps(self):
        return self.pg.locator('#log .step').count()

    def last(self):
        return self.pg.locator('#log .step .title').last.inner_text() if self.steps() else ''

    def speed(self, s):
        self.pg.locator(f'input[name=speed][value={s}]').check()

    def open(self, folder):
        if self.pg.locator('#start').is_hidden():
            self.pg.click('#home')
        self.pg.click(f'[data-folder={folder}]')
        self.pg.wait_for_selector('.thumb')

    def step_to(self, words, most=80):
        """Pause and press "Next step" until a step has these words in its title."""
        if self.text('#pause') == 'Pause':
            self.pg.click('#pause')
        for _ in range(most):
            if words in self.last():
                return
            n = self.steps()
            self.pg.click('#next')
            self.until(lambda: self.steps() > n, 'the next step')
        raise TimeoutError(words)

    def state(self):
        if self.pg.locator('#sheet').get_attribute('data-open') == 'yes':
            return 'done'
        return self.pg.locator('#slip').get_attribute('data-kind') if self.pg.locator('#slip').is_visible() else ''

    def rest(self):
        """Wait until the agent asks, proposes or stops."""
        self.until(self.state, 'a question, a proposal or the end', 25)
        return self.state()

    def title(self):
        # The slip can close while it is read: an empty title then, not a wait.
        return self.pg.evaluate("document.querySelector('#slip-title')?.innerText ?? ''")

    def leave(self, act):
        """Do something with the slip and wait until this slip is gone."""
        old = self.title()
        act()
        self.until(lambda: self.pg.locator('#slip').is_hidden() or self.title() != old, 'the slip to close')

    def answer(self, words):
        self.leave(lambda: self.pg.locator('.choice', has_text=words).first.click())

    def approve(self, yes=True):
        self.leave(lambda: self.pg.click(f'[data-approve={"yes" if yes else "no"}]'))

    def save(self, sel):
        with self.pg.expect_download() as d:
            self.pg.locator(sel).first.click()
        return d.value.suggested_filename, Path(d.value.path()).read_bytes()

    def ready(self):
        return self.pg.locator('#signline').get_attribute('data-ready')

    def count(self, tone):
        words = self.pg.locator('#counts div').all_inner_texts()
        return next(int(re.search(r'\d+', w)[0]) for w in words if re.search(rf'\b{tone}', w))

    def joined(self):
        far = self.pg.evaluate(LINE)
        return far is not None and far <= 2

    def wide_ok(self):
        return self.pg.evaluate('document.documentElement.scrollWidth <= innerWidth')

    def shot(self, name, keep=True):
        """keep: a picture for docs/shots. The others go into the folder after --look, for a person who checks the page."""
        if not keep:
            if LOOK:
                time.sleep(0.6)
                self.pg.screenshot(path=str(LOOK / name))
            return
        if TAKE:
            self.pg.mouse.move(4, 4)
            time.sleep(0.9)
            SHOTS.mkdir(parents=True, exist_ok=True)
            self.pg.screenshot(path=str(SHOTS / name))
            print(f'     saved docs/shots/{name}')


def docx(data):
    """The text parts of a .docx. Raises when the file or its XML is broken."""
    z = zipfile.ZipFile(io.BytesIO(data))
    assert z.testzip() is None
    for n in z.namelist():
        if n.endswith(('.xml', '.rels')):
            minidom.parseString(z.read(n))
    return z.read('word/document.xml').decode('utf8')


def plain(xml):
    return re.sub(r'<[^>]+>', '', re.sub(r'<w:del [\s\S]*?</w:del>', '', xml))


def folder_a(d):
    pg = d.pg
    print('A. Supply contract')
    d.shot('1-start.png')
    d.open('A')
    check(pg.locator('.thumb').count() == 6, 'six documents lie on the desk')
    check(d.text('#go') == 'Get this folder ready to sign', 'the button names the goal')
    pg.click('#go')
    time.sleep(3)
    pg.click('#pause')
    time.sleep(0.2)
    n = d.steps()
    time.sleep(1.2)
    check(d.steps() == n, 'pause stops the agent')
    pg.click('#next')
    d.until(lambda: d.steps() > n, 'one more step')
    time.sleep(0.3)
    check(d.steps() == n + 1, 'the button makes exactly one step')
    check('Why' in pg.locator('#log details[open] .why').last.inner_text(), 'the step shows its reason')

    d.step_to('Find the Arabic text for each clause')
    step = pg.locator('#log .step').last.inner_text()
    check('15 of 16 English clauses have an Arabic partner' in step and 'Clause 4.3 has no Arabic partner' in step, 'the step of the language model says what it paired', step)
    check('small AI model on this computer' in step and 'Code compares the amounts' in step, 'and why, and what code does')
    check(pg.locator('#log .step').last.locator('.quote [lang=en], .quote [lang=ar]').count() == 2, 'one English and one Arabic passage in the step')
    time.sleep(0.6)
    check(pg.locator('#front .m-agree').count() >= 4 and pg.locator('#front .m-conflict').count() == 0, 'the pairs are marked on the page, without red')
    d.shot('7-pairs.png')
    d.step_to('against "Purchase policy')
    time.sleep(0.7)
    check(d.joined(), 'one line joins the two passages')
    check(pg.locator('#front .m-conflict').count() >= 2, 'both passages are marked')
    d.shot('2-conflict.png')
    pg.locator('#front .paper-body').nth(1).evaluate('(e) => e.scrollBy(0, 40)')
    time.sleep(0.15)
    check(d.joined(), 'the line follows a scrolled page')
    pg.set_viewport_size({'width': 1024, 'height': 768})
    time.sleep(0.3)
    check(d.joined(), 'the line follows a new window size')
    pg.set_viewport_size({'width': 1440, 'height': 900})

    d.speed('none')
    pg.click('#pause')
    check(d.rest() == 'question' and '386,000' in d.title() and '368,000' in d.title(), 'question 1 is about the two amounts', d.title())
    check(pg.locator('#slip .pair .quote').count() == 2, 'the two passages stand side by side')
    check(pg.locator('#slip .words[dir=rtl][lang=ar]').count() == 1, 'the Arabic passage runs from right to left')
    check(d.ready() == 'no' and pg.locator('[data-output]').count() == 0, 'the signature line is grey and no file is written')
    d.shot('3-question.png')
    check(not pg.locator('#keep-rule').is_checked(), 'an answer becomes a rule when the person asks for it')
    pg.check('#keep-rule')
    d.answer('386,000.00, the English text')
    check(d.rest() == 'question' and '40%' in d.title(), 'question 2 is about the advance', d.title())
    d.answer('30% in a corrected copy')
    check(d.rest() == 'question' and '4.3' in d.title(), 'question 3 is about the clause without Arabic', d.title())
    d.answer('Ask the author')
    check(d.rest() == 'fix' and 'copy' in d.title(), 'the agent proposes a corrected copy', d.title())
    check(pg.locator('#slip .edits tbody tr').count() >= 5 and pg.locator('#front ins').count() >= 1, 'the changes are shown before the approval')
    check(pg.locator('#log .btn').count() == 0, 'nothing is written before the approval')
    d.shot('4-approve.png')
    # Every change on the page is watched while the copy is written and read again.
    d.pg.evaluate("""() => { window.same = []; const look = () => document.querySelectorAll('del').forEach((x) => { const y = x.nextElementSibling; if (y?.matches('ins') && x.textContent && x.textContent === y.textContent) window.same.push(x.textContent); }); new MutationObserver(look).observe(document.body, { childList: true, subtree: true }); }""")
    d.approve()
    check(d.rest() == 'fix' and 'Letter' in d.title(), 'then it proposes a letter to the author', d.title())
    check(pg.locator('#log .step', has_text='again').count() >= 1, 'it has read the corrected copy again')
    same = pg.evaluate('window.same')
    check(same == [], 'no change on the page ever shows the same value as old and new', str(same[:4]))
    d.approve()
    check(d.rest() == 'done', 'the agent stops with a sheet')
    time.sleep(0.3)
    body = d.text('#sheet-body')
    check('Not ready to sign' in body and d.count('open') == 1 and '4.3' in body, 'the sheet: not ready, clause 4.3 is open')
    check(d.count('settled') >= 1, 'a corrected point is counted as settled', d.text('#counts'))
    check(d.ready() == 'no', 'the signature line stays grey')
    check('The other side must agree to 2 changes in the corrected copy' in body and pg.locator('#changes .line').count() == 2, 'the sheet names the two changes for the other side')
    check('does not see a missing "not"' in d.text('#not-checked'), 'the sheet says what the language model does not see')

    name, data = d.save('#made-files [data-output] >> nth=0')
    xml = docx(data)
    check('(corrected)' in name and '<w:ins ' in xml and '<w:del ' in xml, f'downloaded "{name}" with tracked changes')
    check('ثلاثمئة وستة وثمانون ألف' in plain(xml) and '115,800.00' in plain(xml), 'the new amounts are in the copy')
    name, data = d.save('#made-files [data-output] >> nth=1')
    check('4.3' in plain(docx(data)), f'downloaded "{name}"')
    name, data = d.save('#save-sheet')
    check('Not ready' in plain(docx(data)), f'downloaded "{name}"')

    print('A again, with the rule')
    pg.click('#sheet-toggle')
    pg.click('#open-rules')
    check(pg.locator('#rules-list .btn').count() == 1, 'one rule is remembered')
    pg.keyboard.press('Escape')
    pg.click('#again')
    pg.click('#go')
    check(d.rest() == 'question' and '40%' in d.title(), 'the rule answers question 1', d.title())
    pg.click('#open-rules')
    pg.locator('#rules-list .btn').click()
    check(pg.locator('#rules-list .btn').count() == 0, 'the rule can be deleted')
    pg.click('#rules-close')

    print('A again, every point settled in the copy')
    while d.rest() != 'done':
        if d.state() == 'fix':
            d.approve()
        else:
            d.answer('Leave it' if '4.3' in d.title() else '30% in a corrected copy')
    time.sleep(0.3)
    body = d.text('#sheet-body')
    check(d.text('.verdict .big') == 'Ready to send back. The other side must agree to 2 changes', 'the verdict: ready to send back', d.text('.verdict .big'))
    check('When the other side agrees, accept the tracked changes' in body and 'Ready to sign\n' not in body, 'the tracked changes must be accepted before the signature')
    check('40%' in d.text('#changes') and '30%' in d.text('#changes') and pg.locator('#changes [lang=ar]').count() >= 2, 'each change stands there with the words before and after')
    check(d.ready() == 'no' and 'other side' in d.text('#sign-say'), 'the signature line stays grey', d.text('#sign-say'))
    d.shot('8-send-back.png')
    name, data = d.save('#save-sheet')
    check('Ready to send back' in plain(docx(data)) and 'Changes that the other side must agree to' in plain(docx(data)), f'"{name}" says it too')


def folder_b(d):
    pg = d.pg
    print('B. Invoice to pay')
    d.open('B')
    check(pg.locator('input[name=goal]:checked').get_attribute('value') == 'pay', 'the goal is to pay')
    pg.click('#go')
    check(d.rest() == 'question' and '21' in d.title() and '23' in d.title(), 'the only question is about the delivery', d.title())
    check(pg.locator('#log .step[data-type=replan]').count() >= 1 and pg.locator('#log .step', has_text='explained').count() >= 1, 'the plan changed, and the amendment explains the total')
    d.answer('letter' if pg.locator('.choice', has_text='letter').count() else 'supplier')
    check(d.rest() == 'fix' and 'supplier' in d.title(), 'a letter to the supplier', d.title())
    d.approve()
    check(d.rest() == 'done' and d.count('open') == 1 and d.ready() == 'no', 'the sheet: one open point')
    check('12,000' in d.text('#sheet-body'), 'the difference is AED 12,000')


def folder_c(d):
    pg = d.pg
    print('C. University order')
    d.open('C')
    pg.click('#go')
    check(d.rest() == 'question' and '9' in d.title() and '10' in d.title(), 'question 1 is about the number of people', d.title())
    d.answer('10')
    check(d.rest() == 'question' and 'spelling' in d.title(), 'question 2 is about the spelling of a name', d.title())
    d.answer('Mohammed')
    while d.rest() == 'fix':
        d.approve()
    copies = [t for t in pg.locator('#made-files .btn').all_inner_texts() if 'corrected' in t]
    check(len(copies) == 1, 'one corrected copy', copies)
    name, data = d.save('#made-files .btn:has-text("corrected")')
    check('ten (10)' in plain(docx(data)), f'"{name}" says ten (10)')
    check(d.ready() == ('yes' if d.count('open') == 0 else 'no'), 'the signature line follows the open points')


def folder_d(d):
    pg = d.pg
    print('D. Clean folder')
    d.open('D')
    pg.click('#go')
    check(d.rest() == 'done', 'the agent asks nothing')
    time.sleep(1.4)
    check('Ready to sign' in d.text('#sheet-body') and d.count('open') == 0, 'the sheet: ready to sign, no open points')
    check(d.ready() == 'yes', 'the signature line is blue')
    d.shot('5-ready.png')


# Own files: a correct order, and a doubt that must not stop it (the policy asks for three offers, one is in the folder).
OWN = {
    'Purchase rules.txt': 'PURCHASE RULES\n1. The Head of Purchasing signs purchases up to AED 20,000.\n2. The Finance Director signs purchases above AED 20,000.\n3. For a purchase above AED 10,000 the buyer needs 3 written quotations.\n',
    'Purchase order.txt': 'PURCHASE ORDER No. 58\n4 March 2027\nBuyer: Willow School\nSupplier: Bright Desk LLC\n1. The Supplier delivers 12 desks and 24 chairs.\n2. The total price is AED 18,600 without VAT.\n3. We asked three suppliers for offers. The offer of Bright Desk LLC was the best.\n4. The Buyer pays 30 days after the invoice.\nApproved by: Sara Haddad, Head of Purchasing\n',
    'Offer.txt': 'QUOTATION No. BD-204\n26 February 2027\nBright Desk LLC\nTo: Willow School\n12 desks and 24 chairs\nTotal price: AED 18,600 without VAT.\nPayment: 30 days after the invoice.\n',
}


def own_files(d):
    pg = d.pg
    print('Own files with a note')
    pg.click('#home')
    pg.locator('#in-files').dispatch_event('change')
    check('no files to read' in d.text('#start-notice'), 'an empty folder gives a message')
    pg.set_input_files('#in-files', [{'name': n, 'mimeType': 'text/plain', 'buffer': t.encode('utf-8')} for n, t in OWN.items()])
    pg.wait_for_selector('.thumb')
    pg.click('#go')
    check(d.rest() == 'done', 'a doubt asks nothing')
    time.sleep(1.4)
    body = d.text('#sheet-body')
    check('Ready to sign. 1 note to read' in body and d.count('note') == 1 and d.count('open') == 0, 'the verdict says that there is a note', d.text('#counts'))
    check('Worth a look' in body and pg.locator('#notes .quote').count() == 2 and pg.locator('#notes .dismiss').count() == 0, 'the note stands under its own heading with its quotes')
    check(d.ready() == 'yes', 'a note does not stop the signature')
    d.shot('6-note.png')
    d.shot('wide-note.png', False)
    name, data = d.save('#save-sheet')
    check('Worth a look' in plain(docx(data)), f'"{name}" has the note too')
    pg.set_viewport_size({'width': 380, 'height': 800})
    time.sleep(0.4)
    check(d.wide_ok(), 'the sheet with a note has no sideways scroll')
    pg.locator('.verdict').scroll_into_view_if_needed()
    d.shot('small-verdict.png', False)
    pg.locator('#notes').scroll_into_view_if_needed()
    d.shot('small-note.png', False)
    pg.locator('#notes .quote').first.click()
    time.sleep(0.5)
    check(pg.locator('#front .m-look').count() >= 1 and pg.locator('#front .m-conflict').count() == 0, 'its places are shown without the red line')
    pg.set_viewport_size({'width': 1440, 'height': 900})


# A contract in two languages. The Arabic text has its clauses in another order, each language counts its own, and one Arabic clause is not there.
EN = ['The Supplier delivers 40 office chairs to the main building of the Buyer.', 'The total contract price is AED 52,000 without value added tax.', 'The Buyer pays 30% of the contract price in advance after the signature.', 'The Supplier repairs or replaces defective goods free of charge for 24 months.', 'If the delivery is late, the Supplier pays a penalty of 1% of the price for each week.', 'Either party may end this contract with 60 days written notice to the other party.', 'Disputes under this contract go to the courts of Dubai.']
AR = ['يسلّم المورّد 40 كرسياً مكتبياً إلى المبنى الرئيسي للمشتري.', 'يجوز لأي من الطرفين إنهاء هذا العقد بإشعار كتابي للطرف الآخر مدته 60 يوماً.', 'القيمة الإجمالية للعقد هي 52,000 درهم دون ضريبة القيمة المضافة.', 'يدفع المشتري 30٪ من قيمة العقد دفعة مقدمة بعد التوقيع.', 'يصلح المورّد البضاعة المعيبة أو يستبدلها مجاناً لمدة 24 شهراً.', 'تختص محاكم دبي بالنظر في المنازعات الناشئة عن هذا العقد.']


# The same contract, and the Arabic text has a clause that the English text has not. So both texts have seven clauses: the model alone sees that two have no partner.
AR_MORE = [*AR[:3], 'يحتفظ الطرفان بسرية الأسعار ولا يخبران بها أي شخص آخر.', *AR[3:]]


def moved_clauses(d):
    pg = d.pg
    print('Own contract, the clauses moved and one is missing')
    contract = lambda ar: '\n\n'.join(['CONTRACT No. QR-31 / عقد رقم QR-31', *[f'{i + 1}. {x}' for i, x in enumerate(EN)], *[f'{i + 1}. {x}' for i, x in enumerate(ar)]])

    def start(ar):
        pg.click('#home')
        pg.set_input_files('#in-files', [{'name': 'Contract.txt', 'mimeType': 'text/plain', 'buffer': contract(ar).encode('utf-8')}])
        pg.wait_for_selector('.thumb')
        pg.click('#go')

    start(AR)
    check(d.rest() == 'question' and d.title() == 'Clause 5 is missing in the Arabic text. What should happen?', 'the model and the count say that a clause is missing: a mistake', d.title())
    check(pg.locator('#slip .pair[data-tone=conflict]').count() == 1 and pg.locator('#log .step[data-tone=conflict]').count() >= 1, 'and it is shown in red')
    d.answer('I will settle it myself')
    check(d.rest() == 'done' and 'Not ready to sign' in d.text('.verdict .big'), 'the missing clause stops the folder', d.text('.verdict .big'))
    check('do not stand in the same order in the two languages' in d.text('#notes'), 'the note about the order', d.text('#notes'))

    print('Own contract, a clause without a partner in each language')
    start(AR_MORE)
    check(d.rest() == 'question' and d.title() == '2 clauses have no sure partner in the other language in "Contract.txt", and "1%" stands in one language only. What should happen?', 'clauses that only the model misses are a question', d.title())
    check(pg.locator('#front .m-conflict').count() == 0 and pg.locator('#slip .pair[data-tone=conflict]').count() == 0 and pg.locator('#log .step[data-tone=conflict]').count() == 0, 'and it is not shown in red')
    check(pg.locator('#log .step[data-tone=doubt] .tag').inner_text().strip() == 'a question', 'the step says "a question"')
    d.shot('wide-doubt.png', False)
    d.answer('I will settle it myself')
    check(d.rest() == 'done', 'the agent goes to the end')
    time.sleep(0.3)
    check('The clause numbers in "Contract.txt" do not match in the two languages' in d.text('#notes'), 'the note about the numbers', d.text('#notes'))
    check(d.count('open') == 1 and pg.locator('#sheet-body .lines.open li[data-tone=conflict]').count() == 0, 'the open point has no red mark', d.text('#counts'))

    print('Two values that no step could compare')
    pg.click('#home')
    order = 'ORDER FOR A FAIR STAND No. FS-12\n\nDate: 3 May 2028\nClient: Blue Fig Books LLC\nSupplier: Bright Stage LLC\n\n1. The Supplier builds a stand for AED 14,000 without VAT.\n\n2. The hall key costs AED 150 when it is lost.'
    mail = 'From: owner@stage.example\nTo: books@fig.example\nDate: 1 May 2028\nSubject: stand\n\nHello, the stand costs AED 14,000 without VAT. A lost hall key costs AED 510. Regards, Lina'
    pg.set_input_files('#in-files', [{'name': n, 'mimeType': 'text/plain', 'buffer': t.encode('utf-8')} for n, t in (('Order.txt', order), ('Mail.txt', mail))])
    pg.wait_for_selector('.thumb')
    pg.click('#go')
    check(d.rest() == 'done' and '1 value to compare yourself' in d.text('.verdict .big'), 'the first line of the sheet speaks of the two values', d.text('.verdict .big'))
    quotes = pg.locator('#not-checked .quote')
    check(quotes.count() == 2 and 'AED 150' in quotes.nth(0).inner_text() and 'AED 510' in quotes.nth(1).inner_text(), 'both values stand there with their sentences and places')
    d.shot('wide-two-values.png', False)


def small_screen(d):
    pg = d.pg
    print('At 380 px')
    pg.set_viewport_size({'width': 380, 'height': 800})
    pg.click('#home')
    check(d.wide_ok(), 'the start has no sideways scroll')
    check(pg.locator('#model-line').is_visible() and 'ready' in d.text('#model-line'), 'the line of the language model is there', d.text('#model-line'))
    d.shot('small-start.png', False)
    d.open('A')
    check(d.wide_ok(), 'the desk has no sideways scroll')
    pg.click('#go')
    d.rest()
    time.sleep(0.4)
    check(d.wide_ok(), 'a question has no sideways scroll')
    check(d.joined(), 'the line joins the passages')
    while d.rest() != 'done':
        d.pg.locator('.choice').first.click() if d.state() == 'question' else d.pg.click('[data-approve=yes]')
        time.sleep(0.25)
    check(d.wide_ok(), 'the sheet has no sideways scroll')


# The second visit: the browser has kept the model.
def again(d, site):
    pg = d.pg
    print('The next visit')
    pg.set_viewport_size({'width': 1440, 'height': 900})
    n = sum(p.endswith('.gz') for p in Quiet.asked)
    pg.goto(site)
    d.until(lambda: pg.locator('#model-line').get_attribute('data-phase') == 'ready', 'the language model')
    check(n == 3 and sum(p.endswith('.gz') for p in Quiet.asked) == n, 'the model is not loaded a second time', Quiet.asked[-3:])


# Seconds until the first question, or until the sheet of the clean folder, at normal speed
def first_minute(d):
    pg = d.pg
    print('The first minute at normal speed')
    check(pg.locator('input[name=speed][value=normal]').is_checked(), 'normal speed is the one that a visitor gets')
    d.until(lambda: pg.locator('#model-line').get_attribute('data-phase') == 'ready', 'the language model')
    for folder, most in (('A', 13), ('B', 13), ('C', 13), ('D', 20)):
        d.open(folder)
        time.sleep(0.3)
        t = time.time()
        pg.click('#go')
        d.until(d.state, 'a question or the end', 40)
        took = time.time() - t
        check(5 <= took <= most, f'folder {folder}: {"the sheet" if folder == "D" else "the first question"} after {took:.1f} s', f'at most {most}')
        pg.click('#home')


# A new visit where the model comes slowly, or not at all. The width is the one of a phone, 390.
def slow_model(browser, site, watch):
    print('A slow download, at 390 px')
    Quiet.model = 'slow'
    pg = watch(browser.new_context(viewport={'width': 390, 'height': 844}).new_page())
    pg.goto(site)
    pg.wait_for_selector('.folder')
    d = Desk(pg)
    d.until(lambda: re.fullmatch(r'Language model: \d+ of 46 MB', d.text('#model-line')), 'the progress of the download')
    a = int(re.search(r'(\d+) of', d.text('#model-line'))[1])
    d.until(lambda: int((re.search(r'(\d+) of', d.text('#model-line')) or [0, 0])[1]) > a, 'more bytes')
    check(True, f'the line counts the megabytes: "{d.text("#model-line")}"')
    check(d.wide_ok(), 'the line fits on a phone')
    d.shot('phone-start.png', False)
    d.open('A')
    pg.click('#go')
    d.speed('none')
    d.until(lambda: pg.locator('#wait').is_visible(), 'the agent waits')
    n = d.steps()
    check('Find the Arabic text' not in d.last() and re.search(r'waits for the language model: \d+ of 46 MB', d.text('#wait-say')), 'the agent waits at the step of the model', d.text('#wait-say'))
    time.sleep(0.5)
    check(d.steps() == n and d.wide_ok(), 'it makes no other step, and nothing goes out of the screen')
    d.shot('phone-wait.png', False)
    pg.click('#skip-model')
    check(d.rest() == 'question' and '386,000' in d.title() and pg.locator('#wait').is_hidden(), '"Go on without it": the agent asks the same first question', d.title())
    while d.rest() != 'done':
        pg.locator('.choice').first.click() if d.state() == 'question' else pg.click('[data-approve=yes]')
        time.sleep(0.25)
    said = d.text('#not-checked')
    check('The meaning of the clauses in "Supply contract SC-2027-014.docx" was not compared' in said and 'You went on without the language model.' in said, 'the sheet says that the meaning was not compared')
    check(d.wide_ok(), 'the sheet has no sideways scroll')

    print('The agent waits until the model is there')
    pg.click('#home')
    d.open('D')
    pg.click('#go')
    d.until(lambda: pg.locator('#wait').is_visible(), 'the agent waits again in a new run')
    Quiet.model = 'quick'
    d.until(lambda: d.state() == 'done', 'the end', 40)
    check('13 pairs of clauses speak of the same subject' in d.text('#sheet-body') and pg.locator('#wait').is_hidden(), 'then it reads the clauses with the model')
    pg.context.close()

    print('The model is not there')
    Quiet.model = 'gone'
    pg = watch(browser.new_context(viewport={'width': 1440, 'height': 900}).new_page(), quiet=False)
    pg.goto(site)
    pg.wait_for_selector('.folder')
    d = Desk(pg)
    d.until(lambda: d.text('#model-line') == 'Language model: not loaded', 'the line says that the model did not load')
    pg.evaluate("document.querySelector('input[name=speed][value=none]').click()")
    d.open('D')
    pg.click('#go')
    check(d.rest() == 'done' and 'Ready to sign' in d.text('.verdict .big'), 'the clean folder is ready without the model')
    check('The language model did not load.' in d.text('#not-checked'), 'the sheet says that the model did not load')
    Quiet.model = 'quick'
    pg.context.close()


# The switch in src/ui/config.js is off: no download, and no word about a model.
def switched_off(browser, site, watch):
    print('The language model is switched off')
    Quiet.switch = 'off'
    pg = watch(browser.new_context(viewport={'width': 1440, 'height': 900}).new_page())
    n = len(Quiet.asked)
    pg.goto(site)
    pg.wait_for_selector('.folder')
    d = Desk(pg)
    talk = lambda: re.findall(r'.{0,30}(?:language model|AI model|\bMB\b|ONNX).{0,30}', pg.evaluate("document.body.innerText + [...document.querySelectorAll('body [title], body [aria-label]')].map((x) => x.title + x.ariaLabel).join()"), re.I)
    check(pg.locator('#model-line, #wait, #skip-model').count() == 0 and not talk(), 'the header and the help do not speak of a model', talk()[:3])
    check('The meaning of the sentences is not compared' in d.text('#how'), 'the help says that the meaning is not compared')
    d.shot('wide-no-model.png', False)
    d.open('A')
    pg.click('#go')
    d.speed('none')
    check(d.rest() == 'question' and '386,000' in d.title() and '368,000' in d.title(), 'question 1 is about the two amounts', d.title())
    d.answer('386,000.00, the English text')
    check(d.rest() == 'question' and '40%' in d.title(), 'question 2 is about the advance', d.title())
    d.answer('30% in a corrected copy')
    check(d.rest() == 'question' and '4.3' in d.title(), 'question 3 is about the clause without Arabic', d.title())
    d.answer('Ask the author')
    while d.rest() == 'fix':
        d.approve()
    said = d.text('#not-checked')
    check('Not ready to sign' in d.text('.verdict .big') and d.count('open') == 1, 'the same last verdict', d.text('.verdict .big'))
    check('The meaning of the clauses in "Supply contract SC-2027-014.docx" was not compared' in said and 'did not compare what the sentences say' in said, 'the sheet says that the meaning was not compared', said[:200])
    check(not talk(), 'the steps and the sheet do not speak of a model', talk()[:3])
    pg.click('#home')
    d.open('D')
    pg.click('#go')
    check(d.rest() == 'done' and d.text('.verdict .big') == 'Ready to sign' and not talk(), 'the clean folder is ready', d.text('.verdict .big'))
    late = [p for p in Quiet.asked[n:] if p.startswith(('/model/', '/src/model/worker', '/src/model/engine'))]
    check(not late, 'no file of the model is loaded', late[:3])
    Quiet.switch = 'as it is'
    pg.context.close()


# From a quote to the clause in the document and back: from a question, from the agent's steps and from the sheet, wide and on a phone.
def jump(d):
    pg = d.pg
    IN_VIEW = 'e => { const r = e.getBoundingClientRect(), b = (e.closest(".paper-body") ?? document.documentElement).getBoundingClientRect(); return r.bottom > Math.max(0, b.top) && r.top < Math.min(innerHeight, b.bottom); }'
    for name, size in (('wide', {'width': 1366, 'height': 768}), ('phone', {'width': 390, 'height': 800})):
        print(f'From a quote to its clause, {name}')
        pg.set_viewport_size(size)
        d.open('A')
        pg.click('#go')
        d.speed('none')
        check(d.rest() == 'question', 'the first question')
        title = d.title()
        quotes = pg.locator('#slip .pair .quote')
        check(quotes.count() == 2 and all('Show in the document' in x for x in quotes.all_inner_texts()), 'each quote says that it can be opened')
        quotes.nth(1).click()
        time.sleep(0.3)
        here = pg.locator('#front .here')
        check(here.count() == 1 and '2.1 The total contract price' in here.inner_text() and '٢-١ القيمة الإجمالية' in here.inner_text(), 'the whole clause is lit, in both languages', here.all_inner_texts())
        check(here.evaluate(IN_VIEW), 'and it is in view')
        check('table 1, row 4, column 2' in d.text('.paper-head'), 'its place stands above the page', d.text('.paper-head'))
        check(pg.locator('#slip').is_hidden() and pg.evaluate("document.activeElement.id") == 'follow', 'the question does not cover the page, and the focus is on the way back')
        check(d.wide_ok(), 'no sideways scroll')
        check(d.text('#follow') == 'Back to the question', 'the button names the way back', d.text('#follow'))
        pg.click('#follow')
        check(pg.locator('#slip').is_visible() and d.title() == title and pg.locator('#front .here').count() == 0 and pg.locator('#follow').count() == 0, 'the same question is back')
        while d.rest() != 'done':
            d.leave(lambda: pg.locator('.choice').first.click() if d.state() == 'question' else pg.click('[data-approve=yes]'))
        check('This is a first check. It does not replace a careful reading of the documents.' in d.text('#sheet-body'), 'the sheet says that it is a first check')
        line = pg.locator('#sheet-body details').nth(5)
        line.locator('summary').click()
        quote = line.locator('.quote').last
        quote.click()
        time.sleep(0.3)
        check(pg.locator('#front .here').count() == 1 and pg.locator('#front .here').evaluate(IN_VIEW) and d.text('#follow') == 'Back to the sign sheet', 'from the sheet to the clause', d.text('#follow'))
        pg.click('#follow')
        time.sleep(0.3)
        check(d.state() == 'done' and quote.evaluate(IN_VIEW) and quote.evaluate('e => e === document.activeElement'), 'and back to the same line of the sheet')
        check(name == 'phone' or pg.evaluate('scrollY') == 0, 'the page itself has not moved', pg.evaluate('scrollY'))
        # Safari does not put the focus on a button that is clicked.
        pg.evaluate("document.querySelector('#app').focus()")
        quote.evaluate('e => e.click()')
        pg.click('#follow')
        time.sleep(0.3)
        check(quote.evaluate(IN_VIEW) and quote.evaluate('e => e === document.activeElement'), 'the way back does not depend on the focus')
        if name == 'phone':
            pg.click('#home')
            continue
        pg.emulate_media(media='print')
        check(pg.locator('#sheet-body .quote').count() > 0 and pg.locator('#sheet-body .go:visible').count() == 0, 'no "Show in the document" on paper')
        pg.emulate_media(media='screen')
        # Every quote lights its clause and names its own place, also when a correction has changed the words.
        every = '''box => [...document.querySelectorAll(box + ' button.quote')].map((q) => { const place = q.querySelector('.place bdi').nextSibling.data.replace(/^, /, ''); q.click();
            const heads = [...document.querySelectorAll('#front .paper-head p')].map((x) => x.textContent); return { place, heads, lit: document.querySelectorAll('#front .here').length }; })'''
        for box, least in (('#sheet-body', 60), ('#log', 60)):
            seen = pg.evaluate(every, box)
            bad = [x for x in seen if not x['lit'] or not any(h.startswith(x['place']) for h in x['heads'])]
            check(len(seen) >= least and not bad, f'all {len(seen)} quotes of {box} light their clause and name its place', bad[:4])
        changed = [x for x in seen if any('A correction has changed the words' in h for h in x['heads'])]
        check(0 < len(changed) < 20, 'a quote of the old words says that they were changed', len(changed))
        check(d.text('#follow') == 'Back to the agent', 'from the steps the way leads back to the agent', d.text('#follow'))
        pg.click('#follow')
        check(pg.locator('#follow:visible').count() == 0 and pg.locator('#front .here:visible').count() == 0, 'and it does')
        pg.click('#again')
        pg.locator('#spread .thumb').first.click()
        check(d.text('#follow') == 'All documents', 'after "Start again" there is no old step to go back to', d.text('#follow'))
        pg.click('#follow')
        check(pg.locator('#spread').is_visible(), 'the folder is on the desk')
        pg.click('#home')
        d.open('D')
        pg.click('#go')
        d.speed('none')
        check(d.rest() == 'done', 'the clean folder ends')
        pg.evaluate("[...document.querySelectorAll('#log button.quote')].at(-1).click()")
        pg.click('#follow')
        check(pg.locator('#follow:visible').count() == 0, 'the way back works after the last step too')
        pg.click('#home')
    pg.set_viewport_size({'width': 1440, 'height': 900})


def main():
    wait_for_memory()
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    site = f'http://127.0.0.1:{server.server_port}/'
    began = time.time()
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(channel='msedge', headless=True)
            try:
                noise, away, urls = [], [], []

                def watch(pg, quiet=True):
                    pg.set_default_timeout(15000)
                    if quiet:
                        pg.on('console', lambda m: noise.append(m.text) if m.type in ('error', 'warning') else None)
                    pg.on('pageerror', lambda e: noise.append(str(e)))
                    pg.on('request', lambda r: (urls.append(r.url), away.append(r.url) if not r.url.startswith((site, 'blob:', 'data:')) else None))
                    return pg

                pg = watch(browser.new_context(viewport={'width': 1440, 'height': 900}, accept_downloads=True).new_page())
                pg.goto(site)
                pg.wait_for_selector('.folder')
                d = Desk(pg)
                for part in (folder_a, folder_b, folder_c, folder_d, own_files, moved_clauses, jump, small_screen, lambda d: again(d, site), first_minute, lambda d: (d.pg.context.close(), slow_model(browser, site, watch)), lambda d: switched_off(browser, site, watch)):
                    if ONLY and getattr(part, '__name__', '') not in ONLY:
                        continue
                    try:
                        part(d)
                    except Exception as e:  # one broken folder must not hide the others
                        check(False, f'{getattr(part, "__name__", "a part")} went to the end', str(e).splitlines()[0])
                check(not noise, 'no errors in the console', noise[:3])
                check(any(u.endswith('e5-small-en-ar.onnx.gz') for u in urls), 'the requests of the worker of the model are seen here too')
                check(not away, 'no requests to other sites', away[:3])
            finally:
                browser.close()
    finally:
        server.shutdown()
    took = time.time() - began
    check(took < 200, 'under 200 seconds', f'{took:.0f}')
    print(f'\ne2e: {checks} checks, {len(failed)} failed, {took:.0f} s')
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main())
