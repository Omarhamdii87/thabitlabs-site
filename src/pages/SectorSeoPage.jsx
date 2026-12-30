import { defaultForYear } from '../../lib/cbam-allocation.js';
import DataAccess from '../components/DataAccess.jsx';
import AllocationNote from '../components/AllocationNote.jsx';
import { PRICING_CODES } from '../data/seoRoutes.js';
import React, { useMemo, useState } from 'react';
import { ChevronDown, FileSpreadsheet } from 'lucide-react';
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
import { downloadCsv, downloadJson } from '../utils/exportData.js';

// Keep grouped CN codes, years and regulation numbers in reading order in either language.
function withReferences(text) {
  return text.split(/(\b(?:CN )?\d{4}(?: \d{2}){0,3}(?:\/\d{4})?\b)/).map((part, i) =>
    i % 2 ? <bdi key={i} dir="ltr">{part}</bdi> : part
  );
}

const methods = {
  eehc_printed: ['EEHC', 'EEHC'],
  eehc_plant_sum_all: ['Plants · all', 'محطات · الكل'],
  eehc_plant_sum_thermal: ['Plants · thermal', 'محطات · حراري'],
  eehc_fuel_balance_all: ['Fuel · all', 'وقود · الكل'],
  eehc_fuel_balance_thermal: ['Fuel · thermal', 'وقود · حراري'],
  ifi_cm_firm: ['IFI · firm', 'IFI · مستقر'],
  ifi_cm_intermittent: ['IFI · variable', 'IFI · متقطع'],
  ember_lifecycle: ['Ember', 'Ember'],
};
function gridMethod(row, isAr) {
  const key = row.series_id.replace(/_\d{4}(_\d{2})?$/, '');
  return methods[key]?.[isAr ? 1 : 0] ?? row.source;
}

// Some Ember factors have three decimal places. The CSV and the worked
// calculation must reproduce the tonnes using the same factor.
function factorText(value) {
  return value.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 3, useGrouping: false });
}

function GridRecord({ row, mwh, isAr, labels }) {
  const [open, setOpen] = useState(false);
  const gas = row.gases === 'CO2_only' ? 'CO₂' : 'CO₂e';
  const factor = factorText(row.g_per_kwh);
  const total = mwh === null ? '—' : (row.t_per_mwh * mwh).toLocaleString('en-GB', { maximumFractionDigits: 3 });
  const sourceId = 'source-' + row.series_id;
  const method = gridMethod(row, isAr);
  const boundary = row.boundary === 'lifecycle'
    ? (isAr ? 'دورة الحياة' : 'Lifecycle')
    : (isAr ? 'التوليد' : 'Generation');
  const basis = row.metric_type.startsWith('combined_margin')
    ? (isAr ? 'هامش مجمّع للمشروعات' : 'Project combined margin')
    : row.metric_type === 'thermal_only_average'
      ? (isAr ? 'التوليد الحراري فقط' : 'Thermal generation only')
      : (isAr ? 'متوسط جميع مصادر التوليد' : 'All-source average');
  const citation = <>
    <div>{labels.colPrimarySource} · <bdi dir="ltr">{row.source}</bdi></div>
    <div>{labels.colSeriesId} · <bdi className="mono" dir="ltr">{row.series_id}</bdi></div>
  </>;
  return <>
    <tr id={'factor-' + row.series_id} className={open ? 'factor-open' : undefined}>
      <td>
        <button type="button" className="factor-toggle" aria-expanded={open} aria-controls={open ? sourceId : undefined}
          onClick={() => setOpen(v => !v)}>
          <span><bdi className="mono" dir="ltr">{row.period}</bdi><small>{method}</small></span>
          <ChevronDown size={15} aria-hidden="true" />
        </button>
      </td>
      <td className="mono"><bdi dir="ltr">{factor}</bdi></td>
      <td className="mono"><bdi dir="ltr">{total} {gas}</bdi></td>
      <td><bdi>{row.source}</bdi></td>
      <td>{boundary}</td>
      <td className="mono"><bdi dir="ltr">{row.series_id}</bdi></td>
    </tr>
    {open && <tr className="factor-detail" id={sourceId}>
      <td colSpan={3}>
        <strong>{basis} · {boundary}</strong>
        {mwh !== null && <div className="factor-equation mono" dir="ltr">
          <span>{mwh.toLocaleString('en-GB', { maximumFractionDigits: 6 })} MWh</span>
          <span>× {factor} g{gas}/kWh</span><span>÷ 1,000</span>
          <b>≈ {total} t{gas}</b>
        </div>}
        <div className="factor-cite-small">{citation}</div>
      </td>
      <td className="factor-cite-wide" colSpan={3}>{citation}</td>
    </tr>}
  </>;
}

