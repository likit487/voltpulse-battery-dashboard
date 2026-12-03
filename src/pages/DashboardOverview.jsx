import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BatteryCharging,
  BatteryMedium,
  Bell,
  Download,
  FlaskConical,
  HeartPulse,
  Hourglass,
  Radio,
  Thermometer,
  TrendingDown,
} from 'lucide-react'
import { useDashboard } from '../context/DashboardContext.jsx'
import { usePeriodData } from '../hooks/usePeriodData.js'
import { useRelativeTime } from '../hooks/useRelativeTime.js'
import { useToast } from '../components/ui/ToastProvider.jsx'
import PageHeader from '../components/ui/PageHeader.jsx'
import StatCard from '../components/StatCard.jsx'
import BatteryVisualization from '../components/BatteryVisualization.jsx'
import LiveParameters from '../components/LiveParameters.jsx'
import Card from '../components/ui/Card.jsx'
import ChartCard from '../components/ui/ChartCard.jsx'
import SourceBadge from '../components/ui/SourceBadge.jsx'
import Badge from '../components/ui/Badge.jsx'
import AlertCard from '../components/AlertCard.jsx'
import { SensorSummary } from '../components/SensorCard.jsx'
import TemperatureChart from '../charts/TemperatureChart.jsx'
import PerformanceChart from '../charts/PerformanceChart.jsx'
import PeriodSelector from '../components/ui/PeriodSelector.jsx'
import { CONDITION_META, downloadJson, formatDateTime, formatNumber } from '../services/format.js'
import { estimateLifespan } from '../services/analytics.js'

