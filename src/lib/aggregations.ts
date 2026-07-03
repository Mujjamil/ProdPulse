import type { ShiftRow, LossEvent, PivotRow } from './excelParser';

export interface FilterState {
  dateFrom: string;
  dateTo: string;
  agencies: string[];
  shifts: string[];
}

// ─── Filter helpers ────────────────────────────────────────────────────────

export function filterShiftRows(rows: ShiftRow[], filters: FilterState): ShiftRow[] {
  return rows.filter(r => {
    if (filters.dateFrom && r.date < filters.dateFrom) return false;
    if (filters.dateTo && r.date > filters.dateTo) return false;
    if (filters.agencies.length > 0 && !filters.agencies.includes(r.agency)) return false;
    if (filters.shifts.length > 0 && !filters.shifts.some(s => r.shift.includes(s))) return false;
    return true;
  });
}

export function filterLossEvents(events: LossEvent[], filters: FilterState): LossEvent[] {
  return events.filter(e => {
    if (filters.dateFrom && e.date < filters.dateFrom) return false;
    if (filters.dateTo && e.date > filters.dateTo) return false;
    if (filters.agencies.length > 0 && !filters.agencies.includes(e.agency)) return false;
    return true;
  });
}

// ─── KPI aggregations ──────────────────────────────────────────────────────

export interface KpiData {
  totalPlan: number;
  totalActual: number;
  achievementPct: number;
  totalLossMinutes: number;
  totalLossEvents: number;
  topAgency: string;
  topAgencyShare: number;
  planSparkline: { date: string; value: number }[];
  actualSparkline: { date: string; value: number }[];
  lossSparkline: { date: string; value: number }[];
}

export function computeKpis(
  shiftRows: ShiftRow[],
  lossEvents: LossEvent[],
  agencyPivot: PivotRow[]
): KpiData {
  const totalPlan = shiftRows.reduce((s, r) => s + r.plan, 0);
  const totalActual = shiftRows.reduce((s, r) => s + r.actual, 0);
  const achievementPct = totalPlan > 0 ? Math.round((totalActual / totalPlan) * 100) : 0;
  const totalLossMinutes = lossEvents.reduce((s, e) => s + e.timeMinutes, 0);
  const totalLossEvents = lossEvents.length;

  // Top agency
  const sortedAgencies = [...agencyPivot].sort((a, b) => b.minutes - a.minutes);
  const topAgency = sortedAgencies[0]?.label ?? 'N/A';
  const totalAgencyMins = sortedAgencies.reduce((s, a) => s + a.minutes, 0);
  const topAgencyShare = totalAgencyMins > 0
    ? Math.round((sortedAgencies[0]?.minutes ?? 0) / totalAgencyMins * 100)
    : 0;

  // Per-date sparklines
  const byDate = new Map<string, { plan: number; actual: number; loss: number }>();
  for (const r of shiftRows) {
    const cur = byDate.get(r.date) ?? { plan: 0, actual: 0, loss: 0 };
    cur.plan += r.plan;
    cur.actual += r.actual;
    cur.loss += r.lossMinutes;
    byDate.set(r.date, cur);
  }
  // Supplement loss sparkline from lossEvents
  for (const e of lossEvents) {
    const cur = byDate.get(e.date) ?? { plan: 0, actual: 0, loss: 0 };
    cur.loss = Math.max(cur.loss, e.timeMinutes); // use max to avoid double counting
    byDate.set(e.date, cur);
  }

  const sortedDates = Array.from(byDate.keys()).sort();
  const planSparkline = sortedDates.map(d => ({ date: d, value: byDate.get(d)!.plan }));
  const actualSparkline = sortedDates.map(d => ({ date: d, value: byDate.get(d)!.actual }));
  const lossSparkline = sortedDates.map(d => ({ date: d, value: byDate.get(d)!.loss }));

  return {
    totalPlan,
    totalActual,
    achievementPct,
    totalLossMinutes,
    totalLossEvents,
    topAgency,
    topAgencyShare,
    planSparkline,
    actualSparkline,
    lossSparkline,
  };
}

// ─── Loss by date chart ────────────────────────────────────────────────────

export interface DateChartPoint {
  date: string;
  displayDate: string;
  lossMinutes: number;
  plan: number;
  actual: number;
}

export function computeDateChart(shiftRows: ShiftRow[], lossEvents: LossEvent[]): DateChartPoint[] {
  const byDate = new Map<string, { plan: number; actual: number; loss: number }>();

  for (const r of shiftRows) {
    const cur = byDate.get(r.date) ?? { plan: 0, actual: 0, loss: 0 };
    cur.plan += r.plan;
    cur.actual += r.actual;
    byDate.set(r.date, cur);
  }

  for (const e of lossEvents) {
    const cur = byDate.get(e.date) ?? { plan: 0, actual: 0, loss: 0 };
    cur.loss += e.timeMinutes;
    byDate.set(e.date, cur);
  }

  return Array.from(byDate.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, v]) => ({
      date,
      displayDate: formatDisplayDate(date),
      lossMinutes: v.loss,
      plan: v.plan,
      actual: v.actual,
    }));
}

// ─── Agency donut data ─────────────────────────────────────────────────────

export interface DonutSlice {
  name: string;
  value: number;
  percentage: number;
  color: string;
}

const AGENCY_COLORS = [
  '#10b981', '#34d399', '#6ee7b7', '#059669', '#047857',
  '#0d9488', '#14b8a6', '#2dd4bf', '#f59e0b', '#ef4444',
  '#8b5cf6', '#ec4899', '#3b82f6', '#f97316',
];

