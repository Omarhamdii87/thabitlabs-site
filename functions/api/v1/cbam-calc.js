import { badInput, readNumber } from "../../../lib/cbam-inputs.js";
import cbam from "../../_data/cbam_egypt_2026.js";

import {
  ASSUMPTIONS, YEARS, allocationFields, childCodes, comparisonCost,
  computeCbamLiability, defaultForYear, detailRow, round,
} from "../../../lib/cbam-allocation.js";

const ETS_SCENARIOS = [
  { key: "low", label: "Low EU ETS", ets_eur: 55 },
  { key: "base", label: "Base EU ETS", ets_eur: 75 },
  { key: "high", label: "High EU ETS", ets_eur: 100 },
];

function project(row, tonnes, actualIntensity, etsEur, operatorSefa) {
  let cumulativeDefaultEur = 0;
  let cumulativeNoMarkupEur = 0;
  let cumulativeActualsEur = 0;

  const schedule = YEARS.map((year) => {
    const result = computeCbamLiability({
      code: row.code_digits, totalIntensity: row.total, sector: row.sector, year, tonnes, etsEur,
    });
    const { markup, phaseIn: phase_in, effectiveIntensity: defaultIntensity,
      liabilityEur: defaultCostEur, noMarkupEur: noMarkupCostEur } = result;
    const defaultEmbedded = round(result.embeddedEmissions, 8);
    const basis = defaultForYear(row, year);
    const comparison = actualIntensity ?? result.baseIntensity;
    const actualsEmbedded = round(comparison * tonnes, 8);
    const comparisonSefa = operatorSefa[year] ?? result.sefa;
    const actualsCostEur = comparisonCost(comparison, comparisonSefa, tonnes, etsEur);
    const avoidablePenaltyEur = +(defaultCostEur - actualsCostEur).toFixed(2);
    cumulativeDefaultEur += defaultCostEur;
    cumulativeNoMarkupEur += noMarkupCostEur;
    cumulativeActualsEur += actualsCostEur;
    return {
      year,
      ...allocationFields(result),
      table_used: basis.table_used, egypt_specific: basis.egypt_specific, route: basis.route,
      comparison_sefa_tco2e_per_t: comparisonSefa,
      comparison_basis: operatorSefa[year] === undefined ? "fixed_default_sefa_sensitivity" : "operator_sefa_input",
      comparison_cost_eur: actualsCostEur,
      phase_in_pct: +(phase_in * 100).toFixed(1),
      markup_pct: +(markup * 100).toFixed(1),
      default_intensity_tco2e_per_t: defaultIntensity,
      actual_intensity_tco2e_per_t: comparison,
      default_embedded_tco2e: defaultEmbedded,
      actuals_embedded_tco2e: actualsEmbedded,
      default_cost_eur: defaultCostEur,
      default_without_markup_cost_eur: noMarkupCostEur,
      verified_actuals_cost_eur: actualsCostEur,
      avoidable_markup_penalty_eur: avoidablePenaltyEur,
    };
  });

  return {
    schedule,
    totals: {
      ets_eur: etsEur,
      cumulative_2026_2034_default_eur: +cumulativeDefaultEur.toFixed(2),
      cumulative_2026_2034_no_markup_eur: +cumulativeNoMarkupEur.toFixed(2),
      cumulative_2026_2034_actuals_eur: +cumulativeActualsEur.toFixed(2),
      cumulative_savings_vs_default_eur: +(cumulativeDefaultEur - cumulativeActualsEur).toFixed(2),
    },
  };
}

