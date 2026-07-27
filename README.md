# WidgetHub — Embeddable Widget & Lead-Capture Platform

A full-stack platform for creating embeddable widgets (popover forms, signup forms, CTAs) that can be dropped onto any external website via a single `<script>` tag. Submissions flow back to the backend — validated, enriched with geo data, spam-filtered, and displayed on a dashboard.

## Architecture

```mermaid
graph TD
    subgraph "Admin (Authenticated)"
        A[Tenant/Owner] -->|JWT Auth| B["POST/GET /api/widgets"]
        A -->|JWT Auth| C["GET /api/dashboard/submissions"]
    end

    subgraph "Public (No Auth)"
        D[Customer Site] -->|"script src=widget.js"| E["widget.js (static)"]
        E -->|Fetch config| F["GET /api/widgets/:id/config<br/>(cached, CORS)"]
        E -->|Render widget| G[Widget UI on customer page]
        G -->|User submits form| H["POST /api/submissions<br/>(CORS, public)"]
    end

    subgraph "Submission Pipeline"
        H --> I[Validate Fields]
        I --> J[Rate Limit Check]
        J --> K[Spam Filter]
        K --> L["Enrich IP → Geo<br/>(provider fallback)"]
        L --> M[Store in SQLite]
        M --> N["Side Effect<br/>(email/webhook, non-blocking)"]
    end

    C -->|Read| M
    B -->|CRUD| O[(SQLite)]
    M -->|Write| O
```

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, TypeScript) |
| Database | SQLite via Prisma ORM + LibSQL adapter |
| Rate Limiting | In-memory sliding window |
| Auth | JWT (24h expiry) + bcrypt |
| Embed Script | Vanilla JS bundled with esbuild (~7.5KB) |
| Testing | Vitest |

## Setup

### Prerequisites
- Node.js 18+
- npm

### Installation

```bash
# Install dependencies
npm install

# Generate Prisma client
node ./node_modules/prisma/build/index.js generate

# Run database migrations
node ./node_modules/prisma/build/index.js migrate dev --name init

# Seed demo data
npx tsx prisma/seed.ts

# Build the embed widget script
npm run build:widget
```

### Environment Variables

Copy `.env` (already included) or create your own:

```env
DATABASE_URL="file:./dev.db"
JWT_SECRET="your-secret-key-here"
NEXT_PUBLIC_BASE_URL="http://localhost:3000"
GEO_PROVIDER_A_DOWN="false"
RATE_LIMIT_MAX="10"
RATE_LIMIT_WINDOW_MS="60000"
```

## Running Locally

```bash
# Start the main app (port 3000)
npm run dev

# In another terminal — start the demo customer site (port 3001)
npm run demo
```

Then:
1. Open http://localhost:3000 — log in with `demo@example.com` / `password123`
2. Open http://localhost:3001 — see the widget rendered on a "customer site"
3. Submit the form on the customer site
4. Check the dashboard at http://localhost:3000/dashboard — the submission appears with geo enrichment

## Running Tests

```bash
npm test
```

Tests cover:
- ✅ CORS preflight (`OPTIONS`) returns 204 with correct headers
- ✅ Validation rejects malformed payloads (400)
- ✅ Validation rejects invalid JSON (400)
- ✅ Rate limiter triggers 429 after N requests
- ✅ Enrichment falls back to provider B when provider A is down
- ✅ Side effect failure doesn't fail the submission
- ✅ Spam filter flags honeypot submissions
- ✅ Spam filter passes clean submissions

## Cross-Origin Demo

The key demo moment: the widget runs on a **different origin** (port 3001) than the API (port 3000). This simulates the real-world scenario where a customer pastes your `<script>` tag on their own website.

1. **Seed the database**: `npx tsx prisma/seed.ts` — note the widget ID printed
2. **Update the demo page**: replace `WIDGET_ID` in `demo/customer-site.html` with the actual widget ID
3. **Start both servers**: `npm run dev` and `npm run demo`
4. **Open http://localhost:3001** — the widget loads cross-origin
5. **Submit a form** — it posts to `http://localhost:3000/api/submissions` via CORS
6. **Check the dashboard** — submission appears with geo data

## Project Structure

```
app/
  api/
    auth/register/route.ts      # Tenant registration
    auth/login/route.ts         # Tenant login
    widgets/route.ts            # Admin CRUD (POST/GET)
    widgets/[id]/route.ts       # Admin GET/PATCH/DELETE
    widgets/[id]/config/route.ts # Public cached config (CORS)
    submissions/route.ts        # Public submission endpoint (CORS)
    dashboard/submissions/route.ts # Authenticated dashboard data
  dashboard/
    layout.tsx                  # Dashboard shell
    page.tsx                    # Dashboard UI (stats + table)
  page.tsx                      # Landing page (login/register)
  layout.tsx                    # Root layout
  globals.css                   # Design system

services/
  widgets.service.ts            # Widget business logic
  submissions.service.ts        # Submission pipeline orchestrator
  enrichment.service.ts         # IP → geo with fallback chain
  rateLimit.service.ts          # Sliding window rate limiter
  spamFilter.service.ts         # Multi-signal spam detection
  sideEffect.service.ts         # Email/webhook (non-blocking)

repositories/
  widgets.repository.ts         # Widget data access
  submissions.repository.ts     # Submission data access + stats

cdn/widget/
  embed.script.ts               # Widget embed + render script
  build.script.js               # esbuild bundler

demo/
  customer-site.html            # Simulated customer website
  serve.js                      # Static server (port 3001)

tests/
  submissions.test.ts           # Full test suite
```

## API Reference

### Auth
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | No | Create tenant account |
| POST | `/api/auth/login` | No | Login, get JWT token |

### Widgets (Admin)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/widgets` | JWT | Create widget |
| GET | `/api/widgets` | JWT | List tenant's widgets |
| GET | `/api/widgets/:id` | JWT | Get single widget |
| PATCH | `/api/widgets/:id` | JWT | Update widget |
| DELETE | `/api/widgets/:id` | JWT | Delete widget |

### Public
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/widgets/:id/config` | No | Widget config (cached) |
| POST | `/api/submissions` | No | Submit form data |
| OPTIONS | `/api/submissions` | No | CORS preflight |

### Dashboard
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/dashboard/submissions` | JWT | Submissions + stats |
