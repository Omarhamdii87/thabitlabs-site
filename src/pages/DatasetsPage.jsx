import { enquiryUrl } from '../components/DataAccess.jsx';
import React, { useEffect, useState } from 'react';
import { CheckCircle2, Download, ShieldCheck } from 'lucide-react';
import {
  AstryxBreadcrumbs,
  AstryxButton,
} from '../components/AstryxPrimitives.jsx';
import { GridStackFigure } from '../components/hairline/index.js';
import { ROUTES, localizeRoute, useApp } from '../context/AppContext.jsx';
import { getCopy } from '../data/i18n.js';
import { DATASETS } from '../data/seoRoutes.js';

const CATALOGUE_META = [
  {
    key: 'cbam_egypt_2026',
    area: 'cbam',
    titleEn: 'EU CBAM Egypt Defaults 2026',
    titleAr: 'معاملات CBAM الأوروبية لمصر 2026',
    summaryEn:
      '260 EU CBAM CN codes across Aluminium, Cement, Fertilisers, Hydrogen, and Iron and steel, including 61 Egypt-specific default emission intensities and 2026-2034 mark-up schedules.',
    summaryAr:
      '260 كوداً جمركياً تشمل 61 معاملاً خاصاً بمصر عبر قطاعات الألمنيوم والأسمنت والأسمدة والهيدروجين والحديد والصلب.',
    sources: 'European Commission CBAM default tables, Eurostat Comext',
  },
  {
    key: 'egypt_grid_factors',
    area: 'grid',
    titleEn: 'Egypt Reconciled Grid Emission Factors',
    titleAr: 'السلسلة الموحدة لمعاملات الشبكة المصرية',
    summaryEn:
      '17 reconciled electricity grid emission factor series comparing EEHC Annual Report 2024/25 official baseline (380.86 gCO2/kWh), 56-plant Scope 1 totals, UNFCCC IFI margins, and Ember lifecycle series.',
    summaryAr:
      '17 سلسلة موحدة تقارن بين التقرير الرسمي للشركة القابضة (380.86 جم/ك.و.س) ومعاملات IFI وEmber.',
    sources: 'EEHC Annual Report 2024/25, UNFCCC IFI v2.0, Ember yearly electricity data (1 Dec 2026)',
  },
  {
    key: 'egypt_electricity_regulations',
    area: 'regs',
    titleEn: 'EgyptERA Electricity Regulation Register',
    titleAr: 'سجل لوائح جهاز تنظيم مرفق الكهرباء المصري',
    summaryEn:
      '149 indexed official EgyptERA PDF circulars, model contracts, net metering rules, P2P wheeling frameworks, and battery storage licensing conditions with direct source links.',
    summaryAr:
      '149 كتاباً دورياً وعقداً نموذجياً ولائحة رسمية من جهاز تنظيم مرفق الكهرباء مع روابط PDF المباشرة.',
    sources: 'EgyptERA (egyptera.org) official Arabic PDF repository',
  },
];

