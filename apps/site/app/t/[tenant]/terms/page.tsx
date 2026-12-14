import type { Metadata } from "next";
import { t, formatDate } from "@khabarcloud/i18n";
import { getSite, bi, pageMeta } from "@/lib/tenant";
import { Container, PageTitle } from "@/components/site/bits";

type P = { params: Promise<{ tenant: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { tenant: slug } = await params;
  const { tenant, ctx } = getSite(slug);
  return pageMeta(tenant, "/terms", t(ctx.locale, "terms"));
}

export default async function Terms({ params }: P) {
  const { tenant: slug } = await params;
  const { tenant, ctx } = getSite(slug);
  const L = bi(ctx);
  const sections: [string, string][] = [
    [L("सामग्री का उपयोग", "Use of content"), L(`इस साइट की सभी ख़बरें, फ़ोटो और ई-पेपर ${tenant.nameLatin} की संपत्ति हैं। निजी उपयोग के लिए शेयर करें; पुनः प्रकाशन के लिए लिखित अनुमति लें।`, `All stories, photos and e-paper pages belong to ${tenant.nameLatin}. Share them for personal use; republishing needs written permission.`)],
    [L("टिप्पणियाँ", "Comments"), L("अपमानजनक, भ्रामक या ग़ैरक़ानूनी टिप्पणियाँ हटाई जाएँगी। टिप्पणियाँ संपादक की स्वीकृति के बाद दिखती हैं।", "Abusive, misleading or unlawful comments are removed. Comments appear after an editor approves them.")],
    [L("सदस्यता", "Subscriptions"), L("सदस्यता अवधि के अंत में अपने-आप नवीनीकृत होती है। आप कभी भी रद्द कर सकते हैं; मौजूदा अवधि तक पहुँच बनी रहेगी।", "Subscriptions renew automatically at the end of each period. Cancel any time; access continues until the period ends.")],
    [L("विवाद", "Disputes"), L(`ये शर्तें भारतीय क़ानून के अधीन हैं; क्षेत्राधिकार ${tenant.city} की अदालतें।`, `These terms are governed by Indian law; courts in ${tenant.city} have jurisdiction.`)],
  ];
  return (
    <Container className="max-w-3xl">
      <PageTitle title={t(ctx.locale, "terms")} description={`${t(ctx.locale, "updated")}: ${formatDate("2026-11-01T06:00:00.000Z", ctx.locale)}`} />
      <div className="kc-prose">{sections.map(([h, p]) => <section key={h}><h2>{h}</h2><p>{p}</p></section>)}</div>
    </Container>
  );
}
