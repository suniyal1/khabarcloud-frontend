import type { Metadata } from "next";
import Link from "next/link";
import { getSite, bi, pageMeta } from "@/lib/tenant";
import { Container, PageTitle } from "@/components/site/bits";
import { AuthForm } from "@/components/islands/account";

type P = { params: Promise<{ tenant: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { tenant: slug } = await params;
  const { tenant, ctx } = getSite(slug);
  return pageMeta(tenant, "/register", bi(ctx)("खाता बनाएँ", "Create account"), undefined, { robots: { index: false, follow: true } });
}

export default async function Page({ params }: P) {
  const { tenant: slug } = await params;
  const { tenant, ctx } = getSite(slug);
  const L = bi(ctx);
  return (
    <Container className="max-w-md">
      <PageTitle title={L("खाता बनाएँ", "Create account")} description={L("मुफ़्त खाता: ख़बरें सहेजें, न्यूज़लेटर पाएँ, ई-पेपर पढ़ें।", "Free account: save stories, get the newsletter, read the e-paper.")} />
      <AuthForm tenant={tenant.slug} locale={ctx.locale} mode="register" />
      <p className="mt-4 text-center text-sm">{L("पहले से खाता है?", "Already registered?")} <Link href="/login" className="font-semibold text-[color-mix(in_srgb,var(--kc-primary)_65%,black)] hover:underline">{L("साइन इन", "Sign in")}</Link></p>
    </Container>
  );
}
