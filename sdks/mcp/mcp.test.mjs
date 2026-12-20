import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createThabitClient } from "../js/thabitlabs.mjs";
import {
  createMcpHandler,
  PROTOCOL_VERSION,
  SERVER_INFO,
  TOOLS,
} from "./thabit-mcp-server.mjs";

const SERVER_PATH = fileURLToPath(new URL("./thabit-mcp-server.mjs", import.meta.url));

function makeStubClient(responses = {}) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    const parsed = new URL(url);
    const entry = responses[parsed.pathname] || { status: 200, body: { status: "ok" } };
    const status = entry.status ?? 200;
    return {
      ok: status >= 200 && status < 300,
      status,
      statusText: entry.statusText || (status === 200 ? "OK" : "Error"),
      async text() {
        return JSON.stringify(entry.body);
      },
    };
  };
  return {
    client: createThabitClient({
      baseUrl: "https://thabitlabs.com",
      apiKey: "tl_test_mcp_key",
      fetchImpl,
    }),
    calls,
  };
}

test("initialize, notifications/initialized, and ping follow MCP 2024-11-05", async () => {
  const { client } = makeStubClient();
  const handler = createMcpHandler(client);

  const initRes = await handler.handleMessage({
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: {
      protocolVersion: "2024-11-05",
      capabilities: {},
      clientInfo: { name: "test-client", version: "0.1.0" },
    },
  });

  assert.equal(initRes.jsonrpc, "2.0");
  assert.equal(initRes.id, 1);
  assert.equal(initRes.result.protocolVersion, PROTOCOL_VERSION);
  assert.deepEqual(initRes.result.serverInfo, SERVER_INFO);
  assert.deepEqual(initRes.result.capabilities, { tools: {} });

  const notifRes = await handler.handleMessage({
    jsonrpc: "2.0",
    method: "notifications/initialized",
  });
  assert.equal(notifRes, null);

  const pingRes = await handler.handleMessage({
    jsonrpc: "2.0",
    id: 2,
    method: "ping",
  });
  assert.deepEqual(pingRes, { jsonrpc: "2.0", id: 2, result: {} });
});

test("tools/list exposes all 5 read-only Thabit Labs tools with valid JSON schemas", async () => {
  const { client } = makeStubClient();
  const handler = createMcpHandler(client);

  const res = await handler.handleMessage({
    jsonrpc: "2.0",
    id: 3,
    method: "tools/list",
  });

  assert.equal(res.id, 3);
  assert.equal(res.result.tools.length, 5);
  assert.deepEqual(
    res.result.tools.map((t) => t.name),
    [
      "thabit_health",
      "thabit_cbam_search",
      "thabit_cbam_calc",
      "thabit_grid_factor",
      "thabit_egypt_regulations",
    ]
  );

  for (const tool of res.result.tools) {
    assert.equal(typeof tool.description, "string");
    assert.ok(tool.description.length > 20);
    assert.equal(tool.inputSchema.type, "object");
    assert.equal(typeof tool.inputSchema.properties, "object");
    assert.equal(tool.annotations.readOnlyHint, true);
  }

  const cbamSearch = res.result.tools.find((t) => t.name === "thabit_cbam_search");
  assert.deepEqual(
    Object.keys(cbamSearch.inputSchema.properties).sort(),
    ["egypt_only", "ets_eur", "limit", "q", "sector", "tonnes", "year"]
  );

  const cbamCalc = res.result.tools.find((t) => t.name === "thabit_cbam_calc");
  assert.deepEqual(
    Object.keys(cbamCalc.inputSchema.properties).sort(),
    ["actual_intensity", "cn", "ets_eur", "tonnes"]
  );
  assert.deepEqual(cbamCalc.inputSchema.required, ["cn"]);

  const gridTool = res.result.tools.find((t) => t.name === "thabit_grid_factor");
  assert.deepEqual(
    Object.keys(gridTool.inputSchema.properties).sort(),
    ["boundary", "period", "series_id", "source"]
  );

  const regsTool = res.result.tools.find((t) => t.name === "thabit_egypt_regulations");
  assert.deepEqual(
    Object.keys(regsTool.inputSchema.properties).sort(),
    ["limit", "q", "year"]
  );
  assert.equal(TOOLS.length, 5);
});

