import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { articleById, categoryById } from "@khabarcloud/mock-data";
import { getSite } from "@/lib/tenant";

// Auto-generated 1200×630 share card: headline + publication name (PDF §15). /og/logo renders the publication card.
// Noto Sans Devanagari is loaded from disk so Hindi headlines render; note Satori does not run full OpenType shaping,
// so some Devanagari conjuncts may look simplified compared with the browser.
let fonts: Promise<[Buffer, Buffer]> | null = null;
const loadFonts = () => (fonts ??= Promise.all([
  readFile(path.join(process.cwd(), "app/fonts/NotoSansDevanagari-Bold.ttf")),
  readFile(path.join(process.cwd(), "app/fonts/NotoSansDevanagari-Regular.ttf")),
]));

export async function GET(_req: Request, { params }: { params: Promise<{ tenant: string; id: string }> }) {
  const { tenant: slug, id } = await params;
  const { db, tenant } = getSite(slug);
  const a = id === "logo" ? null : articleById(db, id);
  if (id !== "logo" && (!a || a.tenantId !== tenant.id || a.status !== "published")) return new Response("Not found", { status: 404 });
  const [bold, regular] = await loadFonts();
  const color = tenant.primaryColor || "#E11D48";
  const kicker = a ? categoryById(db, a.categoryId)?.name ?? "" : tenant.tagline;
  const headline = a ? (a.title.length > 120 ? `${a.title.slice(0, 117)}…` : a.title) : tenant.name;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#0F172A", color: "#fff", fontFamily: "Noto" }}>
        <div style={{ display: "flex", height: 14, background: color }} />
        <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "56px 72px", justifyContent: "center" }}>
          <div style={{ display: "flex", alignItems: "center", fontSize: 30, color: "#FCD34D", fontWeight: 700 }}>
            <div style={{ width: 10, height: 36, background: color, marginRight: 16 }} />
            {kicker}
          </div>
          <div style={{ display: "flex", marginTop: 24, fontSize: a ? 60 : 96, fontWeight: 700, lineHeight: 1.25 }}>{headline}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "24px 72px", background: color, fontSize: 34, fontWeight: 700 }}>
          <span>{tenant.name}</span>
          <span style={{ fontSize: 24, fontWeight: 400 }}>{tenant.customDomain ?? `${tenant.slug}.khabarcloud.site`}</span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [{ name: "Noto", data: bold, weight: 700, style: "normal" }, { name: "Noto", data: regular, weight: 400, style: "normal" }],
      headers: { "Cache-Control": "public, max-age=86400, immutable" },
    },
  );
}
