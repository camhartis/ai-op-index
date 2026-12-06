import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputRoot = path.join(projectRoot, 'dist');
const baseUrl = 'https://index.hartis.co';
const evidenceLevels = new Set([
  'Verified Payment',
  'Verified Opportunity',
  'Advertised Compensation',
]);
const applicationStatuses = new Set([
  'Currently accepting applications',
  'Applications temporarily closed',
  'Waitlist',
  'Program paused',
  'Status unknown',
]);
const referralStatuses = new Set(['Yes', 'No', 'Not confirmed']);
const referralTriggers = new Set([
  'Click',
  'Registration',
  'Application',
  'Qualified lead',
  'Completed hire',
  'Completed work',
  'Other qualifying action',
  'Not confirmed',
]);
const paymentSpeedBuckets = new Set([
  'within_7_days',
  'within_8_to_30_days',
  'over_30_days',
  null,
]);
const requiredFields = [
  'id',
  'name',
  'official_website',
  'application_url',
  'category',
  'description',
  'work_available',
  'eligibility',
  'geographic_availability',
  'experience_requirements',
  'compensation_description',
  'advertised_compensation',
  'compensation_basis',
  'payment_method',
  'payment_frequency',
  'estimated_time_to_first_payment',
  'application_process',
  'application_status',
  'evidence_level',
  'payment_evidence_notes',
  'referral_relationship',
  'referral_compensation_trigger',
  'referral_disclosure',
  'last_verified',
  'source_urls',
  'editorial_notes',
];

const sourceData = JSON.parse(
  await readFile(path.join(projectRoot, 'data/opportunities.json'), 'utf8'),
);

if (!Array.isArray(sourceData)) {
  throw new Error('data/opportunities.json must contain a JSON array.');
}

const seenIds = new Set();
const seenSlugs = new Set();

for (const [index, record] of sourceData.entries()) {
  const prefix = `Opportunity ${index + 1}`;
  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    throw new Error(`${prefix} must be a JSON object.`);
  }

  for (const field of requiredFields) {
    if (!(field in record)) {
      throw new Error(`${prefix} is missing the "${field}" field. Use null for unknown values.`);
    }
  }

  if (
    typeof record.id !== 'string' ||
    !record.id.trim() ||
    typeof record.name !== 'string' ||
    !record.name.trim() ||
    typeof record.category !== 'string' ||
    !record.category.trim()
  ) {
    throw new Error(`${prefix} needs a non-empty id, name, and category.`);
  }
  if (seenIds.has(record.id)) {
    throw new Error(`Duplicate opportunity id: ${record.id}`);
  }
  seenIds.add(record.id);

  const slug = slugFor(record.id);
  if (!slug || seenSlugs.has(slug)) {
    throw new Error(`Opportunity id "${record.id}" does not create a unique page path.`);
  }
  seenSlugs.add(slug);

  if (!isRealDate(record.last_verified)) {
    throw new Error(`${prefix} needs a real last_verified date in YYYY-MM-DD format.`);
  }
  if (!evidenceLevels.has(record.evidence_level)) {
    throw new Error(`${prefix} has an unsupported evidence_level.`);
  }
  if (!applicationStatuses.has(record.application_status)) {
    throw new Error(`${prefix} has an unsupported application_status.`);
  }
  if (!referralStatuses.has(record.referral_relationship)) {
    throw new Error(`${prefix} referral_relationship must be Yes, No, or Not confirmed.`);
  }
  if (record.referral_compensation_trigger != null &&
      !referralTriggers.has(record.referral_compensation_trigger)) {
    throw new Error(`${prefix} has an unsupported referral_compensation_trigger.`);
  }
  if (!paymentSpeedBuckets.has(record.payment_speed_bucket ?? null)) {
    throw new Error(`${prefix} has an unsupported payment_speed_bucket.`);
  }
  if (!Array.isArray(record.source_urls) || record.source_urls.length === 0) {
    throw new Error(`${prefix} needs at least one source URL.`);
  }

  for (const url of [record.official_website, record.application_url, ...record.source_urls]) {
    if (!isKnown(url)) continue;
    requireHttpUrl(url, prefix);
  }
}