function parseMwh(input) {
  const value = input.trim().replace(/[٠-٩۰-۹]/g, c => c.charCodeAt(0) & 15)
    .replace(/٫/g, '.').replace(/٬/g, ',');
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(value)) return null;
  const amount = Number(value.replace(/,/g, ''));
  return amount >= 1 && amount <= Number.MAX_SAFE_INTEGER ? amount : null;
}

export default function SectorSeoPage({ path }) {
  const { lang } = useApp();
  const isAr = lang === 'ar';
  const t = getCopy(lang).sector;
  const cfg = SECTOR_CONFIGS[path] || SECTOR_CONFIGS['/cbam-egypt-steel/'];

  const [year, setYear] = useState(2030);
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
    return [...featured, ...rest].map(row => defaultForYear(row, year));
  }, [cfg, year]);

  const [selectedCn, setSelectedCn] = useState(
    cfg.defaultCnDigits || (sectorCodes[0]?.code_digits ?? '')
  );
  const [tonnes, setTonnes] = useState(cfg.defaultTonnes || 10000);
  const [etsEur, setEtsEur] = useState(75);
  const [reading, setReading] = useState('10000');
  const mwh = parseMwh(reading);
  const [gridGroup, setGridGroup] = useState('');
  const gridRows = DATASETS.grid.series.filter(row => row.series_id.startsWith(gridGroup));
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

  const sourceCount = cfg.isGridPage ? 0 : DATASETS.cbam.codes.filter(c => c.sector === cfg.sectorFilter).length;
  const egyptSpecificCount = useMemo(
    () => sectorCodes.filter((c) => c.egypt_specific).length,
    [sectorCodes]
  );

  function downloadDefaults() {
    // Preserve the published grouping. Pricing rows can split a single register entry.
    const { retrieved, ...base } = DATASETS.cbam;
    const codes = base.codes.map(row => defaultForYear(row, year));
    downloadJson(`cbam_egypt_${year}.json`, {
      ...base, base_retrieved: retrieved, compliance_year: year,
      egypt_steel_amendment: 'https://eur-lex.europa.eu/eli/reg_impl/2026/2865/oj/eng',
      counts: { ...base.counts, egypt_specific_defaults: codes.filter(row => row.egypt_specific).length },
      codes,
    });
  }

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
          factorText(s.g_per_kwh),
          Number((s.t_per_mwh * mwh).toFixed(6)),
        ])
      );
      return;
    }

    downloadCsv(
      `thabit-${cfg.slug}-defaults.csv`,
      ['CN Code', 'Category', `Table and unmarked factors for ${year}`,  'Direct (tCO2e/t)', 'Indirect (tCO2e/t)', 'Total (tCO2e/t)', '2026 Cost 10kt (EUR)', '2030 Cost 10kt (EUR)'],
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
      <section className={`tl-page-head tl-sector-head${cfg.isGridPage ? '' : ' tl-cbam-head'}`}>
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
                {cfg.isGridPage || year === 2026 ? (
                  <a className="tl-source-note" download
                    href={cfg.isGridPage ? '/data/egypt_grid_factors.json' : '/data/cbam_egypt_2026.json'}>
                    {t.ctaJson}{!cfg.isGridPage && ' (2026)'}
                  </a>
                ) : (
                  <button type="button" className="tl-source-note" onClick={downloadDefaults}
                    style={{ background: 'transparent', border: 0, font: 'inherit', cursor: 'pointer' }}>
                    {t.ctaJson} ({year})
                  </button>
                )}
              </div>
              <div className="tl-factor-links">
              <a className="tl-recurring" href={cfg.isGridPage ? '#grid-series' : '#sector-table'}>
                {cfg.isGridPage
                  ? (isAr ? 'استعرض المعاملات حسب السنة' : 'Find a factor by year')
                  : (isAr ? 'ابحث بالبند الجمركي' : 'Find a customs code')}
              </a>
              {cfg.isGridPage && <a className="tl-recurring" href="#data-access">
                {isAr ? 'تنبيهات التحديث' : 'Grid updates'}
              </a>}
              </div>
            </div>

            <SectorPreview isAr={isAr} code={currentCode} tonnes={tonnes} ets={etsEur}
              year={year} changeYear={setYear} mwh={mwh} setMwh={n => setReading(String(n))} />
          </div>
        </div>
      </section>

      {cfg.isGridPage ? (
        <section id="calculator" className="tl-section">
          <div className="tl-container">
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
                      dir="ltr"
                      type="text"
                      inputMode="decimal"
                      aria-invalid={mwh === null}
                      aria-describedby={mwh === null ? 'grid-reading-help' : undefined}
                      value={reading}
                      onChange={(e) => setReading(e.target.value)}
                    />
                    {mwh === null && <span id="grid-reading-help" role="status">
                      {isAr ? 'أدخل استهلاكًا لا يقل عن ١ ميجاوات ساعة، مثل ١٢٤٧٫٥.' : 'Enter at least 1 MWh, for example 1,247.5.'}
                    </span>}
                  </div>
                  <div className="tl-kpi-cell">
                    <span className="tl-stat-label">{t.gridDeltaLabel}</span>
                    <span className="tl-stat-num tl-stat-num--amber">
                      <bdi dir="ltr">
                         {mwh === null ? '—' : '+' + (0.17805 * mwh).toLocaleString('en-GB', { maximumFractionDigits: 3 }) + ' tCO2e'}
                      </bdi>
                    </span>
                    <span className="tl-stat-sub">
                      {mwh !== null && t.gridDeltaSub(mwh.toLocaleString('en-GB', { maximumFractionDigits: 6 }))}
                    </span>
                  </div>
                </div>
                <button type="button" className="tl-btn tl-btn-ghost" disabled={mwh === null} onClick={handleExportCsv}>
                  <FileSpreadsheet size={16} aria-hidden="true" />
                  <span>{isAr ? 'تصدير كل المعاملات CSV' : 'Export all 17 as CSV'}</span>
                </button>
              </div>

            <div style={{ marginBlockEnd: 'var(--space-6)' }}>
              <p className="factor-guide">{isAr
                ? 'يختلف نطاق القياس والسنة بين المصدرين. لا يمثّل الفرق خفضًا في انبعاثات مشروع. اختر معاملًا أدناه لمراجعة طريقة القياس.'
                : 'The estimates cover different periods and emissions. Their difference does not measure project savings. Select a factor below to review its method.'}</p>
              <GridSpreadWaterfallChart
                activeKey={activeSeries}
                onSelectKey={setActiveSeries}
                mwh={mwh}
                lang={lang}
              />
            </div>

              <div id="grid-series" className="tl-grid-series">
                <h2>{isAr ? 'معاملات الكهرباء حسب السنة' : 'Electricity factors by year'}</h2>
                <div className="tl-grid-filters" role="group" aria-label={isAr ? 'تصفية حسب المصدر' : 'Filter by source'}>
                  {['', 'eehc_', 'ifi_', 'ember_'].map((prefix, i) => (
                    <button type="button" key={prefix} aria-pressed={prefix === gridGroup}
                      onClick={() => setGridGroup(prefix)}>
                      {[isAr ? 'الكل' : 'All', 'EEHC', 'IFI', 'Ember'][i]}
                    </button>
                  ))}
                </div>
              </div>
              <p className="factor-hint">
                {isAr ? 'اختر الفترة لعرض المصدر وطريقة الحساب.' : 'Select a period to see the source and calculation.'}
                <a href="#seo-mwh">{isAr ? 'عدّل الاستهلاك' : 'Edit consumption'}</a>
              </p>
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
                    {gridRows.map(row => (
                      <GridRecord key={row.series_id} row={row} mwh={mwh} isAr={isAr} labels={t} />
                    ))}
                  </tbody>
                </table>
              </div>
              <DataAccess lang={lang} area="grid" />
            </div>
          </div>
        </section>
      ) : (
        <section id="calculator" className="tl-section">
          <div className="tl-container">
            <section className="tl-sector-calculator" aria-labelledby="estimate-title">
              <h2 id="estimate-title">{t.estimatorTitle}</h2>
              <div className="tl-grid-4" style={{ marginBlockEnd: 'var(--space-6)' }}>
                <div className="tl-field">
                  <label className="tl-label" htmlFor="sec-cn">
                    {t.cnLabel}
                  </label>
                  <select
                    id="sec-cn" dir="ltr"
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
                    id="sec-year" dir="ltr"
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
                  <div>
                    {currentCode.code_digits === '72142000' && (isAr ? 'حديد التسليح ' : 'Rebar ')}
                    <bdi dir="ltr">CN {currentCode.cn_code}</bdi>
                  </div>
                  <div>{currentCode.egypt_specific
                    ? (isAr ? 'معامل خاص بمصر' : 'Egypt-specific default')
                    : (isAr ? 'معامل بديل لغياب معامل خاص بمصر' : 'EU fallback because this code has no Egypt-specific default')}</div>
                </div>
                <div>
                  <strong className="mono"><bdi dir="ltr">{calc.liabilityEur.toLocaleString('en-GB', { style: 'currency', currency: 'EUR' })}</bdi></strong>
                  <div>{isAr ? <><bdi dir="ltr">{tonnes.toLocaleString('en-GB')}</bdi> طن بسعر <bdi dir="ltr">€{etsEur}/tCO₂e</bdi></>
                    : t.statEstSub(tonnes.toLocaleString('en-GB'), etsEur)}</div>
                  <div><bdi dir="ltr">{calc.chargeableEmissions.toLocaleString('en-GB', { maximumFractionDigits: 2 })} tCO₂e × €{etsEur}/tCO₂e</bdi></div>
                </div>
              </div>
              <dl className="tl-shipment-rates">
                <div><dt>{t.statSelected}</dt><dd><bdi dir="ltr">{currentCode.total} tCO₂e/t</bdi></dd></div>
                <div><dt>{t.statMarkup(year)}</dt><dd><bdi dir="ltr">{Math.round(calc.markup * 100)}%</bdi></dd></div>
                <div><dt>{isAr ? 'معامل التخصيص' : 'CBAM factor'}</dt>
                  <dd><bdi dir="ltr">{Number((calc.cbamFactor * 100).toFixed(1))}%</bdi></dd>
                </div>
              </dl>
              <AllocationNote result={calc} isAr={isAr} />
              <CbamCostCurveChart
                shipment
                cnCode={currentCode.cn_code}
                intensity={currentCode.total || 0}
                tonnes={tonnes}
                etsPrice={etsEur}
                sector={currentCode.sector}
                selectedYear={year}
                lang={lang}
                onSelectYear={(nextYear) => setYear(nextYear)}
              />
            </section>

            <div className="tl-section-head">
              <div>
                <h2 id="sector-table">{t.tableTitle}</h2>
                <p>{isAr ? <>المعاملات لعام {year} قبل الزيادة بوحدة <bdi dir="ltr">tCO₂e/t</bdi>. يعرض الجدول وملف CSV تكاليف 2026 و2030 لشحنة ثابتة قدرها 10,000 طن بسعر</> : <>Defaults for {year} are in tCO₂e/t before mark-up. The table and CSV compare 2026 and 2030 for a fixed 10,000 tonnes at</>} <bdi dir="ltr">€{etsEur}/tCO₂e</bdi>.</p>
              </div>
              <div className="tl-actions">
                <button type="button" className="tl-btn tl-btn-ghost" onClick={handleExportCsv}>
                  <FileSpreadsheet size={16} aria-hidden="true" />
                  <span>{isAr ? 'كل البنود بصيغة CSV' : 'Export all rows (CSV)'}</span>
                </button>
                <a
                  className="tl-btn tl-btn-secondary"
                  href={`${localizeRoute(ROUTES.home, lang)}?cn=${currentCode.code_digits}&year=${year}&tonnes=${tonnes}&ets=${etsEur}#workbench`}
                >
                  {t.openWorkbench}
                </a>
              </div>
            </div>

            <p className="tl-pricing-coverage">
              {isAr ? <>بنود المصدر {sourceCount}، وأكواد التسعير {sectorCodes.length}، منها {egyptSpecificCount} بمعاملات خاصة بمصر في {year}.</>
                : <>The source lists {sourceCount} entries. Of the {sectorCodes.length} pricing codes, {egyptSpecificCount} use Egyptian defaults in {year}.</>}
            </p>
            {cfg.slug.includes('steel') && <p className="tl-detail-codes">
              <a href="https://eur-lex.europa.eu/eli/reg_impl/2026/2865/oj/eng">{isAr ? 'لائحة الاتحاد الأوروبي 2026/2865' : 'EU 2026/2865'}</a>{' '}
              {isAr ? <>تُطبّق من يناير 2027. تختلف معايير التخصيص بين البنود الفرعية. لحديد التسليح <bdi dir="ltr">CN 7214 20 00</bdi>، تغيّر المعيار وانتقل معامل الانبعاثات من بديل قدره 3.996 في 2026 إلى معامل مصري قدره <bdi dir="ltr">0.725 tCO₂e/t</bdi> في 2027.</>
                : <>applies from January 2027. Different allocation benchmarks can split a source entry into several codes. For rebar (<bdi dir="ltr">CN 7214 20 00</bdi>), the benchmark changes and the 2026 fallback of 3.996 gives way to an Egyptian default of 0.725 tCO₂e/t in 2027.</>}
            </p>}
            <div className="tl-cn-filter">
              <label htmlFor="filter-cn">{isAr ? 'ابحث بالبند الجمركي' : 'Filter by customs code'}</label>
              <input type="search" className="tl-input mono" id="filter-cn" dir="ltr" inputMode="numeric"
                value={codeSearch} placeholder={currentCode.cn_code} onChange={e => { setCodeSearch(e.target.value); setExpanded(false); }} />
              <span role="status">{isAr ? `عرض ${tableRows.length} من ${matches.length} نتيجة` : `Showing ${tableRows.length} of ${matches.length} matches`}</span>
            </div>
            <p className="tl-table-tip">{isAr ? 'مرّر الجدول أفقيًا لعرض تكاليف 2026 و2030.' : 'Scroll sideways for the 2026 and 2030 costs.'}</p>
            <div className="tl-table-wrap tl-cn-table" id="sector-prices" role="region" tabIndex={0} aria-label={t.tableTitle}>
              <table className="tl-table">
                <thead>
                  <tr>
                    <th>{t.colCn}</th>
                    <th>{t.colTotal} ({year})</th>
                    <th>{t.colTable} ({year})</th>
                    <th>{t.colDirect} ({year})</th>
                    <th>{t.colIndirect} ({year})</th>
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
                      <tr key={row.code_digits} className={row.code_digits === selectedCn ? "tl-selected-code" : undefined}>
                        <td className="mono">
                          <strong>
                            <a href="#sec-cn" onClick={() => setSelectedCn(row.code_digits)}
                              aria-label={isAr ? `احسب تكلفة البند ${row.cn_code}` : `Estimate cost for CN ${row.cn_code}`}>
                              <bdi dir="ltr">{row.cn_code}</bdi>
                            </a>
                          </strong>
                          <div className="tl-code-category" dir="auto">{row.category}</div>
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

      {!cfg.isGridPage && <section className="tl-section-tight">
        <div className="tl-container">
          <DataAccess sectorPage lang={lang} area={cfg.slug.replace('cbam-egypt-', '')} />
        </div>
      </section>}

      <section className="tl-section-tight">
        <div className="tl-container">
          <h2 style={{ marginBlockEnd: 'var(--space-5)' }}>{t.faqTitle}</h2>
          <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
            {activeFaqs.map((faq, idx) => (
              <details key={idx} className="tl-faq-item" open={idx === 0}>
                <summary>{cfg.isGridPage ? faq.q : <span>{withReferences(faq.q)}</span>}</summary>
                <p>{cfg.isGridPage ? faq.a : withReferences(faq.a)}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
