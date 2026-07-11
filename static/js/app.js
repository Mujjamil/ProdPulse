/**
 * app.js — Main ProdPulse application logic.
 * Handles upload, filtering, table, KPI rendering, dark mode.
 */

/* ─── State ─────────────────────────────────────────────────────────────── */

const state = {
  data: null,         // full analytics payload from server
  rawEvents: [],      // unfiltered loss events (for table)
  chartMode: 'loss',  // 'loss' | 'units'
  darkMode: false,
  filters: { dateFrom: '', dateTo: '', agencies: [], shifts: [] },
  // table state
  tableSearch: '',
  tableSortKey: 'date',
  tableSortAsc: true,
  tablePage: 1,
  tablePageSize: 10,
};

/* ─── Helpers ───────────────────────────────────────────────────────────── */

function fmt(n) { return Number(n).toLocaleString(); }

function fmtDate(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso + 'T00:00:00');
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
  } catch { return iso; }
}

function agencyClass(agency) {
  const known = ['SCM','Absenteesm','Maintenance','Administration','PPC','Store','Stores','Process'];
  const safe = (agency || '').replace(/\s+/g, '-');
  return known.includes(agency) ? `ag-${safe}` : 'ag-default';
}

function showEl(id)  { const el = document.getElementById(id); if (el) el.classList.remove('hidden'); }
function hideEl(id)  { const el = document.getElementById(id); if (el) el.classList.add('hidden'); }
function setTxt(id, text) { const el = document.getElementById(id); if (el) el.textContent = text; }

/* ─── Dark mode ─────────────────────────────────────────────────────────── */

function applyTheme(dark) {
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  document.getElementById('icon-moon').classList.toggle('hidden', dark);
  document.getElementById('icon-sun').classList.toggle('hidden', !dark);
  localStorage.setItem('prodpulse_dark', dark ? '1' : '0');
}

document.getElementById('btn-dark-mode').addEventListener('click', () => {
  state.darkMode = !state.darkMode;
  applyTheme(state.darkMode);
  if (state.data) refreshAllCharts(state);
});

// Restore
if (localStorage.getItem('prodpulse_dark') === '1') {
  state.darkMode = true;
  applyTheme(true);
}

/* ─── File Upload ───────────────────────────────────────────────────────── */

const fileInput = document.getElementById('file-input');
const reuploadInput = document.getElementById('reupload-input');

document.getElementById('btn-upload').addEventListener('click', () => fileInput.click());
document.getElementById('btn-upload-zone')?.addEventListener('click', () => fileInput.click());
document.getElementById('btn-reupload').addEventListener('click', () => {
  fetch('/clear', { method: 'POST' });
  reuploadInput.click();
});

fileInput.addEventListener('change', e => {
  const f = e.target.files[0];
  if (f) uploadFile(f);
  fileInput.value = '';
});
reuploadInput.addEventListener('change', e => {
  const f = e.target.files[0];
  if (f) uploadFile(f);
  reuploadInput.value = '';
});

async function uploadFile(file) {
  const allowed = ['.xlsx', '.xls', '.xlsm', '.xlsb'];
  if (!allowed.some(ext => file.name.toLowerCase().endsWith(ext))) {
    showError('Please upload a valid Excel file (.xlsx, .xls, .xlsm)');
    return;
  }

  showLoading('Reading workbook…');
  hideEl('error-banner');
  hideEl('warnings-container');

  const formData = new FormData();
  formData.append('file', file);

  try {
    const res = await fetch('/upload', { method: 'POST', body: formData });
    const json = await res.json();
    if (!res.ok || json.error) {
      hideLoading();
      showError(json.error || 'Upload failed');
      return;
    }
    hideLoading();
    handleData(json.data, file.name);
  } catch (err) {
    hideLoading();
    showError('Network error: ' + err.message);
  }
}

/* ─── Drag and drop ─────────────────────────────────────────────────────── */

let dragCounter = 0;

