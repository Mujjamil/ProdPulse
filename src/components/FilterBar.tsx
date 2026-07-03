import { useMemo } from 'react';
import { Calendar, Filter, X, Download, RotateCcw } from 'lucide-react';
import { useDashboardStore } from '../store/dashboardStore';
import { getUniqueAgencies, getUniqueShifts, exportToCsv, filterLossEvents } from '../lib/aggregations';

export function FilterBar() {
  const { workbook, filters, setFilters, resetFilters } = useDashboardStore();

  const agencies = useMemo(() => {
    if (!workbook) return [];
    return getUniqueAgencies(workbook.lossEvents, workbook.shiftRows);
  }, [workbook]);

  const shifts = useMemo(() => {
    if (!workbook) return [];
    return getUniqueShifts(workbook.shiftRows);
  }, [workbook]);

  const filteredEvents = useMemo(() => {
    if (!workbook) return [];
    return filterLossEvents(workbook.lossEvents, filters);
  }, [workbook, filters]);

  const hasActiveFilters = filters.dateFrom || filters.dateTo || filters.agencies.length > 0 || filters.shifts.length > 0;

  const toggleAgency = (agency: string) => {
    const cur = filters.agencies;
    setFilters({
      agencies: cur.includes(agency)
        ? cur.filter(a => a !== agency)
        : [...cur, agency],
    });
  };

  const toggleShift = (shift: string) => {
    const cur = filters.shifts;
    setFilters({
      shifts: cur.includes(shift)
        ? cur.filter(s => s !== shift)
        : [...cur, shift],
    });
  };

  return (
    <div className="card px-4 py-3 flex flex-wrap items-center gap-3">
      <div className="flex items-center gap-2 text-sm font-medium text-gray-500 dark:text-gray-400">
        <Filter className="w-4 h-4" />
        Filters
      </div>

      <div className="h-4 w-px bg-gray-200 dark:bg-gray-700" />

      {/* Date range */}
      <div className="flex items-center gap-2">
        <Calendar className="w-4 h-4 text-gray-400" />
        <input
          type="date"
          id="filter-date-from"
          value={filters.dateFrom}
          onChange={e => setFilters({ dateFrom: e.target.value })}
          className="text-sm border border-gray-200 dark:border-gray-700 rounded-lg px-2.5 py-1 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-emerald-400"
        />
        <span className="text-gray-400 text-sm">to</span>
        <input
          type="date"
          id="filter-date-to"
          value={filters.dateTo}
          onChange={e => setFilters({ dateTo: e.target.value })}
          className="text-sm border border-gray-200 dark:border-gray-700 rounded-lg px-2.5 py-1 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-emerald-400"
        />
      </div>

      <div className="h-4 w-px bg-gray-200 dark:bg-gray-700" />

      {/* Agency filter */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs text-gray-400 font-medium">Agency:</span>
        {agencies.slice(0, 8).map(agency => (
          <button
            key={agency}
            id={`filter-agency-${agency.replace(/\s+/g, '-').toLowerCase()}`}
            onClick={() => toggleAgency(agency)}
            className={`
              text-xs px-2.5 py-1 rounded-full border font-medium transition-all
              ${filters.agencies.includes(agency)
                ? 'bg-emerald-500 border-emerald-500 text-white'
                : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-emerald-300'
              }
            `}
          >
            {agency}
          </button>
        ))}
      </div>

      {shifts.length > 1 && (
        <>
          <div className="h-4 w-px bg-gray-200 dark:bg-gray-700" />
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-gray-400 font-medium">Shift:</span>
            {shifts.map(shift => (
              <button
                key={shift}
                id={`filter-shift-${shift.replace(/\s+/g, '-').toLowerCase()}`}
                onClick={() => toggleShift(shift)}
                className={`
                  text-xs px-2.5 py-1 rounded-full border font-medium transition-all
                  ${filters.shifts.includes(shift)
                    ? 'bg-emerald-500 border-emerald-500 text-white'
                    : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-emerald-300'
                  }
                `}
              >
                {shift}
              </button>
            ))}
          </div>
        </>
      )}

      {/* Spacer */}
      <div className="flex-1" />

      {/* Actions */}
      <div className="flex items-center gap-2">
        {hasActiveFilters && (
          <button
            id="btn-reset-filters"
            onClick={resetFilters}
            className="btn-ghost text-xs gap-1"
          >
            <X className="w-3.5 h-3.5" />
            Reset
          </button>
        )}
        <button
          id="btn-export-csv"
          onClick={() => exportToCsv(filteredEvents, `loss-events-${new Date().toISOString().slice(0,10)}.csv`)}
          className="btn-secondary text-xs"
          disabled={filteredEvents.length === 0}
        >
          <Download className="w-3.5 h-3.5" />
          Export CSV ({filteredEvents.length})
        </button>
      </div>
    </div>
  );
}
