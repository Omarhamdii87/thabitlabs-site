import test from "node:test";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import cbam from "../functions/_data/cbam_egypt_2026.js";
import manifest from "../functions/_data/manifest.js";
import assert from "node:assert/strict";
import { onRequest as middleware } from "../functions/api/v1/_middleware.js";
import { onRequestGet as healthGet } from "../functions/api/v1/health.js";
import { onRequestGet as cbamGet } from "../functions/api/v1/cbam.js";
import { onRequestGet as gridGet } from "../functions/api/v1/grid-factor.js";
import { onRequestGet as regsGet } from "../functions/api/v1/regulations.js";
import { onRequestGet as cbamCalcGet } from "../functions/api/v1/cbam-calc.js";

async function invoke(handler, path, headers = {}, env = { THABIT_PRO_KEYS: "tl_pro_test_key" }) {
  const request = new Request("https://thabitlabs.com" + path, { method: "GET", headers });
  const ctx = {
    request,
    env,
    data: {},
    next: () => handler(ctx),
  };
  return middleware(ctx);
}

test("GET /api/v1/health returns ok with exact dataset counts and CORS headers", async () => {
  const res = await invoke(healthGet, "/api/v1/health");
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("Access-Control-Allow-Origin"), "*");
  assert.equal(res.headers.get("X-Thabit-Tier"), "open_core");
  const body = await res.json();
  assert.equal(body.status, "ok");
  assert.equal(body.datasets.cbam_egypt_2026.records, 260);
  assert.equal(body.datasets.egypt_grid_factors.records, 17);
  assert.equal(body.datasets.egypt_electricity_regulations.records, 149);
});

test("CBAM lookup preserves benchmark indicators including grade alternatives and blanks", async () => {
  for (const [q, route] of [["7601", "(K)"], ["72142000", "(C)"], ["7205", "(C)/(F)"], ["2507008080", ""]]) {
    const response = await invoke(cbamGet, `/api/v1/cbam?q=${q}`);
    assert.equal(response.status, 200);
    const { data } = await response.json();
    assert.equal(data.find((row) => row.code_digits === q)?.route, route, q);
  }
});

test("CBAM download matches the API dataset and its published manifest", () => {
  const bytes = readFileSync(new URL("../public/data/cbam_egypt_2026.json", import.meta.url));
  const entry = manifest.datasets.cbam_egypt_2026;
  assert.deepEqual(JSON.parse(bytes), cbam);
  assert.equal(entry.bytes, bytes.length);
  assert.equal(entry.sha256, createHash("sha256").update(bytes).digest("hex"));
  assert.equal(cbam.codes.filter((row) => row.route).length, 169);
  const references = readFileSync(new URL("../public/llms-full.txt", import.meta.url), "utf8");
  assert.ok(references.includes(entry.sha256), "Update the download checksum in llms-full.txt");
  assert.deepEqual(JSON.parse(readFileSync(new URL("../public/data/manifest.json", import.meta.url))), manifest);
});

test("GET /api/v1/cbam filters Egypt-specific defaults and computes 2030 EUR liability", async () => {
  const res = await invoke(cbamGet, "/api/v1/cbam?egypt_only=true&year=2030&tonnes=10000&ets_eur=75&limit=5");
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.meta.total_matches, 61);
  assert.equal(body.meta.returned, 5);
  assert.ok(body.data.every((r) => r.egypt_specific === true));
  assert.ok(body.data[0].estimate.estimated_cbam_cost_eur > 0);
});

test("X-API-Key gating rejects bad keys (401) and lifts cap on valid Pro key", async () => {
  const bad = await invoke(cbamGet, "/api/v1/cbam?limit=100", { "X-API-Key": "wrong_key" });
  assert.equal(bad.status, 401);

  const openRes = await invoke(cbamGet, "/api/v1/cbam?limit=100");
  const openBody = await openRes.json();
  assert.equal(openBody.meta.returned, 25);

  const proRes = await invoke(cbamGet, "/api/v1/cbam?limit=100", { "X-API-Key": "tl_pro_test_key" });
  assert.equal(proRes.status, 200);
  assert.equal(proRes.headers.get("X-Thabit-Tier"), "pro");
  const proBody = await proRes.json();
  assert.equal(proBody.meta.returned, 100);
});

test("GET /api/v1/grid-factor returns EEHC 2024/25 official printed 380.86 g/kWh", async () => {
  const res = await invoke(gridGet, "/api/v1/grid-factor?series_id=eehc_printed_2024_25");
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.meta.total_matches, 1);
  assert.equal(body.data[0].g_per_kwh, 380.86);
  assert.equal(body.data[0].t_per_mwh, 0.38086);
});

