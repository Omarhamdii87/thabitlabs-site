import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const root = new URL('../public/', import.meta.url);
const read = file => readFileSync(new URL(file, root));
const origin = 'https://thabitlabs.com';
const routes = Array.from(read('sitemap.xml').toString().matchAll(/<loc>([^<]+)<\/loc>/g),
  m => new URL(m[1]).pathname);
const pages = new Map(routes.map(route => [
  route, read(route.slice(1) + (route.endsWith('/') ? 'index.html' : '.html')).toString(),
]));
const examples = new Map([
  ['/cbam-egypt-steel/', '7214 20 00'],
  ['/cbam-egypt-aluminium/', '7601'],
  ['/cbam-egypt-cement/', '2523 29 00'],
  ['/cbam-egypt-fertilisers/', '3102 10 19'],
]);
const largePreviews = new Set([
  ...examples.keys(), '/methodology', '/notes/cbam-egypt-2026', '/egypt-grid-emission-factor/',
]);

function tag(html, key) {
  const hits = [...html.matchAll(/<meta (?:property|name)="([^"]+)" content="([^"]+)">/g)]
    .filter(hit => hit[1] === key);
  assert.equal(hits.length, 1, key);
  return hits[0][2];
}

test('every published route has its own preview', () => {
  assert.ok(routes.length >= 32);
  assert.equal(new Set([...pages.values()].map(html => tag(html, 'og:image'))).size, routes.length);
});

for (const [route, html] of pages) {
  test('share preview ' + route, () => {
    const ar = route.startsWith('/ar/');
    const enRoute = ar ? route.slice(3) : route;
    const other = ar ? enRoute : '/ar' + route;
    const image = tag(html, 'og:image');
    const alt = tag(html, 'og:image:alt');
    const url = new URL(image);
    assert.equal(tag(html, 'og:url'), origin + route);
    assert.equal(tag(html, 'twitter:image'), image);
    assert.equal(tag(html, 'twitter:card'), 'summary_large_image');
    assert.equal(tag(html, 'twitter:image:alt'), alt);
    assert.equal(tag(pages.get(other), 'og:image:alt'), alt);
    assert.match(alt, /[\u0621-\u064A]/);
    assert.match(alt, /[A-Za-z]/);
    assert.ok(alt.length <= 420);
    assert.equal(url.origin, origin);
    assert.match(url.pathname, /^\/og\/[a-z-]+\.png$/);
    assert.equal(url.pathname.endsWith('-ar.png'), ar);
    const file = read(url.pathname.slice(1));
    assert.equal(file.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.equal(file.readUInt32BE(16), 1200);
    assert.equal(file.readUInt32BE(20), 630);
    assert.equal(tag(html, 'og:image:width'), '1200');
    assert.equal(tag(html, 'og:image:height'), '630');
    const sha = createHash('sha256').update(file).digest('hex').slice(0, 12);
    assert.equal(url.search, '?v=' + sha);
    assert.equal(html.includes('<meta name="robots" content="max-image-preview:large">'),
      largePreviews.has(enRoute));
    const block = html.match(/<script id="workbench-locales" type="application\/json">(.+?)<\/script>/s);
    if (block) {
      const pair = JSON.parse(block[1]);
      for (const [lang, link] of [['en', enRoute], ['ar', '/ar' + enRoute]]) {
        assert.equal(pair[lang].image, tag(pages.get(link), 'og:image'));
        assert.equal(pair[lang].url, origin + link);
      }
    }
    if (examples.has(enRoute)) {
      const code = examples.get(enRoute);
      assert.ok(alt.includes('CN ' + code));
      const content = html.split('<main')[1].split('</main>')[0].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
      assert.ok(content.includes(code));
      assert.ok(['2026', '2034'].every(year => content.includes(year) && alt.includes(year)));
    }
  });
}