document.addEventListener('dragenter', e => {
  e.preventDefault();
  dragCounter++;
  if (dragCounter === 1) showEl('drag-overlay');
});
document.addEventListener('dragleave', () => {
  dragCounter--;
  if (dragCounter <= 0) { hideEl('drag-overlay'); dragCounter = 0; }
});
document.addEventListener('dragover', e => e.preventDefault());
document.addEventListener('drop', e => {
  e.preventDefault();
  dragCounter = 0;
  hideEl('drag-overlay');
  const file = e.dataTransfer.files[0];
  if (file) uploadFile(file);
});

/* ─── Loading / Error ───────────────────────────────────────────────────── */

function showLoading(msg = 'Processing…') {
  setTxt('loading-text', msg);
  showEl('loading-overlay');
}
function hideLoading() { hideEl('loading-overlay'); }

function showError(msg) {
  setTxt('error-text', msg);
  showEl('error-banner');
}
document.getElementById('btn-close-error').addEventListener('click', () => hideEl('error-banner'));

/* ─── Data handling ─────────────────────────────────────────────────────── */

function handleData(data, fileName) {
  state.data = data;
  state.rawEvents = data.lossEvents || [];
  state.filters = { dateFrom: '', dateTo: '', agencies: [], shifts: [] };
  state.tablePage = 1;
  state.tableSearch = '';

  // Reset filter inputs
  document.getElementById('filter-date-from').value = '';
  document.getElementById('filter-date-to').value = '';

  hideEl('btn-upload');
  showEl('btn-reupload');

  renderAll(data, fileName);
}

function renderAll(data, fileName) {
  const meta = data.meta;

  // Header info
  const headerInfo = document.getElementById('header-info');
  if (fileName || meta.fileName) {
    headerInfo.innerHTML = `
      <p class="header-file-name">${meta.fileName || fileName}</p>
      ${meta.dateRange?.min ? `<p class="header-file-meta">
        ${fmtDate(meta.dateRange.min)} – ${fmtDate(meta.dateRange.max)}
        · ${meta.shiftRowCount} shift rows · ${meta.lossEventCount} events
      </p>` : ''}
    `;
  }

  // Warnings
  if (meta.warnings && meta.warnings.length) {
    const warnEl = document.getElementById('warnings-container');
    warnEl.innerHTML = meta.warnings.map(w =>
      `<div class="warning-item">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;margin-top:1px"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
        ${w}
      </div>`
    ).join('');
    showEl('warnings-container');
  }

  // Filter bar
  buildFilterBar(meta.uniqueAgencies, meta.uniqueShifts);

  // KPIs
  renderKpis(data.kpis);

  // Charts
  renderDateChart(data.dateChart, state.chartMode);
  renderGauge(data.gaugeData.efficiency);
  renderGaugeDetails(data.gaugeData);
  renderTopReasons(data.topReasons);
  renderAgencyDonut(data.agencyDonut);
  renderShiftCompare(data.shiftCompare);
  renderHeatmap(data.heatmapCells);

  // Sparklines
  renderSparkline('spark-plan',   data.kpis.planSparkline,   '#10b981');
  renderSparkline('spark-actual', data.kpis.actualSparkline, '#059669');
  renderSparkline('spark-loss',   data.kpis.lossSparkline,   '#ef4444');

  // Table
  state.rawEvents = data.lossEvents;
  renderTable();

  // Date chart subtitle
  setTxt('date-chart-sub', `${data.dateChart.length} dates tracked`);
}

/* ─── KPI Cards ─────────────────────────────────────────────────────────── */

function renderKpis(kpis) {
  setTxt('kv-plan', fmt(kpis.totalPlan));
  setTxt('ks-plan', `${fmt(kpis.totalActual)} actual · ${kpis.achievementPct}% achieved`);

  const trend = kpis.achievementPct - 100;
  const trendEl = document.getElementById('kt-plan');
  if (trendEl) {
    if (trend > 0) {
      trendEl.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg><span class="trend-up">+${Math.abs(trend)}% vs plan</span>`;
    } else if (trend < 0) {
      trendEl.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/></svg><span class="trend-down">${Math.abs(trend)}% below plan</span>`;
    } else {
      trendEl.innerHTML = `<span class="trend-flat">On plan</span>`;
    }
  }

  setTxt('kv-actual', fmt(kpis.totalActual));
  setTxt('ks-actual', `${kpis.achievementPct}% plan achievement`);

  setTxt('kv-loss', fmt(kpis.totalLossMinutes));
  setTxt('ks-loss', `${kpis.totalLossEvents} loss events recorded`);

  setTxt('kv-agency', kpis.topAgency);
  setTxt('ks-agency', `${kpis.topAgencyShare}% of total downtime`);
}

