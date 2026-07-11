/**
 * charts.js — Chart.js renderers for ProdPulse.
 * All chart instances stored in a registry for easy update/destroy.
 */

const ChartRegistry = {};

function destroyChart(id) {
  if (ChartRegistry[id]) {
    ChartRegistry[id].destroy();
    delete ChartRegistry[id];
  }
}

function isDark() {
  return document.documentElement.getAttribute('data-theme') === 'dark';
}

function gridColor() { return isDark() ? 'rgba(255,255,255,0.06)' : '#f3f4f6'; }
function tickColor() { return isDark() ? '#6b7280' : '#9ca3af'; }
function tooltipBg() { return isDark() ? '#1f2d25' : '#ffffff'; }
function tooltipBorder() { return isDark() ? '#2d3d35' : '#e5e7eb'; }
function tooltipText() { return isDark() ? '#e5e7eb' : '#374151'; }

function baseTooltip() {
  return {
    backgroundColor: tooltipBg(),
    borderColor: tooltipBorder(),
    borderWidth: 1,
    titleColor: tooltipText(),
    bodyColor: tooltipText(),
    cornerRadius: 10,
    padding: 10,
    boxPadding: 4,
  };
}

/* ─── Loss by Date Chart ────────────────────────────────────────────────── */

function renderDateChart(data, mode) {
  destroyChart('date');
  const canvas = document.getElementById('chart-date');
  if (!canvas || !data.length) return;

  const labels = data.map(d => d.displayDate);
  let datasets;

  if (mode === 'loss') {
    datasets = [{
      type: 'bar',
      label: 'Loss Minutes',
      data: data.map(d => d.lossMinutes),
      backgroundColor: 'rgba(16,185,129,0.7)',
      borderRadius: 4,
      maxBarThickness: 32,
      order: 2,
    }, {
      type: 'line',
      label: 'Loss Trend',
      data: data.map(d => d.lossMinutes),
      borderColor: '#059669',
      borderWidth: 2,
      pointRadius: 3,
      pointBackgroundColor: '#059669',
      fill: {
        target: 'origin',
        above: 'rgba(16,185,129,0.10)',
      },
      tension: 0.35,
      order: 1,
    }];
  } else {
    datasets = [{
      type: 'bar',
      label: 'Plan',
      data: data.map(d => d.plan),
      backgroundColor: 'rgba(209,250,229,0.9)',
      borderColor: '#34d399',
      borderWidth: 1,
      borderRadius: 4,
      maxBarThickness: 20,
    }, {
      type: 'bar',
      label: 'Actual',
      data: data.map(d => d.actual),
      backgroundColor: 'rgba(16,185,129,0.80)',
      borderRadius: 4,
      maxBarThickness: 20,
    }, {
      type: 'line',
      label: 'Actual Trend',
      data: data.map(d => d.actual),
      borderColor: '#059669',
      borderWidth: 2,
      pointRadius: 3,
      pointBackgroundColor: '#059669',
      tension: 0.35,
    }];
  }

  ChartRegistry['date'] = new Chart(canvas, {
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: {
          display: mode === 'units',
          labels: { color: tickColor(), font: { size: 11 }, boxWidth: 10, padding: 12 },
        },
        tooltip: { ...baseTooltip() },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: tickColor(), font: { size: 11 }, maxRotation: 45 },
          border: { display: false },
        },
        y: {
          grid: { color: gridColor() },
          ticks: { color: tickColor(), font: { size: 11 } },
          border: { display: false },
        },
      },
    },
  });
}

/* ─── Shift Efficiency Gauge ────────────────────────────────────────────── */

function renderGauge(efficiency) {
  destroyChart('gauge');
  const canvas = document.getElementById('chart-gauge');
  if (!canvas) return;

  const color = efficiency >= 90 ? '#10b981' : efficiency >= 75 ? '#f59e0b' : '#ef4444';
  const trackColor = isDark() ? '#2d3d35' : '#e5e7eb';

  ChartRegistry['gauge'] = new Chart(canvas, {
    type: 'doughnut',
    data: {
      datasets: [{
        data: [efficiency, 100 - efficiency],
        backgroundColor: [color, trackColor],
        borderWidth: 0,
        circumference: 180,
        rotation: -90,
        borderRadius: [8, 0],
      }],
    },
    options: {
      responsive: false,
      cutout: '72%',
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
    },
  });

  document.getElementById('gauge-pct').textContent = efficiency + '%';
  document.getElementById('gauge-pct').style.color = color;

  const badge = document.getElementById('efficiency-badge');
  const label = efficiency >= 90 ? 'Excellent' : efficiency >= 75 ? 'Good' : 'Needs Attention';
  badge.textContent = label;
  badge.className = 'badge ' + (efficiency >= 90 ? 'badge-green' : efficiency >= 75 ? 'badge-amber' : 'badge-red');
}

