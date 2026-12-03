import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  BatteryCharging,
  BellRing,
  CheckCircle2,
  ClipboardCopy,
  Database,
  Download,
  FlaskConical,
  Gauge,
  RefreshCw,
  RotateCcw,
  Save,
  Server,
  Settings2,
  ShieldAlert,
  SlidersHorizontal,
  Thermometer,
  Webhook,
} from 'lucide-react'
import { useDashboard } from '../context/DashboardContext.jsx'
import { useLocalStorage } from '../hooks/useLocalStorage.js'
import { useToast } from '../components/ui/ToastProvider.jsx'
import PageHeader from '../components/ui/PageHeader.jsx'
import Card from '../components/ui/Card.jsx'
import Toggle from '../components/ui/Toggle.jsx'
import Badge from '../components/ui/Badge.jsx'
import SourceBadge from '../components/ui/SourceBadge.jsx'
import { PROFILES } from '../services/simulationService.js'
import { downloadJson, formatDateTime, formatNumber } from '../services/format.js'
import { getApiBase } from '../services/api.js'

function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-semibold text-ink-200">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-[10px] leading-relaxed text-ink-500">{hint}</span> : null}
    </label>
  )
}

export default function SystemSettings() {
  const { data, alerts } = useDashboard()
  const { toast } = useToast()
  const { settings, updateSettings, resetSettings, simulationOn, setSimulationEnabled } = data

  const [batteryForm, setBatteryForm] = useState({
    capacityAh: String(settings.capacityAh),
    nominalVoltage: String(settings.nominalVoltage),
    cellCount: String(settings.cellCount),
  })
  const [thresholdForm, setThresholdForm] = useState({
    tempWarning: String(settings.tempWarning),
    tempCritical: String(settings.tempCritical),
    socLow: String(settings.socLow),
    socCritical: String(settings.socCritical),
    voltageMin: String(settings.voltageMin),
    voltageMax: String(settings.voltageMax),
    currentHigh: String(settings.currentHigh),
  })
  const [notifications, setNotifications] = useLocalStorage('voltpulse.notifications', {
    inApp: true,
    email: false,
    webhook: false,
  })

  useEffect(() => {
    setBatteryForm({
      capacityAh: String(settings.capacityAh),
      nominalVoltage: String(settings.nominalVoltage),
      cellCount: String(settings.cellCount),
    })
  }, [settings.capacityAh, settings.nominalVoltage, settings.cellCount])

  useEffect(() => {
    setThresholdForm({
      tempWarning: String(settings.tempWarning),
      tempCritical: String(settings.tempCritical),
      socLow: String(settings.socLow),
      socCritical: String(settings.socCritical),
      voltageMin: String(settings.voltageMin),
      voltageMax: String(settings.voltageMax),
      currentHigh: String(settings.currentHigh),
    })
  }, [
    settings.tempWarning,
    settings.tempCritical,
    settings.socLow,
    settings.socCritical,
    settings.voltageMin,
    settings.voltageMax,
    settings.currentHigh,
  ])

  const toggleSimulation = (checked) => {
    setSimulationEnabled(checked)
    toast({
      variant: checked ? 'info' : 'warning',
      title: checked ? 'Simulation enabled' : 'Simulation disabled',
      description: checked
        ? 'Demo sensor readings are now streaming and clearly labelled.'
        : 'Demo stream stopped. The dashboard now waits for live ESP32 telemetry.',
    })
  }

  const saveBattery = (rebuild = false) => {
    const capacityAh = Number(batteryForm.capacityAh)
    const nominalVoltage = Number(batteryForm.nominalVoltage)
    const cellCount = Number(batteryForm.cellCount)
    if (![capacityAh, nominalVoltage, cellCount].every(Number.isFinite) || capacityAh < 5 || capacityAh > 2000 || nominalVoltage < 5 || nominalVoltage > 120 || cellCount < 1 || cellCount > 32) {
      toast({
        variant: 'error',
        title: 'Invalid battery configuration',
        description: 'Capacity must be 5–2000 Ah, nominal voltage 5–120 V and cell count 1–32.',
      })
      return
    }
    updateSettings({ capacityAh, nominalVoltage, cellCount })
    if (rebuild) {
      data.simulation.reset(settings.profile, { capacityAh, nominalVoltage, cellCount })
      toast({
        variant: 'success',
        title: 'Battery configuration applied',
        description: 'Simulation history rebuilt with the new pack configuration.',
      })
    } else {
      toast({
        variant: 'success',
        title: 'Battery configuration saved',
        description: 'Calculations now use the updated pack specification.',
      })
    }
  }

  const saveThresholds = () => {
    const values = {
      tempWarning: Number(thresholdForm.tempWarning),
      tempCritical: Number(thresholdForm.tempCritical),
      socLow: Number(thresholdForm.socLow),
      socCritical: Number(thresholdForm.socCritical),
      voltageMin: Number(thresholdForm.voltageMin),
      voltageMax: Number(thresholdForm.voltageMax),
      currentHigh: Number(thresholdForm.currentHigh),
    }
    if (!Object.values(values).every(Number.isFinite)) {
      toast({ variant: 'error', title: 'Thresholds must be numeric' })
      return
    }
    if (values.tempWarning >= values.tempCritical) {
      toast({ variant: 'error', title: 'Invalid temperature thresholds', description: 'Warning temperature must be lower than critical temperature.' })
      return
    }
    if (values.socCritical >= values.socLow) {
      toast({ variant: 'error', title: 'Invalid charge thresholds', description: 'Critical SOC must be lower than the low-SOC warning.' })
      return
    }
    if (values.voltageMin >= values.voltageMax) {
      toast({ variant: 'error', title: 'Invalid voltage window', description: 'Minimum voltage must be lower than maximum voltage.' })
      return
    }
    if (values.currentHigh <= 0) {
      toast({ variant: 'error', title: 'Invalid current limit', description: 'Current limit must be greater than zero.' })
      return
    }
    updateSettings(values)
    toast({ variant: 'success', title: 'Alert thresholds updated', description: 'The rule engine will use the new limits immediately.' })
  }

  const copyEndpoint = async () => {
    try {
      await navigator.clipboard.writeText(`${getApiBase()}/api/sensors/reading`)
      toast({ variant: 'success', title: 'Ingest endpoint copied' })
    } catch {
      toast({ variant: 'error', title: 'Clipboard unavailable' })
    }
  }

  const exportAll = () => {
    downloadJson(`voltpulse-export-${new Date().toISOString().slice(0, 10)}.json`, {
      exportedAt: new Date().toISOString(),
      settings,
      source: simulationOn ? 'simulation' : 'esp32',
      sensors: data.sensors,
      alerts: alerts.alerts,
      telemetry: data.history.slice(-1000),
    })
    toast({ variant: 'success', title: 'Configuration exported', description: 'Settings, sensor states, alerts and recent telemetry saved as JSON.' })
  }

  return (
    <>
      <PageHeader
        eyebrow="Configuration · System controls"
        title="System Settings"
        description="Configure the simulation engine, battery model, alert thresholds and data source behaviour."
        meta={
          <>
            <SourceBadge source={simulationOn ? 'simulation' : data.dataSource} />
            <Badge tone="neutral">Settings persist locally</Badge>
            <Badge tone="info">7S LiFePO4 model</Badge>
          </>
        }
        actions={
          <>
            <button type="button" onClick={exportAll} className="btn-ghost">
              <Download size={15} /> Export config
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                resetSettings()
                alerts.clearAll()
                toast({ variant: 'success', title: 'Settings reset to defaults', description: 'Simulation data was rebuilt and the alert feed cleared.' })
              }}
            >
              <RotateCcw size={15} /> Reset defaults
            </button>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-2">
        <Card
          title="Simulation engine"
          subtitle="Generate realistic demo telemetry without hardware"
          icon={FlaskConical}
          action={<Badge tone={simulationOn ? 'warning' : 'neutral'} dot pulse={simulationOn}>{simulationOn ? 'RUNNING' : 'PAUSED'}</Badge>}
        >
          <div className="space-y-4">
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3.5">
              <Toggle
                checked={simulationOn}
                onChange={toggleSimulation}
                label="Simulation mode"
                description="Stream realistic sensor values into every dashboard page. All readings are labelled DEMO DATA."
              />
            </div>

            <Field label="Sample interval" hint="How often the simulator generates a new telemetry packet.">
              <select
                className="select"
                value={settings.sampleInterval}
                onChange={(event) => updateSettings({ sampleInterval: Number(event.target.value) })}
              >
                <option value={1000}>1 second — fast demo</option>
                <option value={2000}>2 seconds — balanced</option>
                <option value={5000}>5 seconds — low CPU</option>
              </select>
            </Field>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                <p className="text-[10px] uppercase tracking-[0.1em] text-ink-500">Demo history</p>
                <p className="mt-1 font-mono text-base font-semibold text-white">{data.simulation.history.length.toLocaleString()}</p>
                <p className="text-[10px] text-ink-500">samples generated</p>
              </div>
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                <p className="text-[10px] uppercase tracking-[0.1em] text-ink-500">Latest sample</p>
                <p className="mt-1 truncate font-mono text-xs font-semibold text-white">{formatDateTime(data.simulation.latest?.timestamp)}</p>
                <p className="text-[10px] text-ink-500">local simulator</p>
              </div>
            </div>

            <button
              type="button"
              className="btn-ghost w-full"
              onClick={() => {
                data.simulation.reset(settings.profile)
                toast({ variant: 'info', title: 'Demo dataset rebuilt', description: 'A fresh 30-day simulated history was generated with the current profile.' })
              }}
            >
              <RefreshCw size={14} /> Rebuild 30-day demo history
            </button>

            <div className="flex items-start gap-2 rounded-xl border border-sky-500/20 bg-sky-500/[0.05] p-3">
              <ShieldAlert size={14} className="mt-0.5 shrink-0 text-sky-300" />
              <p className="text-[10px] leading-relaxed text-sky-100/70">
                Simulation and hardware telemetry are stored separately. Disabling simulation swaps the dashboard to the live ESP32 bucket and never relabels demo values as measurements.
              </p>
            </div>
          </div>
        </Card>

        <Card
          title="Battery profile"
          subtitle="Preset conditions for the simulated pack"
          icon={BatteryCharging}
          action={<Badge tone="violet">{PROFILES[settings.profile]?.name || 'Custom'}</Badge>}
        >
          <div className="space-y-2.5">
            {Object.values(PROFILES).map((profile) => {
              const active = settings.profile === profile.key
              return (
                <button
                  key={profile.key}
                  type="button"
                  onClick={() => {
                    updateSettings({ profile: profile.key })
                    toast({
                      variant: 'info',
                      title: `${profile.name} profile selected`,
                      description: `Simulated history is being regenerated with SOH ${profile.soh}% and ${profile.cycles} cycles.`,
                    })
                  }}
                  className={`w-full rounded-xl border p-3.5 text-left transition ${
                    active
                      ? 'border-violet-400/35 bg-violet-500/[0.09] shadow-[0_0_0_1px_rgba(167,139,250,0.15)]'
                      : 'border-white/[0.07] bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-xs font-semibold ${active ? 'text-violet-200' : 'text-ink-100'}`}>{profile.name}</span>
                    {active ? <CheckCircle2 size={15} className="text-violet-300" /> : <span className="text-[9px] uppercase tracking-wider text-ink-500">Select</span>}
                  </div>
                  <p className="mt-1 text-[10px] leading-relaxed text-ink-400">{profile.description}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5 text-[9px]">
                    <span className="rounded border border-white/[0.08] bg-white/[0.03] px-1.5 py-0.5 font-mono text-ink-300">SOH {profile.soh}%</span>
                    <span className="rounded border border-white/[0.08] bg-white/[0.03] px-1.5 py-0.5 font-mono text-ink-300">{profile.cycles} cycles</span>
                    <span className="rounded border border-white/[0.08] bg-white/[0.03] px-1.5 py-0.5 font-mono text-ink-300">{profile.ambient} °C ambient</span>
                  </div>
                </button>
              )
            })}
          </div>
          <p className="mt-3 text-[10px] leading-relaxed text-ink-500">
            Switching profiles rebuilds the demo dataset. Use the Battery configuration card to change the pack size independently.
          </p>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card title="Battery configuration" subtitle="Used for SOH, capacity and lifespan calculations" icon={BatteryCharging} action={<Badge tone="info">PACK MODEL</Badge>}>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Rated capacity (Ah)" hint="Nominal usable capacity when new.">
              <input
                type="number"
                min="5"
                max="2000"
                className="input"
                value={batteryForm.capacityAh}
                onChange={(event) => setBatteryForm((prev) => ({ ...prev, capacityAh: event.target.value }))}
              />
            </Field>
            <Field label="Nominal voltage (V)" hint="Pack nominal, not charger voltage.">
              <input
                type="number"
                min="5"
                max="120"
                step="0.1"
                className="input"
                value={batteryForm.nominalVoltage}
                onChange={(event) => setBatteryForm((prev) => ({ ...prev, nominalVoltage: event.target.value }))}
              />
            </Field>
            <Field label="Cell count" hint="Series cell count for per-cell calculations.">
              <input
                type="number"
                min="1"
                max="32"
                className="input"
                value={batteryForm.cellCount}
                onChange={(event) => setBatteryForm((prev) => ({ ...prev, cellCount: event.target.value }))}
              />
            </Field>
            <Field label="Chemistry">
              <input type="text" className="input opacity-70" value="LiFePO4" readOnly />
            </Field>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
              <p className="text-[10px] uppercase tracking-[0.1em] text-ink-500">Estimated energy</p>
              <p className="mt-1 font-mono text-base font-semibold text-white">
                {formatNumber((Number(batteryForm.nominalVoltage) * Number(batteryForm.capacityAh)) / 1000, 2)} kWh
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
              <p className="text-[10px] uppercase tracking-[0.1em] text-ink-500">Per-cell nominal</p>
              <p className="mt-1 font-mono text-base font-semibold text-white">
                {formatNumber(Number(batteryForm.nominalVoltage) / Number(batteryForm.cellCount || 1), 2)} V
              </p>
            </div>
          </div>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <button type="button" onClick={() => saveBattery(false)} className="btn-ghost flex-1">
              <Save size={14} /> Save configuration
            </button>
            <button type="button" onClick={() => saveBattery(true)} className="btn-primary flex-1">
              <RefreshCw size={14} /> Save & rebuild demo
            </button>
          </div>
        </Card>

        <Card title="Alert thresholds" subtitle="Rule engine limits applied to every telemetry sample" icon={AlertTriangle} action={<Badge tone="warning">LIVE RULES</Badge>}>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Temperature warning (°C)">
              <input
                type="number"
                className="input"
                value={thresholdForm.tempWarning}
                onChange={(event) => setThresholdForm((prev) => ({ ...prev, tempWarning: event.target.value }))}
              />
            </Field>
            <Field label="Temperature critical (°C)">
              <input
                type="number"
                className="input"
                value={thresholdForm.tempCritical}
                onChange={(event) => setThresholdForm((prev) => ({ ...prev, tempCritical: event.target.value }))}
              />
            </Field>
            <Field label="Low SOC warning (%)">
              <input
                type="number"
                className="input"
                value={thresholdForm.socLow}
                onChange={(event) => setThresholdForm((prev) => ({ ...prev, socLow: event.target.value }))}
              />
            </Field>
            <Field label="Critical SOC (%)">
              <input
                type="number"
                className="input"
                value={thresholdForm.socCritical}
                onChange={(event) => setThresholdForm((prev) => ({ ...prev, socCritical: event.target.value }))}
              />
            </Field>
            <Field label="Minimum voltage (V)">
              <input
                type="number"
                step="0.1"
                className="input"
                value={thresholdForm.voltageMin}
                onChange={(event) => setThresholdForm((prev) => ({ ...prev, voltageMin: event.target.value }))}
              />
            </Field>
            <Field label="Maximum voltage (V)">
              <input
                type="number"
                step="0.1"
                className="input"
                value={thresholdForm.voltageMax}
                onChange={(event) => setThresholdForm((prev) => ({ ...prev, voltageMax: event.target.value }))}
              />
            </Field>
            <Field label="High current limit (A)">
              <input
                type="number"
                step="0.5"
                className="input"
                value={thresholdForm.currentHigh}
                onChange={(event) => setThresholdForm((prev) => ({ ...prev, currentHigh: event.target.value }))}
              />
            </Field>
            <Field label="Auto alerts">
              <div className="flex h-[42px] items-center rounded-xl border border-white/10 bg-navy-950/50 px-3.5">
                <Toggle
                  checked={settings.autoAlerts}
                  onChange={(checked) => updateSettings({ autoAlerts: checked })}
                  label=""
                  size="sm"
                />
                <span className="ml-2 text-[11px] font-semibold text-ink-200">{settings.autoAlerts ? 'Enabled' : 'Muted'}</span>
              </div>
            </Field>
          </div>
          <button type="button" onClick={saveThresholds} className="btn-primary mt-3 w-full">
            <Save size={14} /> Save thresholds
          </button>
          <p className="mt-2 text-[10px] leading-relaxed text-ink-500">
            Thresholds are applied immediately. Existing alerts remain in the feed until acknowledged or cleared.
          </p>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card title="Notification channels" subtitle="Delivery preferences for production adapters" icon={BellRing}>
          <div className="space-y-3">
            <Toggle
              checked={notifications.inApp}
              onChange={(checked) => setNotifications((prev) => ({ ...prev, inApp: checked }))}
              label="In-app alert center"
              description="Severity-coloured notifications and unread badge in the dashboard."
            />
            <div className="divider" />
            <Toggle
              checked={notifications.email}
              onChange={(checked) => setNotifications((prev) => ({ ...prev, email: checked }))}
              label="Email digest"
              description="Adapter placeholder — connect an SMTP provider on the backend."
            />
            <div className="divider" />
            <Toggle
              checked={notifications.webhook}
              onChange={(checked) => setNotifications((prev) => ({ ...prev, webhook: checked }))}
              label="Webhook / Slack"
              description="Adapter placeholder — forward alert events to an HTTP endpoint."
            />
          </div>
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-500/20 bg-amber-500/[0.05] p-3">
            <Webhook size={13} className="mt-0.5 shrink-0 text-amber-300" />
            <p className="text-[10px] leading-relaxed text-amber-100/70">
              Only in-app notifications are implemented in this build. Email and webhook toggles persist as configuration for future adapters.
            </p>
          </div>
        </Card>

        <Card
          title="Hardware connection"
          subtitle="ESP32 ingest and backend transport"
          icon={Server}
          action={<Badge tone={simulationOn ? 'warning' : data.backend.online ? 'success' : 'danger'} dot>{simulationOn ? 'STANDBY' : data.backend.online ? 'ONLINE' : 'OFFLINE'}</Badge>}
        >
          <div className="space-y-3">
            <div>
              <div className="mb-1 flex items-center justify-between">
                <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-ink-500">Ingest endpoint</p>
                <button type="button" onClick={copyEndpoint} className="inline-flex items-center gap-1 text-[10px] font-semibold text-sky-300 hover:text-sky-200">
                  <ClipboardCopy size={11} /> Copy
                </button>
              </div>
              <code className="block overflow-x-auto rounded-lg border border-white/[0.07] bg-navy-950/70 px-3 py-2.5 font-mono text-[10px] text-sky-300">
                POST {getApiBase()}/api/sensors/reading
              </code>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                <p className="text-[10px] uppercase tracking-[0.1em] text-ink-500">Socket.IO</p>
                <p className="mt-1 font-mono text-xs font-semibold text-ink-100">{data.backend.socketConnected ? 'connected' : simulationOn ? 'idle (sim)' : 'disconnected'}</p>
              </div>
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                <p className="text-[10px] uppercase tracking-[0.1em] text-ink-500">Last packet</p>
                <p className="mt-1 truncate font-mono text-xs font-semibold text-ink-100">{formatDateTime(data.reading?.timestamp)}</p>
              </div>
            </div>
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3 text-[10px] leading-relaxed text-ink-400">
              <p className="font-semibold text-ink-200">Start the backend</p>
              <code className="mt-1 block font-mono text-[10px] text-emerald-300">npm run server</code>
              <p className="mt-1">Then connect the ESP32 or send a POST request. Simulation must be off to view live hardware data.</p>
            </div>
            {!simulationOn && data.backend.error ? (
              <p className="font-mono text-[10px] text-red-300">{data.backend.error}</p>
            ) : null}
          </div>
        </Card>
      </div>

      <Card
        title="Data management"
        subtitle="Export, reset and isolate demo versus hardware telemetry"
        icon={Database}
        className="mt-4"
      >
        <div className="grid gap-3 md:grid-cols-3">
          <button type="button" onClick={exportAll} className="flex items-start gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5 text-left transition hover:border-white/20 hover:bg-white/[0.04]">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-sky-500/25 bg-sky-500/10 text-sky-300">
              <Download size={16} />
            </span>
            <span>
              <span className="block text-xs font-semibold text-ink-100">Export everything</span>
              <span className="mt-0.5 block text-[10px] leading-relaxed text-ink-500">Configuration, sensor states, alerts and the latest 1,000 telemetry samples.</span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              data.simulation.reset(settings.profile)
              toast({ variant: 'info', title: 'Simulation data reset', description: 'A new 30-day demo history is ready.' })
            }}
            className="flex items-start gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5 text-left transition hover:border-white/20 hover:bg-white/[0.04]"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-violet-500/25 bg-violet-500/10 text-violet-300">
              <FlaskConical size={16} />
            </span>
            <span>
              <span className="block text-xs font-semibold text-ink-100">Reset demo dataset</span>
              <span className="mt-0.5 block text-[10px] leading-relaxed text-ink-500">Rebuild the simulated history without changing hardware data.</span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              resetSettings()
              alerts.clearAll()
              toast({ variant: 'warning', title: 'Factory defaults restored', description: 'All settings were reset and alerts cleared.' })
            }}
            className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/[0.04] p-3.5 text-left transition hover:border-red-500/35 hover:bg-red-500/[0.08]"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-red-500/25 bg-red-500/10 text-red-300">
              <RotateCcw size={16} />
            </span>
            <span>
              <span className="block text-xs font-semibold text-red-200">Reset all settings</span>
              <span className="mt-0.5 block text-[10px] leading-relaxed text-ink-500">Restore defaults, rebuild simulation data and clear alerts.</span>
            </span>
          </button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px] text-ink-500">
          <Settings2 size={12} /> Settings are stored in your browser (localStorage) and never sent to a server.
          <span className="hidden sm:inline">·</span>
          <Gauge size={12} /> Profile: {PROFILES[settings.profile]?.name}
          <span className="hidden sm:inline">·</span>
          <Thermometer size={12} /> Sample interval: {settings.sampleInterval / 1000}s
        </div>
      </Card>
    </>
  )
}
