import type { Metadata } from "next";
import { getSite, bi, pageMeta } from "@/lib/tenant";
import { Container, PageTitle } from "@/components/site/bits";
import { SubscriptionStatus } from "@/components/islands/account";

type P = { params: Promise<{ tenant: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { tenant: slug } = await params;
  const { tenant, ctx } = getSite(slug);
  return pageMeta(tenant, "/account/subscription", bi(ctx)("मेरी सदस्यता", "My subscription"), undefined, { robots: { index: false, follow: true } });
}

export default async function Page({ params }: P) {
  const { tenant: slug } = await params;
  const { tenant, ctx } = getSite(slug);
  const L = bi(ctx);
  return (
    <Container className="max-w-2xl">
      <PageTitle title={L("मेरी सदस्यता", "My subscription")} />
      <SubscriptionStatus tenant={tenant.slug} locale={ctx.locale} />
    </Container>
  );
}
