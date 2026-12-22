import React, { useEffect, useRef, useState } from 'react';

// Never report success before the browser has accepted the write.
export function useCopy() {
  const [result, setResult] = useState(null);
  const sequence = useRef(0);
  useEffect(() => () => { sequence.current++; }, []);
  useEffect(() => {
    if (!result?.ok) return;
    const timer = setTimeout(() => setResult(null), 2200);
    return () => clearTimeout(timer);
  }, [result]);
  async function copy(text) {
    const ticket = ++sequence.current;
    setResult(null);
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch { /* Leave the text available for manual copying. */ }
    if (ticket === sequence.current) setResult({text, ok});
  }
  return {
    copy,
    copied: text => Boolean(result?.ok && result.text === text),
    blocked: text => Boolean(result && !result.ok && result.text === text),
  };
}

export function ManualCopy({text, ar}) {
  return (
    <label className="tl-field" role="group">
      <span role="status">{ar ? 'تعذّر النسخ التلقائي. حدّد النص وانسخه يدويًا.' : 'Automatic copy failed. Select the text and copy it manually.'}</span>
      <textarea className="tl-textarea" dir="auto" readOnly rows={5} value={text}
        onFocus={event => event.currentTarget.select()} />
    </label>
  );
}
