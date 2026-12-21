# Thabit Labs Platform

[![CI](https://github.com/Omarhamdii87/thabitlabs-site/actions/workflows/ci.yml/badge.svg)](https://github.com/Omarhamdii87/thabitlabs-site/actions/workflows/ci.yml)
[![Live Platform](https://img.shields.io/badge/Live-thabitlabs.com-D98A12?style=flat-square)](https://thabitlabs.com/)
[![Arabic RTL](https://img.shields.io/badge/Arabic%20RTL-thabitlabs.com%2Far%2F-10B981?style=flat-square)](https://thabitlabs.com/ar/)
[![OpenAPI 3.1](https://img.shields.io/badge/OpenAPI-3.1-0B0F19?style=flat-square)](https://thabitlabs.com/api/v1/openapi.json)
[![Data Licence](https://img.shields.io/badge/Data-CC%20BY%204.0-10B981?style=flat-square)](https://creativecommons.org/licenses/by/4.0/)

Production repository for **[Thabit Labs LLC](https://thabitlabs.com/)** (New Mexico, USA; Entity ID `0008148065`, effective 4 Dec 2026): primary-source MENA climate-finance data infrastructure, 30 pre-rendered bilingual English and Arabic RTL static routes, interactive SVG analytical charts, and Cloudflare Pages Functions Edge REST APIs.

## Key Live Links

- **Quant Workbench (EN / AR):** [thabitlabs.com](https://thabitlabs.com/) | [thabitlabs.com/ar/](https://thabitlabs.com/ar/)
- **Methodology, Worked Case & Trust Ledger:** [thabitlabs.com/methodology](https://thabitlabs.com/methodology) | [thabitlabs.com/ar/methodology](https://thabitlabs.com/ar/methodology)
- **Edge REST API v1.2 Reference:** [thabitlabs.com/docs](https://thabitlabs.com/docs) | [OpenAPI 3.1 JSON](https://thabitlabs.com/api/v1/openapi.json)
- **Live 9-Year CBAM Liability Schedule:** [`GET /api/v1/cbam-calc`](https://thabitlabs.com/api/v1/cbam-calc?cn=72142000&tonnes=10000&ets_eur=75&actual_intensity=2.10)
- **Official Zero-Dependency SDKs:** [Python 3.9+ (`sdks/python/thabitlabs.py`)](https://github.com/Omarhamdii87/thabitlabs-site/blob/main/sdks/python/thabitlabs.py) | [JavaScript ESM (`sdks/js/thabitlabs.mjs`)](https://github.com/Omarhamdii87/thabitlabs-site/blob/main/sdks/js/thabitlabs.mjs)
- **Open-Source MCP Server (AI Agents):** [Node.js 18+ stdio MCP (`sdks/mcp/thabit-mcp-server.mjs`)](https://github.com/Omarhamdii87/thabitlabs-site/blob/main/sdks/mcp/thabit-mcp-server.mjs)
- **Academic & Software Citation:** [`CITATION.cff` (CFF v1.2.0)](https://github.com/Omarhamdii87/thabitlabs-site/blob/main/CITATION.cff)
- **Open Data Catalogue & SHA-256 Manifest:** [thabitlabs.com/datasets.html](https://thabitlabs.com/datasets.html) | [manifest.json](https://thabitlabs.com/data/manifest.json)
- **AI Discovery & Feeds:** [llms.txt](https://thabitlabs.com/llms.txt) | [llms-full.txt](https://thabitlabs.com/llms-full.txt) | [rss.xml](https://thabitlabs.com/rss.xml) | [sitemap.xml](https://thabitlabs.com/sitemap.xml)

## Primary-Source Datasets (426 Records, SHA-256 Checksummed)

| Dataset | Records | Primary Sources | Static Snapshot | API Endpoint |
|---|---:|---|---|---|
| **EU CBAM Egypt Defaults 2026** | 260 CN codes (61 Egypt-specific) | European Commission default tables (Decision 2011/833/EU), Eurostat Comext | [`cbam_egypt_2026.json`](https://thabitlabs.com/data/cbam_egypt_2026.json) | `GET /api/v1/cbam`, `GET /api/v1/cbam-calc` |
| **Egypt Reconciled Grid Emission Factors** | 17 series (`380.86 gCO2/kWh` EEHC 2024/25 official baseline vs `563.23 gCO2e/kWh` Ember) | EEHC Annual Report 2024/25, UNFCCC IFI Harmonised Grid v2.0, Ember / OWID | [`egypt_grid_factors.json`](https://thabitlabs.com/data/egypt_grid_factors.json) | `GET /api/v1/grid-factor` |
| **EgyptERA Electricity Regulation Register** | 149 PDFs (46 OCR/image verified, 103 catalogue indexed) | EgyptERA (`egyptera.org`) official circulars, P2P contracts, net metering rules | [`egypt_electricity_regulations.json`](https://thabitlabs.com/data/egypt_electricity_regulations.json) | `GET /api/v1/regulations` |

## Sector Intelligence Hubs (EN & AR)

- **Egypt Steel Defaults (200 CN codes):** [/cbam-egypt-steel/](https://thabitlabs.com/cbam-egypt-steel/) | [/ar/cbam-egypt-steel/](https://thabitlabs.com/ar/cbam-egypt-steel/)
- **Egypt Cement Defaults (8 CN codes, 6 Egypt-specific):** [/cbam-egypt-cement/](https://thabitlabs.com/cbam-egypt-cement/) | [/ar/cbam-egypt-cement/](https://thabitlabs.com/ar/cbam-egypt-cement/)
- **Egypt Aluminium Defaults (24 Egypt-specific CN codes):** [/cbam-egypt-aluminium/](https://thabitlabs.com/cbam-egypt-aluminium/) | [/ar/cbam-egypt-aluminium/](https://thabitlabs.com/ar/cbam-egypt-aluminium/)
- **Egypt Fertilisers Defaults (27 Egypt-specific CN codes):** [/cbam-egypt-fertilisers/](https://thabitlabs.com/cbam-egypt-fertilisers/) | [/ar/cbam-egypt-fertilisers/](https://thabitlabs.com/ar/cbam-egypt-fertilisers/)
- **Egypt Grid Emission Factor (17 Reconciled Series):** [/egypt-grid-emission-factor/](https://thabitlabs.com/egypt-grid-emission-factor/) | [/ar/egypt-grid-emission-factor/](https://thabitlabs.com/ar/egypt-grid-emission-factor/)

### Selecting a grid factor

For `GET /api/v1/grid-factor`, `meta.recommended_baseline_id` identifies the dataset's default generation series. Check `meta.recommended_baseline_in_results` before looking for it in `data`. A query for `?boundary=lifecycle` returns lifecycle factors and sets this flag to `false`. An empty result also returns `false`.

To request a specific factor, filter by `series_id` and verify its period, gases and boundary. If no rows match, report that gap instead of substituting the default. For older responses without the flag, check whether any returned `series_id` matches the recommended ID.

## Official Zero-Dependency SDKs (Python & JavaScript)

Both official SDKs wrap all five Edge REST API v1.2 endpoints (`health`, `cbam`, `cbam-calc`, `grid-factor`, and `regulations`) with optional `X-API-Key` commercial Pro authentication and zero external packages.

### Python 3.9+ (`sdks/python/thabitlabs.py`)
```python
from thabitlabs import ThabitClient
client = ThabitClient()
res = client.cbam_calc(cn="72142000", tonnes=10000, ets_eur=75)
print("9-year default EUR:", res["meta"]["cumulative_2026_2034_default_eur"])
print("Avoidable mark-up EUR:", res["meta"]["cumulative_avoidable_markup_eur"])
```

### JavaScript ESM (`sdks/js/thabitlabs.mjs`)
```js
import { createThabitClient } from "./sdks/js/thabitlabs.mjs";
const client = createThabitClient();
const res = await client.cbamCalc({ cn: "72142000", tonnes: 10000, etsEur: 75 });
console.log("9-year default EUR:", res.meta.cumulative_2026_2034_default_eur);
console.log("Avoidable mark-up EUR:", res.meta.cumulative_avoidable_markup_eur);
```

## Model Context Protocol (MCP) Server for AI Agents

`sdks/mcp/thabit-mcp-server.mjs` is a zero-dependency Node.js 18+ stdio JSON-RPC 2.0 MCP server (`thabit-labs-climate-mcp`, protocol `2024-11-05`) backed by `sdks/js/thabitlabs.mjs`. It reads optional `THABIT_API_KEY` and `THABIT_BASE_URL` environment variables and never writes stray logs to `stdout`.

### Claude Desktop, Cursor & Antigravity (`claude_desktop_config.json`)
```json
{
  "mcpServers": {
    "thabit-labs": {
      "command": "node",
      "args": ["sdks/mcp/thabit-mcp-server.mjs"],
      "env": {
        "THABIT_API_KEY": ""
      }
    }
  }
}
```

### Exposed Read-Only MCP Tools
- `thabit_health`: Edge runtime status, API version, active tier, and compiled record counts.
- `thabit_cbam_search` (`q`, `sector`, `egypt_only`, `year`, `tonnes`, `ets_eur`, `limit`): Search 260 EU CBAM CN codes and calculate single-year EUR liability.
- `thabit_cbam_calc` (`cn`, `tonnes`, `ets_eur`, `actual_intensity`): Compute the 9-year (2026 to 2034) EU CBAM EUR schedule, EU ETS Low/Base/High scenarios, and intensity comparison at a fixed deduction.
- `thabit_grid_factor` (`series_id`, `source`, `period`, `boundary`): Retrieve 17 reconciled Egypt electricity grid emission factor series.
- `thabit_egypt_regulations` (`q`, `year`, `limit`): Search 149 indexed EgyptERA circulars, model contracts, and regulatory PDFs.

## Edge REST API Quickstart

### cURL (Live 9-Year CBAM Schedule)
```bash
curl -s "https://thabitlabs.com/api/v1/cbam-calc?cn=72142000&tonnes=10000&ets_eur=75" \
  -H "Accept: application/json"
```

### cURL (CN Code Search & Single-Year Estimate)
```bash
curl -s "https://thabitlabs.com/api/v1/cbam?q=7214&year=2030&tonnes=10000&ets_eur=75" \
  -H "Accept: application/json"
```

### Python
```python
import requests

resp = requests.get(
    "https://thabitlabs.com/api/v1/grid-factor",
    params={"source": "eehc"},
    timeout=10,
)
resp.raise_for_status()
print(resp.json())
```

### JavaScript
```js
const res = await fetch("https://thabitlabs.com/api/v1/regulations?q=net_metering&limit=5");
const data = await res.json();
console.log(data);
```

Optional commercial Pro header `X-API-Key` is validated at the edge against Cloudflare Pages environment variable `THABIT_PRO_KEYS`.

## Local Development, Pre-Rendering & Tests

```bash
npm install
npm run build                               # Builds Vite client bundle, SSR bundle, and pre-renders all 30 EN/AR static HTML files
npm run test                                # Runs Edge API unit tests (node --test tests/api.test.mjs)
node --test sdks/js/sdk.test.mjs            # Runs zero-dependency JavaScript ESM SDK unit tests
node --test sdks/mcp/mcp.test.mjs           # Runs zero-dependency MCP server unit and stdio tests
python -m unittest sdks/python/test_sdk.py  # Runs zero-dependency Python 3.9+ SDK unit tests
```

## Architecture & Deployment

- **Frontend:** React 19, Vite 8, `@astryxdesign/core` primitives, custom inline Hairline isometric SVGs, and zero-dependency SVG financial charts.
- **Pre-Rendering:** `scripts/prerender.mjs` emits all 30 English and Arabic RTL HTML routes into `public/` with reciprocal `hreflang` links and JSON-LD `@graph` structured data.
- **Hosting:** Deployed on Cloudflare Pages (`public/` output directory) with Cloudflare Pages Functions (`functions/api/v1/`).

## Corporate, Citation & Licensing

- **Legal Entity:** Thabit Labs LLC (New Mexico Limited Liability Company, USA | Entity ID `0008148065`, effective 4 Dec 2026)
- **Registered Office:** 1209 Mountain Road Pl NE, Ste N, Albuquerque, NM 87110, USA
- **Academic Citation:** Machine-readable Citation File Format v1.2.0 metadata is published in [`CITATION.cff`](CITATION.cff) (Thabit Labs LLC, `v1.2.0`, CC BY 4.0).
- **Licensing:** Open-core datasets under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); commercial Pro Data & API (`USD 1,900/yr`) and Enterprise Redistribution (`from USD 12,000/yr`) licences via [contact@thabitlabs.com](mailto:contact@thabitlabs.com).

## CBAM calculation and scope

Default cost equals tonnes times the price times max(0, marked intensity minus SEFA). SEFA uses the applicable Column B benchmark times the CBAM factor times CSCF under EU 2025/2620. Assumes production in the import year, before origin carbon credit. 2031 to 2033 use 2030 benchmarks and CSCF as projections. Free allocation ends in 2034.

For 1,000 t of Egyptian CN 7601 produced and imported in 2026 at EUR 75/tCO2e, the marked intensity is 1.87 × 1.10 = 2.057. The deduction per tonne is 1.423 × 0.975 × 1 = 1.387425. This leaves 669.575 tCO2e or EUR 50,218.13. The phase-in percentage is for reference only.

Eight headings require a narrower product code. The search endpoint lists cn8_options where a price would be ambiguous. The calculator rejects the unresolved heading. Use the complete TARIC code for split cement products. For an intensity comparison the default deduction stays fixed unless the operator supplies actual_sefa_YYYY in tCO2e/t with actual_intensity for that year. Actual allocation needs the operator's production and precursor data under Annex point 3. The API does not verify it.

* [EU 2025/2620, Annex points 3 to 5](https://eur-lex.europa.eu/eli/reg_impl/2025/2620/oj/eng)
* [Default corrections under EU 2026/1740](https://eur-lex.europa.eu/eli/reg_impl/2026/1740/oj/eng)
* [CSCF for 2026 to 2030](https://eur-lex.europa.eu/eli/dec_impl/2026/1862/oj/eng)
* [Commission guidance and workbooks](https://taxation-customs.ec.europa.eu/carbon-border-adjustment-mechanism/cbam-legislation-and-guidance_en)

Regenerate lib/cbam-benchmarks.js with `python scripts/compile_benchmarks.py path/to/CBAM_Benchmarks.xlsx` using openpyxl. The compiler checks the source digest and records the workbook rows for both benchmark periods.
