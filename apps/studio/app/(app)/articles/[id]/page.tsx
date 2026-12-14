"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { FileQuestion } from "lucide-react";
import { EmptyState, buttonVariants } from "@khabarcloud/ui";
import { useCurrent } from "@/lib/session";
import { useL } from "@/lib/i18n";
import { NoAccess } from "@/components/shell";
import { ArticleEditor } from "@/components/content/article-editor";

export default function EditArticlePage() {
  const { id } = useParams<{ id: string }>();
  const { db, tenant, can } = useCurrent();
  const L = useL();
  if (!can("articles.write")) return <NoAccess need="articles.write" />;
  const exists = db.articles.some((a) => a.id === id && a.tenantId === tenant?.id);
  if (!exists) return <EmptyState icon={<FileQuestion />} title={L("Story not found", "ख़बर नहीं मिली")} description={L("It may have been deleted, or it belongs to another publication.", "शायद यह हटा दी गई है या किसी और प्रकाशन की है।")} action={<Link href="/articles" className={buttonVariants({ size: "sm" })}>{L("Back to articles", "ख़बरों पर लौटें")}</Link>} />;
  // key: remount the form when switching between stories.
  return <ArticleEditor key={id} id={id} />;
}
