import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Printer,
  Search,
} from 'lucide-react';
import { CbamTerrainFigure } from '../components/hairline/index.js';
import { ROUTES, useApp } from '../context/AppContext.jsx';
import {
  CBAM_PHASE_IN,
  DATASETS,
  computeCbamLiability,
} from '../data/seoRoutes.js';

const SECTOR_TO_HAIRLINE = {
  'Iron and steel': 'steel',
  Cement: 'cement',
  Aluminium: 'aluminium',
  Fertilisers: 'fertilisers',
  Hydrogen: 'hydrogen',
};

const HAIRLINE_TO_SECTOR = {
  steel: 'Iron and steel',
  cement: 'Cement',
  aluminium: 'Aluminium',
  fertilisers: 'Fertilisers',
  hydrogen: 'Hydrogen',
};

const SECTOR_HUBS = [
  {
    href: ROUTES.sectorSteel,
    titleEn: 'Egypt Steel Defaults',
    titleAr: 'معاملات الصلب المصري',
    stat: '200 CN codes',
    descEn: 'CN 7214 rebar, CN 7208 hot-rolled coil, and CN 7213 wire rod.',
    descAr: 'أكواد حديد التسليح واللفائف المدرفلة على الساخن.',
  },
  {
    href: ROUTES.sectorCement,
    titleEn: 'Egypt Cement Defaults',
    titleAr: 'معاملات الأسمنت المصري',
    stat: '6 Egypt defaults',
    descEn: 'CN 2523 clinker, white and grey Portland cement with indirect scope.',
    descAr: 'الكلنكر والأسمنت البورتلاندي الأبيض والرمادي.',
  },
  {
    href: ROUTES.sectorAluminium,
    titleEn: 'Egypt Aluminium Defaults',
    titleAr: 'معاملات الألمنيوم المصري',
    stat: '24 Egypt defaults',
    descEn: 'CN 7601 unwrought aluminium, CN 7604 profiles, and CN 7606 sheets.',
    descAr: 'الألمنيوم الخام والقضبان والقطاعات والألواح المدرفلة.',
  },
  {
    href: ROUTES.sectorFertilisers,
    titleEn: 'Egypt Fertilisers Defaults',
    titleAr: 'معاملات الأسمدة المصرية',
    stat: '27 Egypt defaults',
    descEn: 'CN 3102 urea, CN 2814 anhydrous ammonia, and 1% mark-up schedule.',
    descAr: 'اليوريا والأمونيا اللامائية ونترات الأمونيوم بنسبة إضافة 1%.',
  },
  {
    href: ROUTES.sectorGrid,
    titleEn: 'Egypt Grid Emission Factor',
    titleAr: 'معامل انبعاثات الشبكة المصرية',
    stat: '380.86 gCO2/kWh',
    descEn: 'Reconciled EEHC 2024/25 official baseline vs UNFCCC IFI and Ember.',
    descAr: 'مقارنة التقرير الرسمي للشركة القابضة مع معاملات IFI وEmber.',
  },
];

function isVerifiedDoc(verification) {
  return verification === 'page image read' || verification === 'OCR extraction';
}

