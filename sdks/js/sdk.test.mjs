import test from "node:test";
import assert from "node:assert/strict";
import { createThabitClient, ThabitApiError } from "./thabitlabs.mjs";

function makeStubFetch(payload, { status = 200, statusText = "OK", rawText = null } = {}) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    return {
      ok: status >= 200 && status < 300,
      status,
      statusText,
      async text() {
        return rawText !== null ? rawText : JSON.stringify(payload);
      },
    };
  };
  return { fetchImpl, calls };
}

test("health() calls /api/v1/health without X-API-Key by default", async () => {
  const { fetchImpl, calls } = makeStubFetch({ status: "ok", api_version: "1.1.0" });
  const client = createThabitClient({ baseUrl: "https://thabitlabs.com/", fetchImpl });
  const res = await client.health();

  assert.equal(res.status, "ok");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://thabitlabs.com/api/v1/health");
  assert.equal(calls[0].init.method, "GET");
  assert.equal(calls[0].init.headers.Accept, "application/json");
  assert.equal(calls[0].init.headers["X-API-Key"], undefined);
});

test("cbam() encodes query params and forwards X-API-Key header", async () => {
  const { fetchImpl, calls } = makeStubFetch({ meta: { total_matches: 61 }, data: [] });
  const client = createThabitClient({ apiKey: "tl_pro_live_999", fetchImpl });
  const res = await client.cbam({
    q: "7214",
    sector: "steel",
    egyptOnly: true,
    year: 2030,
    tonnes: 10000,
    etsEur: 80,
    limit: 100,
  });

  assert.equal(res.meta.total_matches, 61);
  const url = new URL(calls[0].url);
  assert.equal(url.pathname, "/api/v1/cbam");
  assert.equal(url.searchParams.get("q"), "7214");
  assert.equal(url.searchParams.get("sector"), "steel");
  assert.equal(url.searchParams.get("egypt_only"), "true");
  assert.equal(url.searchParams.get("year"), "2030");
  assert.equal(url.searchParams.get("tonnes"), "10000");
  assert.equal(url.searchParams.get("ets_eur"), "80");
  assert.equal(url.searchParams.get("limit"), "100");
  assert.equal(calls[0].init.headers["X-API-Key"], "tl_pro_live_999");
});

test("cbamCalc() calls /api/v1/cbam-calc with CN, tonnes, and ets_eur", async () => {
  const { fetchImpl, calls } = makeStubFetch({
    status: "ok",
    meta: { cumulative_avoidable_markup_eur: 356614.2 },
    schedule: [{ year: 2026 }],
  });
  const client = createThabitClient({ fetchImpl });
  const res = await client.cbamCalc({ cn: "72142000", tonnes: 10000, etsEur: 75 });

  const url = new URL(calls[0].url);
  assert.equal(url.pathname, "/api/v1/cbam-calc");
  assert.equal(url.searchParams.get("cn"), "72142000");
  assert.equal(url.searchParams.get("tonnes"), "10000");
  assert.equal(url.searchParams.get("ets_eur"), "75");
  assert.equal(res.meta.cumulative_avoidable_markup_eur, 356614.2);
});

test("gridFactor() encodes series_id, source, period, and omits empty boundary", async () => {
  const { fetchImpl, calls } = makeStubFetch({
    meta: { total_matches: 1 },
    data: [{ g_per_kwh: 380.86 }],
  });
  const client = createThabitClient({ fetchImpl });
  const res = await client.gridFactor({
    seriesId: "eehc_printed_2024_25",
    source: "eehc",
    period: "2024/25",
  });

  const url = new URL(calls[0].url);
  assert.equal(url.pathname, "/api/v1/grid-factor");
  assert.equal(url.searchParams.get("series_id"), "eehc_printed_2024_25");
  assert.equal(url.searchParams.get("source"), "eehc");
  assert.equal(url.searchParams.get("period"), "2024/25");
  assert.equal(url.searchParams.has("boundary"), false);
  assert.equal(res.data[0].g_per_kwh, 380.86);
});

test("regulations() encodes UTF-8 Arabic search queries and year", async () => {
  const { fetchImpl, calls } = makeStubFetch({ meta: { returned: 2 }, data: [{ id: "r1" }] });
  const client = createThabitClient({ fetchImpl });
  const res = await client.regulations({ q: "اتفاقية", year: 2025, limit: 5 });

  const url = new URL(calls[0].url);
  assert.equal(url.pathname, "/api/v1/regulations");
  assert.equal(url.searchParams.get("q"), "اتفاقية");
  assert.equal(url.searchParams.get("year"), "2025");
  assert.equal(url.searchParams.get("limit"), "5");
  assert.equal(res.meta.returned, 2);
});

test("HTTP error responses throw ThabitApiError with status and parsed payload", async () => {
  const { fetchImpl } = makeStubFetch(
    { error: "Invalid X-API-Key." },
    { status: 401, statusText: "Unauthorized" }
  );
  const client = createThabitClient({ apiKey: "wrong_key", fetchImpl });

  await assert.rejects(
    () => client.cbam({ limit: 100 }),
    (err) => {
      assert.ok(err instanceof ThabitApiError);
      assert.equal(err.status, 401);
      assert.match(err.message, /Invalid X-API-Key/);
      assert.deepEqual(err.payload, { error: "Invalid X-API-Key." });
      return true;
    }
  );
});
