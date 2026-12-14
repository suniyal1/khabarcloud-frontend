# KhabarCloud frontend — requirement-by-requirement report

Source of truth: `KhabarCloud_System_Design_v2_Jai_Panwar.pdf` + `khabarcloud-ui.txt`. Status as of 10 Dec 2026.
Legend: ✅ done · 🟡 partial (limit stated) · ❌ not done. Everything is frontend-only; server work is simulated and labelled.

## Checks actually run
| Check | Result |
|---|---|
| `pnpm turbo run typecheck` (all apps + packages, TS strict) | ✅ 17/17 tasks pass |
| Unit tests (Vitest) | ✅ 59 pass — mock-data 8, print-render 4, plugin-sdk 3, site 14, studio 30 |
| ESLint | ✅ 0 errors (warnings: `<img>` by design, React Compiler advisories downgraded to warnings) |
| `next build` site + studio | ✅ both succeed (studio 78 routes, site 40 routes) |
| Playwright (Chrome) | ✅ 80/80 — 18 functional (desktop + mobile), 31 axe WCAG 2.2 AA audits (no serious/critical issues), 31 no-horizontal-scroll checks at 320/375/768/1024/1280/1920 px |
| Manual browser look | ✅ site home, Fabric e-paper editor (select object, mm properties), Puck builder |
| Lighthouse (mobile, production build) | ✅ site home 100/95/100/100, article 100/97/100/100, e-paper 91/97/100/100, studio home 99/100/96/91, pricing 99/100/96/100, login 98/100/96/100 (Perf/A11y/Best/SEO); JSON in `lighthouse/` |
| Real backend / SQL Server 2022 | ❌ out of scope by brief (frontend only) |

