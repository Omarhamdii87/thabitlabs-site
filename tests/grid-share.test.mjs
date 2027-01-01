import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const read = (name) => readFileSync(fileURLToPath(new URL('../public/' + name, import.meta.url)));
const { series } = JSON.parse(read('data/egypt_grid_factors.json'));
const paths = { en: 'egypt-grid-emission-factor/', ar: 'ar/egypt-grid-emission-factor/' };
const cards = { en: 'grid.png', ar: 'grid-ar.png' };
const site = 'https://thabitlabs.com/';

function meta(html, key) {
  const items = Array.from(html.matchAll(/<meta (?:property|name)="([^"]+)" content="([^"]+)">/g))
    .filter(([, field]) => field === key);
  assert.equal(items.length, 1, key);
  return items[0][2];
}

function checkRecord(id, period, type, gases, boundary, factor) {
  const rows = series.filter((r) => r.series_id === id);
  assert.equal(rows.length, 1);
  const r = rows[0];
  assert.deepEqual([r.period, r.period_type, r.gases, r.boundary, r.g_per_kwh],
    [period, type, gases, boundary, factor], 'Review the card and its alternative when the source changes');
}

test('the two grid preview records still describe the published data', () => {
  checkRecord('eehc_printed_2024_25', '2024/25', 'fiscal_jul_jun', 'CO2_only', 'generation', 380.86);
  checkRecord('ember_lifecycle_2025', '2025', 'calendar', 'CO2e_lifecycle', 'lifecycle', 558.91);
});

const image = {};
for (const [lang, file] of Object.entries(cards)) {
  const data = read('og/' + file);
  const version = createHash('sha256').update(data).digest('hex').slice(0, 12);
  image[lang] = site + 'og/' + file + '?v=' + version;
  test(lang + ' link preview has a large PNG with safe dimensions', () => {
    assert.equal(data.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.equal(data.readUInt32BE(16), 1200);
    assert.equal(data.readUInt32BE(20), 630);
  });
}

const pages = Object.fromEntries(Object.entries(paths).map(([lang, path]) => [lang, read(path + 'index.html').toString()]));
for (const [lang, html] of Object.entries(pages)) {
  test(lang + ' direct links and language changes select the same card', () => {
    assert.equal(meta(html, 'og:url'), site + paths[lang]);
    assert.equal(meta(html, 'og:image'), image[lang]);
    assert.equal(meta(html, 'twitter:image'), image[lang]);
    assert.equal(meta(html, 'og:image:width'), '1200');
    assert.equal(meta(html, 'og:image:height'), '630');
    const alt = meta(html, 'og:image:alt');
    assert.equal(alt, meta(html, 'twitter:image:alt'));
    assert.equal(alt, meta(pages.en, 'og:image:alt'));
    for (const token of ['EEHC 2024/25', '380.86 g CO₂/kWh', 'Ember 2025', '558.91 g CO₂e/kWh',
      'التوليد', 'دورة الحياة', 'Generation', 'Lifecycle', 'electricity', 'الكهرباء']) assert.ok(alt.includes(token), token);
    const block = html.match(/<script id="workbench-locales" type="application\/json">(.+?)<\/script>/s);
    const localised = JSON.parse(block[1]);
    for (const code of ['en', 'ar']) {
      assert.equal(localised[code].image, image[code]);
      assert.equal(localised[code].url, site + paths[code]);
    }
  });
}