const indexPath = path.join(outputRoot, 'index.html');
let indexHtml = await readFile(indexPath, 'utf8');
const cardSlot = '<template id="opportunity-cards"></template>';
if (!indexHtml.includes(cardSlot)) {
  throw new Error('The homepage is missing the static opportunity-card template slot.');
}

const cards = sourceData.map(renderDirectoryCard).join('\n');
indexHtml = indexHtml.replace(cardSlot, cards);
if (sourceData.length > 0) {
  indexHtml = indexHtml.replace('data-directory-empty', 'data-directory-empty hidden');
}
const initialCount = sourceData.length
  ? `${sourceData.length} ${sourceData.length === 1 ? 'opportunity' : 'opportunities'} · use the filters to narrow results.`
  : 'Directory status: no listings have been published.';
indexHtml = indexHtml.replace(
  'Directory status: no listings have been published.',
  escapeHtml(initialCount),
);
await writeFile(indexPath, indexHtml);

const publicData = sourceData.map(({ editorial_notes, ...publicRecord }) => publicRecord);
const dataOutput = path.join(outputRoot, 'data');
await mkdir(dataOutput, { recursive: true });
await writeFile(
  path.join(dataOutput, 'opportunities.json'),
  `${JSON.stringify(publicData, null, 2)}\n`,
);

const builtIndex = indexHtml;
const stylesheetPath =
  builtIndex.match(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"/i)?.[1];
const scriptPath =
  builtIndex.match(/<script\b[^>]*type="module"[^>]*src="([^"]+)"/i)?.[1];
if (!stylesheetPath || !scriptPath) {
  throw new Error('The built homepage is missing its CSS or JavaScript asset reference.');
}

const generatedPages = [];
for (const record of sourceData) {
  const slug = slugFor(record.id);
  const pagePath = `/opportunities/${slug}/`;
  const pageDirectory = path.join(outputRoot, 'opportunities', slug);
  await mkdir(pageDirectory, { recursive: true });
  await writeFile(
    path.join(pageDirectory, 'index.html'),
    renderOpportunityPage(record, pagePath, stylesheetPath, scriptPath),
  );
  generatedPages.push(`${baseUrl}${pagePath}`);
}

const fixedPages = [
  '/',
  '/categories.html',
  '/verification.html',
  '/about.html',
  '/disclosure.html',
];
const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...[...fixedPages.map((page) => `${baseUrl}${page}`), ...generatedPages]
    .map((url) => `  <url><loc>${escapeXml(url)}</loc></url>`),
  '</urlset>',
  '',
].join('\n');
await writeFile(path.join(outputRoot, 'sitemap.xml'), sitemap);

console.info(`Generated static pages for ${sourceData.length} opportunities.`);

