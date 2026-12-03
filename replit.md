# The Opportunity Index

A free, evidence-focused static directory of paid work opportunities operated by Hartis Consulting and intended for GitHub Pages.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/opportunity-index/` — the public site source; HTML pages, CSS, vanilla JavaScript, JSON records, and GitHub Pages build output.
- `artifacts/opportunity-index/data/opportunities.json` — source of truth for public opportunity records.
- `artifacts/opportunity-index/assets/js/config.js` — Substack publication and latest-issue URL settings.
- `.github/workflows/opportunity-index-pages.yml` — builds and publishes the static site on GitHub Pages.

## Architecture decisions

- The Opportunity Index is a static HTML/CSS/vanilla-JavaScript site. Its deployed pages do not use this workspace's API server or database.
- Vite is used only for local preview and static build generation; GitHub Pages hosts the generated `dist/` output.
- Opportunity records are manually researched and stored in JSON; no scraping or automated publishing is implemented.

## Product

The Opportunity Index helps readers compare what specific opportunities involve, who qualifies, advertised compensation, payment timing, evidence of actual payment, availability, and referral relationships. The directory is free to access, and weekly updates link to Substack.

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

_Populate as you build — sharp edges, "always run X before Y" rules._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
