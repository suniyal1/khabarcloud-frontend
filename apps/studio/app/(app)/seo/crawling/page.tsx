"use client";

import * as React from "react";
import { ExternalLink, Map, Newspaper, Rss, Bot, Zap } from "lucide-react";
import { articles, categories, NOW } from "@khabarcloud/mock-data";
import { Badge, Button, Card, CardBody, CardHeader, Field, Switch, Textarea, toast } from "@khabarcloud/ui";
import { useSeo } from "@/components/business/seo/use-seo";
import { useL, num } from "@/lib/i18n";
import { seoService, setNoindex } from "@/lib/services/seo";

/** Light robots.txt check: known directives only, and a warning if the whole site is blocked. */
function lintRobots(text: string) {
  const issues: string[] = [];
  text.split("\n").forEach((line, i) => {
    const l = line.trim();
    if (!l || l.startsWith("#")) return;
    if (!/^(user-agent|allow|disallow|sitemap|crawl-delay|host)\s*:/i.test(l)) issues.push(`Line ${i + 1}: unknown directive "${l.split(":")[0]}"`);
    if (/^disallow\s*:\s*\/\s*$/i.test(l)) issues.push(`Line ${i + 1}: "Disallow: /" blocks the whole site`);
  });
  if (!/^sitemap\s*:/im.test(text)) issues.push("No Sitemap: line");
  return issues;
}

