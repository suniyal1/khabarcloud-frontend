import type { Metadata } from "next";
import { t, formatDate } from "@khabarcloud/i18n";
import { getSite, bi, pageMeta } from "@/lib/tenant";
import { Container, PageTitle } from "@/components/site/bits";

type P = { params: Promise<{ tenant: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { tenant: slug } = await params;
  const { tenant, ctx } = getSite(slug);
  return pageMeta(tenant, "/privacy", t(ctx.locale, "privacy"));
}

export default async function Privacy({ params }: P) {
  const { tenant: slug } = await params;
  const { tenant, ctx } = getSite(slug);
  const L = bi(ctx);
  const sections: [string, string][] = [
    [L("हम क्या जानकारी लेते हैं", "What we collect"), L("खाता बनाने पर नाम और ईमेल या मोबाइल नंबर; टिप्पणी करने पर नाम; और पेज देखने के गुमनाम आँकड़े।", "Your name and email or mobile number when you create an account; your name when you comment; and anonymous page-view statistics.")],
    [L("जानकारी का उपयोग", "How we use it"), L("साइन इन, सदस्यता, न्यूज़लेटर भेजने और साइट को बेहतर बनाने के लिए। हम आपकी जानकारी बेचते नहीं हैं।", "To sign you in, manage your subscription, send newsletters you asked for and improve the site. We do not sell your data.")],
    [L("भुगतान", "Payments"), L("भुगतान Razorpay के होस्टेड पेज पर होता है। हम कार्ड नंबर कभी नहीं देखते और न ही सहेजते हैं।", "Payments happen on Razorpay's hosted page. We never see or store card numbers.")],
    [L("कुकीज़", "Cookies"), L("ज़रूरी कुकीज़ साइन इन के लिए; विश्लेषण कुकीज़ केवल आपकी सहमति से।", "Essential cookies keep you signed in; analytics cookies only with your consent.")],
    [L("आपके अधिकार", "Your rights"), L("डिजिटल व्यक्तिगत डेटा संरक्षण अधिनियम, 2023 के तहत आप अपनी जानकारी देख, सुधार या हटवा सकते हैं।", "Under the Digital Personal Data Protection Act, 2023 you can access, correct or erase your data.")],
  ];
  return (
    <Container className="max-w-3xl">
      <PageTitle title={`${t(ctx.locale, "privacy")} — ${tenant.name}`} description={`${t(ctx.locale, "updated")}: ${formatDate("2026-11-01T06:00:00.000Z", ctx.locale)}`} />
      <div className="kc-prose">{sections.map(([h, p]) => <section key={h}><h2>{h}</h2><p>{p}</p></section>)}<p>{L("संपर्क", "Contact")}: privacy@{tenant.customDomain ?? `${tenant.slug}.in`}</p></div>
    </Container>
  );
}
