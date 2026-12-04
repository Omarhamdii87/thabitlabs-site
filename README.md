# Thabit Labs LLC Platform (v2: Bilingual Web App + Cloudflare Edge REST API)

Production repository for **`https://thabitlabs.com`** (`Thabit Labs LLC`, New Mexico, USA). Runs 100% on the **Cloudflare Pages + Pages Functions Free Tier (`USD 0/month`, 100,000 Edge API requests/day)**.

## Included Audited Datasets (`scripts/compile_datasets.py`)
- **`public/data/cbam_egypt_2026.json`** (`260` EU CBAM CN/TARIC codes, `61` Egypt-specific defaults, official 2026/2027/2028+ default mark-up schedule).
- **`public/data/egypt_grid_factors.json`** (`17` reconciled EEHC, UNFCCC IFI, and Ember Egypt electricity grid emission factor series).
- **`public/data/egypt_electricity_regulations.json`** (`149` primary EgyptERA Arabic/English electricity regulation PDFs).
- **`public/data/manifest.json`** (SHA-256 provenance fingerprints).

## Live Edge REST API Endpoints (`functions/api/v1/`)
- `GET /api/v1/health` (service health + SHA-256 dataset manifest)
- `GET /api/v1/cbam?q=&sector=&egypt_only=true&year=2030&tonnes=10000&ets_eur=75`
- `GET /api/v1/grid-factor?series_id=eehc_printed_2024_25`
- `GET /api/v1/regulations?q=...&limit=25`
- `GET /api/v1/openapi.json` (OpenAPI 3.1 schema)
- Optional Pro header `X-API-Key` validated against Cloudflare Pages Environment Variable `THABIT_PRO_KEYS` (comma-separated).

## Run Automated Tests Locally
```bash
npm run test
```

## 3-Command GitHub Push & Cloudflare Pages CI/CD Setup (Omar's Hands)
1. Create an empty repository **`thabitlabs-site`** on GitHub (`https://github.com/new` under `Omarhamdii87`).
2. Push this pre-initialised local repository:
```bash
cd "c:\Users\user\Desktop\LOM\Revenue\NM_LLC_BUILD\thabitlabs_platform"
git remote add origin https://github.com/Omarhamdii87/thabitlabs-site.git
git branch -M main
git push -u origin main
```
3. In **Cloudflare Dashboard -> Compute (Workers & Pages) -> Create application -> Pages -> Connect to Git**, pick `Omarhamdii87/thabitlabs-site` with Build Command = *(leave blank)* and Build Output Directory = **`public`**, then attach `thabitlabs.com` and `www.thabitlabs.com`. Every future `git push` deploys both the bilingual site and all `/api/v1/*` Edge Functions automatically at `USD 0/month`.
