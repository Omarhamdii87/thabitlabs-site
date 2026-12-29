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
  assert.equal(body.meta.total_matches, 254);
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

test("grid download, integrity manifest and API agree with the corrected series", async () => {
  const bytes = readFileSync(new URL("../public/data/egypt_grid_factors.json", import.meta.url));
  const snapshot = JSON.parse(bytes);
  const entry = manifest.datasets.egypt_grid_factors;
  assert.equal(entry.bytes, bytes.length);
  assert.equal(entry.sha256, createHash("sha256").update(bytes).digest("hex"));
  const references = readFileSync(new URL("../public/llms-full.txt", import.meta.url), "utf8");
  assert.ok(references.includes(entry.sha256));
  const { data, meta } = await (await invoke(gridGet, "/api/v1/grid-factor")).json();
  assert.deepEqual(data, snapshot.series);
  assert.equal(meta.methodology_url, "https://doi.org/10.5281/zenodo.25661374");
  assert.equal(meta.baseline_use, snapshot.baseline_use);
  const ember = data.filter(row => row.boundary === "lifecycle");
  assert.deepEqual(ember.map(row => [row.period, row.g_per_kwh, row.denominator_gwh]), [
    ["2020", 566.342, 199676], ["2021", 566.067, 210468], ["2022", 567.746, 217650],
    ["2023", 568.292, 223190], ["2024", 570.041, 237625], ["2025", 558.91, 241613],
  ]);
  const factors = Object.fromEntries(data.map(row => [row.series_id, row.g_per_kwh]));
  assert.equal(factors.eehc_fuel_balance_all_2024_25, 384.05);
  assert.equal(factors.eehc_fuel_balance_thermal_2024_25, 442.87);
  for (const row of data) {
    assert.ok(Math.abs(row.g_per_kwh - 1000 * row.t_per_mwh) < 1e-9);
    if (row.series_id.startsWith("eehc_plant_sum_")) {
      assert.equal(row.g_per_kwh, Number((93487772.7893 / row.denominator_gwh).toFixed(2)));
    }
  }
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
  assert.ok(body.meta.cumulative_2026_2034_actuals_eur > body.meta.cumulative_2026_2034_no_markup_eur);
  assert.equal(body.meta.cumulative_avoidable_markup_eur, -5277675);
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
    assert.equal(meta.benchmark_adjustment_applied, true);
    assert.match(meta.disclaimer, /2025\/2620/i);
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
    assert.equal(estimate.benchmark_adjustment_applied, true);
  }
});

// Independent examples from 2025/2620, Annex points 4-5 and the corrected
// 2025/2621 default tables. Unit deduction precedes the price multiplication.
test("Egypt 7601 and rebar use Column B, not the phase-in share of gross emissions", async () => {
  const request = async (cn, tonnes) =>
    (await invoke(cbamCalcGet, "/api/v1/cbam-calc?cn=" + cn + "&tonnes=" + tonnes + "&ets_eur=75")).json();
  const al = await request("7601", 1000);
  const y = al.schedule[0];
  assert.equal(y.benchmark_tco2e_per_t, 1.423);
  assert.equal(y.cbam_factor, 0.975);
  assert.equal(y.sefa_tco2e_per_t, 1.387425);
  assert.equal(y.free_allocation_tco2e, 1387.425);
  assert.equal(y.chargeable_tco2e, 669.575);
  assert.equal(y.default_cost_eur, 50218.13);
  const steel = await request("72142000", 10000);
  assert.equal(steel.schedule[0].benchmark_tco2e_per_t, 1.364);
  assert.equal(steel.schedule[0].default_cost_eur, 2299275);
  assert.equal(steel.schedule[4].cbam_factor, 0.515);
  assert.equal(steel.schedule[4].allocation_status, "published");
  assert.equal(steel.schedule[5].allocation_status, "projection");
  assert.equal(steel.schedule[8].free_allocation_tco2e, 0);
  assert.equal(steel.schedule[8].default_cost_eur, 706875);
  assert.equal((await request("2507008080", 1000)).schedule[0].default_cost_eur, 0);
});

test("Benchmark matching respects TARIC, CN8 detail and the 2028 change", async () => {
  const get = async (cn) => (await invoke(cbamCalcGet, "/api/v1/cbam-calc?cn=" + cn)).json();
  const grouped = await get("731815");
  assert.ok(grouped.matches.includes("73181535"));
  const detail = await get("73181535");
  assert.equal(detail.meta.default_code, "731815");
  assert.equal(detail.schedule[1].benchmark_tco2e_per_t, 1.154);
  assert.equal(detail.schedule[2].benchmark_tco2e_per_t, 1.116);
  assert.equal((await get("73181520")).schedule[2].benchmark_tco2e_per_t, 0.475);
  assert.equal((await get("2523100010")).schedule[0].benchmark_tco2e_per_t, 0.859);
  assert.equal((await get("2523100090")).schedule[0].benchmark_tco2e_per_t, 0.666);
  assert.equal((await get("72052100")).schedule[2].benchmark_tco2e_per_t, 0.647);
  assert.equal((await get("31021012")).schedule[0].markup_pct, 1);
  const parent = await (await invoke(cbamGet, "/api/v1/cbam?q=7205&tonnes=500")).json();
  const unresolved = parent.data.find((r) => r.code_digits === "7205");
  assert.equal(unresolved.estimate, null);
  assert.ok(unresolved.cn8_options.includes("72052100"));
});

