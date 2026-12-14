import { ImageResponse } from "next/og";
import { getSite } from "@/lib/tenant";

// PWA icon: the publication's Latin initial on its brand colour. Only the two manifest sizes are served.
export async function GET(_req: Request, { params }: { params: Promise<{ tenant: string; size: string }> }) {
  const { tenant: slug, size } = await params;
  const px = Number(size);
  if (px !== 192 && px !== 512) return new Response("Not found", { status: 404 });
  const { tenant } = getSite(slug);
  const initial = (tenant.nameLatin.trim()[0] ?? "K").toUpperCase();
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: tenant.primaryColor || "#E11D48", color: "#fff", fontSize: px * 0.6, fontWeight: 700 }}>
        {initial}
      </div>
    ),
    { width: px, height: px, headers: { "Cache-Control": "public, max-age=86400" } },
  );
}
