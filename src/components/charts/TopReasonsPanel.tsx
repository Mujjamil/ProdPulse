import type { ReasonRow } from '../../lib/aggregations';

interface TopReasonsPanelProps {
  reasons: ReasonRow[];
}

export function TopReasonsPanel({ reasons }: TopReasonsPanelProps) {
  if (!reasons.length) {
    return (
      <div className="chart-container flex items-center justify-center text-gray-400 min-h-[200px]">
        No reason data available.
      </div>
    );
  }

  const maxMins = reasons[0]?.minutes ?? 1;

  const getBarColor = (index: number) => {
    const colors = ['#10b981', '#34d399', '#059669', '#6ee7b7', '#047857', '#a7f3d0'];
    return colors[index % colors.length];
  };

  return (
    <div className="chart-container animate-delay-300 flex flex-col gap-4">
      <div>
        <h2 className="section-title">Top Loss Reasons</h2>
        <p className="text-xs text-gray-400 mt-0.5">By cumulative downtime minutes</p>
      </div>

      <div className="overflow-y-auto max-h-[380px] space-y-2.5 pr-1">
        {reasons.map((reason, i) => (
          <div key={reason.label} className="group">
            <div className="flex items-start justify-between gap-2 mb-1">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-5 h-5 rounded-lg flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0"
                  style={{ background: getBarColor(i) }}
                >
                  {i + 1}
                </span>
                <span
                  className="text-xs text-gray-600 dark:text-gray-400 leading-tight truncate"
                  title={reason.label}
                >
                  {reason.label}
                </span>
              </div>
              <span className="text-xs font-semibold text-gray-700 dark:text-gray-300 whitespace-nowrap flex-shrink-0">
                {reason.minutes} min
              </span>
            </div>
            {/* Mini horizontal bar */}
            <div className="h-1.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${(reason.minutes / maxMins) * 100}%`,
                  background: getBarColor(i),
                  transitionDelay: `${i * 40}ms`,
                }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-gray-100 dark:border-gray-800 pt-3">
        <div className="flex items-center justify-between text-xs text-gray-400">
          <span>{reasons.length} distinct reasons</span>
          <span>Total: {reasons.reduce((s, r) => s + r.minutes, 0).toLocaleString()} min</span>
        </div>
      </div>
    </div>
  );
}
