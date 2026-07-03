import { RadialBarChart, RadialBar, ResponsiveContainer } from 'recharts';
import type { GaugeData } from '../../lib/aggregations';

interface ShiftGaugeChartProps {
  data: GaugeData;
}

export function ShiftGaugeChart({ data }: ShiftGaugeChartProps) {
  const { efficiency, onTargetMinutes, lossMinutes } = data;

  const gaugeData = [
    { name: 'bg', value: 100, fill: '#f3f4f6' },
    { name: 'efficiency', value: efficiency, fill: '#10b981' },
  ];

  const getEfficiencyColor = (eff: number) => {
    if (eff >= 90) return '#10b981'; // emerald
    if (eff >= 75) return '#f59e0b'; // amber
    return '#ef4444'; // red
  };

  const effColor = getEfficiencyColor(efficiency);
  const effLabel = efficiency >= 90 ? 'Excellent' : efficiency >= 75 ? 'Good' : 'Needs Attention';

  return (
    <div className="chart-container animate-delay-200 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="section-title">Shift Efficiency</h2>
          <p className="text-xs text-gray-400 mt-0.5">Actual vs Plan ratio</p>
        </div>
        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
          efficiency >= 90 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300' :
          efficiency >= 75 ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300' :
          'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
        }`}>
          {effLabel}
        </span>
      </div>

      {/* Gauge */}
      <div className="relative flex items-center justify-center">
        <div className="w-full" style={{ height: 180 }}>
          <ResponsiveContainer width="100%" height="100%">
            <RadialBarChart
              cx="50%"
              cy="80%"
              innerRadius="60%"
              outerRadius="100%"
              startAngle={180}
              endAngle={0}
              data={gaugeData}
              barSize={18}
            >
              <RadialBar
                dataKey="value"
                cornerRadius={9}
                background={false}
              />
            </RadialBarChart>
          </ResponsiveContainer>
        </div>
        {/* Center label */}
        <div className="absolute bottom-4 text-center pointer-events-none">
          <div className="text-4xl font-bold" style={{ color: effColor }}>
            {efficiency}%
          </div>
          <div className="text-xs text-gray-400 mt-0.5">efficiency</div>
        </div>
      </div>

      {/* Legend chips */}
      <div className="flex gap-3 justify-center flex-wrap">
        <div className="flex items-center gap-2 px-3 py-2 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl flex-1 min-w-0">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 flex-shrink-0" />
          <div className="min-w-0">
            <p className="text-xs text-gray-500 dark:text-gray-400">On Target</p>
            <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300 truncate">
              {onTargetMinutes.toLocaleString()} min
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 px-3 py-2 bg-red-50 dark:bg-red-900/20 rounded-xl flex-1 min-w-0">
          <span className="w-2.5 h-2.5 rounded-full bg-red-400 flex-shrink-0" />
          <div className="min-w-0">
            <p className="text-xs text-gray-500 dark:text-gray-400">Loss</p>
            <p className="text-sm font-semibold text-red-600 dark:text-red-400 truncate">
              {lossMinutes.toLocaleString()} min
            </p>
          </div>
        </div>
      </div>

      {/* Units summary */}
      <div className="border-t border-gray-100 dark:border-gray-800 pt-3 flex justify-between text-center">
        <div>
          <p className="text-xs text-gray-400">Planned</p>
          <p className="text-lg font-bold text-gray-700 dark:text-gray-200">{data.totalPlan.toLocaleString()}</p>
          <p className="text-xs text-gray-400">units</p>
        </div>
        <div className="w-px bg-gray-100 dark:bg-gray-800" />
        <div>
          <p className="text-xs text-gray-400">Actual</p>
          <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{data.totalActual.toLocaleString()}</p>
          <p className="text-xs text-gray-400">units</p>
        </div>
        <div className="w-px bg-gray-100 dark:bg-gray-800" />
        <div>
          <p className="text-xs text-gray-400">Gap</p>
          <p className="text-lg font-bold text-red-500">{(data.totalPlan - data.totalActual).toLocaleString()}</p>
          <p className="text-xs text-gray-400">units</p>
        </div>
      </div>
    </div>
  );
}
