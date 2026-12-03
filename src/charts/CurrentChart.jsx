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
import { Activity } from 'lucide-react'
import ChartTooltip from './ChartTooltip.jsx'
import { numericDomain, axisProps, gridProps } from './chartUtils.js'
import { formatChartTime } from '../services/format.js'
import EmptyState from '../components/ui/EmptyState.jsx'

export default function CurrentChart({ data, period = '24h', height = 260, syncId, showLimit = null }) {
  if (!data?.length) {
    return (
      <EmptyState
        compact
        icon={Activity}
        title="No current telemetry for this period"
        message="Turn on simulation or stream readings from the ESP32 to see charge and discharge current."
      />
    )
  }

  const domain = numericDomain(data, 'current', { pad: 1, floor: -60, ceiling: 60 })

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }} syncId={syncId}>
          <defs>
            <linearGradient id="currentFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.35} />
              <stop offset="55%" stopColor="#f59e0b" stopOpacity={0.05} />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="timestamp" tickFormatter={(value) => formatChartTime(value, period)} {...axisProps} />
          <YAxis domain={domain} width={44} tickFormatter={(value) => `${value.toFixed(0)}`} {...axisProps} />
          <Tooltip content={<ChartTooltip unit="A" digits={2} />} cursor={{ stroke: 'rgba(255,255,255,0.15)' }} />
          <ReferenceLine y={0} stroke="rgba(148,163,184,0.35)" />
          {showLimit ? (
            <>
              <ReferenceLine y={showLimit} stroke="#ef4444" strokeDasharray="4 5" strokeOpacity={0.7} />
              <ReferenceLine y={-showLimit} stroke="#ef4444" strokeDasharray="4 5" strokeOpacity={0.7} />
            </>
          ) : null}
          <Area
            type="monotone"
            dataKey="current"
            name="Current"
            stroke="#f59e0b"
            strokeWidth={2}
            fill="url(#currentFill)"
            dot={false}
            activeDot={{ r: 4, strokeWidth: 0, fill: '#f59e0b' }}
            isAnimationActive
            animationDuration={450}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
