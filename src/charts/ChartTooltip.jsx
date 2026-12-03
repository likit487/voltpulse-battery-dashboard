import { formatDateTime } from '../services/format.js'

export default function ChartTooltip({ active, payload, label, unit = '', digits = 1, labelSuffix = '' }) {
  if (!active || !payload?.length) return null
  return (
    <div className="min-w-[150px] rounded-xl border border-white/10 bg-navy-900/95 px-3 py-2.5 shadow-2xl backdrop-blur-xl">
      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-400">
        {formatDateTime(label)}
        {labelSuffix}
      </p>
      <div className="space-y-1">
        {payload.map((entry) => {
          const value = Number(entry.value)
          if (!Number.isFinite(value)) return null
          return (
            <div key={`${entry.dataKey}-${entry.name}`} className="flex items-center justify-between gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-ink-300">
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: entry.color || entry.stroke || '#34d399' }}
                />
                {entry.name || entry.dataKey}
              </span>
              <span className="font-mono font-semibold text-white">
                {value.toFixed(digits)}
                {unit ? <span className="ml-0.5 text-ink-400">{unit}</span> : null}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
