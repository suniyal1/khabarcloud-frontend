"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { FileQuestion, Pencil, Globe, Archive } from "lucide-react";
import { Button, Card, CardBody, EmptyState, PageHeader, buttonVariants, toast } from "@khabarcloud/ui";
import { useCurrent } from "@/lib/session";
import { useL, dateFmt } from "@/lib/i18n";
import { NoAccess } from "@/components/shell";
import { StatusBadge } from "@/components/content/ui";
import { LiveUpdatesPanel } from "@/components/content/live-updates";
import { transition } from "@/lib/services/content";

export default function LiveBlogDeskPage() {
  const { id } = useParams<{ id: string }>();
  const { db, user, tenant, can } = useCurrent();
  const L = useL();
  if (!tenant || !user) return null;
  if (!can("articles.write")) return <NoAccess need="articles.write" />;
  const a = db.articles.find((x) => x.id === id && x.tenantId === tenant.id && x.kind === "live");
  if (!a) return <EmptyState icon={<FileQuestion />} title={L("Live blog not found", "लाइव ब्लॉग नहीं मिला")} action={<Link href="/live-blogs" className={buttonVariants({ size: "sm" })}>{L("All live blogs", "सभी लाइव ब्लॉग")}</Link>} />;
  const own = db.authors.find((x) => x.id === a.authorId)?.userId === user.id;
  const editable = can("articles.publish") || (own && a.status !== "archived");
  const act = (action: "publish" | "archive" | "submit") => transition([a.id], action, user.id).then(() => toast(action === "publish" ? L("Live blog is now live", "लाइव ब्लॉग अब लाइव है") : action === "archive" ? L("Coverage ended and archived", "कवरेज समाप्त, संग्रहित") : L("Sent for review", "समीक्षा हेतु भेजा")));

  return (
    <>
      <PageHeader eyebrow={<Link href="/live-blogs" className="hover:underline">{L("Live blogs", "लाइव ब्लॉग")}</Link>} title={a.title}
        description={<span className="inline-flex flex-wrap items-center gap-2"><StatusBadge status={a.status} />{a.publishedAt && <span>{L(`Live since ${dateFmt(a.publishedAt, true)}`, `${dateFmt(a.publishedAt, true)} से लाइव`)}</span>}</span>}
        actions={<>
          <Link href={`/articles/${a.id}`} className={buttonVariants({ variant: "outline" })}><Pencil aria-hidden />{L("Edit details", "विवरण संपादित करें")}</Link>
          {can("articles.publish") && a.status !== "published" && a.status !== "archived" && <Button onClick={() => act("publish")}><Globe aria-hidden />{L("Go live", "लाइव करें")}</Button>}
          {!can("articles.publish") && a.status === "draft" && <Button onClick={() => act("submit")}>{L("Submit for review", "समीक्षा हेतु भेजें")}</Button>}
          {can("articles.publish") && a.status === "published" && <Button variant="outline" onClick={() => act("archive")}><Archive aria-hidden />{L("End coverage", "कवरेज समाप्त करें")}</Button>}
        </>} />
      <Card className="mx-auto max-w-3xl"><CardBody><LiveUpdatesPanel article={a} editable={editable} /></CardBody></Card>
    </>
  );
}