/* ─── Agency Donut ──────────────────────────────────────────────────────── */

function renderAgencyDonut(data) {
  destroyChart('donut');
  const canvas = document.getElementById('chart-donut');
  if (!canvas || !data.length) return;

  const total = data.reduce((s, d) => s + d.value, 0);
  document.getElementById('donut-total').textContent =
    total >= 1000 ? (total / 1000).toFixed(1) + 'k' : String(total);

  ChartRegistry['donut'] = new Chart(canvas, {
    type: 'doughnut',
    data: {
      labels: data.map(d => d.name),
      datasets: [{
        data: data.map(d => d.value),
        backgroundColor: data.map(d => d.color),
        borderWidth: 0,
        hoverOffset: 6,
      }],
    },
    options: {
      responsive: false,
      cutout: '62%',
      plugins: {
        legend: { display: false },
        tooltip: {
          ...baseTooltip(),
          callbacks: {
            label: ctx => ` ${ctx.label}: ${ctx.parsed.toLocaleString()} min · ${data[ctx.dataIndex].percentage}%`,
          },
        },
      },
    },
  });

  // Legend
  const legend = document.getElementById('donut-legend');
  legend.innerHTML = data.map(item => `
    <div class="donut-legend-item">
      <span class="legend-dot" style="background:${item.color}"></span>
      <div class="legend-info">
        <span class="legend-name" title="${item.name}">${item.name}</span>
        <span class="legend-pct">${item.percentage}%</span>
        <div class="legend-bar-track"><div class="legend-bar-fill" style="width:${item.percentage}%;background:${item.color}"></div></div>
      </div>
    </div>
  `).join('');
}

/* ─── Top Reasons ───────────────────────────────────────────────────────── */

const REASON_COLORS = ['#10b981','#34d399','#059669','#6ee7b7','#047857','#a7f3d0'];

function renderTopReasons(reasons) {
  const list = document.getElementById('top-reasons-list');
  const countEl = document.getElementById('reasons-count');
  const totalEl = document.getElementById('reasons-total');
  if (!list) return;

  if (!reasons.length) {
    list.innerHTML = '<p style="color:var(--text-muted);font-size:13px;text-align:center;padding:20px">No data</p>';
    return;
  }

  list.innerHTML = reasons.map((r, i) => {
    const color = REASON_COLORS[i % REASON_COLORS.length];
    return `
      <div class="reason-item">
        <div class="reason-header">
          <span class="reason-rank" style="background:${color}">${i + 1}</span>
          <span class="reason-name" title="${r.label}">${r.label}</span>
          <span class="reason-minutes">${r.minutes} min</span>
        </div>
        <div class="reason-bar-track">
          <div class="reason-bar-fill" style="width:${r.percentage}%;background:${color}"></div>
        </div>
      </div>
    `;
  }).join('');

  countEl.textContent = `${reasons.length} distinct reasons`;
  const totalMins = reasons.reduce((s, r) => s + r.minutes, 0);
  totalEl.textContent = `Total: ${totalMins.toLocaleString()} min`;
}

/* ─── Shift Compare ─────────────────────────────────────────────────────── */

function renderShiftCompare(data) {
  destroyChart('shift');
  const canvas = document.getElementById('chart-shift-compare');
  const badgesEl = document.getElementById('shift-badges');
  if (!canvas || !data.length) return;

  // Efficiency badges
  badgesEl.innerHTML = data.map(s => {
    const cls = s.efficiency >= 90 ? '#059669' : s.efficiency >= 75 ? '#d97706' : '#dc2626';
    return `<div class="shift-badge"><span style="color:var(--text-muted);font-size:12px">${s.shift}</span><span class="shift-badge-eff" style="color:${cls}">${s.efficiency}%</span></div>`;
  }).join('');

  ChartRegistry['shift'] = new Chart(canvas, {
    type: 'bar',
    data: {
      labels: data.map(d => d.shift),
      datasets: [
        {
          label: 'Plan',
          data: data.map(d => d.plan),
          backgroundColor: 'rgba(209,250,229,0.9)',
          borderColor: '#34d399',
          borderWidth: 1,
          borderRadius: 4,
          maxBarThickness: 40,
        },
        {
          label: 'Actual',
          data: data.map(d => d.actual),
          backgroundColor: 'rgba(16,185,129,0.80)',
          borderRadius: 4,
          maxBarThickness: 40,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: tickColor(), font: { size: 11 }, boxWidth: 10 } },
        tooltip: { ...baseTooltip() },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: tickColor(), font: { size: 11 } },
          border: { display: false },
        },
        y: {
          grid: { color: gridColor() },
          ticks: { color: tickColor(), font: { size: 11 } },
          border: { display: false },
        },
      },
    },
  });
}

