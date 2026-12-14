"use client";

import { AlertTriangle, RotateCw } from "lucide-react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert" className="mx-auto flex max-w-xl flex-col items-center px-4 py-16 text-center">
      <AlertTriangle className="size-14 text-amber" aria-hidden />
      <h1 className="mt-4 font-serif text-2xl font-bold">कुछ गड़बड़ हो गई</h1>
      <p className="text-lg font-semibold text-muted" lang="en">Something went wrong</p>
      <p className="mt-3 text-muted">यह पेज अभी लोड नहीं हो सका। कृपया दोबारा कोशिश करें। <span lang="en">This page could not load. Please try again.</span></p>
      {error.digest && <p className="mt-2 font-mono text-xs text-muted">Ref: {error.digest}</p>}
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <button type="button" onClick={reset} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-[var(--kc-primary)] px-4 font-semibold text-white"><RotateCw className="size-4" aria-hidden />दोबारा कोशिश करें / Retry</button>
        <a href="/" className="inline-flex min-h-11 items-center rounded-md border border-line px-4 font-medium hover:bg-surface-2">होम / Home</a>
      </div>
    </div>
  );
}
