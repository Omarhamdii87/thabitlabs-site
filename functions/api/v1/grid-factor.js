import grid from "../../_data/egypt_grid_factors.js";

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const seriesId = (url.searchParams.get("series_id") || "").trim().toLowerCase();
  const source = (url.searchParams.get("source") || "").trim().toLowerCase();
  const period = (url.searchParams.get("period") || "").trim().toLowerCase();
  const boundary = (url.searchParams.get("boundary") || "").trim().toLowerCase();
  const tier = context.data?.tier || "open_core";

  let rows = grid.series;
  if (seriesId) rows = rows.filter((r) => r.series_id.toLowerCase() === seriesId);
  if (source) rows = rows.filter((r) => r.source.toLowerCase().includes(source));
  if (period) rows = rows.filter((r) => r.period.toLowerCase().includes(period));
  if (boundary) rows = rows.filter((r) => r.boundary.toLowerCase().includes(boundary));

  return new Response(
    JSON.stringify({
      meta: {
        dataset: grid.dataset,
        country: grid.country,
        methodology_url: grid.methodology_url,
        baseline_use: grid.baseline_use,
        recommended_baseline_id: grid.recommended_baseline_id,
        recommended_baseline_in_results: rows.some(
          (row) => row.series_id === grid.recommended_baseline_id
        ),
        total_matches: rows.length,
        tier,
      },
      data: rows,
    }),
    { status: 200, headers: { "Content-Type": "application/json; charset=utf-8" } }
  );
}
