import AllocationNote from '../components/AllocationNote.jsx';
import { PRICING_CODES } from '../data/seoRoutes.js';
import React, { useMemo, useState } from 'react';
import { FileSpreadsheet } from 'lucide-react';
import {
  AstryxBreadcrumbs,
  AstryxButton,
} from '../components/AstryxPrimitives.jsx';
import {
  CbamCostCurveChart,
  GridSpreadWaterfallChart,
} from '../components/charts/index.js';
import SectorPreview from './SectorPreview.jsx';
import { ROUTES, localizeRoute, useApp } from '../context/AppContext.jsx';
import { getCopy } from '../data/i18n.js';
import {
  CBAM_PHASE_IN,
  DATASETS,
  SECTOR_CONFIGS,
  computeCbamLiability,
} from '../data/seoRoutes.js';
import { downloadCsv } from '../utils/exportData.js';

export default function SectorSeoPage({ path }) {
  const { lang } = useApp();
  const isAr = lang === 'ar';
  const t = getCopy(lang).sector;
  const cfg = SECTOR_CONFIGS[path] || SECTOR_CONFIGS['/cbam-egypt-steel/'];

  const sectorCodes = useMemo(() => {
    if (cfg.isGridPage) return [];
    const all = PRICING_CODES.filter((c) => c.sector === cfg.sectorFilter);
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
      code: currentCode.code_digits, totalIntensity: currentCode.total || 0,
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

  const [codeSearch, setCodeSearch] = useState('');
  const [expanded, setExpanded] = useState(false);
  const matches = useMemo(() => {
    const digits = codeSearch.replace(/[٠-٩]/g, x => String(x.charCodeAt(0) - 1632)).replace(/\s/g, '');
    return sectorCodes.filter(row => row.code_digits.startsWith(digits));
  }, [codeSearch, sectorCodes]);
  const tableRows = expanded ? matches : matches.slice(0, 10);
  const activeFaqs = isAr && cfg.faqsAr ? cfg.faqsAr : cfg.faqs;

  const handleExportCsv = () => {
    if (cfg.isGridPage) {
      downloadCsv(
        `thabit-egypt-grid-factors-${mwh}mwh.csv`,
        ['Series ID', 'Primary Source', 'Period', 'Boundary', 'Gases', 'g/kWh', `Tonnes (${mwh} MWh)`],
        DATASETS.grid.series.map((s) => [
          s.series_id,
          s.source,
          s.period,
          s.boundary,
          s.gases,
          s.g_per_kwh.toFixed(2),
          Math.round(s.t_per_mwh * mwh),
        ])
      );
      return;
    }

    downloadCsv(
      `thabit-${cfg.slug}-defaults.csv`,
      ['CN Code', 'Category', 'Table', 'Direct (tCO2e/t)', 'Indirect (tCO2e/t)', 'Total (tCO2e/t)', '2026 Cost 10kt (EUR)', '2030 Cost 10kt (EUR)'],
      sectorCodes.map((row) => {
        const c26 = computeCbamLiability({
          code: row.code_digits, totalIntensity: row.total,
          sector: row.sector,
          year: 2026,
          tonnes: 10000,
          etsEur,
        });
        const c30 = computeCbamLiability({
          code: row.code_digits, totalIntensity: row.total,
          sector: row.sector,
          year: 2030,
          tonnes: 10000,
          etsEur,
        });
        return [
          row.cn_code,
          row.category,
          row.egypt_specific ? 'Egypt' : 'Global',
          row.direct,
          row.indirect ?? 'N/A',
          row.total,
          c26.liabilityEur.toFixed(2),
          c30.liabilityEur.toFixed(2),
        ];
      })
    );
  };

  return (
    <>
      <section className="tl-page-head tl-sector-head">
        <div className="tl-container">
          <div style={{ marginBlockEnd: 'var(--space-4)' }}>
            <AstryxBreadcrumbs
              label={isAr ? 'مسار التنقل' : 'Breadcrumb'}
              items={[
                { label: t.breadcrumbHome, href: localizeRoute(ROUTES.home, lang) },
                { label: isAr ? cfg.nameAr : cfg.nameEn, current: true },
              ]}
            />
          </div>

          <div className="tl-hero-grid">
            <div className="tl-hero-copy">
              <h1>{isAr ? cfg.h1Ar : cfg.h1En}</h1>
              <p className="tl-editorial-lead">{isAr ? cfg.leadAr : cfg.leadEn}</p>
              <div className="tl-actions">
                <AstryxButton variant="primary" href="#calculator" label={cfg.isGridPage ? (isAr ? 'قارن المعاملات' : 'Compare factors') : t.ctaCalc} />
                <a className="tl-source-note" download
                  href={cfg.isGridPage ? '/data/egypt_grid_factors.json' : '/data/cbam_egypt_2026.json'}>
                  {t.ctaJson}
                </a>
              </div>
            </div>

            <SectorPreview isAr={isAr} code={currentCode} tonnes={tonnes} ets={etsEur}
              year={year} changeYear={setYear} mwh={mwh} setMwh={setMwh} />
          </div>
        </div>
      </section>

      {cfg.isGridPage ? (
        <section id="calculator" className="tl-section">
          <div className="tl-container">
            <div className="tl-grid-4" style={{ marginBlockEnd: 'var(--space-6)' }}>
              <div className="tl-stat-card">
                <span className="tl-stat-label">{t.gridCard1}</span>
                <span className="tl-stat-num tl-stat-num--amber">
                  <bdi dir="ltr">380.86</bdi>
                </span>
                <span className="tl-stat-sub">{t.gridCard1Sub}</span>
              </div>
              <div className="tl-stat-card">
                <span className="tl-stat-label">{t.gridCard2}</span>
                <span className="tl-stat-num">
                  <bdi dir="ltr">389.38</bdi>
                </span>
                <span className="tl-stat-sub">{t.gridCard2Sub}</span>
              </div>
              <div className="tl-stat-card">
                <span className="tl-stat-label">{t.gridCard3}</span>
                <span className="tl-stat-num">
                  <bdi dir="ltr">483.00</bdi>
                </span>
                <span className="tl-stat-sub">{t.gridCard3Sub}</span>
              </div>
              <div className="tl-stat-card">
                <span className="tl-stat-label">{t.gridCard4}</span>
                <span className="tl-stat-num tl-stat-num--emerald">
                  <bdi dir="ltr">558.91</bdi>
                </span>
                <span className="tl-stat-sub">{t.gridCard4Sub}</span>
              </div>
            </div>

            <div style={{ marginBlockEnd: 'var(--space-6)' }}>
              <GridSpreadWaterfallChart
                activeKey={activeSeries}
                onSelectKey={setActiveSeries}
                mwh={mwh}
                lang={lang}
              />
            </div>

            <div className="tl-card" style={{ marginBlockEnd: 'var(--space-8)' }}>
              <div className="tl-section-head" style={{ marginBlockEnd: 'var(--space-5)' }}>
                <div className="tl-grid-2" style={{ alignItems: 'end', flex: '1 1 520px' }}>
                  <div className="tl-field">
                    <label className="tl-label" htmlFor="seo-mwh">
                      {t.gridMwhLabel}
                    </label>
                    <input
                      id="seo-mwh"
                      className="tl-input mono"
                      type="number"
                      min="1"
                      step="1"
                      value={mwh}
                      onChange={(e) => setMwh(Math.max(1, Number(e.target.value) || 0))}
                    />
                  </div>
                  <div className="tl-kpi-cell">
                    <span className="tl-stat-label">{t.gridDeltaLabel}</span>
                    <span className="tl-stat-num tl-stat-num--amber">
                      <bdi dir="ltr">
                        +{Math.round((0.55891 - 0.38086) * mwh).toLocaleString('en-GB')} tCO2e
                      </bdi>
                    </span>
                    <span className="tl-stat-sub">
                      {t.gridDeltaSub(mwh.toLocaleString('en-GB'))}
                    </span>
                  </div>
                </div>
                <button type="button" className="tl-btn tl-btn-ghost" onClick={handleExportCsv}>
                  <FileSpreadsheet size={16} aria-hidden="true" />
                  <span>{t.exportCsv}</span>
                </button>
              </div>

              <div className="tl-table-wrap grid-records" tabIndex={0} role="region"
                aria-label={isAr ? 'معاملات الكهرباء حسب الفترة' : 'Electricity factors by period'}>
                <table className="tl-table">
                  <thead>
                    <tr>
                      <th>{t.colPeriod}</th>
                      <th>{t.colFactor}</th>
                      <th>{t.colScope2}</th>
                      <th>{t.colPrimarySource}</th>
                      <th>{t.colBoundary}</th>
                      <th>{t.colSeriesId}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {DATASETS.grid.series.map((s) => (
                      <tr key={s.series_id}>
                        <td className="mono"><bdi dir="ltr">{s.period}</bdi></td>
                        <td className="mono"><bdi dir="ltr">{s.g_per_kwh.toFixed(2)}</bdi></td>
                        <td className="mono"><bdi dir="ltr">{Math.round(s.t_per_mwh * mwh).toLocaleString('en-GB')} {s.gases === 'CO2_only' ? 'CO₂' : 'CO₂e'}</bdi></td>
                        <td>{s.source}</td>
                        <td>{s.boundary}</td>
                        <td className="mono"><bdi dir="ltr">{s.series_id}</bdi></td>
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
                <span className="tl-stat-label">{t.statCodes}</span>
                <span className="tl-stat-num">
                  <bdi dir="ltr">{DATASETS.cbam.codes.filter(c => c.sector === cfg.sectorFilter).length}</bdi>
                </span>
                <span className="tl-stat-sub">{t.statEgyptSpecific(egyptSpecificCount)}</span>
              </div>
              <div className="tl-stat-card">
                <span className="tl-stat-label">{t.statSelected}</span>
                <span className="tl-stat-num tl-stat-num--amber">
                  <bdi dir="ltr">{currentCode.total} tCO2e/t</bdi>
                </span>
                <span className="tl-stat-sub">
                  <bdi dir="ltr">CN {currentCode.cn_code}</bdi>
                </span>
              </div>
              <div className="tl-stat-card">
                <span className="tl-stat-label">{t.statEstCost(year)}</span>
                <span className="tl-stat-num">
                  <bdi dir="ltr">
                    EUR {calc.liabilityEur.toLocaleString('en-GB', { maximumFractionDigits: 2 })}
                  </bdi>
                </span>
                <span className="tl-stat-sub">
                  {t.statEstSub(tonnes.toLocaleString('en-GB'), etsEur)}
                </span>
              </div>
              <div className="tl-stat-card">
                <span className="tl-stat-label">{t.statMarkup(year)}</span>
                <span className="tl-stat-num tl-stat-num--emerald">
                  <bdi dir="ltr">{Math.round(calc.markup * 100)}%</bdi>
                </span>
                <span className="tl-stat-sub">
                  {isAr ? 'معامل التخصيص' : 'CBAM factor'} {Number((calc.cbamFactor * 100).toFixed(1))}%
                </span>
              </div>
            </div>

            <div className="tl-card" style={{ marginBlockEnd: 'var(--space-6)' }}>
              <h2 style={{ marginBlockEnd: 'var(--space-4)' }}>{t.estimatorTitle}</h2>
              <div className="tl-grid-4" style={{ marginBlockEnd: 'var(--space-6)' }}>
                <div className="tl-field">
                  <label className="tl-label" htmlFor="sec-cn">
                    {t.cnLabel}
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
                    {t.yearLabel}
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
                    {t.tonnesLabel}
                  </label>
                  <input
                    id="sec-tonnes"
                    className="tl-input mono"
                    type="number"
                    min="1"
                    step="1"
                    value={tonnes}
                    onChange={(e) => setTonnes(Math.max(1, Number(e.target.value) || 0))}
                  />
                </div>

                <div className="tl-field">
                  <label className="tl-label" htmlFor="sec-ets">
                    {t.etsLabel}
                  </label>
                  <input
                    id="sec-ets"
                    className="tl-input mono"
                    type="number"
                    min="0"
                    step="any"
                    value={etsEur}
                    onChange={(e) => setEtsEur(Math.max(0, Number(e.target.value)))}
                  />
                </div>
              </div>
              <div className="tl-estimate" aria-live="polite" aria-atomic="true">
                <div>
                  <strong>{t.statEstCost(year)}</strong>
                  <div>{currentCode.egypt_specific
                    ? (isAr ? 'القيمة الخاصة بمصر' : 'Egypt-specific default')
                    : (isAr ? 'القيمة البديلة لغياب قيمة خاصة بمصر' : 'EU fallback because this code has no Egypt-specific default')}</div>
                </div>
                <div>
                  <strong className="mono"><bdi dir="ltr">€{calc.liabilityEur.toLocaleString('en-GB', { maximumFractionDigits: 2 })}</bdi></strong>
                  <div><bdi dir="ltr">{calc.chargeableEmissions.toLocaleString('en-GB', { maximumFractionDigits: 2 })} tCO₂e × €{etsEur}/tCO₂e</bdi></div>
                </div>
              </div>
              <AllocationNote result={calc} isAr={isAr} />
              <CbamCostCurveChart
                cnCode={currentCode.cn_code}
                intensity={currentCode.total || 0}
                tonnes={tonnes}
                etsPrice={etsEur}
                sector={currentCode.sector}
                selectedYear={year}
                lang={lang}
                onSelectYear={(nextYear) => setYear(nextYear)}
              />
            </div>

            <div className="tl-section-head">
              <div>
                <h2>{t.tableTitle}</h2>
                <p>{isAr ? 'قِيَم الانبعاثات بالطن المكافئ لكل طن قبل الزيادة. التكلفة لشحنة ثابتة من 10,000 طن بسعر مفترض' : 'Defaults are in tCO₂e per tonne before mark-up. Costs use a fixed 10,000-tonne shipment at an assumed'} <bdi dir="ltr">€{etsEur}/tCO₂e</bdi>.</p>
              </div>
              <div className="tl-actions">
                <button type="button" className="tl-btn tl-btn-ghost" onClick={handleExportCsv}>
                  <FileSpreadsheet size={16} aria-hidden="true" />
                  <span>{isAr ? 'تصدير كل البنود CSV' : 'Export all entries as CSV'}</span>
                </button>
                <a
                  className="tl-btn tl-btn-secondary"
                  href={`${localizeRoute(ROUTES.home, lang)}?cn=${currentCode.code_digits}&year=${year}&tonnes=${tonnes}&ets=${etsEur}#workbench`}
                >
                  {t.openWorkbench}
                </a>
              </div>
            </div>

            <div className="tl-cn-filter">
              <label htmlFor="filter-cn">{isAr ? 'ابحث بالبند الجمركي' : 'Filter by customs code'}</label>
              <input type="search" className="tl-input mono" id="filter-cn" dir="ltr" inputMode="numeric"
                value={codeSearch} placeholder={currentCode.cn_code} onChange={e => { setCodeSearch(e.target.value); setExpanded(false); }} />
              <span role="status">{isAr ? `عرض ${tableRows.length} من ${matches.length} نتيجة` : `Showing ${tableRows.length} of ${matches.length} matches`}</span>
            </div>
            <div className="tl-table-wrap tl-cn-table" id="sector-prices" role="region" tabIndex={0} aria-label={t.tableTitle}>
              <table className="tl-table">
                <thead>
                  <tr>
                    <th>{t.colCn}</th>
                    <th>{t.colTotal}</th>
                    <th>{t.colTable}</th>
                    <th>{t.colDirect}</th>
                    <th>{t.colIndirect}</th>
                    <th>{t.col2026}</th>
                    <th>{t.col2030}</th>
                  </tr>
                </thead>
                <tbody>
                  {!matches.length && <tr><td colSpan={7}>{isAr ? 'لا يوجد بند مطابق في هذا القطاع. جرّب أول رقمين.' : 'No match in this sector. Try the first two digits.'}</td></tr>}
                  {tableRows.map((row) => {
                    const c26 = computeCbamLiability({
                      code: row.code_digits, totalIntensity: row.total,
                      sector: row.sector,
                      year: 2026,
                      tonnes: 10000,
                      etsEur,
                    });
                    const c30 = computeCbamLiability({
                      code: row.code_digits, totalIntensity: row.total,
                      sector: row.sector,
                      year: 2030,
                      tonnes: 10000,
                      etsEur,
                    });
                    return (
                      <tr key={row.code_digits}>
                        <td className="mono">
                          <strong>
                            <a href="#sec-cn" onClick={() => setSelectedCn(row.code_digits)}
                              aria-label={isAr ? `احسب تكلفة البند ${row.cn_code}` : `Estimate cost for CN ${row.cn_code}`}>
                              <bdi dir="ltr">{row.cn_code}</bdi>
                            </a>
                          </strong>
                          <div style={{ fontSize: '0.75rem', color: 'var(--subtle)' }}>
                            {row.category}
                          </div>
                        </td>
                        <td className="mono">
                          <strong>
                            <bdi dir="ltr">{row.total}</bdi>
                          </strong>
                        </td>
                        <td>
                          <span
                            className={
                              row.egypt_specific
                                ? 'tl-pill tl-pill-emerald'
                                : 'tl-pill'
                            }
                          >
                            {row.egypt_specific ? t.tableEgypt : t.tableGlobal}
                          </span>
                        </td>
                        <td className="mono">
                          <bdi dir="ltr">{row.direct}</bdi>
                        </td>
                        <td className="mono">
                          <bdi dir="ltr">{row.indirect ?? 'N/A'}</bdi>
                        </td>
                        <td className="mono">
                          <bdi dir="ltr">
                            EUR {Math.round(c26.liabilityEur).toLocaleString('en-GB')}
                          </bdi>
                        </td>
                        <td className="mono">
                          <bdi dir="ltr">
                            EUR {Math.round(c30.liabilityEur).toLocaleString('en-GB')}
                          </bdi>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {matches.length > 10 && (
              <button type="button" className="tl-btn tl-btn-secondary tl-expand" aria-controls="sector-prices"
                aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
                {expanded ? (isAr ? 'عرض أول 10 فقط' : 'Show first 10') : (isAr ? `عرض كل النتائج (${matches.length})` : `Show all ${matches.length} matches`)}
              </button>
            )}
          </div>
        </section>
      )}

      <section className="tl-section-tight">
        <div className="tl-container">
          <div className="tl-sector-next">
            <div>
              <h2>{isAr ? 'هل تحتاج هذه البيانات في نظامك؟' : 'Need these figures in your own system?'}</h2>
              <p>{isAr ? 'جرّب الواجهة البرمجية مجاناً أو قارن خيارات التحميل المجمع والدعم.' : 'Try the free API or compare plans for bulk access and support.'}</p>
            </div>
            <div className="tl-actions">
              <a className="tl-btn tl-btn-primary" href={localizeRoute(ROUTES.docs, lang)}>{isAr ? 'توثيق الواجهة' : 'Read API docs'}</a>
              <a className="tl-source-note" href={localizeRoute('/#pricing', lang)}>{isAr ? 'قارن الأسعار' : 'Compare plans'}</a>
            </div>
          </div>
        </div>
      </section>

      <section className="tl-section-tight">
        <div className="tl-container">
          <h2 style={{ marginBlockEnd: 'var(--space-5)' }}>{t.faqTitle}</h2>
          <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
            {activeFaqs.map((faq, idx) => (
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
