import React, { useEffect, useMemo, useState } from 'react';

const DEFAULT_GRID_SERIES = [
  {
    key: 'eehc',
    labelEn: 'EEHC 2024/25 Official Printed',
    labelAr: 'التقرير الرسمي للشركة القابضة للكهرباء 2024/25',
    shortLabel: 'EEHC 2024/25',
    value: 380.86,
    verified: true,
    noteEn: 'Verified all-source direct generation baseline across 240,091.4 GWh (EEHC Annual Report p.30).',
    noteAr: 'خط الأساس الرسمي الموثق للتوليد المباشر من جميع المصادر عبر 240,091.4 جيجاوات ساعة (ص 30).',
  },
  {
    key: 'thermal',
    labelEn: '56 thermal plants, all generation',
    labelAr: 'انبعاثات 56 محطة حرارية على إجمالي التوليد',
    shortLabel: '56 plants',
    value: 389.38,
    gas: 'CO2e',
    verified: false,
    noteEn: 'Emissions from 56 thermal plants divided by electricity generated from all sources in 2024/25.',
    noteAr: 'انبعاثات 56 محطة حرارية مقسومة على الكهرباء المولّدة من جميع المصادر في 2024/25.',
  },
  {
    key: 'ifi',
    labelEn: 'UNFCCC IFI intermittent combined margin',
    labelAr: 'الهامش المجمع لمشروعات الطاقة المتقطعة',
    shortLabel: 'UNFCCC IFI',
    value: 483,
    verified: false,
    noteEn: 'The IFI combined margin for intermittent solar and wind projects is 483 gCO2/kWh. For firm generation it is 411 gCO2/kWh.',
    noteAr: 'يبلغ الهامش المجمع لمشروعات الشمس والرياح المتقطعة 483 جم من ثاني أكسيد الكربون لكل كيلووات ساعة، وللتوليد المستقر 411.',
  },
  {
    key: 'ember',
    labelEn: 'Ember 2025 lifecycle estimate',
    labelAr: 'تقدير Ember لدورة الحياة لعام 2025',
    shortLabel: 'Ember 2025',
    value: 558.91,
    gas: 'CO2e',
    verified: false,
    isUpperBound: true,
    noteEn: 'Ember covers the electricity lifecycle in calendar year 2025. EEHC counts direct CO2 at generation in fiscal year 2024/25.',
    noteAr: 'يشمل تقدير Ember دورة حياة الكهرباء في عام 2025. وتحسب الشركة القابضة انبعاثات ثاني أكسيد الكربون المباشرة عند التوليد في السنة المالية 2024/25.',
  },
];

function normalizeSeries(input) {
  if (!Array.isArray(input) || input.length === 0) {
    return DEFAULT_GRID_SERIES;
  }
  return input.map((item, idx) => {
    const key = item.key || item.id || item.series_id || `series_${idx}`;
    const rawVal = Number(item.value ?? item.g_per_kwh ?? 0);
    const value = Number.isFinite(rawVal) && rawVal >= 0 ? rawVal : 0;
    const isEehc = key === 'eehc' || Boolean(item.verified);
    return {
      key,
      gas: item.gas,
      labelEn: item.labelEn || item.label || item.source || key,
      labelAr: item.labelAr || item.label || item.source || key,
      shortLabel: item.shortLabel || item.label || key.toUpperCase(),
      value,
      verified: isEehc,
      isUpperBound: Boolean(item.isUpperBound) || key === 'proxy',
      noteEn: item.noteEn || item.notes || item.boundary || '',
      noteAr: item.noteAr || item.notes || item.boundary || '',
    };
  });
}

function formatGPerKwh(val) {
  return val.toFixed(2);
}

function formatDeltaPct(val, baseline) {
  if (!baseline || baseline <= 0) return '0.0%';
  const pct = ((val - baseline) / baseline) * 100;
  if (Math.abs(pct) < 0.05) return '0.0%';
  return `${pct > 0 ? '+' : ''}${pct.toFixed(1)}%`;
}

const SVG_W = 720;
const ROW_H = 44;
const TOP_PAD = 28;
const BOT_PAD = 28;
const LABEL_X = 12;
const BAR_X = 148;
const BAR_MAX_W = 430;
const SCALE_MAX = 600;

