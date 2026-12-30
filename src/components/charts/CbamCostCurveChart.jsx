import React, { useEffect, useMemo, useRef, useState } from 'react';

import { PHASE_IN, computeCbamLiability } from '../../../lib/cbam-allocation.js';

const PHASE_IN_SCHEDULE = Object.entries(PHASE_IN).map(([year, phaseIn]) => ({ year: Number(year), phaseIn }));

function formatCompactEur(amount) {
  const abs = Math.abs(amount);
  if (abs >= 1_000_000) {
    const val = amount / 1_000_000;
    return `EUR ${val >= 10 ? val.toFixed(1) : val.toFixed(2)}M`;
  }
  if (abs >= 1_000) {
    const val = amount / 1_000;
    return `EUR ${val >= 100 ? Math.round(val) : val.toFixed(1)}k`;
  }
  return `EUR ${Math.round(amount)}`;
}

function formatWhole(num) {
  return Math.round(num).toLocaleString('en-GB');
}

function formatPct(rate) {
  const pct = rate * 100;
  return Number.isInteger(pct) ? `${pct}%` : `${pct.toFixed(1)}%`;
}

function computeNiceMax(rawMax) {
  if (!Number.isFinite(rawMax) || rawMax <= 0) return 1000;
  const roughStep = rawMax / 4;
  const pow = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const norm = roughStep / pow;
  let step;
  if (norm <= 1) step = 1 * pow;
  else if (norm <= 2) step = 2 * pow;
  else if (norm <= 2.5) step = 2.5 * pow;
  else if (norm <= 5) step = 5 * pow;
  else step = 10 * pow;
  return Math.ceil(rawMax / step) * step;
}