/* ─── Gauge details ─────────────────────────────────────────────────────── */

function renderGaugeDetails(g) {
  setTxt('gauge-on-target', fmt(g.onTargetMinutes) + ' min');
  setTxt('gauge-loss', fmt(g.lossMinutes) + ' min');
  setTxt('gauge-planned', fmt(g.totalPlan));
  setTxt('gauge-actual', fmt(g.totalActual));
  setTxt('gauge-gap', fmt(g.totalPlan - g.totalActual));
}

/* ─── Chart mode toggle ─────────────────────────────────────────────────── */

document.getElementById('btn-mode-loss').addEventListener('click', () => switchMode('loss'));
document.getElementById('btn-mode-units').addEventListener('click', () => switchMode('units'));

function switchMode(mode) {
  state.chartMode = mode;
  document.getElementById('btn-mode-loss').classList.toggle('active', mode === 'loss');
  document.getElementById('btn-mode-units').classList.toggle('active', mode === 'units');
  setTxt('date-chart-title', mode === 'loss' ? 'Loss Minutes by Date' : 'Plan vs Actual by Date');
  if (state.data) renderDateChart(state.data.dateChart, mode);
}

/* ─── Filter Bar ────────────────────────────────────────────────────────── */

function buildFilterBar(agencies, shifts) {
  const agencyEl = document.getElementById('agency-filters');
  const shiftEl = document.getElementById('shift-filters');
  const shiftDiv = document.getElementById('shift-divider');

  // Agency chips
  agencyEl.innerHTML = '<span class="filter-chip-label">Agency:</span>';
  for (const ag of agencies.slice(0, 8)) {
    const btn = document.createElement('button');
    btn.className = 'filter-chip';
    btn.textContent = ag;
    btn.dataset.agency = ag;
    btn.addEventListener('click', () => toggleAgency(ag));
    agencyEl.appendChild(btn);
  }

  // Shift chips
  if (shifts.length > 1) {
    shiftEl.style.display = 'flex';
    shiftDiv.style.display = '';
    shiftEl.innerHTML = '<span class="filter-chip-label">Shift:</span>';
    for (const sh of shifts) {
      const btn = document.createElement('button');
      btn.className = 'filter-chip';
      btn.textContent = sh;
      btn.dataset.shift = sh;
      btn.addEventListener('click', () => toggleShift(sh));
      shiftEl.appendChild(btn);
    }
  } else {
    shiftEl.style.display = 'none';
    shiftDiv.style.display = 'none';
  }
}

function toggleAgency(agency) {
  const cur = state.filters.agencies;
  state.filters.agencies = cur.includes(agency)
    ? cur.filter(a => a !== agency)
    : [...cur, agency];
  applyFilters();
}

function toggleShift(shift) {
  const cur = state.filters.shifts;
  state.filters.shifts = cur.includes(shift)
    ? cur.filter(s => s !== shift)
    : [...cur, shift];
  applyFilters();
}

document.getElementById('filter-date-from').addEventListener('change', e => {
  state.filters.dateFrom = e.target.value;
  applyFilters();
});
document.getElementById('filter-date-to').addEventListener('change', e => {
  state.filters.dateTo = e.target.value;
  applyFilters();
});

document.getElementById('btn-reset-filters').addEventListener('click', () => {
  state.filters = { dateFrom: '', dateTo: '', agencies: [], shifts: [] };
  document.getElementById('filter-date-from').value = '';
  document.getElementById('filter-date-to').value = '';
  applyFilters();
});

