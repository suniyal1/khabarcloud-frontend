# KhabarCloud — frontend prototype

Frontend-only, locally runnable prototype of the KhabarCloud multi-tenant news SaaS, built from
`KhabarCloud_System_Design_v2_Jai_Panwar.pdf` (v2.0, 1 Dec 2026).

> **Nothing here talks to a backend.** No ASP.NET Core API, SQL Server, Redis, Cloudflare R2, payment gateway or OTP
> provider is called. Sign-in, OTPs, provisioning, payments, uploads and publishing are simulated in the browser and the
> data is kept in `localStorage`. Screens that would normally hit a server say so with a yellow "Simulated locally" note.

## Run it

Requirements: Node.js 20+ (tested with 26) and pnpm (`npm i -g pnpm`).

```powershell
cd "E:\Saurav[TNN NEWS]\frontend"
pnpm install
pnpm dev
```

| App | URL | What it is |
|---|---|---|
| Studio | http://localhost:4101 | Marketing site, sign-up wizard, login, publisher dashboard, editors, ads, billing, platform admin |
| Public site | http://localhost:4100 | Every tenant's news website, e-paper flipbook, SEO routes |
| Plugin host | http://localhost:4102 | Separate origin that serves sandboxed plugin bundles |

Ports 4100–4102 are used because port 3000 was already taken on this machine.

### Switching newspapers on the public site
- `http://localhost:4100/?tenant=suryodaytimes` — सूर्योदय टाइम्स (Hindi, Indore, Pro plan)
- `http://localhost:4100/?tenant=dainiknews` — दैनिक न्यूज़ (Hindi, Lucknow, Starter trial)
- `http://localhost:4100/?tenant=puneledger` — The Pune Ledger (English, Pune, Business plan)
- Or use sub-domains, which Chrome resolves locally: `http://puneledger.localhost:4100`

### Demo accounts (studio)
Open http://localhost:4101/login and pick a demo account (owner, reporter, another publication's owner, or the platform
super admin). The account menu also lets you preview the studio as any role and **Reset demo data**.

## Commands

| Command | Does |
|---|---|
| `pnpm dev` | Runs site, studio and plugin host together (Turborepo) |
| `pnpm build` | Production builds |
| `pnpm typecheck` | TypeScript strict checks for every app and package |
| `pnpm test` | Vitest unit tests |
| `pnpm e2e` | Playwright tests incl. axe WCAG 2.2 AA and 320–1920 px checks (needs `pnpm build` first; uses your installed Google Chrome) |
| `npx lighthouse http://localhost:4100/ --view` | Lighthouse report for any page (apps running from a production build) |

## Structure

```
apps/site          tenant websites (Next.js 16, App Router, proxy.ts host → tenant)
apps/studio        marketing + studio + platform admin (Next.js 16)
apps/plugin-host   static, CSP-locked origin for sandboxed plugins
packages/ui            design system (Tailwind 4 tokens, radix-ui primitives)
packages/theme-blocks  section blocks shared by the site and the Puck builder
packages/print-schema  e-paper page JSON (mm) shared by editor, renderer and flipbook
packages/print-render  page JSON → SVG, hotspots
packages/flipbook      StPageFlip 2.5D reader with paper sound
packages/plugin-sdk    postMessage RPC with permission checks
packages/api-client    mock API client (swap for real fetch calls later)
packages/mock-data     typed fixtures, Zod schemas, local persistence
packages/config, i18n  plans, roles, ad sizes, presets, Hindi/English strings
docs/CONVENTIONS.md    rules every screen follows
```

Fonts: Noto Sans/Serif Devanagari (SIL OFL), bundled locally. News photos are generated illustrations, not stock photos.
