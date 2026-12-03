import { useId } from 'react'
import { Area, AreaChart, ResponsiveContainer } from 'recharts'

export default function Sparkline({ data, dataKey = 'value', color = '#34d399', height = 44 }) {
  const uid = useId().replace(/[:]/g, '')
  if (!data || data.length < 2) {
    return <div style={{ height }} className="flex items-end gap-1 opacity-30" aria-hidden="true" />
  }
  return (
    <div style={{ width: '100%', height }} aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={`spark-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.34} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area
            type="monotone"
            dataKey={dataKey}
            stroke={color}
            strokeWidth={1.6}
            fill={`url(#spark-${uid})`}
            dot={false}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
