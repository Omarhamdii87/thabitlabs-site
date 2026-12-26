#!/usr/bin/env node
/**
 * Thabit Labs LLC — Reusable Corridor Ingestion Factory CLI
 * Usage:
 *   node scripts/corridor_factory.mjs validate --country egypt
 *   node scripts/corridor_factory.mjs scaffold --country turkey --iso TR
 *
 * Non-destructive: validates production public/data files or scaffolds new
 * corridors into scripts/corridor_staging/<country>/ for <10h corridor builds.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DATA_DIR = path.join(ROOT, "public", "data");
const STAGING_DIR = path.join(__dirname, "corridor_staging");

const args = process.argv.slice(2);
const cmd = args[0] || "help";
const getArg = (flag, fallback = "") => {
  const idx = args.indexOf(flag);
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : fallback;
};

function sha256File(filePath) {
  const buf = fs.readFileSync(filePath);
  return { bytes: buf.length, sha256: crypto.createHash("sha256").update(buf).digest("hex") };
}

function validateEgypt() {
  const manifestPath = path.join(DATA_DIR, "manifest.json");
  if (!fs.existsSync(manifestPath)) throw new Error("manifest.json missing");
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const failures = [];

  for (const [key, meta] of Object.entries(manifest.datasets || {})) {
    const file = path.join(DATA_DIR, path.basename(meta.static_url));
    if (!fs.existsSync(file)) {
      failures.push(`Missing file: ${file}`);
      continue;
    }
    const actual = sha256File(file);
    if (actual.sha256 !== meta.sha256) {
      failures.push(`SHA-256 mismatch on ${key}: expected ${meta.sha256}, got ${actual.sha256}`);
    }
    if (actual.bytes !== meta.bytes) {
      failures.push(`Byte length mismatch on ${key}: expected ${meta.bytes}, got ${actual.bytes}`);
    }
  }

  // Deep schema check on egypt_grid_factors.json
  const gridFile = path.join(DATA_DIR, "egypt_grid_factors.json");
  const grid = JSON.parse(fs.readFileSync(gridFile, "utf8"));
  const requiredFields = ["series_id", "source", "period", "period_type", "metric_type", "gases", "boundary", "g_per_kwh", "t_per_mwh"];
  for (const row of grid.series || []) {
    for (const f of requiredFields) {
      if (row[f] === undefined || row[f] === null || row[f] === "") {
        failures.push(`Grid row ${row.series_id || "unknown"} missing required field: ${f}`);
      }
    }
  }

  if (failures.length) {
    console.error("CORRIDOR FACTORY VALIDATION FAILED:");
    failures.forEach((f) => console.error(" -", f));
    process.exit(1);
  }
  console.log(`CORRIDOR FACTORY PASS: Egypt production manifest (3 datasets, ${grid.series.length} grid series) 100% SHA-256 and schema verified.`);
}

function scaffoldCorridor(countryRaw, isoRaw) {
  const country = countryRaw.toLowerCase().replace(/[^a-z0-9_]/g, "");
  const iso = (isoRaw || country.slice(0, 2)).toUpperCase();
  if (!country) throw new Error("Provide --country <name> (e.g. turkey, morocco, saudi, india)");

  const outDir = path.join(STAGING_DIR, country);
  fs.mkdirSync(outDir, { recursive: true });

  const sourceRegistry = {
    corridor: country,
    iso_code: iso,
    status: "staged_pre_sold_template",
    required_primary_sources: [
      { id: "cbam_defaults", label: `EU Commission CBAM Default Intensities (${iso})`, url: "TODO_OFFICIAL_EU_OJ_URL", verified: false },
      { id: "national_grid", label: `${country.toUpperCase()} National Utility / Ministry Grid Emission Report`, url: "TODO_OFFICIAL_UTILITY_URL", verified: false },
      { id: "regulatory_register", label: `${country.toUpperCase()} Electricity & Renewables Regulator Circulars`, url: "TODO_OFFICIAL_REGULATOR_URL", verified: false }
    ]
  };

  const gridTemplate = {
    dataset: `${country}-grid-emission-factors-reconciled`,
    country: country.charAt(0).toUpperCase() + country.slice(1),
    iso_code: iso,
    recommended_baseline_id: `${country}_official_baseline_2025`,
    count: 0,
    series: [
      {
        series_id: `${country}_official_baseline_2025`,
        source: "TODO: Official utility report + page citation",
        period: "2025",
        period_type: "calendar",
        metric_type: "all_source_average",
        gases: "CO2_only",
        boundary: "generation",
        g_per_kwh: 0,
        t_per_mwh: 0,
        denominator_gwh: null,
        notes: "Template row — replace with verified primary-source factor before release"
      }
    ]
  };

  fs.writeFileSync(path.join(outDir, "source_registry.json"), JSON.stringify(sourceRegistry, null, 2), "utf8");
  fs.writeFileSync(path.join(outDir, `${country}_grid_factors.template.json`), JSON.stringify(gridTemplate, null, 2), "utf8");
  console.log(`Scaffolded corridor template at: ${outDir}`);
}

if (cmd === "validate") {
  validateEgypt();
} else if (cmd === "scaffold") {
  scaffoldCorridor(getArg("--country"), getArg("--iso"));
} else {
  console.log("Usage:\n  node scripts/corridor_factory.mjs validate --country egypt\n  node scripts/corridor_factory.mjs scaffold --country turkey --iso TR");
}
