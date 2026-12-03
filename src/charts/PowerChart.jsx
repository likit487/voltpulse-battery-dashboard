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
import { Zap } from 'lucide-react'
import ChartTooltip from './ChartTooltip.jsx'
import { numericDomain, axisProps, gridProps } from './chartUtils.js'
import { formatChartTime } from '../services/format.js'
import EmptyState from '../components/ui/EmptyState.jsx'

export default function PowerChart({ data, period = '24h', height = 260, syncId }) {
  if (!data?.length) {
    return (
      <EmptyState
        compact
        icon={Zap}
        title="No power history for this period"
        message="Power is calculated from voltage × current for each telemetry sample."
      />
    )
  }

  const domain = numericDomain(data, 'power', { pad: 10, floor: -3000, ceiling: 3000 })

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -6, bottom: 0 }} syncId={syncId}>
          <defs>
            <linearGradient id="powerFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#22d3ee" stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="timestamp" tickFormatter={(value) => formatChartTime(value, period)} {...axisProps} />
          <YAxis
            domain={domain}
            width={50}
            tickFormatter={(value) => `${value.toFixed(0)}`}
            {...axisProps}
          />
          <Tooltip content={<ChartTooltip unit="W" digits={0} />} cursor={{ stroke: 'rgba(255,255,255,0.15)' }} />
          <ReferenceLine y={0} stroke="rgba(148,163,184,0.35)" />
          <Area
            type="monotone"
            dataKey="power"
            name="Power"
            stroke="#22d3ee"
            strokeWidth={2}
            fill="url(#powerFill)"
            dot={false}
            activeDot={{ r: 4, strokeWidth: 0, fill: '#22d3ee' }}
            isAnimationActive
            animationDuration={450}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