test("Operator SEFA is explicit, year-specific and separate from Column B", async () => {
  const url = "/api/v1/cbam-calc?cn=7601&tonnes=1000&ets_eur=75&actual_intensity=1.6";
  const { schedule } = await (await invoke(cbamCalcGet, url + "&actual_sefa_2026=1.4")).json();
  assert.equal(schedule[0].comparison_cost_eur, 15000);
  assert.equal(schedule[0].default_cost_eur, 50218.13);
  assert.equal(schedule[1].comparison_basis, "fixed_default_sefa_sensitivity");
  assert.equal((await invoke(cbamCalcGet, url + "&actual_sefa_2034=1")).status, 400);
  assert.equal((await invoke(cbamCalcGet, "/api/v1/cbam-calc?actual_sefa_2026=1")).status, 400);
});

test("EU 2026/2865 switches both base and route exactly once from 2027", async () => {
  const run = async (cn) => (await invoke(cbamCalcGet, "/api/v1/cbam-calc?cn=" + cn + "&tonnes=1000&ets_eur=75")).json();
  const { schedule } = await run("72142000");
  const [old, next, later] = schedule;
  assert.deepEqual([old.base_intensity_tco2e_per_t, old.benchmark_route, old.default_cost_eur], [3.996, "(C)", 229927.5]);
  assert.deepEqual([next.base_intensity_tco2e_per_t, next.benchmark_route, next.benchmark_tco2e_per_t], [0.725, "(D)", 0.475]);
  assert.deepEqual([next.default_intensity_tco2e_per_t, next.sefa_tco2e_per_t, next.chargeable_tco2e, next.default_cost_eur],
    [0.87, 0.45125, 418.75, 31406.25]);
  assert.equal(later.default_cost_eur, 38625);
  assert.ok(schedule.every(x => x.default_without_markup_cost_eur === x.comparison_cost_eur));
  assert.equal((await run("72083900")).schedule[1].default_cost_eur, 31788.75);
  assert.equal((await run("72052100")).schedule[1].benchmark_route, "(G)");
  assert.equal((await run("73181535")).schedule[1].benchmark_route, "");
});

test("The 2027 Egyptian table keeps four fallback groups and preserves the 2026 download", async () => {
  const rows = async (year, q) => (await invoke(cbamGet, "/api/v1/cbam?year=" + year + "&q=" + q)).json();
  for (const key of ["26011200", "7201", "720219", "720249"]) {
    const row = (await rows(2027, key)).data.find(x => x.code_digits === key);
    assert.equal(row.egypt_specific, false);
    assert.ok(row.total > 0);
    assert.equal(row.total, (await rows(2026, key)).data.find(x => x.code_digits === key).total);
  }
  const { defaultForYear } = await import("../lib/cbam-allocation.js");
  const steel = cbam.codes.filter(x => x.sector === "Iron and steel");
  assert.equal(steel.filter(x => defaultForYear(x, 2027).egypt_specific).length, 196);
  assert.equal(steel.filter(x => defaultForYear(x, 2026).egypt_specific).length, 3);
  assert.equal(cbam.codes.filter(x => x.egypt_specific).length, 61);
  assert.ok(cbam.codes.filter(x => x.sector !== "Iron and steel").every(x => defaultForYear(x, 2027) === x));
});

test("All priced search rows and CN8 alternatives agree with the annual calculator", async () => {
  const query = async (q) => (await invoke(cbamGet, "/api/v1/cbam?year=2028&tonnes=1000&ets_eur=75&q=" + q)).json();
  const prices = async (code) => (await invoke(cbamCalcGet, "/api/v1/cbam-calc?tonnes=1000&ets_eur=75&cn=" + code)).json();
  const { default: register } = await import("../functions/_data/cbam_egypt_2026.js");
  let unresolved = 0;
  for (const { code_digits: code } of register.codes) {
    const row = (await query(code)).data.find((item) => item.code_digits === code);
    if (row.estimate === null) {
      unresolved++;
      assert.equal(row.estimate_status, "requires_cn8");
      assert.ok(row.cn8_options.length > 1);
    }
    for (const child of row.cn8_options || [code]) {
      const priced = child === code ? row : (await query(child)).data[0];
      const annual = (await prices(child)).schedule[2];
      assert.equal(priced.code_digits, child);
      assert.equal(priced.estimate.sefa_tco2e_per_t, annual.sefa_tco2e_per_t);
      assert.equal(priced.estimate.estimated_cbam_cost_eur, annual.default_cost_eur);
    }
  }
  assert.equal(unresolved, 8);
});
