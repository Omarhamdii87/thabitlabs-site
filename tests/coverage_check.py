"""Check the export/default comparison and its handoff to the licence enquiry draft."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit, parse_qs
import os
import json
from playwright.sync_api import sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        path = urlsplit(self.path).path
        if Path(path.lstrip('/') + '.html').is_file():
            self.path = path + '.html'
        super().do_GET()

    def log_message(self, *args):
        pass


os.chdir(Path(__file__).resolve().parents[1] / "public")
codes = json.loads(Path('data/cbam_egypt_2026.json').read_text('utf8'))['codes']
assert len({code['code_digits'] for code in codes}) == len(codes) == 260
assert all(code['egypt_specific'] == (code['table_used'] == 'Egypt') for code in codes)
exports = [code for code in codes if code['egypt_exports_2025']]
assert len(exports) == 119 and sum(not code['egypt_specific'] for code in exports) == 78

http = ThreadingHTTPServer(('127.0.0.1', 0), Handler)
Thread(target=http.serve_forever, daemon=True).start()
root = 'http://127.0.0.1:' + str(http.server_port)
with sync_playwright() as pw:
    b = pw.chromium.launch(channel="chrome")

    for prefix in ['/', '/ar/']:
        for width in [320, 390, 1360]:
            p=b.new_page(viewport={'width':width, 'height':860}, reduced_motion='reduce',has_touch=width<600)
            if width==390 or (width==1360 and prefix=='/ar/'):
                p.add_init_script("localStorage.setItem('thabit_v9_theme','light')")
            p.set_default_timeout(5500)
            p.route('**/*', lambda r:r.continue_() if r.request.url.startswith(root) else r.abort())
            p.goto(root + prefix + 'notes/cbam-egypt-2026')
            p.locator('.tl-cookie-bar-actions button').last.click()
            p.locator('a[href="#coverage"]').click()
            c=p.locator('#coverage')
            c.get_by_role('button', name='2026').click()
            assert '78' in c.locator('.coverage-ratio').inner_text()
            assert c.locator('tbody td').all_text_contents()==['1','77','19','0','19','0','2','1']
            assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
            with p.expect_download() as file:
                c.locator('[download]').click()
            assert file.value.suggested_filename=='cbam_egypt_2026.json'
            c.locator('button').last.click()
            assert c.locator('tbody td').all_text_contents()==['3','197','27','0','24','0','6','2','1','0']
            c.get_by_role('button', name='2027').click()
            assert c.locator('tbody td').all_text_contents()[:2] == ['196','4']
            assert c.locator('.coverage-ratio').inner_text().startswith('6 ')
            c.get_by_role('button', name='2026').click()
            p.locator('header a[hreflang]').click()
            other='/' if prefix=='/ar/' else '/ar/'
            p.wait_for_url(root+other+'notes/cbam-egypt-2026#coverage')
            assert '199' in c.locator('.coverage-ratio').inner_text()
            assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
            c.locator('.tl-file-links a').click()
            p.wait_for_url(root+other+'contact?topic=pro&area=coverage#enquiry-builder')
            assert p.locator('#inq-topic').input_value()=='pro'
            area=p.locator('.tl-draft-area span').inner_text()
            assert 'CBAM' in area
            href=p.locator('#enquiry-builder a[data-enquiry]').get_attribute('href')
            assert area in parse_qs(urlsplit(href).query)['body'][0]
            print(prefix,width,'passed',flush=True)
            p.close()
    b.close()
http.shutdown()