/* ─── Sparklines ────────────────────────────────────────────────────────── */

function renderSparkline(canvasId, data, color) {
  destroyChart('spark_' + canvasId);
  const canvas = document.getElementById(canvasId);
  if (!canvas || !data || data.length < 2) return;

  ChartRegistry['spark_' + canvasId] = new Chart(canvas, {
    type: 'line',
    data: {
      labels: data.map(d => d.date),
      datasets: [{
        data: data.map(d => d.value),
        borderColor: color,
        borderWidth: 2,
        pointRadius: 0,
        tension: 0.4,
        fill: false,
      }],
    },
    options: {
      responsive: false,
      animation: false,
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      scales: { x: { display: false }, y: { display: false } },
    },
  });
}

/* ─── Heatmap (DOM-based) ───────────────────────────────────────────────── */

function formatHour(h) {
  if (h === 0) return '12am';
  if (h === 12) return '12pm';
  return h < 12 ? `${h}am` : `${h - 12}pm`;
}

function getLossColor(mins, max) {
  if (!mins || !max) return null;
  const ratio = mins / max;
  if (ratio >= 0.8) return '#059669';
  if (ratio >= 0.6) return '#10b981';
  if (ratio >= 0.4) return '#34d399';
  if (ratio >= 0.2) return '#6ee7b7';
  return '#a7f3d0';
}

function renderHeatmap(cells) {
  const container = document.getElementById('heatmap-container');
  if (!container) return;

  if (!cells.length) {
    container.innerHTML = '';
    return;
  }

  // Build lookup
  const map = {};
  let maxLoss = 0;
  for (const c of cells) {
    if (!map[c.date]) map[c.date] = {};
    map[c.date][c.hour] = (map[c.date][c.hour] || 0) + c.lossMinutes;
    if (map[c.date][c.hour] > maxLoss) maxLoss = map[c.date][c.hour];
  }

  const dates = Object.keys(map).sort();
  const allHours = Array.from({ length: 24 }, (_, i) => i);
  const activeHours = allHours.filter(h => dates.some(d => (map[d][h] || 0) > 0));

  let html = '<div class="heatmap-grid">';

  // Hour labels row
  html += '<div class="heatmap-hour-row">';
  for (const h of activeHours) {
    html += `<div class="heatmap-hour-label">${formatHour(h)}</div>`;
  }
  html += '</div>';

  // Date rows
  for (const date of dates) {
    const displayDate = cells.find(c => c.date === date)?.displayDate || date;
    html += `<div class="heatmap-row"><div class="heatmap-date-label">${displayDate}</div>`;
    for (const h of activeHours) {
      const loss = map[date][h] || 0;
      const color = getLossColor(loss, maxLoss);
      const bg = color || (isDark() ? '#1a2820' : '#f9fafb');
      const title = loss > 0 ? `${displayDate} ${formatHour(h)}: ${loss} min loss` : '';
      html += `<div class="heatmap-cell" style="background:${bg}" title="${title}"></div>`;
    }
    html += '</div>';
  }

  html += '</div>';
  container.innerHTML = html;
}

/* ─── Refresh all charts (theme change) ─────────────────────────────────── */

function refreshAllCharts(state) {
  if (!state) return;
  const { data, chartMode } = state;
  if (!data) return;

  // Update chart colors
  Chart.defaults.color = tickColor();

  renderDateChart(data.dateChart, chartMode);
  renderGauge(data.gaugeData.efficiency);
  renderAgencyDonut(data.agencyDonut);
  renderShiftCompare(data.shiftCompare);
  renderSparkline('spark-plan',   data.kpis.planSparkline,   '#10b981');
  renderSparkline('spark-actual', data.kpis.actualSparkline, '#059669');
  renderSparkline('spark-loss',   data.kpis.lossSparkline,   '#ef4444');
  renderHeatmap(data.heatmapCells);
}
