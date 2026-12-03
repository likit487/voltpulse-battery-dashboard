const TONES = {
  emerald: 'border-emerald-500/15 bg-emerald-500/[0.055] text-emerald-300',
  sky: 'border-sky-500/15 bg-sky-500/[0.055] text-sky-300',
  amber: 'border-amber-500/15 bg-amber-500/[0.055] text-amber-300',
  red: 'border-red-500/15 bg-red-500/[0.055] text-red-300',
  cyan: 'border-cyan-500/15 bg-cyan-500/[0.055] text-cyan-300',
  violet: 'border-violet-500/15 bg-violet-500/[0.055] text-violet-300',
  neutral: 'border-white/[0.07] bg-white/[0.025] text-ink-300',
}

export default function MetricTile({ label, value, unit, icon: Icon, tone = 'neutral', hint, badge }) {
  return (
    <div className={`rounded-xl border p-3.5 transition-colors duration-200 ${TONES[tone] || TONES.neutral}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] opacity-80">
          {Icon ? <Icon size={12} /> : null}
          <span className="truncate">{label}</span>
        </div>
        {badge}
      </div>
      <div className="mt-2 flex items-baseline gap-1">
        <span className="font-mono text-lg font-semibold leading-none text-white">{value ?? '—'}</span>
        {unit ? <span className="text-[10px] font-medium text-ink-400">{unit}</span> : null}
      </div>
      {hint ? <p className="mt-1.5 text-[10px] leading-relaxed text-ink-500">{hint}</p> : null}
    </div>
  )
}
