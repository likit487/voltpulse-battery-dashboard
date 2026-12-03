import { Link } from 'react-router-dom'
import { ArrowRight, FlaskConical, Radio, WifiOff } from 'lucide-react'
import { useRelativeTime } from '../hooks/useRelativeTime.js'

export default function DataSourceBanner({ source, backend, lastUpdated }) {
  const lastSeen = useRelativeTime(lastUpdated, 5000)

  if (source === 'simulation') {
    return (
      <div className="mb-5 flex flex-col gap-2 rounded-xl border border-amber-500/25 bg-amber-500/[0.07] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-amber-500/25 bg-amber-500/15 text-amber-300">
            <FlaskConical size={14} />
          </span>
          <div>
            <p className="text-xs font-semibold text-amber-200">
              Simulation mode active — every reading on this dashboard is <span className="underline decoration-dotted">DEMO DATA</span>
            </p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-amber-100/65">
              Values are algorithmically generated for demonstration and are never presented as real sensor measurements.
            </p>
          </div>
        </div>
        <Link
          to="/settings"
          className="inline-flex shrink-0 items-center gap-1 self-start rounded-lg border border-amber-400/25 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-amber-200 transition hover:bg-amber-500/20 sm:self-center"
        >
          Simulation settings <ArrowRight size={12} />
        </Link>
      </div>
    )
  }

  if (source === 'esp32') {
    return (
      <div className="mb-5 flex flex-col gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.07] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-emerald-500/25 bg-emerald-500/15 text-emerald-300">
            <Radio size={14} />
          </span>
          <div>
            <p className="text-xs font-semibold text-emerald-200">Live ESP32 telemetry connected</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-emerald-100/65">
              Real hardware readings streamed over Socket.IO · last packet {lastSeen} · backend{' '}
              {backend?.online ? 'online' : 'reconnecting'}
            </p>
          </div>
        </div>
        <Link
          to="/sensors"
          className="inline-flex shrink-0 items-center gap-1 self-start rounded-lg border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-200 transition hover:bg-emerald-500/20 sm:self-center"
        >
          Sensor health <ArrowRight size={12} />
        </Link>
      </div>
    )
  }

  return (
    <div className="mb-5 flex flex-col gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.04] text-ink-400">
          <WifiOff size={14} />
        </span>
        <div>
          <p className="text-xs font-semibold text-ink-200">Simulation paused — no live hardware telemetry</p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-ink-500">
            Start the Node.js backend and connect the ESP32, or re-enable simulation to continue exploring the demo.
          </p>
        </div>
      </div>
      <Link
        to="/settings"
        className="inline-flex shrink-0 items-center gap-1 self-start rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-semibold text-ink-200 transition hover:bg-white/[0.08] sm:self-center"
      >
        Data sources <ArrowRight size={12} />
      </Link>
    </div>
  )
}
