"""Exercise task links, menu dismissal and input retention on mobile and desktop."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit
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
            p.goto(root + prefix + 'egypt-grid-emission-factor/')
            p.locator('.tl-cookie-bar-actions button').last.click()
            toggle = p.locator('.tl-mobile-toggle')
            if width < 1121:
                toggle.click()
                p.keyboard.press('Tab')
                assert p.locator('#site-nav-mobile .tl-tool-links a').first.evaluate('el=>el===document.activeElement')
                p.keyboard.press('Escape')
                assert toggle.get_attribute('aria-expanded') == 'false'
                assert toggle.evaluate('el=>el===document.activeElement')
                toggle.click()
                p.mouse.click(25, 680)
                assert toggle.get_attribute('aria-expanded') == 'false'
                toggle.click()
                links = p.locator('#site-nav-mobile .tl-tool-links a')
            else:
                links = p.locator('footer .tl-tool-links a')
            assert links.count() == 3
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
            links.nth(1).click()
            p.wait_for_url(root + prefix + '?tool=grid#workbench')
            p.locator('#grid-mwh').fill('415')
            for idx, key in [(2, 'regs'), (0, 'cbam'), (1, 'grid')]:
                p.locator('footer .tl-tool-links a').nth(idx).click()
                p.locator('#wb-tab-' + key + '[aria-selected=true]').wait_for()
                assert p.locator('#workbench').evaluate('el=>el===document.activeElement')
            assert p.locator('#grid-mwh').input_value() == '415'
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
            print(prefix, width, 'passed', flush=True)
            p.close()
    b.close()
