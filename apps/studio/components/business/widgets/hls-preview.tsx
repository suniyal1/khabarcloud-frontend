"use client";

import * as React from "react";
import { AlertTriangle } from "lucide-react";
import { useL } from "@/lib/i18n";

/** Preview for a YouTube embed or an HLS stream. hls.js is loaded only in the browser; any failure shows a message instead of a broken player. */
export function StreamPreview({ url, title, audio }: { url: string; title: string; audio?: boolean }) {
  const L = useL();
  const ref = React.useRef<HTMLVideoElement>(null);
  const [error, setError] = React.useState<string | null>(null);
  const isYoutube = /youtube\.com|youtu\.be/.test(url);

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- clear the previous stream error when the URL changes
    setError(null);
    const video = ref.current;
    if (!video || isYoutube || !url) return;
    if (!/^https?:\/\//.test(url)) { setError(L("Enter an http(s) URL", "http(s) URL डालें")); return; }
    let destroyed = false;
    let hls: { destroy(): void } | null = null;
    import("hls.js").then(({ default: Hls }) => {
      if (destroyed) return;
      if (url.includes(".m3u8") && Hls.isSupported()) {
        const h = new Hls();
        hls = h;
        h.on(Hls.Events.ERROR, (_e, data) => { if (data.fatal) { setError(L(`Stream could not be loaded (${data.details}). Readers will see the offline card.`, `स्ट्रीम लोड नहीं हुई (${data.details})। पाठकों को ऑफ़लाइन कार्ड दिखेगा।`)); h.destroy(); } });
        h.loadSource(url);
        h.attachMedia(video);
      } else {
        video.src = url;
      }
    }).catch(() => setError(L("Player failed to load", "प्लेयर लोड नहीं हुआ")));
    return () => { destroyed = true; hls?.destroy(); };
  }, [url, isYoutube]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!url) return <p className="text-sm text-muted">{L("Add a stream URL to preview it.", "पूर्वावलोकन के लिए स्ट्रीम URL जोड़ें।")}</p>;
  if (isYoutube) return <iframe className="aspect-video w-full rounded-lg border border-line" src={url} title={title} allow="encrypted-media; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" loading="lazy" />;
  return (
    <div>
      <video ref={ref} controls muted playsInline className={audio ? "h-12 w-full" : "aspect-video w-full rounded-lg bg-black"} onError={() => setError(L("The browser could not play this stream.", "ब्राउज़र यह स्ट्रीम नहीं चला सका।"))} aria-label={title} />
      {error && <p role="alert" className="mt-2 flex items-start gap-2 text-sm text-danger"><AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />{error}</p>}
    </div>
  );
}
