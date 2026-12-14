"use client";

import * as React from "react";
import { Copy, TriangleAlert } from "lucide-react";
import { Button, Dialog, toast } from "@khabarcloud/ui";
import { useL } from "@/lib/i18n";

/** Shows a freshly created secret exactly once; after closing only its prefix remains anywhere. */
export function SecretOnce({ value, onClose, title }: { value: string | null; onClose: () => void; title: string }) {
  const L = useL();
  const copy = async () => {
    try { await navigator.clipboard.writeText(value ?? ""); toast(L("Copied to clipboard", "क्लिपबोर्ड पर कॉपी हुआ")); }
    catch { toast(L("Copy failed — select the text and copy it manually", "कॉपी विफल — टेक्स्ट चुनकर स्वयं कॉपी करें"), { tone: "error" }); }
  };
  return (
    <Dialog open={!!value} onOpenChange={(o) => !o && onClose()} title={title}
      footer={<Button onClick={onClose}>{L("I have stored it safely", "मैंने इसे सुरक्षित रख लिया")}</Button>}>
      <p role="alert" className="mb-3 flex items-start gap-2 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
        <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
        {L("Copy it now. It is shown only once — we keep only a prefix and a SHA-256 hash, so it cannot be recovered.", "अभी कॉपी करें। यह केवल एक बार दिखेगा — हम केवल प्रीफ़िक्स और SHA-256 हैश रखते हैं, इसलिए यह वापस नहीं मिल सकता।")}
      </p>
      <div className="flex items-center gap-2">
        <code className="min-w-0 flex-1 select-all break-all rounded-md border border-line bg-surface-2 px-3 py-2 font-mono text-xs" aria-label={title}>{value}</code>
        <Button variant="outline" size="icon" onClick={copy} aria-label={L("Copy", "कॉपी करें")}><Copy /></Button>
      </div>
    </Dialog>
  );
}
