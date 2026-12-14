"use client";

import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import { NoAccess } from "@/components/shell";
import { useCurrent } from "@/lib/session";

// Fabric.js is browser-only, so the whole editor loads on the client.
const EpaperEditor = dynamic(() => import("@/components/editors/epaper/editor"), { ssr: false, loading: () => <div className="h-[70vh] animate-pulse rounded-xl bg-surface-2" /> });

export default function EditEditionPage() {
  const { editionId } = useParams<{ editionId: string }>();
  const { can } = useCurrent();
  if (!can("epaper.design")) return <NoAccess need="epaper.design" />;
  return <EpaperEditor editionId={editionId} />;
}
