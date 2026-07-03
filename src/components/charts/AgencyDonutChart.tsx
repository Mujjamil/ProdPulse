import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import type { DonutSlice } from '../../lib/aggregations';

interface AgencyDonutChartProps {
  data: DonutSlice[];
}

function CustomTooltip({ active, payload }: {
  active?: boolean;
  payload?: { payload: DonutSlice }[];
}) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl shadow-lg p-3 text-sm">
      <p className="font-semibold text-gray-700 dark:text-gray-300">{item.name}</p>
      <p className="text-gray-500 dark:text-gray-400 mt-0.5">
        {item.value.toLocaleString()} min · {item.percentage}%
      </p>
    </div>
  );
}

export function AgencyDonutChart({ data }: AgencyDonutChartProps) {
  const total = data.reduce((s, d) => s + d.value, 0);

  return (
    <div className="chart-container animate-delay-400 flex flex-col gap-4">
      <div>
        <h2 className="section-title">Loss by Agency</h2>
        <p className="text-xs text-gray-400 mt-0.5">Share of total downtime</p>
      </div>

      <div className="flex gap-6 items-start flex-wrap">
        {/* Donut */}
        <div className="relative flex-shrink-0" style={{ width: 160, height: 160 }}>
          <ResponsiveContainer width={160} height={160}>
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={48}
                outerRadius={72}
                paddingAngle={2}
                dataKey="value"
                strokeWidth={0}
              >
                {data.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          {/* Center label */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-xs text-gray-400 font-medium">Total</span>
            <span className="text-sm font-bold text-gray-700 dark:text-gray-200">
              {total >= 1000 ? `${(total / 1000).toFixed(1)}k` : total}
            </span>
            <span className="text-xs text-gray-400">min</span>
          </div>
        </div>

        {/* Legend */}
        <div className="flex-1 min-w-0 space-y-2 max-h-48 overflow-y-auto pr-1">
          {data.map(item => (
            <div key={item.name} className="flex items-center gap-2.5 group">
              <span
                className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                style={{ background: item.color }}
              />
              <div className="flex items-center justify-between gap-2 flex-1 min-w-0">
                <span className="text-xs text-gray-600 dark:text-gray-400 truncate" title={item.name}>
                  {item.name}
                </span>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                    {item.percentage}%
                  </span>
                </div>
              </div>
              {/* Mini bar */}
              <div className="w-16 h-1 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden flex-shrink-0">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${item.percentage}%`, background: item.color }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
