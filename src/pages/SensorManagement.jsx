import { useMemo } from 'react'
import {
  CheckCircle2,
  ClipboardCopy,
  Cpu,
  Database,
  FlaskConical,
  HeartPulse,
  Info,
  PlugZap,
  Radio,
  RefreshCw,
  Server,
  ShieldCheck,
  Wifi,
  WifiOff,
} from 'lucide-react'
import { useDashboard } from '../context/DashboardContext.jsx'
import { useToast } from '../components/ui/ToastProvider.jsx'
import { useRelativeTime } from '../hooks/useRelativeTime.js'
import PageHeader from '../components/ui/PageHeader.jsx'
import Card from '../components/ui/Card.jsx'
import SensorCard from '../components/SensorCard.jsx'
import Badge from '../components/ui/Badge.jsx'
import Toggle from '../components/ui/Toggle.jsx'
import SourceBadge from '../components/ui/SourceBadge.jsx'
import { getApiBase } from '../services/api.js'
import { formatDateTime } from '../services/format.js'

const PAYLOAD = `{
  "deviceId": "esp32-battery-monitor",
  "voltage": 25.84,
  "current": -8.42,
  "temperature": 31.6,
  "soc": 68.4,
  "soh": 96.1,
  "cycleCount": 218,
  "status": "discharging",
  "timestamp": 1730000000000
}`

function formatUptime(seconds) {
  if (!Number.isFinite(seconds)) return '—'
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  if (hours > 24) return `${Math.floor(hours / 24)}d ${hours % 24}h`
  return `${hours}h ${minutes}m`
}

