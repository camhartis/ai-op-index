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
  const tableWrap = results.querySelector('[data-index-table]');
  const tableBody = results.querySelector('#index-table-body');
  const staticRows = [...results.querySelectorAll('.opportunity-row[data-record-id]')];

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
      if (tableWrap) tableWrap.hidden = true;
      document.querySelector('#results-meta').textContent =
        'Directory status: no listings have been published.';
      return;
    }

    if (emptyState) emptyState.hidden = true;
    if (tableWrap) tableWrap.hidden = false;
    const query = search.value.trim().toLocaleLowerCase();
    const filtered = records.filter((record) => {
      const searchText = [
        record.name,
        record.platform,
        record.description,
        record.overview,
        record.work_available,
      ].filter(Boolean).join(' ').toLocaleLowerCase();

      return (!query || searchText.includes(query))
        && (!category.value || record.category === category.value)
        && (!status.value || record.application_status === status.value)
        && (!evidence.value || record.evidence_level === evidence.value)
        && (!speed.value || record.payment_speed_bucket === speed.value);
    });

    filtered.sort((a, b) => sort.value === 'name'
      ? String(a.platform || a.name).localeCompare(String(b.platform || b.name))
      : String(b.last_verified || '').localeCompare(String(a.last_verified || '')));

    const meta = document.querySelector('#results-meta');
    meta.textContent = filtered.length
      ? `${filtered.length} ${filtered.length === 1 ? 'opportunity' : 'opportunities'} · sorted by ${sort.value === 'name' ? 'name' : 'recent verification'}`
      : 'No opportunities match these filters.';

    if (staticRows.length > 0 && tableBody) {
      const visibleIds = new Set(filtered.map((record) => String(record.id)));
      const rowById = new Map(staticRows.map((row) => [row.dataset.recordId, row]));
      for (const record of filtered) {
        const row = rowById.get(String(record.id));
        if (row) tableBody.append(row);
      }
      staticRows.forEach((row) => {
        row.hidden = !visibleIds.has(row.dataset.recordId);
      });
      if (tableWrap) tableWrap.hidden = filtered.length === 0;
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
      if (tableWrap) tableWrap.hidden = true;
      const emptyMarkup = `<div class="empty-state" data-filter-empty><span class="empty-mark" aria-hidden="true">—</span><div><p class="eyebrow">NO MATCHES</p><h3>Nothing fits those filters.</h3><p>Try broadening your search or clearing one or more filters. No matching result does not mean no opportunities exist.</p><button class="button button-outline" type="button" data-clear-filters>Clear filters</button></div></div>`;
      const existingEmpty = results.querySelector('[data-filter-empty]');
      if (existingEmpty) existingEmpty.outerHTML = emptyMarkup;
      else results.insertAdjacentHTML('beforeend', emptyMarkup);
      const clearButton = results.querySelector('[data-clear-filters]');
      if (clearButton) clearButton.onclick = clearFilters;
      return;
    }

    results.querySelector('[data-filter-empty]')?.remove();
    if (tableBody) {
      tableBody.innerHTML = filtered.map(rowMarkup).join('');
      if (tableWrap) tableWrap.hidden = false;
    }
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

function rowMarkup(record) {
  const detailUrl = `/opportunities/${slugFor(record.id)}/`;
  const company = record.platform || record.name;
  const overview = known(record.overview)
    ? record.overview
    : (known(record.description) ? record.description : record.work_available);
  const statusClass = record.application_status === 'In Testing'
    ? 'tag in-testing'
    : record.application_status === 'Verified Payment'
      ? 'tag evidence'
      : 'tag';
  return `<tr class="opportunity-row" data-record-id="${escapeAttribute(record.id)}">
    <td data-label="Company"><a href="${detailUrl}">${escapeHtml(company)}</a></td>
    <td data-label="Overview">${escapeHtml(known(overview) ? overview : 'Not confirmed')}</td>
    <td data-label="Status"><span class="${statusClass}">${escapeHtml(record.application_status)}</span></td>
    <td data-label="Affiliate Link">${affiliateMarkup(record)}</td>
  </tr>`;
}

function affiliateMarkup(record) {
  if (isHttpUrl(record.affiliate_link)) {
    return `<a class="affiliate-link" href="${escapeAttribute(record.affiliate_link)}" target="_blank" rel="noopener noreferrer">${escapeHtml(record.affiliate_link)}</a>`;
  }
  return 'TBD';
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
