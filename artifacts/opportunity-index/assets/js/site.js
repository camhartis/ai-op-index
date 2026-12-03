import { SUBSTACK_PUBLICATION_URL, SUBSTACK_LATEST_ISSUE_URL } from './config.js';

const hasConfiguredUrl = (url) => !url.includes('PLACEHOLDER');

document.querySelectorAll('[data-substack]').forEach((link) => {
  if (hasConfiguredUrl(SUBSTACK_PUBLICATION_URL)) {
    link.href = SUBSTACK_PUBLICATION_URL;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  } else {
    link.href = '/about.html#weekly-updates';
    link.setAttribute('aria-label', 'Weekly Updates publication URL to be configured');
  }
});

document.querySelectorAll('[data-latest]').forEach((link) => {
  if (hasConfiguredUrl(SUBSTACK_LATEST_ISSUE_URL)) {
    link.href = SUBSTACK_LATEST_ISSUE_URL;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  } else {
    link.href = '/about.html#weekly-updates';
    link.title = 'Latest issue link to be configured';
  }
});

document.querySelectorAll('[data-year]').forEach((element) => {
  element.textContent = new Date().getFullYear();
});

const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('#primary-nav');
toggle?.addEventListener('click', () => {
  const open = toggle.getAttribute('aria-expanded') === 'true';
  toggle.setAttribute('aria-expanded', String(!open));
  nav?.classList.toggle('is-open', !open);
  const indicator = toggle.querySelector('span');
  if (indicator) indicator.textContent = open ? '＋' : '−';
});

const currentPath = location.pathname.replace(/\/$/, '') || '/';
document.querySelectorAll('.primary-nav a').forEach((link) => {
  if (link.pathname === currentPath || (link.pathname === '/' && currentPath === '/')) {
    link.setAttribute('aria-current', 'page');
  }
});

const results = document.querySelector('#listing-results');
if (results) {
  fetch('/data/opportunities.json')
    .then((response) => {
      if (!response.ok) throw new Error('Directory data unavailable');
      return response.json();
    })
    .then(setupDirectory)
    .catch(() => {
      const meta = document.querySelector('#results-meta');
      if (meta) meta.textContent = 'Directory records could not be loaded. Please refresh to try again.';
      results.innerHTML = `<div class="empty-state"><span class="empty-mark" aria-hidden="true">!</span><div><p class="eyebrow">DIRECTORY UNAVAILABLE</p><h3>We could not load the directory data.</h3><p>The page content remains available. Please refresh in a moment, or return to the verification guide.</p><a class="arrow-link" href="/verification.html">Read the evidence standards <span aria-hidden="true">↗</span></a></div></div>`;
    });
}

function setupDirectory(records) {
  const search = document.querySelector('#search');
  const category = document.querySelector('#category-filter');
  const status = document.querySelector('#status-filter');
  const evidence = document.querySelector('#evidence-filter');
  const speed = document.querySelector('#speed-filter');
  const sort = document.querySelector('#sort-filter');
  const emptyState = results.querySelector('[data-directory-empty]');
  const staticCards = [...results.querySelectorAll('.opportunity-card[data-record-id]')];

  if (!Array.isArray(records)) throw new Error('Invalid directory format');

  [...new Set(records.map((record) => record.category).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b))
    .forEach((item) => {
      const option = document.createElement('option');
      option.value = item;
      option.textContent = item;
      category.append(option);
    });

  const render = () => {
    if (records.length === 0) {
      if (emptyState) emptyState.hidden = false;
      document.querySelector('#results-meta').textContent =
        'Directory status: no listings have been published.';
      return;
    }

    if (emptyState) emptyState.hidden = true;
    const query = search.value.trim().toLocaleLowerCase();
    const filtered = records.filter((record) => {
      const searchText = [
        record.name,
        record.platform,
        record.description,
        record.work_available,
      ].filter(Boolean).join(' ').toLocaleLowerCase();

      return (!query || searchText.includes(query))
        && (!category.value || record.category === category.value)
        && (!status.value || record.application_status === status.value)
        && (!evidence.value || record.evidence_level === evidence.value)
        && (!speed.value || record.payment_speed_bucket === speed.value);
    });

    filtered.sort((a, b) => sort.value === 'name'
      ? a.name.localeCompare(b.name)
      : String(b.last_verified || '').localeCompare(String(a.last_verified || '')));

    const meta = document.querySelector('#results-meta');
    meta.textContent = filtered.length
      ? `${filtered.length} ${filtered.length === 1 ? 'opportunity' : 'opportunities'} · sorted by ${sort.value === 'name' ? 'name' : 'recent verification'}`
      : 'No opportunities match these filters.';

    if (staticCards.length > 0) {
      const visibleIds = new Set(filtered.map((record) => String(record.id)));
      const cardById = new Map(staticCards.map((card) => [card.dataset.recordId, card]));
      for (const record of filtered) {
        const card = cardById.get(String(record.id));
        if (card) results.insertBefore(card, results.querySelector('[data-filter-empty]'));
      }
      staticCards.forEach((card) => {
        card.hidden = !visibleIds.has(card.dataset.recordId);
      });
      let noMatch = results.querySelector('[data-filter-empty]');
      if (filtered.length === 0 && !noMatch) {
        noMatch = document.createElement('div');
        noMatch.className = 'empty-state';
        noMatch.dataset.filterEmpty = '';
        noMatch.innerHTML = `<span class="empty-mark" aria-hidden="true">—</span><div><p class="eyebrow">NO MATCHES</p><h3>Nothing fits those filters.</h3><p>Try broadening your search or clearing one or more filters. No matching result does not mean no opportunities exist.</p><button class="button button-outline" type="button" data-clear-filters>Clear filters</button></div>`;
        results.append(noMatch);
      } else if (filtered.length > 0) {
        noMatch?.remove();
      }
      const clearButton = results.querySelector('[data-clear-filters]');
      if (clearButton) clearButton.onclick = clearFilters;
      return;
    }

    if (!filtered.length) {
      results.innerHTML = `<div class="empty-state"><span class="empty-mark" aria-hidden="true">—</span><div><p class="eyebrow">NO MATCHES</p><h3>Nothing fits those filters.</h3><p>Try broadening your search or clearing one or more filters. No matching result does not mean no opportunities exist.</p><button class="button button-outline" type="button" data-clear-filters>Clear filters</button></div></div>`;
      const clearButton = results.querySelector('[data-clear-filters]');
      if (clearButton) clearButton.onclick = clearFilters;
      return;
    }

    results.innerHTML = filtered.map(cardMarkup).join('');
  };

  function clearFilters() {
    search.value = '';
    category.value = '';
    status.value = '';
    evidence.value = '';
    speed.value = '';
    render();
  }

  [search, category, status, evidence, speed, sort].forEach((element) => {
    element.addEventListener(element === search ? 'input' : 'change', render);
  });
  render();
}