export default function HomePage() {
  const { lang } = useApp();
  const isAr = lang === 'ar';

  const [activeTab, setActiveTab] = useState('cbam');
  const [sector, setSector] = useState('Iron and steel');
  const [selectedCn, setSelectedCn] = useState('72142000');
  const [year, setYear] = useState(2026);
  const [tonnes, setTonnes] = useState(10000);
  const [etsEur, setEtsEur] = useState(75);
  const [copiedLink, setCopiedLink] = useState(false);

  const [gridMwh, setGridMwh] = useState(10000);
  const [regQuery, setRegQuery] = useState('');
  const [regFilter, setRegFilter] = useState('all');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const cnParam = params.get('cn');
    const yearParam = Number(params.get('year'));
    const tonnesParam = Number(params.get('tonnes'));
    const etsParam = Number(params.get('ets'));

    if (cnParam) {
      const digits = cnParam.replace(/\s+/g, '');
      const match = DATASETS.cbam.codes.find(
        (c) => c.code_digits === digits || c.cn_code.replace(/\s+/g, '') === digits
      );
      if (match) {
        setSector(match.sector);
        setSelectedCn(match.code_digits);
      }
    }
    if (yearParam >= 2026 && yearParam <= 2034) setYear(yearParam);
    if (tonnesParam > 0 && Number.isFinite(tonnesParam)) setTonnes(tonnesParam);
    if (etsParam > 0 && Number.isFinite(etsParam)) setEtsEur(etsParam);
  }, []);

  const sectorCodes = useMemo(
    () => DATASETS.cbam.codes.filter((c) => c.sector === sector),
    [sector]
  );

  const currentCode = useMemo(() => {
    return (
      sectorCodes.find((c) => c.code_digits === selectedCn) ||
      sectorCodes[0] ||
      DATASETS.cbam.codes[0]
    );
  }, [sectorCodes, selectedCn]);

  const calc = useMemo(
    () =>
      computeCbamLiability({
        totalIntensity: currentCode.total || 0,
        sector: currentCode.sector,
        year,
        tonnes,
        etsEur,
      }),
    [currentCode, year, tonnes, etsEur]
  );

  const handleSectorChange = (nextSector) => {
    setSector(nextSector);
    const first = DATASETS.cbam.codes.find((c) => c.sector === nextSector);
    if (first) setSelectedCn(first.code_digits);
  };

  const handleHairlineSelect = (hlSector) => {
    const mapped = HAIRLINE_TO_SECTOR[hlSector];
    if (mapped) handleSectorChange(mapped);
  };

  const copyDeepLink = () => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    url.searchParams.set('cn', currentCode.code_digits);
    url.searchParams.set('year', String(year));
    url.searchParams.set('tonnes', String(tonnes));
    url.searchParams.set('ets', String(etsEur));
    window.history.replaceState({}, '', url.toString());
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url.toString()).catch(() => {});
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  };

  const exportAuditJson = () => {
    if (typeof window === 'undefined') return;
    const payload = {
      publisher: 'Thabit Labs LLC',
      generated_at: new Date().toISOString(),
      cn_code: currentCode.cn_code,
      sector: currentCode.sector,
      table_used: currentCode.table_used,
      year,
      tonnes,
      ets_eur: etsEur,
      direct_tco2e_per_t: currentCode.direct,
      indirect_tco2e_per_t: currentCode.indirect,
      default_total_tco2e_per_t: currentCode.total,
      markup_rate: calc.markup,
      phase_in_rate: calc.phaseIn,
      embedded_emissions_tco2e: Number(calc.embeddedEmissions.toFixed(2)),
      chargeable_emissions_tco2e: Number(calc.chargeableEmissions.toFixed(2)),
      estimated_cbam_eur: Number(calc.liabilityEur.toFixed(2)),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `thabit-cbam-${currentCode.code_digits}-${year}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const verifiedCount = useMemo(
    () => DATASETS.regs.documents.filter((d) => isVerifiedDoc(d.verification)).length,
    []
  );

  const filteredRegs = useMemo(() => {
    const q = regQuery.trim().toLowerCase();
    return DATASETS.regs.documents
      .filter((doc) => {
        if (regFilter === 'verified' && !isVerifiedDoc(doc.verification)) return false;
        if (regFilter === 'indexed' && isVerifiedDoc(doc.verification)) return false;
        if (!q) return true;
        return (
          (doc.title_en || '').toLowerCase().includes(q) ||
          (doc.title_ar || '').toLowerCase().includes(q) ||
          (doc.topic_tags || '').toLowerCase().includes(q) ||
          String(doc.year || '').includes(q)
        );
      })
      .slice(0, 24);
  }, [regQuery, regFilter]);

  return (
    <>
      <section className="tl-hero">
        <div className="tl-container">
          <div className="tl-hero-grid">
            <div className="tl-hero-copy">
              <h1>
                {isAr
                  ? 'بيانات التمويل المناخي لمنطقة الشرق الأوسط'
                  : 'Primary-Source MENA Climate Data Infrastructure'}
              </h1>
              <p className="tl-hero-lead">
                {isAr
                  ? 'معاملات CBAM الأوروبية، ومعاملات شبكة الكهرباء المصرية، وسجل اللوائح التنظيمية.'
                  : 'Verified EU CBAM defaults, grid factors, and regulatory registers.'}
              </p>
              <div className="tl-actions">
                <a className="tl-btn tl-btn-primary" href="#workbench">
                  {isAr ? 'افتح منصة الحساب' : 'Open Quant Workbench'}
                </a>
                <a className="tl-btn tl-btn-secondary" href={ROUTES.docs}>
                  {isAr ? 'توثيق الواجهة البرمجية' : 'Explore Edge API'}
                </a>
              </div>
              <div className="tl-grid-3" style={{ marginBlockStart: 'var(--space-2)' }}>
                <div className="tl-stat-card">
                  <span className="tl-stat-label">
                    {isAr ? 'أكواد CBAM' : 'EU CBAM CN Codes'}
                  </span>
                  <span className="tl-stat-num">260</span>
                  <span className="tl-stat-sub">
                    {isAr ? '61 معاملاً خاصاً بمصر' : '61 Egypt-specific defaults'}
                  </span>
                </div>
                <div className="tl-stat-card">
                  <span className="tl-stat-label">
                    {isAr ? 'معامل الشبكة الرسمي' : 'EEHC 2024/25 Baseline'}
                  </span>
                  <span className="tl-stat-num tl-stat-num--amber">380.86</span>
                  <span className="tl-stat-sub">gCO2/kWh (17 series)</span>
                </div>
                <div className="tl-stat-card">
                  <span className="tl-stat-label">
                    {isAr ? 'لوائح الكهرباء' : 'EgyptERA PDFs'}
                  </span>
                  <span className="tl-stat-num tl-stat-num--emerald">149</span>
                  <span className="tl-stat-sub">
                    {verifiedCount} verified, {149 - verifiedCount} indexed
                  </span>
                </div>
              </div>
            </div>

            <div className="tl-hero-visual">
              <CbamTerrainFigure
                activeSector={SECTOR_TO_HAIRLINE[sector] || 'steel'}
                intensity={currentCode.total || 2.6}
                onSelectSector={handleHairlineSelect}
              />
              <div className="tl-hero-caption">
                <span>
                  {isAr
                    ? 'حرك المؤشر فوق الأعمدة أو اختر قطاعاً أدناه'
                    : 'Interactive isometric intensity profile synced to the workbench'}
                </span>
                <span className="mono">
                  CN {currentCode.cn_code} ({currentCode.total} tCO2e/t)
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="workbench" className="tl-section">
        <div className="tl-container">
          <div className="tl-section-head">
            <div>
              <h2>{isAr ? 'منصة التحليل الكمي المباشر' : 'Live Quant Workbench'}</h2>
              <p>
                {isAr
                  ? 'حساب فوري لالتزامات CBAM ومقارنة معاملات الشبكة والبحث في سجل جهاز تنظيم الكهرباء محلياً في المتصفح.'
                  : 'Run local browser calculations across compiled EU CBAM tables, Egypt grid series, and 149 EgyptERA circulars.'}
              </p>
            </div>
            <div className="tl-actions tl-no-print">
              <button type="button" className="tl-btn tl-btn-ghost" onClick={copyDeepLink}>
                {copiedLink ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                <span>{copiedLink ? (isAr ? 'تم النسخ' : 'Link Copied') : isAr ? 'نسخ الرابط' : 'Share Deep Link'}</span>
              </button>
              <button type="button" className="tl-btn tl-btn-ghost" onClick={exportAuditJson}>
                <Download size={16} aria-hidden="true" />
                <span>{isAr ? 'تصدير JSON' : 'Export JSON'}</span>
              </button>
              <button
                type="button"
                className="tl-btn tl-btn-ghost"
                onClick={() => typeof window !== 'undefined' && window.print()}
              >
                <Printer size={16} aria-hidden="true" />
                <span>{isAr ? 'طباعة التقرير' : 'Print Audit Sheet'}</span>
              </button>
            </div>
          </div>

          <div className="tl-tabs" role="tablist" aria-label="Quant Workbench Views">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'cbam'}
              className="tl-tab"
              onClick={() => setActiveTab('cbam')}
            >
              {isAr ? 'حاسبة CBAM الأوروبية' : 'EU CBAM Liability'}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'grid'}
              className="tl-tab"
              onClick={() => setActiveTab('grid')}
            >
              {isAr ? 'معاملات الشبكة المصرية' : 'Egypt Grid Reconciler'}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'regs'}
              className="tl-tab"
              onClick={() => setActiveTab('regs')}
            >
              {isAr ? 'سجل لوائح الكهرباء (149)' : 'EgyptERA Register (149)'}
            </button>
          </div>

          {activeTab === 'cbam' && (
            <div className="tl-card">
              <div className="tl-grid-4" style={{ marginBlockEnd: 'var(--space-6)' }}>
                <div className="tl-field">
                  <label className="tl-label" htmlFor="wb-sector">
                    {isAr ? 'القطاع' : 'CBAM Sector'}
                  </label>
                  <select
                    id="wb-sector"
                    className="tl-select"
                    value={sector}
                    onChange={(e) => handleSectorChange(e.target.value)}
                  >
                    {DATASETS.cbam.counts.sectors.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="tl-field">
                  <label className="tl-label" htmlFor="wb-cn">
                    {isAr ? 'الكود الجمركي (CN)' : 'Combined Nomenclature (CN)'}
                  </label>
                  <select
                    id="wb-cn"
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
                  <label className="tl-label" htmlFor="wb-year">
                    {isAr ? 'سنة الامتثال' : 'Compliance Year'}
                  </label>
                  <select
                    id="wb-year"
                    className="tl-select"
                    value={year}
                    onChange={(e) => setYear(Number(e.target.value))}
                  >
                    {Object.keys(CBAM_PHASE_IN).map((y) => (
                      <option key={y} value={y}>
                        {y} ({Math.round(CBAM_PHASE_IN[y] * 1000) / 10}% phase-in)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="tl-field">
                  <label className="tl-label" htmlFor="wb-tonnes">
                    {isAr ? 'الكمية المصدرة (طن)' : 'Export Volume (tonnes)'}
                  </label>
                  <input
                    id="wb-tonnes"
                    className="tl-input mono"
                    type="number"
                    min="1"
                    step="100"
                    value={tonnes}
                    onChange={(e) => setTonnes(Math.max(1, Number(e.target.value) || 0))}
                  />
                </div>
              </div>

              <div className="tl-grid-4" style={{ marginBlockEnd: 'var(--space-6)' }}>
                <div className="tl-kpi-cell">
                  <span className="tl-stat-label">
                    {isAr ? 'الالتزام المقدر باليورو' : 'Estimated CBAM Cost'}
                  </span>
                  <span className="tl-stat-num tl-stat-num--amber">
                    EUR {Math.round(calc.liabilityEur).toLocaleString('en-GB')}
                  </span>
                  <span className="tl-stat-sub">
                    At EUR {etsEur}/tCO2e EU ETS price
                  </span>
                </div>

                <div className="tl-kpi-cell">
                  <span className="tl-stat-label">
                    {isAr ? 'الانبعاثات الخاضعة للرسوم' : 'Chargeable Emissions'}
                  </span>
                  <span className="tl-stat-num">
                    {Math.round(calc.chargeableEmissions).toLocaleString('en-GB')} tCO2e
                  </span>
                  <span className="tl-stat-sub">
                    {(calc.phaseIn * 100).toFixed(1)}% phase-in applied
                  </span>
                </div>

                <div className="tl-kpi-cell">
                  <span className="tl-stat-label">
                    {isAr ? 'المعامل الفعلي بعد الإضافة' : 'Effective Intensity'}
                  </span>
                  <span className="tl-stat-num">
                    {calc.effectiveIntensity.toFixed(3)} tCO2e/t
                  </span>
                  <span className="tl-stat-sub">
                    Base {currentCode.total} + {Math.round(calc.markup * 100)}% mark-up
                  </span>
                </div>

                <div className="tl-kpi-cell">
                  <span className="tl-stat-label">
                    {isAr ? 'الجدول المرجعي' : 'Commission Source Table'}
                  </span>
                  <span className="tl-stat-num tl-stat-num--emerald">
                    {currentCode.egypt_specific ? 'Egypt' : 'Global Fallback'}
                  </span>
                  <span className="tl-stat-sub">{currentCode.category}</span>
                </div>
              </div>

              <div className="tl-grid-2">
                <div>
                  <span className="tl-label">{isAr ? 'وصف البند الجمركي' : 'CN Description'}</span>
                  <p style={{ marginBlockStart: 'var(--space-2)', marginBlockEnd: 0 }}>
                    {currentCode.description}
                  </p>
                </div>
                <div className="tl-field">
                  <label className="tl-label" htmlFor="wb-ets">
                    {isAr ? 'سعر الكربون الأوروبي (يورو/طن)' : 'EU ETS Price Assumption (EUR/tCO2e)'}
                  </label>
                  <input
                    id="wb-ets"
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
          )}

          {activeTab === 'grid' && (
            <div className="tl-card">
              <div className="tl-grid-2" style={{ marginBlockEnd: 'var(--space-6)', alignItems: 'end' }}>
                <div className="tl-field">
                  <label className="tl-label" htmlFor="grid-mwh">
                    {isAr ? 'استهلاك الكهرباء السنوي (ميجاوات ساعة)' : 'Annual Electricity Consumption (MWh)'}
                  </label>
                  <input
                    id="grid-mwh"
                    className="tl-input mono"
                    type="number"
                    min="1"
                    step="500"
                    value={gridMwh}
                    onChange={(e) => setGridMwh(Math.max(1, Number(e.target.value) || 0))}
                  />
                </div>
                <div className="tl-kpi-cell">
                  <span className="tl-stat-label">
                    {isAr ? 'الفارق بين EEHC وEmber' : 'EEHC 2024/25 vs Ember 2025 Spread'}
                  </span>
                  <span className="tl-stat-num tl-stat-num--amber">+47.9%</span>
                  <span className="tl-stat-sub">
                    380.86 gCO2/kWh official vs 563.23 gCO2e/kWh lifecycle
                  </span>
                </div>
              </div>

              <div className="tl-table-wrap">
                <table className="tl-table">
                  <thead>
                    <tr>
                      <th>Series</th>
                      <th>Period</th>
                      <th>Boundary</th>
                      <th>gCO2/kWh</th>
                      <th>Scope 2 (tCO2)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {DATASETS.grid.series.map((row) => (
                      <tr key={row.series_id}>
                        <td>
                          <strong>{row.source}</strong>
                          <div style={{ fontSize: '0.75rem', color: 'var(--subtle)' }}>
                            {row.notes}
                          </div>
                        </td>
                        <td className="mono">{row.period}</td>
                        <td>{row.boundary}</td>
                        <td className="mono">{row.g_per_kwh.toFixed(2)}</td>
                        <td className="mono">
                          {Math.round(row.t_per_mwh * gridMwh).toLocaleString('en-GB')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'regs' && (
            <div className="tl-card">
              <div className="tl-grid-2" style={{ marginBlockEnd: 'var(--space-5)' }}>
                <div className="tl-field">
                  <label className="tl-label" htmlFor="reg-search">
                    {isAr ? 'بحث في 149 وثيقة رسمية' : 'Search 149 Official EgyptERA PDFs'}
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      id="reg-search"
                      className="tl-input"
                      type="search"
                      placeholder={
                        isAr
                          ? 'صافي القياس، P2P، بطاريات، 2026...'
                          : 'net metering, P2P, battery storage, wheeling, 2026...'
                      }
                      value={regQuery}
                      onChange={(e) => setRegQuery(e.target.value)}
                    />
                  </div>
                </div>
                <div className="tl-field">
                  <label className="tl-label" htmlFor="reg-status">
                    {isAr ? 'مستوى التحقق' : 'Verification Status'}
                  </label>
                  <select
                    id="reg-status"
                    className="tl-select"
                    value={regFilter}
                    onChange={(e) => setRegFilter(e.target.value)}
                  >
                    <option value="all">All 149 PDFs</option>
                    <option value="verified">Verified OCR / Image Read ({verifiedCount})</option>
                    <option value="indexed">Indexed Catalogue Only ({149 - verifiedCount})</option>
                  </select>
                </div>
              </div>

              <div className="tl-table-wrap">
                <table className="tl-table">
                  <thead>
                    <tr>
                      <th>Status</th>
                      <th>Year</th>
                      <th>Document Title</th>
                      <th>Source PDF</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRegs.map((doc) => {
                      const verified = isVerifiedDoc(doc.verification);
                      return (
                        <tr key={doc.id}>
                          <td>
                            <span
                              className={
                                verified ? 'tl-pill tl-pill-emerald' : 'tl-pill tl-pill-amber'
                              }
                            >
                              {verified ? 'Verified' : 'Indexed'}
                            </span>
                          </td>
                          <td className="mono">{doc.year || 'N/A'}</td>
                          <td>
                            <div style={{ fontWeight: 600, color: 'var(--ink)' }}>
                              {doc.title_en || doc.title_ar}
                            </div>
                            {doc.title_en && doc.title_ar && (
                              <div
                                dir="rtl"
                                style={{
                                  fontSize: '0.8125rem',
                                  color: 'var(--muted)',
                                  marginBlockStart: 'var(--space-1)',
                                }}
                              >
                                {doc.title_ar}
                              </div>
                            )}
                          </td>
                          <td>
                            <a
                              href={doc.source_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="tl-icon-btn"
                            >
                              <span>PDF</span>
                              <ExternalLink size={14} aria-hidden="true" />
                            </a>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p style={{ marginBlockStart: 'var(--space-3)', marginBlockEnd: 0, fontSize: '0.8125rem' }}>
                Showing {filteredRegs.length} records. Use Ctrl+K or{' '}
                <a href={ROUTES.docs}>GET /api/v1/regulations</a> to query the complete 149-document register.
              </p>
            </div>
          )}
        </div>
      </section>

      <section className="tl-section-tight">
        <div className="tl-container">
          <div className="tl-section-head">
            <div>
              <h2>{isAr ? 'مراكز البيانات القطاعية' : 'Sector Intelligence Hubs'}</h2>
              <p>
                {isAr
                  ? 'صفحات مرجعية مخصصة لكل قطاع تصديري مصري خاضع لآلية CBAM الأوروبية.'
                  : 'Dedicated primary-source CN tables, EU ETS schedules, and calculators for Egypt export sectors.'}
              </p>
            </div>
          </div>
          <div className="tl-grid-3">
            {SECTOR_HUBS.map((hub) => (
              <a key={hub.href} href={hub.href} className="tl-sector-card">
                <div>
                  <span className="tl-pill tl-pill-amber">{hub.stat}</span>
                  <h3 style={{ marginBlockStart: 'var(--space-3)' }}>
                    {isAr ? hub.titleAr : hub.titleEn}
                  </h3>
                  <p style={{ marginBlockStart: 'var(--space-2)', marginBlockEnd: 0 }}>
                    {isAr ? hub.descAr : hub.descEn}
                  </p>
                </div>
                <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--amber)' }}>
                  {isAr ? 'عرض الجداول والحاسبة' : 'Open sector benchmark'}
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section id="pricing" className="tl-section">
        <div className="tl-container">
          <div className="tl-section-head">
            <div>
              <h2>{isAr ? 'التراخيص والوصول التجاري' : 'Open-Core & Commercial Licensing'}</h2>
              <p>
                {isAr
                  ? 'البيانات المفتوحة مجانية بموجب CC BY 4.0، والتراخيص التجارية للشركات والمؤسسات المالية.'
                  : 'Transparent open-core access for researchers and annual USD commercial licences for institutional workflows.'}
              </p>
            </div>
          </div>

          <div className="tl-grid-3">
            <div className="tl-pricing-card">
              <div>
                <h3>Open-Core</h3>
                <div className="tl-stat-num" style={{ marginBlock: 'var(--space-3)' }}>
                  USD 0
                </div>
                <ul className="tl-list">
                  <li>
                    <Check size={16} aria-hidden="true" />
                    <span>All 3 compiled JSON snapshots under CC BY 4.0</span>
                  </li>
                  <li>
                    <Check size={16} aria-hidden="true" />
                    <span>Full browser Quant Workbench and audit print sheet</span>
                  </li>
                  <li>
                    <Check size={16} aria-hidden="true" />
                    <span>Public read-only Edge API tier with attribution</span>
                  </li>
                </ul>
              </div>
              <a className="tl-btn tl-btn-secondary" href={ROUTES.datasets}>
                Download Datasets
              </a>
            </div>

            <div className="tl-pricing-card tl-pricing-card--featured">
              <div>
                <h3>Pro Data &amp; API</h3>
                <div
                  className="tl-stat-num tl-stat-num--amber"
                  style={{ marginBlock: 'var(--space-3)' }}
                >
                  Annual USD
                </div>
                <ul className="tl-list">
                  <li>
                    <Check size={16} aria-hidden="true" />
                    <span>Internal commercial licence for banks, DFIs, and exporters</span>
                  </li>
                  <li>
                    <Check size={16} aria-hidden="true" />
                    <span>Higher Cloudflare Edge API quotas and API key issuance</span>
                  </li>
                  <li>
                    <Check size={16} aria-hidden="true" />
                    <span>Scheduled regulatory and EU CBAM table refresh notices</span>
                  </li>
                </ul>
              </div>
              <a className="tl-btn tl-btn-primary" href={ROUTES.contact}>
                Request Pro Licence
              </a>
            </div>

            <div className="tl-pricing-card">
              <div>
                <h3>Enterprise Redistribution</h3>
                <div className="tl-stat-num" style={{ marginBlock: 'var(--space-3)' }}>
                  Custom SOW
                </div>
                <ul className="tl-list">
                  <li>
                    <Check size={16} aria-hidden="true" />
                    <span>Third-party SaaS embedding and white-label rights</span>
                  </li>
                  <li>
                    <Check size={16} aria-hidden="true" />
                    <span>Custom GCC and Levant grid or CBAM country modules</span>
                  </li>
                  <li>
                    <Check size={16} aria-hidden="true" />
                    <span>Direct engineering SLA and Stripe or wire invoicing</span>
                  </li>
                </ul>
              </div>
              <a className="tl-btn tl-btn-secondary" href={ROUTES.contact}>
                Contact Licensing Desk
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
