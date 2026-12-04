import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { ROUTES, useApp } from '../context/AppContext.jsx';

const DURATION = 60;

const CHAPTERS = [
  {
    id: 0,
    start: 0,
    img: '/hero-visual.webp',
    metric: '+47.9% Grid Factor Spread',
    labelEn: '01 Data Desert',
    labelAr: '01 فجوة البيانات',
    titleEn: 'MENA climate finance suffers from conflicting secondary proxies.',
    titleAr: 'يعاني التمويل المناخي في المنطقة من تضارب البيانات الثانوية.',
    subEn:
      'Official EEHC reports 380.86 gCO2/kWh while global lifecycle models cite 563.23 gCO2e/kWh.',
    subAr:
      'يبلغ معامل الشبكة الرسمي 380.86 جم/ك.و.س بينما تعتمد قواعد البيانات العالمية 563.23 جم/ك.و.س.',
  },
  {
    id: 1,
    start: 15,
    img: '/bento-grid.webp',
    metric: '380.86 gCO2/kWh | 260 CN Codes',
    labelEn: '02 Primary Source',
    labelAr: '02 المصادر الأولية',
    titleEn: 'Every figure traces directly to official national and EU registers.',
    titleAr: 'كل رقم موثق ومربوط مباشرة بالتقارير الوطنية وجداول المفوضية الأوروبية.',
    subEn:
      'We reconcile EEHC thermal plant totals, UNFCCC IFI margins, and Commission CBAM tables with SHA-256 checksums.',
    subAr:
      'نوحد تقارير محطات التوليد وجداول CBAM الأوروبية مع توثيق التجزئة التشفيرية SHA-256.',
  },
  {
    id: 2,
    start: 30,
    img: '/bento-industry.webp',
    metric: '2026-2034 CBAM | 149 PDFs',
    labelEn: '03 Industrial Scale',
    labelAr: '03 النطاق الصناعي',
    titleEn: 'Built for steel, cement, aluminium, and fertiliser export compliance.',
    titleAr: 'مصممة لقطاعات الصلب والأسمنت والألمنيوم والأسمدة المصدرة لأوروبا.',
    subEn:
      'Model escalating CBAM mark-ups and search 149 indexed EgyptERA net metering and P2P wheeling circulars.',
    subAr:
      'حساب التزامات CBAM التصاعدية والبحث في 149 كتاباً دورياً ولائحة من جهاز تنظيم الكهرباء.',
  },
  {
    id: 3,
    start: 45,
    img: '/hero-visual.webp',
    metric: 'Edge REST API v1.0 | CC BY 4.0',
    labelEn: '04 Open Core Edge',
    labelAr: '04 واجهة برمجية عالمية',
    titleEn: 'Sub-20ms Cloudflare Edge delivery with transparent open-core licensing.',
    titleAr: 'توصيل بيانات فوري عبر شبكة Cloudflare مع ترخيص مفتوح وشفاف.',
    subEn:
      'Start free with CC BY 4.0 JSON snapshots or upgrade to an annual commercial API licence.',
    subAr:
      'ابدأ مجاناً بالبيانات المفتوحة أو احصل على ترخيص تجاري سنوي للواجهة البرمجية.',
  },
];