function cardMarkup(record) {
  const detailUrl = `/opportunities/${slugFor(record.id)}/`;
  const platform = record.platform && record.platform !== record.name
    ? `<p>Platform: ${escapeHtml(record.platform)}</p>`
    : '';
  const work = known(record.work_available) ? record.work_available : record.description;
  const compensation = known(record.advertised_compensation)
    ? record.advertised_compensation
    : record.compensation_description;
  const paymentTiming = [record.payment_frequency, record.estimated_time_to_first_payment]
    .filter(known).map(escapeHtml).join('<br>') || 'Not confirmed';
  const referral = referralDisclosure(record);
  const links = externalLinks(record);

  return `<article class="opportunity-card" data-record-id="${escapeAttribute(record.id)}">
    <div><span class="listing-label">${escapeHtml(record.category)}</span><h3><a href="${detailUrl}">${escapeHtml(record.name)}</a></h3>${platform}<p>${escapeHtml(known(work) ? work : 'Not confirmed')}</p><div class="listing-tags"><span class="tag">${escapeHtml(record.application_status)}</span><span class="tag evidence">${escapeHtml(record.evidence_level)}</span></div></div>
    <div><span class="listing-label">COMPENSATION &amp; PAYMENT</span><p><strong>Advertised:</strong> ${escapeHtml(known(compensation) ? compensation : 'Not confirmed')}<br><strong>Basis:</strong> ${escapeHtml(known(record.compensation_basis) ? record.compensation_basis : 'Not confirmed')}<br><strong>Payment timing:</strong> ${paymentTiming}<br><strong>Payment evidence:</strong> ${escapeHtml(known(record.payment_evidence_notes) ? record.payment_evidence_notes : 'Not confirmed')}</p></div>
    <div><span class="listing-label">WHO &amp; WHEN</span><p><strong>Eligibility:</strong> ${escapeHtml(known(record.eligibility) ? record.eligibility : 'Not confirmed')}<br><strong>Location:</strong> ${escapeHtml(known(record.geographic_availability) ? record.geographic_availability : 'Not confirmed')}<br><strong>Last verified:</strong> ${escapeHtml(record.last_verified)}<br><strong>Referral relationship:</strong> ${escapeHtml(record.referral_relationship)}</p>${referral}${links}<a class="arrow-link" href="${detailUrl}">Full opportunity details <span aria-hidden="true">↗</span></a></div>
  </article>`;
}

function externalLinks(record) {
  const sources = Array.isArray(record.source_urls)
    ? record.source_urls.filter(isHttpUrl).map((url) =>
      `<a class="arrow-link" href="${escapeAttribute(url)}" target="_blank" rel="noopener noreferrer">Source <span aria-hidden="true">↗</span></a>`,
    ).join(' ')
    : '';
  const official = isHttpUrl(record.official_website)
    ? `<a class="arrow-link" href="${escapeAttribute(record.official_website)}" target="_blank" rel="noopener noreferrer">Official website <span aria-hidden="true">↗</span></a>`
    : '';
  const application = isHttpUrl(record.application_url)
    ? `<a class="arrow-link" href="${escapeAttribute(record.application_url)}" target="_blank" rel="noopener noreferrer">Application page <span aria-hidden="true">↗</span></a>`
    : '';
  return `<div class="listing-links">${official}${application}${sources}</div>`;
}

function referralDisclosure(record) {
  if (record.referral_relationship === 'Yes') {
    const details = known(record.referral_disclosure)
      ? escapeHtml(record.referral_disclosure)
      : 'The specific referral terms are not confirmed.';
    const trigger = known(record.referral_compensation_trigger)
      ? escapeHtml(record.referral_compensation_trigger)
      : 'Not confirmed';
    return `<p class="referral-note"><strong>Referral or affiliate relationship.</strong> ${details}<br><strong>Known trigger:</strong> ${trigger}</p>`;
  }
  return `<p class="referral-note"><strong>Referral relationship:</strong> ${escapeHtml(record.referral_relationship || 'Not confirmed')}</p>`;
}

function known(input) {
  return input != null
    && input !== ''
    && !['unknown', 'not confirmed', 'n/a'].includes(String(input).trim().toLowerCase());
}

function isHttpUrl(value) {
  if (!value) return false;
  try {
    return ['https:', 'http:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

function slugFor(id) {
  return String(id).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char]);
}

function escapeAttribute(value) {
  return escapeHtml(value);
}
