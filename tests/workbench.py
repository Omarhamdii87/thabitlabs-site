"""Exercise workbench navigation and blocked sharing on mobile and desktop."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit, parse_qs, unquote
import os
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
http = ThreadingHTTPServer(('127.0.0.1', 0), Handler)
Thread(target=http.serve_forever, daemon=True).start()
root = 'http://127.0.0.1:' + str(http.server_port)
with sync_playwright() as pw:
    b = pw.chromium.launch(channel="chrome")

    for prefix in ['/', '/ar/']:
        for width in [320, 375, 1360]:
            p = b.new_page(viewport={'width':width, 'height':860}, reduced_motion='reduce')
            p.set_default_timeout(5000)
            p.route('**/*', lambda r:r.continue_() if r.request.url.startswith(root) else r.abort())
            p.add_init_script("Object.defineProperty(navigator,'clipboard',{value:undefined})")
            p.goto(root + prefix + '?private=secret#workbench')
            p.locator('.tl-cookie-bar-actions button').last.click()
            amount = p.locator('#wb-tonnes')
            amount.fill('')
            assert amount.input_value() == ''
            amount.press_sequentially('420')
            assert amount.input_value() == '420'
            p.locator('#wb-sector').select_option('Aluminium')
            p.locator('#wb-cn').select_option('7601')
            if prefix == '/ar/':
                assert 'Unwrought aluminium' not in p.locator('#wb-panel').inner_text()
            p.locator('.wb-exports button').first.click()
            link = p.locator('.wb-manual input')
            assert 'secret' not in link.input_value()
            assert parse_qs(urlsplit(link.input_value()).query)['tonnes'] == ['420']
            assert link.evaluate('el=>el.selectionEnd===el.value.length')
            link.press('Escape')
            arrow = 'ArrowRight' if prefix == '/' else 'ArrowLeft'
            p.locator('#wb-tab-cbam').press(arrow)
            grid = p.locator('#grid-mwh')
            grid.fill('')
            grid.press_sequentially('325')
            assert grid.input_value() == '325'
            p.locator('#wb-tab-grid').press(arrow)
            assert p.locator('#wb-tab-regs').get_attribute('aria-selected') == 'true'
            p.locator('#wb-tab-regs').press('Home')
            assert amount.input_value() == '420'
            assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
            print(prefix, width, 'passed', flush=True)
            p.close()
    b.close()
http.shutdown()
