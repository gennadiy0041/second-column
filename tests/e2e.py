"""Goes through the four demo folders in the page, like a person: opens a folder, watches the steps,
answers, approves, downloads, and checks the final sheet.

    python -X utf8 tests/e2e.py            run the checks (under 90 seconds)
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

    def log_message(self, *a):
        pass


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
        raise TimeoutError(what)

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
    t = time.time()
    n = d.steps()
    time.sleep(3)
    pace = (d.steps() - n) / (time.time() - t)
    check(0.6 <= pace <= 2.5, 'about one step a second', f'{pace:.1f}')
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
    d.approve()
    check(d.rest() == 'fix' and 'Letter' in d.title(), 'then it proposes a letter to the author', d.title())
    check(pg.locator('#log .step', has_text='again').count() >= 1, 'it has read the corrected copy again')
    d.approve()
    check(d.rest() == 'done', 'the agent stops with a sheet')
    time.sleep(0.3)
    body = d.text('#sheet-body')
    check('Not ready to sign' in body and d.count('open') == 1 and '4.3' in body, 'the sheet: not ready, clause 4.3 is open')
    check(d.count('settled') >= 1, 'a corrected point is counted as settled', d.text('#counts'))
    check(d.ready() == 'no', 'the signature line stays grey')
    check('meaning' in d.text('#not-checked'), 'the sheet says that the meaning was not compared')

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
    check(pg.locator('#model').count() == 0, 'no button for a function that does not exist')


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


def small_screen(d):
    pg = d.pg
    print('At 380 px')
    pg.set_viewport_size({'width': 380, 'height': 800})
    pg.click('#home')
    check(d.wide_ok(), 'the start has no sideways scroll')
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
                pg = browser.new_context(viewport={'width': 1440, 'height': 900}, accept_downloads=True).new_page()
                pg.set_default_timeout(15000)
                noise, away = [], []
                pg.on('console', lambda m: noise.append(m.text) if m.type in ('error', 'warning') else None)
                pg.on('pageerror', lambda e: noise.append(str(e)))
                pg.on('request', lambda r: away.append(r.url) if not r.url.startswith((site, 'blob:', 'data:')) else None)
                pg.goto(site)
                pg.wait_for_selector('.folder')
                d = Desk(pg)
                for part in (folder_a, folder_b, folder_c, folder_d, own_files, small_screen):
                    try:
                        part(d)
                    except Exception as e:  # one broken folder must not hide the others
                        check(False, f'{part.__name__} went to the end', str(e).splitlines()[0])
                check(not noise, 'no errors in the console', noise[:3])
                check(not away, 'no requests to other sites', away[:3])
            finally:
                browser.close()
    finally:
        server.shutdown()
    took = time.time() - began
    check(took < 90, 'under 90 seconds', f'{took:.0f}')
    print(f'\ne2e: {checks} checks, {len(failed)} failed, {took:.0f} s')
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main())
