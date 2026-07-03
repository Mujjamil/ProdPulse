import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ResponsiveContainer, Cell,
} from 'recharts';
import type { ShiftComparePoint } from '../../lib/aggregations';

interface ShiftCompareChartProps {
  data: ShiftComparePoint[];
}

function CustomTooltip({ active, payload, label }: {
  active?: boolean;
  payload?: { value: number; name: string; color: string }[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  const row = payload[0];
  const efficiencyEntry = payload.find(p => p.name === 'Efficiency');
  return (
    <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl shadow-lg p-3 text-sm">
      <p className="font-semibold text-gray-700 dark:text-gray-300 mb-2">{label}</p>
      {payload.map(p => (
        <div key={p.name} className="flex items-center gap-2 mt-1">
          <span className="w-2.5 h-2.5 rounded-full" style={{ background: p.color }} />
          <span className="text-gray-500">{p.name}:</span>
          <span className="font-semibold text-gray-700 dark:text-gray-200">
            {p.value} {p.name.includes('Efficiency') ? '%' : 'units'}
          </span>
        </div>
      ))}
    </div>
  );
}

export function ShiftCompareChart({ data }: ShiftCompareChartProps) {
  if (!data.length) return null;

  return (
    <div className="chart-container flex flex-col gap-4">
      <div>
        <h2 className="section-title">Shift Performance Comparison</h2>
        <p className="text-xs text-gray-400 mt-0.5">Plan vs Actual by shift type</p>
      </div>

      {/* Efficiency badges */}
      <div className="flex flex-wrap gap-2">
        {data.map(s => (
          <div key={s.shift} className="flex items-center gap-2 px-3 py-1.5 bg-gray-50 dark:bg-gray-800 rounded-xl">
            <span className="text-xs text-gray-500 dark:text-gray-400">{s.shift}</span>
            <span className={`text-xs font-bold ${
              s.efficiency >= 90 ? 'text-emerald-600' :
              s.efficiency >= 75 ? 'text-amber-500' : 'text-red-500'
            }`}>
              {s.efficiency}%
            </span>
          </div>
        ))}
      </div>

      <div style={{ height: 200 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -10 }} barGap={4}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
            <XAxis
              dataKey="shift"
              tick={{ fontSize: 11, fill: '#9ca3af' }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              tick={{ fontSize: 11, fill: '#9ca3af' }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend
              wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
              iconType="circle"
              iconSize={8}
            />
            <Bar
              dataKey="plan"
              name="Plan"
              fill="#d1fae5"
              stroke="#34d399"
              strokeWidth={1}
              radius={[4, 4, 0, 0]}
              maxBarSize={40}
            />
            <Bar
              dataKey="actual"
              name="Actual"
              fill="#10b981"
              radius={[4, 4, 0, 0]}
              maxBarSize={40}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
