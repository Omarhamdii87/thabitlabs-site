"""Verify bilingual grid, commodity and licensing journeys on the local build."""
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

    for lang, w in [('en',1360),('ar',375),('ar',1360),('en',375)]:
        p=b.new_page(viewport={'width':w,'height':850},reduced_motion='reduce')
        p.set_default_timeout(8500)
        p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(root) else r.abort())
        prefix='/ar/' if lang=='ar' else '/'
        def switch():
            before=p.evaluate("document.documentElement.lang")
            p.locator('a[hreflang]:has(> span[lang])').first.click()
            p.wait_for_function('l=>document.documentElement.lang!==l',arg=before)
            assert p.locator('link[rel=canonical]').get_attribute('href').endswith(urlsplit(p.url).path)
            assert p.evaluate("""document.title===document.querySelector('meta[property="og:title"]').content""")
        p.goto(root+prefix+'egypt-grid-emission-factor/')
        p.locator('.tl-cookie-bar-actions button').last.click()
        p.fill('#seo-mwh','')
        assert p.input_value('#seo-mwh')==''
        assert p.locator('#grid-reading-help').is_visible()
        assert p.locator('#calculator button.tl-btn-ghost').first.is_disabled()
        p.fill('#seo-mwh','12,5')
        assert p.locator('#grid-reading-help').is_visible()
        p.fill('#seo-mwh','١٬٢٤٧٫٥')
        assert p.locator('#grid-reading-help').count()==0
        p.locator('.tl-grid-filters button').last.click()
        switch()
        assert p.input_value('#seo-mwh')=='١٬٢٤٧٫٥'
        assert p.locator('.grid-records tbody tr').count()==6
        assert '697.24' in p.locator('.grid-records').inner_text()
        with p.expect_download() as download:
            p.locator('#calculator button.tl-btn-ghost').first.click()
        csv = download.value.path().read_text('utf8')
        assert '1247.5 MWh' in csv and '566.342' in csv
        record = p.locator('#factor-ember_lifecycle_2020')
        record.locator('.factor-toggle').press('Enter')
        detail = p.locator('#source-ember_lifecycle_2020')
        assert record.locator('td').nth(2).bounding_box()['width'] > 85
        assert '566.342' in detail.inner_text() and 'ember_lifecycle_2020' in detail.inner_text()
        assert '1,247.5 MWh' in detail.inner_text()
        assert p.locator('.grid-records').evaluate('el => el.scrollWidth <= el.clientWidth+1')
        record.locator('.factor-toggle').press('Space')
        assert not detail.count()
        switch()
        p.locator('.tl-access-links a').last.click()
        p.wait_for_url('**/contact?topic=pro&area=grid#licensing-tiers-heading')
        assert p.locator('#licensing-tiers-heading').bounding_box()['y']<p.viewport_size['height']
        p.locator('[data-select-tier=enterprise]').click()
        assert '1247' not in p.url and p.locator('.tl-draft-area').is_visible()
        p.fill('#inq-org','local-only')
        switch()
        assert p.input_value('#inq-org')=='local-only' and 'local-only' not in p.url
        assert p.input_value('#inq-topic')=='enterprise'
        for sector in ['steel','cement','aluminium','fertilisers']:
            p.goto(root+prefix+'cbam-egypt-'+sector+'/')
            p.fill('#sec-tonnes','4567')
            p.select_option('#sec-year','2034')
            p.fill('#sec-ets','62.5')
            switch()
            assert p.input_value('#sec-tonnes')=='4567'
            assert p.input_value('#sec-year')=='2034'
            assert p.input_value('#sec-ets')=='62.5'
            assert not urlsplit(p.url).query
            if sector=='steel':
                p.locator('.tl-access-links a.tl-btn').click()
                p.wait_for_url('**/contact?topic=pro&area=steel#enquiry-builder')
                assert p.locator('.tl-draft-area').is_visible()
        print(lang,w,'OK',flush=True)
        p.close()
    b.close()
