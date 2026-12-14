# KhabarCloud frontend — conventions for contributors

Frontend-only prototype. **No backend, SQL Server, Redis, R2, payment or OTP provider is ever called.** Every server-like
operation is simulated in the browser and labelled with `<SimulatedNote />` where a user might think it was real.

## Layout
- `apps/site` (port 4100) — every tenant's public news website, e-paper reader, SEO routes. Server Components first;
  client islands only for interaction. `proxy.ts` maps Host → tenant and rewrites to `/t/[tenant]/…`.
  Local tenants: `http://localhost:4100/?tenant=suryodaytimes|dainiknews|puneledger` (cookie) or `http://puneledger.localhost:4100`.
- `apps/studio` (port 4101) — marketing site, sign-up, auth, publisher dashboard, editors, ads, billing, platform admin.
- `apps/plugin-host` (port 4102) — static origin that serves sandboxed plugin bundles.
- `packages/*` — shared code. Only the lead edits packages; apps may add local helpers instead.

## Data
- Types + fixtures: `@khabarcloud/mock-data` (`types.ts`, `queries.ts`, `fixtures/build.ts`). Read `types.ts` before using data.
- Studio reads with `useDb()` / `useQuery(db => …, deps)` from `@khabarcloud/api-client`.
- Studio writes through a module service in `apps/studio/lib/services/<module>.ts` that calls
  `request(name, db => { …mutate db in place… }, latencyMs)` — never mutate from components directly
  (small toggles may call `mutate()` directly). Use `newId(prefix)` for ids. Everything persists to localStorage.
- Site reads `getServerDb()` via `getSite(slug)` in `apps/site/lib/tenant.ts` (pristine fixtures, server side).
- Fixed demo clock: `NOW` = 2026-12-10 11:00 IST. Use it for "today", relative times and date maths so SSR and CSR match.
- Current user/tenant/role in the studio: `useCurrent()` from `@/lib/session` → `{ db, user, tenant, role, can(perm) }`.
  If `!can("x.y")` render `<NoAccess need="x.y" />` from `@/components/shell`.

## UI
- Components: `@khabarcloud/ui` — Button, Card/CardHeader/CardBody, Badge, Input, Textarea, Select (native), Field,
  Checkbox, Switch, Tabs*, Dialog, Sheet, Menu*, Tooltip, Popover*, EmptyState, ErrorState, Skeleton, Progress, Avatar,
  Kbd, Table/Th/Td, PageHeader, StatCard, SimulatedNote, toast()/Toaster, cn(). Icons: `lucide-react` only (no emoji icons).
- Charts: `@/components/charts` (TrendChart, BarsChart, DonutChart) in the studio.
- Tokens (Tailwind 4): `bg-bg bg-surface bg-surface-2 text-fg text-muted border-line bg-brand text-brand bg-navy bg-navy-900 text-amber bg-amber text-success text-danger`.
  Brand red #E11D48, navy #1E293B, amber #F59E0B. Dark mode via `.dark` on <html> — always use tokens, not raw hex.
- Bilingual studio labels: `const L = useL(); L("Articles", "ख़बरें")` from `@/lib/i18n`. Page titles, buttons, nav,
  empty states and form labels must be bilingual. Content data is already Hindi or English.
- Helpers in `@/lib/i18n`: `inr`, `num`, `compact`, `dateFmt`, `bytes`, `downloadText(filename, text)` (CSV export), `art(seed, w)` (image URL).
- Images: `/art/<seed>?w=640` (generated illustrations — there are no stock photos). Use `<img loading="lazy">` with width/height.
- Accessibility (WCAG 2.2 AA): visible labels on every input, 44×44 px touch targets, focus visible, aria-labels on icon
  buttons, `role="alert"` for form errors, keyboard reachable dialogs/menus, no colour-only meaning, `prefers-reduced-motion` respected.
- Responsive 320 → 1920 px: no horizontal page scroll (tables scroll inside `Table`), mobile-first layouts, stack on small screens.
- Every list needs empty, loading (Skeleton where async) and error handling; every mutation gives a toast.
- No placeholder copy ("lorem", "test", "Button 1"). Write realistic Indian newsroom copy.
- Ads always carry the label **AD / विज्ञापन**.
- Security rules: never render tenant/customer JavaScript in our pages; plugins only in `<iframe sandbox="allow-scripts allow-forms">`
  from the plugin-host origin; sanitise HTML with `sanitizeHtml()` from mock-data before `dangerouslySetInnerHTML`; API keys and
  webhook secrets are shown once and only their prefix is stored; never store card numbers (payments are mock hosted checkouts).

## Libraries (already installed — do not add others without the lead)
Next 16.5, React 19.3, Tailwind 4.3, radix-ui, lucide-react, zod 4, react-hook-form + @hookform/resolvers, zustand,
@tanstack/react-query, recharts, Tiptap 3 (@tiptap/react, starter-kit, extension-image, extensions, extension-text-align),
@puckeditor/core 0.24, fabric 6.9 (browser only — import inside `useEffect` or a `dynamic(..., { ssr: false })` component),
page-flip via `@khabarcloud/flipbook`, hls.js, vitest + @testing-library/react, @playwright/test.

## Checks before you finish
`npx tsc --noEmit` in the app must pass. Do not run `next build` concurrently with other contributors; the lead runs builds.