async function applyFilters() {
  if (!state.data) return;

  // Update chip UI
  document.querySelectorAll('#agency-filters .filter-chip').forEach(btn => {
    btn.classList.toggle('active', state.filters.agencies.includes(btn.dataset.agency));
  });
  document.querySelectorAll('#shift-filters .filter-chip').forEach(btn => {
    btn.classList.toggle('active', state.filters.shifts.includes(btn.dataset.shift));
  });

  const hasFilters = state.filters.dateFrom || state.filters.dateTo ||
    state.filters.agencies.length > 0 || state.filters.shifts.length > 0;

  const resetBtn = document.getElementById('btn-reset-filters');
  resetBtn.classList.toggle('hidden', !hasFilters);

  // Re-fetch from server with filters
  try {
    const res = await fetch('/filter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state.filters),
    });
    const json = await res.json();
    if (json.ok) {
      state.data = json.data;
      state.rawEvents = json.data.lossEvents;
      state.tablePage = 1;

      renderKpis(json.data.kpis);
      renderGaugeDetails(json.data.gaugeData);
      renderGauge(json.data.gaugeData.efficiency);
      renderDateChart(json.data.dateChart, state.chartMode);
      renderTopReasons(json.data.topReasons);
      renderShiftCompare(json.data.shiftCompare);
      renderHeatmap(json.data.heatmapCells);
      renderSparkline('spark-plan',   json.data.kpis.planSparkline,   '#10b981');
      renderSparkline('spark-actual', json.data.kpis.actualSparkline, '#059669');
      renderSparkline('spark-loss',   json.data.kpis.lossSparkline,   '#ef4444');
      setTxt('date-chart-sub', `${json.data.dateChart.length} dates tracked`);
      renderTable();
    }
  } catch (err) {
    console.error('Filter error:', err);
  }
}

/* ─── Loss Table ────────────────────────────────────────────────────────── */

document.getElementById('table-search').addEventListener('input', e => {
  state.tableSearch = e.target.value.toLowerCase();
  state.tablePage = 1;
  renderTable();
});

// Column sort
document.querySelectorAll('#loss-table thead th[data-key]').forEach(th => {
  th.addEventListener('click', () => {
    const key = th.dataset.key;
    if (state.tableSortKey === key) {
      state.tableSortAsc = !state.tableSortAsc;
    } else {
      state.tableSortKey = key;
      state.tableSortAsc = true;
    }
    state.tablePage = 1;
    renderTable();
  });
});

