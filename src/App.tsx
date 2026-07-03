import { useMemo } from 'react';
import {
  FileSpreadsheet, Sun, Moon, AlertTriangle,
  Target, Clock, AlertCircle, Building2,
} from 'lucide-react';
import { useDashboardStore } from './store/dashboardStore';
import { UploadZone, ReuploadButton, ErrorBanner } from './components/UploadZone';
import { KpiCard } from './components/KpiCard';
import { FilterBar } from './components/FilterBar';
import { LossTable } from './components/LossTable';
import { LossByDateChart } from './components/charts/LossByDateChart';
import { ShiftGaugeChart } from './components/charts/ShiftGaugeChart';
import { TopReasonsPanel } from './components/charts/TopReasonsPanel';
import { AgencyDonutChart } from './components/charts/AgencyDonutChart';
import { ShiftCompareChart } from './components/charts/ShiftCompareChart';
import { HourlyHeatmap } from './components/charts/HourlyHeatmap';
import {
  filterShiftRows,
  filterLossEvents,
  computeKpis,
  computeDateChart,
  computeAgencyDonut,
  computeGauge,
  computeTopReasons,
  computeShiftCompare,
  computeHeatmap,
  getDateRange,
  formatDisplayDate,
} from './lib/aggregations';

// ─── Skeleton loader ───────────────────────────────────────────────────────

function SkeletonCard() {
  return (
    <div className="kpi-card">
      <div className="skeleton h-3 w-24" />
      <div className="skeleton h-10 w-32" />
      <div className="skeleton h-3 w-16" />
    </div>
  );
}

function SkeletonChart({ height = 280 }: { height?: number }) {
  return (
    <div className="chart-container">
      <div className="skeleton h-4 w-36 mb-4" />
      <div className="skeleton w-full" style={{ height }} />
    </div>
  );
}

// ─── Dashboard ─────────────────────────────────────────────────────────────

