import React, { useMemo, useState } from 'react';
import {
  CbamTerrainFigure,
  GridStackFigure,
} from '../components/hairline/index.js';
import { ROUTES, useApp } from '../context/AppContext.jsx';
import {
  CBAM_PHASE_IN,
  DATASETS,
  SECTOR_CONFIGS,
  computeCbamLiability,
} from '../data/seoRoutes.js';

export default function SectorSeoPage({ path }) {
  const { lang } = useApp();
  const isAr = lang === 'ar';
  const cfg = SECTOR_CONFIGS[path] || SECTOR_CONFIGS['/cbam-egypt-steel/'];

  const sectorCodes = useMemo(() => {
    if (cfg.isGridPage) return [];
    const all = DATASETS.cbam.codes.filter((c) => c.sector === cfg.sectorFilter);
    const featured = [];
    const rest = [];
    for (const row of all) {
      if (cfg.featuredPrefixes.some((p) => row.code_digits.startsWith(p))) {
        featured.push(row);
      } else {
        rest.push(row);
      }
    }
    return [...featured, ...rest];
  }, [cfg]);

  const [selectedCn, setSelectedCn] = useState(
    cfg.defaultCnDigits || (sectorCodes[0]?.code_digits ?? '')
  );
  const [year, setYear] = useState(2030);
  const [tonnes, setTonnes] = useState(cfg.defaultTonnes || 10000);
  const [etsEur, setEtsEur] = useState(75);
  const [mwh, setMwh] = useState(10000);
  const [activeSeries, setActiveSeries] = useState('eehc');

  const currentCode = useMemo(() => {
    if (cfg.isGridPage) return null;
    return (
      sectorCodes.find((c) => c.code_digits === selectedCn) || sectorCodes[0]
    );
  }, [cfg.isGridPage, sectorCodes, selectedCn]);

  const calc = useMemo(() => {
    if (!currentCode) return null;
    return computeCbamLiability({
      totalIntensity: currentCode.total || 0,
      sector: currentCode.sector,
      year,
      tonnes,
      etsEur,
    });
  }, [currentCode, year, tonnes, etsEur]);

  const egyptSpecificCount = useMemo(
    () => sectorCodes.filter((c) => c.egypt_specific).length,
    [sectorCodes]
  );

  const tableRows = useMemo(() => sectorCodes.slice(0, 30), [sectorCodes]);

  return (
    <>
      <section className="tl-page-head">
        <div className="tl-container">
          <nav className="tl-breadcrumb" aria-label="Breadcrumb">
            <a href={ROUTES.home}>{isAr ? 'المنصة' : 'Platform'}</a>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{isAr ? cfg.nameAr : cfg.nameEn}</span>
          </nav>

          <div className="tl-hero-grid">
            <div className="tl-hero-copy">
              <h1>{isAr ? cfg.h1Ar : cfg.h1En}</h1>
              <p className="tl-hero-lead">{isAr ? cfg.leadAr : cfg.leadEn}</p>
              <div className="tl-actions">
                <a className="tl-btn tl-btn-primary" href="#calculator">
                  {isAr ? 'افتح الحاسبة السريعة' : 'Run Sector Calculator'}
                </a>
                <a className="tl-btn tl-btn-secondary" href={ROUTES.datasets}>
                  {isAr ? 'تحميل ملف JSON' : 'Download CC BY 4.0 JSON'}
                </a>
              </div>
            </div>

            <div className="tl-hero-visual">
              {cfg.isGridPage ? (
                <GridStackFigure
                  activeSeries={activeSeries}
                  onSelectSeries={setActiveSeries}
                />
              ) : (
                <CbamTerrainFigure
                  activeSector={cfg.hairlineSector}
                  intensity={currentCode?.total || 2.6}
                />
              )}
            </div>
          </div>
        </div>
      </section>

      {cfg.isGridPage ? (
        <section id="calculator" className="tl-section">
          <div className="tl-container">
            <div className="tl-grid-4" style={{ marginBlockEnd: 'var(--space-6)' }}>
              <div className="tl-stat-card">
                <span className="tl-stat-label">EEHC 2024/25 Official</span>
                <span className="tl-stat-num tl-stat-num--amber">380.86</span>
                <span className="tl-stat-sub">gCO2/kWh (240,091 GWh)</span>
              </div>
              <div className="tl-stat-card">
                <span className="tl-stat-label">56-Plant Thermal Sum</span>
                <span className="tl-stat-num">389.38</span>
                <span className="tl-stat-sub">gCO2e/kWh all-source</span>
              </div>
              <div className="tl-stat-card">
                <span className="tl-stat-label">UNFCCC IFI Intermittent</span>
                <span className="tl-stat-num">483.00</span>
                <span className="tl-stat-sub">gCO2/kWh (411.0 firm)</span>
              </div>
              <div className="tl-stat-card">
                <span className="tl-stat-label">Ember / OWID 2025</span>
                <span className="tl-stat-num tl-stat-num--emerald">563.23</span>
                <span className="tl-stat-sub">gCO2e/kWh (+47.9% spread)</span>
              </div>
            </div>

            <div className="tl-card" style={{ marginBlockEnd: 'var(--space-8)' }}>
              <div className="tl-grid-2" style={{ alignItems: 'end', marginBlockEnd: 'var(--space-5)' }}>
                <div className="tl-field">
                  <label className="tl-label" htmlFor="seo-mwh">
                    Annual Electricity Consumption (MWh)
                  </label>
                  <input
                    id="seo-mwh"
                    className="tl-input mono"
                    type="number"
                    min="1"
                    step="500"
                    value={mwh}
                    onChange={(e) => setMwh(Math.max(1, Number(e.target.value) || 0))}
                  />
                </div>
                <div className="tl-kpi-cell">
                  <span className="tl-stat-label">
                    EEHC Official vs Ember 2025 Scope 2 Delta
                  </span>
                  <span className="tl-stat-num tl-stat-num--amber">
                    +{Math.round((0.56323 - 0.38086) * mwh).toLocaleString('en-GB')} tCO2e
                  </span>
                  <span className="tl-stat-sub">
                    Difference for {mwh.toLocaleString('en-GB')} MWh/year
                  </span>
                </div>
              </div>

              <div className="tl-table-wrap">
                <table className="tl-table">
                  <thead>
                    <tr>
                      <th>Series ID</th>
                      <th>Primary Source</th>
                      <th>Period</th>
                      <th>Boundary</th>
                      <th>gCO2/kWh</th>
                      <th>Scope 2 (tCO2)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {DATASETS.grid.series.map((s) => (
                      <tr key={s.series_id}>
                        <td className="mono">{s.series_id}</td>
                        <td>{s.source}</td>
                        <td className="mono">{s.period}</td>
                        <td>{s.boundary}</td>
                        <td className="mono">{s.g_per_kwh.toFixed(2)}</td>
                        <td className="mono">
                          {Math.round(s.t_per_mwh * mwh).toLocaleString('en-GB')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section id="calculator" className="tl-section">
          <div className="tl-container">
            <div className="tl-grid-4" style={{ marginBlockEnd: 'var(--space-6)' }}>
              <div className="tl-stat-card">
                <span className="tl-stat-label">Sector CN Codes</span>
                <span className="tl-stat-num">{sectorCodes.length}</span>
                <span className="tl-stat-sub">{egyptSpecificCount} Egypt-specific</span>
              </div>
              <div className="tl-stat-card">
                <span className="tl-stat-label">Selected CN Default</span>
                <span className="tl-stat-num tl-stat-num--amber">
                  {currentCode.total} tCO2e/t
                </span>
                <span className="tl-stat-sub">CN {currentCode.cn_code}</span>
              </div>
              <div className="tl-stat-card">
                <span className="tl-stat-label">Estimated {year} CBAM Cost</span>
                <span className="tl-stat-num">
                  EUR {Math.round(calc.liabilityEur).toLocaleString('en-GB')}
                </span>
                <span className="tl-stat-sub">
                  {tonnes.toLocaleString('en-GB')} t at EUR {etsEur}/t
                </span>
              </div>
              <div className="tl-stat-card">
                <span className="tl-stat-label">2026-2028 Mark-up</span>
                <span className="tl-stat-num tl-stat-num--emerald">
                  {Math.round(calc.markup * 100)}%
                </span>
                <span className="tl-stat-sub">
                  {(calc.phaseIn * 100).toFixed(1)}% ETS phase-in
                </span>
              </div>
            </div>

            <div className="tl-card" style={{ marginBlockEnd: 'var(--space-8)' }}>
              <h2 style={{ marginBlockEnd: 'var(--space-4)' }}>
                2026-2034 CBAM Cost Estimator
              </h2>
              <div className="tl-grid-4">
                <div className="tl-field">
                  <label className="tl-label" htmlFor="sec-cn">
                    CN Code
                  </label>
                  <select
                    id="sec-cn"
                    className="tl-select"
                    value={currentCode.code_digits}
                    onChange={(e) => setSelectedCn(e.target.value)}
                  >
                    {sectorCodes.map((c) => (
                      <option key={c.code_digits} value={c.code_digits}>
                        {c.cn_code} ({c.total} tCO2e/t)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="tl-field">
                  <label className="tl-label" htmlFor="sec-year">
                    Compliance Year
                  </label>
                  <select
                    id="sec-year"
                    className="tl-select"
                    value={year}
                    onChange={(e) => setYear(Number(e.target.value))}
                  >
                    {Object.keys(CBAM_PHASE_IN).map((y) => (
                      <option key={y} value={y}>
                        {y} ({Math.round(CBAM_PHASE_IN[y] * 1000) / 10}%)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="tl-field">
                  <label className="tl-label" htmlFor="sec-tonnes">
                    Export Volume (tonnes)
                  </label>
                  <input
                    id="sec-tonnes"
                    className="tl-input mono"
                    type="number"
                    min="1"
                    step="100"
                    value={tonnes}
                    onChange={(e) => setTonnes(Math.max(1, Number(e.target.value) || 0))}
                  />
                </div>

                <div className="tl-field">
                  <label className="tl-label" htmlFor="sec-ets">
                    EU ETS Price (EUR/t)
                  </label>
                  <input
                    id="sec-ets"
                    className="tl-input mono"
                    type="number"
                    min="20"
                    max="250"
                    value={etsEur}
                    onChange={(e) => setEtsEur(Math.max(1, Number(e.target.value) || 75))}
                  />
                </div>
              </div>
            </div>

            <div className="tl-section-head">
              <div>
                <h2>Primary-Source Commission Default Table</h2>
                <p>
                  Showing {tableRows.length} of {sectorCodes.length} compiled{' '}
                  {cfg.sectorFilter} CN codes (tCO2e per tonne, before mark-up).
                </p>
              </div>
              <a
                className="tl-btn tl-btn-secondary"
                href={`/?cn=${currentCode.code_digits}&year=${year}&tonnes=${tonnes}#workbench`}
              >
                Open in Full Workbench
              </a>
            </div>

            <div className="tl-table-wrap">
              <table className="tl-table">
                <thead>
                  <tr>
                    <th>CN Code</th>
                    <th>Table</th>
                    <th>Direct</th>
                    <th>Indirect</th>
                    <th>Total</th>
                    <th>2026 Cost (10kt)</th>
                    <th>2030 Cost (10kt)</th>
                  </tr>
                </thead>
                <tbody>
                  {tableRows.map((row) => {
                    const c26 = computeCbamLiability({
                      totalIntensity: row.total,
                      sector: row.sector,
                      year: 2026,
                      tonnes: 10000,
                      etsEur,
                    });
                    const c30 = computeCbamLiability({
                      totalIntensity: row.total,
                      sector: row.sector,
                      year: 2030,
                      tonnes: 10000,
                      etsEur,
                    });
                    return (
                      <tr key={row.code_digits}>
                        <td className="mono">
                          <strong>{row.cn_code}</strong>
                          <div style={{ fontSize: '0.75rem', color: 'var(--subtle)' }}>
                            {row.category}
                          </div>
                        </td>
                        <td>
                          <span
                            className={
                              row.egypt_specific
                                ? 'tl-pill tl-pill-emerald'
                                : 'tl-pill'
                            }
                          >
                            {row.egypt_specific ? 'Egypt' : 'Global'}
                          </span>
                        </td>
                        <td className="mono">{row.direct}</td>
                        <td className="mono">{row.indirect ?? 'N/A'}</td>
                        <td className="mono">
                          <strong>{row.total}</strong>
                        </td>
                        <td className="mono">
                          EUR {Math.round(c26.liabilityEur).toLocaleString('en-GB')}
                        </td>
                        <td className="mono">
                          EUR {Math.round(c30.liabilityEur).toLocaleString('en-GB')}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      <section className="tl-section-tight">
        <div className="tl-container">
          <h2 style={{ marginBlockEnd: 'var(--space-5)' }}>
            Frequently Asked Technical Questions
          </h2>
          <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
            {cfg.faqs.map((faq, idx) => (
              <details key={idx} className="tl-faq-item" open={idx === 0}>
                <summary>{faq.q}</summary>
                <p>{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