function renderTable() {
  const events = state.rawEvents;
  const q = state.tableSearch;

  // Filter
  const filtered = !q ? events : events.filter(e =>
    (e.reason || '').toLowerCase().includes(q) ||
    (e.agency || '').toLowerCase().includes(q) ||
    (e.date || '').includes(q) ||
    String(e.timeMinutes).includes(q)
  );

  // Sort
  const key = state.tableSortKey;
  const asc = state.tableSortAsc;
  const sorted = [...filtered].sort((a, b) => {
    const av = a[key]; const bv = b[key];
    if (typeof av === 'number' && typeof bv === 'number') return asc ? av - bv : bv - av;
    return asc ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av));
  });

  // Pagination
  const total = sorted.length;
  const pages = Math.max(1, Math.ceil(total / state.tablePageSize));
  state.tablePage = Math.min(state.tablePage, pages);
  const pageData = sorted.slice((state.tablePage - 1) * state.tablePageSize, state.tablePage * state.tablePageSize);

  // Update column headers
  document.querySelectorAll('#loss-table thead th[data-key]').forEach(th => {
    const k = th.dataset.key;
    const arrow = k === state.tableSortKey ? (state.tableSortAsc ? ' ↑' : ' ↓') : ' ↕';
    // Remove existing arrow span
    th.childNodes.forEach(n => { if (n.nodeType === Node.TEXT_NODE) n.remove(); });
    const span = document.createElement('span');
    span.style.color = 'var(--text-muted)';
    span.style.fontSize = '10px';
    span.textContent = arrow;
    // Clear and re-set
    th.innerHTML = '';
    th.appendChild(document.createTextNode(th.dataset.label || ''));
    th.appendChild(span);
  });

  // Fix header labels (they lose text on re-render)
  const colLabels = { slNo: '#', date: 'Date', timeMinutes: 'Loss (Min)', reason: 'Reason', agency: 'Agency' };
  document.querySelectorAll('#loss-table thead th[data-key]').forEach(th => {
    const k = th.dataset.key;
    const arrow = k === state.tableSortKey ? (state.tableSortAsc ? ' ↑' : ' ↓') : ' ↕';
    th.innerHTML = (colLabels[k] || k) + `<span style="color:var(--text-muted);font-size:10px;margin-left:2px">${arrow}</span>`;
  });

  // Table body
  const tbody = document.getElementById('loss-table-body');
  if (!pageData.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="table-empty">No events match your filters.</td></tr>`;
  } else {
    tbody.innerHTML = pageData.map((e, idx) => {
      const lossClass = e.timeMinutes >= 60 ? 'td-loss-high' : e.timeMinutes >= 30 ? 'td-loss-med' : 'td-loss-low';
      const agCls = agencyClass(e.agency);
      return `<tr>
        <td class="td-sl">${e.slNo || (idx + 1 + (state.tablePage - 1) * state.tablePageSize)}</td>
        <td class="td-date">${fmtDate(e.date)}</td>
        <td><span class="${lossClass}">${e.timeMinutes} min</span></td>
        <td class="td-reason" title="${e.reason}">${e.reason}</td>
        <td><span class="agency-pill ${agCls}">${e.agency}</span></td>
      </tr>`;
    }).join('');
  }

  setTxt('table-count-sub', `${filtered.length} of ${events.length} events`);

  // Export button
  const exportBtn = document.getElementById('btn-export-csv');
  exportBtn.disabled = filtered.length === 0;
  setTxt('export-count', filtered.length);

  // Pagination
  renderPagination(pages, filtered, sorted);
}

function renderPagination(pages, filtered, sorted) {
  const infoEl = document.getElementById('page-info');
  const btnsEl = document.getElementById('page-btns');
  if (!infoEl || !btnsEl) return;

  if (pages <= 1) {
    infoEl.textContent = '';
    btnsEl.innerHTML = '';
    return;
  }

  infoEl.textContent = `Page ${state.tablePage} of ${pages} · ${sorted.length} events`;

  const p = state.tablePage;
  let html = '';

  // Prev
  html += `<button class="page-btn" ${p === 1 ? 'disabled' : ''} onclick="gotoPage(${p - 1})">
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>
  </button>`;

  // Page numbers
  const maxShow = 5;
  let start = Math.max(1, p - 2);
  let end = Math.min(pages, start + maxShow - 1);
  if (end - start < maxShow - 1) start = Math.max(1, end - maxShow + 1);

  for (let i = start; i <= end; i++) {
    html += `<button class="page-btn ${i === p ? 'active' : ''}" onclick="gotoPage(${i})">${i}</button>`;
  }

  // Next
  html += `<button class="page-btn" ${p === pages ? 'disabled' : ''} onclick="gotoPage(${p + 1})">
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
  </button>`;

  btnsEl.innerHTML = html;
}

function gotoPage(p) {
  state.tablePage = p;
  renderTable();
}

/* ─── CSV Export ─────────────────────────────────────────────────────────── */

document.getElementById('btn-export-csv').addEventListener('click', () => {
  const events = state.rawEvents;
  const q = state.tableSearch;
  const filtered = !q ? events : events.filter(e =>
    (e.reason || '').toLowerCase().includes(q) ||
    (e.agency || '').toLowerCase().includes(q) ||
    (e.date || '').includes(q) ||
    String(e.timeMinutes).includes(q)
  );

  const headers = ['Sl No', 'Date', 'Time (Min)', 'Reason', 'Agency'];
  const rows = filtered.map(e => [
    e.slNo, e.date, e.timeMinutes,
    `"${String(e.reason).replace(/"/g, '""')}"`,
    `"${String(e.agency).replace(/"/g, '""')}"`,
  ]);
  const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `loss-events-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
});
