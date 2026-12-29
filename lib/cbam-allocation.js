import { steel, revisedBenchmarks } from "./cbam-egypt-2027.js";
import benchmarks from "./cbam-benchmarks.js";

// Directive 2003/87/EC, Art 10a(1a). Remaining free share in thousandths.
// Decision 2026/1862 sets CSCF = 1 only through 2030. Beyond that, carry
// 2030's benchmark and CSCF as a scenario, never as a new legal determination.
const FACTORS = [975, 950, 900, 775, 515, 390, 265, 140, 0];
export const YEARS = FACTORS.map((_, index) => 2026 + index);
export const PHASE_IN = Object.fromEntries(YEARS.map((year, i) => [year, (1000 - FACTORS[i]) / 1000]));
export const ASSUMPTIONS = "Default method, EU 2025/2620 Annex points 4 and 5. Reporting year equals import year. Egyptian steel follows EU 2026/2865 for imports from 2027. Before carbon price relief. From 2031 the scenario holds 2030 benchmarks and CSCF constant. Free allocation ends in 2034.";
export const round = (n, places = 2) => {
  const scale = 10 ** places;
  const scaled = Math.abs(n) * scale;
  return Math.sign(n) * Math.round(scaled + Number.EPSILON * scaled) / scale;
};

export function getMarkupRate(sector, year) {
  if (sector === "Fertilisers") return 0.01;
  return year === 2026 ? 0.1 : year === 2027 ? 0.2 : 0.3;
}

// Each published code maps to one or more CN8 lines. Only aggregate when
// BOTH benchmark periods agree. In particular 73181535 differs from 73181520.
const selections = new Map();
const details = new Map();
const revised = new Map();
for (const [key, children] of Object.entries(benchmarks)) {
  const lines = Object.entries(children);
  if (lines.every(([, v]) => v[1] === lines[0][1][1] && v[2] === lines[0][1][2])) {
    selections.set(key, lines[0][1]);
    if (revisedBenchmarks[key]) revised.set(key, revisedBenchmarks[key][lines[0][0]]);
  }
  for (const [cn, row] of lines) {
    if (key.length > 8) continue; // A TARIC split needs the full published code.
    const old = details.get(cn);
    if (!old || old.length < key.length) {
      details.set(cn, key);
      selections.set(cn, row);
      if (revisedBenchmarks[key]) revised.set(cn, revisedBenchmarks[key][cn]);
      else revised.delete(cn);
    }
  }
}

// The 2026 downloadable register is immutable. Apply the dated amendment to a copy.
export function defaultForYear(row, year) {
  const key = row.default_code || details.get(row.code_digits) || row.code_digits;
  const amendment = steel[key];
  if (!amendment || year < 2027) return row;
  const [, total, route] = amendment;
  return { ...row, total, direct: total, indirect: null, indirect_counted: false,
    route, egypt_specific: true, table_used: "Egypt" };
}

export function childCodes(code) {
  return selections.has(code) ? [] : Object.keys(benchmarks[code] || {});
}

export function detailRow(codes, digits) {
  const key = details.get(digits);
  if (!key || key === digits) return null;
  const parent = codes.find((row) => row.code_digits === key);
  if (!parent) return null;
  return { ...parent, default_code: key, code_digits: digits,
    cn_code: digits.replace(/^(....)(..)(..)$/, "$1 $2 $3"), route: selections.get(digits)[0] };
}

export function pricingCodes(codes) {
  return codes.flatMap((row) => {
    const children = childCodes(row.code_digits);
    return children.length ? children.map((cn) => detailRow(codes, cn)) : [row];
  });
}

// Annex point 4, Equation 6. Work in integer millionths of tCO2e/t until
// subtraction. No rounding of the gross emissions before taking the deduction.
export function computeCbamLiability({ code, totalIntensity, sector, year, tonnes, etsEur = 75 }) {
  const key = String(code).replace(/\s/g, "");
  const period = Number(year);
  const factor = FACTORS[period - 2026];
  const amendment = steel[details.get(key) || key];
  // A chart can start from either side of 1 January. Always resolve both
  // the unmarked default and its Column B route for the year being priced.
  const baseIntensity = amendment ? amendment[period >= 2027 ? 1 : 0] : totalIntensity;
  const line = (period >= 2027 && revised.get(key)) || selections.get(key);
  if (!line || factor === undefined) throw new RangeError("Require a resolved product and reporting year");
  const benchmark = line[period < 2028 ? 1 : 2];
  const markup = getMarkupRate(sector, period);
  const grossUnits = Math.round(baseIntensity * (1 + markup) * 1e6);
  const sefaUnits = Math.round(benchmark * 1000) * factor; // CSCF = 1
  const sefa = sefaUnits / 1e6;
  const effectiveIntensity = grossUnits / 1e6;
  const netIntensity = Math.max(0, grossUnits - sefaUnits) / 1e6;
  const chargeableEmissions = netIntensity * tonnes;
  return {
    baseIntensity, egyptSteelAmendment: Boolean(amendment && period >= 2027),
    markup, effectiveIntensity, embeddedEmissions: effectiveIntensity * tonnes,
    phaseIn: PHASE_IN[period], cbamFactor: factor / 1000, cscf: 1,
    benchmark, benchmarkRoute: line[0], sefa, freeAllocation: sefa * tonnes,
    status: period <= 2030 ? "published" : period === 2034 ? "fully_phased_in" : "projection",
    netIntensity, chargeableEmissions, liabilityEur: round(chargeableEmissions * etsEur),
    noMarkupEur: comparisonCost(baseIntensity, sefa, tonnes, etsEur),
  };
}

// A constant-deduction sensitivity unless the operator supplies year-specific
// SEFA under Annex point 3. Intensity alone cannot determine plant allocation.
export function comparisonCost(intensity, sefa, tonnes, price) {
  const net = Math.max(0, round(intensity - sefa, 12));
  return round(net * tonnes * price);
}

export function allocationFields(r) {
  return {
    base_intensity_tco2e_per_t: r.baseIntensity,
    default_source: r.egyptSteelAmendment ? "EU 2026/2865 Annex I" : "EU 2025/2621 as amended by EU 2026/1740",
    benchmark_adjustment_applied: true,
    benchmark_tco2e_per_t: r.benchmark,
    benchmark_route: r.benchmarkRoute,
    cbam_factor: r.cbamFactor, cscf: r.cscf,
    allocation_status: r.status,
    sefa_tco2e_per_t: r.sefa,
    free_allocation_tco2e: round(r.freeAllocation, 8),
    chargeable_tco2e: round(r.chargeableEmissions, 8),
  };
}