test("grid metadata distinguishes the dataset baseline from the filtered rows", async () => {
  const cases = [
    ["", 17, true],
    ["?period=2024%2F25&boundary=generation", 5, true],
    ["?series_id=eehc_printed_2024_25", 1, true],
    ["?source=ember", 6, false],
    ["?boundary=lifecycle", 6, false],
    ["?series_id=ember_lifecycle_2025", 1, false],
    ["?series_id=eehc_printed_2024_25&boundary=lifecycle", 0, false],
  ];
  for (const [query, count, included] of cases) {
    const response = await invoke(gridGet, "/api/v1/grid-factor" + query);
    assert.equal(response.status, 200, query);
    const { meta, data } = await response.json();
    assert.equal(meta.recommended_baseline_id, "eehc_printed_2024_25", query);
    assert.equal(data.length, count, query);
    assert.equal(meta.total_matches, count, query);
    assert.equal(meta.recommended_baseline_in_results, included, query);
    assert.equal(data.some(row => row.series_id === meta.recommended_baseline_id), included, query);
  }
});

test("GET /api/v1/regulations searches Arabic titles across 149 EgyptERA PDFs", async () => {
  const res = await invoke(regsGet, "/api/v1/regulations?q=" + encodeURIComponent("اتفاقية"));
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.ok(body.meta.total_matches >= 1);
  assert.ok(body.data[0].source_url.startsWith("https://egyptera.org/"));
});

test("GET /api/v1/cbam-calc returns 9-year schedule, EU ETS scenarios, and A+ security headers", async () => {
  const res = await invoke(cbamCalcGet, "/api/v1/cbam-calc?cn=72142000&tonnes=10000&ets_eur=75");
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("X-Thabit-API-Version"), "1.2.0");
  assert.ok((res.headers.get("Strict-Transport-Security") || "").includes("max-age=31536000"));
  assert.equal(res.headers.get("X-Content-Type-Options"), "nosniff");
  assert.equal(res.headers.get("X-Frame-Options"), "DENY");
  const body = await res.json();
  assert.equal(body.schedule.length, 9);
  assert.equal(body.schedule[4].year, 2030);
  assert.equal(body.ets_scenarios.length, 3);
  assert.equal(body.ets_scenarios[0].ets_eur, 55);
  assert.equal(body.ets_scenarios[2].ets_eur, 100);
  assert.equal(body.meta.custom_actual_intensity_applied, false);
  assert.ok(body.meta.cumulative_avoidable_markup_eur > 0);
});

test("GET /api/v1/cbam-calc models custom verified plant actual_intensity accurately", async () => {
  const res = await invoke(
    cbamCalcGet,
    "/api/v1/cbam-calc?cn=72142000&tonnes=10000&ets_eur=75&actual_intensity=2.10"
  );
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.meta.custom_actual_intensity_applied, true);
  assert.equal(body.meta.actual_intensity_tco2e_per_t, 2.1);
  assert.ok(body.meta.cumulative_2026_2034_actuals_eur < body.meta.cumulative_2026_2034_no_markup_eur);
  assert.ok(body.meta.cumulative_avoidable_markup_eur > 9000000);
});

test("GET /api/v1/cbam-calc preserves explicit zero tonnes and zero ets_eur", async () => {
  const res = await invoke(
    cbamCalcGet,
    "/api/v1/cbam-calc?cn=72142000&tonnes=0&ets_eur=0&actual_intensity=0"
  );
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.meta.tonnes, 0);
  assert.equal(body.meta.ets_eur, 0);
  assert.equal(body.meta.actual_intensity_tco2e_per_t, 0);
  assert.equal(body.meta.cumulative_2026_2034_default_eur, 0);
});

test("Calculator explains ambiguous prefixes instead of choosing the first product", async () => {
  const res = await invoke(cbamCalcGet, "/api/v1/cbam-calc?cn=7214");
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.equal(body.parameter, "cn");
  assert.equal(body.match_count, 5);
  assert.ok(body.matches.includes("72142000"));
  assert.ok(!body.schedule);
  assert.equal((await invoke(cbamCalcGet, "/api/v1/cbam-calc?cn=99999999")).status, 404);
});

test("Calculator keeps exact codes, spaced codes, unique prefixes and omitted defaults", async () => {
  for (const [query, code] of [["", "72142000"], ["cn=7601", "7601"], ["cn=7214%2020%2000", "72142000"], ["cn=721420", "72142000"]]) {
    const res = await invoke(cbamCalcGet, "/api/v1/cbam-calc?" + query);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.meta.code_digits, code);
    assert.equal(body.meta.tonnes, 10000);
    assert.equal(body.meta.ets_eur, 75);
  }
});

