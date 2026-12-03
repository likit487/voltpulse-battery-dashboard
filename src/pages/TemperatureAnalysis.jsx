import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  CheckCircle2,
  Flame,
  Minus,
  Settings2,
  ShieldAlert,
  SlidersHorizontal,
  Thermometer,
  TrendingUp,
} from 'lucide-react'
import { useDashboard } from '../context/DashboardContext.jsx'
import { usePeriodData } from '../hooks/usePeriodData.js'
import PageHeader from '../components/ui/PageHeader.jsx'
import Card from '../components/ui/Card.jsx'
import ChartCard from '../components/ui/ChartCard.jsx'
import StatCard from '../components/StatCard.jsx'
import PeriodSelector from '../components/ui/PeriodSelector.jsx'
import SourceBadge from '../components/ui/SourceBadge.jsx'
import Badge from '../components/ui/Badge.jsx'
import TemperatureChart from '../charts/TemperatureChart.jsx'
import { clamp, downsample, filterHistoryByPeriod, formatDateTime, formatNumber } from '../services/format.js'
import { summarizeHistory } from '../services/analytics.js'

function ThermalEnvelope({ temperature, settings }) {
  const maxScale = 80
  const position = clamp(((temperature ?? 0) / maxScale) * 100, 0, 100)
  const warningPct = (settings.tempWarning / maxScale) * 100
  const criticalPct = (settings.tempCritical / maxScale) * 100

  const critical = temperature !== null && temperature >= settings.tempCritical
  const warning = temperature !== null && temperature >= settings.tempWarning && !critical

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Current probe reading</p>
          <p className={`font-display text-4xl font-semibold tracking-tight ${critical ? 'text-red-300' : warning ? 'text-amber-300' : 'text-emerald-300'}`}>
            {temperature !== null ? formatNumber(temperature, 1) : '—'}
            <span className="ml-1 text-base font-medium text-ink-400">°C</span>
          </p>
        </div>
        <Badge tone={critical ? 'danger' : warning ? 'warning' : 'success'} dot pulse>
          {critical ? 'Critical' : warning ? 'Warning' : 'Nominal'}
        </Badge>
      </div>

      <div>
        <div className="relative mb-2 flex h-3 overflow-hidden rounded-full border border-white/10">
          <div className="h-full bg-emerald-500/55" style={{ width: `${warningPct}%` }} />
          <div className="h-full bg-amber-500/65" style={{ width: `${criticalPct - warningPct}%` }} />
          <div className="h-full flex-1 bg-red-500/65" />
          {temperature !== null ? (
            <span
              className="absolute top-1/2 h-5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.8)]"
              style={{ left: `${position}%` }}
            />
          ) : null}
        </div>
        <div className="flex justify-between text-[9px] text-ink-500">
          <span>0 °C</span>
          <span className="text-amber-400/80">{settings.tempWarning} °C warn</span>
          <span className="text-red-400/80">{settings.tempCritical} °C crit</span>
          <span>{maxScale} °C</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
          <p className="text-[10px] uppercase tracking-[0.1em] text-ink-500">Headroom to critical</p>
          <p className="mt-1 font-mono text-base font-semibold text-white">
            {temperature !== null ? `${formatNumber(Math.max(0, settings.tempCritical - temperature), 1)} °C` : '—'}
          </p>
        </div>
        <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
          <p className="text-[10px] uppercase tracking-[0.1em] text-ink-500">Sensor</p>
          <p className="mt-1 font-mono text-base font-semibold text-white">DS18B20</p>
        </div>
      </div>

      <div className="rounded-xl border border-white/[0.07] bg-navy-950/50 p-3.5">
        <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-400">Thermal rules</p>
        <ul className="space-y-1.5 text-[11px] text-ink-300">
          <li className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Below {settings.tempWarning} °C — nominal operation
          </li>
          <li className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" /> {settings.tempWarning}–{settings.tempCritical} °C — reduce load / improve cooling
          </li>
          <li className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-red-400" /> Above {settings.tempCritical} °C — stop charging immediately
          </li>
        </ul>
      </div>
    </div>
  )
}