function renderDirectoryCard(record) {
  const slug = slugFor(record.id);
  const detailUrl = `/opportunities/${slug}/`;
  const platform = record.platform && record.platform !== record.name
    ? `<p>Platform: ${escapeHtml(record.platform)}</p>`
    : '';
  const work = value(record.work_available) !== 'Not confirmed'
    ? value(record.work_available)
    : value(record.description);
  const compensation = value(record.advertised_compensation) !== 'Not confirmed'
    ? value(record.advertised_compensation)
    : value(record.compensation_description);
  const paymentTiming = [
    record.payment_frequency,
    record.estimated_time_to_first_payment,
  ].filter(isKnown).map(escapeHtml).join('<br>');
  const links = renderExternalLinks(record);
  const searchText = [
    record.name,
    record.platform,
    record.category,
    record.description,
    record.work_available,
    record.eligibility,
  ].filter(Boolean).join(' ').toLowerCase();

  return `<article class="opportunity-card" data-record-id="${escapeAttribute(record.id)}">
  <div>
    <span class="listing-label">${escapeHtml(record.category)}</span>
    <h3><a href="${detailUrl}">${escapeHtml(record.name)}</a></h3>
    ${platform}
    <p>${escapeHtml(work)}</p>
    <div class="listing-tags"><span class="tag">${escapeHtml(record.application_status)}</span><span class="tag evidence">${escapeHtml(record.evidence_level)}</span></div>
  </div>
  <div>
    <span class="listing-label">COMPENSATION &amp; PAYMENT</span>
    <p><strong>Advertised:</strong> ${escapeHtml(compensation)}<br><strong>Basis:</strong> ${escapeHtml(value(record.compensation_basis))}<br><strong>Payment timing:</strong> ${paymentTiming || 'Not confirmed'}<br><strong>Payment evidence:</strong> ${escapeHtml(value(record.payment_evidence_notes))}</p>
  </div>
  <div>
    <span class="listing-label">WHO &amp; WHEN</span>
    <p><strong>Eligibility:</strong> ${escapeHtml(value(record.eligibility))}<br><strong>Location:</strong> ${escapeHtml(value(record.geographic_availability))}<br><strong>Last verified:</strong> ${escapeHtml(record.last_verified)}<br><strong>Referral relationship:</strong> ${escapeHtml(record.referral_relationship)}</p>
    ${links}
    <a class="arrow-link" href="${detailUrl}">Full opportunity details <span aria-hidden="true">↗</span></a>
  </div>
  <span hidden data-category="${escapeAttribute(record.category)}" data-status="${escapeAttribute(record.application_status)}" data-evidence="${escapeAttribute(record.evidence_level)}" data-payment-speed="${escapeAttribute(record.payment_speed_bucket ?? '')}" data-search="${escapeAttribute(searchText)}" data-verified="${escapeAttribute(record.last_verified)}"></span>
</article>`;
}

function renderExternalLinks(record) {
  const sourceLinks = record.source_urls.map((source) =>
    `<a class="arrow-link" href="${escapeAttribute(source)}" target="_blank" rel="noopener noreferrer">Source <span aria-hidden="true">↗</span></a>`,
  ).join(' ');
  const officialLink = isKnown(record.official_website)
    ? `<a class="arrow-link" href="${escapeAttribute(record.official_website)}" target="_blank" rel="noopener noreferrer">Official website <span aria-hidden="true">↗</span></a>`
    : '';
  const applicationLink = isKnown(record.application_url)
    ? `<a class="arrow-link" href="${escapeAttribute(record.application_url)}" target="_blank" rel="noopener noreferrer">Application page <span aria-hidden="true">↗</span></a>`
    : '';
  return `<div class="listing-links">${referralDisclosureLabel(record)}${officialLink}${applicationLink}${sourceLinks}</div>`;
}

function referralDisclosureLabel(record) {
  if (record.referral_relationship === 'Yes') {
    return `<p class="referral-note"><strong>Referral or affiliate link.</strong> ${escapeHtml(value(record.referral_disclosure))} <br><strong>Known trigger:</strong> ${escapeHtml(value(record.referral_compensation_trigger))}</p>`;
  }
  return `<p class="referral-note"><strong>Referral relationship:</strong> ${escapeHtml(record.referral_relationship)}</p>`;
}

