#!/usr/bin/env node
/**
 * Official zero-dependency Model Context Protocol (MCP) stdio JSON-RPC 2.0 server
 * for the Thabit Labs MENA Climate Data Platform Edge REST API v1.2.
 *
 * Compatible with Node.js 18+ and MCP clients (Claude Desktop, Cursor, Antigravity).
 * Never writes diagnostic logs to stdout; stdout is reserved strictly for JSON-RPC frames.
 *
 * Optional environment variables:
 *   THABIT_API_KEY   Commercial Pro API key sent via X-API-Key
 *   THABIT_BASE_URL  Override API origin (default: https://thabitlabs.com)
 */

import readline from "node:readline";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createThabitClient, DEFAULT_BASE_URL } from "../js/thabitlabs.mjs";

export const PROTOCOL_VERSION = "2024-11-05";

export const SERVER_INFO = Object.freeze({
  name: "thabit-labs-climate-mcp",
  version: "1.0.0",
});

export const TOOLS = Object.freeze([
  {
    name: "thabit_health",
    description:
      "Return Thabit Labs Edge REST API runtime status, version, active tier, and compiled record counts across CBAM, Egypt grid emission factors, and EgyptERA regulations.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
  },
  {
    name: "thabit_cbam_search",
    description:
      "Search 260 compiled EU CBAM Combined Nomenclature (CN) codes (including 61 Egypt-specific defaults) and compute single-year EUR liability.",
    inputSchema: {
      type: "object",
      properties: {
        q: {
          type: "string",
          description: "Free-text search term or 4 to 8 digit CN code prefix (for example '7214' or 'cement').",
        },
        sector: {
          type: "string",
          description: "Sector filter such as 'iron_steel', 'cement', 'aluminium', or 'fertilisers'.",
        },
        egypt_only: {
          type: "boolean",
          description: "When true, return only Egypt-specific European Commission default rows.",
        },
        year: {
          type: "integer",
          minimum: 2026,
          maximum: 2034,
          description: "EU CBAM statutory compliance year between 2026 and 2034 (default: 2026).",
        },
        tonnes: {
          type: "number",
          minimum: 0,
          description: "Annual export volume in metric tonnes for liability calculation.",
        },
        ets_eur: {
          type: "number",
          minimum: 0,
          description: "EU ETS carbon price assumption in EUR per tCO2e (default: 75).",
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 500,
          description: "Maximum rows to return (public tier up to 25, Pro tier up to 500).",
        },
      },
      additionalProperties: false,
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
  },
  {
    name: "thabit_cbam_calc",
    description:
      "Compute the full 9-year (2026 to 2034) EU CBAM EUR liability schedule and avoidable default mark-up penalty for a specific CN code.",
    inputSchema: {
      type: "object",
      properties: {
        cn: {
          type: "string",
          description: "8-digit Combined Nomenclature code (for example '72142000' or '25232900').",
        },
        tonnes: {
          type: "number",
          minimum: 0,
          description: "Annual export volume in metric tonnes (default: 10000).",
        },
        ets_eur: {
          type: "number",
          minimum: 0,
          description: "EU ETS carbon price in EUR per tCO2e (default: 75).",
        },
        actual_intensity: {
          type: "number",
          minimum: 0,
          description: "Optional verified plant emission intensity in tCO2e per tonne to compare against statutory defaults.",
        },
      },
      required: ["cn"],
      additionalProperties: false,
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
  },
  {
    name: "thabit_grid_factor",
    description:
      "Retrieve 17 reconciled Egypt electricity grid emission factor series across EEHC official reports, UNFCCC IFI Harmonised Grid v2.0, and Ember life-cycle averages.",
    inputSchema: {
      type: "object",
      properties: {
        series_id: {
          type: "string",
          description: "Exact series identifier (for example 'eehc_printed_2024_25').",
        },
        source: {
          type: "string",
          description: "Source filter such as 'eehc', 'ifi', or 'ember'.",
        },
        period: {
          type: "string",
          description: "Reporting period filter such as '2024/25' or '2024'.",
        },
        boundary: {
          type: "string",
          description: "Accounting boundary filter such as 'co2_only' or 'co2e_lifecycle'.",
        },
      },
      additionalProperties: false,
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
  },
  {
    name: "thabit_egypt_regulations",
    description:
      "Search 149 indexed EgyptERA circulars, model power purchase agreements, net metering rules, and regulatory PDFs in English or Arabic.",
    inputSchema: {
      type: "object",
      properties: {
        q: {
          type: "string",
          description: "Search query in English or Arabic (for example 'net_metering' or 'اتفاقية').",
        },
        year: {
          type: ["integer", "string"],
          description: "Publication year filter (for example 2025).",
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 500,
          description: "Maximum regulatory records to return (default: 25).",
        },
      },
      additionalProperties: false,
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
  },
]);

const TOOL_NAMES = new Set(TOOLS.map((t) => t.name));

function jsonRpcResult(id, result) {
  return { jsonrpc: "2.0", id, result };
}

function jsonRpcError(id, code, message, data) {
  const err = { code, message };
  if (data !== undefined) {
    err.data = data;
  }
  return { jsonrpc: "2.0", id, error: err };
}

function asObject(input) {
  return input && typeof input === "object" && !Array.isArray(input) ? input : {};
}

/**
 * Create an in-process JSON-RPC 2.0 MCP message handler backed by a Thabit Labs API client.
 *
 * @param {ReturnType<typeof createThabitClient>} [client]
 */
export function createMcpHandler(client) {
  const api =
    client ||
    createThabitClient({
      baseUrl: process.env.THABIT_BASE_URL || DEFAULT_BASE_URL,
      apiKey: process.env.THABIT_API_KEY || undefined,
    });

  async function executeTool(name, rawArgs) {
    const args = asObject(rawArgs);
    switch (name) {
      case "thabit_health":
        return api.health();
      case "thabit_cbam_search":
        return api.cbam({
          q: args.q,
          sector: args.sector,
          egypt_only: args.egypt_only,
          year: args.year,
          tonnes: args.tonnes,
          ets_eur: args.ets_eur,
          limit: args.limit,
        });
      case "thabit_cbam_calc":
        return api.cbamCalc({
          cn: args.cn,
          tonnes: args.tonnes,
          ets_eur: args.ets_eur,
          actual_intensity: args.actual_intensity,
        });
      case "thabit_grid_factor":
        return api.gridFactor({
          series_id: args.series_id,
          source: args.source,
          period: args.period,
          boundary: args.boundary,
        });
      case "thabit_egypt_regulations":
        return api.regulations({
          q: args.q,
          year: args.year,
          limit: args.limit,
        });
      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  }

  /**
   * Handle a single parsed JSON-RPC 2.0 request or notification object.
   * Returns a JSON-RPC response object, or null for notifications that expect no reply.
   *
   * @param {unknown} message
   * @returns {Promise<object | null>}
   */
  async function handleMessage(message) {
    if (!message || typeof message !== "object" || Array.isArray(message)) {
      return jsonRpcError(null, -32600, "Invalid Request: expected JSON object.");
    }

    const { jsonrpc, id, method, params } = message;
    const isNotification = id === undefined;

    if (jsonrpc !== "2.0" || typeof method !== "string" || !method) {
      return jsonRpcError(isNotification ? null : id, -32600, "Invalid Request: missing jsonrpc '2.0' or method.");
    }

    if (method === "notifications/initialized" || method === "notifications/cancelled") {
      return isNotification ? null : jsonRpcResult(id, {});
    }

    if (method === "initialize") {
      return jsonRpcResult(id, {
        protocolVersion: PROTOCOL_VERSION,
        serverInfo: { ...SERVER_INFO },
        capabilities: { tools: {} },
      });
    }

    if (method === "ping") {
      return jsonRpcResult(id, {});
    }

    if (method === "tools/list") {
      return jsonRpcResult(id, { tools: TOOLS });
    }

    if (method === "tools/call") {
      const callParams = asObject(params);
      const toolName = callParams.name;
      if (typeof toolName !== "string" || !toolName) {
        return jsonRpcError(id, -32602, "Invalid params: 'name' string is required.");
      }
      if (!TOOL_NAMES.has(toolName)) {
        return jsonRpcError(id, -32602, `Unknown tool: ${toolName}`);
      }

      try {
        const data = await executeTool(toolName, callParams.arguments);
        return jsonRpcResult(id, {
          content: [
            {
              type: "text",
              text: JSON.stringify(data, null, 2),
            },
          ],
          isError: false,
        });
      } catch (err) {
        const payload = {
          error: err instanceof Error ? err.message : String(err),
          status: err && typeof err === "object" && "status" in err ? err.status : null,
        };
        return jsonRpcResult(id, {
          content: [
            {
              type: "text",
              text: JSON.stringify(payload, null, 2),
            },
          ],
          isError: true,
        });
      }
    }

    if (isNotification) {
      return null;
    }

    return jsonRpcError(id, -32601, `Method not found: ${method}`);
  }

  /**
   * Parse and handle a single newline-delimited JSON-RPC string.
   *
   * @param {string} line
   * @returns {Promise<object | null>}
   */
  async function handleLine(line) {
    const trimmed = String(line ?? "").trim();
    if (!trimmed) return null;

    let parsed;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return jsonRpcError(null, -32700, "Parse error: invalid JSON.");
    }

    return handleMessage(parsed);
  }

  return {
    handleMessage,
    handleLine,
    tools: TOOLS,
    serverInfo: SERVER_INFO,
    protocolVersion: PROTOCOL_VERSION,
  };
}

/**
 * Start a newline-delimited JSON-RPC 2.0 MCP server on stdin/stdout streams.
 */
export async function startStdioServer({
  input = process.stdin,
  output = process.stdout,
  client,
} = {}) {
  const handler = createMcpHandler(client);
  const rl = readline.createInterface({
    input,
    crlfDelay: Infinity,
  });

  for await (const line of rl) {
    const response = await handler.handleLine(line);
    if (response !== null) {
      output.write(`${JSON.stringify(response)}\n`);
    }
  }
}

function isMainModule() {
  if (typeof process.argv[1] !== "string" || !process.argv[1]) return false;
  const selfPath = resolve(fileURLToPath(import.meta.url));
  const entryPath = resolve(process.argv[1]);
  if (process.platform === "win32") {
    return selfPath.toLowerCase() === entryPath.toLowerCase();
  }
  return selfPath === entryPath;
}

if (isMainModule()) {
  startStdioServer().catch((err) => {
    process.stderr.write(`thabit-mcp-server fatal error: ${err instanceof Error ? err.message : String(err)}\n`);
    process.exitCode = 1;
  });
}

export default createMcpHandler;
