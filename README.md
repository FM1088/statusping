# StatusPing

Beautiful hosted status pages with uptime monitoring. Simpler and cheaper than Statuspage.io.

## Features

- **HTTP, TCP & DNS Monitoring** -- Check URLs, ports, and DNS resolution
- **Beautiful Public Status Pages** -- 90-day uptime bars, incident timeline, auto-refresh
- **Incident Management** -- Create, update, and resolve incidents with full timeline
- **Instant Alerts** -- Email (Resend), webhook, and Slack notifications
- **Billing with Stripe** -- Free, Starter, and Pro tiers
- **Mobile Responsive** -- Looks great on all devices

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 14, TypeScript, Tailwind CSS |
| Components | shadcn/ui (Radix primitives) |
| Auth & Database | Supabase (PostgreSQL + Auth) |
| Billing | Stripe |
| Email | Resend |
| Charts | Recharts |
| Hosting | Vercel (with Cron) |

## Quick Start

### 1. Clone and install

```bash
git clone https://github.com/FM1088/statusping.git
cd statusping
npm install
```

### 2. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com)
2. Go to the SQL Editor and run the contents of `supabase/schema.sql`
3. Copy your project URL and API keys from **Settings > API**

### 3. Configure environment

```bash
cp .env.example .env.local
```

Fill in your Supabase credentials (required) and optionally Stripe + Resend keys.

### 4. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 5. Deploy to Vercel

```bash
vercel deploy
```

Set all environment variables in your Vercel project settings. The cron job (`/api/cron/check`) runs every minute automatically via `vercel.json`.

## Pages

| Route | Description |
|-------|-------------|
| `/` | Landing page |
| `/auth` | Sign in / Sign up |
| `/dashboard` | Monitor management |
| `/dashboard/monitors/[id]` | Monitor detail with response time charts |
| `/dashboard/incidents` | Incident management |
| `/dashboard/settings` | Team, notifications & billing settings |
| `/status/[slug]` | Public status page |
| `/pricing` | Pricing plans |

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/cron/check` | GET | Run all monitor checks (protected by `CRON_SECRET`) |
| `/api/stripe/webhook` | POST | Stripe webhook handler |
| `/api/auth/callback` | GET | Supabase auth callback |

## Pricing Tiers

| Plan | Price | Monitors | Check Interval |
|------|-------|----------|----------------|
| Free | $0/mo | 3 | 5 minutes |
| Starter | $9/mo | 10 | 1 minute |
| Pro | $29/mo | Unlimited | 1 minute |

## Database Schema

Six tables with RLS policies -- see `supabase/schema.sql` for the full schema:

- **teams** -- User teams with billing and notification settings
- **monitors** -- HTTP/TCP/DNS monitors with check configuration
- **checks** -- Individual ping results with response times
- **incidents** -- Incident records with status tracking
- **incident_updates** -- Timeline updates for each incident
- **subscribers** -- Email subscribers for public status pages

## Environment Variables

See `.env.example` for a fully documented list. Summary:

| Variable | Required | Description |
|----------|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase anon/public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Supabase service role key |
| `NEXT_PUBLIC_APP_URL` | Yes | App URL (default: `http://localhost:3000`) |
| `STRIPE_SECRET_KEY` | No | Stripe secret key |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | No | Stripe publishable key |
| `STRIPE_WEBHOOK_SECRET` | No | Stripe webhook signing secret |
| `STRIPE_STARTER_PRICE_ID` | No | Stripe price ID for Starter plan |
| `STRIPE_PRO_PRICE_ID` | No | Stripe price ID for Pro plan |
| `CRON_SECRET` | Yes | Secret for cron job auth |
| `RESEND_API_KEY` | No | Resend API key for email alerts |

## License

MIT
