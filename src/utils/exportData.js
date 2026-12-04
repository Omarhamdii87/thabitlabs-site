/**
 * SSR-safe institutional data export helpers (RFC 4180 CSV with UTF-8 BOM, JSON, Audit Print).
 */

function isBrowser() {
  return typeof window !== 'undefined' && typeof document !== 'undefined';
}

function ensureExtension(filename, ext) {
  const safe = String(filename || 'thabit-export').trim() || 'thabit-export';
  const normalizedExt = ext.startsWith('.') ? ext : `.${ext}`;
  return safe.toLowerCase().endsWith(normalizedExt.toLowerCase())
    ? safe
    : `${safe}${normalizedExt}`;
}

/**
 * Escapes a single cell according to RFC 4180.
 */
export function escapeCsvCell(value) {
  if (value === null || value === undefined) return '';
  let str;
  if (value instanceof Date) {
    str = value.toISOString();
  } else if (typeof value === 'object') {
    str = JSON.stringify(value);
  } else {
    str = String(value);
  }
  const needsQuotes = /[",\r\n]/.test(str);
  if (!needsQuotes) return str;
  return `"${str.replace(/"/g, '""')}"`;
}

/**
 * Builds a complete UTF-8 BOM RFC 4180 CSV string (pure, SSR-safe).
 */
export function buildCsvString(headers = [], rows = []) {
  const lines = [];
  if (Array.isArray(headers) && headers.length > 0) {
    lines.push(headers.map(escapeCsvCell).join(','));
  }
  if (Array.isArray(rows)) {
    for (const row of rows) {
      if (Array.isArray(row)) {
        lines.push(row.map(escapeCsvCell).join(','));
      } else if (row && typeof row === 'object' && Array.isArray(headers) && headers.length > 0) {
        lines.push(headers.map((h) => escapeCsvCell(row[h])).join(','));
      }
    }
  }
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

function triggerBlobDownload(blob, filename) {
  if (!isBrowser() || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
    return false;
  }
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => {
    URL.revokeObjectURL(objectUrl);
  }, 1000);
  return true;
}

/**
 * Triggers a browser download of an RFC 4180 CSV file prefixed with UTF-8 BOM (\uFEFF)
 * so Arabic and Unicode columns open cleanly in Microsoft Excel.
 */
export function downloadCsv(filename, headers, rows) {
  if (!isBrowser()) return false;
  const csvText = buildCsvString(headers, rows);
  const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
  return triggerBlobDownload(blob, ensureExtension(filename, '.csv'));
}

/**
 * Triggers a browser download of a formatted JSON audit payload.
 */
export function downloadJson(filename, payload) {
  if (!isBrowser()) return false;
  const jsonText = JSON.stringify(payload, null, 2);
  const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8;' });
  return triggerBlobDownload(blob, ensureExtension(filename, '.json'));
}

/**
 * Invokes browser print dialog for audit sheet export (SSR-safe).
 */
export function triggerAuditPrint() {
  if (!isBrowser() || typeof window.print !== 'function') {
    return false;
  }
  window.print();
  return true;
}
