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
import { BatteryMedium } from 'lucide-react'
import ChartTooltip from './ChartTooltip.jsx'
import { axisProps, gridProps } from './chartUtils.js'
import { formatChartTime } from '../services/format.js'
import EmptyState from '../components/ui/EmptyState.jsx'

export default function SocChart({ data, period = '24h', height = 260, lowThreshold = 20, syncId }) {
  if (!data?.length) {
    return (
      <EmptyState
        compact
        icon={BatteryMedium}
        title="No charge history for this period"
        message="State of charge history appears here once telemetry is available."
      />
    )
  }

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }} syncId={syncId}>
          <defs>
            <linearGradient id="socFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22c55e" stopOpacity={0.36} />
              <stop offset="100%" stopColor="#22c55e" stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="timestamp" tickFormatter={(value) => formatChartTime(value, period)} {...axisProps} />
          <YAxis domain={[0, 100]} width={40} tickFormatter={(value) => `${value}%`} {...axisProps} />
          <Tooltip content={<ChartTooltip unit="%" digits={1} />} cursor={{ stroke: 'rgba(255,255,255,0.15)' }} />
          <ReferenceLine y={lowThreshold} stroke="#f59e0b" strokeDasharray="4 5" strokeOpacity={0.7} />
          <Area
            type="monotone"
            dataKey="soc"
            name="State of charge"
            stroke="#34d399"
            strokeWidth={2}
            fill="url(#socFill)"
            dot={false}
            activeDot={{ r: 4, strokeWidth: 0, fill: '#34d399' }}
            isAnimationActive
            animationDuration={450}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