export default function TemperatureAnalysis() {
  const { data } = useDashboard()
  const { reading, history, settings, simulationOn, dataSource } = data
  const { period, setPeriod, points, data: chartData, referenceTime } = usePeriodData(history, '24h')

  const stats = summarizeHistory(points, 'temperature')
  const current = reading?.temperature ?? null
  const temperatureSpark = useMemo(() => points.map((point) => ({ value: point.temperature })), [points])
  const realtimeData = useMemo(
    () => downsample(filterHistoryByPeriod(history, '1h', referenceTime), 140),
    [history, referenceTime],
  )

  const temperatureEvents = useMemo(() => {
    const seen = new Set()
    const events = []
    for (let i = points.length - 1; i >= 0; i -= 1) {
      const point = points[i]
      if (point.temperature < settings.tempWarning) continue
      const bucket = Math.floor(point.timestamp / 300000)
      if (seen.has(bucket)) continue
      seen.add(bucket)
      events.push(point)
      if (events.length >= 7) break
    }
    return events
  }, [points, settings.tempWarning])

  const isCritical = current !== null && current >= settings.tempCritical
  const isWarning = current !== null && current >= settings.tempWarning && !isCritical
  const historicalCritical = stats.max !== null && stats.max >= settings.tempCritical

  const banner = isCritical
    ? {
        tone: 'border-red-500/30 bg-red-500/[0.08]',
        icon: Flame,
        iconTone: 'border-red-500/30 bg-red-500/15 text-red-300',
        title: 'Critical temperature alert',
        text: `Pack temperature is ${formatNumber(current, 1)} °C — above the ${settings.tempCritical} °C critical threshold. Stop charging, disconnect heavy loads and allow the pack to cool in a ventilated area.`,
      }
    : isWarning
      ? {
          tone: 'border-amber-500/30 bg-amber-500/[0.07]',
          icon: AlertTriangle,
          iconTone: 'border-amber-500/30 bg-amber-500/15 text-amber-300',
          title: 'High-temperature warning',
          text: `Pack temperature is ${formatNumber(current, 1)} °C. Reduce charge/discharge rate and verify cooling airflow. Critical threshold is ${settings.tempCritical} °C.`,
        }
      : historicalCritical
        ? {
            tone: 'border-amber-500/20 bg-amber-500/[0.05]',
            icon: ShieldAlert,
            iconTone: 'border-amber-500/25 bg-amber-500/10 text-amber-300',
            title: 'High-temperature events recorded',
            text: `The current reading is nominal, but the selected period contains a peak of ${formatNumber(stats.max, 1)} °C. Review the historical events below.`,
          }
        : {
            tone: 'border-emerald-500/25 bg-emerald-500/[0.06]',
            icon: CheckCircle2,
            iconTone: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300',
            title: 'Thermal envelope nominal',
            text: `All readings in this window remain below the ${settings.tempWarning} °C warning threshold.`,
          }
  const BannerIcon = banner.icon

  return (
    <>
      <PageHeader
        eyebrow="Thermal intelligence · DS18B20"
        title="Temperature Analysis"
        description="Monitor pack heat in real time, investigate historical thermal events and catch dangerous conditions early."
        meta={
          <>
            <SourceBadge source={simulationOn ? 'simulation' : dataSource} />
            <Badge tone="warning">Warn ≥ {settings.tempWarning} °C</Badge>
            <Badge tone="danger">Critical ≥ {settings.tempCritical} °C</Badge>
          </>
        }
        actions={
          <>
            <PeriodSelector value={period} onChange={setPeriod} />
            <Link to="/settings" className="btn-ghost">
              <Settings2 size={15} /> Thresholds
            </Link>
          </>
        }
      />

      <div className={`mb-4 flex items-start gap-3 rounded-xl border px-4 py-3.5 ${banner.tone}`}>
        <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg border ${banner.iconTone}`}>
          <BannerIcon size={15} />
        </span>
        <div>
          <p className="text-xs font-semibold text-white">{banner.title}</p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-ink-300">{banner.text}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Current temperature"
          value={current !== null ? formatNumber(current, 1) : '—'}
          unit="°C"
          icon={Thermometer}
          tone={isCritical ? 'red' : isWarning ? 'amber' : 'emerald'}
          caption={`${(isCritical ? 'Critical' : isWarning ? 'Warning' : 'Nominal')} · live probe`}
          sparkData={temperatureSpark}
        />
        <StatCard
          label="Minimum"
          value={stats.min !== null ? formatNumber(stats.min, 1) : '—'}
          unit="°C"
          icon={Minus}
          tone="sky"
          caption="Lowest sample in selected period"
        />
        <StatCard
          label="Maximum"
          value={stats.max !== null ? formatNumber(stats.max, 1) : '—'}
          unit="°C"
          icon={TrendingUp}
          tone={stats.max !== null && stats.max >= settings.tempCritical ? 'red' : 'amber'}
          caption="Peak sample in selected period"
        />
        <StatCard
          label="Average"
          value={stats.avg !== null ? formatNumber(stats.avg, 1) : '—'}
          unit="°C"
          icon={SlidersHorizontal}
          tone="violet"
          caption="Mean temperature across selected period"
        />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <ChartCard
          title="Real-time temperature"
          subtitle="Rolling 1-hour stream with warning and critical reference lines."
          icon={Thermometer}
          className="xl:col-span-2"
          source={simulationOn ? 'simulation' : dataSource}
          footer={
            <>
              <span>Updates every {Math.round(settings.sampleInterval / 1000)}s in simulation</span>
              <span className="font-mono">{realtimeData.length} live samples</span>
            </>
          }
          action={<Badge tone="info" dot pulse>LIVE</Badge>}
        >
          <TemperatureChart data={realtimeData} period="1h" thresholds={settings} height={270} />
        </ChartCard>

        <Card title="Thermal envelope" subtitle="Threshold headroom and probe status" icon={ShieldAlert}>
          <ThermalEnvelope temperature={current} settings={settings} />
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <ChartCard
          title="Historical temperature"
          subtitle="Use the brush to zoom into thermal events across the selected period."
          icon={TrendingUp}
          className="xl:col-span-2"
          action={<PeriodSelector value={period} onChange={setPeriod} />}
          source={simulationOn ? 'simulation' : dataSource}
        >
          <TemperatureChart data={chartData} period={period} thresholds={settings} height={270} brush />
        </ChartCard>

        <Card
          title="High-temperature events"
          subtitle="Warning threshold breaches in this period"
          icon={Flame}
          action={<Badge tone={temperatureEvents.length ? 'warning' : 'success'}>{temperatureEvents.length} events</Badge>}
          bodyClassName="p-3.5"
        >
          {temperatureEvents.length ? (
            <div className="space-y-2">
              {temperatureEvents.map((event) => {
                const critical = event.temperature >= settings.tempCritical
                return (
                  <div
                    key={event.timestamp}
                    className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${
                      critical ? 'border-red-500/25 bg-red-500/[0.06]' : 'border-amber-500/20 bg-amber-500/[0.05]'
                    }`}
                  >
                    <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg border ${critical ? 'border-red-500/25 bg-red-500/10 text-red-300' : 'border-amber-500/25 bg-amber-500/10 text-amber-300'}`}>
                      <Flame size={13} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-ink-100">
                        {critical ? 'Critical thermal event' : 'High temperature'}
                      </p>
                      <p className="text-[10px] text-ink-500">{formatDateTime(event.timestamp)}</p>
                    </div>
                    <span className={`font-mono text-xs font-semibold ${critical ? 'text-red-300' : 'text-amber-300'}`}>
                      {formatNumber(event.temperature, 1)} °C
                    </span>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.05] px-4 py-10 text-center">
              <CheckCircle2 size={20} className="text-emerald-300" />
              <p className="text-xs font-semibold text-emerald-200">No threshold breaches</p>
              <p className="text-[11px] text-ink-400">Temperature stayed below {settings.tempWarning} °C.</p>
            </div>
          )}
          <div className="mt-3 rounded-xl border border-sky-500/15 bg-sky-500/[0.04] p-3 text-[10px] leading-relaxed text-sky-100/65">
            Events are sampled into 5-minute buckets. Alerts are raised automatically by the notification engine when live thresholds are crossed.
          </div>
        </Card>
      </div>
    </>
  )
}
