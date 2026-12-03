import { NavLink } from 'react-router-dom'
import { ChevronRight, FlaskConical, Radio, X } from 'lucide-react'
import { NAV_SECTIONS } from '../../data/navigation.js'
import { useDashboard } from '../../context/DashboardContext.jsx'
import Logo from './Logo.jsx'
import Toggle from '../ui/Toggle.jsx'
import Badge from '../ui/Badge.jsx'

export default function Sidebar({ open, onClose }) {
  const { data, alerts } = useDashboard()
  const { simulationOn, setSimulationEnabled, dataSource } = data

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-black/65 backdrop-blur-sm transition-opacity lg:hidden ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[272px] shrink-0 transform flex-col border-r border-white/[0.07] bg-navy-900/95 backdrop-blur-2xl transition-transform duration-300 ease-out lg:sticky lg:top-0 lg:z-30 lg:h-screen lg:translate-x-0 lg:bg-navy-900/55 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-[70px] items-center justify-between border-b border-white/[0.06] px-5">
          <NavLink to="/" onClick={onClose} aria-label="VoltPulse home">
            <Logo />
          </NavLink>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/10 bg-white/[0.03] p-1.5 text-ink-400 transition hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X size={16} />
          </button>
        </div>

        <nav className="scroll-thin flex-1 overflow-y-auto px-3 py-4">
          {NAV_SECTIONS.map((section) => (
            <div key={section.label} className="mb-5">
              <p className="mb-2 px-3 text-[9px] font-bold uppercase tracking-[0.2em] text-ink-500">
                {section.label}
              </p>
              <div className="space-y-0.5">
                {section.items.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === '/'}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `group nav-link ${isActive ? 'nav-link-active' : 'nav-link-idle'}`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive ? (
                          <span className="absolute inset-y-1.5 left-0 w-[2.5px] rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
                        ) : null}
                        <item.icon
                          size={17}
                          strokeWidth={2}
                          className={isActive ? 'text-emerald-300' : 'text-ink-500 group-hover:text-ink-200'}
                        />
                        <span className="flex-1">{item.label}</span>
                        {item.path === '/alerts' && alerts.counts.unread > 0 ? (
                          <span
                            className={`grid h-5 min-w-5 place-items-center rounded-full px-1 text-[10px] font-bold ${
                              alerts.counts.critical > 0
                                ? 'bg-red-500/20 text-red-300'
                                : 'bg-amber-500/20 text-amber-300'
                            }`}
                          >
                            {alerts.counts.unread}
                          </span>
                        ) : null}
                        {isActive ? <ChevronRight size={13} className="text-emerald-400/60" /> : null}
                      </>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="space-y-3 border-t border-white/[0.06] p-3.5">
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={`grid h-7 w-7 place-items-center rounded-lg border ${
                    simulationOn
                      ? 'border-amber-500/25 bg-amber-500/10 text-amber-300'
                      : 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300'
                  }`}
                >
                  {simulationOn ? <FlaskConical size={13} /> : <Radio size={13} />}
                </span>
                <div>
                  <p className="text-[11px] font-semibold text-ink-100">
                    {simulationOn ? 'Simulation' : 'Hardware mode'}
                  </p>
                  <p className="text-[9px] uppercase tracking-wider text-ink-500">
                    {simulationOn ? 'Demo data active' : dataSource === 'esp32' ? 'Live telemetry' : 'No live source'}
                  </p>
                </div>
              </div>
              <Toggle
                checked={simulationOn}
                onChange={setSimulationEnabled}
                size="sm"
                label=""
              />
            </div>
          </div>

          <div className="flex items-center justify-between px-1">
            <Badge tone={simulationOn ? 'warning' : dataSource === 'esp32' ? 'success' : 'neutral'} dot pulse={simulationOn || dataSource === 'esp32'}>
              {simulationOn ? 'DEMO' : dataSource === 'esp32' ? 'LIVE' : 'OFFLINE'}
            </Badge>
            <span className="font-mono text-[9px] text-ink-500">v1.0.0</span>
          </div>
        </div>
      </aside>
    </>
  )
}
