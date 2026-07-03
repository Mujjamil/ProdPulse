import { useState, useMemo } from 'react';
import { Search, ChevronLeft, ChevronRight } from 'lucide-react';
import type { LossEvent } from '../lib/excelParser';
import { formatDisplayDate } from '../lib/aggregations';

const AGENCY_COLORS: Record<string, string> = {
  'SCM': 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  'Absenteesm': 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300',
  'Maintenance': 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300',
  'Administration': 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
  'PPC': 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300',
  'Store': 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  'Stores': 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  'Process': 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
  'New model': 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300',
  'Aggregate': 'bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300',
  'Unclassified': 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400',
};

function getAgencyColor(agency: string): string {
  return AGENCY_COLORS[agency] ?? 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400';
}

interface LossTableProps {
  events: LossEvent[];
}

const PAGE_SIZE = 10;

export function LossTable({ events }: LossTableProps) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [sortKey, setSortKey] = useState<keyof LossEvent>('date');
  const [sortAsc, setSortAsc] = useState(true);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return events.filter(e =>
      !q ||
      e.reason.toLowerCase().includes(q) ||
      e.agency.toLowerCase().includes(q) ||
      e.date.includes(q) ||
      String(e.timeMinutes).includes(q)
    );
  }, [events, search]);

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortAsc ? av - bv : bv - av;
      }
      return sortAsc
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });
  }, [filtered, sortKey, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const pageData = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleSort = (key: keyof LossEvent) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else { setSortKey(key); setSortAsc(true); }
    setPage(1);
  };

  const SortIcon = ({ col }: { col: keyof LossEvent }) => (
    <span className="ml-1 text-gray-300 dark:text-gray-600">
      {sortKey === col ? (sortAsc ? '↑' : '↓') : '↕'}
    </span>
  );

  return (
    <div className="chart-container animate-delay-300 flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="section-title">Loss Event Log</h2>
          <p className="text-xs text-gray-400 mt-0.5">{filtered.length} of {events.length} events</p>
        </div>
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            id="table-search"
            type="text"
            placeholder="Search reason, agency, date…"
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
            className="pl-9 pr-4 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-xl bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-emerald-400 w-64"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto -mx-1 px-1">
        <table className="w-full text-sm min-w-[600px]">
          <thead>
            <tr className="border-b border-gray-100 dark:border-gray-800">
              {[
                { key: 'slNo' as keyof LossEvent, label: '#', cls: 'w-12' },
                { key: 'date' as keyof LossEvent, label: 'Date', cls: 'w-24' },
                { key: 'timeMinutes' as keyof LossEvent, label: 'Loss (Min)', cls: 'w-28' },
                { key: 'reason' as keyof LossEvent, label: 'Reason', cls: '' },
                { key: 'agency' as keyof LossEvent, label: 'Agency', cls: 'w-32' },
              ].map(col => (
                <th
                  key={col.key}
                  onClick={() => handleSort(col.key)}
                  className={`text-left py-2.5 px-3 font-medium text-gray-500 dark:text-gray-400 cursor-pointer hover:text-gray-700 dark:hover:text-gray-200 select-none ${col.cls}`}
                >
                  {col.label}<SortIcon col={col.key} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageData.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-10 text-gray-400">
                  No events match your filters.
                </td>
              </tr>
            ) : (
              pageData.map((event, idx) => (
                <tr
                  key={`${event.slNo}-${idx}`}
                  className="border-b border-gray-50 dark:border-gray-800/50 hover:bg-emerald-50/30 dark:hover:bg-emerald-900/10 transition-colors"
                >
                  <td className="py-3 px-3 text-gray-400 dark:text-gray-600 text-xs">{event.slNo}</td>
                  <td className="py-3 px-3 font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap">
                    {formatDisplayDate(event.date)}
                  </td>
                  <td className="py-3 px-3">
                    <span className={`font-semibold ${event.timeMinutes >= 60 ? 'text-red-500' : event.timeMinutes >= 30 ? 'text-orange-500' : 'text-amber-500'}`}>
                      {event.timeMinutes} min
                    </span>
                  </td>
                  <td className="py-3 px-3 text-gray-600 dark:text-gray-400 max-w-xs">
                    <span className="truncate block" title={event.reason}>{event.reason}</span>
                  </td>
                  <td className="py-3 px-3">
                    <span className={`agency-pill ${getAgencyColor(event.agency)}`}>
                      {event.agency}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-1">
          <p className="text-xs text-gray-400">
            Page {page} of {totalPages} · {sorted.length} events
          </p>
          <div className="flex items-center gap-1">
            <button
              id="table-prev-page"
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-30 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              let pageNum = i + 1;
              if (totalPages > 5) {
                if (page <= 3) pageNum = i + 1;
                else if (page >= totalPages - 2) pageNum = totalPages - 4 + i;
                else pageNum = page - 2 + i;
              }
              return (
                <button
                  key={pageNum}
                  id={`table-page-${pageNum}`}
                  onClick={() => setPage(pageNum)}
                  className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
                    page === pageNum
                      ? 'bg-emerald-500 text-white'
                      : 'hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-400'
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}
            <button
              id="table-next-page"
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-30 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
