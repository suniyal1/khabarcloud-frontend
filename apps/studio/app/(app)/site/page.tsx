"use client";

import * as React from "react";
import Link from "next/link";
import { Eye, LayoutTemplate, Menu, Palette, PenSquare } from "lucide-react";
import { useDb } from "@khabarcloud/api-client";
import { Badge, Button, Card, CardBody, CardHeader, Dialog, PageHeader, Table, Td, Th, buttonVariants } from "@khabarcloud/ui";
import { NoAccess } from "@/components/shell";
import { useCurrent } from "@/lib/session";
import { useL, dateFmt } from "@/lib/i18n";
import { layoutsOf, pageTypes, publishedLayout, type PageType } from "@/lib/services/site";
import { FramePreview, DeviceToggle, type Device } from "@/components/editors/frame-preview";
import { RenderBlocks } from "@/components/editors/site-blocks";
import { customLinksOf, layoutData, pageTypeLabel, useSiteCtx } from "@/components/editors/site-ctx";

export default function SiteOverviewPage() {
  const L = useL();
  const db = useDb();
  const { tenant, can } = useCurrent();
  const ctx = useSiteCtx();
  const [preview, setPreview] = React.useState<PageType | null>(null);
  const [device, setDevice] = React.useState<Device>("desktop");
  if (!can("site.design")) return <NoAccess need="site.design" />;
  if (!tenant || !ctx) return null;
  const theme = db.themes.find((t) => t.id === tenant.themeId);
  const links = customLinksOf(layoutData(db, tenant, "header", "published"));

  return (
    <>
      <PageHeader eyebrow={L("Design", "डिज़ाइन")} title={L("Website builder", "वेबसाइट बिल्डर")}
        description={L("Arrange responsive sections for each page type. Drafts stay private until you publish; every save is a version you can roll back to.", "हर पेज टाइप के लिए रेस्पॉन्सिव सेक्शन सजाएँ। ड्राफ़्ट प्रकाशित होने तक निजी रहते हैं; हर सेव एक वर्ज़न है जिस पर लौट सकते हैं।")}
        actions={<><Link href="/site/navigation" className={buttonVariants({ variant: "outline" })}><Menu />{L("Navigation", "नेविगेशन")}</Link><Link href="/themes" className={buttonVariants({ variant: "outline" })}><Palette />{L("Themes", "थीम")}</Link></>} />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader title={L("Current theme", "वर्तमान थीम")} />
          <CardBody className="space-y-3">
            <div className="h-24 rounded-lg" style={{ background: `linear-gradient(135deg, ${tenant.primaryColor}, ${theme?.tokens.accent ?? "#F59E0B"})` }} aria-hidden />
            <p className="font-semibold">{theme?.name ?? "—"} <span className="text-sm font-normal text-muted">v{theme?.version}</span></p>
            <p className="text-sm text-muted">{theme?.description}</p>
            <div className="flex flex-wrap gap-2 text-xs">
              <Badge>{L("Layout", "लेआउट")}: {theme?.layoutStyle}</Badge>
              <Badge><span className="inline-block size-3 rounded-full" style={{ background: tenant.primaryColor }} aria-hidden />{tenant.primaryColor}</Badge>
              {theme?.isPremium && <Badge tone="warning">{L("Premium", "प्रीमियम")}</Badge>}
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href={`/themes/${theme?.id ?? ""}`} className={buttonVariants({ variant: "outline", size: "sm" })}>{L("Theme settings & custom CSS", "थीम सेटिंग्स व कस्टम CSS")}</Link>
            </div>
            <p className="text-xs text-muted">{L("Custom CSS is stored as text, sanitised and scoped to your site; JavaScript is never run.", "कस्टम CSS टेक्स्ट के रूप में, साफ़ व सीमित; JavaScript कभी नहीं चलता।")}</p>
          </CardBody>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title={L("Page types", "पेज टाइप")} description={L("Header and footer wrap every page; home, category and article pages each have their own section set.", "हेडर व फ़ुटर हर पेज पर; होम, कैटेगरी और ख़बर पेज के अपने सेक्शन हैं।")} />
          <Table caption={L("Page layouts", "पेज लेआउट")}>
            <thead><tr><Th>{L("Page", "पेज")}</Th><Th>{L("Status", "स्थिति")}</Th><Th>{L("Live version", "लाइव वर्ज़न")}</Th><Th>{L("Last saved", "अंतिम सेव")}</Th><Th><span className="sr-only">{L("Actions", "कार्रवाई")}</span></Th></tr></thead>
            <tbody>
              {pageTypes.map((p) => {
                const rows = layoutsOf(db, tenant.id, p);
                const latest = rows[0];
                const live = publishedLayout(db, tenant.id, p);
                const pendingDraft = latest && latest.status === "draft";
                return (
                  <tr key={p}>
                    <Td className="font-medium"><span className="inline-flex items-center gap-2"><LayoutTemplate className="size-4 text-muted" aria-hidden />{pageTypeLabel(L, p)}</span></Td>
                    <Td>{pendingDraft ? <Badge tone="warning">{L(`Draft v${latest.version} pending`, `ड्राफ़्ट v${latest.version} बाकी`)}</Badge> : <Badge tone="success">{L("Published", "प्रकाशित")}</Badge>}</Td>
                    <Td className="tabular-nums">{live ? `v${live.version}` : "—"} <span className="text-xs text-muted">({rows.length} {L("versions", "वर्ज़न")})</span></Td>
                    <Td className="text-sm text-muted">{latest ? dateFmt(latest.savedAt, true) : "—"}</Td>
                    <Td>
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => setPreview(p)} aria-label={`${L("Preview", "प्रीव्यू")} ${pageTypeLabel(L, p)}`}><Eye /></Button>
                        <Link href={`/site/editor/${p}`} className={buttonVariants({ size: "sm" })}><PenSquare />{L("Edit", "संपादित करें")}</Link>
                      </div>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        </Card>
      </div>

      <Dialog open={!!preview} onOpenChange={(o) => !o && setPreview(null)} size="xl" title={preview ? `${pageTypeLabel(L, preview)} · ${L("live version", "लाइव वर्ज़न")}` : ""}>
        {preview && (
          <div className="space-y-3">
            <DeviceToggle value={device} onChange={setDevice} />
            <FramePreview device={device} title={L("Page preview", "पेज प्रीव्यू")} height={640}>
              <RenderBlocks pageType={preview} data={layoutData(db, tenant, preview, "published")} ctx={ctx} links={links} />
            </FramePreview>
          </div>
        )}
      </Dialog>
    </>
  );
}
