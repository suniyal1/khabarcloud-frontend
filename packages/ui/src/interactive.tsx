"use client";

import * as React from "react";
import { Dialog as D, Tabs as Tb, Switch as Sw, DropdownMenu as DM, Tooltip as Tt, Popover as Pp } from "radix-ui";
import { X } from "lucide-react";
import { cn, buttonVariants, Button } from "./primitives";

export function Switch({ checked, onCheckedChange, label, disabled, id }: { checked: boolean; onCheckedChange: (v: boolean) => void; label: string; disabled?: boolean; id?: string }) {
  return (
    <Sw.Root id={id} checked={checked} onCheckedChange={onCheckedChange} disabled={disabled} aria-label={label}
      className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full bg-slate-300 transition-colors data-[state=checked]:bg-brand disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-600">
      <Sw.Thumb className="block size-5 translate-x-0.5 rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-[22px]" />
    </Sw.Root>
  );
}

// ---------------- Tabs ----------------
export const Tabs = Tb.Root;
export const TabsList = ({ className, ...p }: React.ComponentProps<typeof Tb.List>) => (
  <Tb.List className={cn("kc-scrollbar-none flex gap-1 overflow-x-auto border-b border-line", className)} {...p} />
);
export const TabsTrigger = ({ className, ...p }: React.ComponentProps<typeof Tb.Trigger>) => (
  <Tb.Trigger className={cn("-mb-px whitespace-nowrap border-b-2 border-transparent px-3 py-2.5 text-sm font-medium text-muted hover:text-fg data-[state=active]:border-brand data-[state=active]:text-fg cursor-pointer", className)} {...p} />
);
export const TabsContent = ({ className, ...p }: React.ComponentProps<typeof Tb.Content>) => <Tb.Content className={cn("pt-5 focus-visible:outline-none", className)} {...p} />;


// ---------------- Dialog & Sheet ----------------
export function Dialog({ open, onOpenChange, title, description, children, footer, size = "md" }: { open: boolean; onOpenChange: (o: boolean) => void; title: React.ReactNode; description?: React.ReactNode; children?: React.ReactNode; footer?: React.ReactNode; size?: "sm" | "md" | "lg" | "xl" }) {
  const w = { sm: "max-w-sm", md: "max-w-lg", lg: "max-w-2xl", xl: "max-w-4xl" }[size];
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px]" />
        <D.Content className={cn("fixed left-1/2 top-1/2 z-50 flex max-h-[90dvh] w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-xl border border-line bg-surface shadow-[var(--shadow-pop)] focus:outline-none", w)}>
          <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
            <div>
              <D.Title className="text-lg font-semibold">{title}</D.Title>
              {description ? <D.Description className="mt-1 text-sm text-muted">{description}</D.Description> : <D.Description className="sr-only">{typeof title === "string" ? title : "Dialog"}</D.Description>}
            </div>
            <D.Close className={buttonVariants({ variant: "ghost", size: "iconSm" })} aria-label="Close"><X /></D.Close>
          </div>
          <div className="overflow-y-auto px-5 py-4">{children}</div>
          {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-3">{footer}</div>}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}

export function Sheet({ open, onOpenChange, title, children, side = "left", className }: { open: boolean; onOpenChange: (o: boolean) => void; title: string; children: React.ReactNode; side?: "left" | "right"; className?: string }) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-slate-950/50" />
        <D.Content className={cn("fixed inset-y-0 z-50 flex w-[min(320px,88vw)] flex-col bg-surface shadow-[var(--shadow-pop)] focus:outline-none", side === "left" ? "left-0" : "right-0", className)}>
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <D.Title className="font-semibold">{title}</D.Title>
            <D.Description className="sr-only">{title}</D.Description>
            <D.Close className={buttonVariants({ variant: "ghost", size: "iconSm" })} aria-label="Close"><X /></D.Close>
          </div>
          <div className="flex-1 overflow-y-auto">{children}</div>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}


