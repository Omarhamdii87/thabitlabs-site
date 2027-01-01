import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../public/measurement.js', import.meta.url), 'utf8');

// Run the production queue without a real browser, cookies, or network.
function fixture({ lang = 'en', consent = true, version = 2, privacy = {}, host = 'thabitlabs.com', noindex = false } = {}) {
  const handlers = new Map(), scripts = [];
  const addEventListener = (name, fn) => handlers.set(name, [...handlers.get(name) ?? [], fn]);
  const fire = (name, e = {}) => handlers.get(name)?.forEach(fn => fn(e));
  const window = { addEventListener };
  const location = new URL('https://' + host + (lang === 'ar' ? '/ar' : '') + '/privacy?example=omit#ignore');
  const document = {
    addEventListener, documentElement: { lang }, cookie: '',
    referrer: 'https://example.org/omit?example=omit#ignore',
    querySelector: () => noindex, createElement: () => ({}),
    getElementById: id => scripts.find(t => t.id === id),
    head: { appendChild: script => scripts.push(script) }
  };
  const localStorage = { getItem: key => key === 'thabit_consent' ? JSON.stringify({ version, analytics: consent }) : null };
  runInNewContext(source, { window, document, location, navigator: privacy, localStorage, URL, URLSearchParams, setTimeout: fn => fn() });
  const events = () => Array.from(window.dataLayer ?? [], a => Array.from(a));
  return {
    scripts, events, fire, location, window,
    select(on) { consent = on; fire('thabit:consent'); },
    click(path) {
      const link = Object.assign(new URL(path, location), {
        dataset: {}, closest: () => null,
        getAttribute(name) { return this[name]; },
        setAttribute(name, text) { this[name] = text; }
      });
      fire('click', { target: { closest: () => link } });
    }
  };
}

for (const lang of ['en','ar']) {
  test(lang + ' sets the clean URL and suppresses automatic views before the tag starts', () => {
    const f = fixture({ lang });
    const q = f.events();
    assert.deepEqual(q.map(a => a[0]), ['consent','set','js','config','event']);
    assert.equal(q[0][2].analytics_storage, 'granted');
    assert.equal(q[0][2].ad_storage, 'denied');
    for (const settings of [q[1][1],q[3][2]]) {
      assert.equal(settings.send_page_view, false);
      assert.equal(settings.page_location, f.location.origin + f.location.pathname);
      assert.equal(settings.page_referrer, 'https://example.org');
      assert.equal(settings.allow_google_signals, false);
      assert.equal(settings.allow_ad_personalization_signals, false);
    }
    assert.equal(q[4][1], 'page_view');
    assert.equal(q[4][2].site_language, lang);
    assert.equal(q[4][2].send_to, q[3][1]);
    assert.equal(f.scripts.length, 1);
    assert.equal(f.scripts[0].referrerPolicy, 'no-referrer');
    assert.equal(new URL(f.scripts[0].src).searchParams.get('id'), q[3][1]);
    assert.doesNotMatch(JSON.stringify(q), /omit|ignore/);
  });
}

test('no Google queue before current consent, on previews or when privacy signals block it', () => {
  for (const options of [{ consent: false }, { version: 1 }, { privacy: { globalPrivacyControl: true } },
    { privacy: { doNotTrack: '1' } }, { host: 'preview.example.org' }, { noindex: true }]) {
    const f = fixture(options);
    f.click('/sample.csv');
    assert.equal(f.events().length, 0);
    assert.equal(f.scripts.length, 0);
  }
});

test('consent changes, tab synchronisation and a page restore keep one view per document', () => {
  const f = fixture({ consent: false });
  f.select(true);
  f.select(true);
  f.click('/sample.csv?example=omit');
  f.select(false);
  const stopped = f.events().length;
  f.click('/sample.csv');
  assert.equal(f.events().length, stopped);
  f.select(true);
  f.fire('storage', { key: 'thabit_consent' });
  f.fire('pageshow', { persisted: true });
  f.click('/sample.pdf');
  f.click('mailto:contact@thabitlabs.com?subject=omit');
  const q = f.events();
  assert.equal(f.scripts.length, 1);
  assert.equal(q.filter(a => a[0] === 'config').length, 1);
  assert.deepEqual(q.filter(a => a[0] === 'event').map(a => a[1]),
    ['page_view','resource_click','resource_click','enquiry_email_click']);
  assert.deepEqual(q.filter(a => a[0] === 'consent').map(a => a[2].analytics_storage),
    ['granted','denied','granted']);
  assert.doesNotMatch(JSON.stringify(q), /omit|ignore/);
});

test('a failed storage write cannot leave tracking on after refusal', () => {
  const f = fixture({ consent: true });
  f.fire('thabit:consent', { detail: { localOnly: false } });
  f.fire('pageshow', { persisted: true });
  f.click('/private.csv');
  assert.equal(f.window['ga-disable-G-93FNBVYNF1'], true);
  assert.deepEqual(f.events().filter(a => a[0] === 'event').map(a => a[1]), ['page_view']);
  const fresh = fixture({ consent: false });
  fresh.fire('thabit:consent', { detail: { localOnly: true } });
  fresh.fire('pageshow', { persisted: true });
  assert.equal(fresh.events().filter(a => a[1] === 'page_view').length, 1);
  fresh.fire('storage', { key: 'thabit_consent' });
  assert.equal(fresh.window['ga-disable-G-93FNBVYNF1'], true);
});
