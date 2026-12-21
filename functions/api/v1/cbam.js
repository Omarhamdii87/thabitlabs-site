import { badInput, readNumber } from "../../../lib/cbam-inputs.js";
import cbam from "../../_data/cbam_egypt_2026.js";

const PHASE_IN = {
  2026: 0.025,
  2027: 0.05,
  2028: 0.1,
  2029: 0.225,
  2030: 0.485,
  2031: 0.61,
  2032: 0.735,
  2033: 0.86,
  2034: 1.0,
};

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
  const q = (url.searchParams.get("q") || "").trim().toLowerCase();
  const sector = (url.searchParams.get("sector") || "").trim().toLowerCase();
  const egyptOnly = url.searchParams.get("egypt_only") === "true";
  const params = url.searchParams;
  for (const key of ["year", "tonnes", "ets_eur"]) {
    if (params.getAll(key).length > 1) return badInput(key, "Supply each parameter once.");
  }
  const yearText = (params.get("year") ?? "2026").trim();
  if (!Object.hasOwn(PHASE_IN, yearText)) {
    return badInput("year", "Use a four-digit year from 2026 to 2034.");
  }
  const year = Number(yearText);
  const tonnes = readNumber(params, "tonnes", 0);
  const etsEur = readNumber(params, "ets_eur", 75);
  for (const [key, n] of Object.entries({ tonnes, ets_eur: etsEur })) {
    if (!Number.isFinite(n)) {
      return badInput(key, "Use a non-negative number with a decimal point and no grouping separators.");
    }
  }

  const tier = context.data?.tier || "open_core";
  const maxLimit = context.data?.maxLimit || 25;
  const reqLimit = parseInt(url.searchParams.get("limit") || String(maxLimit), 10);
  const limit = Math.min(maxLimit, Math.max(1, Number.isFinite(reqLimit) ? reqLimit : maxLimit));

  let items = cbam.codes;
  if (sector) {
    items = items.filter((r) => (r.sector || "").toLowerCase().includes(sector));
  }
  if (egyptOnly) {
    items = items.filter((r) => r.egypt_specific);
  }
  if (q) {
    items = items.filter(
      (r) =>
        (r.cn_code || "").toLowerCase().includes(q) ||
        (r.code_digits || "").includes(q.replace(/\s+/g, "")) ||
        (r.description || "").toLowerCase().includes(q) ||
        (r.category || "").toLowerCase().includes(q)
    );
  }

  const totalMatches = items.length;
  const phaseIn = PHASE_IN[year];

  const data = items.slice(0, limit).map((row) => {
    const mk = markupFor(row.sector, year);
    const baseTotal = typeof row.total === "number" ? row.total : null;
    const markedTotal = baseTotal !== null ? Number((baseTotal * (1 + mk)).toFixed(4)) : null;
    const out = {
      ...row,
      compliance_year: year,
      default_markup_rate: mk,
      total_with_markup_tco2e_per_t: markedTotal,
    };
    if (tonnes > 0 && markedTotal !== null) {
      // Match the annual schedule in cbam-calc before applying price and phase-in.
      const embedded = +(tonnes * markedTotal).toFixed(2);
      const liabilityEur = embedded * phaseIn * etsEur;
      out.estimate = {
        tonnes,
        ets_eur_per_tco2e: etsEur,
        phase_in_share: phaseIn,
        embedded_tco2e: embedded,
        benchmark_adjustment_applied: false,
        estimated_cbam_cost_eur: Number(liabilityEur.toFixed(2)),
        cost_per_tonne_eur: Number((liabilityEur / tonnes).toFixed(2)),
      };
    }
    return out;
  });

  if (data.some(({ estimate }) => estimate && Object.values(estimate).some(
    (n) => typeof n === "number" && !Number.isFinite(n)
  ))) {
    return badInput("calculation", "Inputs exceed the supported calculation range.");
  }

  return new Response(
    JSON.stringify({
      meta: {
        dataset: cbam.dataset,
        licence: cbam.licence,
        total_dataset_codes: cbam.counts.total_codes,
        total_matches: totalMatches,
        returned: data.length,
        limit_applied: limit,
        tier,
      },
      data,
    }),
    { status: 200, headers: { "Content-Type": "application/json; charset=utf-8" } }
  );
}