export default function SeoCrawlingPage() {
  const L = useL();
  const { db, tenant, seo, host, live } = useSeo();
  const [robots, setRobots] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  React.useEffect(() => { if (seo) setRobots(seo.robots); }, [seo?.tenantId]); // eslint-disable-line react-hooks/exhaustive-deps, react-hooks/set-state-in-effect -- sync form state when the loaded record changes
  if (!tenant || !seo) return null;
  const all = articles(db, tenant.id);
  const news = all.filter((a) => a.publishedAt && NOW - Date.parse(a.publishedAt) <= 2 * 86_400_000).slice(0, 1000);
  const issues = lintRobots(robots);
  const defaultRobots = `User-agent: *\nAllow: /\nDisallow: /search\nSitemap: https://${host}/sitemap.xml`;
  const toggle = async (patch: Parameters<typeof seoService.save>[1], msg: string) => { await seoService.save(tenant.id, patch); toast(msg); };

  const feeds = [
    { icon: Map, title: "sitemap.xml", desc: L(`Sitemap index → monthly sitemaps (max 50,000 URLs each). ${num(all.length)} stories, with image tags.`, `साइटमैप इंडेक्स → मासिक साइटमैप। ${num(all.length)} ख़बरें।`), href: live("/sitemap.xml") },
    { icon: Newspaper, title: "news-sitemap.xml", desc: L(`Google News: stories from the last 2 days (max 1,000). Now: ${news.length}. Publication "${seo.googleNewsName}", ${tenant.language}.`, `Google News: पिछले 2 दिन की ख़बरें (अधिकतम 1,000)। अभी: ${news.length}।`), href: live("/news-sitemap.xml") },
    { icon: Rss, title: "rss.xml", desc: L("Full-site RSS feed; one feed per section below.", "पूरी साइट का RSS; नीचे हर सेक्शन का फ़ीड।"), href: live("/rss.xml") },
    { icon: Bot, title: "robots.txt", desc: L("Edit below. Served as plain text.", "नीचे संपादित करें।"), href: live("/robots.txt") },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        {feeds.map((x) => (
          <Card key={x.title}><CardBody className="flex gap-3">
            <x.icon className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="font-mono text-sm font-semibold">{x.title}</p>
              <p className="text-sm text-muted">{x.desc}</p>
              <a href={x.href} target="_blank" rel="noreferrer" className="mt-1 inline-flex min-h-11 items-center gap-1 break-all text-sm font-medium text-brand underline">https://{host}/{x.title}<ExternalLink className="size-3.5 shrink-0" aria-hidden /><span className="sr-only">{L("(opens the local site in a new tab)", "(नए टैब में)")}</span></a>
            </div>
          </CardBody></Card>
        ))}
      </div>

      <Card>
        <CardHeader title={L("Crawling switches", "क्रॉलिंग स्विच")} />
        <CardBody className="divide-y divide-line p-0">
          {[
            { id: "news", on: seo.newsSitemap !== false, en: "Google News sitemap", hi: "Google News साइटमैप", fn: (v: boolean) => toggle({ newsSitemap: v }, L("News sitemap updated", "न्यूज़ साइटमैप अपडेट")) },
            { id: "rss", on: seo.rssEnabled !== false, en: "RSS feeds", hi: "RSS फ़ीड", fn: (v: boolean) => toggle({ rssEnabled: v }, L("RSS setting saved", "RSS सेटिंग सहेजी")) },
            { id: "indexnow", on: seo.indexNow, en: "IndexNow — ping Bing/Yandex the moment a story is published", hi: "IndexNow — प्रकाशन पर तुरंत पिंग", fn: (v: boolean) => toggle({ indexNow: v }, L("IndexNow setting saved", "IndexNow सेटिंग सहेजी")) },
            { id: "noindex", on: tenant.noindex, en: "Hide the whole site from search engines (noindex)", hi: "पूरी साइट सर्च इंजन से छिपाएँ (noindex)", fn: async (v: boolean) => { await setNoindex(tenant.id, v); toast(v ? L("Site hidden from search engines", "साइट सर्च से छिपाई") : L("Site open to search engines", "साइट सर्च के लिए खुली"), { tone: v ? "info" : "success" }); } },
          ].map((s) => (
            <div key={s.id} className="flex items-center gap-3 px-5 py-3">
              {s.id === "indexnow" ? <Zap className="size-4 text-amber" aria-hidden /> : null}
              <label htmlFor={`sw-${s.id}`} className="flex-1 text-sm">{L(s.en, s.hi)}</label>
              {s.id === "noindex" && s.on && <Badge tone="danger">noindex</Badge>}
              <Switch id={`sw-${s.id}`} checked={s.on} onCheckedChange={s.fn} label={L(s.en, s.hi)} />
            </div>
          ))}
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="robots.txt" action={<Button variant="ghost" size="sm" onClick={() => setRobots(defaultRobots)}>{L("Reset to default", "डिफ़ॉल्ट पर रीसेट")}</Button>} />
        <CardBody className="space-y-3">
          <Field label={L("robots.txt contents", "robots.txt सामग्री")} htmlFor="robots" error={issues.find((i) => i.includes("blocks")) ? L("This blocks the whole site from Google.", "यह पूरी साइट को Google से रोकता है।") : undefined}>
            <Textarea id="robots" rows={8} className="font-mono" value={robots} spellCheck={false} onChange={(e) => setRobots(e.target.value)} />
          </Field>
          {issues.length > 0 && <ul className="list-inside list-disc text-sm text-amber-800 dark:text-amber-300">{issues.map((i) => <li key={i}>{i}</li>)}</ul>}
          <div className="flex justify-end"><Button loading={saving} onClick={async () => { setSaving(true); await seoService.save(tenant.id, { robots }); setSaving(false); toast(L("robots.txt saved", "robots.txt सहेजा")); }}>{L("Save robots.txt", "robots.txt सहेजें")}</Button></div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title={L("Section RSS feeds", "सेक्शन RSS फ़ीड")} />
        <ul className="divide-y divide-line">
          {categories(db, tenant.id).map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-2 px-5 py-2 text-sm">
              <span className="flex-1">{c.name}</span>
              <a className="inline-flex min-h-11 items-center gap-1 font-mono text-brand underline" href={live(`/${c.slug}/rss.xml`)} target="_blank" rel="noreferrer">/{c.slug}/rss.xml<ExternalLink className="size-3.5" aria-hidden /></a>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
