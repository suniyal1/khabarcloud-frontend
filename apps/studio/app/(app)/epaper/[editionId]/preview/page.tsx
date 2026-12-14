"use client";

import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import { NoAccess } from "@/components/shell";
import { useCurrent } from "@/lib/session";

// The saved page design lives in localStorage, so the preview renders on the client only.
const EditionPreview = dynamic(() => import("@/components/editors/epaper/preview"), { ssr: false, loading: () => <div className="h-[70vh] animate-pulse rounded-xl bg-surface-2" /> });

export default function EditionPreviewPage() {
  const { editionId } = useParams<{ editionId: string }>();
  const { can } = useCurrent();
  if (!can("epaper.design") && !can("epaper.publish")) return <NoAccess need="epaper.design" />;
  return <EditionPreview editionId={editionId} />;
}
