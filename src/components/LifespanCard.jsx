import { BadgeInfo, CalendarClock, FlaskConical, Hourglass, Info, Thermometer, TrendingDown } from 'lucide-react'
import Card from './ui/Card.jsx'
import Badge from './ui/Badge.jsx'
import { estimateLifespan } from '../services/analytics.js'
import { formatNumber } from '../services/format.js'

export default function LifespanCard({ history, settings, reading, isDemo }) {
  const estimate = estimateLifespan({ history, settings, reading })

  return (
    <Card
      title="Lifespan estimation"
      subtitle="Indicative projection from the available telemetry — not a warranty claim."
      icon={Hourglass}
      action={
        <Badge tone="violet" icon={FlaskConical}>
          ESTIMATE
        </Badge>
      }
      accent="from-transparent via-violet-400/40 to-transparent"
    >
      {!estimate.available ? (
        <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-navy-950/40 p-4">
          <BadgeInfo size={18} className="mt-0.5 shrink-0 text-ink-400" />
          <p className="text-xs leading-relaxed text-ink-400">{estimate.message}</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow">Projected remaining life</p>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-display text-4xl font-semibold tracking-tight text-white">
                  {estimate.remainingYears !== null ? formatNumber(estimate.remainingYears, 1) : '—'}
                </span>
                <span className="text-sm font-medium text-ink-400">years</span>
                {estimate.remainingMonths !== null ? (
                  <span className="text-xs text-ink-500">· ≈ {Math.round(estimate.remainingMonths)} months</span>
                ) : null}
              </div>
            </div>
            <Badge tone={estimate.confidence === 'Moderate' ? 'warning' : 'info'} icon={Info}>
              {estimate.confidence} confidence
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
              <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-ink-400">
                <CalendarClock size={12} /> Cycles remaining
              </p>
              <p className="mt-1 font-mono text-base font-semibold text-white">
                {estimate.remainingCycles.toLocaleString()}
              </p>
              <p className="text-[10px] text-ink-500">to 60% end-of-life SOH</p>
            </div>
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
              <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-ink-400">
                <TrendingDown size={12} /> Fade per cycle
              </p>
              <p className="mt-1 font-mono text-base font-semibold text-white">
                {estimate.degradationPerCycle ? `${formatNumber(estimate.degradationPerCycle * 100, 3)}%` : '—'}
              </p>
              <p className="text-[10px] text-ink-500">measured from history</p>
            </div>
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
              <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-ink-400">
                <Thermometer size={12} /> Avg temperature
              </p>
              <p className="mt-1 font-mono text-base font-semibold text-white">
                {estimate.avgTemp !== null ? `${formatNumber(estimate.avgTemp, 1)} °C` : '—'}
              </p>
              <p className="text-[10px] text-ink-500">thermal factor ×{estimate.thermalPenalty.toFixed(2)}</p>
            </div>
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
              <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-ink-400">
                <Hourglass size={12} /> Usage rate
              </p>
              <p className="mt-1 font-mono text-base font-semibold text-white">
                {estimate.cyclesPerMonth ? Math.round(estimate.cyclesPerMonth) : '—'}
              </p>
              <p className="text-[10px] text-ink-500">cycles / month</p>
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.07] bg-navy-950/50 p-3.5">
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-400">
              Estimation basis
            </p>
            <ul className="space-y-1.5">
              {estimate.basis.map((item) => (
                <li key={item} className="flex items-start gap-2 text-[11px] leading-relaxed text-ink-300">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-violet-400" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/20 bg-amber-500/[0.06] p-3.5">
            <Info size={15} className="mt-0.5 shrink-0 text-amber-300" />
            <p className="text-[11px] leading-relaxed text-amber-100/75">
              <span className="font-semibold text-amber-200">Estimate, not a measurement.</span> {estimate.caveat}
              {isDemo ? ' This projection is based on simulated demo history.' : ''}
            </p>
          </div>
        </div>
      )}
    </Card>
  )
}