export function CbamCostCurveChart({
  cnCode = '7214 20 00',
  intensity = 3.996,
  tonnes = 10000,
  etsPrice = 75,
  lang = 'en',
  onSelectYear,
  sector,
  selectedYear,
  shipment = false,
  className = '',
}) {
  const isAr = lang === 'ar';
  const plot = useRef(null);
  const [width, setWidth] = useState(720);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width) setWidth(Math.round(entry.contentRect.width));
    });
    observer.observe(plot.current);
    return () => observer.disconnect();
  }, []);

  // Lay out the axes at phone scale so labels and hit targets stay legible.
  const compact = width < 520;
  const CHART_W = Math.max(200, Math.min(720, width));
  const CHART_H = compact ? 220 : 300;
  const PAD = { top: 34, right: compact ? 16 : 28, bottom: compact ? 30 : 42, left: compact ? 60 : 78 };
  const PLOT_W = CHART_W - PAD.left - PAD.right;
  const PLOT_H = CHART_H - PAD.top - PAD.bottom;

  const safeIntensity = Number.isFinite(Number(intensity)) && Number(intensity) >= 0 ? Number(intensity) : 3.996;
  const safeTonnes = Number.isFinite(Number(tonnes)) && Number(tonnes) >= 0 ? Number(tonnes) : 10000;
  const safeEts = Number.isFinite(Number(etsPrice)) && Number(etsPrice) >= 0 ? Number(etsPrice) : 75;

  const initialYear =
    selectedYear && PHASE_IN_SCHEDULE.some((d) => d.year === Number(selectedYear))
      ? Number(selectedYear)
      : 2030;

  const [activeYear, setActiveYear] = useState(initialYear);

  useEffect(() => {
    if (selectedYear && PHASE_IN_SCHEDULE.some((d) => d.year === Number(selectedYear))) {
      setActiveYear(Number(selectedYear));
    }
  }, [selectedYear]);

  const points = useMemo(() => {
    return PHASE_IN_SCHEDULE.map((item, idx) => {
      const res = computeCbamLiability({
        code: cnCode, totalIntensity: safeIntensity, year: item.year, tonnes: safeTonnes, sector, etsEur: safeEts,
      });
      const { markup, effectiveIntensity, embeddedEmissions: embeddedTco2e,
        chargeableEmissions: chargeableTco2e, liabilityEur, noMarkupEur: actualLiabilityEur } = res;
      const markupPenaltyEur = Math.max(0, liabilityEur - actualLiabilityEur);

      return {
        idx,
        year: item.year,
        baseIntensity: res.baseIntensity,
        phaseIn: item.phaseIn,
        markup,
        effectiveIntensity,
        embeddedTco2e,
        chargeableTco2e,
        liabilityEur,
        actualLiabilityEur,
        markupPenaltyEur,
      };
    });
  }, [cnCode, safeIntensity, safeTonnes, safeEts, sector]);

  const maxY = useMemo(() => {
    const peak = points.reduce((acc, p) => Math.max(acc, p.liabilityEur), 0);
    return computeNiceMax(peak * 1.08);
  }, [points]);

  const yTicks = useMemo(() => {
    return [0, 0.25, 0.5, 0.75, 1].map((ratio) => {
      const amount = maxY * ratio;
      const y = PAD.top + PLOT_H - ratio * PLOT_H;
      return { amount, y };
    });
  }, [maxY, PLOT_H]);

  const coords = useMemo(() => {
    const stepX = PLOT_W / (points.length - 1);
    return points.map((p, i) => {
      const x = PAD.left + i * stepX;
      const y = PAD.top + PLOT_H - (p.liabilityEur / maxY) * PLOT_H;
      const yActual = PAD.top + PLOT_H - (p.actualLiabilityEur / maxY) * PLOT_H;
      return { ...p, x, y, yActual, colW: stepX };
    });
  }, [points, maxY, PLOT_W, PLOT_H, PAD.left]);

  const activePoint = coords.find((p) => p.year === activeYear) || coords[4] || coords[0];

  const defaultLinePath = useMemo(
    () =>
      coords
        .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
        .join(' '),
    [coords]
  );

  const defaultAreaPath = useMemo(() => {
    if (!coords.length) return '';
    const baseY = (PAD.top + PLOT_H).toFixed(1);
    const first = coords[0];
    const last = coords[coords.length - 1];
    return `${defaultLinePath} L ${last.x.toFixed(1)} ${baseY} L ${first.x.toFixed(1)} ${baseY} Z`;
  }, [coords, defaultLinePath]);

  const actualLinePath = useMemo(
    () =>
      coords
        .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.yActual.toFixed(1)}`)
        .join(' '),
    [coords]
  );

  const handleActivate = (yr, emitCallback) => {
    setActiveYear(yr);
    if (emitCallback && typeof onSelectYear === 'function') {
      onSelectYear(yr);
    }
  };

  const handlePointKeyDown = (e, idx, yr) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleActivate(yr, true);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = coords[idx + 1];
      if (next) {
        e.currentTarget.nextElementSibling?.focus();
        handleActivate(next.year, true);
      }
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = coords[idx - 1];
      if (prev) {
        e.currentTarget.previousElementSibling?.focus();
        handleActivate(prev.year, true);
      }
    }
  };

  const calloutW = 112;
  const calloutX = Math.max(
    PAD.left,
    Math.min(CHART_W - PAD.right - calloutW, activePoint.x - calloutW / 2)
  );
  const calloutY = Math.max(6, activePoint.y - 34);

  const annualTitle = isAr ? 'تكلفة الشحنة من 2026 إلى 2034' : 'Shipment costs from 2026 to 2034';
  const amount = n => shipment ? n.toLocaleString('en-GB', { maximumFractionDigits: 2 }) : formatWhole(n);
  const euros = n => shipment ? n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : formatWhole(n);
  const chartTitle = shipment ? `${annualTitle} (CN ${cnCode})` : isAr
    ? `منحنى تصاعد تكلفة آلية تعديل الكربون الحدودية الأوروبية 2026 إلى 2034 للبند ${cnCode}`
    : `EU CBAM 2026 to 2034 cost escalation curve for CN ${cnCode}`;

  return (
    <div
      className={`chart-panel ${className}`.trim()}
      style={{
        backgroundColor: 'var(--surface)',
        border: '1px solid var(--line)',
        borderRadius: 'var(--radius-md)',
        padding: shipment ? 'var(--space-4)' : 'var(--space-5)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-4)',
        minWidth: 0,
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          gap: 'var(--space-3)',
        }}
      >
        <div>
          <h3
            style={{
              margin: 0,
              fontSize: shipment ? '1.25rem' : '1rem',
              fontFamily: 'var(--font-display)',
              color: 'var(--ink)',
            }}
          >
            {shipment ? annualTitle : isAr ? 'منحنى تصاعد تكلفة CBAM (2026 إلى 2034)' : 'EU CBAM Cost Escalation Curve (2026 to 2034)'}
          </h3>
          <p
            style={{
              margin: 'var(--space-1) 0 0',
              fontSize: shipment ? '0.9375rem' : '0.8125rem',
              color: 'var(--muted)',
            }}
          >
            {shipment ? (
              <span className="tl-curve-caption">
                <bdi dir="ltr" className="mono">CN {cnCode}</bdi>
                <span>{isAr ? 'المعامل الأساسي لعام' : 'Base for'} {activePoint.year}{' '}
                  <bdi dir="ltr" className="mono">{activePoint.baseIntensity.toFixed(3)} tCO₂e/t</bdi>
                </span>
                <span>{isAr ? <>{amount(safeTonnes)} طن بسعر </> : <>{amount(safeTonnes)} t at </>}
                  <bdi dir="ltr" className="mono">€{safeEts}/tCO₂e</bdi>
                </span>
              </span>
            ) : isAr ? (
              <>
                البند الجمركي <bdi dir="ltr" className="mono">{cnCode}</bdi> بكثافة أساسية{' '}
                <bdi dir="ltr" className="mono">{`${activePoint.year} · ${activePoint.baseIntensity.toFixed(3)} tCO2e/t`}</bdi> لحجم{' '}
                <bdi dir="ltr" className="mono">{`${formatWhole(safeTonnes)} t`}</bdi> عند سعر{' '}
                <bdi dir="ltr" className="mono">{`EUR ${safeEts}/tCO2e`}</bdi>
              </>
            ) : (
              <>
                CN <bdi dir="ltr" className="mono">{cnCode}</bdi> at{' '}
                <bdi dir="ltr" className="mono">{`${activePoint.year} · ${activePoint.baseIntensity.toFixed(3)} tCO2e/t`}</bdi> base,{' '}
                <bdi dir="ltr" className="mono">{`${formatWhole(safeTonnes)} t`}</bdi>,{' '}
                <bdi dir="ltr" className="mono">{`EUR ${safeEts}/tCO2e`}</bdi> EU ETS
              </>
            )}
          </p>
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 'var(--space-4)',
            fontSize: shipment ? '0.875rem' : '0.75rem',
            color: 'var(--muted)',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <span
              aria-hidden="true"
              style={{
                display: 'inline-block',
                width: '14px',
                height: '2.5px',
                backgroundColor: 'var(--amber)',
                borderRadius: 'var(--radius-pill)',
              }}
            />
            {isAr ? 'الافتراضي مع الإضافة' : 'Default (+mark-up)'}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <span
              aria-hidden="true"
              style={{
                display: 'inline-block',
                width: '14px',
                height: '0',
                borderTop: '2px dashed var(--emerald)',
              }}
            />
            {isAr ? 'الأساس بنفس الخصم' : 'Base at the same deduction'}
          </span>
        </div>
      </div>

      {/* Interactive readout strip above SVG */}
      <div
        className="chart-tooltip tl-curve-values"
        role="region"
        aria-live="polite"
        aria-label={isAr ? 'قراءة السنة المختارة' : 'Selected compliance year readout'}
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(112px, 1fr))',
          gap: 'var(--space-3)',
          padding: 'var(--space-3) var(--space-4)',
          borderRadius: 'var(--radius-sm)',
          backgroundColor: 'var(--bg-2)',
          border: '1px solid var(--line)',
          fontVariantNumeric: 'tabular-nums',
          fontFamily: shipment ? 'var(--font-body)' : undefined,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
          <span style={{ fontSize: shipment ? '0.875rem' : '0.75rem', color: 'var(--muted)' }}>
            {isAr ? 'السنة' : 'Year'}
          </span>
          <strong
            className="mono"
            style={{ fontSize: '0.9375rem', color: 'var(--ink)', fontWeight: 700 }}
          >
            <bdi dir="ltr">{activePoint.year}</bdi>
          </strong>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
          <span style={{ fontSize: shipment ? '0.875rem' : '0.75rem', color: 'var(--muted)' }}>
            {isAr ? 'نسبة التطبيق' : 'Phase-In %'}
          </span>
          <strong
            className="mono"
            style={{ fontSize: '0.9375rem', color: 'var(--ink)', fontWeight: 700 }}
          >
            <bdi dir="ltr">{formatPct(activePoint.phaseIn)}</bdi>
          </strong>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
          <span style={{ fontSize: shipment ? '0.875rem' : '0.75rem', color: 'var(--muted)' }}>
            {isAr ? 'الإضافة الافتراضية' : 'Mark-Up %'}
          </span>
          <strong
            className="mono"
            style={{ fontSize: '0.9375rem', color: 'var(--amber)', fontWeight: 700 }}
          >
            <bdi dir="ltr">{`+${Math.round(activePoint.markup * 100)}%`}</bdi>
          </strong>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
          <span style={{ fontSize: shipment ? '0.875rem' : '0.75rem', color: 'var(--muted)' }}>
            {isAr ? 'الانبعاثات المضمنة' : 'Embedded tCO2e'}
          </span>
          <strong
            className="mono"
            style={{ fontSize: '0.9375rem', color: 'var(--ink)', fontWeight: 700 }}
          >
            <bdi dir="ltr">{`${amount(activePoint.embeddedTco2e)} tCO2e`}</bdi>
          </strong>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
          <span style={{ fontSize: shipment ? '0.875rem' : '0.75rem', color: 'var(--muted)' }}>
            {isAr ? 'الالتزام المقدر باليورو' : 'Estimated EUR Liability'}
          </span>
          <strong
            className="mono"
            style={{ fontSize: '0.9375rem', color: 'var(--amber)', fontWeight: 700 }}
          >
            <bdi dir="ltr">{`EUR ${euros(activePoint.liabilityEur)}`}</bdi>
          </strong>
        </div>
      </div>

      {/* Crisp SSR-safe Institutional SVG */}
      <div ref={plot} style={{ width: '100%', overflowX: 'auto' }} dir="ltr">
        <svg
          className="chart-svg tl-cost-svg"
          viewBox={`0 0 ${CHART_W} ${CHART_H}`}
          role="group"
          aria-label={chartTitle}
          style={{
            width: '100%',
            height: 'auto',
            minWidth: '200px',
            display: 'block',
            fontFamily: 'var(--font-mono)',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          <title>{chartTitle}</title>

          {/* Horizontal Y gridlines and tick labels */}
          {yTicks.map((tick, idx) => (
            <g key={idx}>
              <line
                x1={PAD.left}
                y1={tick.y}
                x2={CHART_W - PAD.right}
                y2={tick.y}
                stroke={idx === 0 ? 'var(--line-strong)' : 'var(--line)'}
                strokeWidth={idx === 0 ? 1.25 : 1}
              />
              <text
                x={PAD.left - (compact ? 6 : 10)}
                y={tick.y + 4}
                textAnchor="end"
                fontSize="11"
                fill="var(--muted)"
              >
                {compact ? formatCompactEur(tick.amount).replace('EUR ', '€') : formatCompactEur(tick.amount)}
              </text>
            </g>
          ))}

          {/* Subtle active column highlight + crosshair */}
          <rect
            x={Math.max(PAD.left, activePoint.x - activePoint.colW * 0.34)}
            y={PAD.top}
            width={Math.min(
              activePoint.colW * 0.68,
              CHART_W - PAD.right - Math.max(PAD.left, activePoint.x - activePoint.colW * 0.34)
            )}
            height={PLOT_H}
            rx="4"
            fill="var(--surface-2)"
            opacity="0.72"
          />
          <line
            x1={activePoint.x}
            y1={PAD.top}
            x2={activePoint.x}
            y2={PAD.top + PLOT_H}
            stroke="var(--amber-border)"
            strokeWidth="1.25"
            strokeDasharray="3 3"
          />

          {/* Token-only soft fill under default curve */}
          <path d={defaultAreaPath} fill="var(--amber-soft)" stroke="none" />

          {/* Unmarked base baseline (0% mark-up) */}
          <path
            d={actualLinePath}
            fill="none"
            stroke="var(--emerald)"
            strokeWidth="1.75"
            strokeDasharray="5 4"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {/* Default cost escalation curve */}
          <path
            d={defaultLinePath}
            fill="none"
            stroke="var(--amber)"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {/* Compact floating readout pill inside SVG for active year */}
          <g aria-hidden="true">
            <rect
              x={calloutX}
              y={calloutY}
              width={calloutW}
              height="24"
              rx="4"
              fill="var(--bg-2)"
              stroke="var(--amber-border)"
              strokeWidth="1"
            />
            <text
              x={calloutX + calloutW / 2}
              y={calloutY + 15.5}
              textAnchor="middle"
              fontSize="11"
              fontWeight="600"
              fill="var(--amber)"
            >
              {formatCompactEur(activePoint.liabilityEur)}
            </text>
          </g>

          {/* Interactive year points (hover + keyboard focus + click) */}
          {coords.map((pt, idx) => {
            const isActive = pt.year === activePoint.year;
            const hitX = idx === 0 ? PAD.left - 10 : pt.x - pt.colW / 2;
            const hitW =
              idx === 0 || idx === coords.length - 1 ? pt.colW / 2 + 10 : pt.colW;
            const label = isAr
              ? `سنة ${pt.year}: نسبة التطبيق ${formatPct(pt.phaseIn)}، الإضافة +${Math.round(pt.markup * 100)}%، الالتزام ${euros(pt.liabilityEur)} يورو`
              : `Year ${pt.year}: ${formatPct(pt.phaseIn)} phase-in, +${Math.round(pt.markup * 100)}% mark-up, estimated EUR ${euros(pt.liabilityEur)}`;

            return (
              <g
                key={pt.year}
                role="button"
                tabIndex={0}
                aria-label={label}
                aria-pressed={isActive}
                onMouseEnter={() => handleActivate(pt.year, false)}
                onFocus={() => handleActivate(pt.year, false)}
                onClick={() => handleActivate(pt.year, true)}
                onKeyDown={(e) => handlePointKeyDown(e, idx, pt.year)}
                style={{ cursor: 'pointer' }}
              >
                {/* Generous hit target column */}
                <rect
                  x={hitX}
                  y={PAD.top - 8}
                  width={hitW}
                  height={PLOT_H + 34}
                  fill="transparent"
                />

                {/* Unmarked base subtle dot */}
                <circle
                  cx={pt.x}
                  cy={pt.yActual}
                  r={isActive ? 3.5 : 2.5}
                  fill="var(--surface)"
                  stroke="var(--emerald)"
                  strokeWidth="1.5"
                />

                {/* Active halo ring */}
                {isActive && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="10"
                    fill="none"
                    stroke="var(--amber-border)"
                    strokeWidth="1.5"
                  />
                )}

                {/* Primary default cost dot */}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isActive ? 5.5 : 4}
                  fill={isActive ? 'var(--amber)' : 'var(--surface)'}
                  stroke={isActive ? 'var(--surface)' : 'var(--amber)'}
                  strokeWidth={isActive ? 2.25 : 2}
                />

                {/* Year X-axis tick label */}
                <text aria-hidden="true"
                  x={pt.x}
                  y={PAD.top + PLOT_H + 22}
                  textAnchor="middle"
                  fontSize="11.5"
                  fontWeight={isActive ? '700' : '500'}
                  fill={isActive ? 'var(--ink)' : 'var(--muted)'}
                >
                  {compact ? String(pt.year).slice(2) : pt.year}
                </text>

                {/* On narrow screens the selected phase is in the readout above. */}
                {!compact && <text aria-hidden="true"
                  x={pt.x}
                  y={PAD.top + PLOT_H + 36}
                  textAnchor="middle"
                  fontSize="9.5"
                  fill={isActive ? 'var(--amber)' : 'var(--subtle)'}
                >
                  {formatPct(pt.phaseIn)}
                </text>}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Default mark-up at the same deduction */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 'var(--space-2)',
          paddingBlockStart: 'var(--space-2)',
          borderBlockStart: '1px solid var(--line)',
          fontSize: shipment ? '0.9375rem' : '0.8125rem',
          color: 'var(--muted)',
        }}
      >
        <span>
          {isAr ? (
            <>
              تكلفة الإضافة الافتراضية في{' '}
              <bdi dir="ltr" className="mono">{activePoint.year}</bdi>:{' '}
              <strong className="mono" style={{ color: shipment ? 'var(--ink)' : 'var(--emerald)' }}>
                <bdi dir="ltr">{`EUR ${euros(activePoint.markupPenaltyEur)}`}</bdi>
              </strong>{' '}
              عند ثبات الخصم.
            </>
          ) : (
            <>
              Default mark-up difference in{' '}
              <bdi dir="ltr" className="mono">{activePoint.year}</bdi>:{' '}
              <strong className="mono" style={{ color: shipment ? 'var(--ink)' : 'var(--emerald)' }}>
                <bdi dir="ltr">{`EUR ${euros(activePoint.markupPenaltyEur)}`}</bdi>
              </strong>{' '}
              at the same deduction.
            </>
          )}
        </span>
        <span style={{ fontSize: shipment ? '0.875rem' : '0.75rem', color: 'var(--subtle)' }}>
          {isAr
            ? 'اختر أي سنة للمقارنة (2026 إلى 2034)'
            : 'Choose a year from 2026 to 2034 to compare costs.'}
        </span>
      </div>
    </div>
  );
}

export default CbamCostCurveChart;
