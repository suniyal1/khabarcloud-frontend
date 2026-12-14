import { editionById } from "@khabarcloud/mock-data";
import { renderPageSvg } from "@khabarcloud/print-render";
import { getSite } from "@/lib/tenant";
import { buildEdition } from "@/lib/epaper";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

/**
 * One e-paper page image (stands in for the worker's WebP in R2, PDF §10). Shared by the newspaper and magazine viewers.
 * ?locked=1 returns a content-free placeholder for paywalled pages, so locked pages never ship the story text.
 */
export async function GET(req: Request, { params }: { params: Promise<{ tenant: string; editionId: string; n: string }> }) {
  const { tenant: slug, editionId, n } = await params;
  const { db, tenant } = getSite(slug);
  const ed = editionById(db, editionId);
  const pageNo = Number.parseInt(n, 10);
  if (!ed || ed.tenantId !== tenant.id || ed.status !== "published" || !(pageNo >= 1 && pageNo <= ed.pageCount)) return new Response("Not found", { status: 404 });
  const url = new URL(req.url);
  const design = buildEdition(db, tenant, ed, url.searchParams.get("zone") ?? undefined);
  const page = design.pages[pageNo - 1]!;
  const headers = { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" };
  if (url.searchParams.get("locked") === "1") {
    const { widthMm: W, heightMm: H } = page;
    const hindi = tenant.language === "hi-IN";
    let bars = "";
    for (let y = 40; y < H - 30; y += 9) bars += `<rect x="14" y="${y}" width="${W - 28 - ((y * 7) % 60)}" height="4" rx="2" fill="#E2E8F0"/>`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 4}" height="${H * 4}"><rect width="${W}" height="${H}" fill="#fff"/><text x="14" y="22" font-size="8" font-weight="700" fill="${tenant.primaryColor}" font-family="sans-serif">${esc(tenant.nameLatin)} · ${hindi ? "पृष्ठ" : "Page"} ${pageNo}</text>${bars}<rect x="${W / 2 - 90}" y="${H / 2 - 30}" width="180" height="60" rx="6" fill="#0F172A"/><text x="${W / 2}" y="${H / 2 - 4}" font-size="11" font-weight="700" text-anchor="middle" fill="#fff" font-family="sans-serif">${hindi ? "केवल सब्सक्राइबर के लिए" : "Subscribers only"}</text><text x="${W / 2}" y="${H / 2 + 14}" font-size="7" text-anchor="middle" fill="#FCD34D" font-family="sans-serif">${hindi ? "सदस्यता लेकर पूरा ई-पेपर पढ़ें" : "Subscribe to read every page"}</text></svg>`;
    return new Response(svg, { headers });
  }
  const watermark = tenant.plan === "free" ? `${tenant.nameLatin} · KhabarCloud Free` : undefined;
  return new Response(renderPageSvg(page, { watermark }), { headers });
}
