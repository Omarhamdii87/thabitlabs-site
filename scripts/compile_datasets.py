import csv
import hashlib
import json
import pathlib
from datetime import datetime, timezone

LOM = pathlib.Path(r"c:\Users\user\Desktop\LOM")
OUT_ROOT = pathlib.Path(__file__).resolve().parents[1]
PUB_DATA = OUT_ROOT / "public" / "data"
FN_DATA = OUT_ROOT / "functions" / "_data"

PUB_DATA.mkdir(parents=True, exist_ok=True)
FN_DATA.mkdir(parents=True, exist_ok=True)

def sha256_bytes(b: bytes) -> str:
    return hashlib.sha256(b).hexdigest()

def write_json_and_esm(name: str, obj):
    raw = json.dumps(obj, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    json_path = PUB_DATA / f"{name}.json"
    json_path.write_bytes(raw)
    esm_path = FN_DATA / f"{name}.js"
    esm_path.write_text(f"export default {raw.decode('utf-8')};\n", encoding="utf-8")
    return len(raw), sha256_bytes(raw)

# 1. Compile 260 EU CBAM CN/TARIC Codes (Egypt 2026)
cbam_src = LOM / "Website" / "hf_dataset" / "cbam-cn-codes-egypt-2026.json"
cbam_raw = json.loads(cbam_src.read_text(encoding="utf-8"))
cbam_codes = []
for row in cbam_raw.get("codes", []):
    dv = row.get("default_values") or {}
    # Extract numeric defaults cleanly across schema variants
    direct = dv.get("direct_tco2e_per_t")
    indirect = dv.get("indirect_tco2e_per_t")
    total = dv.get("total_tco2e_per_t")
    if total is None and (direct is not None or indirect is not None):
        total = round((direct or 0.0) + (indirect or 0.0), 4)
    cbam_codes.append({
        "cn_code": row.get("cn_code", ""),
        "code_digits": row.get("code_digits", ""),
        "sector": row.get("sector", ""),
        "category": row.get("aggregated_goods_category", ""),
        "description": row.get("description_official", ""),
        "egypt_specific": bool(dv.get("egypt_specific", False)),
        "egypt_exports_2025": bool(row.get("egypt_exports_2025") or row.get("has_egypt_exports_2025") or (row.get("egypt_trade_2025") or {}).get("has_exports")),
        "table_used": dv.get("table_used", ""),
        "direct": direct,
        "indirect": indirect,
        "indirect_counted": bool(dv.get("indirect_counted", False)),
        "total": total,
        # Benchmark indicator from the default table, independent of the supplier's actual process.
        "route": (row.get("production_route") or {}).get("code") or row.get("route") or dv.get("route") or "",
    })

cbam_compiled = {
    "dataset": cbam_raw.get("dataset", "cbam-cn-codes-egypt-2026"),
    "trade_year": cbam_raw.get("trade_year", 2025),
    "retrieved": cbam_raw.get("retrieved", ""),
    "licence": cbam_raw.get("licence", "CC-BY-4.0"),
    "markup_schedule": cbam_raw.get("markup_schedule", {}),
    "counts": {
        "total_codes": len(cbam_codes),
        "egypt_specific_defaults": sum(1 for c in cbam_codes if c["egypt_specific"]),
        "sectors": sorted({c["sector"] for c in cbam_codes if c["sector"]}),
    },
    "codes": cbam_codes,
}
cbam_sz, cbam_sha = write_json_and_esm("cbam_egypt_2026", cbam_compiled)

# 2. Compile 17 Reconciled Egypt Grid Emission Factor Series (EEHC / IFI / Ember)
grid_src = LOM / "Authority" / "research" / "papers" / "A_grid_factor" / "egypt_grid_emission_factors_reconciled.csv"
grid_rows = []
with grid_src.open("r", encoding="utf-8-sig", newline="") as f:
    for r in csv.DictReader(f):
        val_g = float(r["value_g_per_kwh"]) if r.get("value_g_per_kwh") else None
        denom = float(r["denominator_gwh"]) if r.get("denominator_gwh") else None
        grid_rows.append({
            "series_id": r["series_id"],
            "source": r["source"],
            "period": r["period"],
            "period_type": r["period_type"],
            "metric_type": r["metric_type"],
            "gases": r["gases"],
            "boundary": r["boundary"],
            "g_per_kwh": val_g,
            "t_per_mwh": round(val_g / 1000.0, 5) if val_g is not None else None,
            "denominator_gwh": denom,
            "notes": r["notes"],
        })

grid_compiled = {
    "dataset": "egypt-grid-emission-factors-reconciled",
    "country": "Egypt",
    "recommended_baseline_id": "eehc_printed_2024_25",
    "count": len(grid_rows),
    "series": grid_rows,
}
grid_sz, grid_sha = write_json_and_esm("egypt_grid_factors", grid_compiled)

# 3. Compile 149 Primary EgyptERA Electricity Regulation Documents
reg_src = LOM / "Authority" / "research" / "datasets" / "egypt-electricity-regulation-register" / "register.json"
reg_raw = json.loads(reg_src.read_text(encoding="utf-8"))
reg_docs = []
for d in reg_raw.get("documents", []):
    reg_docs.append({
        "id": d.get("id", ""),
        "title_ar": d.get("title_ar", ""),
        "title_en": d.get("title_en", ""),
        "doc_type": d.get("doc_type", ""),
        "number": d.get("number", ""),
        "year": str(d.get("year", "")),
        "topic_tags": d.get("topic_tags", ""),
        "verification": d.get("verification", ""),
        "source_url": d.get("source_url", ""),
    })

reg_compiled = {
    "dataset": "egypt-electricity-regulation-register",
    "regulator": "EgyptERA (Electric Utility & Consumer Protection Regulatory Agency)",
    "count": len(reg_docs),
    "documents": reg_docs,
}
reg_sz, reg_sha = write_json_and_esm("egypt_electricity_regulations", reg_compiled)

# 4. Write Provenance Manifest
manifest = {
    "publisher": "Thabit Labs LLC (New Mexico, USA)",
    "dataset_author": "Thabit Labs LLC",
    "entity_status": "Active New Mexico LLC (Entity ID 0008148065, effective 2026-12-04)",
    "api_version": "1.2.0",
    "built_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
    "datasets": {
        "cbam_egypt_2026": {
            "records": len(cbam_codes),
            "egypt_specific_defaults": cbam_compiled["counts"]["egypt_specific_defaults"],
            "bytes": cbam_sz,
            "sha256": cbam_sha,
            "static_url": "/data/cbam_egypt_2026.json",
            "api_endpoint": "/api/v1/cbam",
        },
        "egypt_grid_factors": {
            "records": len(grid_rows),
            "bytes": grid_sz,
            "sha256": grid_sha,
            "static_url": "/data/egypt_grid_factors.json",
            "api_endpoint": "/api/v1/grid-factor",
        },
        "egypt_electricity_regulations": {
            "records": len(reg_docs),
            "bytes": reg_sz,
            "sha256": reg_sha,
            "static_url": "/data/egypt_electricity_regulations.json",
            "api_endpoint": "/api/v1/regulations",
        },
    },
}
man_sz, man_sha = write_json_and_esm("manifest", manifest)

assert len(cbam_codes) == 260, f"Expected 260 CBAM codes, got {len(cbam_codes)}"
assert cbam_compiled["counts"]["egypt_specific_defaults"] == 61, "Expected 61 Egypt defaults"
assert len(grid_rows) == 17, f"Expected 17 grid series, got {len(grid_rows)}"
assert len(reg_docs) == 149, f"Expected 149 EgyptERA docs, got {len(reg_docs)}"
print(f"COMPILED OK | CBAM={len(cbam_codes)} ({cbam_sz}B) | Grid={len(grid_rows)} ({grid_sz}B) | Regs={len(reg_docs)} ({reg_sz}B) | Manifest={man_sz}B")