test("Calculator rejects malformed, ambiguous and duplicate inputs before producing costs", async () => {
  for (const query of ["cn=", "cn=ABC", "cn=7214&cn=7601", "tonnes=1,000", "actual_intensity=1,85",
    "ets_eur=75EUR", "tonnes=2&tonnes=3", "ets_eur=-1", "actual_intensity=-2", "tonnes= ",
    "tonnes=1e999", "actual_intensity=NaN", "ets_eur=0x10", "tonnes=1e307&ets_eur=1e308"]) {
    const res = await invoke(cbamCalcGet, "/api/v1/cbam-calc?" + query);
    assert.equal(res.status, 400, query);
    assert.ok(!(await res.json()).schedule, query);
  }
});

test("Calculator distinguishes a reference comparison from an entered zero", async () => {
  for (const [param, expected] of [["", "base_default"], ["&actual_intensity=0", "user_input"]]) {
    const res = await invoke(cbamCalcGet, "/api/v1/cbam-calc?cn=7601" + param);
    const { meta } = await res.json();
    assert.equal(meta.comparison_source, expected);
    assert.equal(meta.route, "(K)");
    assert.equal(meta.benchmark_adjustment_applied, false);
    assert.match(meta.disclaimer, /phase-in/i);
  }
});

test("Annual and cumulative estimates reconcile with every matching price scenario", async () => {
  for (const price of [55, 75, 100]) {
    const res = await invoke(cbamCalcGet, "/api/v1/cbam-calc?cn=7601&tonnes=1.23&actual_intensity=2.5&ets_eur=" + price);
    const { meta, schedule, ets_scenarios } = await res.json();
    const scenario = ets_scenarios.find((s) => s.ets_eur === price);
    for (const [key, column] of [["default", "default_cost_eur"], ["actuals", "verified_actuals_cost_eur"], ["no_markup", "default_without_markup_cost_eur"]]) {
      const total = "cumulative_2026_2034_" + key + "_eur";
      assert.equal(scenario[total], meta[total]);
      assert.equal(meta[total], +schedule.reduce((sum, r) => sum + r[column], 0).toFixed(2));
    }
    assert.equal(scenario.cumulative_savings_vs_default_eur, meta.cumulative_avoidable_markup_eur);
    assert.ok(meta.cumulative_avoidable_markup_eur < 0);
  }
});

test("Lookup rejects invalid estimate inputs instead of guessing a year or price", async () => {
  for (const q of ["tonnes=1%2C000", "ets_eur=75EUR", "ets_eur=-1", "year=2026x", "year=2025", "year=2035",
    "year=2026&year=2027", "tonnes=", "tonnes=1&tonnes=2", "tonnes=1e307&ets_eur=1e308"]) {
    const res = await invoke(cbamGet, "/api/v1/cbam?q=7601&" + q);
    assert.equal(res.status, 400, q);
    assert.ok(!(await res.json()).data);
  }
});

test("Search preserves multiple matches, default year, and explicit zeroes", async () => {
  const response = await invoke(cbamGet, "/api/v1/cbam?q=7214&tonnes=0");
  const { data } = await response.json();
  assert.equal(data.length, 5);
  assert.ok(data.every((r) => r.compliance_year === 2026 && !r.estimate));
  const zero = await invoke(cbamGet, "/api/v1/cbam?q=7601&tonnes=1&ets_eur=0");
  const { data: [row] } = await zero.json();
  assert.equal(row.estimate.estimated_cbam_cost_eur, 0);
  assert.equal(row.estimate.ets_eur_per_tco2e, 0);
});

test("Lookup and schedule give the same annual default estimate for fractional tonnes", async () => {
  const params = "tonnes=1.23&ets_eur=75";
  const calc = await invoke(cbamCalcGet, "/api/v1/cbam-calc?cn=7601&" + params);
  const { schedule } = await calc.json();
  for (const year of schedule) {
    const res = await invoke(cbamGet, "/api/v1/cbam?q=7601&year=" + year.year + "&" + params);
    const { data: [{ estimate }] } = await res.json();
    assert.equal(estimate.embedded_tco2e, year.default_embedded_tco2e);
    assert.equal(estimate.estimated_cbam_cost_eur, year.default_cost_eur);
    assert.equal(estimate.benchmark_adjustment_applied, false);
  }
});
