import test from 'node:test';
import assert from 'node:assert/strict';
import { examples, requestPath } from '../src/utils/apiExamples.js';
import { onRequestGet } from '../functions/api/v1/cbam-calc.js';

const spec = { key: 'cbam_calc', path: '/api/v1/cbam-calc' };

test('preserve zeroes in a browser without URLSearchParams.size', () => {
  const params = URLSearchParams.prototype;
  const size = Object.getOwnPropertyDescriptor(params, 'size');
  try {
    delete params.size;
    const q = '?cn=72142000&tonnes=0&ets_eur=0&actual_intensity=0&actual_sefa_2027=0';
    assert.equal(requestPath(spec, q), spec.path + q);
    assert.equal(requestPath({ key: 'health', path: '/health' }, ''), '/health');
  } finally {
    if (size) Object.defineProperty(params, 'size', size);
  }
});

test('spreadsheet comparisons use the operator allocation, including zero', async () => {
  const q = '?cn=72142000&tonnes=1000&ets_eur=75&actual_intensity=2.10&actual_sefa_2027=0';
  const url = 'https://example.invalid' + requestPath(spec, q);
  const res = await onRequestGet({ request: new Request(url), data: { maxLimit: 300 } });
  const body = await res.text();
  const code = examples(url, true);
  const fetcher = { fetch(link) {
    assert.equal(link, url);
    return { getContentText: () => body };
  } };
  const [headers, , row] = new Function('UrlFetchApp', code.sheets + '\nreturn THABIT_CBAM();')(fetcher);
  assert.deepEqual(headers.slice(8), ['Default SEFA tCO2e/t', 'Comparison basis',
    'Comparison SEFA tCO2e/t', 'Comparison intensity tCO2e/t']);
  assert.deepEqual(row.slice(8), [0.45125, 'operator_sefa_input', 0, 2.1]);
  assert.equal(row[0], 2027);
  assert.equal(row[4], 157500);
  assert.equal(row[4], (row[11] - row[10]) * 1000 * 75);
  assert.match(code.excel, /"sefa_tco2e_per_t", "comparison_basis",\s*"comparison_sefa_tco2e_per_t", "actual_intensity_tco2e_per_t"/);
});

test('reject a partial or non-finite annual amount instead of returning a difference', async () => {
  const url = 'https://example.invalid' + spec.path + '?cn=72142000&tonnes=1000&ets_eur=75&actual_intensity=2.10&actual_sefa_2027=0';
  const response = await onRequestGet({ request: new Request(url), data: { maxLimit: 300 } });
  const data = await response.json();
  const { sheets } = examples(url, true);
  let body;
  const run = new Function('UrlFetchApp', sheets + '\nreturn THABIT_CBAM;')({
    fetch: () => ({ getContentText: () => body }),
  });
  const amounts = ['default_cost_eur', 'comparison_cost_eur', 'avoidable_markup_penalty_eur'];
  for (const [i, row] of data.schedule.entries()) {
    for (const field of amounts) {
      const original = row[field];
      for (const bad of [undefined, null, '', '0', false, 'overflow']) {
        row[field] = bad;
        body = JSON.stringify(data).replace('"overflow"', '1e309');
        assert.throws(run, /Check annual/, field + ' in ' + row.year);
      }
      row[field] = original;
    }
    const zero = { ...row, default_cost_eur: 0, comparison_cost_eur: 0, avoidable_markup_penalty_eur: 0 };
    body = JSON.stringify({ ...data, schedule: data.schedule.map(r => r === row ? zero : r) });
    assert.deepEqual(run()[i + 1].slice(3, 6), [0, 0, 0]);
  }
});
