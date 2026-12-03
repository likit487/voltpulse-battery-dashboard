import Sparkline from '../charts/Sparkline.jsx'
import ProgressBar from './ui/ProgressBar.jsx'

const TONES = {
  emerald: { text: 'text-emerald-300', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', spark: '#34d399' },
  sky: { text: 'text-sky-300', bg: 'bg-sky-500/10', border: 'border-sky-500/20', spark: '#38bdf8' },
  amber: { text: 'text-amber-300', bg: 'bg-amber-500/10', border: 'border-amber-500/20', spark: '#fbbf24' },
  red: { text: 'text-red-300', bg: 'bg-red-500/10', border: 'border-red-500/20', spark: '#f87171' },
  violet: { text: 'text-violet-300', bg: 'bg-violet-500/10', border: 'border-violet-500/20', spark: '#a78bfa' },
  cyan: { text: 'text-cyan-300', bg: 'bg-cyan-500/10', border: 'border-cyan-500/20', spark: '#22d3ee' },
}

export default function StatCard({
  label,
  value,
  unit,
  icon: Icon,
  tone = 'emerald',
  caption,
  badge,
  sparkData,
  sparkKey = 'value',
  progress = null,
  footer = null,
  className = '',
}) {
  const palette = TONES[tone] || TONES.emerald

  return (
    <div className={`panel panel-hover relative flex flex-col justify-between overflow-hidden p-4 sm:p-5 ${className}`}>
      <div className="relative z-10 flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          {Icon ? (
            <span className={`grid h-9 w-9 place-items-center rounded-xl border ${palette.border} ${palette.bg} ${palette.text}`}>
              <Icon size={17} strokeWidth={2.1} />
            </span>
          ) : null}
          <p className="text-[11px] font-semibold uppercase tracking-[0.13em] text-ink-400">{label}</p>
        </div>
        {badge}
      </div>

      <div className="relative z-10 mt-3">
        <div className="flex items-baseline gap-1.5">
          <span className="font-display text-[26px] font-semibold leading-none tracking-tight text-white sm:text-[30px]">
            {value ?? '—'}
          </span>
          {unit ? <span className="text-xs font-medium text-ink-400">{unit}</span> : null}
        </div>
        {caption ? <p className="mt-1.5 text-[11px] leading-relaxed text-ink-400">{caption}</p> : null}
      </div>

      {progress !== null ? (
        <div className="relative z-10 mt-3">
          <ProgressBar value={progress} tone={tone === 'sky' ? 'sky' : tone} height="h-1.5" />
        </div>
      ) : null}

      {sparkData?.length ? (
        <div className="relative z-0 mt-3 -mb-1 opacity-90">
          <Sparkline data={sparkData} dataKey={sparkKey} color={palette.spark} height={36} />
        </div>
      ) : null}

      {footer ? <div className="relative z-10 mt-3">{footer}</div> : null}
    </div>
  )
}
