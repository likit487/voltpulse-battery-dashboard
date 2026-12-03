import {
  Area,
  AreaChart,
  Brush,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Thermometer } from 'lucide-react'
import ChartTooltip from './ChartTooltip.jsx'
import { numericDomain, axisProps, gridProps } from './chartUtils.js'
import { formatChartTime } from '../services/format.js'
import EmptyState from '../components/ui/EmptyState.jsx'

export default function TemperatureChart({
  data,
  period = '24h',
  height = 260,
  thresholds = null,
  brush = false,
  syncId,
}) {
  if (!data?.length) {
    return (
      <EmptyState
        compact
        icon={Thermometer}
        title="No temperature telemetry for this period"
        message="Enable simulation mode or connect the DS18B20 probe to start plotting temperature."
      />
    )
  }

  const domain = numericDomain(data, 'temperature', { pad: 1, floor: 0, ceiling: 100 })

  return (
    <div style={{ width: '100%', height: brush ? height + 26 : height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -10, bottom: brush ? 4 : 0 }} syncId={syncId}>
          <defs>
            <linearGradient id="temperatureFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ef4444" stopOpacity={0.32} />
              <stop offset="55%" stopColor="#f59e0b" stopOpacity={0.12} />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="timestamp" tickFormatter={(value) => formatChartTime(value, period)} {...axisProps} />
          <YAxis domain={domain} width={40} tickFormatter={(value) => `${value.toFixed(0)}`} {...axisProps} />
          <Tooltip content={<ChartTooltip unit="°C" digits={1} />} cursor={{ stroke: 'rgba(255,255,255,0.15)' }} />
          {thresholds ? (
            <>
              <ReferenceLine
                y={thresholds.tempWarning}
                stroke="#f59e0b"
                strokeDasharray="4 5"
                strokeOpacity={0.7}
              />
              <ReferenceLine
                y={thresholds.tempCritical}
                stroke="#ef4444"
                strokeDasharray="4 5"
                strokeOpacity={0.8}
              />
            </>
          ) : null}
          <Area
            type="monotone"
            dataKey="temperature"
            name="Temperature"
            stroke="#fb923c"
            strokeWidth={2}
            fill="url(#temperatureFill)"
            dot={false}
            activeDot={{ r: 4, strokeWidth: 0, fill: '#fb923c' }}
            isAnimationActive
            animationDuration={450}
          />
          {brush ? (
            <Brush
              dataKey="timestamp"
              height={22}
              travellerWidth={8}
              stroke="#2a4366"
              fill="#07101f"
              tickFormatter={(value) => formatChartTime(value, period)}
            />
          ) : null}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