export default function DatasetsPage() {
  const { lang } = useApp();
  const isAr = lang === 'ar';
  const t = getCopy(lang).datasets;

  const [manifest, setManifest] = useState(DATASETS.manifest);
  const [liveDate, setLiveDate] = useState(null);
  const [activeSeries, setActiveSeries] = useState('eehc');

  useEffect(() => {
    let active = true;
    fetch('/data/manifest.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && data.datasets) {
          setManifest(data);
          setLiveDate(data.built_at);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <section className="tl-page-head">
        <div className="tl-container">
          <div style={{ marginBlockEnd: 'var(--space-4)' }}>
            <AstryxBreadcrumbs
              label={isAr ? 'مسار التنقل' : 'Breadcrumb'}
              items={[
                { label: isAr ? 'المنصة' : 'Platform', href: localizeRoute(ROUTES.home, lang) },
                { label: isAr ? 'البيانات' : 'Datasets', current: true },
              ]}
            />
          </div>

          <div className="tl-hero-grid">
            <div className="tl-hero-copy">
              <h1>{t.h1}</h1>
              <p className="tl-editorial-lead">{t.lead}</p>
              <nav className="tl-chapters" aria-label={isAr ? 'ملفات البيانات' : 'Dataset downloads'}>
                <a href="#cbam_egypt_2026">{isAr ? 'بنود الكربون' : 'CBAM codes'}</a>
                <a href="#egypt_grid_factors">{isAr ? 'معاملات الشبكة' : 'Grid factors'}</a>
                <a href="#egypt_electricity_regulations">{isAr ? 'لوائح الكهرباء' : 'Power regulations'}</a>
              </nav>
              <div className="tl-actions">
                <a className="tl-btn tl-btn-primary" href="/data/manifest.json" download>
                  <Download size={16} aria-hidden="true" />
                  <span>{t.ctaManifest}</span>
                </a>
                <AstryxButton
                  variant="secondary"
                  href={localizeRoute(ROUTES.sectorGrid, lang)}
                  label={t.ctaGrid}
                />
              </div>
              <div>
                <span className="tl-pill tl-pill-emerald">
                  <ShieldCheck size={14} aria-hidden="true" />
                  <span>{isAr ? 'تاريخ إعداد الملفات' : 'Files compiled'} <bdi dir="ltr">{(liveDate || manifest.built_at).slice(0, 10)}</bdi></span>
                </span>
              </div>
            </div>

            <div className="tl-hero-visual">
              <GridStackFigure
                lang={lang}
                activeSeries={activeSeries}
                onSelectSeries={setActiveSeries}
              />
              <div className="tl-hero-caption">
                <span>{t.caption}</span>
                <span className="mono">
                  {t.activePrefix} <bdi dir="ltr">{activeSeries}</bdi>
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="tl-section">
        <div className="tl-container">
          <div style={{ display: 'grid', gap: 'var(--space-6)' }}>
            {CATALOGUE_META.map((item) => {
              const entry = manifest.datasets[item.key];
              return (
                <article id={item.key} key={item.key} className="tl-card">
                  <div className="tl-section-head" style={{ marginBlockEnd: 'var(--space-4)' }}>
                    <div>
                      <h2>{isAr ? item.titleAr : item.titleEn}</h2>
                      <p>{isAr ? item.summaryAr : item.summaryEn}</p>
                    </div>
                    <div className="tl-actions">
                      <a
                        className="tl-btn tl-btn-primary"
                        href={entry.static_url}
                        download
                      >
                        <Download size={16} aria-hidden="true" />
                        <span>
                          <bdi dir="ltr">JSON ({(entry.bytes / 1024).toFixed(1)} KB)</bdi>
                        </span>
                      </a>
                      <a
                        className="tl-btn tl-btn-secondary"
                        href={localizeRoute(ROUTES.docs, lang) + '?endpoint=' + encodeURIComponent(entry.api_endpoint) + '#builder'}
                      >
                        <bdi dir="ltr">API: {entry.api_endpoint}</bdi>
                      </a>
                    </div>
                  </div>

                  <div className="tl-grid-4">
                    <div className="tl-kpi-cell">
                      <span className="tl-stat-label">{t.recordsLabel}</span>
                      <span className="tl-stat-num">
                        <bdi dir="ltr">{entry.records}</bdi>
                      </span>
                      <span className="tl-stat-sub">{t.recordsSub}</span>
                    </div>
                    <div className="tl-kpi-cell">
                      <span className="tl-stat-label">{t.licenceLabel}</span>
                      <span className="tl-stat-num tl-stat-num--emerald">
                        <bdi dir="ltr">CC BY 4.0</bdi>
                      </span>
                      <span className="tl-stat-sub">{t.licenceSub}</span>
                    </div>
                    <div className="tl-kpi-cell" style={{ gridColumn: 'span 2' }}>
                      <span className="tl-stat-label">{t.checksumLabel}</span>
                      <span
                        className="mono"
                        style={{
                          fontSize: '0.8125rem',
                          wordBreak: 'break-all',
                          color: 'var(--ink)',
                        }}
                      >
                        <bdi dir="ltr">{entry.sha256}</bdi>
                      </span>
                      <span className="tl-stat-sub">
                        <CheckCircle2
                          size={12}
                          style={{ display: 'inline', verticalAlign: 'middle' }}
                          aria-hidden="true"
                        />{' '}
                        {t.sourcesPrefix} {item.sources}
                      </span>
                    </div>
                  </div>
                  {item.area === 'cbam' && (
                    <nav className="tl-chapters" aria-label={isAr ? 'حاسبات تكلفة الكربون حسب القطاع' : 'CBAM calculators by sector'}>
                      <strong style={{ alignSelf: 'center' }}>{isAr ? 'احسب تكلفة الكربون' : 'Estimate CBAM costs'}</strong>
                      <a href={localizeRoute(ROUTES.sectorSteel, lang)}>{isAr ? 'الحديد والصلب' : 'Iron and steel'}</a>
                      <a href={localizeRoute(ROUTES.sectorCement, lang)}>{isAr ? 'الأسمنت' : 'Cement'}</a>
                      <a href={localizeRoute(ROUTES.sectorAluminium, lang)}>{isAr ? 'الألمنيوم' : 'Aluminium'}</a>
                      <a href={localizeRoute(ROUTES.sectorFertilisers, lang)}>{isAr ? 'الأسمدة' : 'Fertilisers'}</a>
                    </nav>
                  )}
                  <div className="tl-file-links">
                    <a href={localizeRoute(ROUTES.home, lang) + '?tool=' + item.area + '#workbench'}>
                      {item.area === 'cbam' ? (isAr ? 'احسب تكلفة شحنة' : 'Estimate a shipment') : item.area === 'grid' ? (isAr ? 'قارن المعاملات' : 'Compare factors') : (isAr ? 'ابحث في اللوائح' : 'Search regulations')}
                    </a>
                    <a href={enquiryUrl(lang, 'open', item.area)}>{isAr ? 'استفسر عن توثيق المصدر' : 'Ask about attribution'}</a>
                    <a href={enquiryUrl(lang, 'pro', item.area)}>{isAr ? 'استفسر عن التحديثات' : 'Ask about updates'}</a>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
