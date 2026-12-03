import {
  Activity,
  BatteryCharging,
  Cpu,
  Gauge,
  PlugZap,
  Thermometer,
  ToggleLeft,
  ToggleRight,
  Wifi,
  WifiOff,
} from 'lucide-react'
import { useRelativeTime } from '../hooks/useRelativeTime.js'
import Badge from './ui/Badge.jsx'
import { formatNumber } from '../services/format.js'

const ICONS = {
  esp32: Cpu,
  temperature: Thermometer,
  voltage: Gauge,
  current: Activity,
  bms: BatteryCharging,
}

export function SensorSummary({ sensors }) {
  return (
    <div className="space-y-2">
      {sensors.map((sensor) => {
        const Icon = ICONS[sensor.id] || PlugZap
        const online = sensor.status === 'connected'
        return (
          <div
            key={sensor.id}
            className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5"
          >
            <span
              className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg border ${
                online
                  ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300'
                  : 'border-white/10 bg-white/[0.03] text-ink-500'
              }`}
            >
              <Icon size={15} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-ink-100">{sensor.name}</p>
              <p className="truncate text-[10px] text-ink-500">{sensor.model}</p>
            </div>
            <Badge tone={online ? 'success' : 'danger'} dot pulse={online}>
              {online ? 'Online' : 'Offline'}
            </Badge>
          </div>
        )
      })}
    </div>
  )
}

export default function SensorCard({ sensor, onToggle, simulationOn }) {
  const Icon = ICONS[sensor.id] || PlugZap
  const online = sensor.status === 'connected'
  const lastSeen = useRelativeTime(sensor.lastSeen, 5000)

  return (
    <div
      className={`panel panel-hover overflow-hidden ${
        online ? '' : 'border-red-500/20 bg-red-500/[0.015]'
      }`}
    >
      <div className={`h-px w-full bg-gradient-to-r ${online ? 'from-transparent via-emerald-400/50 to-transparent' : 'from-transparent via-red-400/60 to-transparent'}`} />
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span
              className={`relative grid h-10 w-10 shrink-0 place-items-center rounded-xl border ${
                online
                  ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300'
                  : 'border-red-500/20 bg-red-500/10 text-red-300'
              }`}
            >
              {online ? (
                <span className="absolute -right-0.5 -top-0.5 flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full border-2 border-navy-900 bg-emerald-400" />
                </span>
              ) : null}
              <Icon size={18} />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white">{sensor.name}</p>
              <p className="mt-0.5 text-[11px] text-ink-400">
                {sensor.model} · {sensor.protocol}
              </p>
            </div>
          </div>
          <Badge tone={online ? 'success' : 'danger'} dot pulse={online}>
            {online ? 'Connected' : 'Disconnected'}
          </Badge>
        </div>

        <p className="mt-3 text-[11px] leading-relaxed text-ink-400">{sensor.description}</p>

        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[10px]">
          <span className="rounded-md border border-white/[0.07] bg-white/[0.03] px-1.5 py-0.5 font-mono text-ink-300">
            {sensor.pin}
          </span>
          {online && sensor.latencyMs ? (
            <span className="rounded-md border border-emerald-500/15 bg-emerald-500/[0.06] px-1.5 py-0.5 font-mono text-emerald-300">
              {sensor.latencyMs} ms
            </span>
          ) : null}
          <span className="text-ink-500">last seen {lastSeen}</span>
        </div>

        {sensor.metrics?.length ? (
          <div className="mt-3 grid grid-cols-2 gap-2">
            {sensor.metrics.map((metric) => (
              <div key={metric.label} className="rounded-lg border border-white/[0.06] bg-navy-950/40 px-2.5 py-2">
                <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-ink-500">{metric.label}</p>
                <p className="mt-0.5 truncate font-mono text-xs font-semibold text-ink-100">{metric.value}</p>
              </div>
            ))}
          </div>
        ) : null}

        <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
          <span className="flex items-center gap-1.5 text-[10px] text-ink-500">
            {online ? <Wifi size={12} className="text-emerald-400" /> : <WifiOff size={12} className="text-red-400" />}
            {sensor.detail}
          </span>
          {simulationOn && onToggle ? (
            <button
              type="button"
              onClick={() => onToggle(sensor.id)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-semibold transition ${
                online
                  ? 'border-white/10 bg-white/[0.03] text-ink-300 hover:border-amber-400/30 hover:text-amber-300'
                  : 'border-emerald-400/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
              }`}
              title={online ? 'Simulate a sensor disconnection' : 'Restore simulated sensor'}
            >
              {online ? <ToggleRight size={12} /> : <ToggleLeft size={12} />}
              {online ? 'Simulate fault' : 'Reconnect'}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  )
}
