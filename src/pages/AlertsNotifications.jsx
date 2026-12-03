import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  BatteryLow,
  Bell,
  CheckCheck,
  Flame,
  FlaskConical,
  RotateCcw,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Thermometer,
  Trash2,
  TrendingDown,
  WifiOff,
  Zap,
} from 'lucide-react'
import { useDashboard } from '../context/DashboardContext.jsx'
import { useToast } from '../components/ui/ToastProvider.jsx'
import PageHeader from '../components/ui/PageHeader.jsx'
import Card from '../components/ui/Card.jsx'
import StatCard from '../components/StatCard.jsx'
import AlertCard from '../components/AlertCard.jsx'
import Badge from '../components/ui/Badge.jsx'
import Toggle from '../components/ui/Toggle.jsx'
import SourceBadge from '../components/ui/SourceBadge.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import { SEVERITY_META } from '../services/format.js'

const FILTERS = [
  { key: 'all', label: 'All alerts' },
  { key: 'critical', label: 'Critical' },
  { key: 'warning', label: 'Warning' },
  { key: 'info', label: 'Info' },
]

const SCENARIOS = [
  {
    key: 'overheat',
    label: 'Overheat pack',
    description: 'Inject a critical thermal spike.',
    icon: Thermometer,
    tone: 'border-red-500/25 bg-red-500/[0.06] text-red-300 hover:bg-red-500/[0.12]',
  },
  {
    key: 'lowSoc',
    label: 'Low charge',
    description: 'Drive SOC below the critical reserve.',
    icon: BatteryLow,
    tone: 'border-amber-500/25 bg-amber-500/[0.06] text-amber-300 hover:bg-amber-500/[0.12]',
  },
  {
    key: 'overvoltage',
    label: 'Over-voltage',
    description: 'Bias voltage above the safe limit.',
    icon: Zap,
    tone: 'border-orange-500/25 bg-orange-500/[0.06] text-orange-300 hover:bg-orange-500/[0.12]',
  },
  {
    key: 'highCurrent',
    label: 'High current',
    description: 'Exceed the configured current limit.',
    icon: ShieldAlert,
    tone: 'border-violet-500/25 bg-violet-500/[0.06] text-violet-300 hover:bg-violet-500/[0.12]',
  },
  {
    key: 'degradation',
    label: 'Health degradation',
    description: 'Drop SOH into the warning range.',
    icon: TrendingDown,
    tone: 'border-fuchsia-500/25 bg-fuchsia-500/[0.06] text-fuchsia-300 hover:bg-fuchsia-500/[0.12]',
  },
  {
    key: 'disconnect',
    label: 'Sensor disconnect',
    description: 'Take the temperature probe offline.',
    icon: WifiOff,
    tone: 'border-sky-500/25 bg-sky-500/[0.06] text-sky-300 hover:bg-sky-500/[0.12]',
  },
]

