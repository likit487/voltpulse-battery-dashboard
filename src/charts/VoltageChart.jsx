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
import { Gauge } from 'lucide-react'
import ChartTooltip from './ChartTooltip.jsx'
import { numericDomain, axisProps, gridProps } from './chartUtils.js'
import { formatChartTime } from '../services/format.js'
import EmptyState from '../components/ui/EmptyState.jsx'

export default function VoltageChart({
  data,
  period = '24h',
  height = 260,
  thresholds = null,
  syncId,
  showThresholds = false,
}) {
  if (!data?.length) {
    return (
      <EmptyState
        compact
        icon={Gauge}
        title="No voltage telemetry for this period"
        message="Enable simulation mode or POST readings from the ESP32 to populate this chart."
      />
    )
  }

  const domain = numericDomain(data, 'voltage', { pad: 0.2, floor: 16, ceiling: 32 })

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }} syncId={syncId}>
          <defs>
            <linearGradient id="voltageFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.34} />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="timestamp" tickFormatter={(value) => formatChartTime(value, period)} {...axisProps} />
          <YAxis domain={domain} width={46} tickFormatter={(value) => `${value.toFixed(1)}`} {...axisProps} />
          <Tooltip content={<ChartTooltip unit="V" digits={2} />} cursor={{ stroke: 'rgba(255,255,255,0.15)' }} />
          {showThresholds && thresholds ? (
            <>
              <ReferenceLine y={thresholds.voltageMax} stroke="#ef4444" strokeDasharray="4 5" strokeOpacity={0.65} />
              <ReferenceLine y={thresholds.voltageMin} stroke="#f59e0b" strokeDasharray="4 5" strokeOpacity={0.65} />
            </>
          ) : null}
          <Area
            type="monotone"
            dataKey="voltage"
            name="Voltage"
            stroke="#38bdf8"
            strokeWidth={2}
            fill="url(#voltageFill)"
            dot={false}
            activeDot={{ r: 4, strokeWidth: 0, fill: '#38bdf8' }}
            isAnimationActive
            animationDuration={450}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