## Monorepo & stack
✅ pnpm + Turborepo; apps `site`, `studio`, `plugin-host`; packages `ui, theme-blocks, print-schema, print-render, flipbook, plugin-sdk, api-client, config, i18n, mock-data`.
✅ Next 16.5, React 19.3, TS strict, Tailwind 4, radix-ui (shadcn-style kit in `packages/ui`), TanStack Query, Zustand, RHF + Zod, Tiptap 3, Puck 0.24, Fabric 6.9, StPageFlip, hls.js, next/og, Lucide. No Polotno.
✅ Palette, Noto Sans/Serif Devanagari (local), Hindi + English, light/dark.
✅ WCAG 2.2 AA: axe passes on 31 key pages. Fixes made: deeper ink for red/green/red-error text, darker muted grey (#5F6F86 instead of #64748B, which was 4.34:1), darkened category/AQI colours, readable share-button text, accessible names. 🟡 Screen-reader and keyboard walkthroughs were not done by hand.
✅ Responsive 320–1920: no horizontal scroll on 31 pages at 6 widths.
🟡 Marketing site lives in **studio** (PDF says `apps/studio: Marketing…`), not in `site` as the txt said. Marketing "Features" page is at `/product` because `/features` is the studio feature-flags module.

## Public site (6.B–6.D, 6.H reader, PDF §15)
✅ Host → tenant proxy (`*.localhost`, custom domain, `?tenant=`), suspended tenant → 404.
✅ Home: logo, nav, category nav, ticker, hero, featured, latest, popular, trending, category sections, video, gallery, e-paper, weather, AQI, cricket, live TV, radio, rashifal, poll, newsletter, ads (all labelled AD / विज्ञापन), footer.
✅ Category (paged), article (author, dates, reading time, tags, related, comments, bookmark, WhatsApp/Facebook/X/LinkedIn/Telegram with utm, copy, native share, Instagram story card 1080×1920), search, author, tag, videos, photos, breaking, live blog, latest, live TV, radio, rashifal, about, contact, grievance (IT Rules), privacy, terms, newsletter, 404/error.
✅ E-paper landing, edition reader (2.5D flip, swipe, zoom, thumbnails, sections, city editions, paper sound muted by default, hotspots → story card, clip & share, simulated PDF), magazine with hard cover.
✅ Reader login/register (simulated OTP), account, bookmarks, subscription, subscribe page with mock Razorpay (no card fields).
✅ robots.txt, sitemap index + monthly, news sitemap, RSS (site + per category), JSON-LD NewsArticle/LiveBlogPosting/Breadcrumb/Organization/WebSite, canonical, OG/Twitter, next/og image.
🟡 Paywall gate: works, but the demo data has paywall off — add `?paywall=preview` on an edition URL to see it.
🟡 Hindi OG images: Satori's Devanagari shaping is basic; some conjuncts look simplified.
🟡 Studio changes (new tenants, themes, layouts, edited articles) live in browser localStorage, so the server-rendered public site does not show them.
✅ Ad rotation (priority, then weight, date window, 30 s rotate, off with reduced motion) + IAB viewability (50 % for 1 s) + impression/click log in `kc-ad-events`; house ad fallback.
✅ PWA: per-tenant manifest + icons, service worker, `/offline` page, "Save edition for offline" in the e-paper reader. 🟡 Rotation is not visible with current demo data (one creative per running campaign); service worker only registers in production builds and was not exercised offline by hand.
❌ hreflang beyond self, IndexNow ping (backend).

## Studio
- **A Auth** ✅ login (password/OTP, demo accounts, safe `?next=`), signup, forgot/reset (strength meter), OTP (6 boxes, paste, resend timer), email verify, session expired, activation, 2FA step for owner/admin. 🟡 Owners created via signup start with 2FA off.
- **B Onboarding** ✅ 13 steps with validation, live sub-domain check, provisioning animation; really creates tenant, owner, 14-day trial, 8 categories, **12 sample articles**, domain, SEO, demo e-paper draft, then signs in.
- **C Dashboard** ✅ stat cards, traffic + ad revenue charts, top articles, approvals, activity, notifications, storage; reporter sees own work.
- **D CMS** ✅ list with filters/bulk/CSV, Tiptap editor, slug, kinds (video/gallery/live), SEO + social preview, workflow by role, autosave, revisions with word diff + restore, preview, comments moderation, polls, live blogs. 🟡 Attachments appended as links; scheduled stories don't auto-publish.
- **E Media** ✅ grid/list, tabs, folders, drag-drop upload with plan limits, alt/credit, crop + resize, replace, delete, quota. 🟡 Uploaded previews last for the browser session only.
- **F Builder & themes** ✅ Puck editors for home/category/article/header/footer, devices, draft/publish, versions + rollback, navigation editor, theme catalogue/preview/apply/settings, scoped & sanitised custom CSS, theme.json import (zod) + zip checks, export. 🟡 Uploaded logo not yet shown by site blocks; SVG sanitising simulated.
- **G E-paper editor** ✅ Fabric 6 multi-page editor in mm: pages (add/dup/delete/reorder, shared/local, section), text/headline presets, images, shapes, ad boxes linked to bookings, story blocks from CMS, QR, masthead/date/page number, layers, properties, align/distribute, snapping + grid, shortcuts, undo/redo, zoom/pan, autosave 3 s, versions, simulated publish job, SVG/JSON download, mobile drawers. 🟡 "Continued on page X" is a label (no text threading); no rulers; PDF render simulated.
- **H Flipbook preview** ✅ in studio and site. ✅ Clip & share also in the studio preview (drag or keyboard).
- **I Ads** ✅ advertisers, campaigns (zod), creatives, slots with placement diagrams, booking calendar, reports + CSV, Free-plan limits. 🟡 daily figures derived from campaign totals.
- **J Billing** ✅ plans, trial countdown, usage warnings, proration, mock Razorpay/Stripe hosted checkout (never card fields), coupon, GST invoices (CGST/SGST/IGST) + print view, GSTIN form, payments, past-due 7-day grace, cancel, add-ons.
- **K Features** ✅ plan gating, placements, audience + schedule rules, draft → reader simulator → publish → versions → rollback, JSON rule view.
- **L Plugins** ✅ catalogue, consent, install/activate/uninstall, kill switch, settings from schema, versions, usage/logs, webhooks (secret shown once), API keys (only prefix + SHA-256 hash stored), custom blocks, sandboxed iframe preview on port 4102 with permission-checked RPC.
- **M Widgets** ✅ live TV (hls.js preview, graceful failure), radio, weather, AQI, rashifal editor, cricket, city widgets.
- **N Analytics** ✅ 7/30/90 days capped by plan, traffic, sources, devices, articles, e-paper, ads, CSV.
- **O SEO** ✅ meta defaults, OG/Twitter preview, robots editor, sitemap/news/RSS links, JSON-LD preview, Search Console/GA/GTM, IndexNow switch, redirects.
- **P Super admin** ✅ own shell at `/admin`, tenants, impersonation with reason + time limit + audit + red banner (also inside the studio), suspend/activate, overrides, abuse, themes/templates/plugins review, notifications, audit log, support. Support role is read-mostly.
- **Q Settings** ✅ profile, account, publication, branding, notifications, security (2FA, sessions, login history), team + seats, roles matrix, domains (CNAME/A, verify, SSL), integrations, data export, delete account. ✅ Custom roles editor (Business plan): create/edit/duplicate/delete with reassign, permission checks honour custom roles, audit entries.

## Known limits to fix before a real launch
1. Connect `packages/api-client` to the ASP.NET Core API (it is the single seam).
2. Public site must read published data from the API instead of fixtures.
3. Real PDF rendering, OTP/SMS, payments, uploads to R2 — all simulated now.
4. Wire Lighthouse into CI (`npx lighthouse <url>` commands are in the README).
