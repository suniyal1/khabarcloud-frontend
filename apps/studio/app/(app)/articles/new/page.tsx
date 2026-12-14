"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { articleKind, type ArticleKind } from "@khabarcloud/mock-data";
import { Skeleton } from "@khabarcloud/ui";
import { useCurrent } from "@/lib/session";
import { NoAccess } from "@/components/shell";
import { ArticleEditor } from "@/components/content/article-editor";

function NewArticle() {
  const { can } = useCurrent();
  const k = useSearchParams().get("kind");
  if (!can("articles.write")) return <NoAccess need="articles.write" />;
  return <ArticleEditor id={null} initialKind={(articleKind.options as string[]).includes(k ?? "") ? (k as ArticleKind) : "story"} />;
}

export default function NewArticlePage() {
  return <React.Suspense fallback={<Skeleton className="h-96" />}><NewArticle /></React.Suspense>;
}
