"""Exercise both language routes without sending mail or using the system clipboard."""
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
        for width in [320, 390, 1440]:
            p = b.new_page(viewport={'width':width, 'height':860}, reduced_motion='reduce')
            p.set_default_timeout(5500)
            errors = []
            p.on('pageerror', lambda e: errors.append(str(e)))
            p.add_init_script("""Object.defineProperty(navigator, 'clipboard', {value: {
                writeText: async text => {
                  if (!window.allowWrite) throw new Error('access denied');
                  window.savedBrief = text;
                }
            }});""")
            p.goto(root + prefix + 'contact')
            p.locator('[data-select-tier="enterprise"]').click()
            p.locator('#inq-org').fill('Demo Co')
            p.locator('#inq-scope').fill('A & B + 50%')
            for path in [prefix, '/ar/' if prefix == '/' else '/', prefix]:
                if p.url != root + path + 'contact':
                    p.locator('header a[hreflang]:has(span[lang])').first.click()
                p.wait_for_url(root + path + 'contact')
                assert p.locator('#inq-topic').input_value() == 'enterprise'
                assert p.locator('#inq-org').input_value() == 'Demo Co'
                assert p.locator('#inq-scope').input_value() == 'A & B + 50%'
                assert p.locator('link[rel="canonical"]').get_attribute('href') == 'https://thabitlabs.com' + path + 'contact'
                assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
                assert p.evaluate("!JSON.stringify([localStorage,sessionStorage]).includes('Demo Co')")
                mail = urlsplit(p.locator('#enquiry-builder a[href^="mailto:"]').get_attribute('href'))
                body = parse_qs(mail.query)['body'][0]
                assert ('مرحبًا' in body) == (path == '/ar/')
                assert 'A & B + 50%' in body
                subject = parse_qs(mail.query)['subject'][0]
                assert 'Demo Co' not in subject and '[TLweb ' in subject
                assert 'Demo Co' in body
            cta = p.locator('#enquiry-builder button[aria-live]')
            cta.click()
            fallback = p.locator('textarea[readonly]')
            fallback.wait_for()
            text = fallback.input_value()
            assert body in text and 'Demo Co' in text
            assert fallback.evaluate('(el) => el === document.activeElement && el.selectionStart === 0 && el.selectionEnd === el.value.length')
            fallback.press('Escape')
            assert cta.evaluate('el => el === document.activeElement')
            p.evaluate('window.allowWrite=true')
            cta.click()
            fallback.wait_for(state='detached')
            assert p.evaluate('window.savedBrief') == text
            p.locator('.tl-brief-preview summary').click()
            buttons = p.locator('.tl-mail-field button')
            for i, expected in enumerate([mail.path, subject, body]):
                buttons.nth(i).click()
                assert p.evaluate('window.savedBrief') == expected
            long_scope = 'نحتاج إلى بيانات سنوية. ' * 16 + 'END'
            p.locator('#inq-scope').fill(long_scope)
            assert not p.locator('#enquiry-builder a[data-enquiry]').count()
            buttons.last.click()
            assert p.evaluate('window.savedBrief').endswith(long_scope)
            p.evaluate('window.allowWrite=false')
            buttons.last.click()
            fallback.wait_for()
            assert fallback.input_value().endswith(long_scope)
            assert fallback.evaluate('el => el === document.activeElement && el.selectionEnd === el.value.length')
            assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
            fallback.press('Escape')
            assert buttons.last.evaluate('el => el === document.activeElement')
            p.locator('#inq-scope').fill('')
            p.locator('.tl-brief-preview summary').click()
            for key in ['billing','legal']:
                p.locator('#inq-topic').select_option(key)
                assert p.locator('#enquiry-builder a[href^="mailto:"]').get_attribute('href').startswith('mailto:'+key+'@thabitlabs.com?')
            if width == 390:
                for route, button in [('docs','button[aria-live="polite"]'), ('brand','.brand-swatch'), ('notes/cbam-egypt-2026','button[aria-live="polite"]')]:
                    p.goto(root + prefix + route)
                    p.locator(button).first.click()
                    fallback.wait_for()
                    assert fallback.input_value().strip()
            if width == 390:
                topic = p.locator('#inq-topic')
                for route, key in [('', 'enterprise'), ('', 'pro'), ('docs', 'sandbox')]:
                    p.goto(root + prefix + route + '?ref=private')
                    target = prefix + 'contact?topic=' + key + '#enquiry-builder'
                    p.locator('a[href="' + target + '"]').first.click()
                    p.wait_for_url(root + target)
                    p.wait_for_function("k => document.querySelector('#inq-topic')?.value === k", arg=key)
                    assert 'private' not in p.url
                    assert topic.bounding_box()['y'] < 860
                    p.go_back()
                    p.go_forward()
                    p.wait_for_function("k => document.querySelector('#inq-topic')?.value === k", arg=key)
                for query in ['billing', 'legal', 'bogus', 'open&topic=pro', '%ZZ', '']:
                    p.goto(root + prefix + 'contact?topic=' + query + '#enquiry-builder')
                    p.wait_for_url(root + prefix + 'contact#enquiry-builder')
                    assert topic.input_value() == 'pro'
                p.goto(root + prefix + 'contact?topic=open&org=private#enquiry-builder')
                p.wait_for_url(root + prefix + 'contact?topic=open#enquiry-builder')
                assert topic.input_value() == 'open'
                assert not p.locator('#inq-org').input_value()
                p.locator('#inq-org').fill('Demo Co')
                p.locator('#inq-scope').fill('Private details')
                topic.select_option('enterprise')
                p.locator('header a[hreflang]:has(span[lang])').first.click()
                other = '/ar/' if prefix == '/' else '/'
                p.wait_for_url(root + other + 'contact?topic=enterprise#enquiry-builder')
                assert topic.input_value() == 'enterprise'
                assert p.locator('#inq-scope').input_value() == 'Private details'
                topic.select_option('legal')
                assert p.url == root + other + 'contact#enquiry-builder'
            assert not errors, errors
            print(prefix, width, 'passed', flush=True)
            p.close()
    b.close()
http.shutdown()
