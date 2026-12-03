import { Link, useLocation } from 'react-router-dom'
import { Bell, ChevronRight, FlaskConical, Menu, Radio, Settings2, Signal, WifiOff } from 'lucide-react'
import { PAGE_META } from '../../data/navigation.js'
import { useDashboard } from '../../context/DashboardContext.jsx'
import { useNow } from '../../hooks/useRelativeTime.js'
import { useToast } from '../ui/ToastProvider.jsx'
import SourceBadge from '../ui/SourceBadge.jsx'

export default function Topbar({ onMenu }) {
  const location = useLocation()
  const now = useNow(1000)
  const { data, alerts } = useDashboard()
  const { toast } = useToast()
  const meta = PAGE_META[location.pathname] || PAGE_META['/']
  const Icon = meta.icon

  const toggleSimulation = () => {
    const next = !data.simulationOn
    data.setSimulationEnabled(next)
    toast({
      variant: next ? 'info' : 'warning',
      title: next ? 'Simulation mode enabled' : 'Simulation mode disabled',
      description: next
        ? 'Demo readings will update live. All values are labelled DEMO DATA.'
        : 'Simulation stopped. Waiting for live ESP32 telemetry from the backend.',
    })
  }

  const time = new Date(now).toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
  const date = new Date(now).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })

  return (
    <header className="sticky top-0 z-30 flex h-[70px] items-center gap-3 border-b border-white/[0.06] bg-navy-950/80 px-4 backdrop-blur-2xl sm:px-6">
      <button
        type="button"
        onClick={onMenu}
        className="rounded-lg border border-white/10 bg-white/[0.03] p-2 text-ink-300 transition hover:text-white lg:hidden"
        aria-label="Open navigation"
      >
        <Menu size={18} />
      </button>

      <div className="flex min-w-0 flex-1 items-center gap-2">
        <div className="hidden items-center gap-1.5 text-[11px] font-medium text-ink-500 sm:flex">
          <span>VoltPulse</span>
          <ChevronRight size={11} />
          <span>{meta.group}</span>
          <ChevronRight size={11} />
        </div>
        <div className="flex min-w-0 items-center gap-2">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.03] text-emerald-300 sm:hidden">
            <Icon size={14} />
          </span>
          <span className="truncate font-display text-sm font-semibold tracking-tight text-white sm:text-[15px]">
            {meta.title}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={toggleSimulation}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider transition sm:text-[11px] ${
            data.simulationOn
              ? 'border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
          }`}
          title={data.simulationOn ? 'Disable simulation' : 'Enable simulation'}
        >
          {data.simulationOn ? <FlaskConical size={12} /> : <Radio size={12} />}
          <span className="hidden sm:inline">{data.simulationOn ? 'DEMO' : 'LIVE MODE'}</span>
        </button>

        <div className="hidden lg:block">
          <SourceBadge source={data.simulationOn ? 'simulation' : data.dataSource} />
        </div>

        <div className="hidden items-center gap-2 rounded-lg border border-white/[0.07] bg-white/[0.02] px-2.5 py-1.5 md:flex">
          <span className="font-mono text-[11px] font-medium tabular-nums text-ink-200">{time}</span>
          <span className="text-[10px] text-ink-500">{date}</span>
        </div>

        <Link
          to="/alerts"
          className="relative rounded-lg border border-white/10 bg-white/[0.03] p-2 text-ink-300 transition hover:border-white/20 hover:text-white"
          aria-label={`Alerts (${alerts.counts.unread} unread)`}
        >
          <Bell size={17} />
          {alerts.counts.unread > 0 ? (
            <span className="absolute -right-1 -top-1 grid h-[17px] min-w-[17px] place-items-center rounded-full border-2 border-navy-950 bg-red-500 px-0.5 text-[9px] font-bold leading-none text-white">
              {alerts.counts.unread > 9 ? '9+' : alerts.counts.unread}
            </span>
          ) : null}
        </Link>

        <Link
          to="/settings"
          className="hidden rounded-lg border border-white/10 bg-white/[0.03] p-2 text-ink-300 transition hover:border-white/20 hover:text-white sm:block"
          aria-label="System settings"
        >
          <Settings2 size={17} />
        </Link>

        <div className="flex items-center gap-2 border-l border-white/[0.07] pl-2 sm:pl-3">
          <div className="relative grid h-8 w-8 place-items-center rounded-full border border-emerald-400/25 bg-gradient-to-br from-emerald-500/25 to-sky-500/15 text-[10px] font-bold text-emerald-200">
            OP
            <span
              className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-navy-950 ${
                data.simulationOn || data.dataSource === 'esp32' ? 'bg-emerald-400' : 'bg-ink-500'
              }`}
            />
          </div>
          <div className="hidden leading-tight lg:block">
            <p className="text-[11px] font-semibold text-ink-100">Operator</p>
            <p className="flex items-center gap-1 text-[9px] text-ink-500">
              {data.simulationOn ? (
                <>
                  <FlaskConical size={9} /> Simulation
                </>
              ) : data.dataSource === 'esp32' ? (
                <>
                  <Signal size={9} className="text-emerald-400" /> Hardware
                </>
              ) : (
                <>
                  <WifiOff size={9} /> Standby
                </>
              )}
            </p>
          </div>
        </div>
      </div>
    </header>
  )
}