function renderOpportunityPage(record, pagePath, stylesheetPath, scriptPath) {
  const title = `${record.name} — Opportunity Details | The Opportunity Index`;
  const summary = value(record.description) !== 'Not confirmed'
    ? value(record.description)
    : value(record.work_available);
  const metaDescription = `${summary} Compensation, eligibility, payment evidence, application status, and sources for ${record.name}.`;
  const platform = record.platform && record.platform !== record.name
    ? `<p class="lead">Platform: ${escapeHtml(record.platform)} · ${escapeHtml(record.category)}</p>`
    : `<p class="lead">${escapeHtml(record.category)}</p>`;
  const sourceList = record.source_urls.map((source, index) =>
    `<li><a href="${escapeAttribute(source)}" target="_blank" rel="noopener noreferrer">Source ${index + 1} <span aria-hidden="true">↗</span></a></li>`,
  ).join('');
  const officialLink = isKnown(record.official_website)
    ? `<a class="button button-outline" href="${escapeAttribute(record.official_website)}" target="_blank" rel="noopener noreferrer">Visit official website <span aria-hidden="true">↗</span></a>`
    : '';
  const applicationLink = isKnown(record.application_url)
    ? `<a class="button button-dark" href="${escapeAttribute(record.application_url)}" target="_blank" rel="noopener noreferrer">View application page <span aria-hidden="true">↗</span></a>`
    : '';
  const actionDisclosure = record.referral_relationship === 'Yes'
    ? `<div class="callout"><p><strong>Referral or affiliate relationship:</strong> Hartis reports this link as a referral relationship. ${escapeHtml(value(record.referral_disclosure))}</p><p><strong>Known compensation trigger:</strong> ${escapeHtml(value(record.referral_compensation_trigger))}. This relationship does not affect the evidence label.</p></div>`
    : `<p><strong>Referral relationship:</strong> ${escapeHtml(record.referral_relationship)}. Read the <a class="contact-link" href="/disclosure.html">full disclosure</a>.</p>`;
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: record.name,
    url: `${baseUrl}${pagePath}`,
    description: metaDescription,
    isPartOf: { '@type': 'WebSite', name: 'The Opportunity Index', url: `${baseUrl}/` },
    breadcrumb: {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
        { '@type': 'ListItem', position: 2, name: 'Directory', item: `${baseUrl}/#directory` },
        { '@type': 'ListItem', position: 3, name: record.name, item: `${baseUrl}${pagePath}` },
      ],
    },
  };

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeAttribute(metaDescription.slice(0, 160))}">
  <link rel="canonical" href="${baseUrl}${pagePath}">
  <meta property="og:title" content="${escapeAttribute(title)}">
  <meta property="og:description" content="${escapeAttribute(metaDescription.slice(0, 200))}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${baseUrl}${pagePath}">
  <meta name="twitter:card" content="summary">
  <meta name="twitter:title" content="${escapeAttribute(title)}">
  <meta name="twitter:description" content="${escapeAttribute(metaDescription.slice(0, 200))}">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <link rel="stylesheet" href="${stylesheetPath}">
  <script type="module" src="${scriptPath}"></script>
  <script type="application/ld+json">${escapeJsonLd(JSON.stringify(schema))}</script>
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>
  ${renderHeader()}
  <main id="main">
    <section class="page-hero"><div class="page-hero-inner"><p class="eyebrow">THE OPPORTUNITY INDEX · DIRECTORY ENTRY</p><h1>${escapeHtml(record.name)}</h1>${platform}<a class="text-link" href="/#directory">← Back to the directory</a></div></section>
    <article class="page-content">
      <div class="callout"><p><strong>Evidence:</strong> ${escapeHtml(record.evidence_level)} · <strong>Application status:</strong> ${escapeHtml(record.application_status)} · <strong>Last verified:</strong> ${escapeHtml(record.last_verified)}</p><p>A verified platform does not prove every opportunity is open. Check the linked source and current application page before acting.</p></div>
      <h2>What the work involves</h2><p>${escapeHtml(value(record.work_available))}</p><p>${escapeHtml(value(record.description))}</p>
      <h2>Compensation and payment</h2><p><strong>Provider-advertised compensation:</strong> ${escapeHtml(value(record.advertised_compensation))}</p><p><strong>Compensation description:</strong> ${escapeHtml(value(record.compensation_description))}</p><p><strong>Compensation basis:</strong> ${escapeHtml(value(record.compensation_basis))}</p><p><strong>Payment method:</strong> ${escapeHtml(value(record.payment_method))}</p><p><strong>Payment frequency:</strong> ${escapeHtml(value(record.payment_frequency))}</p><p><strong>Estimated time to first payment:</strong> ${escapeHtml(value(record.estimated_time_to_first_payment))}</p><p><strong>Payment evidence and limits:</strong> ${escapeHtml(value(record.payment_evidence_notes))}</p>
      <h2>Who qualifies</h2><p><strong>Eligibility:</strong> ${escapeHtml(value(record.eligibility))}</p><p><strong>Geographic availability:</strong> ${escapeHtml(value(record.geographic_availability))}</p><p><strong>Experience requirements:</strong> ${escapeHtml(value(record.experience_requirements))}</p>
      <h2>Application process</h2><p>${escapeHtml(value(record.application_process))}</p>
      <h2>Referral relationship</h2>${actionDisclosure}
      <div class="page-actions">${officialLink}${applicationLink}</div>
      <h2>Sources checked</h2><ul>${sourceList}</ul>
      <p class="last-verified-note">Last verified ${escapeHtml(record.last_verified)}. Terms and application availability can change; confirm details on the source pages.</p>
    </article>
  </main>
  ${renderFooter()}
