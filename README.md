# Driven Shop Manager

Shop management system for Driven Auto Repair — customers, vehicles, repair
orders, estimates, and invoices.

**Stack:** Next.js 16 (App Router) · TypeScript · Tailwind CSS · Prisma 7 · SQLite

## Local development

```bash
npm install
npx prisma migrate dev   # creates ./dev.db and applies migrations
npm run dev              # http://localhost:3000
```

## Deploying on Railway

1. Create a new Railway project → **Deploy from GitHub repo** → pick this repo.
2. Add a **Volume** to the service and mount it at `/data`
   (Service → Settings → Volumes).
3. Add an environment variable:
   ```
   DATABASE_URL=file:/data/driven.db
   ```
4. Deploy. Railway runs `npm run build` (generates the Prisma client) and
   `npm start` (applies migrations via `prisma migrate deploy`, then starts
   Next.js on Railway's `$PORT`).

The SQLite database lives on the volume, so data survives redeploys. When the
shop needs multi-instance scaling or managed backups, swap the datasource to
Railway Postgres (change the Prisma `provider`, regenerate migrations, and use
`@prisma/adapter-pg`).

## Project layout

- `prisma/schema.prisma` — Customer, Vehicle, RepairOrder, LineItem, ShopSettings
- `src/lib/actions.ts` — all mutations (server actions)
- `src/lib/totals.ts` — money math & status definitions
- `src/app/` — dashboard, customers, repair orders, print view, settings
