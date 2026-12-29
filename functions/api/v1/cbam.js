import { badInput, readNumber } from "../../../lib/cbam-inputs.js";
import cbam from "../../_data/cbam_egypt_2026.js";

import {
  ASSUMPTIONS, PHASE_IN, allocationFields, childCodes, computeCbamLiability,
  defaultForYear, detailRow, getMarkupRate, round,
} from "../../../lib/cbam-allocation.js";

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

  const digits = q.replace(/\s/g, "");
  const detail = digits.length === 8 && !cbam.codes.some((row) => row.code_digits === digits)
    ? detailRow(cbam.codes, digits) : null;
  let items = (detail ? [detail] : cbam.codes).map(row => defaultForYear(row, year));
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


  const data = items.slice(0, limit).map((row) => {
    const mk = getMarkupRate(row.sector, year);
    const baseTotal = typeof row.total === "number" ? row.total : null;
    const markedTotal = baseTotal !== null ? round(baseTotal * (1 + mk), 6) : null;
    const out = {
      ...row,
      compliance_year: year,
      default_markup_rate: mk,
      total_with_markup_tco2e_per_t: markedTotal,
    };
    if (tonnes > 0 && markedTotal !== null) {
      const children = childCodes(row.code_digits);
      if (children.length) {
        out.estimate = null;
        out.estimate_status = "requires_cn8";
        out.cn8_options = children;
        return out;
      }
      const result = computeCbamLiability({
        code: row.code_digits, totalIntensity: row.total, sector: row.sector, year, tonnes, etsEur,
      });
      out.estimate = {
        tonnes,
        ets_eur_per_tco2e: etsEur,
        phase_in_share: result.phaseIn,
        embedded_tco2e: round(result.embeddedEmissions, 8),
        ...allocationFields(result),
        estimated_cbam_cost_eur: result.liabilityEur,
        cost_per_tonne_eur: round(result.netIntensity * etsEur),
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
        compliance_year: year,
        ...(year >= 2027 ? { egypt_steel_amendment: "EU 2026/2865" } : {}),
        licence: cbam.licence,
        total_dataset_codes: cbam.counts.total_codes,
        total_matches: totalMatches,
        returned: data.length,
        limit_applied: limit,
        tier,
        ...(tonnes > 0 ? { allocation_method: ASSUMPTIONS } : {}),
      },
      data,
    }),
    { status: 200, headers: { "Content-Type": "application/json; charset=utf-8" } }
  );
}