export function computeAgencyDonut(agencyPivot: PivotRow[]): DonutSlice[] {
  const total = agencyPivot.reduce((s, a) => s + a.minutes, 0);
  return agencyPivot.map((a, i) => ({
    name: a.label,
    value: a.minutes,
    percentage: total > 0 ? Math.round((a.minutes / total) * 100) : 0,
    color: AGENCY_COLORS[i % AGENCY_COLORS.length],
  }));
}

// ─── Shift efficiency gauge ────────────────────────────────────────────────

export interface GaugeData {
  efficiency: number;      // 0-100
  onTargetMinutes: number;
  lossMinutes: number;
  totalPlan: number;
  totalActual: number;
}

export function computeGauge(shiftRows: ShiftRow[], lossEvents: LossEvent[]): GaugeData {
  const totalPlan = shiftRows.reduce((s, r) => s + r.plan, 0);
  const totalActual = shiftRows.reduce((s, r) => s + r.actual, 0);
  const efficiency = totalPlan > 0 ? Math.round((totalActual / totalPlan) * 100) : 0;
  const totalLossMinutes = lossEvents.reduce((s, e) => s + e.timeMinutes, 0);
  // Total shift time in minutes (assuming each slot is ~60 min × number of shifts)
  const totalShiftMinutes = shiftRows.length * 60;
  const onTargetMinutes = Math.max(0, totalShiftMinutes - totalLossMinutes);

  return {
    efficiency,
    onTargetMinutes,
    lossMinutes: totalLossMinutes,
    totalPlan,
    totalActual,
  };
}

// ─── Top reasons ───────────────────────────────────────────────────────────

export interface ReasonRow {
  label: string;
  minutes: number;
  percentage: number;
}

export function computeTopReasons(reasonPivot: PivotRow[], limit = 15): ReasonRow[] {
  const sorted = [...reasonPivot].sort((a, b) => b.minutes - a.minutes).slice(0, limit);
  const max = sorted[0]?.minutes ?? 1;
  return sorted.map(r => ({
    label: r.label,
    minutes: r.minutes,
    percentage: Math.round((r.minutes / max) * 100),
  }));
}

// ─── Shift comparison ─────────────────────────────────────────────────────

export interface ShiftComparePoint {
  shift: string;
  plan: number;
  actual: number;
  lossMinutes: number;
  efficiency: number;
}

export function computeShiftCompare(shiftRows: ShiftRow[]): ShiftComparePoint[] {
  const byShift = new Map<string, { plan: number; actual: number; loss: number }>();
  for (const r of shiftRows) {
    const key = r.shift.trim() || 'Unknown';
    const cur = byShift.get(key) ?? { plan: 0, actual: 0, loss: 0 };
    cur.plan += r.plan;
    cur.actual += r.actual;
    cur.loss += r.lossMinutes;
    byShift.set(key, cur);
  }
  return Array.from(byShift.entries()).map(([shift, v]) => ({
    shift,
    plan: v.plan,
    actual: v.actual,
    lossMinutes: v.loss,
    efficiency: v.plan > 0 ? Math.round((v.actual / v.plan) * 100) : 0,
  }));
}

// ─── Hourly heatmap ────────────────────────────────────────────────────────

export interface HeatmapCell {
  hour: number;
  date: string;
  displayDate: string;
  lossMinutes: number;
}

export function computeHeatmap(shiftRows: ShiftRow[]): HeatmapCell[] {
  const cells: HeatmapCell[] = [];
  for (const r of shiftRows) {
    if (!r.lossMinutes) continue;
    // Extract hour from timeSlot
    const hourMatch = r.timeSlot.match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?/i);
    if (!hourMatch) continue;
    let hour = parseInt(hourMatch[1]);
    const ampm = hourMatch[3]?.toUpperCase();
    if (ampm === 'PM' && hour < 12) hour += 12;
    if (ampm === 'AM' && hour === 12) hour = 0;

    cells.push({
      hour,
      date: r.date,
      displayDate: formatDisplayDate(r.date),
      lossMinutes: r.lossMinutes,
    });
  }
  return cells;
}

// ─── Utilities ─────────────────────────────────────────────────────────────

export function formatDisplayDate(iso: string): string {
  if (!iso) return '';
  try {
    const d = new Date(iso + 'T00:00:00');
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
  } catch {
    return iso;
  }
}

export function getDateRange(shiftRows: ShiftRow[], lossEvents: LossEvent[]) {
  const dates = [
    ...shiftRows.map(r => r.date),
    ...lossEvents.map(e => e.date),
  ].filter(Boolean).sort();
  return {
    min: dates[0] ?? '',
    max: dates[dates.length - 1] ?? '',
  };
}

export function getUniqueAgencies(lossEvents: LossEvent[], shiftRows: ShiftRow[]): string[] {
  const set = new Set<string>();
  lossEvents.forEach(e => e.agency && e.agency !== 'Unclassified' && set.add(e.agency));
  shiftRows.forEach(r => r.agency && r.agency !== 'Unclassified' && set.add(r.agency));
  return Array.from(set).sort();
}

export function getUniqueShifts(shiftRows: ShiftRow[]): string[] {
  const set = new Set<string>();
  shiftRows.forEach(r => r.shift && set.add(r.shift.trim()));
  return Array.from(set).sort();
}

export function exportToCsv(events: LossEvent[], filename = 'loss-events.csv') {
  const headers = ['Sl No', 'Date', 'Time (Min)', 'Reason', 'Agency'];
  const rows = events.map(e => [
    e.slNo,
    e.date,
    e.timeMinutes,
    `"${e.reason.replace(/"/g, '""')}"`,
    `"${e.agency.replace(/"/g, '""')}"`,
  ]);
  const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
