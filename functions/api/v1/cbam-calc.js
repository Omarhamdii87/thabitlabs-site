import cbam from "../../_data/cbam_egypt_2026.js";

const YEARS = [
  { year: 2026, phase_in: 0.025 },
  { year: 2027, phase_in: 0.05 },
  { year: 2028, phase_in: 0.1 },
  { year: 2029, phase_in: 0.225 },
  { year: 2030, phase_in: 0.485 },
  { year: 2031, phase_in: 0.61 },
  { year: 2032, phase_in: 0.735 },
  { year: 2033, phase_in: 0.86 },
  { year: 2034, phase_in: 1.0 },
];

const ETS_SCENARIOS = [
  { key: "low", label: "Low EU ETS", ets_eur: 55 },
  { key: "base", label: "Base EU ETS", ets_eur: 75 },
  { key: "high", label: "High EU ETS", ets_eur: 100 },
];

function markupFor(sector, year) {
  const s = (sector || "").toLowerCase();
  if (s.includes("electricity")) return 0;
  if (s.includes("fertiliser") || s.includes("fertilizer")) return 0.01;
  if (year <= 2026) return 0.1;
  if (year === 2027) return 0.2;
  return 0.3;
}

function project(row, tonnes, actualIntensity, etsEur) {
  let cumulativeDefaultEur = 0;
  let cumulativeNoMarkupEur = 0;
  let cumulativeActualsEur = 0;

  const schedule = YEARS.map(({ year, phase_in }) => {
    const markup = markupFor(row.sector, year);
    const defaultIntensity = +(row.total * (1 + markup)).toFixed(4);
    const defaultEmbedded = +(defaultIntensity * tonnes).toFixed(2);
    const actualsEmbedded = +(actualIntensity * tonnes).toFixed(2);
    const defaultCostEur = +(defaultEmbedded * phase_in * etsEur).toFixed(2);
    const noMarkupCostEur = +(row.total * tonnes * phase_in * etsEur).toFixed(2);
    const actualsCostEur = +(actualsEmbedded * phase_in * etsEur).toFixed(2);
    const avoidablePenaltyEur = +(defaultCostEur - actualsCostEur).toFixed(2);
    cumulativeDefaultEur += defaultCostEur;
    cumulativeNoMarkupEur += noMarkupCostEur;
    cumulativeActualsEur += actualsCostEur;
    return {
      year,
      phase_in_pct: +(phase_in * 100).toFixed(1),
      markup_pct: +(markup * 100).toFixed(1),
      default_intensity_tco2e_per_t: defaultIntensity,
      actual_intensity_tco2e_per_t: actualIntensity,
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

function badInput(parameter, error, extra = {}) {
  return Response.json({ error, parameter, ...extra }, { status: 400 });
}

// Only omission selects a default. Do not interpret a thousands separator as a decimal.
function readNumber(params, key, fallback) {
  if (!params.has(key)) return fallback;
  const raw = params.get(key).trim();
  if (!/^[+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(raw)) return NaN;
  return Number(raw);
}

export async function onRequestGet(context) {
  const params = new URL(context.request.url).searchParams;
  for (const key of ["cn", "tonnes", "ets_eur", "actual_intensity"]) {
    if (params.getAll(key).length > 1) return badInput(key, "Supply each parameter once.");
  }

  const rawCn = (params.get("cn") ?? "72142000").replace(/\s+/g, "");
  if (!/^\d+$/.test(rawCn)) return badInput("cn", "Use a product code with digits and optional spaces.");
  let row = cbam.codes.find((item) => item.code_digits === rawCn);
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

  const tonnes = readNumber(params, "tonnes", 10000);
  const etsEur = readNumber(params, "ets_eur", 75);
  const parsedActual = readNumber(params, "actual_intensity", row.total);
  for (const [key, n] of Object.entries({ tonnes, ets_eur: etsEur, actual_intensity: parsedActual })) {
    if (!Number.isFinite(n)) {
      return badInput(key, "Use a non-negative number with a decimal point and no grouping separators.");
    }
  }
  const customActualProvided = params.has("actual_intensity");
  const actualIntensity = +parsedActual.toFixed(4);

  // Use the same annual rounding for the chosen price and the three comparison prices.
  const { schedule, totals } = project(row, tonnes, actualIntensity, etsEur);
  const etsScenarios = ETS_SCENARIOS.map(({ key, label, ets_eur }) => ({
    key, label, ...project(row, tonnes, actualIntensity, ets_eur).totals,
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
          egypt_specific: Boolean(row.egypt_specific),
          route: row.route,
          benchmark_adjustment_applied: false,
          comparison_source: customActualProvided ? "user_input" : "base_default",
          base_intensity_tco2e_per_t: row.total,
          actual_intensity_tco2e_per_t: actualIntensity,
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
            "Illustrative phase-in estimate only. It excludes the benchmark-based free allocation adjustment. Comparison figures use the base default unless you supply an intensity. The API does not verify plant data or determine certificates due.",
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
