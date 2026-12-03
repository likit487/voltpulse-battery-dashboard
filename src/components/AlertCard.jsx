import {
  Activity,
  AlertTriangle,
  BatteryLow,
  BellRing,
  Check,
  FlaskConical,
  HeartPulse,
  ShieldAlert,
  Thermometer,
  WifiOff,
  X,
  Zap,
} from 'lucide-react'
import Badge from './ui/Badge.jsx'
import { SEVERITY_META, formatTimeAgo } from '../services/format.js'

const TYPE_ICONS = {
  temperature: Thermometer,
  soc: BatteryLow,
  voltage: ShieldAlert,
  current: Activity,
  health: HeartPulse,
  sensor: WifiOff,
  system: BellRing,
  default: AlertTriangle,
}

export default function AlertCard({ alert, onAcknowledge, onDismiss, compact = false }) {
  const meta = SEVERITY_META[alert.severity] || SEVERITY_META.info
  const Icon = TYPE_ICONS[alert.type] || TYPE_ICONS.default

  return (
    <article
      className={`relative overflow-hidden rounded-xl border bg-navy-950/50 transition-colors ${
        alert.acknowledged ? 'border-white/[0.06] opacity-65' : 'border-white/[0.09]'
      }`}
    >
      <div className={`absolute inset-y-0 left-0 w-1 ${meta.dot}`} />
      <div className={`flex items-start gap-3 p-3.5 pl-4 ${compact ? 'sm:p-3 sm:pl-4' : 'sm:p-4 sm:pl-5'}`}>
        <span className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border ${meta.chip}`}>
          <Icon size={15} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={alert.severity === 'critical' ? 'danger' : alert.severity === 'warning' ? 'warning' : 'info'}>
              {meta.label}
            </Badge>
            {alert.source === 'simulation' ? (
              <Badge tone="warning" icon={FlaskConical}>
                DEMO
              </Badge>
            ) : null}
            {alert.value ? (
              <span className="font-mono text-[10px] font-semibold text-ink-300">{alert.value}</span>
            ) : null}
            <span className="ml-auto text-[10px] text-ink-500">{formatTimeAgo(alert.timestamp)}</span>
          </div>
          <p className="mt-1.5 text-sm font-semibold text-white">
            {alert.title}
            {alert.acknowledged ? (
              <span className="ml-2 text-[10px] font-medium uppercase tracking-wider text-emerald-400">acknowledged</span>
            ) : null}
          </p>
          {!compact || alert.message ? (
            <p className="mt-1 text-[11px] leading-relaxed text-ink-400">{alert.message}</p>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {!alert.acknowledged && onAcknowledge ? (
            <button
              type="button"
              onClick={() => onAcknowledge(alert.id)}
              className="rounded-lg border border-white/10 bg-white/[0.03] p-1.5 text-ink-400 transition hover:border-emerald-400/30 hover:text-emerald-300"
              title="Acknowledge alert"
              aria-label={`Acknowledge ${alert.title}`}
            >
              <Check size={13} />
            </button>
          ) : null}
          {onDismiss ? (
            <button
              type="button"
              onClick={() => onDismiss(alert.id)}
              className="rounded-lg border border-transparent p-1.5 text-ink-500 transition hover:border-white/10 hover:bg-white/[0.04] hover:text-ink-200"
              title="Dismiss alert"
              aria-label={`Dismiss ${alert.title}`}
            >
              <X size={13} />
            </button>
          ) : null}
        </div>
      </div>
    </article>
  )
}
