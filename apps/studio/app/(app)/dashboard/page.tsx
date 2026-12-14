"use client";

import * as React from "react";
import Link from "next/link";
import { FileText, CheckCircle2, FilePen, CalendarClock, Eye, Newspaper, HardDrive, CreditCard, Plus, Upload, Megaphone, ExternalLink, Check, LayoutTemplate } from "lucide-react";
import { planByCode } from "@khabarcloud/config";
import { articles as listArticles, editions, popular, storageLimitMb, sumStats } from "@khabarcloud/mock-data";
import { Badge, Button, Card, CardBody, CardHeader, EmptyState, PageHeader, Progress, StatCard, buttonVariants, cn, toast } from "@khabarcloud/ui";
import { useCurrent } from "@/lib/session";
import { useL, compact, inr, num, dateFmt } from "@/lib/i18n";
import { TrendChart, BarsChart } from "@/components/charts";
import { StatusBadge, useRelTime } from "@/components/content/ui";
import { transition } from "@/lib/services/content";

const RANGES = [7, 30, 90] as const;

export default function DashboardPage() {
  const { db, user, tenant, can } = useCurrent();
  const L = useL();
  const rel = useRelTime();
  const [range, setRange] = React.useState<(typeof RANGES)[number]>(30);
  const [busy, setBusy] = React.useState<string | null>(null);
  if (!tenant || !user) return null;

  const reporterView = !can("articles.publish") && can("articles.write");
  const mine = db.authors.filter((a) => a.tenantId === tenant.id && a.userId === user.id).map((a) => a.id);
  const all = listArticles(db, tenant.id, { status: "all" }).filter((a) => !reporterView || mine.includes(a.authorId));
  const count = (s: string) => all.filter((a) => a.status === s).length;
  const stats = (db.stats[tenant.id] ?? []).slice(-range);
  const totals = sumStats(db, tenant.id, range);
  const prev = sumStats(db, tenant.id, range * 2);
  const prevViews = prev.views - totals.views;
  const viewDelta = prevViews > 0 ? ((totals.views - prevViews) / prevViews) * 100 : 0;
  const limitMb = storageLimitMb(tenant.plan);
  const storagePct = (tenant.storageUsedMb / limitMb) * 100;
  const sub = db.subscriptions.find((s) => s.tenantId === tenant.id);
  const plan = planByCode(tenant.plan);
  const eds = editions(db, tenant.id);
  const pending = all.filter((a) => a.status === "review");
  const top = reporterView ? all.filter((a) => a.status === "published").sort((a, b) => b.views - a.views).slice(0, 5) : popular(db, tenant.id, 5);
  const activity = db.activity.filter((a) => a.tenantId === tenant.id).slice(0, 8);
  const notes = db.notifications.filter((n) => n.tenantId === tenant.id).slice(0, 5);
  const showMoney = can("analytics.view") || can("ads.manage");
  const chartData = stats.map((s) => ({ date: s.date.slice(5), views: s.views, readers: s.readers, revenue: s.revenue }));
  const views = reporterView ? all.reduce((n, a) => n + a.views, 0) : totals.views;

  const approve = async (id: string) => {
    setBusy(id);
    try {
      await transition([id], "approve", user.id);
      toast(L("Story approved", "ख़बर स्वीकृत"), { description: L("It can now be published or scheduled.", "अब इसे प्रकाशित या निर्धारित किया जा सकता है।") });
    } catch {
      toast(L("Could not approve", "स्वीकृत नहीं हो सका"), { tone: "error" });
    } finally { setBusy(null); }
  };

  const quick = [
    { href: "/articles/new", en: "Write a story", hi: "ख़बर लिखें", icon: Plus, ok: can("articles.write") },
    { href: "/media", en: "Upload media", hi: "मीडिया अपलोड", icon: Upload, ok: can("media.write") },
    { href: "/epaper", en: "Today's e-paper", hi: "आज का ई-पेपर", icon: Newspaper, ok: can("epaper.design") },
    { href: "/site", en: "Edit website", hi: "वेबसाइट बदलें", icon: LayoutTemplate, ok: can("site.design") },
    { href: "/ads", en: "New campaign", hi: "नया अभियान", icon: Megaphone, ok: can("ads.manage") },
  ].filter((q) => q.ok);

  return (
    <>
      <PageHeader
        eyebrow={tenant.name}
        title={L(`Namaste, ${user.name.split(" ")[0]}`, `नमस्ते, ${user.name.split(" ")[0]}`)}
        description={reporterView ? L("Your stories and what needs your attention today.", "आपकी ख़बरें और आज के ज़रूरी काम।") : L("How your newsroom, website and e-paper are doing.", "आपका न्यूज़रूम, वेबसाइट और ई-पेपर कैसा चल रहा है।")}
        actions={
          <div role="group" aria-label={L("Date range", "अवधि")} className="flex rounded-lg border border-line bg-surface p-0.5">
            {RANGES.map((r) => (
              <button key={r} onClick={() => setRange(r)} aria-pressed={range === r} className={cn("min-h-9 rounded-md px-3 text-sm font-medium", range === r ? "bg-navy text-white dark:bg-slate-600" : "text-muted hover:text-fg")}>
                {L(`${r} days`, `${r} दिन`)}
              </button>
            ))}
          </div>
        }
      />

      <section aria-label={L("Key numbers", "मुख्य आँकड़े")} className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label={reporterView ? L("My articles", "मेरी ख़बरें") : L("Total articles", "कुल ख़बरें")} value={num(all.length)} icon={<FileText />} />
        <StatCard label={L("Published", "प्रकाशित")} value={num(count("published"))} icon={<CheckCircle2 />} />
        <StatCard label={L("Drafts", "ड्राफ़्ट")} value={num(count("draft"))} icon={<FilePen />} hint={L(`${count("review")} in review`, `${count("review")} समीक्षा में`)} />
        <StatCard label={L("Scheduled", "निर्धारित")} value={num(count("scheduled"))} icon={<CalendarClock />} />
        <StatCard label={reporterView ? L("Views on my stories", "मेरी ख़बरों के व्यू") : L(`Views, last ${range} days`, `व्यू, पिछले ${range} दिन`)} value={compact(views)} icon={<Eye />}
          delta={reporterView || prevViews <= 0 || (db.stats[tenant.id]?.length ?? 0) < range * 2 ? undefined : { value: `${Math.abs(viewDelta).toFixed(1)}%`, up: viewDelta >= 0 }} hint={reporterView ? undefined : L("vs previous period", "पिछली अवधि से")} />
        <StatCard label={L("E-paper editions", "ई-पेपर संस्करण")} value={num(eds.filter((e) => e.status === "published").length)} icon={<Newspaper />} hint={L(`${tenant.editionsThisMonth} this month`, `इस माह ${tenant.editionsThisMonth}`)} />
        <StatCard label={L("Storage used", "स्टोरेज उपयोग")} value={`${storagePct.toFixed(0)}%`} icon={<HardDrive />} hint={`${(tenant.storageUsedMb / 1024).toFixed(1)} / ${plan.storageGb} GB`} />
        <StatCard label={L("Subscription", "सदस्यता")} value={<span className="text-lg">{plan.name}</span>} icon={<CreditCard />}
          hint={sub ? `${L(sub.status === "trialing" ? "Trial" : sub.status === "active" ? "Active" : sub.status === "past_due" ? "Payment due" : "Cancelled", sub.status === "trialing" ? "ट्रायल" : sub.status === "active" ? "सक्रिय" : sub.status === "past_due" ? "भुगतान बाकी" : "रद्द")} · ${L("renews", "नवीनीकरण")} ${dateFmt(sub.periodEnd)}` : undefined} />
      </section>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title={L("Website traffic", "वेबसाइट ट्रैफ़िक")} description={L(`Page views and unique readers, last ${range} days`, `पेज व्यू और पाठक, पिछले ${range} दिन`)} />
          <CardBody>
            {chartData.length ? (
              <TrendChart data={chartData} x="date" series={[{ key: "views", label: L("Page views", "पेज व्यू") }, { key: "readers", label: L("Readers", "पाठक") }]}
                summary={L(`${num(totals.views)} page views and ${num(totals.readers)} readers in ${range} days`, `${range} दिनों में ${num(totals.views)} पेज व्यू`)} />
            ) : <EmptyState title={L("No traffic yet", "अभी ट्रैफ़िक नहीं")} description={L("Publish your first stories and share them on WhatsApp.", "पहली ख़बरें प्रकाशित करें और व्हाट्सऐप पर साझा करें।")} />}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title={L("Quick actions", "त्वरित काम")} />
          <CardBody className="grid grid-cols-2 gap-2 xl:grid-cols-1">
            {quick.map((q) => (
              <Link key={q.href} href={q.href} className={cn(buttonVariants({ variant: "outline" }), "h-11 justify-start")}><q.icon aria-hidden />{L(q.en, q.hi)}</Link>
            ))}
            <a href={`http://localhost:4100/?tenant=${tenant.slug}`} target="_blank" rel="noreferrer" className={cn(buttonVariants({ variant: "ghost" }), "h-11 justify-start")}><ExternalLink aria-hidden />{L("View live site", "लाइव साइट देखें")}</a>
          </CardBody>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title={L("Pending approvals", "स्वीकृति बाकी")} description={reporterView ? L("Your stories waiting for an editor.", "संपादक की प्रतीक्षा में आपकी ख़बरें।") : L("Stories submitted by reporters.", "संवाददाताओं की भेजी ख़बरें।")}
            action={<Link href="/articles?status=review" className="text-sm font-medium text-brand hover:underline">{L("All in review", "सभी समीक्षा में")}</Link>} />
          {pending.length === 0 ? (
            <CardBody><EmptyState icon={<CheckCircle2 />} title={L("Nothing waiting", "कुछ बाकी नहीं")} description={L("All submitted stories have been reviewed.", "सभी भेजी गई ख़बरों की समीक्षा हो चुकी है।")} /></CardBody>
          ) : (
            <ul className="divide-y divide-line">
              {pending.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                  <div className="min-w-0 flex-1">
                    <Link href={`/articles/${a.id}`} className="line-clamp-2 font-medium hover:text-brand">{a.title}</Link>
                    <p className="text-xs text-muted">{db.authors.find((x) => x.id === a.authorId)?.name} · {rel(a.updatedAt)}</p>
                  </div>
                  {can("articles.publish") ? (
                    <div className="flex gap-2">
                      <Link href={`/articles/${a.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>{L("Review", "देखें")}</Link>
                      <Button size="sm" onClick={() => approve(a.id)} loading={busy === a.id}><Check aria-hidden />{L("Approve", "स्वीकृत करें")}</Button>
                    </div>
                  ) : <StatusBadge status={a.status} />}
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <CardHeader title={L("Storage", "स्टोरेज")} description={L(`${plan.name} plan · ${plan.maxFileMb} MB per file`, `${plan.name} प्लान · प्रति फ़ाइल ${plan.maxFileMb} MB`)} />
          <CardBody className="space-y-3">
            <Progress value={storagePct} tone={storagePct >= 100 ? "danger" : storagePct >= 80 ? "warning" : "brand"} label={L("Storage used", "स्टोरेज उपयोग")} />
            <p className="text-sm"><span className="font-semibold">{(tenant.storageUsedMb / 1024).toFixed(1)} GB</span> {L(`of ${plan.storageGb} GB used`, `/ ${plan.storageGb} GB उपयोग`)}</p>
            {storagePct >= 80 && <p className="text-sm text-amber-700 dark:text-amber-300" role="status">{L("Above 80%. Uploads stop at 100%; nothing is deleted.", "80% से अधिक। 100% पर अपलोड रुकेंगे; कुछ भी हटाया नहीं जाएगा।")}</p>}
            <div className="flex flex-wrap gap-2">
              <Link href="/media" className={buttonVariants({ variant: "outline", size: "sm" })}>{L("Manage media", "मीडिया प्रबंधन")}</Link>
              {can("billing.manage") && <Link href="/billing" className={buttonVariants({ variant: "ghost", size: "sm" })}>{L("Add storage", "स्टोरेज बढ़ाएँ")}</Link>}
            </div>
          </CardBody>
        </Card>
      </div>

      {showMoney && !reporterView && (
        <Card className="mt-6">
          <CardHeader title={L("Ad revenue", "विज्ञापन आय")} description={L(`${inr(totals.revenue)} from ${compact(totals.adImpressions)} impressions in ${range} days (demo figures)`, `${range} दिनों में ${compact(totals.adImpressions)} इम्प्रेशन से ${inr(totals.revenue)} (डेमो आँकड़े)`)} />
          <CardBody>
            <BarsChart data={chartData} x="date" series={[{ key: "revenue", label: L("Revenue (₹)", "आय (₹)"), color: "#F59E0B" }]} summary={L(`Ad revenue per day, total ${inr(totals.revenue)}`, `प्रतिदिन विज्ञापन आय, कुल ${inr(totals.revenue)}`)} height={220} />
          </CardBody>
        </Card>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader title={reporterView ? L("My top stories", "मेरी शीर्ष ख़बरें") : L("Top articles", "शीर्ष ख़बरें")} />
          {top.length === 0 ? <CardBody><EmptyState title={L("No published stories yet", "अभी कोई प्रकाशित ख़बर नहीं")} /></CardBody> : (
            <ol className="divide-y divide-line">
              {top.map((a, i) => (
                <li key={a.id} className="flex items-start gap-3 px-5 py-3">
                  <span className="w-5 font-bold text-brand tabular-nums">{i + 1}</span>
                  <Link href={`/articles/${a.id}`} className="line-clamp-2 min-w-0 flex-1 text-sm font-medium hover:text-brand">{a.title}</Link>
                  <span className="text-xs text-muted tabular-nums">{compact(a.views)}</span>
                </li>
              ))}
            </ol>
          )}
        </Card>
        <Card>
          <CardHeader title={L("Recent activity", "हाल की गतिविधि")} />
          {activity.length === 0 ? <CardBody><EmptyState title={L("No activity yet", "अभी कोई गतिविधि नहीं")} /></CardBody> : (
            <ul className="divide-y divide-line">
              {activity.map((a) => (
                <li key={a.id} className="px-5 py-3 text-sm">
                  <span className="font-medium">{db.users.find((u) => u.id === a.userId)?.name ?? L("Someone", "कोई")}</span> {a.action}
                  <span className="block truncate text-muted">{a.target}</span>
                  <span className="text-xs text-muted">{rel(a.at)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <CardHeader title={L("Notifications", "सूचनाएँ")} />
          {notes.length === 0 ? <CardBody><EmptyState title={L("You're all caught up", "कोई नई सूचना नहीं")} /></CardBody> : (
            <ul className="divide-y divide-line">
              {notes.map((n) => (
                <li key={n.id}>
                  <Link href={n.href ?? "/dashboard"} className="block px-5 py-3 hover:bg-surface-2">
                    <span className="flex items-center gap-2 text-sm font-medium">{n.title}{!n.read && <Badge tone="brand">{L("New", "नया")}</Badge>}</span>
                    <span className="block text-xs text-muted">{n.body}</span>
                    <span className="text-xs text-muted">{rel(n.at)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
