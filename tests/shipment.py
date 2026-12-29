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
            p.goto(url)
            p.evaluate('document.fonts.ready')
            assert not errors,errors
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(l,w)
            assert '2,299,275' in p.locator('.bill-total').inner_text()
            for i,v in [(1,'502,181.25'),(2,'469,106.25'),(0,'2,299,275')]:
                p.locator('.bill-options button').nth(i).click()
                assert v in p.locator('.bill-total').inner_text(),p.locator('.bill-total').inner_text()
            p.locator('.bill-year input').press('ArrowUp')
            assert p.locator('#wb-year').input_value()=='2027'
            assert '314,062.5' in p.locator('.bill-total').inner_text()
            p.locator('.bill-year input').press('Home')
            assert '2,299,275' in p.locator('.bill-total').inner_text()
            p.locator('.bill-year input').press('End')
            assert p.locator('#wb-year').input_value()=='2034'
            assert '2030' in p.locator('.bill small').inner_text()
            p.locator('.bill-options button').nth(1).click()
            p.locator('#wb-tonnes').fill('12345')
            amount = p.locator('.bill-total').inner_text()
            original_title = p.title()
            for path in ['/ar/' if l == '/' else '/', l]:
                p.locator('header a[hreflang]:has(span[lang])').first.click()
                language = 'ar' if path == '/ar/' else 'en'
                p.wait_for_function('lang => document.documentElement.lang === lang', arg=language)
                assert p.url == 'http://127.0.0.1:' + str(http.server_port) + path, p.url
                assert p.locator('link[rel=canonical]').get_attribute('href') == 'https://thabitlabs.com' + path
                assert p.locator('meta[property="og:title"]').get_attribute('content') == p.title()
                assert (p.title() == original_title) == (path == l)
                assert p.locator('.bill-total').inner_text() == amount
                assert p.locator('#wb-tonnes').input_value() == '12345'
                assert p.locator('#wb-year').input_value() == '2034'
                assert p.locator('.bill-options button').nth(1).get_attribute('aria-pressed') == 'true'
            p.goto(url+'?cn=99999999')
            p.locator('.bill-total').wait_for(state='detached')
            p.goto(url+'?cn=7601&ets=0')
            p.wait_for_function("document.querySelector('.bill-total')?.textContent==='€0'")
            assert not errors,errors
            print(w,l,'OK')
            p.close()
    b.close()
http.shutdown()
