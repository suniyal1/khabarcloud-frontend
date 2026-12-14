import { getSite } from "@/lib/tenant";

// Per-tenant web app manifest (installable PWA). Icons come from /pwa-icon/<size>.
export async function GET(_req: Request, { params }: { params: Promise<{ tenant: string }> }) {
  const { tenant: slug } = await params;
  const { tenant } = getSite(slug);
  const theme = tenant.primaryColor || "#E11D48";
  const manifest = {
    name: tenant.name, short_name: tenant.nameLatin.length <= 12 ? tenant.nameLatin : tenant.nameLatin.split(" ").map((w) => w[0]).join("").toUpperCase(),
    description: tenant.tagline, lang: tenant.language, start_url: "/", scope: "/", display: "standalone",
    theme_color: theme, background_color: "#FFFFFF",
    icons: [192, 512].map((s) => ({ src: `/pwa-icon/${s}`, sizes: `${s}x${s}`, type: "image/png", purpose: "any" })),
  };
  return new Response(JSON.stringify(manifest), { headers: { "Content-Type": "application/manifest+json; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
