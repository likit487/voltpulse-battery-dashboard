import { Battery, BatteryCharging, BatteryLow, ShieldCheck, Thermometer, Zap } from 'lucide-react'
import { CONDITION_META, formatNumber } from '../services/format.js'
import SourceBadge from './ui/SourceBadge.jsx'
import ProgressBar from './ui/ProgressBar.jsx'

function HealthRing({ value, color }) {
  const size = 92
  const stroke = 7
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const progress = Math.min(100, Math.max(0, Number(value) || 0))
  const dash = (progress / 100) * circumference

  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference - dash}`}
          className="transition-all duration-700 ease-out"
          style={{ filter: `drop-shadow(0 0 6px ${color}55)` }}
        />
      </svg>
      <div className="absolute text-center">
        <p className="font-display text-lg font-semibold leading-none text-white">{formatNumber(value, 1)}%</p>
        <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-ink-400">SOH</p>
      </div>
    </div>
  )
}

export default function BatteryVisualization({ reading, source, settings }) {
  const hasReading = Boolean(reading)
  const soc = hasReading ? Math.min(100, Math.max(0, Number(reading.soc) || 0)) : 0
  const condition = hasReading ? reading.condition || 'Good' : '—'
  const meta = CONDITION_META[condition] || CONDITION_META.Good
  const charging = reading?.status === 'charging'
  const discharging = reading?.status === 'discharging'
  const temperature = reading?.temperature

  const fillHeight = hasReading ? Math.max(4, soc) : 0
  const gradient = {
    Excellent: 'from-emerald-400 via-emerald-500 to-teal-600',
    Good: 'from-sky-400 via-cyan-500 to-blue-600',
    Fair: 'from-amber-400 via-orange-500 to-orange-600',
    Poor: 'from-red-400 via-rose-500 to-red-700',
  }[condition] || 'from-emerald-400 via-emerald-500 to-teal-600'

  const glow = {
    Excellent: 'shadow-[0_0_60px_-15px_rgba(34,197,94,0.55)]',
    Good: 'shadow-[0_0_60px_-15px_rgba(56,189,248,0.55)]',
    Fair: 'shadow-[0_0_60px_-15px_rgba(245,158,11,0.55)]',
    Poor: 'shadow-[0_0_60px_-15px_rgba(239,68,68,0.55)]',
  }[condition] || ''

  return (
    <section className="panel relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 grid-overlay opacity-40" />
      <div className="relative flex flex-col gap-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="eyebrow">Live battery state</p>
            <h2 className="mt-1 font-display text-lg font-semibold tracking-tight text-white">
              Pack visualization
            </h2>
          </div>
          <SourceBadge source={source} />
        </div>

        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-stretch sm:gap-7">
          <div className="relative flex shrink-0 flex-col items-center">
            <div className={`relative flex flex-col items-center ${glow}`}>
              <div className="relative z-10 h-3 w-14 rounded-t-md border border-b-0 border-white/25 bg-gradient-to-b from-slate-500/70 to-slate-700/80" />
              <div className="relative h-[232px] w-[132px] overflow-hidden rounded-[26px] border-[3px] border-white/20 bg-navy-950/90 shadow-inner sm:h-[250px] sm:w-[144px]">
                <div className="absolute inset-[5px] overflow-hidden rounded-[19px] bg-navy-950">
                  {hasReading ? (
                    <div
                      className={`battery-fill absolute inset-x-0 bottom-0 bg-gradient-to-t ${gradient}`}
                      style={{ height: `${fillHeight}%` }}
                    >
                      <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 opacity-60 [background-size:200%_100%] animate-charge-flow" />
                      <div className="absolute inset-x-0 top-0 h-1.5 bg-white/40 blur-[2px]" />
                      {[0, 1, 2, 3].map((index) => (
                        <span
                          key={index}
                          className="battery-bubble absolute bottom-4 h-1.5 w-1.5 rounded-full bg-white/60"
                          style={{
                            left: `${18 + index * 22}%`,
                            animationDelay: `${index * 0.7}s`,
                            animationDuration: `${2.4 + index * 0.35}s`,
                          }}
                        />
                      ))}
                    </div>
                  ) : null}
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    {hasReading ? (
                      <>
                        <span className="font-display text-[42px] font-semibold leading-none tracking-tighter text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.55)] sm:text-[48px]">
                          {Math.round(reading.soc)}
                          <span className="ml-0.5 text-lg font-medium text-white/80">%</span>
                        </span>
                        <span className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/75">
                          State of charge
                        </span>
                      </>
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-ink-500">
                        <Battery size={32} strokeWidth={1.4} />
                        <span className="text-[10px] font-semibold uppercase tracking-[0.16em]">No data</span>
                      </div>
                    )}
                  </div>
                  <div className="pointer-events-none absolute inset-0 flex flex-col justify-evenly px-2">
                    {[0, 1, 2, 3, 4].map((index) => (
                      <div key={index} className="h-px w-full bg-white/10" />
                    ))}
                  </div>
                  {charging ? (
                    <div className="absolute inset-0 grid place-items-center">
                      <Zap size={34} className="animate-bolt fill-white/90 text-white drop-shadow-[0_0_14px_rgba(255,255,255,0.9)]" />
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-1.5">
              {charging ? (
                <BatteryCharging size={14} className="text-emerald-300" />
              ) : discharging ? (
                <BatteryLow size={14} className="text-amber-300" />
              ) : (
                <Battery size={14} className="text-ink-400" />
              )}
              <span className="text-[11px] font-semibold">
                {charging ? (
                  <span className="text-emerald-300">Charging</span>
                ) : discharging ? (
                  <span className="text-amber-300">Discharging</span>
                ) : (
                  <span className="text-ink-400">{hasReading ? 'Idle / standby' : 'Awaiting telemetry'}</span>
                )}
              </span>
            </div>
          </div>

          <div className="flex min-w-0 flex-1 flex-col justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <HealthRing value={hasReading ? reading.soh : 0} color={meta.color} />
              <div className="min-w-0">
                <p className="eyebrow">Battery condition</p>
                <div className="mt-1 flex items-center gap-2">
                  <span className={`font-display text-xl font-semibold ${meta.text}`}>{condition}</span>
                  <ShieldCheck size={16} className={meta.text} />
                </div>
                <p className="mt-1 text-xs leading-relaxed text-ink-400">
                  {hasReading
                    ? `${formatNumber(reading.soh, 1)}% capacity retention · ${Math.round(reading.cycleCount)} cycles`
                    : 'Waiting for a telemetry source'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-400">Pack voltage</p>
                <p className="mt-1 font-mono text-sm font-semibold text-sky-300">
                  {hasReading ? `${formatNumber(reading.voltage, 2)} V` : '—'}
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-400">Pack current</p>
                <p className="mt-1 font-mono text-sm font-semibold text-amber-300">
                  {hasReading ? `${reading.current > 0 ? '+' : ''}${formatNumber(reading.current, 2)} A` : '—'}
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-400">Temperature</p>
                <p className="mt-1 flex items-center gap-1.5 font-mono text-sm font-semibold text-orange-300">
                  <Thermometer size={13} />
                  {hasReading ? `${formatNumber(reading.temperature, 1)} °C` : '—'}
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-400">Pack power</p>
                <p className="mt-1 font-mono text-sm font-semibold text-cyan-300">
                  {hasReading ? `${formatNumber(reading.power, 0)} W` : '—'}
                </p>
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between text-[11px]">
                <span className="text-ink-400">State of charge</span>
                <span className="font-mono font-semibold text-ink-200">{hasReading ? `${soc.toFixed(1)}%` : '—'}</span>
              </div>
              <ProgressBar
                value={soc}
                tone={condition === 'Excellent' ? 'emerald' : condition === 'Good' ? 'sky' : condition === 'Fair' ? 'amber' : 'red'}
              />
              <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px] text-ink-500">
                <span className="rounded-md border border-white/[0.07] bg-white/[0.03] px-1.5 py-0.5 font-mono">
                  {settings?.cellCount || 7}S · LiFePO4
                </span>
                <span className="rounded-md border border-white/[0.07] bg-white/[0.03] px-1.5 py-0.5 font-mono">
                  {settings?.capacityAh || 100} Ah rated
                </span>
                <span className="rounded-md border border-white/[0.07] bg-white/[0.03] px-1.5 py-0.5 font-mono">
                  {hasReading ? `${formatNumber(temperature, 1)} °C` : '—'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
