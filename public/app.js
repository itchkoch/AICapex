const byId = id => document.getElementById(id);
const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 });
const labels = {
  power: 'Power capacity', equipment: 'Compute inventory', facility: 'Facility cost and scope',
  delivery: 'Delivery timeline', commercial: 'Commercial economics'
};
const views = {
  actuals: 'Reported company-wide capital spending. Full years and nine-month periods overlap. Use like-for-like periods within each issuer.',
  projects: 'Announced budgets, development costs and commitments in original currencies. Milestone dates and the source’s scope are recorded separately from cash spending.',
  financing: 'Capital contributions and distributions. A funding flow can belong to an existing project and cannot be added to its development cost.'
};
const ui = Object.fromEntries(['search', 'year', 'group', 'type', 'rows', 'columns', 'count', 'download'].map(id => [id, byId(id)]));
let ledger;
let view = 'actuals';
let sortKey = 'date';
let direction = -1;
let filtered = [];
const expanded = new Set();

function element(tag, value, className) {
  const node = document.createElement(tag);
  if (value != null) node.textContent = value;
  if (className) node.className = className;
  return node;
}

function setOptions(select, values, heading) {
  const previous = select.value;
  select.replaceChildren(new Option(heading, ''), ...Array.from(new Set(values)).sort().map(value => new Option(value, value)));
  select.value = Array.from(select.options).some(option => option.value === previous) ? previous : '';
}

function period(row) {
  return row.period ? (row.period === 'FY' ? 'Full fiscal year' : 'January–September') : row.region;
}

function date(row) {
  return row.end || row.date;
}

function amount(row) {
  if (row.amount == null) return 'Undisclosed';
  return [row.qualifier, row.currency, number.format(row.amount) + 'B'].filter(Boolean).join(' ');
}

function sourceLinks(row) {
  return row.sources.map(id => {
    const source = ledger.sources[id];
    const link = element('a', source.title, 'minor');
    link.href = source.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
  });
}

function renderDetails(row, detailCell) {
  const list = element('dl', null, 'detail-grid');
  const fields = {
    'Description': row.description,
    'Coverage': row.start && `${row.start} to ${row.end}`,
    'AI attribution': row.aiScope,
    'Location': row.location,
    'Project status': row.status,
    'Linked project': (row.projectId || row.relatedProjectId) && ledger.projects.find(project => project.id === (row.projectId || row.relatedProjectId))?.id,
    'Source of funds': row.funding,
    'Uses': row.uses,
    'Purpose': row.purpose
  };
  for (const [key, value] of Object.entries(row.metrics || {})) fields[labels[key]] = value;
  for (const [key, value] of Object.entries(fields)) {
    if (!value) continue;
    const group = element('div');
    group.append(element('dt', key), element('dd', value));
    list.append(group);
  }
  detailCell.append(list);
}

function cell(main, extra, className) {
  const td = element('td');
  td.append(main instanceof Node ? main : element('span', main, className));
  if (extra) td.append(element('span', extra, 'minor'));
  return td;
}

function renderRow(row) {
  const tr = element('tr');
  const detail = element('tr', null, 'detail-row');
  detail.id = 'detail-' + row.id;
  const detailCell = element('td');
  detailCell.colSpan = 7;
  renderDetails(row, detailCell);
  detail.append(detailCell);
  detail.hidden = !expanded.has(row.id);

  const toggle = element('button', row.investor, 'expand');
  toggle.setAttribute('aria-controls', detail.id);
  toggle.setAttribute('aria-expanded', String(!detail.hidden));
  toggle.addEventListener('click', () => {
    detail.hidden = !detail.hidden;
    toggle.setAttribute('aria-expanded', String(!detail.hidden));
    if (detail.hidden) expanded.delete(row.id);
    else expanded.add(row.id);
  });

  const evidence = element('td');
  evidence.append(...sourceLinks(row));
  tr.append(cell(toggle, row.investorType), cell(date(row), row.location || period(row)),
    cell(amount(row), row.basis, 'amount'), cell(row.funding), cell(row.uses, row.purpose),
    cell(row.status || (view === 'actuals' ? 'Company-wide' : 'Financing flow')), evidence);
  ui.rows.append(tr, detail);
}

function renderHeaders() {
  const tr = element('tr');
  const headers = [
    ['Investor / type', 'investor'], [view === 'actuals' ? 'Period end' : 'Event / location', 'date'],
    [view === 'actuals' ? 'Amount spent' : 'Disclosed amount', 'amount'],
    ['Source of funds'], ['Uses / purpose'], ['Status / scope'], ['Evidence']
  ];
  for (const [label, key] of headers) {
    const th = element('th');
    th.scope = 'col';
    if (!key) th.textContent = label;
    else {
      const active = sortKey === key;
      const button = element('button', label + (active ? (direction === 1 ? ' ↑' : ' ↓') : ' ↕'));
      if (active) th.setAttribute('aria-sort', direction === 1 ? 'ascending' : 'descending');
      if (key === 'amount' && view === 'projects') button.title = 'Sort by currency, then by amount within each currency';
      button.addEventListener('click', () => {
        direction = active ? -direction : key === 'investor' ? 1 : -1;
        sortKey = key;
        render();
        ui.columns.querySelectorAll('button')[headers.findIndex(header => header[1] === key)]?.focus();
      });
      th.append(button);
    }
    tr.append(th);
  }
  ui.columns.replaceChildren(tr);
}

