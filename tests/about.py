"""Run after npm run build with Playwright and Chrome installed."""
from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from pathlib import Path
import os


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


os.chdir(Path(__file__).resolve().parents[1] / "public")
http = ThreadingHTTPServer(('127.0.0.1', 0), Handler)
Thread(target=http.serve_forever, daemon=True).start()
with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome')
    for w in [1440,390,320,768,1024]:
        for l in ['/','/ar/']:
            p=b.new_page(viewport={'width':w,'height':960},device_scale_factor=.72 if w>768 else 1,reduced_motion='reduce' if w<800 else 'no-preference')
            p.set_default_timeout(3500)
            errors=[]
            p.on('pageerror',lambda e: errors.append(str(e)))
            url='http://127.0.0.1:'+str(http.server_port)+l
            theme = 'light' if w in [320, 768, 1024] else 'dark'
            p.add_init_script(f'localStorage.setItem("thabit_v9_theme","{theme}")')
            p.goto(url+'about.html')
            assert p.locator('html').get_attribute('data-theme') == theme
            p.evaluate('document.fonts.ready')

            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(w,l)
            for index, numbers in enumerate([('3.8086','5.5891'),('38.086','55.891'),('380.86','558.91')]):
                p.locator('.about-picker button').nth(index).click()
                assert all(n in p.locator('.about-reading strong').nth(i).inner_text() for i,n in enumerate(numbers))
            p.locator('.about-picker button').first.click()
            p.locator('.about-grid a').click()
            assert p.locator('#grid-mwh').input_value()=='10'
            assert not errors, errors
            p.close()
            print(w,l,'pass')
    b.close()
http.shutdown()