function Dashboard() {
  const { workbook, filters, darkMode, toggleDarkMode, chartMode, setChartMode } = useDashboardStore();

  const wb = workbook!;

  // Apply filters
  const filteredShiftRows = useMemo(
    () => filterShiftRows(wb.shiftRows, filters),
    [wb.shiftRows, filters]
  );
  const filteredLossEvents = useMemo(
    () => filterLossEvents(wb.lossEvents, filters),
    [wb.lossEvents, filters]
  );

  // Compute all analytics
  const kpis = useMemo(
    () => computeKpis(filteredShiftRows, filteredLossEvents, wb.agencyPivot),
    [filteredShiftRows, filteredLossEvents, wb.agencyPivot]
  );
  const dateChart = useMemo(
    () => computeDateChart(filteredShiftRows, filteredLossEvents),
    [filteredShiftRows, filteredLossEvents]
  );
  const gaugeData = useMemo(
    () => computeGauge(filteredShiftRows, filteredLossEvents),
    [filteredShiftRows, filteredLossEvents]
  );
  const agencyDonut = useMemo(
    () => computeAgencyDonut(wb.agencyPivot),
    [wb.agencyPivot]
  );
  const topReasons = useMemo(
    () => computeTopReasons(wb.reasonPivot),
    [wb.reasonPivot]
  );
  const shiftCompare = useMemo(
    () => computeShiftCompare(filteredShiftRows),
    [filteredShiftRows]
  );
  const heatmapCells = useMemo(
    () => computeHeatmap(filteredShiftRows),
    [filteredShiftRows]
  );

  const dateRange = useMemo(
    () => getDateRange(filteredShiftRows, filteredLossEvents),
    [filteredShiftRows, filteredLossEvents]
  );

  return (
    <div className="min-h-screen bg-[var(--color-bg)]">
      {/* ── Top Bar ─────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 bg-white/90 dark:bg-[#1a2820]/90 backdrop-blur-md border-b border-gray-100 dark:border-[#2d3d35]">
        <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-4">
          {/* Logo */}
          <div className="flex items-center gap-2.5 flex-shrink-0">
            <div className="w-8 h-8 rounded-xl bg-emerald-500 flex items-center justify-center shadow-sm">
              <FileSpreadsheet className="w-4.5 h-4.5 text-white" style={{ width: 18, height: 18 }} />
            </div>
            <span className="font-bold text-gray-900 dark:text-white text-lg tracking-tight">ProdPulse</span>
          </div>

          {/* File info */}
          <div className="flex-1 min-w-0 px-4 hidden sm:block">
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300 truncate">
              {wb.fileName}
            </p>
            {dateRange.min && (
              <p className="text-xs text-gray-400 dark:text-gray-500">
                {formatDisplayDate(dateRange.min)} – {formatDisplayDate(dateRange.max)}
                {' · '}{wb.shiftRows.length} shift rows · {wb.lossEvents.length} events
              </p>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 ml-auto">
            <ReuploadButton />
            <button
              id="toggle-dark-mode"
              onClick={toggleDarkMode}
              className="btn-ghost p-2"
              title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {darkMode ? <Sun className="w-4.5 h-4.5" style={{ width: 18, height: 18 }} /> : <Moon className="w-4.5 h-4.5" style={{ width: 18, height: 18 }} />}
            </button>
          </div>
        </div>
      </header>

      {/* ── Main Content ─────────────────────────────────────────── */}
      <main className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-6 space-y-5">

        {/* Warnings */}
        {wb.warnings.length > 0 && (
          <div className="space-y-2">
            {wb.warnings.map((w, i) => (
              <div key={i} className="flex items-start gap-2 p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl text-sm text-amber-700 dark:text-amber-300">
                <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                {w}
              </div>
            ))}
          </div>
        )}

        {/* Filters */}
        <FilterBar />

        {/* ── Row 1: KPI Cards ─────────────────────────────────── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            id="kpi-planned-units"
            title="Total Planned Units"
            value={kpis.totalPlan.toLocaleString()}
            sub={`${kpis.totalActual.toLocaleString()} actual · ${kpis.achievementPct}% achieved`}
            trend={kpis.achievementPct >= 100 ? kpis.achievementPct - 100 : kpis.achievementPct - 100}
            trendLabel="vs plan"
            icon={<Target className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
            sparklineData={kpis.planSparkline}
            sparklineColor="#10b981"
            animDelay={0}
          />
          <KpiCard
            id="kpi-actual-units"
            title="Actual Output"
            value={kpis.totalActual.toLocaleString()}
            sub={`${kpis.achievementPct}% plan achievement`}
            icon={<AlertCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
            sparklineData={kpis.actualSparkline}
            sparklineColor="#059669"
            animDelay={100}
          />
          <KpiCard
            id="kpi-loss-minutes"
            title="Total Loss Minutes"
            value={kpis.totalLossMinutes.toLocaleString()}
            sub={`${kpis.totalLossEvents} loss events recorded`}
            icon={<Clock className="w-4 h-4 text-red-500" />}
            iconBg="bg-red-50 dark:bg-red-900/30"
            sparklineData={kpis.lossSparkline}
            sparklineColor="#ef4444"
            animDelay={200}
          />
          <KpiCard
            id="kpi-top-agency"
            title="Top Loss Agency"
            value={kpis.topAgency}
            sub={`${kpis.topAgencyShare}% of total downtime`}
            icon={<Building2 className="w-4 h-4 text-amber-600" />}
            iconBg="bg-amber-50 dark:bg-amber-900/30"
            animDelay={300}
          />
        </div>

        {/* ── Row 2: Main Charts ────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-1">
            <LossByDateChart
              data={dateChart}
              mode={chartMode}
              onModeChange={setChartMode}
            />
          </div>
          <div className="lg:col-span-1">
            <ShiftGaugeChart data={gaugeData} />
          </div>
          <div className="lg:col-span-1">
            <TopReasonsPanel reasons={topReasons} />
          </div>
        </div>

        {/* ── Row 3: Table + Donut ─────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <LossTable events={filteredLossEvents} />
          </div>
          <div className="lg:col-span-1">
            <AgencyDonutChart data={agencyDonut} />
          </div>
        </div>

        {/* ── Row 4: Shift Compare + Heatmap ───────────────────── */}
        {(shiftCompare.length > 0 || heatmapCells.length > 0) && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {shiftCompare.length > 0 && (
              <ShiftCompareChart data={shiftCompare} />
            )}
            {heatmapCells.length > 0 && (
              <HourlyHeatmap cells={heatmapCells} />
            )}
          </div>
        )}

        {/* Footer */}
        <footer className="text-center text-xs text-gray-400 dark:text-gray-600 py-4">
          ProdPulse — Shift Loss Analytics · All processing client-side · No data leaves your browser
        </footer>
      </main>
    </div>
  );
}

// ─── App shell ─────────────────────────────────────────────────────────────

export default function App() {
  const { workbook, isLoading, error } = useDashboardStore();

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--color-bg)]">
        <div className="w-full max-w-md space-y-4">
          <ErrorBanner message={error} />
          <UploadZone />
        </div>
      </div>
    );
  }

  if (!workbook && !isLoading) {
    return <UploadZone />;
  }

  if (isLoading && !workbook) {
    return (
      <div className="min-h-screen bg-[var(--color-bg)] p-6">
        <div className="max-w-screen-2xl mx-auto space-y-5">
          <div className="h-16 skeleton rounded-xl" />
          <div className="skeleton h-12 rounded-xl" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[0,1,2,3].map(i => <SkeletonCard key={i} />)}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <SkeletonChart height={280} />
            <SkeletonChart height={280} />
            <SkeletonChart height={280} />
          </div>
        </div>
      </div>
    );
  }

  return <Dashboard />;
}