// ---------------- Menus, tooltips, popovers ----------------
export const Menu = DM.Root;
export const MenuTrigger = DM.Trigger;
export function MenuContent({ children, align = "end", className }: { children: React.ReactNode; align?: "start" | "end" | "center"; className?: string }) {
  return (
    <DM.Portal>
      <DM.Content align={align} sideOffset={6} className={cn("z-50 min-w-48 rounded-lg border border-line bg-surface p-1 shadow-[var(--shadow-pop)]", className)}>{children}</DM.Content>
    </DM.Portal>
  );
}
export const MenuItem = ({ className, ...p }: React.ComponentProps<typeof DM.Item>) => (
  <DM.Item className={cn("flex cursor-pointer select-none items-center gap-2 rounded-md px-2.5 py-2 text-sm outline-none data-[highlighted]:bg-surface-2 data-[disabled]:opacity-50 [&_svg]:size-4", className)} {...p} />
);
export const MenuLabel = ({ className, ...p }: React.ComponentProps<typeof DM.Label>) => <DM.Label className={cn("px-2.5 py-1.5 text-xs font-medium text-muted", className)} {...p} />;
export const MenuSeparator = () => <DM.Separator className="my-1 h-px bg-line" />;

export function Tooltip({ content, children, side = "top" }: { content: React.ReactNode; children: React.ReactNode; side?: "top" | "bottom" | "left" | "right" }) {
  return (
    <Tt.Provider delayDuration={300}>
      <Tt.Root>
        <Tt.Trigger asChild>{children}</Tt.Trigger>
        <Tt.Portal>
          <Tt.Content side={side} sideOffset={6} className="z-50 max-w-xs rounded-md bg-navy-900 px-2.5 py-1.5 text-xs text-white shadow">
            {content}
            <Tt.Arrow className="fill-navy-900" />
          </Tt.Content>
        </Tt.Portal>
      </Tt.Root>
    </Tt.Provider>
  );
}

export const Popover = Pp.Root;
export const PopoverTrigger = Pp.Trigger;
export function PopoverContent({ children, className, align = "end" }: { children: React.ReactNode; className?: string; align?: "start" | "end" | "center" }) {
  return (
    <Pp.Portal>
      <Pp.Content align={align} sideOffset={8} className={cn("z-50 w-80 rounded-xl border border-line bg-surface p-0 shadow-[var(--shadow-pop)] focus:outline-none", className)}>{children}</Pp.Content>
    </Pp.Portal>
  );
}


// ---------------- Toasts ----------------
type ToastItem = { id: number; title: string; description?: string; tone: "success" | "error" | "info" };
let toastId = 0;
const toastListeners = new Set<(t: ToastItem[]) => void>();
let toasts: ToastItem[] = [];
function emit() { toastListeners.forEach((l) => l(toasts)); }
export function toast(title: string, opts: { description?: string; tone?: ToastItem["tone"] } = {}) {
  const item: ToastItem = { id: ++toastId, title, description: opts.description, tone: opts.tone ?? "success" };
  toasts = [...toasts, item].slice(-4);
  emit();
  setTimeout(() => { toasts = toasts.filter((t) => t.id !== item.id); emit(); }, 4200);
}
export function Toaster() {
  const [items, setItems] = React.useState<ToastItem[]>([]);
  React.useEffect(() => { toastListeners.add(setItems); return () => { toastListeners.delete(setItems); }; }, []);
  return (
    <div aria-live="polite" role="status" className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2">
      {items.map((t) => (
        <div key={t.id} className={cn("pointer-events-auto rounded-lg border bg-surface px-4 py-3 shadow-[var(--shadow-pop)]", t.tone === "error" ? "border-red-300" : t.tone === "info" ? "border-blue-300" : "border-green-300")}>
          <p className="text-sm font-medium">{t.title}</p>
          {t.description && <p className="mt-0.5 text-xs text-muted">{t.description}</p>}
        </div>
      ))}
    </div>
  );
}

