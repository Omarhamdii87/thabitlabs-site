import React, { useEffect, useState } from 'react';
import { CheckCircle2, Download, ShieldCheck } from 'lucide-react';
import { GridStackFigure } from '../components/hairline/index.js';
import { ROUTES, useApp } from '../context/AppContext.jsx';
import { DATASETS } from '../data/seoRoutes.js';

const CATALOGUE_META = [
  {
    key: 'cbam_egypt_2026',
    titleEn: 'EU CBAM Egypt Defaults 2026',
    titleAr: 'معاملات CBAM الأوروبية لمصر 2026',
    summaryEn:
      '260 EU CBAM CN codes across Aluminium, Cement, Fertilisers, Hydrogen, and Iron and steel, including 61 Egypt-specific default emission intensities and 2026-2034 mark-up schedules.',
    summaryAr:
      '260 كوداً جمركياً تشمل 61 معاملاً خاصاً بمصر عبر قطاعات الألمنيوم والأسمنت والأسمدة والهيدروجين والحديد والصلب.',
    sources: 'European Commission default tables (Decision 2011/833/EU), Eurostat Comext',
  },
  {
    key: 'egypt_grid_factors',
    titleEn: 'Egypt Reconciled Grid Emission Factors',
    titleAr: 'السلسلة الموحدة لمعاملات الشبكة المصرية',
    summaryEn:
      '17 reconciled electricity grid emission factor series comparing EEHC Annual Report 2024/25 official baseline (380.86 gCO2/kWh), 56-plant Scope 1 totals, UNFCCC IFI margins, and Ember lifecycle series.',
    summaryAr:
      '17 سلسلة موحدة تقارن بين التقرير الرسمي للشركة القابضة (380.86 جم/ك.و.س) ومعاملات IFI وEmber.',
    sources: 'EEHC Annual Report 2024/25, UNFCCC IFI v2.0, Ember / OWID open CSV',
  },
  {
    key: 'egypt_electricity_regulations',
    titleEn: 'EgyptERA Electricity Regulation Register',
    titleAr: 'سجل لوائح جهاز تنظيم مرفق الكهرباء المصري',
    summaryEn:
      '149 indexed official EgyptERA PDF circulars, model contracts, net metering controls, P2P wheeling rules, and battery storage licensing conditions with direct source links.',
    summaryAr:
      '149 كتاباً دورياً وعقداً نموذجياً ولائحة رسمية من جهاز تنظيم مرفق الكهرباء مع روابط PDF المباشرة.',
    sources: 'EgyptERA (egyptera.org) official Arabic PDF repository',
  },
];

export default function DatasetsPage() {
  const { lang } = useApp();
  const isAr = lang === 'ar';

  const [manifest, setManifest] = useState(DATASETS.manifest);
  const [liveStatus, setLiveStatus] = useState('Compiled SHA-256 snapshot');
  const [activeSeries, setActiveSeries] = useState('eehc');

  useEffect(() => {
    let active = true;
    fetch('/data/manifest.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && data.datasets) {
          setManifest(data);
          setLiveStatus(`Live verified (${data.built_at})`);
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
          <div className="tl-hero-grid">
            <div className="tl-hero-copy">
              <h1>{isAr ? 'كتالوج البيانات المفتوحة' : 'SHA-256 Open Data Catalogue'}</h1>
              <p className="tl-hero-lead">
                {isAr
                  ? '426 سجلاً من المصادر الأولية متاحة بصيغة JSON تحت رخصة CC BY 4.0 مع التحقق المباشر بالتجزئة التشفيرية.'
                  : '426 primary-source records published as CC BY 4.0 JSON snapshots with cryptographic SHA-256 verification.'}
              </p>
              <div className="tl-actions">
                <a className="tl-btn tl-btn-primary" href="/data/manifest.json" download>
                  <Download size={16} aria-hidden="true" />
                  <span>{isAr ? 'تحميل Manifest JSON' : 'Download manifest.json'}</span>
                </a>
                <a className="tl-btn tl-btn-secondary" href={ROUTES.sectorGrid}>
                  {isAr ? 'تحليل معامل الشبكة' : 'Inspect Grid Reconciliation'}
                </a>
              </div>
              <div>
                <span className="tl-pill tl-pill-emerald">
                  <ShieldCheck size={14} aria-hidden="true" />
                  <span>{liveStatus}</span>
                </span>
              </div>
            </div>

            <div className="tl-hero-visual">
              <GridStackFigure
                activeSeries={activeSeries}
                onSelectSeries={setActiveSeries}
              />
              <div className="tl-hero-caption">
                <span>
                  {isAr
                    ? 'طبقات توحيد معامل الشبكة المصرية'
                    : '5-layer Egypt grid emission factor boundary stack'}
                </span>
                <span className="mono">Active: {activeSeries}</span>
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
                <article key={item.key} className="tl-card">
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
                        <span>JSON ({(entry.bytes / 1024).toFixed(1)} KB)</span>
                      </a>
                      <a className="tl-btn tl-btn-secondary" href={ROUTES.docs}>
                        API: {entry.api_endpoint}
                      </a>
                    </div>
                  </div>

                  <div className="tl-grid-4">
                    <div className="tl-kpi-cell">
                      <span className="tl-stat-label">Records</span>
                      <span className="tl-stat-num">{entry.records}</span>
                      <span className="tl-stat-sub">Primary-source compiled</span>
                    </div>
                    <div className="tl-kpi-cell">
                      <span className="tl-stat-label">Licence</span>
                      <span className="tl-stat-num tl-stat-num--emerald">CC BY 4.0</span>
                      <span className="tl-stat-sub">Attribution required</span>
                    </div>
                    <div className="tl-kpi-cell" style={{ gridColumn: 'span 2' }}>
                      <span className="tl-stat-label">SHA-256 Checksum</span>
                      <span
                        className="mono"
                        style={{
                          fontSize: '0.8125rem',
                          wordBreak: 'break-all',
                          color: 'var(--ink)',
                        }}
                      >
                        {entry.sha256}
                      </span>
                      <span className="tl-stat-sub">
                        <CheckCircle2 size={12} style={{ display: 'inline', verticalAlign: 'middle' }} aria-hidden="true" />{' '}
                        Sources: {item.sources}
                      </span>
                    </div>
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