function formatTime(sec) {
  const s = Math.max(0, Math.min(DURATION, Math.floor(sec)));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export default function AboutPage() {
  const { lang } = useApp();
  const isAr = lang === 'ar';

  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const lastFrameRef = useRef(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) {
      setPlaying(true);
    }
  }, []);

  useEffect(() => {
    if (!playing || typeof window === 'undefined') return undefined;
    let rafId = 0;
    lastFrameRef.current = performance.now();

    const tick = (now) => {
      const dt = Math.max(0, Math.min(0.1, (now - lastFrameRef.current) / 1000));
      lastFrameRef.current = now;
      setElapsed((prev) => {
        const next = prev + dt;
        return next >= DURATION ? 0 : next;
      });
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [playing]);

  const activeIndex = Math.max(0, Math.min(CHAPTERS.length - 1, Math.floor(elapsed / 15)));
  const chapter = CHAPTERS[activeIndex] || CHAPTERS[0];
  const progress = Math.max(0, Math.min(1, elapsed / DURATION));

  const handleScrub = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const raw = (e.clientX - rect.left) / rect.width;
    const ratio = isAr ? 1 - raw : raw;
    setElapsed(Math.max(0, Math.min(DURATION, ratio * DURATION)));
  };

  return (
    <>
      <section className="tl-page-head">
        <div className="tl-container">
          <h1>{isAr ? 'عن ثابت لابز' : 'About Thabit Labs'}</h1>
          <p>
            {isAr
              ? 'بنية تحتية رقمية مستقلة لبيانات التمويل المناخي والامتثال الصناعي في منطقة الشرق الأوسط وشمال أفريقيا.'
              : 'Primary-source climate-finance data infrastructure engineered for MENA industry and banks.'}
          </p>
        </div>
      </section>

      <section className="tl-section-tight">
        <div className="tl-container">
          <div className="tl-cinema" aria-label="Thabit Labs 60-second interactive brand film">
            <div className="tl-cinema-stage">
              <img
                src={chapter.img}
                alt={isAr ? chapter.titleAr : chapter.titleEn}
                className={playing ? 'tl-cinema-img is-playing' : 'tl-cinema-img'}
                width="1280"
                height="720"
              />
              <div className="tl-cinema-overlay">
                <span className="tl-cinema-metric">{chapter.metric}</span>
                <div className="tl-cinema-sub">
                  <h2>{isAr ? chapter.titleAr : chapter.titleEn}</h2>
                  <p>{isAr ? chapter.subAr : chapter.subEn}</p>
                </div>
              </div>
            </div>

            <div className="tl-cinema-controls">
              <div
                className="tl-scrubber"
                role="slider"
                aria-label="Film timeline"
                aria-valuemin={0}
                aria-valuemax={DURATION}
                aria-valuenow={Math.floor(elapsed)}
                tabIndex={0}
                onClick={handleScrub}
              >
                <div
                  className="tl-scrubber-fill"
                  style={{ transform: `scaleX(${progress})` }}
                />
              </div>

              <div className="tl-cinema-row">
                <div className="tl-actions">
                  <button
                    type="button"
                    className="tl-btn tl-btn-primary"
                    onClick={() => setPlaying((p) => !p)}
                  >
                    {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
                    <span>{playing ? (isAr ? 'إيقاف مؤقت' : 'Pause') : isAr ? 'تشغيل' : 'Play'}</span>
                  </button>
                  <span className="mono" style={{ fontSize: '0.875rem', color: 'var(--muted)' }}>
                    {formatTime(elapsed)} / 01:00
                  </span>
                </div>

                <div className="tl-chapter-list" role="group" aria-label="Film chapters">
                  {CHAPTERS.map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      className="tl-tab"
                      aria-selected={activeIndex === ch.id}
                      onClick={() => setElapsed(ch.start)}
                    >
                      {isAr ? ch.labelAr : ch.labelEn}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="tl-section">
        <div className="tl-container">
          <div className="tl-grid-2">
            <div className="tl-card">
              <h2>{isAr ? 'الهوية المؤسسية' : 'Corporate Identity'}</h2>
              <p style={{ marginBlockStart: 'var(--space-3)' }}>
                {isAr
                  ? 'شركة ذات مسؤولية محدودة مسجلة في ولاية نيو مكسيكو بالولايات المتحدة، تعمل رقمياً لخدمة أسواق الشرق الأوسط والعالم.'
                  : 'Thabit Labs LLC is a New Mexico Limited Liability Company operating remotely across MENA and global climate-finance markets.'}
              </p>
              <dl style={{ margin: 0, display: 'grid', gap: 'var(--space-3)' }}>
                <div>
                  <dt className="tl-stat-label">Legal Entity</dt>
                  <dd style={{ margin: 0, fontWeight: 600 }}>Thabit Labs LLC (New Mexico, USA)</dd>
                </div>
                <div>
                  <dt className="tl-stat-label">Registered Office</dt>
                  <dd style={{ margin: 0 }}>
                    1209 Mountain Road Pl NE, Ste N, Albuquerque, NM 87110, USA
                  </dd>
                </div>
                <div>
                  <dt className="tl-stat-label">Operational Footprint</dt>
                  <dd style={{ margin: 0 }}>
                    MENA &amp; Global Climate-Finance Infrastructure
                  </dd>
                </div>
              </dl>
            </div>

            <div className="tl-card">
              <h2>{isAr ? 'منهجية التحقق والشفافية' : 'Provenance Standards'}</h2>
              <p style={{ marginBlockStart: 'var(--space-3)' }}>
                {isAr
                  ? 'تُبنى كل مجموعة بيانات من الوثائق الرسمية المنشورة دون تقديرات مغلقة المصدر، مع نشر التجزئة التشفيرية لكل ملف.'
                  : 'Every dataset is compiled from published official sources with explicit boundary labels, open CC BY 4.0 snapshots, and live SHA-256 verification.'}
              </p>
              <div className="tl-actions" style={{ marginBlockStart: 'var(--space-5)' }}>
                <a className="tl-btn tl-btn-primary" href={ROUTES.datasets}>
                  {isAr ? 'استعراض البيانات' : 'Inspect Data Catalogue'}
                </a>
                <a className="tl-btn tl-btn-secondary" href={ROUTES.contact}>
                  {isAr ? 'التراخيص التجارية' : 'Commercial Licensing'}
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
