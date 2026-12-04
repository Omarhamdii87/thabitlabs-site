export async function onRequest(context) {
  const { request, env, next } = context;

  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-API-Key",
    "X-Thabit-API-Version": "1.0.0",
  };

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (request.method !== "GET") {
    return new Response(
      JSON.stringify({ error: "Method not allowed. Use GET." }),
      { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" } }
    );
  }

  const providedKey = (request.headers.get("X-API-Key") || "").trim();
  const allowedKeys = String(env?.THABIT_PRO_KEYS || "")
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean);

  let tier = "open_core";
  if (providedKey) {
    if (allowedKeys.includes(providedKey)) {
      tier = "pro";
    } else {
      return new Response(
        JSON.stringify({
          error: "Invalid X-API-Key. Omit the header for the free Open-Core tier or contact billing@thabitlabs.com for a Pro key.",
        }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" } }
      );
    }
  }

  context.data = context.data || {};
  context.data.tier = tier;
  context.data.maxLimit = tier === "pro" ? 500 : 25;

  const response = await next();
  const out = new Response(response.body, response);
  for (const [k, v] of Object.entries(corsHeaders)) {
    out.headers.set(k, v);
  }
  out.headers.set("X-Thabit-Tier", tier);
  if (!out.headers.has("Cache-Control")) {
    out.headers.set("Cache-Control", "public, max-age=300");
  }
  return out;
}
