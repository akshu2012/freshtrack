# FreshTrack Professional Upgrade - Implementation Plan

## Phase 1 - Inspect and plan (done)
- Stack: Next.js 16 App Router, TypeScript, Tailwind CSS 4, Supabase SSR, Recharts, Lucide.
- Auth: Supabase email/password with RLS on all user-owned tables.
- Data: products, categories, notifications, activity_logs, user_settings, profiles.
- Existing features preserved: CRUD products, filters, CSV import/export, expiry tracker, analytics, notifications, reports, settings, public pages.

## Phase 2 - Landing page redesign
- Rewrite app/page.tsx with premium SaaS sections: nav, hero, AI expiry, dashboard preview, scan showcase, monitoring, analytics, how-it-works, benefits, security, FAQ, footer.
- Brand colour #176B45. CTAs: Get Started Free, Explore Features, Sign In.

## Phase 3 - AI camera scanning
- New route /scan (client) using html5-qrcode for barcode detection and tesseract.js for OCR.
- Barcode lookup via Open Food Facts free API (no key).
- OCR extracts EXP/EXPIRY/BEST BEFORE/USE BY dates with multiple format handling.
- Preview detected data; user confirms before save. Manual editing fallback.

## Phase 4 - Cloud AI assistant
- New route /assistant (client) chat UI.
- Server route /api/ai-assistant uses Google Gemini (free tier) with GEMINI_API_KEY env var.
- Assistant reads the signed-in user's products server-side via Supabase (user session) and answers real questions.
- If key missing, show clear setup instructions. No fake answers.

## Phase 5 - Automation and new features
- Vercel cron (vercel.json) calls /api/cron/notifications daily to generate notifications for all users is not possible without service role; instead client-side ensureNotifications remains, plus a per-user "Refresh notifications" action.
- Shopping list: new table shopping_items with RLS (migration) + /shopping page.
- Waste tracking: computed from expired products and their value; shown on dashboard and reports.

## Phase 6 - Dashboard and mobile
- Add quick actions: Scan product, AI assistant, Shopping list.
- Add waste value card and low-stock list.
- Keep responsive layouts.

## Phase 7 - Test
- TypeScript check, production build, lint.
- Verify existing features still work.

## Free services used
- Open Food Facts (barcode lookup) - free, no key.
- Tesseract.js (OCR) - free, runs in browser.
- Google Gemini (AI) - free tier, user provides GEMINI_API_KEY (server-side only).
- Vercel cron - free on hobby plan.
- Supabase - existing.

## Environment variables to add
- GEMINI_API_KEY (server-side, optional but required for AI assistant)
- CRON_SECRET (server-side, for cron endpoint protection)
