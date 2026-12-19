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

function computeTotalsForEts(row, tonnes, actualIntensity, etsEur) {
  let cumulativeDefaultEur = 0;
  let cumulativeNoMarkupEur = 0;
  let cumulativeActualsEur = 0;

  for (const { year, phase_in } of YEARS) {
    const markup = markupFor(row.sector, year);
    const defaultIntensity = +(row.total * (1 + markup)).toFixed(4);
    const defaultCostEur = +(defaultIntensity * tonnes * phase_in * etsEur).toFixed(2);
    const noMarkupCostEur = +(row.total * tonnes * phase_in * etsEur).toFixed(2);
    const actualsCostEur = +(actualIntensity * tonnes * phase_in * etsEur).toFixed(2);
    cumulativeDefaultEur += defaultCostEur;
    cumulativeNoMarkupEur += noMarkupCostEur;
    cumulativeActualsEur += actualsCostEur;
  }

  return {
    ets_eur: etsEur,
    cumulative_2026_2034_default_eur: +cumulativeDefaultEur.toFixed(2),
    cumulative_2026_2034_no_markup_eur: +cumulativeNoMarkupEur.toFixed(2),
    cumulative_2026_2034_actuals_eur: +cumulativeActualsEur.toFixed(2),
    cumulative_savings_vs_default_eur: +(cumulativeDefaultEur - cumulativeActualsEur).toFixed(2),
  };
}

function parseNonNegative(raw, fallback) {
  if (raw === null || raw.trim() === "") return fallback;
  const n = parseFloat(raw);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const rawCn = (url.searchParams.get("cn") || "72142000").replace(/\s+/g, "");
  const tonnes = parseNonNegative(url.searchParams.get("tonnes"), 10000);
  const etsEur = parseNonNegative(url.searchParams.get("ets_eur"), 75);
  const rawActual = url.searchParams.get("actual_intensity");

  const row =
    cbam.codes.find((r) => (r.code_digits || "") === rawCn) ||
    cbam.codes.find((r) => (r.code_digits || "").startsWith(rawCn));

  if (!row || typeof row.total !== "number") {
    return new Response(
      JSON.stringify({
        error: "CN code not found in compiled EU CBAM 2026 register.",
        hint: "Try ?cn=72142000&tonnes=10000&ets_eur=75&actual_intensity=2.10",
      }),
      { status: 404, headers: { "Content-Type": "application/json; charset=utf-8" } }
    );
  }

  const parsedActual =
    rawActual !== null && rawActual.trim() !== "" ? parseFloat(rawActual) : NaN;
  const customActualProvided = Number.isFinite(parsedActual) && parsedActual >= 0;
  const actualIntensity = customActualProvided ? +parsedActual.toFixed(4) : row.total;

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

  const etsScenarios = ETS_SCENARIOS.map((sc) => ({
    key: sc.key,
    label: sc.label,
    ...computeTotalsForEts(row, tonnes, actualIntensity, sc.ets_eur),
  }));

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
          base_intensity_tco2e_per_t: row.total,
          actual_intensity_tco2e_per_t: actualIntensity,
          custom_actual_intensity_applied: customActualProvided,
          tonnes,
          ets_eur: etsEur,
          ets_source:
            "Illustrative EU ETS EUA range (EEX / ICE benchmark reference; user-adjustable via ets_eur).",
          cumulative_2026_2034_default_eur: +cumulativeDefaultEur.toFixed(2),
          cumulative_2026_2034_no_markup_eur: +cumulativeNoMarkupEur.toFixed(2),
          cumulative_2026_2034_actuals_eur: +cumulativeActualsEur.toFixed(2),
          cumulative_avoidable_markup_eur: +(cumulativeDefaultEur - cumulativeActualsEur).toFixed(2),
          disclaimer:
            "Decision-support analytical estimate only; not legal, tax, customs, or accredited statutory verification advice.",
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
