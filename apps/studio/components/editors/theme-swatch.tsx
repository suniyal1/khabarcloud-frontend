import type { Theme } from "@khabarcloud/mock-data";

export function ThemeSwatch({ theme }: { theme: Theme }) {
  const t = theme.tokens;
  return (
    <div className="relative h-36 overflow-hidden" style={{ background: t.background, borderRadius: 0 }} aria-hidden>
      <div className="h-6" style={{ background: t.primary }} />
      <div className="space-y-2 p-3">
        <div className="h-3 w-2/3" style={{ background: t.text, opacity: 0.85, borderRadius: t.radius }} />
        <div className="grid grid-cols-3 gap-2">
          {[0, 1, 2].map((i) => <div key={i} className="h-12" style={{ background: `hsl(${theme.previewHue + i * 20} 35% 75%)`, borderRadius: t.radius }} />)}
        </div>
        <div className="flex gap-2"><div className="h-2 w-10" style={{ background: t.accent, borderRadius: t.radius }} /><div className="h-2 w-16 opacity-40" style={{ background: t.text }} /></div>
      </div>
      <span className="absolute bottom-2 right-2 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-white">{theme.layoutStyle}</span>
    </div>
  );
}
