import { type ReactNode } from 'react';
import {
  LineChart, Line, ResponsiveContainer,
} from 'recharts';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface SparklineProps {
  data: { date: string; value: number }[];
  color?: string;
}

function Sparkline({ data, color = '#10b981' }: SparklineProps) {
  if (!data.length) return null;
  return (
    <ResponsiveContainer width="100%" height={40}>
      <LineChart data={data} margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
        <Line
          type="monotone"
          dataKey="value"
          stroke={color}
          strokeWidth={2}
          dot={false}
          activeDot={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

interface KpiCardProps {
  id: string;
  title: string;
  value: string | number;
  sub?: string;
  trend?: number | null; // positive = good, negative = bad
  trendLabel?: string;
  icon: ReactNode;
  iconBg?: string;
  sparklineData?: { date: string; value: number }[];
  sparklineColor?: string;
  accent?: string;
  animDelay?: number;
}

export function KpiCard({
  id,
  title,
  value,
  sub,
  trend,
  trendLabel,
  icon,
  iconBg = 'bg-emerald-50 dark:bg-emerald-900/30',
  sparklineData,
  sparklineColor = '#10b981',
  animDelay = 0,
}: KpiCardProps) {
  const hasTrend = trend !== null && trend !== undefined;
  const isPositive = hasTrend && trend! >= 0;
  const isNeutral = hasTrend && trend === 0;

  return (
    <div
      id={id}
      className="kpi-card"
      style={{ animationDelay: `${animDelay}ms`, animationFillMode: 'both' }}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <span className="metric-label">{title}</span>
        <div className={`p-2 rounded-xl flex-shrink-0 ${iconBg}`}>
          {icon}
        </div>
      </div>

      {/* Value */}
      <div className="flex items-end gap-3">
        <div className="flex-1 min-w-0">
          <div className="metric-value truncate">{value}</div>
          {sub && <p className="metric-sub mt-1">{sub}</p>}
        </div>
        {sparklineData && sparklineData.length > 1 && (
          <div className="w-24 flex-shrink-0 mb-1">
            <Sparkline data={sparklineData} color={sparklineColor} />
          </div>
        )}
      </div>

      {/* Trend badge */}
      {hasTrend && (
        <div className="flex items-center gap-1.5">
          {isNeutral ? (
            <Minus className="w-3.5 h-3.5 text-gray-400" />
          ) : isPositive ? (
            <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
          ) : (
            <TrendingDown className="w-3.5 h-3.5 text-red-400" />
          )}
          <span className={`text-xs font-medium ${
            isNeutral ? 'text-gray-400' : isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'
          }`}>
            {Math.abs(trend!)}% {trendLabel ?? ''}
          </span>
        </div>
      )}
    </div>
  );
}
