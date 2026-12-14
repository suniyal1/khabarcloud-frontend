"use client";

import * as React from "react";
import { articles, articleUrl, authorById } from "@khabarcloud/mock-data";
import { Button, Card, CardBody, CardHeader, Field, Input, Select, Tabs, TabsContent, TabsList, TabsTrigger, Textarea, toast } from "@khabarcloud/ui";
import { useSeo } from "@/components/business/seo/use-seo";
import { useL, art } from "@/lib/i18n";
import { seoService, type SeoFull } from "@/lib/services/seo";

const imageSeeds = ["masthead-card", "city-skyline", "newsroom-desk", "epaper-front", "festival-lights"];

export default function SeoMetaPage() {
  const L = useL();
  const { db, tenant, seo, host } = useSeo();
  const [f, setF] = React.useState<SeoFull | null>(null);
  const [saving, setSaving] = React.useState(false);
  React.useEffect(() => { if (seo) setF({ ...seo }); }, [seo?.tenantId]); // eslint-disable-line react-hooks/exhaustive-deps, react-hooks/set-state-in-effect -- sync form state when the loaded record changes
  if (!tenant || !seo || !f) return null;
  const set = <K extends keyof SeoFull>(k: K, v: SeoFull[K]) => setF({ ...f, [k]: v });
  const domains = db.domains.filter((d) => d.tenantId === tenant.id && d.verifyStatus === "verified");
  const canonical = f.canonicalHost || tenant.customDomain || `${tenant.slug}.khabarcloud.site`;
  const latest = articles(db, tenant.id, { limit: 1 })[0];
  const sampleTitle = f.titleTemplate.replace("%s", latest?.seoTitle || latest?.title || f.defaultTitle);
  const errs = {
    template: f.titleTemplate.includes("%s") ? undefined : L("Template must contain %s (the story title)", "टेम्पलेट में %s होना चाहिए"),
    desc: f.description.length > 160 ? L("Keep under 160 characters", "160 अक्षर से कम रखें") : undefined,
    handle: f.twitterHandle && !/^@\w{1,15}$/.test(f.twitterHandle) ? L("Use @handle (max 15 letters)", "@handle लिखें") : undefined,
  };
  const save = async () => {
    if (Object.values(errs).some(Boolean)) { toast(L("Fix the highlighted fields", "चिह्नित फ़ील्ड ठीक करें"), { tone: "error" }); return; }
    setSaving(true); await seoService.save(tenant.id, f); setSaving(false); toast(L("SEO defaults saved", "SEO डिफ़ॉल्ट सहेजे"));
  };
  const image = art(f.ogImageSeed || "masthead-card", 1200);
  const orgLd = { "@context": "https://schema.org", "@type": "NewsMediaOrganization", name: f.ogSiteName || tenant.name, url: `https://${canonical}/`, logo: { "@type": "ImageObject", url: `https://${canonical}/logo.png`, width: 600, height: 60 }, sameAs: [`https://www.facebook.com/${tenant.slug}`, f.twitterHandle ? `https://x.com/${f.twitterHandle.slice(1)}` : undefined].filter(Boolean) };
  const articleLd = latest && { "@context": "https://schema.org", "@type": "NewsArticle", headline: latest.title.slice(0, 110), image: [`https://${canonical}/art/${latest.imageSeed}?w=1200`], datePublished: latest.publishedAt, dateModified: latest.updatedAt, inLanguage: latest.language, author: [{ "@type": "Person", name: authorById(db, latest.authorId)?.name }], publisher: { "@type": "Organization", name: tenant.name }, mainEntityOfPage: `https://${canonical}${articleUrl(db, latest)}` };

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_440px]">
      <div className="min-w-0 space-y-6">
        <Card>
          <CardHeader title={L("Default meta tags", "डिफ़ॉल्ट मेटा टैग")} />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <Field label={L("Site title", "साइट शीर्षक")} htmlFor="dt"><Input id="dt" value={f.defaultTitle} onChange={(e) => set("defaultTitle", e.target.value)} /></Field>
            <Field label={L("Title template", "शीर्षक टेम्पलेट")} htmlFor="tt" error={errs.template} hint={L("%s is replaced by the story title", "%s की जगह ख़बर का शीर्षक")}><Input id="tt" value={f.titleTemplate} aria-invalid={!!errs.template} onChange={(e) => set("titleTemplate", e.target.value)} /></Field>
            <Field label={L("Default meta description", "डिफ़ॉल्ट मेटा विवरण")} htmlFor="md" className="sm:col-span-2" error={errs.desc} hint={`${f.description.length}/160`}><Textarea id="md" value={f.description} aria-invalid={!!errs.desc} onChange={(e) => set("description", e.target.value)} /></Field>
            <Field label={L("Canonical domain", "कैनोनिकल डोमेन")} htmlFor="cn" hint={L("Other hosts 301-redirect here, so every story has one URL.", "अन्य होस्ट यहाँ 301 रीडायरेक्ट होते हैं।")}>
              <Select id="cn" value={canonical} onChange={(e) => set("canonicalHost", e.target.value)}>{domains.map((d) => <option key={d.id}>{d.hostname}</option>)}</Select>
            </Field>
            <Field label={L("Story URL slugs", "ख़बर URL स्लग")} htmlFor="slug" hint={f.slugStyle === "unicode" ? "/shahar/इंदौर-मेट्रो-ट्रायल" : "/shahar/indore-metro-trial"}>
              <Select id="slug" value={f.slugStyle} onChange={(e) => set("slugStyle", e.target.value as SeoFull["slugStyle"])}><option value="transliterated">{L("Transliterated (Latin)", "लिप्यंतरित (लैटिन)")}</option><option value="unicode">{L("Unicode (Devanagari)", "यूनिकोड (देवनागरी)")}</option></Select>
            </Field>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title={L("OpenGraph & Twitter card", "OpenGraph व Twitter कार्ड")} description={L("Used when a story has no image of its own. Keep images 1200×630, absolute https.", "जब ख़बर की अपनी इमेज न हो। 1200×630 रखें।")} />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <Field label="og:site_name" htmlFor="osn"><Input id="osn" value={f.ogSiteName ?? tenant.name} onChange={(e) => set("ogSiteName", e.target.value)} /></Field>
            <Field label={L("X / Twitter handle", "X / Twitter हैंडल")} htmlFor="th" error={errs.handle}><Input id="th" placeholder="@suryodaytimes" value={f.twitterHandle ?? ""} aria-invalid={!!errs.handle} onChange={(e) => set("twitterHandle", e.target.value)} /></Field>
            <Field label="twitter:card" htmlFor="tc"><Select id="tc" value={f.twitterCard ?? "summary_large_image"} onChange={(e) => set("twitterCard", e.target.value as "summary")}><option value="summary_large_image">summary_large_image</option><option value="summary">summary</option></Select></Field>
            <fieldset className="sm:col-span-2"><legend className="mb-2 text-sm font-medium">{L("Default share image", "डिफ़ॉल्ट शेयर इमेज")}</legend>
              <div className="flex flex-wrap gap-2">{imageSeeds.map((s) => (
                <button key={s} type="button" onClick={() => set("ogImageSeed", s)} aria-pressed={f.ogImageSeed === s} aria-label={s} className={`overflow-hidden rounded-md border-2 ${f.ogImageSeed === s ? "border-brand" : "border-transparent"}`}>
                  <img src={art(s, 240)} alt="" width={120} height={63} loading="lazy" className="block h-[63px] w-[120px] object-cover" />
                </button>
              ))}</div>
            </fieldset>
          </CardBody>
        </Card>
        <div className="flex justify-end"><Button loading={saving} onClick={save}>{L("Save defaults", "डिफ़ॉल्ट सहेजें")}</Button></div>
      </div>

      <div className="min-w-0 space-y-6">
        <Card>
          <CardHeader title={L("Share preview", "शेयर पूर्वावलोकन")} />
          <CardBody className="space-y-5">
            <div>
              <p className="mb-1 text-xs font-semibold uppercase text-muted">WhatsApp / Facebook</p>
              <div className="overflow-hidden rounded-lg border border-line bg-surface-2">
                <img src={image} alt={L("Share image preview", "शेयर इमेज")} width={1200} height={630} loading="lazy" className="aspect-[1200/630] w-full object-cover" />
                <div className="p-3"><p className="text-xs uppercase text-muted">{canonical}</p><p className="line-clamp-2 font-semibold">{sampleTitle}</p><p className="line-clamp-2 text-sm text-muted">{latest?.seoDescription || f.description}</p></div>
              </div>
            </div>
            <div>
              <p className="mb-1 text-xs font-semibold uppercase text-muted">X ({f.twitterCard ?? "summary_large_image"})</p>
              <div className={`overflow-hidden rounded-2xl border border-line ${f.twitterCard === "summary" ? "flex" : ""}`}>
                <img src={image} alt="" width={1200} height={630} loading="lazy" className={f.twitterCard === "summary" ? "size-24 object-cover" : "aspect-[1200/630] w-full object-cover"} />
                <div className="p-3 text-sm"><p className="text-muted">{canonical}</p><p className="line-clamp-1 font-medium">{sampleTitle}</p></div>
              </div>
            </div>
            <div>
              <p className="mb-1 text-xs font-semibold uppercase text-muted">Google</p>
              <div className="rounded-lg border border-line p-3 text-sm"><p className="text-xs text-muted">https://{canonical}{latest ? articleUrl(db, latest) : "/"}</p><p className="line-clamp-1 text-lg text-blue-700 dark:text-blue-400">{sampleTitle}</p><p className="line-clamp-2 text-muted">{latest?.seoDescription || f.description}</p></div>
            </div>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title={L("Structured data (JSON-LD)", "स्ट्रक्चर्ड डेटा (JSON-LD)")} description={L("Generated automatically on every page.", "हर पेज पर स्वतः बनता है।")} />
          <Tabs defaultValue="article" className="px-5 pb-5">
            <TabsList><TabsTrigger value="article">NewsArticle</TabsTrigger><TabsTrigger value="org">Organization</TabsTrigger></TabsList>
            <TabsContent value="article"><pre tabIndex={0} className="max-h-72 overflow-auto rounded-lg bg-navy-900 p-3 text-xs text-slate-100">{JSON.stringify(articleLd ?? {}, null, 2)}</pre></TabsContent>
            <TabsContent value="org"><pre tabIndex={0} className="max-h-72 overflow-auto rounded-lg bg-navy-900 p-3 text-xs text-slate-100">{JSON.stringify(orgLd, null, 2)}</pre></TabsContent>
          </Tabs>
        </Card>
      </div>
    </div>
  );
}
