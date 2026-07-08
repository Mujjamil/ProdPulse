import { useCallback, useRef, useState, useMemo } from 'react';
import {
  FileSpreadsheet, Sun, Moon, AlertTriangle,
  Target, Clock, AlertCircle, Building2,
  Upload, RefreshCw, X, UploadCloud,
} from 'lucide-react';
import { useDashboardStore } from './store/dashboardStore';
import { parseWorkbook } from './lib/excelParser';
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

// ─── Empty state overlay for chart cards ─────────────────────────────────────

function EmptyChart({ height = 240, label }: { height?: number; label: string }) {
  return (
    <div className="chart-container">
      <p className="section-title mb-4">{label}</p>
      <div
        className="flex items-center justify-center rounded-xl bg-gray-50 dark:bg-[#1f2d25] border border-dashed border-gray-200 dark:border-[#2d3d35] text-gray-300 dark:text-gray-600 text-xs"
        style={{ height }}
      >
        Upload a file to view
      </div>
    </div>
  );
}

// ─── App ─────────────────────────────────────────────────────────────────────

export default function App() {
  const [isDragOver, setIsDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const reuploadRef = useRef<HTMLInputElement>(null);

  const {
    workbook, isLoading, loadingProgress, error,
    darkMode, toggleDarkMode,
    filters, chartMode, setChartMode,
    setWorkbook, setLoading, setError, clearWorkbook,
  } = useDashboardStore();

  const hasData = !!workbook;

  // ── File processing ───────────────────────────────────────────────────────
  const processFile = useCallback(async (file: File) => {
    if (!file.name.match(/\.(xlsx|xls|xlsm|xlsb)$/i)) {
      setError('Please upload a valid Excel file (.xlsx, .xls, .xlsm)');
      return;
    }
    setLoading(true, 'Reading workbook...');
    try {
      await new Promise(r => setTimeout(r, 50));
      setLoading(true, 'Classifying sheets...');
      const wb = await parseWorkbook(file);
      setLoading(true, 'Computing analytics...');
      await new Promise(r => setTimeout(r, 50));
      setWorkbook(wb);
    } catch (err) {
      setError(`Failed to parse: ${err instanceof Error ? err.message : String(err)}`);
    }
  }, [setWorkbook, setLoading, setError]);

  const reprocessFile = useCallback(async (file: File) => {
    setLoading(true, 'Re-parsing workbook...');
    try {
      const wb = await parseWorkbook(file);
      setWorkbook(wb);
    } catch (err) {
      setError(`Failed to parse: ${err instanceof Error ? err.message : String(err)}`);
    }
  }, [setWorkbook, setLoading, setError]);

  // ── Analytics ─────────────────────────────────────────────────────────────
  const filteredShiftRows = useMemo(
    () => workbook ? filterShiftRows(workbook.shiftRows, filters) : [],
    [workbook, filters]
  );
  const filteredLossEvents = useMemo(
    () => workbook ? filterLossEvents(workbook.lossEvents, filters) : [],
    [workbook, filters]
  );
  const kpis = useMemo(
    () => workbook ? computeKpis(filteredShiftRows, filteredLossEvents, workbook.agencyPivot) : null,
    [workbook, filteredShiftRows, filteredLossEvents]
  );
  const dateChart = useMemo(
    () => workbook ? computeDateChart(filteredShiftRows, filteredLossEvents) : [],
    [workbook, filteredShiftRows, filteredLossEvents]
  );
  const gaugeData = useMemo(
    () => workbook ? computeGauge(filteredShiftRows, filteredLossEvents) : null,
    [workbook, filteredShiftRows, filteredLossEvents]
  );
  const agencyDonut = useMemo(
    () => workbook ? computeAgencyDonut(workbook.agencyPivot) : [],
    [workbook]
  );
  const topReasons = useMemo(
    () => workbook ? computeTopReasons(workbook.reasonPivot) : [],
    [workbook]
  );
  const shiftCompare = useMemo(
    () => workbook ? computeShiftCompare(filteredShiftRows) : [],
    [workbook, filteredShiftRows]
  );
  const heatmapCells = useMemo(
    () => workbook ? computeHeatmap(filteredShiftRows) : [],
    [workbook, filteredShiftRows]
  );
  const dateRange = useMemo(
    () => workbook ? getDateRange(workbook.shiftRows, workbook.lossEvents) : null,
    [workbook]
  );

  return (
    <div
      className="min-h-screen bg-[var(--color-bg)]"
      onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setIsDragOver(false); }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        const file = e.dataTransfer.files[0];
        if (file) (hasData ? reprocessFile : processFile)(file);
      }}
    >
      {/* ── Header ────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 bg-white/90 dark:bg-[#1a2820]/90 backdrop-blur-md border-b border-gray-100 dark:border-[#2d3d35]">
        <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-4">

          {/* Logo */}
          <div className="flex items-center gap-2.5 flex-shrink-0">
            <div className="w-8 h-8 rounded-xl bg-emerald-500 flex items-center justify-center shadow-sm">
              <FileSpreadsheet style={{ width: 18, height: 18 }} className="text-white" />
            </div>
            <span className="font-bold text-gray-900 dark:text-white text-lg tracking-tight">ProdPulse</span>
          </div>

          {/* File info / tagline */}
          <div className="flex-1 min-w-0 px-4 hidden sm:block">
            {hasData && workbook ? (
              <>
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300 truncate">{workbook.fileName}</p>
                {dateRange?.min && (
                  <p className="text-xs text-gray-400 dark:text-gray-500">
                    {formatDisplayDate(dateRange.min)} – {formatDisplayDate(dateRange.max)}
                    {' · '}{workbook.shiftRows.length} shift rows · {workbook.lossEvents.length} events
                  </p>
                )}
              </>
            ) : (
              <p className="text-sm text-gray-400 dark:text-gray-500">Shift Loss Analytics Dashboard</p>
            )}
          </div>

          {/* Upload input (hidden) */}
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls,.xlsm,.xlsb"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) processFile(f); }}
            className="hidden"
            id="file-upload"
          />
          <input
            ref={reuploadRef}
            type="file"
            accept=".xlsx,.xls,.xlsm,.xlsb"
            className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) reprocessFile(f); }}
          />

          {/* Actions */}
          <div className="flex items-center gap-2 ml-auto">
            {hasData ? (
              <button
                onClick={() => { clearWorkbook(); setTimeout(() => reuploadRef.current?.click(), 100); }}
                className="btn-secondary"
              >
                <RefreshCw className="w-4 h-4" />
                Re-upload
              </button>
            ) : (
              <button
                onClick={() => inputRef.current?.click()}
                className="btn-primary"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                    {loadingProgress || 'Loading…'}
                  </>
                ) : (
                  <>
                    <UploadCloud className="w-4 h-4" />
                    Upload workbook
                  </>
                )}
              </button>
            )}
            <button
              id="toggle-dark-mode"
              onClick={toggleDarkMode}
              className="btn-ghost p-2"
              title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {darkMode
                ? <Sun style={{ width: 18, height: 18 }} className="text-gray-500 dark:text-gray-400" />
                : <Moon style={{ width: 18, height: 18 }} className="text-gray-500 dark:text-gray-400" />}
            </button>
          </div>
        </div>
      </header>

      {/* ── Dashboard — always the same layout ──────────────────── */}
      <main className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-6 space-y-5">

        {/* Drag overlay hint */}
        {isDragOver && (
          <div className="fixed inset-0 z-50 bg-emerald-500/10 border-4 border-emerald-400 border-dashed rounded-none pointer-events-none flex items-center justify-center">
            <div className="bg-white dark:bg-[#1a2820] rounded-2xl px-8 py-6 shadow-xl flex items-center gap-4">
              <UploadCloud className="w-8 h-8 text-emerald-500" />
              <p className="text-lg font-semibold text-gray-800 dark:text-white">Drop to upload</p>
            </div>
          </div>
        )}

        {/* Error / warnings */}
        {error && (
          <div className="flex items-start gap-3 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-sm font-medium text-red-700 dark:text-red-300 flex-1">{error}</p>
            <button onClick={() => setError(null)} className="text-red-400 hover:text-red-600"><X className="w-4 h-4" /></button>
          </div>
        )}
        {hasData && workbook && workbook.warnings.length > 0 && (
          <div className="space-y-2">
            {workbook.warnings.map((w, i) => (
              <div key={i} className="flex items-start gap-2 p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl text-sm text-amber-700 dark:text-amber-300">
                <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />{w}
              </div>
            ))}
          </div>
        )}

        {/* Filter bar — always shown, handles no-data internally */}
        <FilterBar />

        {/* ── Row 1: KPI Cards ────────────── always 4 cards ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {hasData && kpis ? (
            <>
              <KpiCard id="kpi-planned-units" title="Total Planned Units"
                value={kpis.totalPlan.toLocaleString()}
                sub={`${kpis.totalActual.toLocaleString()} actual · ${kpis.achievementPct}% achieved`}
                trend={kpis.achievementPct - 100} trendLabel="vs plan"
                icon={<Target className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
                sparklineData={kpis.planSparkline} sparklineColor="#10b981" animDelay={0} />
              <KpiCard id="kpi-actual-units" title="Actual Output"
                value={kpis.totalActual.toLocaleString()}
                sub={`${kpis.achievementPct}% plan achievement`}
                icon={<AlertCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
                sparklineData={kpis.actualSparkline} sparklineColor="#059669" animDelay={100} />
              <KpiCard id="kpi-loss-minutes" title="Total Loss Minutes"
                value={kpis.totalLossMinutes.toLocaleString()}
                sub={`${kpis.totalLossEvents} loss events recorded`}
                icon={<Clock className="w-4 h-4 text-red-500" />}
                iconBg="bg-red-50 dark:bg-red-900/30"
                sparklineData={kpis.lossSparkline} sparklineColor="#ef4444" animDelay={200} />
              <KpiCard id="kpi-top-agency" title="Top Loss Agency"
                value={kpis.topAgency}
                sub={`${kpis.topAgencyShare}% of total downtime`}
                icon={<Building2 className="w-4 h-4 text-amber-600" />}
                iconBg="bg-amber-50 dark:bg-amber-900/30" animDelay={300} />
            </>
          ) : (
            /* Empty KPI cards — same size, same positions */
            ['Total Planned Units', 'Actual Output', 'Total Loss Minutes', 'Top Loss Agency'].map(label => (
              <div key={label} className="kpi-card">
                <p className="metric-label">{label}</p>
                <p className="metric-value text-gray-300 dark:text-gray-600">—</p>
                <p className="metric-sub text-gray-300 dark:text-gray-700 text-xs">No data</p>
              </div>
            ))
          )}
        </div>

        {/* ── Row 2: Charts ────────────────── always 3 cards ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {hasData && gaugeData ? (
            <>
              <LossByDateChart data={dateChart} mode={chartMode} onModeChange={setChartMode} />
              <ShiftGaugeChart data={gaugeData} />
              <TopReasonsPanel reasons={topReasons} />
            </>
          ) : (
            <>
              <EmptyChart label="Loss Minutes by Date" height={240} />
              <EmptyChart label="Shift Efficiency" height={240} />
              <EmptyChart label="Top Loss Reasons" height={240} />
            </>
          )}
        </div>

        {/* ── Row 3: Table + Donut ─────────── always 2 cards ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            {hasData ? (
              <LossTable events={filteredLossEvents} />
            ) : (
              <EmptyChart label="Loss Events Table" height={220} />
            )}
          </div>
          <div>
            {hasData ? (
              <AgencyDonutChart data={agencyDonut} />
            ) : (
              <EmptyChart label="Agency Breakdown" height={220} />
            )}
          </div>
        </div>

        {/* ── Row 4: Shift Compare + Heatmap — only with data ── */}
        {hasData && (shiftCompare.length > 0 || heatmapCells.length > 0) && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {shiftCompare.length > 0 && <ShiftCompareChart data={shiftCompare} />}
            {heatmapCells.length > 0 && <HourlyHeatmap cells={heatmapCells} />}
          </div>
        )}

        <footer className="text-center text-xs text-gray-400 dark:text-gray-600 py-4">
          ProdPulse — Shift Loss Analytics · All processing client-side · No data leaves your browser
        </footer>
      </main>
    </div>
  );
}
