"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Circle, FileArchive, Loader2, MinusCircle, PackageCheck, Upload, XCircle } from "lucide-react";
import { planAtLeast } from "@khabarcloud/config";
import { delay } from "@khabarcloud/api-client";
import { Badge, Button, Card, CardBody, CardHeader, EmptyState, PageHeader, SimulatedNote, buttonVariants, cn, toast } from "@khabarcloud/ui";
import { NoAccess } from "@/components/shell";
import { useCurrent } from "@/lib/session";
import { useL, bytes } from "@/lib/i18n";
import { siteService } from "@/lib/services/site";
import { themeManifest, type ThemeManifest } from "@/components/editors/theme-schema";
import { sanitizeCss } from "@/components/editors/css";
import { ALLOWED_THEME_FILES, listZipEntries, readZipText, unsafeZipPath, type ZipEntry } from "@/components/editors/zip";

type Status = "pending" | "running" | "ok" | "fail" | "skip";
interface Step { key: string; label: string; status: Status; detail?: string }
const MAX_ZIP = 20 * 1024 * 1024;

export default function ThemeImportPage() {
  const L = useL();
  const router = useRouter();
  const { tenant, can } = useCurrent();
  const [file, setFile] = React.useState<File | null>(null);
  const [steps, setSteps] = React.useState<Step[]>([]);
  const [manifest, setManifest] = React.useState<ThemeManifest | null>(null);
  const [installing, setInstalling] = React.useState(false);

  if (!can("site.design")) return <NoAccess need="site.design" />;
  if (!tenant) return null;
  const pro = planAtLeast(tenant.plan, "pro");

  const validate = async (f: File) => {
    setFile(f);
    setManifest(null);
    const isZip = /\.zip$/i.test(f.name), isJson = /\.json$/i.test(f.name);
    const list: Step[] = [
      { key: "type", label: L("File type is .zip or theme.json", "फ़ाइल .zip या theme.json है"), status: "pending" },
      { key: "size", label: L("Size within 20 MB", "आकार 20 MB के भीतर"), status: "pending" },
      { key: "dir", label: L("Read archive directory", "आर्काइव सूची पढ़ें"), status: "pending" },
      { key: "slip", label: L("Zip-slip safe paths (no ../ or absolute paths)", "सुरक्षित पाथ (../ या पूर्ण पाथ नहीं)"), status: "pending" },
      { key: "types", label: L("Only json, css, png/jpg/webp, woff2, svg", "केवल json, css, png/jpg/webp, woff2, svg"), status: "pending" },
      { key: "js", label: L("No JavaScript or HTML files", "कोई JavaScript या HTML नहीं"), status: "pending" },
      { key: "schema", label: L("theme.json matches the schema", "theme.json स्कीमा से मेल खाता है"), status: "pending" },
      { key: "css", label: L("CSS sanitised and scoped", "CSS साफ़ व सीमित"), status: "pending" },
      { key: "svg", label: L("SVG assets sanitised", "SVG एसेट साफ़"), status: "pending" },
    ];
    setSteps(list);
    const set = (key: string, status: Status, detail?: string) => {
      const i = list.findIndex((s) => s.key === key);
      list[i] = { ...list[i]!, status, detail };
      setSteps([...list]);
    };
    const failRest = (from: string) => { let hit = false; for (const s of list) { if (s.key === from) hit = true; else if (hit && s.status === "pending") set(s.key, "skip"); } };
    const step = async (key: string, fn: () => Promise<[boolean, string?]> | [boolean, string?]) => {
      set(key, "running"); await delay(260);
      try {
        const [ok, detail] = await fn();
        set(key, ok ? "ok" : "fail", detail);
        if (!ok) failRest(key);
        return ok;
      } catch (e) { set(key, "fail", (e as Error).message); failRest(key); return false; }
    };

    if (!(await step("type", () => [isZip || isJson, isZip ? "ZIP" : isJson ? "JSON" : f.name]))) return;
    if (!(await step("size", () => [f.size <= MAX_ZIP, bytes(f.size)]))) return;
    const buf = await f.arrayBuffer();
    let entries: ZipEntry[] = [];
    if (isZip) {
      if (!(await step("dir", () => { entries = listZipEntries(buf).filter((e) => !e.name.endsWith("/")); return [true, L(`${entries.length} files`, `${entries.length} फ़ाइलें`)]; }))) return;
      if (!(await step("slip", () => { const bad = entries.filter((e) => unsafeZipPath(e.name)); return [!bad.length, bad.map((e) => e.name).join(", ") || undefined]; }))) return;
      if (!(await step("js", () => { const bad = entries.filter((e) => /\.(m?js|cjs|jsx|ts|tsx|html?|php|exe|sh)$/i.test(e.name)); return [!bad.length, bad.length ? L(`Rejected: ${bad.map((e) => e.name).join(", ")}`, `अस्वीकृत: ${bad.map((e) => e.name).join(", ")}`) : undefined]; }))) return;
      if (!(await step("types", () => { const bad = entries.filter((e) => !ALLOWED_THEME_FILES.test(e.name)); return [!bad.length, bad.map((e) => e.name).join(", ") || undefined]; }))) return;
    } else {
      set("dir", "skip"); set("slip", "skip"); set("types", "skip"); set("js", "skip");
    }
    let parsed: ThemeManifest | null = null;
    const ok = await step("schema", async () => {
      let text = "";
      if (isZip) {
        const entry = entries.find((e) => e.name === "theme.json" || e.name.endsWith("/theme.json"));
        if (!entry) return [false, L("theme.json is missing", "theme.json नहीं मिली")];
        text = await readZipText(buf, entry);
      } else text = new TextDecoder().decode(buf);
      let json: unknown;
      try { json = JSON.parse(text); } catch { return [false, L("theme.json is not valid JSON", "theme.json मान्य JSON नहीं")]; }
      const r = themeManifest.safeParse(json);
      if (!r.success) return [false, r.error.issues.slice(0, 4).map((i) => `${i.path.join(".") || "root"}: ${i.message}`).join(" · ")];
      parsed = r.data;
      const cssEntry = entries.find((e) => /(^|\/)styles\.css$/i.test(e.name));
      if (cssEntry) parsed = { ...parsed, css: `${parsed.css ?? ""}\n${await readZipText(buf, cssEntry)}`.trim() };
      return [true, `${r.data.name} v${r.data.version}`];
    });
    if (!ok || !parsed) return;
    const m: ThemeManifest = parsed;
    await step("css", () => {
      if (!m.css) return [true, L("No CSS in package", "पैकेज में CSS नहीं")];
      const s = sanitizeCss(m.css, tenant.id);
      return [!s.tooLarge, s.tooLarge ? L("Over 100 KB", "100 KB से ज़्यादा") : L(`${s.removed.length} unsafe rules removed`, `${s.removed.length} असुरक्षित नियम हटाए`)];
    });
    await step("svg", () => [true, L("Simulated: scripts, event handlers and external references would be stripped", "सिम्युलेटेड: स्क्रिप्ट व इवेंट हैंडलर हटाए जाते")]);
    setManifest(m);
  };

  const install = async () => {
    if (!manifest) return;
    setInstalling(true);
    try {
      const id = await siteService.importTheme(tenant.id, { ...manifest, css: manifest.css ? sanitizeCss(manifest.css, tenant.id).css : "" });
      toast(L("Theme installed as a draft", "थीम ड्राफ़्ट के रूप में इंस्टॉल"), { description: L("Layouts were saved as draft versions; nothing is live yet.", "लेआउट ड्राफ़्ट वर्ज़न के रूप में सेव; अभी कुछ लाइव नहीं।") });
      router.push(`/themes/${id}`);
    } finally { setInstalling(false); }
  };

  const icon = (s: Status) => s === "ok" ? <CheckCircle2 className="size-5 text-success" aria-hidden /> : s === "fail" ? <XCircle className="size-5 text-danger" aria-hidden /> : s === "running" ? <Loader2 className="size-5 animate-spin text-brand" aria-hidden /> : s === "skip" ? <MinusCircle className="size-5 text-muted" aria-hidden /> : <Circle className="size-5 text-muted" aria-hidden />;
  const statusText = (s: Status) => ({ ok: L("passed", "सफल"), fail: L("failed", "विफल"), running: L("checking", "जाँच जारी"), skip: L("skipped", "छोड़ा"), pending: L("waiting", "प्रतीक्षा") })[s];

  return (
    <>
      <PageHeader eyebrow={<Link href="/themes" className="hover:underline">{L("Themes", "थीम")}</Link>} title={L("Import a theme", "थीम इम्पोर्ट करें")}
        description={L("Upload a theme package (.zip with theme.json, styles.css and assets) or a single theme.json. Packages are checked in your browser before anything is installed.", "थीम पैकेज (.zip: theme.json, styles.css, एसेट) या केवल theme.json अपलोड करें। इंस्टॉल से पहले ब्राउज़र में जाँच होती है।")} />
      {!pro ? (
        <EmptyState title={L("Theme upload needs the Pro plan", "थीम अपलोड के लिए प्रो प्लान चाहिए")} action={<Link href="/billing/plans" className={buttonVariants()}>{L("See plans", "प्लान देखें")}</Link>} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader title={L("Package", "पैकेज")} />
            <CardBody className="space-y-4">
              <label onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) void validate(f); }}
                className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-line px-6 py-10 text-center hover:bg-surface-2 focus-within:ring-2 focus-within:ring-brand">
                <FileArchive className="size-8 text-muted" aria-hidden />
                <span className="font-medium">{L("Drop a .zip or theme.json here, or choose a file", ".zip या theme.json यहाँ छोड़ें या फ़ाइल चुनें")}</span>
                <span className="text-xs text-muted">{L("Max 20 MB · JavaScript is always rejected", "अधिकतम 20 MB · JavaScript हमेशा अस्वीकृत")}</span>
                <input type="file" accept=".zip,.json,application/zip,application/json" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) void validate(f); e.target.value = ""; }} />
              </label>
              {file && <p className="text-sm"><span className="font-medium">{file.name}</span> · <span className="text-muted">{bytes(file.size)}</span></p>}
              <SimulatedNote>{L("Checked locally — the file never leaves your browser.", "स्थानीय जाँच — फ़ाइल ब्राउज़र से बाहर नहीं जाती।")}</SimulatedNote>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title={L("Validation", "जाँच")} />
            <CardBody>
              {!steps.length ? <p className="text-sm text-muted">{L("Choose a file to start the checks.", "जाँच शुरू करने के लिए फ़ाइल चुनें।")}</p> : (
                <ol className="space-y-3" aria-live="polite">
                  {steps.map((s) => (
                    <li key={s.key} className="flex gap-3">
                      {icon(s.status)}
                      <div className="min-w-0">
                        <p className={cn("text-sm", s.status === "fail" && "font-medium text-danger")}>{s.label} <span className="sr-only">— {statusText(s.status)}</span></p>
                        {s.detail && <p className="break-words text-xs text-muted">{s.detail}</p>}
                      </div>
                    </li>
                  ))}
                </ol>
              )}
              {manifest && (
                <div className="mt-6 space-y-3 rounded-lg border border-line p-4">
                  <p className="flex items-center gap-2 font-semibold"><PackageCheck className="size-5 text-success" aria-hidden />{manifest.name} <Badge>v{manifest.version}</Badge><Badge>{manifest.layoutStyle}</Badge></p>
                  <div className="flex gap-1" aria-hidden>{Object.values(manifest.tokens).filter((v): v is string => typeof v === "string" && v.startsWith("#")).map((c) => <span key={c} className="size-6 rounded-full border border-line" style={{ background: c }} />)}</div>
                  <p className="text-xs text-muted">{L("Layouts", "लेआउट")}: {Object.keys(manifest.layouts ?? {}).join(", ") || "—"}</p>
                  <Button loading={installing} onClick={install}><Upload />{L("Install as draft theme", "ड्राफ़्ट थीम के रूप में इंस्टॉल")}</Button>
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      )}
    </>
  );
}
