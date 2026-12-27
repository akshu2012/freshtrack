# FreshTrack

FreshTrack is a smart expiry tracking and inventory management web application. It helps users record products, track expiry dates, monitor quantities, calculate inventory value, view analytics, manage notifications, export reports, and configure personal settings.

**Official website:** https://freshtrack-oljc.vercel.app/

Try FreshTrack to manage product inventory, track expiry dates, and receive expiry reminders.

## Features

- Email and password authentication with Supabase Auth.
- Protected dashboard and inventory pages.
- Product management: add, edit, delete, search, filter, sort, paginate, and view details.
- CSV import for products.
- Expiry tracker with expired, today, tomorrow, 3-day, 7-day, 30-day, safe, and no-expiry groups.
- Calendar view for upcoming expiry dates.
- Analytics with Recharts charts.
- Notifications centre with read/unread status and browser alert permission.
- Reports with CSV export and browser printing.
- Settings for profile, currency, timezone, expiry warning days, notification preferences, theme, and password.
- Public landing, privacy, and contact pages.
- SEO metadata, sitemap, and robots.txt.
- Responsive layout for desktop, tablet, and mobile.
- AI camera scanning: barcode lookup (Open Food Facts) and expiry-date OCR (Tesseract.js).
- AI inventory assistant (Google Gemini, server-side key).
- Shopping list with low-stock suggestions.
- Waste value tracking on the dashboard.
- Vercel cron for scheduled notification generation.
- Supabase PostgreSQL with Row Level Security.

## Technology stack

- Next.js 16 with the App Router
- React 19
- TypeScript
- Tailwind CSS 4
- Supabase Auth and PostgreSQL
- Recharts
- Lucide React

## Project structure

```text
app/
  (auth)/        Authentication pages
  (dashboard)/   Protected application pages
  (public)/      Public pages
  api/           Route handlers
components/      Reusable UI and feature components
lib/             Supabase, data, validation, and formatting helpers
supabase/        SQL migration and setup notes
types/           Shared TypeScript types
```

## Environment variables

Copy `.env.example` to `.env.local` and fill in your Supabase values:

```bash
cp .env.example .env.local
```

Required variables:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR-ANON-PUBLIC-KEY
```

Optional variables:

```env
SUPABASE_SERVICE_ROLE_KEY=
NEXT_PUBLIC_SITE_URL=http://localhost:3000
GEMINI_API_KEY=
CRON_SECRET=
```

Never put the service role key in a `NEXT_PUBLIC_` variable.

## Database setup

1. Create a Supabase project.
2. Open the Supabase SQL Editor.
3. Run `supabase/migrations/20261227000000_freshtrack_init.sql`.
4. Run `supabase/migrations/20261227010000_shopping_items.sql`.
5. Add the project URL and anon public key to `.env.local`.
5. Restart the development server.

The migration creates the tables, indexes, triggers, Row Level Security policies, default categories, profile rows, and user settings rows.

## Development

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open `http://localhost:3000`.

## Verification

Run these commands before deployment:

```bash
npx tsc --noEmit
npm run lint
npm run build
```

## Deployment

FreshTrack is prepared for Vercel free-tier deployment and Supabase free-tier hosting.

1. Push the repository to GitHub.
2. Import the project into Vercel.
3. Add the environment variables in Vercel.
4. Set `NEXT_PUBLIC_SITE_URL` to the production URL.
5. Configure Supabase Auth redirect URLs for the production domain.
6. Deploy.

### Free-tier notes

- Supabase free projects may pause after inactivity.
- Supabase free tiers have limits for database rows, storage, bandwidth, and monthly active users.
- Vercel free-tier deployments have build and runtime limits.
- Check current limits in the Supabase and Vercel dashboards before relying on them.

## GitHub checklist

- Confirm `.env.local` is not committed.
- Confirm `node_modules`, `.next`, and build artifacts are ignored.
- Confirm no service role keys or private data are committed.
- Review the migration and README.
- Run TypeScript, ESLint, and the production build.

## License

No license has been selected yet. Add a license file before publishing if you want to define reuse terms.