function render() {
  const query = ui.search.value.trim().toLowerCase();
  filtered = ledger[view].filter(row =>
    (!ui.year.value || String(row.year) === ui.year.value) &&
    (!ui.group.value || period(row) === ui.group.value) &&
    (!ui.type.value || row.investorType === ui.type.value) &&
    (!query || JSON.stringify(row).toLowerCase().includes(query))
  );
  filtered.sort((a, b) => {
    if (sortKey === 'amount') {
      if (a.amount == null) return b.amount == null ? 0 : 1;
      if (b.amount == null) return -1;
      return a.currency.localeCompare(b.currency) || direction * (a.amount - b.amount);
    }
    const value = row => sortKey === 'date' ? date(row) : row[sortKey];
    return direction * value(a).localeCompare(value(b));
  });
  renderHeaders();
  ui.rows.replaceChildren();
  for (const row of filtered) renderRow(row);
  ui.count.textContent = `${filtered.length} of ${ledger[view].length} records${filtered.length ? ' · Select an investor to open details' : ' · Try changing the filters'}`;
  ui.download.disabled = !filtered.length;
}

function setView(next) {
  view = next;
  document.querySelectorAll('[data-view]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.view === view)));
  byId('view-note').textContent = views[view];
  byId('group-label').firstChild.textContent = view === 'actuals' ? 'Period' : 'Region';
  setOptions(ui.year, ledger[view].map(row => String(row.year)), 'All years');
  setOptions(ui.group, ledger[view].map(period), view === 'actuals' ? 'All periods' : 'All regions');
  setOptions(ui.type, ledger[view].map(row => row.investorType), 'All types');
  render();
}

function chart() {
  const records = ledger.actuals.filter(row => row.period === '9M' && row.currency === 'USD' && [2025, 2026].includes(row.year));
  const max = Math.max(...records.map(row => row.amount));
  for (const name of new Set(records.map(row => row.investor))) {
    const pair = records.filter(row => row.investor === name).sort((a,b) => a.year - b.year);
    if (pair.length !== 2) continue;
    const item = element('div', null, 'chart-item');
    item.append(element('strong', name));
    for (const row of pair) {
      const line = element('div', null, 'bar-row');
      const track = element('div', null, 'track');
      const bar = element('div', null, row.year === 2026 ? 'bar current' : 'bar');
      bar.style.width = (100 * row.amount / max) + '%';
      track.append(bar);
      track.setAttribute('aria-hidden', 'true');
      const value = element('span', number.format(row.amount));
      value.setAttribute('aria-label', `${row.year}, ${row.amount} US dollars billion`);
      line.append(track, value);
      item.append(line);
    }
    byId('chart').append(item);
  }
}

function exportCsv() {
  const rows = filtered.map(({ metrics, sources, ...row }) => ({
    ...row, ...metrics, sources: sources.map(id => ledger.sources[id].url).join(' | ')
  }));
  const keys = Array.from(new Set(rows.flatMap(Object.keys)));
  const quote = value => {
    const safe = typeof value === 'string' && /^[\s]*[=+@-]/.test(value) ? "'" + value : value ?? '';
    return '"' + String(safe).replaceAll('"', '""') + '"';
  };
  const csv = [keys, ...rows.map(row => keys.map(key => row[key]))].map(line => line.map(quote).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
  const link = element('a');
  link.href = url;
  link.download = `ai-capex-${view}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

byId('calc').addEventListener('submit', event => {
  event.preventDefault();
  const values = new FormData(event.currentTarget);
  const total = Number(values.get('mw')) * Number(values.get('rate')) + Number(values.get('extras'));
  byId('estimate').textContent = Number.isFinite(total) ? `Estimated build cost: US$${number.format(total)} million` : 'Enter smaller input values.';
});

try {
  const response = await fetch('./data/ledger.json');
  if (!response.ok) throw new Error('HTTP ' + response.status);
  ledger = await response.json();
  byId('snapshot').textContent = `2025–2026 snapshot · Updated ${ledger.asOf}`;
  chart();
  setView(view);
  document.querySelectorAll('[data-view]').forEach(button => button.addEventListener('click', () => setView(button.dataset.view)));
  ui.search.addEventListener('input', render);
  [ui.year, ui.group, ui.type].forEach(select => select.addEventListener('change', render));
  ui.download.addEventListener('click', exportCsv);
} catch (error) {
  ui.count.textContent = 'The ledger could not load. Serve the site over HTTP and reload.';
  console.error(error);
}
