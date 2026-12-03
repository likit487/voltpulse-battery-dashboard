import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { HeartPulse } from 'lucide-react'
import ChartTooltip from './ChartTooltip.jsx'
import { axisProps, gridProps } from './chartUtils.js'
import { formatChartTime } from '../services/format.js'
import EmptyState from '../components/ui/EmptyState.jsx'

export default function SohChart({ data, period = '24h', height = 260, syncId }) {
  if (!data?.length) {
    return (
      <EmptyState
        compact
        icon={HeartPulse}
        title="No health history for this period"
        message="SOH degradation is derived from capacity telemetry and long-term measurements."
      />
    )
  }

  const values = data.map((d) => Number(d.soh)).filter(Number.isFinite)
  const min = values.length ? Math.min(...values) : 80
  const domain = [Math.max(40, Math.floor(min - 5)), 100]

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }} syncId={syncId}>
          <defs>
            <linearGradient id="sohFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#a78bfa" stopOpacity={0.34} />
              <stop offset="100%" stopColor="#a78bfa" stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="timestamp" tickFormatter={(value) => formatChartTime(value, period)} {...axisProps} />
          <YAxis domain={domain} width={44} tickFormatter={(value) => `${value}%`} {...axisProps} />
          <Tooltip content={<ChartTooltip unit="%" digits={2} />} cursor={{ stroke: 'rgba(255,255,255,0.15)' }} />
          <ReferenceLine y={80} stroke="#f59e0b" strokeDasharray="4 5" strokeOpacity={0.65} />
          <Area
            type="monotone"
            dataKey="soh"
            name="State of health"
            stroke="#a78bfa"
            strokeWidth={2}
            fill="url(#sohFill)"
            dot={false}
            activeDot={{ r: 4, strokeWidth: 0, fill: '#a78bfa' }}
            isAnimationActive
            animationDuration={450}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
