"use client";

import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import { EmptyState } from "@khabarcloud/ui";
import { NoAccess } from "@/components/shell";
import { useCurrent } from "@/lib/session";
import { useL } from "@/lib/i18n";
import { pageTypes, type PageType } from "@/lib/services/site";

const SiteBuilder = dynamic(() => import("@/components/editors/site-builder"), { ssr: false, loading: () => <div className="h-[70vh] animate-pulse rounded-xl bg-surface-2" /> });

export default function SiteEditorPage() {
  const L = useL();
  const { pageType } = useParams<{ pageType: string }>();
  const { can } = useCurrent();
  if (!can("site.design")) return <NoAccess need="site.design" />;
  if (!pageTypes.includes(pageType as PageType)) return <EmptyState title={L("Unknown page type", "अज्ञात पेज टाइप")} description={L("Pick a page from the website builder overview.", "वेबसाइट बिल्डर से पेज चुनें।")} />;
  return <SiteBuilder pageType={pageType as PageType} />;
}
