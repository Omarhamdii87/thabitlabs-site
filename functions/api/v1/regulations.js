import regs from "../../_data/egypt_electricity_regulations.js";

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const q = (url.searchParams.get("q") || "").trim().toLowerCase();
  const year = (url.searchParams.get("year") || "").trim();
  const tier = context.data?.tier || "open_core";
  const maxLimit = context.data?.maxLimit || 25;
  const reqLimit = parseInt(url.searchParams.get("limit") || String(maxLimit), 10);
  const limit = Math.min(maxLimit, Math.max(1, Number.isFinite(reqLimit) ? reqLimit : maxLimit));

  let docs = regs.documents;
  if (year) {
    docs = docs.filter((d) => String(d.year) === year);
  }
  if (q) {
    docs = docs.filter(
      (d) =>
        (d.title_ar || "").toLowerCase().includes(q) ||
        (d.title_en || "").toLowerCase().includes(q) ||
        (d.topic_tags || "").toLowerCase().includes(q) ||
        (d.id || "").toLowerCase().includes(q)
    );
  }

  return new Response(
    JSON.stringify({
      meta: {
        dataset: regs.dataset,
        regulator: regs.regulator,
        total_dataset_docs: regs.count,
        total_matches: docs.length,
        returned: Math.min(limit, docs.length),
        tier,
      },
      data: docs.slice(0, limit),
    }),
    { status: 200, headers: { "Content-Type": "application/json; charset=utf-8" } }
  );
}