test("tools/call executes thabit_cbam_calc and forwards query params and API key", async () => {
  const mockPayload = {
    status: "ok",
    cn: "72142000",
    meta: {
      cumulative_2026_2034_default_eur: 16210440,
      cumulative_avoidable_markup_eur: 3647349,
    },
    schedule: [{ year: 2026, default_eur: 74925 }],
  };
  const { client, calls } = makeStubClient({
    "/api/v1/cbam-calc": { status: 200, body: mockPayload },
  });
  const handler = createMcpHandler(client);

  const res = await handler.handleMessage({
    jsonrpc: "2.0",
    id: 10,
    method: "tools/call",
    params: {
      name: "thabit_cbam_calc",
      arguments: { cn: "72142000", tonnes: 10000, ets_eur: 75 },
    },
  });

  assert.equal(res.id, 10);
  assert.equal(res.result.isError, false);
  assert.equal(res.result.content[0].type, "text");
  const parsedBody = JSON.parse(res.result.content[0].text);
  assert.equal(parsedBody.meta.cumulative_avoidable_markup_eur, 3647349);

  assert.equal(calls.length, 1);
  const url = new URL(calls[0].url);
  assert.equal(url.pathname, "/api/v1/cbam-calc");
  assert.equal(url.searchParams.get("cn"), "72142000");
  assert.equal(url.searchParams.get("tonnes"), "10000");
  assert.equal(url.searchParams.get("ets_eur"), "75");
  assert.equal(calls[0].init.headers["X-API-Key"], "tl_test_mcp_key");
});

test("tools/call executes thabit_grid_factor, thabit_health, thabit_cbam_search, and thabit_egypt_regulations", async () => {
  const { client, calls } = makeStubClient({
    "/api/v1/grid-factor": {
      status: 200,
      body: { data: [{ series_id: "eehc_printed_2024_25", g_per_kwh: 380.86 }] },
    },
    "/api/v1/health": {
      status: 200,
      body: { status: "ok", api_version: "1.1.0", records: { cbam: 260, grid_factors: 17, regulations: 149 } },
    },
    "/api/v1/cbam": {
      status: 200,
      body: { meta: { total_matches: 61 }, data: [{ cn: "7214 20 00" }] },
    },
    "/api/v1/regulations": {
      status: 200,
      body: { meta: { returned: 2 }, data: [{ id: "reg-1" }] },
    },
  });
  const handler = createMcpHandler(client);

  const gridRes = await handler.handleMessage({
    jsonrpc: "2.0",
    id: 11,
    method: "tools/call",
    params: {
      name: "thabit_grid_factor",
      arguments: { series_id: "eehc_printed_2024_25", source: "eehc", period: "2024/25" },
    },
  });
  assert.equal(gridRes.result.isError, false);
  assert.equal(JSON.parse(gridRes.result.content[0].text).data[0].g_per_kwh, 380.86);

  const healthRes = await handler.handleMessage({
    jsonrpc: "2.0",
    id: 12,
    method: "tools/call",
    params: { name: "thabit_health", arguments: {} },
  });
  assert.equal(JSON.parse(healthRes.result.content[0].text).records.cbam, 260);

  const searchRes = await handler.handleMessage({
    jsonrpc: "2.0",
    id: 13,
    method: "tools/call",
    params: {
      name: "thabit_cbam_search",
      arguments: { q: "7214", sector: "iron_steel", egypt_only: true, year: 2030, tonnes: 5000, ets_eur: 80, limit: 10 },
    },
  });
  assert.equal(JSON.parse(searchRes.result.content[0].text).meta.total_matches, 61);

  const regsRes = await handler.handleMessage({
    jsonrpc: "2.0",
    id: 14,
    method: "tools/call",
    params: {
      name: "thabit_egypt_regulations",
      arguments: { q: "net_metering", year: 2025, limit: 5 },
    },
  });
  assert.equal(JSON.parse(regsRes.result.content[0].text).meta.returned, 2);
  assert.equal(calls.length, 4);
});

