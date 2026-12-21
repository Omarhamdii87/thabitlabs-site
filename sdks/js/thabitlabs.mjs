/**
 * Official zero-dependency ESM client for the Thabit Labs Edge REST API v1.2.
 * Compatible with Node.js 18+, Cloudflare Workers, Deno, Bun, and modern browsers.
 *
 * Documentation: https://thabitlabs.com/docs
 * OpenAPI 3.1:   https://thabitlabs.com/api/v1/openapi.json
 */

export const DEFAULT_BASE_URL = "https://thabitlabs.com";

export class ThabitApiError extends Error {
  /**
   * @param {string} message
   * @param {{ status?: number, url?: string, payload?: unknown }} [details]
   */
  constructor(message, { status = null, url = "", payload = null } = {}) {
    super(message);
    this.name = "ThabitApiError";
    this.status = status;
    this.url = url;
    this.payload = payload;
  }
}

/**
 * Create a Thabit Labs API client.
 *
 * @param {object} [options]
 * @param {string} [options.baseUrl="https://thabitlabs.com"] API origin URL.
 * @param {string} [options.apiKey] Optional commercial Pro key sent via X-API-Key.
 * @param {typeof fetch} [options.fetchImpl=globalThis.fetch] Custom fetch implementation.
 */
export function createThabitClient({
  baseUrl = DEFAULT_BASE_URL,
  apiKey,
  fetchImpl = globalThis.fetch,
} = {}) {
  if (typeof fetchImpl !== "function") {
    throw new TypeError("A valid fetch implementation is required (Node 18+, Workers, or browsers).");
  }

  const origin = String(baseUrl || DEFAULT_BASE_URL).replace(/\/+$/, "");
  const cleanKey = typeof apiKey === "string" && apiKey.trim() ? apiKey.trim() : null;

  async function request(path, params = {}) {
    const search = new URLSearchParams();
    for (const [key, val] of Object.entries(params)) {
      if (val === undefined || val === null || val === "") continue;
      search.set(key, String(val));
    }
    const qs = search.toString();
    const url = qs ? `${origin}${path}?${qs}` : `${origin}${path}`;

    const headers = { Accept: "application/json" };
    if (cleanKey) {
      headers["X-API-Key"] = cleanKey;
    }

    const res = await fetchImpl(url, { method: "GET", headers });
    const text = await res.text();
    let payload = null;
    if (text) {
      try {
        payload = JSON.parse(text);
      } catch {
        payload = text;
      }
    }

    if (!res.ok) {
      const msg =
        payload && typeof payload === "object" && "error" in payload && payload.error
          ? String(payload.error)
          : `HTTP ${res.status} ${res.statusText || "Request failed"}`.trim();
      throw new ThabitApiError(msg, { status: res.status, url, payload });
    }

    if (typeof payload === "string") {
      throw new ThabitApiError("Invalid JSON response from Thabit Labs API.", {
        status: res.status,
        url,
        payload,
      });
    }

    return payload;
  }

  return {
    /** Return edge runtime status, API version, tier, and compiled record counts. */
    health() {
      return request("/api/v1/health");
    },

    /** Query 260 EU CBAM CN codes and calculate EUR liability for a target year. */
    cbam({
      q = "",
      sector = "",
      egyptOnly = false,
      egypt_only = false,
      year = 2026,
      tonnes = 0,
      etsEur,
      ets_eur,
      limit = 25,
    } = {}) {
      const resolvedEgyptOnly = Boolean(egyptOnly || egypt_only);
      const resolvedEtsEur = etsEur ?? ets_eur ?? 75;
      const params = {
        q: String(q).trim(),
        sector: String(sector).trim(),
        year,
        ets_eur: resolvedEtsEur,
        limit,
      };
      if (resolvedEgyptOnly) {
        params.egypt_only = "true";
      }
      if (Number(tonnes) > 0) {
        params.tonnes = tonnes;
      }
      return request("/api/v1/cbam", params);
    },

    /** Compute the 9-year (2026 to 2034) EU CBAM EUR schedule, EU ETS scenarios, and intensity comparison at fixed default allocation. */
    cbamCalc({
      cn = "72142000",
      tonnes = 10000,
      etsEur,
      ets_eur,
      actualIntensity,
      actual_intensity,
    } = {}) {
      const resolvedEtsEur = etsEur ?? ets_eur ?? 75;
      const resolvedActual = actualIntensity ?? actual_intensity;
      const params = {
        cn: String(cn).trim(),
        tonnes,
        ets_eur: resolvedEtsEur,
      };
      if (resolvedActual !== undefined && resolvedActual !== null && resolvedActual !== "") {
        params.actual_intensity = resolvedActual;
      }
      return request("/api/v1/cbam-calc", params);
    },

    /** Retrieve reconciled Egypt electricity grid emission factor series. */
    gridFactor({
      seriesId = "",
      series_id = "",
      source = "",
      period = "",
      boundary = "",
    } = {}) {
      return request("/api/v1/grid-factor", {
        series_id: String(seriesId || series_id).trim(),
        source: String(source).trim(),
        period: String(period).trim(),
        boundary: String(boundary).trim(),
      });
    },

    /** Search 149 indexed EgyptERA circulars, model contracts, and regulatory PDFs. */
    regulations({ q = "", year = "", limit = 25 } = {}) {
      return request("/api/v1/regulations", {
        q: String(q).trim(),
        year: year === "" || year === null || year === undefined ? "" : String(year).trim(),
        limit,
      });
    },
  };
}

export default createThabitClient;
