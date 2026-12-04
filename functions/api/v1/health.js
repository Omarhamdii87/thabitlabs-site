import manifest from "../../_data/manifest.js";

export async function onRequestGet(context) {
  const tier = context.data?.tier || "open_core";
  return new Response(
    JSON.stringify({
      status: "ok",
      publisher: manifest.publisher,
      api_version: manifest.api_version,
      tier,
      built_at: manifest.built_at,
      datasets: manifest.datasets,
      openapi: "/api/v1/openapi.json",
    }),
    { status: 200, headers: { "Content-Type": "application/json; charset=utf-8" } }
  );
}