test("unknown tool, invalid JSON, unknown method, and upstream API errors return clean JSON-RPC responses", async () => {
  const { client } = makeStubClient({
    "/api/v1/cbam-calc": { status: 404, statusText: "Not Found", body: { error: "CN code not found." } },
  });
  const handler = createMcpHandler(client);

  const unknownTool = await handler.handleMessage({
    jsonrpc: "2.0",
    id: 20,
    method: "tools/call",
    params: { name: "thabit_nonexistent", arguments: {} },
  });
  assert.equal(unknownTool.id, 20);
  assert.equal(unknownTool.error.code, -32602);
  assert.match(unknownTool.error.message, /Unknown tool: thabit_nonexistent/);

  const unknownMethod = await handler.handleMessage({
    jsonrpc: "2.0",
    id: 21,
    method: "resources/list",
  });
  assert.equal(unknownMethod.error.code, -32601);

  const parseErr = await handler.handleLine("{not-valid-json");
  assert.equal(parseErr.error.code, -32700);
  assert.equal(parseErr.id, null);

  const upstreamErr = await handler.handleMessage({
    jsonrpc: "2.0",
    id: 22,
    method: "tools/call",
    params: { name: "thabit_cbam_calc", arguments: { cn: "99999999" } },
  });
  assert.equal(upstreamErr.result.isError, true);
  const parsedErr = JSON.parse(upstreamErr.result.content[0].text);
  assert.equal(parsedErr.status, 404);
  assert.match(parsedErr.error, /CN code not found/);
});

test("real child_process stdio JSON-RPC round-trip works 100% offline with zero stray stdout logs", async () => {
  const mockServer = http.createServer((req, res) => {
    const reqUrl = new URL(req.url, "http://127.0.0.1");
    res.setHeader("Content-Type", "application/json");
    if (reqUrl.pathname === "/api/v1/grid-factor") {
      res.end(
        JSON.stringify({
          status: "ok",
          api_key_received: req.headers["x-api-key"] || null,
          data: [{ series_id: "eehc_printed_2024_25", g_per_kwh: 380.86 }],
        })
      );
      return;
    }
    res.statusCode = 404;
    res.end(JSON.stringify({ error: "Not found" }));
  });

  await new Promise((resolve) => mockServer.listen(0, "127.0.0.1", resolve));
  const { port } = mockServer.address();

  try {
    const child = spawn(process.execPath, [SERVER_PATH], {
      stdio: ["pipe", "pipe", "pipe"],
      env: {
        ...process.env,
        THABIT_BASE_URL: `http://127.0.0.1:${port}`,
        THABIT_API_KEY: "tl_stdio_test_key",
      },
    });

    let stdoutBuf = "";
    let stderrBuf = "";
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk) => {
      stdoutBuf += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderrBuf += chunk;
    });

    const requests = [
      { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2024-11-05" } },
      { jsonrpc: "2.0", method: "notifications/initialized" },
      { jsonrpc: "2.0", id: 2, method: "ping" },
      { jsonrpc: "2.0", id: 3, method: "tools/list" },
      {
        jsonrpc: "2.0",
        id: 4,
        method: "tools/call",
        params: { name: "thabit_grid_factor", arguments: { source: "eehc" } },
      },
      {
        jsonrpc: "2.0",
        id: 5,
        method: "tools/call",
        params: { name: "unknown_tool", arguments: {} },
      },
    ];

    for (const req of requests) {
      child.stdin.write(`${JSON.stringify(req)}\n`);
    }
    child.stdin.end();

    const exitCode = await new Promise((resolve, reject) => {
      child.on("error", reject);
      child.on("close", resolve);
    });

    assert.equal(exitCode, 0);
    assert.equal(stderrBuf, "");

    const lines = stdoutBuf
      .trim()
      .split(/\r?\n/)
      .filter(Boolean);
    assert.equal(lines.length, 5);

    const responses = lines.map((line) => JSON.parse(line));
    assert.equal(responses[0].id, 1);
    assert.equal(responses[0].result.protocolVersion, "2024-11-05");
    assert.equal(responses[0].result.serverInfo.name, "thabit-labs-climate-mcp");

    assert.equal(responses[1].id, 2);
    assert.deepEqual(responses[1].result, {});

    assert.equal(responses[2].id, 3);
    assert.equal(responses[2].result.tools.length, 5);

    assert.equal(responses[3].id, 4);
    assert.equal(responses[3].result.isError, false);
    const gridPayload = JSON.parse(responses[3].result.content[0].text);
    assert.equal(gridPayload.api_key_received, "tl_stdio_test_key");
    assert.equal(gridPayload.data[0].g_per_kwh, 380.86);

    assert.equal(responses[4].id, 5);
    assert.equal(responses[4].error.code, -32602);
  } finally {
    await new Promise((resolve) => mockServer.close(resolve));
  }
});
