import { useEffect, useState } from 'react';
import { readNumber } from '../../lib/cbam-inputs.js';
import { childCodes, YEARS } from '../../lib/cbam-allocation.js';
import benchmarks from '../../lib/cbam-benchmarks.js';

// No fallback host. Server markup and the first hydration pass must agree.
export function useApiOrigin() {
  const [origin, setOrigin] = useState('');
  useEffect(() => {
    if (/^https?:$/.test(window.location.protocol)) setOrigin(window.location.origin);
  }, []);
  return origin;
}

const fields = {
  health: [],
  cbam: ['q', 'sector', 'egypt_only', 'year', 'tonnes', 'ets_eur', 'limit'],
  cbam_calc: ['cn', 'tonnes', 'ets_eur', 'actual_intensity', ...YEARS.map(y => 'actual_sefa_' + y)],
  grid: ['series_id', 'source', 'period', 'boundary'],
  regs: ['q', 'year', 'limit'],
};

// Require a complete priceable line. The API can otherwise complete a short prefix.
const codes = new Set();
for (const [key, rows] of Object.entries(benchmarks)) {
  if (!childCodes(key).length) codes.add(key);
  if (key.length <= 8) Object.keys(rows).forEach(cn => codes.add(cn));
}

// Encode query data once for Run and for every copied language. Never splice raw edits into code.
export function requestPath({ key, path }, query) {
  const params = new URLSearchParams(query.trim());
  if (query.includes('#') || /%(?![0-9a-f]{2})/i.test(query)) return null;
  for (const [name, raw] of params) {
    if (!fields[key].includes(name) || params.getAll(name).length !== 1 || !raw.trim()) return null;
    if (/^(tonnes|ets_eur|actual_)/.test(name) && !Number.isFinite(readNumber(params, name))) return null;
    if (name.startsWith('actual_sefa_') && !params.has('actual_intensity')) return null;
    if (name === 'actual_sefa_2034' && readNumber(params, name) !== 0) return null;
    if (name === 'egypt_only' && !['true', 'false'].includes(raw)) return null;
    if (name === 'year' && key === 'cbam' && !YEARS.some(y => String(y) === raw)) return null;
    if (name === 'limit' && !/^[1-9]\d*$/.test(raw)) return null;
  }
  if (key === 'cbam_calc' && (!params.has('tonnes') || !params.has('ets_eur') ||
      !codes.has((params.get('cn') || '').replace(/\s/g, '')))) return null;
  const encoded = params.toString();
  return path + (encoded ? '?' + encoded : '');
}

export function examples(url, schedule) {
  if (!url) return {};
  const code = {
    curl: `curl -fsS "${url}"`,
    python: `import requests\n\nresp = requests.get("${url}", timeout=10)\nresp.raise_for_status()\nprint(resp.json())`,
    js: `const res = await fetch("${url}");\nif (!res.ok) throw new Error("HTTP " + res.status);\nconsole.log(await res.json());`,
  };
  if (!schedule) return code;

  code.excel = `// Excel Power Query > Blank Query > Advanced Editor
let
    Source = Json.Document(Web.Contents("${url}")),
    Rows = Source[schedule],
    Finite = (n) => n is number and not Number.IsNaN(n) and Number.Abs(n) < #infinity,
    ValidCosts = (r) => List.MatchesAll(
        {r[default_cost_eur]?, r[comparison_cost_eur]?, r[avoidable_markup_penalty_eur]?}, Finite),
    Schedule = if List.Count(Rows) <> 9 then error "Expected nine annual rows"
        else if not List.MatchesAll(Rows, ValidCosts) then error "Check annual costs and differences"
        else Table.FromRecords(Rows,
        {"year", "phase_in_pct", "markup_pct", "default_cost_eur", "comparison_cost_eur",
         "avoidable_markup_penalty_eur", "base_intensity_tco2e_per_t", "benchmark_route",
         "sefa_tco2e_per_t", "comparison_basis",
         "comparison_sefa_tco2e_per_t", "actual_intensity_tco2e_per_t"}, MissingField.Error)
in
    Schedule`;

  code.sheets = `// Extensions > Apps Script. =THABIT_CBAM() repeats the request above.
// Without operator SEFA, =THABIT_CBAM(A2, B2, C2) uses CN, tonnes and EUR price. Add D2 for intensity.
function THABIT_CBAM(cn, tonnes, etsEur, actualIntensity) {
  var url = "${url}";
  if (arguments.length) {
    if (url.includes("actual_sefa_")) throw new Error("Edit the operator data in the request and use THABIT_CBAM()");
    if (arguments.length < 3 || arguments.length > 4) throw new Error("Supply CN, tonnes, EUR price and optionally intensity");
    if (!["number", "string"].includes(typeof cn) || !/^[1-9]\\d{3,9}$/.test(String(cn).replace(/\\s/g, ""))) throw new Error("Invalid CN");
    function number(n) {
      if (!["number", "string"].includes(typeof n) || !/^[+]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[+-]?\\d+)?$/i.test(String(n).trim()) || !Number.isFinite(Number(n))) throw new Error("Use a non-negative number");
      return encodeURIComponent(String(n).trim());
    }
    url = url.split("?")[0] + "?cn=" + encodeURIComponent(cn)
      + "&tonnes=" + number(tonnes) + "&ets_eur=" + number(etsEur);
    if (arguments.length === 4) url += "&actual_intensity=" + number(actualIntensity);
  }
  var data = JSON.parse(UrlFetchApp.fetch(url).getContentText());
  if (arguments.length && data.meta.code_digits !== String(cn).replace(/\\s/g, "")) throw new Error("Supply the full product code");
  if (!Array.isArray(data.schedule) || data.schedule.length !== 9) throw new Error("Expected nine annual rows");
  var rows = [["Year", "Phase-In %", "Mark-Up %", "Default Cost (EUR)", "Comparison (EUR)", "Default minus comparison (EUR)", "Base tCO2e/t", "Benchmark route", "Default SEFA tCO2e/t", "Comparison basis",
    "Comparison SEFA tCO2e/t", "Comparison intensity tCO2e/t"]];
  data.schedule.forEach(function (r, i) {
    if (!r || r.year !== 2026 + i || ![r.base_intensity_tco2e_per_t, r.sefa_tco2e_per_t,
        r.comparison_sefa_tco2e_per_t, r.actual_intensity_tco2e_per_t].every(Number.isFinite)) throw new Error("Check annual data");
    if (![r.default_cost_eur, r.comparison_cost_eur, r.avoidable_markup_penalty_eur].every(Number.isFinite))
      throw new Error("Check annual costs and differences for " + r.year);
    rows.push([r.year, r.phase_in_pct, r.markup_pct, r.default_cost_eur, r.comparison_cost_eur,
      r.avoidable_markup_penalty_eur, r.base_intensity_tco2e_per_t, r.benchmark_route,
      r.sefa_tco2e_per_t, r.comparison_basis, r.comparison_sefa_tco2e_per_t, r.actual_intensity_tco2e_per_t]);
  });
  return rows;
}`;
  return code;
}
