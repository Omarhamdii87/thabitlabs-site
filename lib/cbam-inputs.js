export function badInput(parameter, error, extra = {}) {
  return Response.json({ error, parameter, ...extra }, { status: 400 });
}

// Only omission selects a default. Do not interpret a thousands separator as a decimal.
export function readNumber(params, key, fallback) {
  if (!params.has(key)) return fallback;
  const raw = params.get(key).trim();
  if (!/^[+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(raw)) return NaN;
  return Number(raw);
}
