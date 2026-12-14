import Link from "next/link";
import { SearchX } from "lucide-react";

// not-found receives no params, so the copy is bilingual.
export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-16 text-center">
      <SearchX className="size-14 text-[color-mix(in_srgb,var(--kc-primary)_65%,black)]" aria-hidden />
      <h1 className="mt-4 font-serif text-3xl font-bold">404 · ख़बर नहीं मिली</h1>
      <p className="mt-1 text-lg font-semibold text-muted" lang="en">Page not found</p>
      <p className="mt-3 text-muted">यह पेज हटाया जा चुका है या पता ग़लत है। <span lang="en">The story may have been removed or the link is wrong.</span></p>
      <form action="/search" role="search" className="mt-6 flex w-full gap-2">
        <label htmlFor="nf-q" className="sr-only">खोजें / Search</label>
        <input id="nf-q" name="q" type="search" placeholder="ख़बरें खोजें… / Search news…" className="h-11 min-w-0 flex-1 rounded-md border border-line bg-surface px-3" />
        <button type="submit" className="h-11 shrink-0 rounded-md bg-[var(--kc-primary)] px-4 font-semibold text-white">खोजें</button>
      </form>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <Link href="/" className="inline-flex min-h-11 items-center rounded-md border border-line px-4 font-medium hover:bg-surface-2">होम / Home</Link>
        <Link href="/latest" className="inline-flex min-h-11 items-center rounded-md border border-line px-4 font-medium hover:bg-surface-2">ताज़ा ख़बरें / Latest</Link>
      </div>
    </div>
  );
}
