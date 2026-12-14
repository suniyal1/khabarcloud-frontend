import type { Metadata } from "next";
import { CheckCircle2 } from "lucide-react";
import { t } from "@khabarcloud/i18n";
import { getSite, bi, pageMeta } from "@/lib/tenant";
import { Container, PageTitle } from "@/components/site/bits";
import { NewsletterIsland } from "@/components/islands/engage";

type P = { params: Promise<{ tenant: string }>; searchParams: Promise<{ email?: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { tenant: slug } = await params;
  const { tenant, ctx } = getSite(slug);
  return pageMeta(tenant, "/newsletter", t(ctx.locale, "newsletter"), t(ctx.locale, "newsletterText"));
}

/** Sign-up result page. The shared Newsletter block submits here without JavaScript; the email is never echoed back. */
export default async function Newsletter({ params, searchParams }: P) {
  const [{ tenant: slug }, sp] = await Promise.all([params, searchParams]);
  const { ctx } = getSite(slug);
  const L = bi(ctx);
  const submitted = !!sp.email && /^\S+@\S+\.\S+$/.test(sp.email);
  return (
    <Container className="max-w-3xl">
      <PageTitle title={t(ctx.locale, "newsletter")} description={t(ctx.locale, "newsletterText")} />
      {submitted ? (
        <div role="status" className="rounded-[var(--kc-radius)] border border-green-300 bg-green-50 p-6 text-green-900">
          <p className="flex items-center gap-2 text-lg font-semibold"><CheckCircle2 className="size-6" aria-hidden />{L("सदस्यता पक्की हो गई!", "You're subscribed!")}</p>
          <p className="mt-2">{L("पहला न्यूज़लेटर कल सुबह 7 बजे आएगा। हर ईमेल में सदस्यता रद्द करने का लिंक होगा।", "Your first newsletter arrives tomorrow at 7 AM. Every email has an unsubscribe link.")}</p>
          <p className="mt-3 text-xs">{L("स्थानीय सिमुलेशन — कोई ईमेल नहीं भेजा गया।", "Simulated locally — no email is actually sent.")}</p>
        </div>
      ) : (
        <NewsletterIsland variant="card" locale={ctx.locale} title={L("सुबह की सुर्ख़ियाँ, सीधे इनबॉक्स में", "Morning headlines in your inbox")} text={L("हर सुबह 7 बजे दिन की 10 सबसे ज़रूरी ख़बरें। मुफ़्त।", "The 10 stories that matter, every day at 7 AM. Free.")} />
      )}
      <ul className="mt-8 grid gap-3 text-sm sm:grid-cols-3">
        {[[L("सुबह 7 बजे", "7 AM daily"), L("दिन की शुरुआत ज़रूरी ख़बरों से", "Start the day informed")], [L("ई-पेपर लिंक", "E-paper link"), L("आज के अंक का सीधा लिंक", "A direct link to today's edition")], [L("कोई स्पैम नहीं", "No spam"), L("एक क्लिक में सदस्यता रद्द", "Unsubscribe in one click")]].map(([h, p]) => (
          <li key={h} className="rounded-[var(--kc-radius)] border border-line bg-surface p-4"><p className="font-semibold">{h}</p><p className="text-muted">{p}</p></li>
        ))}
      </ul>
    </Container>
  );
}
