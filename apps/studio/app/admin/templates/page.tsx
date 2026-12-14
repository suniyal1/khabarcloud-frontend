"use client";

import * as React from "react";
import { Badge, Card, CardBody, PageHeader, Switch, Tabs, TabsContent, TabsList, TabsTrigger, toast } from "@khabarcloud/ui";
import { ReadOnlyNote, useAdmin } from "@/components/business/admin/shell";
import { adminService } from "@/lib/services/admin";
import { useL } from "@/lib/i18n";

const kinds = [["website", "Website", "वेबसाइट"], ["epaper", "E-paper", "ई-पेपर"], ["magazine", "Magazine", "पत्रिका"]] as const;

export default function TemplateCatalog() {
  const { db, isSuper, actor } = useAdmin();
  const L = useL();
  return (
    <>
      <PageHeader eyebrow={L("Platform", "प्लेटफ़ॉर्म")} title={L("Template catalog", "टेम्पलेट कैटलॉग")} description={L("Starting templates shown in sign-up and in the e-paper editor.", "साइन-अप और ई-पेपर एडिटर में दिखने वाले शुरुआती टेम्पलेट।")} />
      {!isSuper && <div className="mb-4"><ReadOnlyNote /></div>}
      <Tabs defaultValue="website">
        <TabsList>{kinds.map(([k, en, hi]) => <TabsTrigger key={k} value={k}>{L(en, hi)} ({db.templates.filter((t) => t.kind === k).length})</TabsTrigger>)}</TabsList>
        {kinds.map(([k]) => (
          <TabsContent key={k} value={k}>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {db.templates.filter((t) => t.kind === k).map((t) => (
                <Card key={t.id} className="overflow-hidden">
                  <div className="flex h-28 items-end gap-1 p-3" style={{ background: `hsl(${t.hue} 45% 88%)` }} aria-hidden>
                    <span className="h-full w-2/3 rounded-sm" style={{ background: `hsl(${t.hue} 45% 70%)` }} /><span className="h-2/3 w-1/3 rounded-sm" style={{ background: `hsl(${t.hue} 45% 60%)` }} />
                  </div>
                  <CardBody className="space-y-2">
                    <div className="flex items-start justify-between gap-2"><p className="font-semibold">{t.name}</p>{t.isPremium ? <Badge tone="warning">{L("Premium", "प्रीमियम")}</Badge> : <Badge>{L("Free", "फ़्री")}</Badge>}</div>
                    <p className="text-sm text-muted">{t.description}</p>
                    <label className="flex min-h-10 items-center justify-between text-sm">{L("Premium only", "सिर्फ़ प्रीमियम")}
                      <Switch checked={t.isPremium} disabled={!isSuper} label={L(`Premium ${t.name}`, `${t.name} प्रीमियम`)} onCheckedChange={(v) => void adminService.updateTemplate(actor, t.id, v).then(() => toast(L("Template updated", "टेम्पलेट अपडेट")))} />
                    </label>
                  </CardBody>
                </Card>
              ))}
            </div>
          </TabsContent>
        ))}
      </Tabs>
    </>
  );
}
