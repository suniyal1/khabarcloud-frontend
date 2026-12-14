"use client";

import Link from "next/link";
import { CheckCircle2, XCircle } from "lucide-react";
import { articles } from "@khabarcloud/mock-data";
import { Card, CardBody, CardHeader, Progress, StatCard } from "@khabarcloud/ui";
import { useSeo } from "@/components/business/seo/use-seo";
import { useL, num } from "@/lib/i18n";

export default function SeoDashboard() {
  const L = useL();
  const { db, tenant, seo, host } = useSeo();
  if (!tenant || !seo) return null;
  const published = articles(db, tenant.id);
  const missingDesc = published.filter((a) => !a.seoDescription).length;
  const longTitles = published.filter((a) => [...(a.seoTitle || a.title)].length > 70).length;
  const domain = db.domains.find((d) => d.tenantId === tenant.id && d.isPrimary);
  const robotsOk = /Allow:\s*\//.test(seo.robots) && /Sitemap:/i.test(seo.robots) && !/Disallow:\s*\/\s*$/m.test(seo.robots);
  const checks: { ok: boolean; en: string; hi: string; href: string }[] = [
    { ok: !tenant.noindex, en: "Site is open to search engines (no noindex)", hi: "साइट सर्च इंजन के लिए खुली है", href: "/seo/crawling" },
    { ok: seo.titleTemplate.includes("%s"), en: "Title template contains %s", hi: "शीर्षक टेम्पलेट में %s है", href: "/seo/meta" },
    { ok: seo.description.length >= 50 && seo.description.length <= 160, en: "Default description is 50–160 characters", hi: "डिफ़ॉल्ट विवरण 50–160 अक्षर", href: "/seo/meta" },
    { ok: !!seo.ogImageSeed, en: "Default social share image set", hi: "डिफ़ॉल्ट शेयर इमेज सेट है", href: "/seo/meta" },
    { ok: robotsOk, en: "robots.txt allows crawling and lists the sitemap", hi: "robots.txt क्रॉलिंग की अनुमति देता है व साइटमैप बताता है", href: "/seo/crawling" },
    { ok: seo.newsSitemap !== false, en: "Google News sitemap enabled", hi: "Google News साइटमैप चालू", href: "/seo/crawling" },
    { ok: seo.indexNow, en: "IndexNow ping on publish", hi: "प्रकाशन पर IndexNow पिंग", href: "/seo/crawling" },
    { ok: seo.searchConsoleTag.startsWith("google-site-verification="), en: "Search Console verification tag added", hi: "सर्च कंसोल सत्यापन टैग जोड़ा", href: "/seo/integrations" },
    { ok: !!(seo.gaId || seo.gtmId), en: "Google Analytics or GTM connected", hi: "Google Analytics या GTM जुड़ा", href: "/seo/integrations" },
    { ok: domain?.sslStatus === "active", en: `Primary domain ${domain?.hostname ?? host} served over HTTPS`, hi: `मुख्य डोमेन ${domain?.hostname ?? host} HTTPS पर`, href: "/settings/domains" },
    { ok: missingDesc === 0, en: `${missingDesc} published stories missing an SEO description`, hi: `${missingDesc} प्रकाशित ख़बरों में SEO विवरण नहीं`, href: "/articles" },
    { ok: longTitles === 0, en: `${longTitles} stories with SEO titles over 70 characters`, hi: `${longTitles} ख़बरों के SEO शीर्षक 70 अक्षर से लंबे`, href: "/articles" },
  ];
  const score = Math.round((checks.filter((c) => c.ok).length / checks.length) * 100);
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label={L("Indexing health", "इंडेक्सिंग स्वास्थ्य")} value={`${score}%`} />
        <StatCard label={L("Indexable stories", "इंडेक्स योग्य ख़बरें")} value={num(published.length)} />
        <StatCard label={L("Active redirects", "सक्रिय रीडायरेक्ट")} value={num(db.redirects.filter((r) => r.tenantId === tenant.id).length)} />
      </div>
      <Card>
        <CardHeader title={L("Indexing health checklist", "इंडेक्सिंग जाँच सूची")} description={`https://${host}`} />
        <CardBody className="space-y-4">
          <Progress value={score} tone={score >= 80 ? "success" : score >= 50 ? "warning" : "danger"} label={L("Indexing health", "इंडेक्सिंग स्वास्थ्य")} />
          <ul className="divide-y divide-line">
            {checks.map((c) => (
              <li key={c.en} className="flex items-center gap-3 py-2.5">
                {c.ok ? <CheckCircle2 className="size-5 shrink-0 text-success" aria-label={L("Passed", "सफल")} /> : <XCircle className="size-5 shrink-0 text-danger" aria-label={L("Needs attention", "ध्यान दें")} />}
                <span className="flex-1 text-sm">{L(c.en, c.hi)}</span>
                {!c.ok && <Link href={c.href} className="inline-flex min-h-11 items-center text-sm font-medium text-brand underline">{L("Fix", "ठीक करें")}</Link>}
              </li>
            ))}
          </ul>
        </CardBody>
      </Card>
    </div>
  );
}
