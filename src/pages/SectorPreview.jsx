import React from 'react';
import { computeCbamLiability, DATASETS } from '../data/seoRoutes.js';

const years = Array.from({ length: 9 }, (_, i) => 2026 + i);
const number = value => value.toLocaleString('en-GB', { maximumFractionDigits: 2 });

function GridPreview({ isAr, mwh, setMwh }) {
  const pairs = [
    ['eehc_printed_2024_25', 'EEHC 2024/25', 'CO₂'],
    ['ember_lifecycle_2025', 'Ember 2025', 'CO₂e'],
  ];
  return (
    <figure className="tl-preview">
      <figcaption>{isAr ? 'استهلاك واحد للكهرباء وتقديران للانبعاثات' : 'One meter reading, two estimates'}</figcaption>
      <div className="tl-preview-options" role="group" aria-label={isAr ? 'الاستهلاك بالميجاوات ساعة' : 'Electricity use in MWh'}>
        {[100, 1000, 10000].map(n => <button type="button" key={n} aria-pressed={mwh === n}
          onClick={() => setMwh(n)}><bdi dir="ltr">{number(n)} MWh</bdi></button>)}
      </div>
      <div aria-live="polite" aria-atomic="true">
        {pairs.map(([id, name, gas]) => {
          const factor = DATASETS.grid.series.find(row => row.series_id === id).g_per_kwh;
          return <div key={id} className="tl-preview-pair">
            <div><bdi>{name}</bdi><strong><bdi dir="ltr">{mwh === null ? '—' : number(mwh * factor / 1000)} t{gas}</bdi></strong></div>
            <div aria-hidden="true"><i style={{ width: `${factor / 6}%` }} /></div>
          </div>;
        })}
      </div>
      <small>{isAr ? 'تحسب الشركة القابضة الانبعاثات المباشرة عند التوليد، ويشمل تقدير Ember غازات ومراحل أخرى من دورة الحياة.' : 'EEHC counts direct CO₂ from generation. Ember includes other gases and stages of the electricity lifecycle.'}</small>
    </figure>
  );
}

export default function SectorPreview({ isAr, code, tonnes, ets, year, changeYear, mwh, setMwh }) {
  if (!code) return <GridPreview isAr={isAr} mwh={mwh} setMwh={setMwh} />;
  const costs = years.map(y => computeCbamLiability({
    code: code.code_digits, totalIntensity: code.total, sector: code.sector, year: y, tonnes, etsEur: ets,
  }).liabilityEur);
  const maximum = Math.max(...costs, 1);
  const fee = n => n.toLocaleString('en-GB', { style: 'currency', currency: 'EUR' });
  return (
    <figure className="tl-preview">
      <figcaption>{code.code_digits === '72142000'
        ? (isAr ? 'تكلفة حديد التسليح حسب سنة الاستيراد' : 'Rebar cost by import year')
        : (isAr ? 'تكلفة الشحنة حسب سنة الاستيراد' : 'Shipment cost by import year')}</figcaption>
      <div className="tl-preview-code">
        <bdi dir="ltr">CN {code.cn_code}</bdi>
        <span>{isAr ? <><bdi dir="ltr">{number(tonnes)}</bdi> طن بسعر </> : <>{number(tonnes)} t at </>}
          <bdi dir="ltr">€{number(ets)}/tCO₂e</bdi>
        </span>
      </div>
      <div className="tl-preview-amount" aria-live="polite" aria-atomic="true">
        <strong className="mono"><bdi dir="ltr">{fee(costs[year - 2026])}</bdi></strong>
        <span>{isAr ? 'عام' : 'Year'} {year}</span>
      </div>
      <div className="tl-year-bars" dir="ltr" role="group" aria-label={isAr ? 'اختر سنة الاستيراد' : 'Select import year'}>
        {years.map((y, i) => <button key={y} type="button" aria-pressed={y === year}
          aria-label={`${y}, ${fee(costs[i])}`} onClick={() => changeYear(y)}>
          <i style={{ '--cost-share': `${100 * costs[i] / maximum}%` }} />
          <span><span className="tl-century">{String(y).slice(0, 2)}</span>{String(y).slice(-2)}</span>
        </button>)}
      </div>
      <small>{isAr ? 'اختر سنة من 2026 إلى 2034. السعر مفترض والتقدير قبل خصم أي سعر كربون مدفوع.' : 'Select a year from 2026 to 2034. Price assumed, before credit for carbon paid abroad.'}
        {' '}{code.egypt_specific ? (isAr ? 'قيمة خاصة بمصر.' : 'Egypt-specific default.') : (isAr ? 'قيمة بديلة لغياب قيمة خاصة بمصر.' : 'EU fallback because no Egypt default applies.')}
        {year > 2030 && year < 2034 && (isAr ? 'نفترض استمرار معيار 2030.' : ' Assumes the 2030 benchmark.')}
      </small>
    </figure>
  );
}
