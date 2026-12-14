"use client";

import * as React from "react";
import { preconnect } from "react-dom";
import { bff } from "@/lib/bff";
import { useL } from "@/lib/i18n";
import { loadScript } from "@/lib/load-script";

type Gis = { accounts: { id: { initialize(o: object): void; renderButton(el: HTMLElement, o: object): void } } };
declare global { interface Window { google?: Gis } }
const GSI = "https://accounts.google.com/gsi/client";

/** Google's multi-colour "G" (used while Google's own button loads, or when Google sign-in is not set up). */
export const GoogleG = () => (
  <svg viewBox="0 0 48 48" className="size-5" aria-hidden>
    <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z" />
    <path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.6 10.7l7.9-6.1z" />
    <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.2-8.5 2.2-6.3 0-11.6-4.1-13.5-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z" />
  </svg>
);

/** "Sign in / Sign up with Google" (Google Identity Services). Gives the ID token to onCredential; the BFF verifies it. */
export function GoogleButton({ mode, onCredential, disabled = false }: { mode: "login" | "signup"; onCredential: (credential: string) => void; disabled?: boolean }) {
  const L = useL();
  const ref = React.useRef<HTMLDivElement>(null);
  const cb = React.useRef(onCredential);
  cb.current = onCredential;
  const [state, setState] = React.useState<"loading" | "ready" | "off">("loading");
  preconnect("https://accounts.google.com");   // emitted in the page head, so the TLS handshake is done before the script is asked for

  React.useEffect(() => {
    let live = true;
    void (async () => {
      // config and Google's script load side by side instead of one after the other
      const script = loadScript(GSI).then(() => true, () => false);
      const cfg = await bff.googleConfig().catch(() => ({ clientId: null }));
      if (!cfg.clientId) return live && setState("off");
      if (!(await script)) return live && setState("off");
      if (!live || !ref.current || !window.google) return;
      window.google.accounts.id.initialize({ client_id: cfg.clientId, ux_mode: "popup", context: mode === "signup" ? "signup" : "signin",
        callback: (r: { credential: string }) => cb.current(r.credential) });
      window.google.accounts.id.renderButton(ref.current, { theme: "outline", size: "large", shape: "rectangular", logo_alignment: "left", width: 320,
        text: mode === "signup" ? "signup_with" : "signin_with" });
      setState("ready");
    })();
    return () => { live = false; };
  }, [mode]);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 text-xs text-muted" aria-hidden><span className="h-px flex-1 bg-line" />{L("or", "या")}<span className="h-px flex-1 bg-line" /></div>
      {/* Google's button is an iframe we cannot disable, so inert blocks clicks and keyboard focus */}
      <div ref={ref} inert={disabled} aria-disabled={disabled || undefined} className={state === "ready" ? `flex justify-center ${disabled ? "cursor-not-allowed opacity-50" : ""}` : "hidden"} />
      {state !== "ready" && (
        // while Google's button is on its way the placeholder looks normal (no fade), so the page does not flash a disabled button
        <button type="button" disabled aria-busy={state === "loading" || undefined} className={`flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-line bg-surface text-sm font-medium ${state === "off" || disabled ? "opacity-70" : ""}`}>
          <GoogleG />{mode === "signup" ? L("Sign up with Google", "Google से साइन अप करें") : L("Sign in with Google", "Google से साइन इन करें")}
        </button>
      )}
      {state === "off" && <p className="text-center text-xs text-muted">{L("Google sign-in is not set up yet. Use the email code for now.", "Google साइन-इन अभी सेट नहीं है। अभी ईमेल कोड इस्तेमाल करें।")}</p>}
    </div>
  );
}
