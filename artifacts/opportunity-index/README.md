# The Opportunity Index

A small, static editorial directory operated by Hartis Consulting. The delivered website uses semantic HTML, CSS, and vanilla JavaScript. There is no application server, database, account system, API, scraper, paid service, or direct email collection. Vite is optional and used only for local preview/build.

## Directory status

The directory now holds 14 listings, one row per company. Seven weekend platforms are In Testing: Mercor, GLG, Coleman Research, Catalant, Emporia Research (Polis), Respondent, and Curri. GLG remains at Verified Payment for completed survey work. Each record cites the provider's own page and a last-verified date. Category descriptions still explain research areas, not independently verified programs. Keep unknown information unknown. Do not invent payment evidence, reviews, or statistics.

## Local preview

From this directory, run `npm install` once, then `npm run dev`. Open the local Vite URL printed in the terminal. To create a static build, run `npm run build`; the output is in `dist/`. This build validates directory data, renders opportunity details into crawlable HTML, and updates the sitemap. Preview the build with `npm run serve`.

The production site uses HTML, CSS, JavaScript, and JSON; it has no server-side runtime. Publish the generated `dist/` folder through the included GitHub Pages workflow. The build includes `CNAME` for `index.hartis.co`. Configure the custom domain, check GitHub Pages' current terms, point DNS as GitHub instructs, and enable HTTPS in repository settings. No Replit hosting or backend is required.

## Updating opportunities

Edit `data/opportunities.json`; it is a JSON array and currently contains 14 records. Keep one record per company, with a high-level overview. The platform is the organization/service offering it. Do not split one company into role-by-role rows.

A record supports these fields:

```json
{
  "id": "unique-record-id",
  "name": "Opportunity name",
  "platform": "Platform name, if different",
  "official_website": "https://official.example/",
  "application_url": "https://official.example/apply",
  "category": "AI training & evaluation",
  "description": "What the work involves, supported by sources.",
  "work_available": "Specific work activity",
  "eligibility": "Confirmed eligibility; otherwise Not confirmed",
  "geographic_availability": "Confirmed geography or Not confirmed",
  "experience_requirements": "Confirmed requirements or Not confirmed",
  "compensation_description": "Source-attributed compensation terms",
  "advertised_compensation": "Exact sourced claim or Not confirmed",
  "compensation_basis": "Per task, hour, project, etc. or Not confirmed",
  "payment_method": "Confirmed method or Not confirmed",
  "payment_frequency": "Confirmed frequency or Not confirmed",
  "estimated_time_to_first_payment": "Supported estimate or Not confirmed",
  "payment_speed_bucket": "within_7_days",
  "application_process": "Confirmed steps or Not confirmed",
  "application_status": "Status unknown",
  "evidence_level": "Advertised Compensation",
  "payment_evidence_notes": "Evidence and limits, or Not confirmed",
  "referral_relationship": "Not confirmed",
  "referral_compensation_trigger": "Not confirmed",
  "referral_disclosure": "Not confirmed",
  "last_verified": "YYYY-MM-DD",
  "source_urls": ["https://official.example/terms"],
  "editorial_notes": "Internal editorial context",
  "overview": "High-level company overview for the index table",
  "affiliate_link": null
}
```

Only use the evidence labels `Verified Payment`, `Verified Opportunity`, and `Advertised Compensation`. Application status is separate: `Currently accepting applications`, `Applications temporarily closed`, `Waitlist`, `Program paused`, `Status unknown`, or `In Testing`. Do not upgrade a label based on provider reputation. Every public record must have at least one relevant source and an authentic `last_verified` date. If a fact is unknown, write `Not confirmed` or leave it null; never infer payment terms. `payment_speed_bucket` may be `within_7_days`, `within_8_to_30_days`, `over_30_days`, or `null`; set it only when a source supports the estimate. The filter never guesses a speed from vague wording.

### Add or edit

1. Add or edit an object in `data/opportunities.json`, maintaining valid JSON (commas, quotes, and brackets matter).
2. Use a distinct `id` per opportunity, even if two entries share a platform.
3. Confirm the official opportunity and application pages. Record what the source actually says, not a generalized rate or promise.
4. Set the evidence and application statuses independently; cite source URLs and the real date they were checked.
5. Set referral relationship to `Yes`, `No`, or `Not confirmed`. If `Yes`, disclose the known trigger and put the disclosure near relevant links. Do not invent the relationship or trigger. Put a live affiliate URL in `affiliate_link`, or leave it null to show `TBD` in the index table.
6. Run `npm run build`; this validates the JSON, generates individual crawlable detail pages, and updates the sitemap. Preview and check search, filters, sorting, external links, and mobile layout before publishing.

### Change status, verification date, or referral details

Edit only the relevant fields in the record. A changed status needs a fresh source check and an updated `last_verified` date. Use ISO `YYYY-MM-DD`. Keep referral status distinct from evidence status. For a known relationship, include the trigger where confirmed and explain the relationship in `referral_disclosure`.

### Remove a listing

Remove the object from the JSON array. Do not replace it with a fabricated closure or payment claim. If there is meaningful context for readers, explain the change in a weekly editorial update using confirmed sources.

## Substack URLs

Edit the two constants in `assets/js/config.js` only:

- `SUBSTACK_PUBLICATION_URL`
- `SUBSTACK_LATEST_ISSUE_URL`

Both currently contain explicit `PLACEHOLDER` values because the actual publication and latest issue links were not supplied. Replace them before launch. The site does not build a separate subscription form.

## Publishing through GitHub

Commit the source and push to the intended GitHub repository. The workflow at `.github/workflows/opportunity-index-pages.yml` builds the static site and publishes `artifacts/opportunity-index/dist` to GitHub Pages on pushes to `main`. Enable GitHub Pages with GitHub Actions as the source. The build includes `CNAME` for `index.hartis.co`; confirm DNS points to GitHub Pages and enable HTTPS. The generated sitemap uses `https://index.hartis.co`. Recheck links, metadata, sitemap, data JSON, and the published domain after deployment.

## Design and configuration notes

The GoDaddy preview URL opened a private-access screen during the first visual check, so its styling could not yet be compared. The current visual system is an editorial field guide: warm paper, forest-green ink, a restrained rust accent, and minimal motion. CSS tokens are centralized in `assets/css/site.css` for straightforward restyling. The Google Fonts import is optional; system serif/sans fallbacks remain available if fonts cannot load. No external images are used.

Before launch, the site still needs the actual Substack publication URL and the actual latest-issue URL. Source-backed opportunity records are now in the data file. They remain at Advertised Compensation until independently verified. A viewable reference or screenshots are needed to match the GoDaddy styling closely.

The `editorial_notes` field is for non-public editorial context. Do not put confidential or personal information in it: source files may be public in GitHub, and the build strips this field from the deployed JSON.
