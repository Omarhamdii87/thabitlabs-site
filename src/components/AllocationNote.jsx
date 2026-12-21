import React from 'react';

export default function AllocationNote({ result, isAr }) {
  const fmt = (n) => n.toLocaleString('en-GB', { maximumFractionDigits: 6 });
  const units = isAr ? 'طن مكافئ لكل طن' : 'tCO2e/t';
  return (
    <aside className="tl-card" style={{ marginBlock: 'var(--space-4)', padding: 'var(--space-4)' }}>
      <strong>{isAr ? 'خصم التخصيص المجاني' : 'Free allocation deduction'}</strong>
      {result && (
        <>
          <p className="mono" style={{ marginBlock: 'var(--space-2)', overflowWrap: 'anywhere' }}>
            <bdi dir="ltr">{fmt(result.benchmark)} {result.benchmarkRoute} × {fmt(result.cbamFactor * 100)}% × {fmt(result.cscf)} = {fmt(result.sefa)}</bdi> {units}
          </p>
          <span className="tl-stat-sub">
            {isAr ? 'المعيار × معامل آلية الكربون × معامل التصحيح. بعد الخصم لكل طن' : 'Benchmark × CBAM factor × correction factor. Net per tonne'}
            {' '}<bdi dir="ltr">max(0, {fmt(result.effectiveIntensity)} − {fmt(result.sefa)}) = {fmt(result.netIntensity)}</bdi> {units}
          </span>
        </>
      )}
      <p className="tl-stat-sub" style={{ marginBlock: 'var(--space-2)' }}>
        {isAr
          ? 'نفترض أن سنة الاستيراد هي سنة الإنتاج. التقدير قبل خصم أي سعر كربون مدفوع في بلد المنشأ. من 2031 إلى 2033 نفترض استمرار معيار 2030 ومعامل التصحيح. ينتهي التخصيص في 2034.'
          : 'Assumes production in the import year, before credit for carbon paid abroad. The 2031 to 2033 projection holds the 2030 benchmark and correction factor constant. Free allocation ends in 2034.'}
      </p>
      <span className="tl-stat-sub">
        {isAr
          ? 'نثبت الخصم عند مقارنة كثافات مختلفة. يتطلب الحساب الفعلي بيانات المشغل عن الإنتاج والمواد الأولية. '
          : 'Intensity comparisons hold the deduction fixed. Actual allocation needs operator data on production and precursors. '}
        <a href="https://eur-lex.europa.eu/eli/reg_impl/2025/2620/oj/eng" style={{ textDecoration: 'underline' }}>
          {isAr ? 'اللائحة الأوروبية 2025/2620، الملحق' : 'EU 2025/2620, Annex points 3 to 5'}
        </a>
      </span>
    </aside>
  );
}