export async function onRequestGet(context) {
  const params = new URL(context.request.url).searchParams;
  for (const key of ["cn", "tonnes", "ets_eur", "actual_intensity"]) {
    if (params.getAll(key).length > 1) return badInput(key, "Supply each parameter once.");
  }

  const rawCn = (params.get("cn") ?? "72142000").replace(/\s+/g, "");
  if (!/^\d+$/.test(rawCn)) return badInput("cn", "Use a product code with digits and optional spaces.");
  let row = cbam.codes.find((item) => item.code_digits === rawCn);
  if (!row) row = detailRow(cbam.codes, rawCn);
  if (!row) {
    const matches = cbam.codes.filter((item) => item.code_digits.startsWith(rawCn));
    if (matches.length > 1) {
      return badInput("cn", "This prefix matches several products. Supply a more specific code.", {
        match_count: matches.length,
        matches: matches.slice(0, 10).map((item) => item.code_digits),
      });
    }
    row = matches[0];
  }
  if (!row || typeof row.total !== "number") {
    return Response.json({
      error: "CN code not found in compiled EU CBAM 2026 register.",
      hint: "Try ?cn=72142000&tonnes=10000&ets_eur=75&actual_intensity=2.10",
    }, { status: 404 });
  }

  const children = childCodes(row.code_digits);
  if (children.length) {
    return badInput("cn", "Free allocation differs by product. Select an eight-digit CN code.", {
      matches: children, match_count: children.length,
    });
  }
  const tonnes = readNumber(params, "tonnes", 10000);
  const etsEur = readNumber(params, "ets_eur", 75);
  const parsedActual = readNumber(params, "actual_intensity", row.total);
  for (const [key, n] of Object.entries({ tonnes, ets_eur: etsEur, actual_intensity: parsedActual })) {
    if (!Number.isFinite(n)) {
      return badInput(key, "Use a non-negative number with a decimal point and no grouping separators.");
    }
  }
  const customActualProvided = params.has("actual_intensity");
  const actualIntensity = customActualProvided ? parsedActual : null;
  const operatorSefa = {};
  for (const key of params.keys()) {
    if (!key.startsWith("actual_sefa")) continue;
    const year = Number(key.slice(-4));
    const input = readNumber(params, key);
    if (!customActualProvided || !YEARS.includes(year) || key !== `actual_sefa_${year}` ||
        params.getAll(key).length !== 1 || !Number.isFinite(input) || (year === 2034 && input !== 0)) {
      return badInput(key, "Supply actual_intensity and one non-negative operator SEFA per reporting year as actual_sefa_YYYY. SEFA is zero in 2034.");
    }
    operatorSefa[year] = input;
  }

  // Use the same annual rounding for the chosen price and the three comparison prices.
  const { schedule, totals } = project(row, tonnes, actualIntensity, etsEur, operatorSefa);
  const etsScenarios = ETS_SCENARIOS.map(({ key, label, ets_eur }) => ({
    key, label, ...project(row, tonnes, actualIntensity, ets_eur, operatorSefa).totals,
  }));
  const results = [totals, ...etsScenarios, ...schedule];
  if (results.some((entry) => Object.values(entry).some((n) => typeof n === "number" && !Number.isFinite(n)))) {
    return badInput("calculation", "Inputs exceed the supported calculation range.");
  }

  return new Response(
    JSON.stringify(
      {
        status: "ok",
        meta: {
          cn_code: row.cn_code,
          code_digits: row.code_digits,
          sector: row.sector,
          description: row.description,
          base_year: 2026,
          annual_basis: "See schedule for each import year. Header defaults describe 2026.",
          egypt_specific: Boolean(row.egypt_specific),
          route: row.route,
          benchmark_adjustment_applied: true,
          default_code: row.default_code || row.code_digits,
          allocation_method: "EU 2025/2620 Annex point 4, Equation 6, Column B",
          comparison_sefa_years: Object.keys(operatorSefa).map(Number),
          comparison_source: customActualProvided ? "user_input" : "base_default",
          base_intensity_tco2e_per_t: row.total,
          actual_intensity_tco2e_per_t: actualIntensity ?? row.total,
          custom_actual_intensity_applied: customActualProvided,
          tonnes,
          ets_eur: etsEur,
          ets_source:
            "Illustrative EU ETS EUA range (EEX / ICE benchmark reference; user-adjustable via ets_eur).",
          cumulative_2026_2034_default_eur: totals.cumulative_2026_2034_default_eur,
          cumulative_2026_2034_no_markup_eur: totals.cumulative_2026_2034_no_markup_eur,
          cumulative_2026_2034_actuals_eur: totals.cumulative_2026_2034_actuals_eur,
          cumulative_avoidable_markup_eur: totals.cumulative_savings_vs_default_eur,
          disclaimer:
            ASSUMPTIONS + " A plant intensity alone is a sensitivity with the default deduction held fixed. Supply actual_sefa_YYYY for operator-specific comparisons. Legacy actuals fields are comparisons, not verified liabilities.",
        },
        ets_scenarios: etsScenarios,
        schedule,
      },
      null,
      2
    ),
    { status: 200, headers: { "Content-Type": "application/json; charset=utf-8" } }
  );
}
