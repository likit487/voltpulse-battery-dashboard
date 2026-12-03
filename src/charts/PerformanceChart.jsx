import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Activity } from 'lucide-react'
import ChartTooltip from './ChartTooltip.jsx'
import { numericDomain, axisProps, gridProps } from './chartUtils.js'
import { formatChartTime } from '../services/format.js'
import EmptyState from '../components/ui/EmptyState.jsx'

export default function PerformanceChart({ data, period = '24h', height = 260, syncId }) {
  if (!data?.length) {
    return (
      <EmptyState
        compact
        icon={Activity}
        title="No charge/discharge samples"
        message="Performance compares charging (positive current) with discharging (negative current)."
      />
    )
  }

  const domain = numericDomain(data, 'current', { pad: 1, floor: -60, ceiling: 60 })

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }} syncId={syncId}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="timestamp" tickFormatter={(value) => formatChartTime(value, period)} {...axisProps} />
          <YAxis domain={domain} width={44} tickFormatter={(value) => `${value.toFixed(0)}`} {...axisProps} />
          <Tooltip content={<ChartTooltip unit="A" digits={2} />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
          <ReferenceLine y={0} stroke="rgba(148,163,184,0.35)" />
          <Bar dataKey="current" name="Current" radius={[3, 3, 0, 0]} maxBarSize={18} isAnimationActive={false}>
            {data.map((entry, index) => (
              <Cell
                key={`${entry.timestamp}-${index}`}
                fill={entry.current >= 0 ? '#22c55e' : '#f59e0b'}
                fillOpacity={0.78}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
