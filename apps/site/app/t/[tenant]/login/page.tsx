import type { Metadata } from "next";
import Link from "next/link";
import { getSite, bi, pageMeta } from "@/lib/tenant";
import { Container, PageTitle } from "@/components/site/bits";
import { AuthForm } from "@/components/islands/account";

type P = { params: Promise<{ tenant: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { tenant: slug } = await params;
  const { tenant, ctx } = getSite(slug);
  return pageMeta(tenant, "/login", bi(ctx)("साइन इन", "Sign in"), undefined, { robots: { index: false, follow: true } });
}

export default async function Page({ params }: P) {
  const { tenant: slug } = await params;
  const { tenant, ctx } = getSite(slug);
  const L = bi(ctx);
  return (
    <Container className="max-w-md">
      <PageTitle title={L("साइन इन", "Sign in")} description={L(`${tenant.name} पर अपनी सहेजी ख़बरें और सदस्यता देखें।`, `See your saved stories and subscription on ${tenant.name}.`)} />
      <AuthForm tenant={tenant.slug} locale={ctx.locale} mode="login" />
      <p className="mt-4 text-center text-sm">{L("नया खाता?", "New here?")} <Link href="/register" className="font-semibold text-[color-mix(in_srgb,var(--kc-primary)_65%,black)] hover:underline">{L("खाता बनाएँ", "Create an account")}</Link></p>
    </Container>
  );
}