</body>
</html>
`;
}

function renderHeader() {
  return `<header class="site-header"><div class="header-inner"><a class="brand" href="/" aria-label="The Opportunity Index home"><span class="brand-mark" aria-hidden="true">OI</span><span class="brand-name">The Opportunity <b>Index</b><small>AN EDITORIAL DIRECTORY BY HARTIS CONSULTING</small></span></a><button class="menu-toggle" aria-expanded="false" aria-controls="primary-nav">Menu <span aria-hidden="true">＋</span></button><nav id="primary-nav" class="primary-nav" aria-label="Main navigation"><a href="/#directory">Directory</a><a href="/categories.html">Categories</a><a href="/verification.html">How We Verify</a><a href="/about.html">About</a><a class="weekly-link" data-substack href="#">Weekly Updates <span aria-hidden="true">↗</span></a></nav></div></header>`;
}

function renderFooter() {
  return `<footer class="site-footer"><div class="footer-main"><a class="brand footer-brand" href="/"><span class="brand-mark" aria-hidden="true">OI</span><span class="brand-name">The Opportunity <b>Index</b><small>AN EDITORIAL DIRECTORY BY HARTIS CONSULTING</small></span></a><p>Free to read. Careful by design.<br>Evidence before opportunity.</p><nav aria-label="Footer navigation"><a href="/categories.html">Categories</a><a href="/verification.html">How We Verify</a><a href="/about.html">About</a><a href="/disclosure.html">Disclosure</a><a data-substack href="#">Weekly Updates ↗</a></nav></div><div class="footer-bottom"><span>© <span data-year></span> Hartis Consulting</span><span>Information is research, not a promise of work or income.</span></div></footer>`;
}

function value(input) {
  return isKnown(input) ? String(input) : 'Not confirmed';
}

function isKnown(input) {
  if (input == null || input === '') return false;
  if (typeof input !== 'string') return true;
  return !['unknown', 'not confirmed', 'n/a'].includes(input.trim().toLowerCase());
}

function slugFor(id) {
  return String(id).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function isRealDate(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === date;
}

function requireHttpUrl(url, recordPrefix) {
  try {
    const parsed = new URL(url);
    if (!['https:', 'http:'].includes(parsed.protocol)) throw new Error();
  } catch {
    throw new Error(`${recordPrefix} contains a non-HTTP source or link URL.`);
  }
}

function escapeHtml(input) {
  return String(input).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char]);
}

function escapeAttribute(input) {
  return escapeHtml(input);
}

function escapeXml(input) {
  return String(input).replace(/[<>&'"]/g, (char) => ({
    '<': '&lt;',
    '>': '&gt;',
    '&': '&amp;',
    "'": '&apos;',
    '"': '&quot;',
  })[char]);
}

function escapeJsonLd(input) {
  return input.replace(/</g, '\\u003c');
}
