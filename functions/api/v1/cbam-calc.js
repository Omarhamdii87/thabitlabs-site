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

function markupFor(sector, year) {
  const s = (sector || "").toLowerCase();
  if (s.includes("electricity")) return 0;
  if (s.includes("fertiliser") || s.includes("fertilizer")) return 0.01;
  if (year <= 2026) return 0.1;
  if (year === 2027) return 0.2;
  return 0.3;
}

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const rawCn = (url.searchParams.get("cn") || "72142000").replace(/\s+/g, "");
  const tonnes = Math.max(0, parseFloat(url.searchParams.get("tonnes") || "10000") || 10000);
  const etsEur = Math.max(0, parseFloat(url.searchParams.get("ets_eur") || "75") || 75);

  const row =
    cbam.codes.find((r) => (r.code_digits || "") === rawCn) ||
    cbam.codes.find((r) => (r.code_digits || "").startsWith(rawCn));

  if (!row || typeof row.total !== "number") {
    return new Response(
      JSON.stringify({
        error: "CN code not found in compiled EU CBAM 2026 register.",
        hint: "Try ?cn=72142000&tonnes=10000&ets_eur=75",
      }),
      { status: 404, headers: { "Content-Type": "application/json; charset=utf-8" } }
    );
  }

  let cumulativeDefaultEur = 0;
  let cumulativeActualsEur = 0;

  const schedule = YEARS.map(({ year, phase_in }) => {
    const markup = markupFor(row.sector, year);
    const defaultIntensity = +(row.total * (1 + markup)).toFixed(4);
    const defaultEmbedded = +(defaultIntensity * tonnes).toFixed(2);
    const actualsEmbedded = +(row.total * tonnes).toFixed(2);
    const defaultCostEur = +(defaultEmbedded * phase_in * etsEur).toFixed(2);
    const actualsCostEur = +(actualsEmbedded * phase_in * etsEur).toFixed(2);
    const avoidablePenaltyEur = +(defaultCostEur - actualsCostEur).toFixed(2);
    cumulativeDefaultEur += defaultCostEur;
    cumulativeActualsEur += actualsCostEur;
    return {
      year,
      phase_in_pct: +(phase_in * 100).toFixed(1),
      markup_pct: +(markup * 100).toFixed(1),
      default_intensity_tco2e_per_t: defaultIntensity,
      default_embedded_tco2e: defaultEmbedded,
      default_cost_eur: defaultCostEur,
      verified_actuals_cost_eur: actualsCostEur,
      avoidable_markup_penalty_eur: avoidablePenaltyEur,
    };
  });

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
          tonnes,
          ets_eur: etsEur,
          cumulative_2026_2034_default_eur: +cumulativeDefaultEur.toFixed(2),
          cumulative_2026_2034_actuals_eur: +cumulativeActualsEur.toFixed(2),
          cumulative_avoidable_markup_eur: +(cumulativeDefaultEur - cumulativeActualsEur).toFixed(2),
          disclaimer: "Decision-support analytical estimate; verify statutory declarations with an accredited CBAM verifier.",
        },
        schedule,
      },
      null,
      2
    ),
    { status: 200, headers: { "Content-Type": "application/json; charset=utf-8" } }
  );
}
