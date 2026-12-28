# Contributing

Thank you for contributing to The Opportunity Index. Contributions should improve accuracy, clarity, accessibility, and the usefulness of the static directory.

## Development setup

Use Node.js 24 and pnpm 10.

```sh
pnpm install --frozen-lockfile
pnpm --filter @workspace/opportunity-index run dev
```

Open the local URL printed by Vite. Build and check the site before submitting a change:

```sh
pnpm --filter @workspace/opportunity-index run build
pnpm --filter @workspace/opportunity-index run check
```

## Opportunity records

Opportunity records live in `artifacts/opportunity-index/data/opportunities.json`.

For each listing:

- Link only to official or primary sources.
- Record the exact compensation terms supported by those sources.
- Use `Not confirmed` when information is not established rather than guessing.
- Cite source URLs and set `last_verified` to the ISO date they were checked.
- Keep evidence status separate from application status.
- Use only `Verified Payment`, `Verified Opportunity`, or `Advertised Compensation` for evidence level.
- Use only `Currently accepting applications`, `Applications temporarily closed`, `Waitlist`, `Program paused`, `Status unknown`, `In Testing`, or `Verified Payment` unless another supported status is explicitly added.
- Keep one directory row per company, with a high-level overview and an Affiliate Link value (`TBD` when no affiliate URL is available).
- Disclose referral relationships and their compensation triggers when applicable.
- Do not include personal or confidential information in `editorial_notes`; public source files may expose it.

After editing data, run the build. The build generates individual detail pages and updates the sitemap.

## Content and interface changes

- Keep the site static and usable without an application server or database.
- Prefer semantic HTML and accessible controls.
- Test desktop and mobile layouts, search, filters, sorting, internal links, and external links.
- Do not introduce tracking or collect visitor data without a clear privacy discussion.
- Avoid fabricated claims, ratings, statistics, payment evidence, or closure statuses.

## Pull requests

1. Create a focused branch for the change.
2. Make the smallest reasonable change and describe it clearly.
3. Run the build and syntax check.
4. Include source URLs and verification context for opportunity-data changes.
5. Open a pull request and summarize any content or behavior that needs review.

## License

By contributing, you agree that your contributions are licensed under the MIT License.