export default function AlertsNotifications() {
  const { data, alerts } = useDashboard()
  const { toast } = useToast()
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [showAcknowledged, setShowAcknowledged] = useState(true)

  const filtered = useMemo(() => {
    return alerts.alerts.filter((alert) => {
      if (filter !== 'all' && alert.severity !== filter) return false
      if (!showAcknowledged && alert.acknowledged) return false
      if (query.trim()) {
        const haystack = `${alert.title} ${alert.message} ${alert.value || ''}`.toLowerCase()
        if (!haystack.includes(query.trim().toLowerCase())) return false
      }
      return true
    })
  }, [alerts.alerts, filter, query, showAcknowledged])

  const triggerScenario = (scenario) => {
    const ok = data.simulation.injectScenario(scenario.key)
    if (!ok) {
      toast({
        variant: 'error',
        title: 'Simulation is disabled',
        description: 'Enable simulation mode to inject test conditions.',
      })
      return
    }
    toast({
      variant: 'warning',
      title: `${scenario.label} scenario injected`,
      description: 'Watch the alert feed — the threshold rule engine will evaluate the next demo samples.',
    })
  }

  return (
    <>
      <PageHeader
        eyebrow="Notification center · Rule engine"
        title="Alerts & Notifications"
        description="Severity-coloured notifications for thermal, electrical, health and connectivity events. Acknowledge, filter and test the rule engine."
        meta={
          <>
            <SourceBadge source={data.simulationOn ? 'simulation' : data.dataSource} />
            <Badge tone={alerts.counts.critical ? 'danger' : 'success'} dot pulse={alerts.counts.critical > 0}>
              {alerts.counts.critical} critical
            </Badge>
            <Badge tone="warning">{alerts.counts.unread} unread</Badge>
          </>
        }
        actions={
          <>
            <button
              type="button"
              onClick={() => {
                alerts.pushTestAlert()
                toast({ variant: 'info', title: 'Test notification dispatched', description: 'A test alert was added to the feed.' })
              }}
              className="btn-ghost"
            >
              <Bell size={15} /> Test notification
            </button>
            <button
              type="button"
              onClick={() => {
                alerts.acknowledgeAll()
                toast({ variant: 'success', title: 'All alerts acknowledged' })
              }}
              className="btn-ghost"
              disabled={!alerts.alerts.length}
            >
              <CheckCheck size={15} /> Acknowledge all
            </button>
            <button
              type="button"
              onClick={() => {
                alerts.clearAll()
                toast({ variant: 'warning', title: 'Alert feed cleared', description: 'All in-memory notifications were removed.' })
              }}
              className="btn-danger"
              disabled={!alerts.alerts.length}
            >
              <Trash2 size={15} /> Clear
            </button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Unread" value={alerts.counts.unread} icon={Bell} tone="sky" caption="Awaiting acknowledgement" />
        <StatCard label="Critical" value={alerts.counts.critical} icon={AlertTriangle} tone="red" caption="Immediate action required" />
        <StatCard label="Warning" value={alerts.counts.warning} icon={ShieldAlert} tone="amber" caption="Monitor and mitigate" />
        <StatCard label="Info" value={alerts.counts.info} icon={SlidersHorizontal} tone="violet" caption="Advisory notifications" />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          <Card
            title="Notification feed"
            subtitle={`${filtered.length} matching alerts · newest first`}
            icon={Bell}
            action={<Badge tone="neutral">{alerts.alerts.length} total</Badge>}
            bodyClassName="p-3.5"
          >
            <div className="mb-3 flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {FILTERS.map((item) => {
                  const count =
                    item.key === 'all'
                      ? alerts.alerts.length
                      : alerts.alerts.filter((alert) => alert.severity === item.key).length
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setFilter(item.key)}
                      className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                        filter === item.key
                          ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-300'
                          : 'border-white/[0.07] bg-white/[0.02] text-ink-400 hover:text-ink-100'
                      }`}
                    >
                      {item.label}
                      <span className="ml-1.5 rounded bg-white/[0.07] px-1 py-0.5 font-mono text-[9px] text-ink-300">{count}</span>
                    </button>
                  )
                })}
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-500" />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    className="input pl-9"
                    placeholder="Search alerts, messages or values…"
                    type="search"
                    aria-label="Search alerts"
                  />
                </div>
                <div className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2">
                  <span className="text-[10px] font-medium text-ink-400">Show acknowledged</span>
                  <Toggle checked={showAcknowledged} onChange={setShowAcknowledged} size="sm" label="" />
                </div>
              </div>
            </div>

            {filtered.length ? (
              <div className="space-y-2">
                {filtered.map((alert) => (
                  <AlertCard
                    key={alert.id}
                    alert={alert}
                    onAcknowledge={alerts.acknowledge}
                    onDismiss={alerts.dismiss}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={Bell}
                title="No alerts match these filters"
                message="Adjust the severity filter or search query. Alerts are generated automatically when thresholds are breached."
              />
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <Card
            title="Simulation scenarios"
            subtitle="Inject real conditions to exercise the alert rule engine."
            icon={FlaskConical}
            action={
              <Badge tone={data.simulationOn ? 'warning' : 'neutral'} dot pulse={data.simulationOn}>
                {data.simulationOn ? 'READY' : 'SIM OFF'}
              </Badge>
            }
          >
            {!data.simulationOn ? (
              <div className="mb-3 rounded-xl border border-amber-500/20 bg-amber-500/[0.05] p-3 text-[11px] leading-relaxed text-amber-100/70">
                Scenario injection requires simulation mode. Live hardware values are never modified.
              </div>
            ) : null}
            <div className="grid gap-2">
              {SCENARIOS.map((scenario) => (
                <button
                  key={scenario.key}
                  type="button"
                  disabled={!data.simulationOn}
                  onClick={() => triggerScenario(scenario)}
                  className={`flex items-center gap-3 rounded-xl border p-3 text-left transition disabled:cursor-not-allowed disabled:opacity-40 ${scenario.tone}`}
                >
                  <scenario.icon size={16} className="shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold">{scenario.label}</span>
                    <span className="block text-[10px] text-ink-500">{scenario.description}</span>
                  </span>
                </button>
              ))}
              <button
                type="button"
                disabled={!data.simulationOn}
                onClick={() => {
                  triggerScenario({ key: 'recover', label: 'Normal recovery' })
                }}
                className="flex items-center gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] p-3 text-left text-emerald-300 transition hover:bg-emerald-500/[0.12] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <RotateCcw size={16} className="shrink-0" />
                <span>
                  <span className="block text-xs font-semibold">Restore normal conditions</span>
                  <span className="block text-[10px] text-ink-500">Clear temperature, SOC and voltage stress.</span>
                </span>
              </button>
            </div>
            <p className="mt-3 text-[10px] leading-relaxed text-ink-500">
              Scenario injections are demo-only. They modify the simulator state, never the live hardware stream.
            </p>
          </Card>

          <Card title="Active rule thresholds" subtitle="Evaluated on every telemetry sample" icon={SlidersHorizontal}>
            <div className="space-y-1.5">
              {[
                { label: 'Temperature warning', value: `≥ ${data.settings.tempWarning} °C`, tone: SEVERITY_META.warning },
                { label: 'Temperature critical', value: `≥ ${data.settings.tempCritical} °C`, tone: SEVERITY_META.critical },
                { label: 'Low charge warning', value: `≤ ${data.settings.socLow}%`, tone: SEVERITY_META.warning },
                { label: 'Low charge critical', value: `≤ ${data.settings.socCritical}%`, tone: SEVERITY_META.critical },
                { label: 'Voltage window', value: `${data.settings.voltageMin}–${data.settings.voltageMax} V`, tone: SEVERITY_META.critical },
                { label: 'High current', value: `> ${data.settings.currentHigh} A`, tone: SEVERITY_META.critical },
                { label: 'Health warning', value: '< 80% SOH', tone: SEVERITY_META.warning },
                { label: 'Sensor faults', value: 'Any link down', tone: SEVERITY_META.warning },
              ].map((rule) => (
                <div key={rule.label} className="flex items-center justify-between rounded-lg border border-white/[0.05] bg-white/[0.02] px-2.5 py-2">
                  <span className="flex items-center gap-1.5 text-[10px] text-ink-400">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: rule.tone.color }} />
                    {rule.label}
                  </span>
                  <span className="font-mono text-[10px] font-semibold text-ink-200">{rule.value}</span>
                </div>
              ))}
            </div>
            <Link
              to="/settings"
              className="mt-3 flex items-center justify-center gap-1.5 rounded-lg border border-white/[0.07] bg-white/[0.02] py-2 text-[11px] font-semibold text-ink-300 transition hover:bg-white/[0.05] hover:text-white"
            >
              Edit thresholds
            </Link>
          </Card>

          <div className="rounded-xl border border-sky-500/15 bg-sky-500/[0.04] p-3.5 text-[10px] leading-relaxed text-sky-100/65">
            Alerts are held in memory for this demo session. Production delivery adapters (email, SMS, webhook) can subscribe to the same alert events on the Node.js backend.
          </div>
        </div>
      </div>
    </>
  )
}