export function GridSpreadWaterfallChart({
  series = [],
  activeKey = 'eehc',
  lang = 'en',
  onSelectKey,
  mwh,
  className = '',
}) {
  const isAr = lang === 'ar';
  const items = useMemo(() => normalizeSeries(series), [series]);

  const resolvedPropKey = activeKey === 'solar' ? 'ember' : activeKey;
  const [selectedKey, setSelectedKey] = useState(resolvedPropKey || items[0]?.key || 'eehc');

  useEffect(() => {
    if (resolvedPropKey && items.some((it) => it.key === resolvedPropKey)) {
      setSelectedKey(resolvedPropKey);
    }
  }, [resolvedPropKey, items]);

  const baselineItem = useMemo(
    () => items.find((it) => it.verified || it.key === 'eehc') || items[0],
    [items]
  );
  const upperItem = useMemo(
    () =>
      items.reduce(
        (max, cur) => (cur.value > max.value ? cur : max),
        items[0] || DEFAULT_GRID_SERIES[3]
      ),
    [items]
  );

  const baselineVal = baselineItem?.value || 380.86;
  const scaleMax = Math.max(SCALE_MAX, Math.ceil((upperItem.value * 1.08) / 50) * 50);
  const svgH = TOP_PAD + items.length * ROW_H + BOT_PAD;
  const baselinePx = BAR_X + (baselineVal / scaleMax) * BAR_MAX_W;

  const activeItem = items.find((it) => it.key === selectedKey) || baselineItem;
  const maxSpreadG = Math.max(0, upperItem.value - baselineVal);
  const maxSpreadPct = formatDeltaPct(upperItem.value, baselineVal);

  const handleSelect = (key) => {
    setSelectedKey(key);
    if (typeof onSelectKey === 'function') {
      onSelectKey(key);
    }
  };

  const handleKeyDown = (e, key) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleSelect(key);
    }
  };

  const chartTitle = isAr
    ? 'مقارنة شلال معاملات انبعاثات شبكة الكهرباء المصرية مقارنة بخط الأساس الرسمي 380.86 جم/ك.و.س'
    : 'Egypt electricity grid emission factor reconciliation waterfall against 380.86 gCO2/kWh official baseline';

  const axisTicks = [0, 200, 380.86, 500, scaleMax];

  return (
    <div
      className={`chart-panel ${className}`.trim()}
      style={{
        backgroundColor: 'var(--surface)',
        border: '1px solid var(--line)',
        borderRadius: 'var(--radius-md)',
        padding: 'var(--space-5)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-4)',
        minWidth: 0,
      }}
    >
      {/* Header + Spread Callout */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 'var(--space-3)',
        }}
      >
        <div>
          <h2
            style={{
              margin: 0,
              fontSize: '1rem',
              fontFamily: 'var(--font-display)',
              color: 'var(--ink)',
            }}
          >
            {isAr
              ? 'معاملات انبعاثات الكهرباء في مصر لكل كيلووات ساعة'
              : 'Egypt’s electricity emission factors per kWh'}
          </h2>
          <p
            style={{
              margin: 'var(--space-1) 0 0',
              fontSize: '0.8125rem',
              color: 'var(--muted)',
            }}
          >
            {isAr ? (
              <>
                خط الأساس الرسمي للشركة القابضة{' '}
                <bdi dir="ltr" className="mono">{`${formatGPerKwh(baselineVal)} gCO2/kWh`}</bdi>{' '}
                مقابل بيانات المحطات وهامش IFI وتقدير Ember لدورة الحياة.
              </>
            ) : (
              <>
                Official EEHC baseline{' '}
                <bdi dir="ltr" className="mono">{`${formatGPerKwh(baselineVal)} gCO2/kWh`}</bdi>{' '}
                compared with plant data, the IFI margin and Ember’s lifecycle estimate.
              </>
            )}
          </p>
        </div>

        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 'var(--space-2)',
            padding: 'var(--space-1) var(--space-3)',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--amber-soft)',
            border: '1px solid var(--amber-border)',
            color: 'var(--amber)',
            fontSize: '0.8125rem',
            fontWeight: 600,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          <span>{isAr ? 'الفارق عن خط الأساس' : 'Difference from baseline'}</span>
          <bdi dir="ltr" className="mono">
            {`${maxSpreadPct} (+${maxSpreadG.toFixed(2)} gCO2e/kWh)`}
          </bdi>
        </div>
      </div>

      {/* Comparative Horizontal SVG Waterfall Chart */}
      <div className="tl-waterfall-overview" style={{ width: '100%', overflowX: 'auto' }} dir="ltr">
        <svg
          className="chart-svg"
          viewBox={`0 0 ${SVG_W} ${svgH}`}
          role="group"
          aria-label={chartTitle}
          style={{
            width: '100%',
            height: 'auto',
            minWidth: '300px',
            display: 'block',
            fontFamily: 'var(--font-mono)',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          <title>{chartTitle}</title>

          {/* Vertical axis ticks */}
          {axisTicks.map((tick, idx) => {
            const x = BAR_X + (tick / scaleMax) * BAR_MAX_W;
            const isBase = Math.abs(tick - baselineVal) < 0.05;
            return (
              <g key={idx}>
                <line
                  x1={x}
                  y1={TOP_PAD - 8}
                  x2={x}
                  y2={svgH - BOT_PAD}
                  stroke={isBase ? 'var(--emerald)' : 'var(--line)'}
                  strokeWidth={isBase ? 1.5 : 1}
                  strokeDasharray={isBase ? '4 3' : undefined}
                />
                <text
                  x={x}
                  y={isBase ? TOP_PAD - 12 : svgH - 8}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight={isBase ? '700' : '500'}
                  fill={isBase ? 'var(--emerald)' : 'var(--subtle)'}
                >
                  {isBase ? `${baselineVal.toFixed(2)} baseline` : tick}
                </text>
              </g>
            );
          })}

          {/* Horizontal waterfall rows */}
          {items.map((item, idx) => {
            const y = TOP_PAD + idx * ROW_H;
            const barY = y + 10;
            const barH = 22;
            const isActive = item.key === activeItem.key;
            const totalW = Math.max(4, (item.value / scaleMax) * BAR_MAX_W);
            const basePartW = Math.min(totalW, baselinePx - BAR_X);
            const deltaPartW = Math.max(0, totalW - basePartW);
            const deltaLabel =
              item.verified || Math.abs(item.value - baselineVal) < 0.05
                ? 'Official'
                : formatDeltaPct(item.value, baselineVal);

            const rowAria = isAr
              ? `${item.labelAr}: ${formatGPerKwh(item.value)} جم/ك.و.س (${deltaLabel})`
              : `${item.labelEn}: ${formatGPerKwh(item.value)} g${item.gas || 'CO2'}/kWh (${deltaLabel})`;

            return (
              <g
                key={item.key}
                role="button"
                tabIndex={0}
                aria-label={rowAria}
                aria-pressed={isActive}
                onClick={() => handleSelect(item.key)}
                onKeyDown={(e) => handleKeyDown(e, item.key)}
                style={{ cursor: 'pointer' }}
              >
                {/* Row selection highlight background */}
                <rect
                  x="2"
                  y={y + 2}
                  width={SVG_W - 4}
                  height={ROW_H - 4}
                  rx="6"
                  fill={isActive ? 'var(--surface-2)' : 'transparent'}
                  stroke={
                    isActive
                      ? item.verified
                        ? 'var(--emerald-border)'
                        : 'var(--amber-border)'
                      : 'transparent'
                  }
                  strokeWidth="1"
                />

                {/* Short series label */}
                <text
                  x={LABEL_X}
                  y={barY + 15}
                  fontSize="11.5"
                  fontWeight={isActive ? '700' : '500'}
                  fill={
                    item.verified
                      ? 'var(--emerald)'
                      : isActive
                        ? 'var(--ink)'
                        : 'var(--muted)'
                  }
                >
                  {item.shortLabel}
                </text>

                {/* Track background */}
                <rect
                  x={BAR_X}
                  y={barY}
                  width={BAR_MAX_W}
                  height={barH}
                  rx="4"
                  fill="var(--bg-2)"
                  stroke="var(--line)"
                  strokeWidth="1"
                />

                {/* Base portion up to official EEHC baseline */}
                <rect
                  x={BAR_X}
                  y={barY}
                  width={basePartW}
                  height={barH}
                  rx="4"
                  fill={item.verified ? 'var(--emerald)' : 'var(--line-strong)'}
                  opacity={item.verified ? 0.92 : isActive ? 0.9 : 0.65}
                />

                {/* Waterfall delta segment beyond 380.86 */}
                {deltaPartW > 0 && (
                  <rect
                    x={BAR_X + basePartW}
                    y={barY}
                    width={deltaPartW}
                    height={barH}
                    rx="3"
                    fill={item.isUpperBound || isActive ? 'var(--amber)' : 'var(--amber-border)'}
                  />
                )}

                {/* Right-side tabular figure + delta readout */}
                <text
                  x={BAR_X + BAR_MAX_W + 12}
                  y={barY + 15}
                  fontSize="11.5"
                  fontWeight="700"
                  fill={item.verified ? 'var(--emerald)' : 'var(--ink)'}
                >
                  {formatGPerKwh(item.value)}
                </text>
                <text
                  x={SVG_W - 12}
                  y={barY + 15}
                  textAnchor="end"
                  fontSize="11"
                  fontWeight="600"
                  fill={item.verified ? 'var(--emerald)' : 'var(--amber)'}
                >
                  {deltaLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Interactive Waterfall Selector Rows (syncs with GridStackFigure) */}
      <div
        role="group"
        aria-label={isAr ? 'سلاسل معامل الشبكة' : 'Grid factor series selector'}
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 'var(--space-3)',
        }}
      >
        {items.map((item) => {
          const isActive = item.key === activeItem.key;
          const pctWidth = Math.min(100, Math.round((item.value / scaleMax) * 100));
          const deltaText = item.verified
            ? isAr
              ? 'الرقم الرسمي المطبوع'
              : 'Official printed figure'
            : formatDeltaPct(item.value, baselineVal);

          return (
            <button
              key={item.key}
              type="button"
              className="waterfall-bar"
              aria-pressed={isActive}
              onClick={() => handleSelect(item.key)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-2)',
                padding: 'var(--space-3) var(--space-4)',
                borderRadius: 'var(--radius-sm)',
                border: `1px solid ${
                  isActive
                    ? item.verified
                      ? 'var(--emerald-border)'
                      : 'var(--amber-border)'
                    : 'var(--line)'
                }`,
                backgroundColor: isActive ? 'var(--surface-2)' : 'var(--bg-2)',
                color: 'var(--ink)',
                textAlign: 'start',
                cursor: 'pointer',
                minWidth: 0,
                height: 'auto',
                overflow: 'visible',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  justifyContent: 'space-between',
                  gap: 'var(--space-2)',
                  width: '100%',
                }}
              >
                <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--ink)' }}>
                  {isAr ? item.labelAr : item.labelEn}
                </span>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  justifyContent: 'space-between',
                  gap: 'var(--space-2)',
                  width: '100%',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                <strong
                  className="mono"
                  style={{
                    fontSize: '0.9375rem',
                    color: item.verified ? 'var(--emerald)' : 'var(--ink)',
                  }}
                >
                  <bdi dir="ltr">{`${formatGPerKwh(item.value)} g${item.gas || 'CO2'}/kWh`}</bdi>
                </strong>
                <span
                  className="mono"
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    color: item.verified ? 'var(--emerald)' : 'var(--amber)',
                  }}
                >
                  <bdi dir="ltr">{deltaText}</bdi>
                </span>
              </div>

              {/* Token-only compact progress track */}
              <div
                aria-hidden="true"
                style={{
                  width: '100%',
                  height: '4px',
                  borderRadius: 'var(--radius-pill)',
                  backgroundColor: 'var(--line)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${pctWidth}%`,
                    height: '100%',
                    borderRadius: 'var(--radius-pill)',
                    backgroundColor: item.verified ? 'var(--emerald)' : 'var(--amber)',
                  }}
                />
              </div>

              {Number.isFinite(Number(mwh)) && Number(mwh) > 0 && (
                <span
                  style={{
                    fontSize: '0.75rem',
                    color: 'var(--muted)',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {isAr ? 'الانبعاثات' : 'Emissions'}{' '}
                  <bdi dir="ltr" className="mono">
                    {`${((item.value / 1000) * Number(mwh)).toLocaleString('en-GB', { maximumFractionDigits: 3 })} t${item.gas || 'CO2'}`}
                  </bdi>
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Selected Series Methodology Detail Footer */}
      {activeItem && (
        <div
          className="chart-tooltip"
          role="region"
          aria-live="polite"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 'var(--space-2)',
            padding: 'var(--space-3) var(--space-4)',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: activeItem.verified ? 'var(--emerald-soft)' : 'var(--bg-2)',
            border: `1px solid ${
              activeItem.verified ? 'var(--emerald-border)' : 'var(--line)'
            }`,
            fontSize: '0.8125rem',
            color: 'var(--ink)',
          }}
        >
          <span>{isAr ? activeItem.noteAr : activeItem.noteEn}</span>
          <strong
            className="mono"
            style={{
              color: activeItem.verified ? 'var(--emerald)' : 'var(--amber)',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            <bdi dir="ltr">
              {`${formatGPerKwh(activeItem.value)} g${activeItem.gas || 'CO2'}/kWh (${
                activeItem.verified ? '0.0%' : formatDeltaPct(activeItem.value, baselineVal)
              })`}
            </bdi>
          </strong>
        </div>
      )}
    </div>
  );
}

export default GridSpreadWaterfallChart;
