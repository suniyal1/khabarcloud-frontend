// Unknown, suspended or deleted publication (notFound() from getSite in the tenant layout).
export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col items-center justify-center px-4 text-center">
      <h1 className="font-serif text-3xl font-bold">यह अख़बार उपलब्ध नहीं है</h1>
      <p className="mt-1 text-lg text-muted" lang="en">This publication is not available</p>
      <p className="mt-3 text-muted" lang="en">The address may be wrong, or the site has been suspended. Try one of the demo publications:</p>
      <ul className="mt-4 flex flex-wrap justify-center gap-2">
        {["suryodaytimes", "dainiknews", "puneledger"].map((s) => <li key={s}><a href={`/?tenant=${s}`} className="inline-flex min-h-11 items-center rounded-md border border-line px-4 hover:bg-surface-2">{s}</a></li>)}
      </ul>
    </main>
  );
}
