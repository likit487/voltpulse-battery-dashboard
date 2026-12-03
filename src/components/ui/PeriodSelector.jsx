import { PERIODS } from '../../services/format.js'

export default function PeriodSelector({ value, onChange, className = '' }) {
  return (
    <div
      role="group"
      aria-label="Select time period"
      className={`inline-flex items-center rounded-xl border border-white/10 bg-navy-950/60 p-1 ${className}`}
    >
      {PERIODS.map((period) => {
        const active = period.key === value
        return (
          <button
            key={period.key}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(period.key)}
            title={period.label}
            className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-all duration-200 sm:px-3 ${
              active
                ? 'bg-emerald-500/20 text-emerald-300 shadow-[0_0_0_1px_rgba(52,211,153,0.25)]'
                : 'text-ink-400 hover:bg-white/[0.05] hover:text-ink-100'
            }`}
          >
            {period.short}
          </button>
        )
      })}
    </div>
  )
}
