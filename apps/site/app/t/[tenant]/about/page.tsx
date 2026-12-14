import type { Metadata } from "next";
import { t } from "@khabarcloud/i18n";
import { getSite, bi, pageMeta } from "@/lib/tenant";
import { Container, PageTitle } from "@/components/site/bits";

type P = { params: Promise<{ tenant: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { tenant: slug } = await params;
  const { tenant, ctx } = getSite(slug);
  return pageMeta(tenant, "/about", t(ctx.locale, "about"));
}

export default async function About({ params }: P) {
  const { tenant: slug } = await params;
  const { db, tenant, ctx } = getSite(slug);
  const L = bi(ctx);
  const authors = Object.values(ctx.authors);
  return (
    <Container className="max-w-4xl">
      <PageTitle title={`${t(ctx.locale, "about")} — ${tenant.name}`} description={tenant.tagline} />
      <div className="kc-prose">
        <p>{L(`${tenant.name} ${tenant.city} से प्रकाशित एक स्वतंत्र दैनिक समाचार पत्र और डिजिटल पोर्टल है। हमारा लक्ष्य है शहर, प्रदेश और देश की ख़बरें तथ्यों की जाँच के साथ, सरल भाषा में आप तक पहुँचाना।`, `${tenant.name} is an independent daily newspaper and news website published from ${tenant.city}. We report on the city, the state and the country with careful fact-checking and plain language.`)}</p>
        <p>{L("हर सुबह हमारा ई-पेपर शहर संस्करण के साथ प्रकाशित होता है, और वेबसाइट पर दिन भर ताज़ा ख़बरें, वीडियो और लाइव अपडेट मिलते हैं।", "Every morning our e-paper is published with city editions, and the website carries breaking news, videos and live updates through the day.")}</p>
        <h2>{L("हमारी टीम", "Our newsroom")}</h2>
      </div>
      <ul className="mt-2 grid gap-4 sm:grid-cols-2">
        {authors.map((a) => (
          <li key={a.id}><a href={`/author/${a.slug}`} className="flex gap-3 rounded-[var(--kc-radius)] border border-line bg-surface p-4 hover:border-[var(--kc-primary)]">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full font-bold text-white" style={{ background: `hsl(${a.hue} 55% 42%)` }} aria-hidden>{a.name.replace(/^डॉ\.\s*/, "").charAt(0)}</span>
            <span><span className="block font-semibold">{a.name}</span><span className="block text-sm text-muted">{a.beat}</span></span>
          </a></li>
        ))}
      </ul>
      <p className="mt-8 text-sm text-muted">{L(`${db.editions.filter((e) => e.tenantId === tenant.id && e.status === "published").length} ई-पेपर संस्करण ऑनलाइन उपलब्ध · KhabarCloud पर प्रकाशित`, `${db.editions.filter((e) => e.tenantId === tenant.id && e.status === "published").length} e-paper editions online · Published with KhabarCloud`)}</p>
    </Container>
  );
}
