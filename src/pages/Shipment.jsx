import React from 'react';
import { round } from '../../lib/cbam-allocation.js';

const examples = [
  ['72142000', 'Rebar', 'حديد تسليح'],
  ['7601', 'Aluminium', 'ألومنيوم'],
  ['2523100010', 'White clinker', 'كلنكر أبيض'],
];
const number = n => round(n).toLocaleString('en-GB', { maximumFractionDigits: 2 });

function Freighter() {
  return (
    <svg className="bill-ship" viewBox="0 0 460 84" aria-hidden="true" fill="none" stroke="currentColor">
      <path opacity=".28" strokeDasharray="2 5" d="M0 20H460M0 40H460M0 60H460"/>
      <path d="M9 52H379L392 46H449L428 68H38L21 62Z" fill="var(--surface-2)"/>
      <path d="M28 52V28H61V52M23 28V22H65V28ZM39 22V8M34 13H48M34 36H56M34 42H56M422 46V27L433 38H422"/>
      <path strokeWidth="3" strokeDasharray="4 2" d="M28 25H61M401 53H428"/>
      {Array.from({length: 12}, (_,i) => (
        <g key={i} transform={`translate(${70 + i*26} 0)`}>
          <path fill="var(--amber-soft)" d="M0 51V39H24V51ZM0 37V25H24V37Z"/>
          <path strokeDasharray="1 3" strokeWidth="8" opacity=".54" d="M2 45H23M2 31H23"/>
          {i>1 && i<10 && <path d="M0 23V11H24V23Z" fill="currentColor" opacity=".7"/>}
        </g>
      ))}
      <path d="M1 68H459M62 74H215M254 74H385M126 80H279" opacity=".55"/>
    </svg>
  );
}

export default function Shipment({ar, code, calc, year, setYear, tonnes, etsEur, select, unresolved, open}) {
  const t = (en, arabic) => ar ? arabic : en;
  if (unresolved) return <div className="tl-hero-visual bill">
    {t('No estimate for', 'تعذر تسعير الرمز')} <bdi>{unresolved}</bdi>
    <a href="#workbench" onClick={open}>{t('Choose a customs code', 'اختر رمزاً جمركياً')}</a>
  </div>;
  const gross = calc.embeddedEmissions;
  const share = gross > 0 ? Math.min(1, Math.max(0, calc.chargeableEmissions / gross)) : 0;
  return <section className="tl-hero-visual bill" aria-label={t('Single shipment', 'شحنة واحدة')}>
    <div className="bill-options">
      {examples.map(([cn,en,arabic]) => <button key={cn} type="button"
        aria-pressed={cn===code.code_digits} onClick={() => select(cn)}>{t(en,arabic)}</button>)}
    </div>
    <div className="bill-row mono"><bdi>CN {code.cn_code}</bdi>
      <span>{t('One shipment', 'شحنة واحدة')} · <bdi>{number(tonnes)} t</bdi></span>
    </div>
    <Freighter />
    <div aria-live="polite" aria-atomic="true">
      <div className="bill-row"><span>{t('Estimated CBAM cost', 'تكلفة الكربون التقديرية')}</span><strong>{year}</strong></div>
      <bdi className="bill-total mono" dir="ltr">€{number(calc.liabilityEur)}</bdi>
      <div className="bill-basis">
        <bdi dir="ltr">{number(calc.chargeableEmissions)} tCO₂e × €{number(etsEur)}/tCO₂e</bdi>
        <span>{t('Assumed price', 'سعر مفترض')}</span>
      </div>
      <div className="bill-origin">{code.egypt_specific
        ? t('Egypt-specific default', 'القيمة الافتراضية الخاصة بمصر')
        : t('No Egypt default for this code. The estimate uses the EU fallback.', 'لا توجد قيمة خاصة بمصر لهذا البند. يعتمد التقدير على القيمة البديلة للاتحاد الأوروبي.')}</div>
    </div>
    <label className="bill-year">
      {t('Change year', 'غيّر السنة')}
      <input type="range" min="2026" max="2034" step="1" value={year} onChange={e=>setYear(Number(e.target.value))} />
    </label>
    <div className="bill-row">{t('Emissions with mark-up', 'الانبعاثات بعد الزيادة')}<bdi>{number(gross)} tCO₂e</bdi></div>
    <div className="bill-bar" aria-hidden="true"><i style={{transform: `scaleX(${share})`}}/></div>
    <div className="bill-row">
      <span>{t('Chargeable','خاضعة للرسوم')} <bdi>{number(calc.chargeableEmissions)}</bdi></span>
      <span>{t('Free allocation','تخصيص مجاني')} <bdi>{number(calc.freeAllocation)}</bdi></span>
    </div>
    <small>{t('Before credit for carbon already paid in the country of origin.', 'قبل خصم أي سعر كربون مدفوع في بلد المنشأ.')}
    {year>=2031 && year<=2033 && t(' Assumes 2030 benchmarks.', ' نفترض استمرار معايير عام 2030.')}
    {year===2034 && t(' Free allocation falls to zero. The 2030 benchmark no longer affects the result.', ' ينخفض التخصيص المجاني إلى صفر، فلا يؤثّر معيار عام 2030 في النتيجة.')}</small>
  </section>;
}
