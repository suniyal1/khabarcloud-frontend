"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Clock } from "lucide-react";
import { AuthShell } from "@/components/marketing/auth-shell";
import { signOutEverywhere } from "@/lib/session";
import { useL } from "@/lib/i18n";
import { safeNext } from "@/lib/services/auth";

export default function Page() {
  return <React.Suspense><Expired /></React.Suspense>;
}

function Expired() {
  const L = useL();
  const next = safeNext(useSearchParams().get("next"));
  React.useEffect(() => { void signOutEverywhere(); }, []);
  return (
    <AuthShell title={L("Your session has expired", "आपका सत्र समाप्त हो गया")} description={L("For your security we sign you out after a period of inactivity. Unsaved changes in the editor were kept as an autosaved draft.", "सुरक्षा के लिए कुछ समय निष्क्रिय रहने पर साइन आउट किया जाता है। एडिटर के बिना सहेजे बदलाव ऑटोसेव ड्राफ़्ट में सुरक्षित हैं।")}>
      <Clock className="mb-5 size-10 text-muted" aria-hidden />
      <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="inline-flex h-12 w-full items-center justify-center rounded-lg bg-brand px-6 font-medium text-white hover:bg-brand-600">
        {L("Sign in again", "फिर से साइन इन करें")}
      </Link>
    </AuthShell>
  );
}
