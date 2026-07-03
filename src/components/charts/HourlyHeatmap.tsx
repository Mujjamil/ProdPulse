import { useMemo } from 'react';
import type { HeatmapCell } from '../../lib/aggregations';
import { formatDisplayDate } from '../../lib/aggregations';

interface HourlyHeatmapProps {
  cells: HeatmapCell[];
}

const HOURS = Array.from({ length: 24 }, (_, i) => i);

function formatHour(h: number): string {
  if (h === 0) return '12am';
  if (h === 12) return '12pm';
  return h < 12 ? `${h}am` : `${h - 12}pm`;
}

function getLossColor(mins: number, max: number): string {
  if (mins === 0 || max === 0) return 'transparent';
  const ratio = mins / max;
  if (ratio >= 0.8) return '#059669';
  if (ratio >= 0.6) return '#10b981';
  if (ratio >= 0.4) return '#34d399';
  if (ratio >= 0.2) return '#6ee7b7';
  return '#a7f3d0';
}

export function HourlyHeatmap({ cells }: HourlyHeatmapProps) {
  const { dates, heatmapMap, maxLoss } = useMemo(() => {
    const map = new Map<string, Map<number, number>>();
    let max = 0;

    for (const cell of cells) {
      if (!map.has(cell.date)) map.set(cell.date, new Map());
      const hourMap = map.get(cell.date)!;
      const cur = (hourMap.get(cell.hour) ?? 0) + cell.lossMinutes;
      hourMap.set(cell.hour, cur);
      if (cur > max) max = cur;
    }

    const dates = Array.from(map.keys()).sort();
    return { dates, heatmapMap: map, maxLoss: max };
  }, [cells]);

  if (!cells.length) return null;

  // Only show hours that have any data
  const activeHours = HOURS.filter(h =>
    dates.some(d => (heatmapMap.get(d)?.get(h) ?? 0) > 0)
  );

  return (
    <div className="chart-container flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="section-title">Hourly Loss Heatmap</h2>
          <p className="text-xs text-gray-400 mt-0.5">Loss intensity by hour of day across all dates</p>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-gray-400">
          <span>Low</span>
          {['#a7f3d0', '#6ee7b7', '#34d399', '#10b981', '#059669'].map(c => (
            <span key={c} className="w-4 h-3 rounded-sm" style={{ background: c }} />
          ))}
          <span>High</span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-max">
          {/* Hour labels */}
          <div className="flex gap-0.5 mb-1 pl-16">
            {activeHours.map(h => (
              <div key={h} className="w-7 text-center text-[9px] text-gray-400 leading-none">
                {formatHour(h)}
              </div>
            ))}
          </div>

          {/* Rows */}
          {dates.map(date => {
            const hourMap = heatmapMap.get(date) ?? new Map();
            return (
              <div key={date} className="flex items-center gap-0.5 mb-0.5">
                <div className="w-16 text-[10px] text-gray-500 dark:text-gray-400 text-right pr-2 leading-none flex-shrink-0">
                  {formatDisplayDate(date)}
                </div>
                {activeHours.map(h => {
                  const loss = hourMap.get(h) ?? 0;
                  const color = getLossColor(loss, maxLoss);
                  return (
                    <div
                      key={h}
                      title={loss > 0 ? `${formatDisplayDate(date)} ${formatHour(h)}: ${loss} min loss` : ''}
                      className="w-7 h-5 rounded-sm cursor-default transition-transform hover:scale-125"
                      style={{ background: color || '#f9fafb' }}
                    />
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
