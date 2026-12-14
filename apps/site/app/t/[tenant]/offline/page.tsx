import type { Metadata } from "next";
import { WifiOff } from "lucide-react";
import { getSite, pageMeta } from "@/lib/tenant";
import { Container } from "@/components/site/bits";
import { SavedEditions } from "@/components/islands/offline";

type P = { params: Promise<{ tenant: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { tenant: slug } = await params;
  const { tenant } = getSite(slug);
  return pageMeta(tenant, "/offline", "ऑफ़लाइन · Offline", undefined, { robots: { index: false, follow: false } });
}

/** Fallback the service worker serves when a page is neither reachable nor cached. Always shown in both languages. */
export default async function Offline({ params }: P) {
  const { tenant: slug } = await params;
  const { tenant, ctx } = getSite(slug);
  return (
    <Container className="max-w-2xl">
      <div className="rounded-[var(--kc-radius)] border border-line bg-surface p-6 text-center">
        <WifiOff className="mx-auto size-10 text-muted" aria-hidden />
        <h1 className="mt-3 font-serif text-2xl font-bold">आप ऑफ़लाइन हैं <span className="block text-lg font-normal text-muted" lang="en">You are offline</span></h1>
        <p className="mt-2 text-muted">इंटरनेट कनेक्शन नहीं मिला। सहेजे गए ई-पेपर नीचे पढ़ें या कनेक्शन लौटने पर फिर कोशिश करें।</p>
        <p className="mt-1 text-muted" lang="en">No internet connection. Read your saved e-paper editions below, or try again when you are back online.</p>
        {/* Plain <a> so the retry is a real navigation through the service worker */}
        <a href="/" className="mt-5 inline-flex min-h-11 items-center rounded-md bg-[var(--kc-primary)] px-5 font-semibold text-white">फिर कोशिश करें · Try again</a>
      </div>
      <div className="mt-6"><SavedEditions tenant={tenant.slug} locale={ctx.locale} /></div>
    </Container>
  );
}
