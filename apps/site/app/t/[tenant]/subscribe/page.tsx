import type { Metadata } from "next";
import { getSite, bi, pageMeta } from "@/lib/tenant";
import { Container, PageTitle } from "@/components/site/bits";
import { SubscribePlans } from "@/components/islands/account";

type P = { params: Promise<{ tenant: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { tenant: slug } = await params;
  const { tenant, ctx } = getSite(slug);
  return pageMeta(tenant, "/subscribe", bi(ctx)("सदस्यता लें", "Subscribe"), undefined, { robots: { index: true, follow: true } });
}

export default async function Page({ params }: P) {
  const { tenant: slug } = await params;
  const { tenant, ctx } = getSite(slug);
  const L = bi(ctx);
  return (
    <Container className="max-w-4xl">
      <PageTitle title={L(`${tenant.name} की सदस्यता`, `Subscribe to ${tenant.name}`)} description={L("भरोसेमंद स्थानीय पत्रकारिता का साथ दें। मुफ़्त पाठक ई-पेपर का पहला पृष्ठ पढ़ सकते हैं; सब्सक्राइबर पूरा अंक।", "Support trusted local journalism. Free readers get the e-paper front page; subscribers get every page.")} />
      <SubscribePlans tenant={tenant.slug} locale={ctx.locale} publication={tenant.name} />
      <p className="mt-6 text-center text-sm text-muted">{L("कभी भी रद्द करें · GST बिल ईमेल पर · भुगतान Razorpay द्वारा", "Cancel any time · GST invoice by email · Payments by Razorpay")}</p>
    </Container>
  );
}