export default function SensorManagement() {
  const { data } = useDashboard()
  const { toast } = useToast()
  const { sensors, simulationOn, sensorOverrides, toggleSensor, resetSensors, backend, retryConnection, reading } = data
  const apiBase = getApiBase()
  const lastCheck = useRelativeTime(backend.lastCheck, 5000)
  const lastPacket = useRelativeTime(reading?.timestamp, 5000)

  const connectedCount = sensors.filter((sensor) => sensor.status === 'connected').length
  const offlineSensors = sensors.filter((sensor) => sensor.status === 'disconnected')

  const transportState = useMemo(() => {
    if (simulationOn) {
      return {
        tone: 'warning',
        label: 'STANDBY',
        title: 'Hardware transport idle',
        description: 'Simulation mode is active. The backend is not required while demo data is streaming.',
      }
    }
    if (backend.online) {
      return {
        tone: 'success',
        label: 'ONLINE',
        title: 'Backend reachable',
        description: backend.deviceConnected
          ? 'ESP32 heartbeat detected. Live telemetry is streaming to the dashboard.'
          : 'Backend reachable but no recent ESP32 heartbeat. Waiting for device telemetry.',
      }
    }
    return {
      tone: 'danger',
      label: 'OFFLINE',
      title: 'Backend unreachable',
      description: 'Start the Node.js backend with “npm run server” and power the ESP32 gateway.',
    }
  }, [simulationOn, backend])

  const copyText = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text)
      toast({ variant: 'success', title: `${label} copied` })
    } catch {
      try {
        const textarea = document.createElement('textarea')
        textarea.value = text
        document.body.appendChild(textarea)
        textarea.select()
        document.execCommand('copy')
        textarea.remove()
        toast({ variant: 'success', title: `${label} copied` })
      } catch {
        toast({ variant: 'error', title: 'Clipboard unavailable', description: 'Select and copy the text manually.' })
      }
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Edge stack · Device management"
        title="Sensor Management"
        description="Monitor the ESP32 gateway, individual sensor links and the backend transport. Simulate faults without touching real hardware."
        meta={
          <>
            <SourceBadge source={simulationOn ? 'simulation' : data.dataSource} />
            <Badge tone={connectedCount === sensors.length ? 'success' : 'danger'} dot pulse>
              {connectedCount}/{sensors.length} links online
            </Badge>
            {offlineSensors.length ? <Badge tone="danger">{offlineSensors.length} faults</Badge> : null}
          </>
        }
        actions={
          <>
            <button
              type="button"
              onClick={() => {
                retryConnection()
                toast({ variant: 'info', title: 'Connection retry requested', description: 'Health probe and Socket.IO transport are reconnecting.' })
              }}
              className="btn-ghost"
            >
              <RefreshCw size={15} className={backend.checking ? 'animate-spin' : ''} /> Retry connection
            </button>
            <button
              type="button"
              onClick={() => {
                resetSensors()
                toast({ variant: 'success', title: 'Simulated faults cleared', description: 'All sensors restored to connected state.' })
              }}
              className="btn-primary"
              disabled={!Object.keys(sensorOverrides).length}
            >
              <CheckCircle2 size={15} /> Restore all sensors
            </button>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-3">
        <Card
          title="ESP32 gateway & backend"
          subtitle="Socket.IO transport and Express health"
          icon={Server}
          className="xl:col-span-2"
          action={
            <Badge tone={transportState.tone} dot pulse={transportState.tone === 'success' || transportState.tone === 'warning'}>
              {transportState.label}
            </Badge>
          }
        >
          <div className={`mb-3 flex items-start gap-3 rounded-xl border p-3.5 ${
            transportState.tone === 'success'
              ? 'border-emerald-500/25 bg-emerald-500/[0.06]'
              : transportState.tone === 'warning'
                ? 'border-amber-500/25 bg-amber-500/[0.06]'
                : 'border-red-500/25 bg-red-500/[0.06]'
          }`}>
            <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg border ${
              transportState.tone === 'success'
                ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300'
                : transportState.tone === 'warning'
                  ? 'border-amber-500/25 bg-amber-500/10 text-amber-300'
                  : 'border-red-500/25 bg-red-500/10 text-red-300'
            }`}>
              {transportState.tone === 'success' ? <Wifi size={15} /> : transportState.tone === 'warning' ? <FlaskConical size={15} /> : <WifiOff size={15} />}
            </span>
            <div>
              <p className="text-xs font-semibold text-white">{transportState.title}</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-ink-300">{transportState.description}</p>
              {!simulationOn && backend.error ? (
                <p className="mt-1 font-mono text-[10px] text-red-300">{backend.error}</p>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {[
              { label: 'HTTP API', value: simulationOn ? 'standby' : backend.online ? 'reachable' : 'offline', icon: Server },
              { label: 'Socket.IO', value: backend.socketConnected ? 'connected' : simulationOn ? 'idle' : 'disconnected', icon: Radio },
              { label: 'Device heartbeat', value: backend.deviceConnected ? 'active' : 'waiting', icon: HeartPulse },
              { label: 'Packets stored', value: (backend.readings || 0).toLocaleString(), icon: Database },
              { label: 'Last health probe', value: backend.lastCheck ? lastCheck : '—', icon: RefreshCw },
              { label: 'Backend uptime', value: formatUptime(backend.uptime), icon: Cpu },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                <p className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-ink-500">
                  <item.icon size={11} /> {item.label}
                </p>
                <p className="mt-1 truncate font-mono text-xs font-semibold text-ink-100">{item.value}</p>
              </div>
            ))}
          </div>

          <div className="mt-3">
            <div className="mb-1.5 flex items-center justify-between">
              <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-ink-500">Ingest endpoint</p>
              <button
                type="button"
                onClick={() => copyText(`${apiBase}/api/sensors/reading`, 'Endpoint URL')}
                className="inline-flex items-center gap-1 text-[10px] font-semibold text-sky-300 hover:text-sky-200"
              >
                <ClipboardCopy size={11} /> Copy
              </button>
            </div>
            <code className="block overflow-x-auto rounded-lg border border-white/[0.07] bg-navy-950/70 px-3 py-2.5 font-mono text-[11px] text-sky-300">
              POST {apiBase}/api/sensors/reading
            </code>
          </div>
        </Card>

        <Card title="Sensor link health" subtitle="Live connection overview" icon={Radio}>
          <div className="mb-4 flex items-center justify-center">
            <div className="relative grid h-28 w-28 place-items-center rounded-full border border-white/10 bg-navy-950/50">
              <div className="absolute inset-3 rounded-full border border-emerald-500/20" />
              <div className="absolute inset-6 rounded-full border border-sky-500/15" />
              <div className="relative text-center">
                <p className="font-display text-3xl font-semibold text-white">{connectedCount}</p>
                <p className="text-[9px] uppercase tracking-[0.16em] text-ink-500">of {sensors.length} online</p>
              </div>
              {sensors.map((sensor, index) => {
                const angle = (index / sensors.length) * Math.PI * 2 - Math.PI / 2
                const x = 50 + Math.cos(angle) * 38
                const y = 50 + Math.sin(angle) * 38
                return (
                  <span
                    key={sensor.id}
                    className={`absolute h-2.5 w-2.5 rounded-full border-2 border-navy-900 ${
                      sensor.status === 'connected' ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]' : 'bg-red-500'
                    }`}
                    style={{ left: `${x}%`, top: `${y}%`, transform: 'translate(-50%, -50%)' }}
                    title={`${sensor.name}: ${sensor.status}`}
                  />
                )
              })}
            </div>
          </div>
          <div className="space-y-2">
            {sensors.map((sensor) => (
              <div key={sensor.id} className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.05] bg-white/[0.02] px-2.5 py-2">
                <span className="truncate text-[10px] text-ink-300">{sensor.name}</span>
                <Badge tone={sensor.status === 'connected' ? 'success' : 'danger'} dot>
                  {sensor.status === 'connected' ? 'Online' : 'Offline'}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="mt-4">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">Connected devices</h2>
            <p className="text-xs text-ink-400">All sensors are independent links on the ESP32 controller.</p>
          </div>
          <Badge tone={simulationOn ? 'warning' : 'info'} icon={simulationOn ? FlaskConical : PlugZap}>
            {simulationOn ? 'Simulated devices' : 'Hardware devices'}
          </Badge>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {sensors.map((sensor) => (
            <SensorCard
              key={sensor.id}
              sensor={sensor}
              simulationOn={simulationOn}
              onToggle={toggleSensor}
            />
          ))}
        </div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card title="Fault injection" subtitle="Demo-only: take sensor links offline to test alerts." icon={ShieldCheck}>
          <div className="space-y-3">
            {sensors.map((sensor) => (
              <Toggle
                key={sensor.id}
                checked={!sensorOverrides[sensor.id]}
                onChange={() => toggleSensor(sensor.id)}
                disabled={!simulationOn}
                label={sensor.name}
                description={
                  simulationOn
                    ? sensorOverrides[sensor.id]
                      ? 'Simulated fault active — link is offline.'
                      : 'Link online in simulation.'
                    : 'Fault injection is disabled while live hardware mode is active.'
                }
              />
            ))}
          </div>
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-500/20 bg-amber-500/[0.05] p-3">
            <Info size={14} className="mt-0.5 shrink-0 text-amber-300" />
            <p className="text-[10px] leading-relaxed text-amber-100/70">
              Simulated faults never affect the hardware stream. In simulation mode, the rule engine raises sensor-disconnection alerts after the link has been down for one sample.
            </p>
          </div>
        </Card>

        <Card title="ESP32 integration" subtitle="POST JSON telemetry or subscribe over Socket.IO" icon={PlugZap}>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-ink-500">Telemetry payload</p>
            <button
              type="button"
              onClick={() => copyText(PAYLOAD, 'Telemetry payload')}
              className="inline-flex items-center gap-1 text-[10px] font-semibold text-sky-300 hover:text-sky-200"
            >
              <ClipboardCopy size={11} /> Copy JSON
            </button>
          </div>
          <pre className="scroll-thin max-h-[265px] overflow-auto rounded-xl border border-white/[0.07] bg-navy-950/70 p-3 font-mono text-[10px] leading-relaxed text-ink-300">
            {PAYLOAD}
          </pre>
          <div className="mt-3 grid gap-2 text-[10px] leading-relaxed text-ink-400">
            <p>
              <span className="font-semibold text-ink-200">Endpoint:</span> POST /api/sensors/reading · optional heartbeat POST /api/sensors/heartbeat
            </p>
            <p>
              <span className="font-semibold text-ink-200">Socket event:</span> <code className="font-mono text-sky-300">battery:reading</code> broadcast to every connected dashboard.
            </p>
            <p>
              <span className="font-semibold text-ink-200">Health:</span> GET /api/health · latest GET /api/sensors/latest · history GET /api/sensors/history?limit=500
            </p>
          </div>
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.05] p-3">
            <ShieldCheck size={14} className="shrink-0 text-emerald-300" />
            <p className="text-[10px] leading-relaxed text-emerald-100/70">
              Hardware readings are stamped with source = “esp32”. Demo history is kept in a separate bucket and can never be mistaken for a live measurement.
            </p>
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Simulation source', value: simulationOn ? 'Active' : 'Idle', hint: simulationOn ? 'Demo readings updating' : 'No demo stream' },
          { label: 'Hardware source', value: simulationOn ? 'Standby' : backend.socketConnected ? 'Connected' : 'Waiting', hint: backend.deviceConnected ? 'ESP32 heartbeat active' : 'No device heartbeat' },
          { label: 'Last dashboard packet', value: reading ? lastPacket : 'never', hint: formatDateTime(reading?.timestamp) },
          { label: 'Data separation', value: 'Enforced', hint: 'Simulation and ESP32 histories never merge' },
        ].map((item) => (
          <div key={item.label} className="panel p-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-500">{item.label}</p>
            <p className="mt-1 font-display text-lg font-semibold text-white">{item.value}</p>
            <p className="mt-0.5 text-[10px] text-ink-500">{item.hint}</p>
          </div>
        ))}
      </div>
    </>
  )
}
