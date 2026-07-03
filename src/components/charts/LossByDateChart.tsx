import { useState } from 'react';
import {
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, Area,
} from 'recharts';
import type { DateChartPoint } from '../../lib/aggregations';

interface LossByDateChartProps {
  data: DateChartPoint[];
  mode: 'loss' | 'units';
  onModeChange: (mode: 'loss' | 'units') => void;
}

function CustomTooltip({ active, payload, label, mode }: {
  active?: boolean;
  payload?: { value: number; name: string; color: string }[];
  label?: string;
  mode: 'loss' | 'units';
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl shadow-lg p-3 text-sm">
      <p className="font-semibold text-gray-700 dark:text-gray-300 mb-2">{label}</p>
      {payload.map(p => (
        <div key={p.name} className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: p.color }} />
          <span className="text-gray-500 dark:text-gray-400">{p.name}:</span>
          <span className="font-semibold text-gray-700 dark:text-gray-200">
            {p.value} {mode === 'loss' ? 'min' : 'units'}
          </span>
        </div>
      ))}
    </div>
  );
}

export function LossByDateChart({ data, mode, onModeChange }: LossByDateChartProps) {
  return (
    <div className="chart-container animate-delay-100 flex flex-col gap-4 min-h-[320px]">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h2 className="section-title">
            {mode === 'loss' ? 'Loss Minutes by Date' : 'Plan vs Actual by Date'}
          </h2>
          <p className="text-xs text-gray-400 mt-0.5">{data.length} dates tracked</p>
        </div>
        <div className="flex bg-gray-100 dark:bg-gray-800 rounded-xl p-1 gap-1">
          <button
            id="chart-mode-loss"
            onClick={() => onModeChange('loss')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
              mode === 'loss'
                ? 'bg-white dark:bg-gray-700 text-emerald-700 dark:text-emerald-300 shadow-sm'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700'
            }`}
          >
            Loss Minutes
          </button>
          <button
            id="chart-mode-units"
            onClick={() => onModeChange('units')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
              mode === 'units'
                ? 'bg-white dark:bg-gray-700 text-emerald-700 dark:text-emerald-300 shadow-sm'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700'
            }`}
          >
            Plan vs Actual
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-[220px]">
        <ResponsiveContainer width="100%" height="100%">
          {mode === 'loss' ? (
            <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -10 }}>
              <defs>
                <linearGradient id="lossGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
              <XAxis
                dataKey="displayDate"
                tick={{ fontSize: 11, fill: '#9ca3af' }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#9ca3af' }}
                tickLine={false}
                axisLine={false}
                unit=" min"
              />
              <Tooltip content={<CustomTooltip mode={mode} />} />
              <Area
                type="monotone"
                dataKey="lossMinutes"
                stroke="#10b981"
                strokeWidth={2}
                fill="url(#lossGrad)"
                name="Loss Minutes"
              />
              <Bar
                dataKey="lossMinutes"
                fill="#10b981"
                opacity={0.8}
                radius={[4, 4, 0, 0]}
                name="Loss Minutes"
                maxBarSize={32}
              />
            </ComposedChart>
          ) : (
            <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
              <XAxis
                dataKey="displayDate"
                tick={{ fontSize: 11, fill: '#9ca3af' }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#9ca3af' }}
                tickLine={false}
                axisLine={false}
                unit=" u"
              />
              <Tooltip content={<CustomTooltip mode={mode} />} />
              <Legend
                wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
                iconType="circle"
                iconSize={8}
              />
              <Bar
                dataKey="plan"
                fill="#d1fae5"
                stroke="#34d399"
                strokeWidth={1}
                radius={[4, 4, 0, 0]}
                name="Plan"
                maxBarSize={20}
              />
              <Bar
                dataKey="actual"
                fill="#10b981"
                radius={[4, 4, 0, 0]}
                name="Actual"
                maxBarSize={20}
              />
              <Line
                type="monotone"
                dataKey="actual"
                stroke="#059669"
                strokeWidth={2}
                dot={{ r: 3, fill: '#059669' }}
                activeDot={{ r: 5 }}
                name="Actual Trend"
              />
            </ComposedChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}
