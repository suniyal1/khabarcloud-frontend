import { newsArtSvg } from "@khabarcloud/ui/art";

// Illustration placeholders for news photos (no stock photos ship with the prototype). Cached for a year like R2 media.
export async function GET(req: Request, { params }: { params: Promise<{ seed: string }> }) {
  const { seed } = await params;
  const w = Math.min(1600, Math.max(160, Number(new URL(req.url).searchParams.get("w")) || 1200));
  return new Response(newsArtSvg(decodeURIComponent(seed).replace(/\.svg$/, ""), w, Math.round((w * 9) / 16)), {
    headers: { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