export default function DashboardOverview() {
  const { data, alerts } = useDashboard()
  const { toast } = useToast()
  const { reading, history, settings, simulationOn, setSimulationEnabled, sensors, dataSource } = data
  const { period, setPeriod, points, data: chartData } = usePeriodData(history, '24h')
  const lastUpdated = useRelativeTime(data.lastUpdated, 5000)

  const condition = reading?.condition || '—'
  const conditionMeta = CONDITION_META[condition] || CONDITION_META.Good
  const lifespan = useMemo(
    () => estimateLifespan({ history, settings, reading }),
    [history, settings, reading],
  )

  const spark = useMemo(
    () => ({
      soh: points.map((point) => ({ value: point.soh })),
      soc: points.map((point) => ({ value: point.soc })),
      temperature: points.map((point) => ({ value: point.temperature })),
    }),
    [points],
  )

  const recentAlerts = alerts.alerts.slice(0, 3)

  const exportSnapshot = () => {
    downloadJson(`voltpulse-snapshot-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.json`, {
      exportedAt: new Date().toISOString(),
      dataSource,
      isDemo: simulationOn,
      reading,
      settings,
      sensors,
      alerts: alerts.alerts.slice(0, 20),
      telemetrySample: history.slice(-300),
    })
    toast({
      variant: 'success',
      title: 'Snapshot exported',
      description: 'Dashboard snapshot downloaded as JSON, including the data source label.',
    })
  }

  const toggleSimulation = () => {
    setSimulationEnabled(!simulationOn)
    toast({
      variant: simulationOn ? 'warning' : 'info',
      title: simulationOn ? 'Simulation paused' : 'Simulation resumed',
      description: simulationOn
        ? 'Live demo data stopped. The dashboard is waiting for ESP32 telemetry.'
        : 'Realistic demo readings are being generated again — clearly labelled DEMO DATA.',
    })
  }

  return (
    <>
      <PageHeader
        eyebrow="Operations · Real-time overview"
        title="Battery Intelligence Overview"
        description="Live health, charge and thermal state for the 7S LiFePO4 pack. Every panel updates automatically and clearly labels its data source."
        meta={
          <>
            <SourceBadge source={simulationOn ? 'simulation' : dataSource} />
            <Badge tone="neutral" dot={Boolean(data.lastUpdated)}>
              Updated {lastUpdated}
            </Badge>
            <Badge tone={condition === 'Excellent' ? 'success' : condition === 'Good' ? 'info' : condition === 'Fair' ? 'warning' : 'danger'}>
              {condition}
            </Badge>
          </>
        }
        actions={
          <>
            <button type="button" onClick={toggleSimulation} className="btn-ghost">
              {simulationOn ? <FlaskConical size={15} /> : <Radio size={15} />}
              {simulationOn ? 'Pause simulation' : 'Start simulation'}
            </button>
            <button type="button" onClick={exportSnapshot} className="btn-primary">
              <Download size={15} />
              Export snapshot
            </button>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <BatteryVisualization reading={reading} source={simulationOn ? 'simulation' : dataSource} settings={settings} />
        </div>
        <div className="grid grid-cols-2 gap-3 xl:col-span-5">
          <StatCard
            label="State of health"
            value={reading ? formatNumber(reading.soh, 1) : '—'}
            unit="%"
            icon={HeartPulse}
            tone={condition === 'Excellent' ? 'emerald' : condition === 'Good' ? 'sky' : condition === 'Fair' ? 'amber' : 'red'}
            badge={
              <Badge
                tone={condition === 'Excellent' ? 'success' : condition === 'Good' ? 'info' : condition === 'Fair' ? 'warning' : 'danger'}
              >
                {condition}
              </Badge>
            }
            caption="Capacity retention vs. rated capacity"
            progress={reading?.soh ?? 0}
            sparkData={spark.soh}
          />
          <StatCard
            label="State of charge"
            value={reading ? formatNumber(reading.soc, 1) : '—'}
            unit="%"
            icon={BatteryMedium}
            tone="sky"
            caption={reading ? (reading.status === 'charging' ? 'Charging in progress' : reading.status === 'discharging' ? 'Discharging under load' : 'Idle at rest') : 'Waiting for telemetry'}
            progress={reading?.soc ?? 0}
            sparkData={spark.soc}
          />
          <StatCard
            label="Remaining lifespan"
            value={lifespan.available ? formatNumber(lifespan.remainingYears, 1) : '—'}
            unit="est. years"
            icon={Hourglass}
            tone="violet"
            badge={<Badge tone="violet">ESTIMATE</Badge>}
            caption={
              lifespan.available
                ? `${Math.round(lifespan.remainingCycles).toLocaleString()} cycles left · ${lifespan.confidence} confidence`
                : 'Insufficient history for projection'
            }
          />
          <StatCard
            label="Degradation"
            value={reading ? formatNumber(Math.max(0, 100 - reading.soh), 2) : '—'}
            unit="%"
            icon={TrendingDown}
            tone="amber"
            caption={`${reading ? Math.round(reading.cycleCount).toLocaleString() : '—'} cycles logged`}
            progress={reading ? Math.max(0, 100 - reading.soh) : 0}
          />
        </div>
      </div>

      <Card
        title="Live battery parameters"
        subtitle="Voltage, current, temperature and power update with every telemetry packet."
        icon={BatteryCharging}
        className="mt-4"
        action={<SourceBadge source={simulationOn ? 'simulation' : dataSource} />}
        bodyClassName="p-4"
      >
        <LiveParameters reading={reading} settings={settings} />
      </Card>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <ChartCard
          title="Temperature trend"
          subtitle={`Pack thermal history · ${period === '1h' ? 'last hour' : period === '24h' ? 'last 24 hours' : period === '7d' ? 'last 7 days' : 'last 30 days'}`}
          icon={Thermometer}
          className="xl:col-span-2"
          action={<PeriodSelector value={period} onChange={setPeriod} />}
          source={simulationOn ? 'simulation' : dataSource}
          footer={
            <>
              <span>Warning {settings.tempWarning} °C · Critical {settings.tempCritical} °C</span>
              <span className="font-mono">
                Now {reading ? `${formatNumber(reading.temperature, 1)} °C` : '—'}
              </span>
            </>
          }
        >
          <TemperatureChart data={chartData} period={period} thresholds={settings} height={248} />
        </ChartCard>

        <Card
          title="Active alerts"
          subtitle="Threshold breaches and hardware faults"
          icon={Bell}
          action={
            <Link to="/alerts" className="text-[11px] font-semibold text-emerald-300 hover:text-emerald-200">
              View all
            </Link>
          }
          bodyClassName="p-3.5"
        >
          <div className="mb-3 flex gap-2">
            <Badge tone="danger">{alerts.counts.critical} critical</Badge>
            <Badge tone="warning">{alerts.counts.warning} warning</Badge>
            <Badge tone="info">{alerts.counts.unread} unread</Badge>
          </div>
          {recentAlerts.length ? (
            <div className="space-y-2">
              {recentAlerts.map((alert) => (
                <AlertCard key={alert.id} alert={alert} compact onAcknowledge={alerts.acknowledge} />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.05] px-4 py-8 text-center">
              <span className="grid h-9 w-9 place-items-center rounded-full border border-emerald-500/25 bg-emerald-500/10 text-emerald-300">
                <Bell size={16} />
              </span>
              <p className="text-xs font-semibold text-emerald-200">No active alerts</p>
              <p className="text-[11px] text-ink-400">All monitored parameters are within configured limits.</p>
            </div>
          )}
          <Link
            to="/alerts"
            className="mt-3 flex items-center justify-center gap-1.5 rounded-lg border border-white/[0.07] bg-white/[0.02] py-2 text-[11px] font-semibold text-ink-300 transition hover:bg-white/[0.05] hover:text-white"
          >
            Open alert center <ArrowRight size={12} />
          </Link>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <ChartCard
          title="Charge & discharge performance"
          subtitle="Positive currents charge the pack, negative currents deliver load."
          icon={BatteryCharging}
          className="xl:col-span-2"
          action={<PeriodSelector value={period} onChange={setPeriod} />}
          source={simulationOn ? 'simulation' : dataSource}
          footer={
            <>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-400" /> Charging
                <span className="ml-2 h-2 w-2 rounded-full bg-amber-400" /> Discharging
              </span>
              <span>Peak {reading ? `${formatNumber(Math.abs(reading.current), 2)} A` : '—'}</span>
            </>
          }
        >
          <PerformanceChart data={chartData} period={period} height={240} />
        </ChartCard>

        <Card
          title="Sensor connectivity"
          subtitle="ESP32 edge stack and BMS links"
          icon={Radio}
          action={
            <Link to="/sensors" className="text-[11px] font-semibold text-emerald-300 hover:text-emerald-200">
              Manage
            </Link>
          }
          bodyClassName="p-3.5"
        >
          <SensorSummary sensors={sensors} />
          <div className="mt-3 flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5 text-[10px]">
            <span className="text-ink-400">Pack condition</span>
            <span className={`font-semibold ${conditionMeta.text}`}>{condition}</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-[10px] text-ink-500">
            <span>Telemetry timestamp</span>
            <span className="font-mono">{formatDateTime(reading?.timestamp)}</span>
          </div>
        </Card>
      </div>
    </>
  )
}
