import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  BatteryCharging,
  BatteryMedium,
  ClipboardList,
  FlaskConical,
  Gauge,
  HeartPulse,
  History,
  Radio,
  Settings2,
  ShieldCheck,
  TrendingDown,
  Zap,
} from 'lucide-react'
import { useDashboard } from '../context/DashboardContext.jsx'
import { usePeriodData } from '../hooks/usePeriodData.js'
import { useToast } from '../components/ui/ToastProvider.jsx'
import PageHeader from '../components/ui/PageHeader.jsx'
import Card from '../components/ui/Card.jsx'
import ChartCard from '../components/ui/ChartCard.jsx'
import BatteryVisualization from '../components/BatteryVisualization.jsx'
import LiveParameters from '../components/LiveParameters.jsx'
import LifespanCard from '../components/LifespanCard.jsx'
import PeriodSelector from '../components/ui/PeriodSelector.jsx'
import SourceBadge from '../components/ui/SourceBadge.jsx'
import Badge from '../components/ui/Badge.jsx'
import ProgressBar from '../components/ui/ProgressBar.jsx'
import SohChart from '../charts/SohChart.jsx'
import PerformanceChart from '../charts/PerformanceChart.jsx'
import { CONDITION_META, formatNumber } from '../services/format.js'

const RECOMMENDATIONS = {
  Excellent: 'Continue normal operation. Keep the pack within its thermal envelope.',
  Good: 'Maintain ventilation and avoid sustained high-rate charging above 35 °C.',
  Fair: 'Schedule a full capacity test and review depth-of-discharge patterns.',
  Poor: 'Plan battery servicing or replacement before deploying to critical loads.',
}

export default function BatteryMonitoring() {
  const { data } = useDashboard()
  const { toast } = useToast()
  const { reading, history, settings, simulationOn, dataSource } = data
  const health = usePeriodData(history, '30d')
  const performance = usePeriodData(history, '24h')

  const condition = reading?.condition || '—'
  const meta = CONDITION_META[condition] || CONDITION_META.Good
  const soh = reading?.soh ?? 0
  const soc = reading?.soc ?? 0
  const degradation = reading ? Math.max(0, 100 - soh) : 0
  const remainingAh = reading ? (settings.capacityAh * soh) / 100 : null
  const cycleUsage = reading ? Math.min(100, (reading.cycleCount / 3000) * 100) : 0

  const specs = useMemo(
    () => [
      { label: 'Chemistry', value: 'LiFePO4 · 7S' },
      { label: 'Nominal pack voltage', value: `${settings.nominalVoltage} V` },
      { label: 'Rated capacity', value: `${settings.capacityAh} Ah` },
      { label: 'Usable energy (estimated)', value: `${formatNumber((settings.nominalVoltage * settings.capacityAh) / 1000, 2)} kWh` },
      { label: 'Design cycle life', value: '3,000 cycles' },
      { label: 'Voltage window', value: `${settings.voltageMin} – ${settings.voltageMax} V` },
    ],
    [settings],
  )

  return (
    <>
      <PageHeader
        eyebrow="Battery health · Detailed diagnostics"
        title="Battery Monitoring"
        description="Deep-dive into state of health, charge, degradation and the factors driving remaining pack life."
        meta={
          <>
            <SourceBadge source={simulationOn ? 'simulation' : dataSource} />
            <Badge tone={condition === 'Excellent' ? 'success' : condition === 'Good' ? 'info' : condition === 'Fair' ? 'warning' : 'danger'}>
              Condition: {condition}
            </Badge>
            <Badge tone="neutral">{settings.capacityAh} Ah pack</Badge>
          </>
        }
        actions={
          <>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                data.setSimulationEnabled(!simulationOn)
                toast({
                  variant: simulationOn ? 'warning' : 'info',
                  title: simulationOn ? 'Simulation paused' : 'Simulation resumed',
                  description: simulationOn ? 'Waiting for live hardware telemetry.' : 'Demo telemetry is now streaming.',
                })
              }}
            >
              {simulationOn ? <FlaskConical size={15} /> : <Radio size={15} />}
              {simulationOn ? 'Pause demo' : 'Resume demo'}
            </button>
            <Link to="/settings" className="btn-primary">
              <Settings2 size={15} /> Battery configuration
            </Link>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <BatteryVisualization reading={reading} source={simulationOn ? 'simulation' : dataSource} settings={settings} />
        </div>

        <Card
          title="Health diagnostics"
          subtitle="Capacity fade and cycle consumption"
          icon={HeartPulse}
          className="xl:col-span-5"
          action={<Badge tone={condition === 'Excellent' ? 'success' : condition === 'Good' ? 'info' : condition === 'Fair' ? 'warning' : 'danger'}>{condition}</Badge>}
        >
          <div className="space-y-4">
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="text-ink-400">State of health (SOH)</span>
                <span className="font-mono font-semibold text-white">{reading ? `${formatNumber(soh, 1)}%` : '—'}</span>
              </div>
              <ProgressBar value={soh} tone={condition === 'Excellent' ? 'emerald' : condition === 'Good' ? 'sky' : condition === 'Fair' ? 'amber' : 'red'} />
              <div className="mt-1 flex justify-between text-[9px] text-ink-500">
                <span>0%</span>
                <span>80% replacement guideline</span>
                <span>100%</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                <p className="text-[10px] uppercase tracking-[0.1em] text-ink-500">Usable capacity</p>
                <p className="mt-1 font-mono text-base font-semibold text-white">
                  {remainingAh !== null ? `${formatNumber(remainingAh, 1)} Ah` : '—'}
                </p>
                <p className="text-[10px] text-ink-500">of {settings.capacityAh} Ah rated</p>
              </div>
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                <p className="text-[10px] uppercase tracking-[0.1em] text-ink-500">Degradation</p>
                <p className="mt-1 font-mono text-base font-semibold text-amber-300">
                  {reading ? `${formatNumber(degradation, 2)}%` : '—'}
                </p>
                <p className="text-[10px] text-ink-500">since first use</p>
              </div>
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                <p className="text-[10px] uppercase tracking-[0.1em] text-ink-500">State of charge</p>
                <p className="mt-1 font-mono text-base font-semibold text-sky-300">{reading ? `${formatNumber(soc, 1)}%` : '—'}</p>
                <p className="text-[10px] text-ink-500">{reading?.status || 'No telemetry'}</p>
              </div>
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                <p className="text-[10px] uppercase tracking-[0.1em] text-ink-500">Cycle count</p>
                <p className="mt-1 font-mono text-base font-semibold text-white">
                  {reading ? Math.round(reading.cycleCount).toLocaleString() : '—'}
                </p>
                <p className="text-[10px] text-ink-500">of 3,000 rated</p>
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="text-ink-400">Rated cycle consumption</span>
                <span className="font-mono font-semibold text-ink-200">{formatNumber(cycleUsage, 1)}%</span>
              </div>
              <ProgressBar value={cycleUsage} tone={cycleUsage > 80 ? 'red' : cycleUsage > 60 ? 'amber' : 'violet'} />
            </div>

            <div className={`rounded-xl border p-3.5 ${meta.bg} ${meta.border}`}>
              <div className="flex items-center gap-2">
                <ShieldCheck size={15} className={meta.text} />
                <p className={`text-xs font-semibold ${meta.text}`}>Recommended action</p>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-ink-300">{RECOMMENDATIONS[condition] || 'Await sufficient telemetry for a recommendation.'}</p>
            </div>
          </div>
        </Card>
      </div>

      <Card
        title="Live parameters"
        subtitle="Instantaneous electrical and thermal measurements"
        icon={BatteryCharging}
        className="mt-4"
        action={<SourceBadge source={simulationOn ? 'simulation' : dataSource} />}
        bodyClassName="p-4"
      >
        <LiveParameters reading={reading} settings={settings} />
      </Card>

      <div className="mt-4 grid gap-4 xl:grid-cols-12">
        <ChartCard
          title="Health degradation history"
          subtitle="SOH decline over the selected period. The dashed line marks the 80% replacement guideline."
          icon={TrendingDown}
          className="xl:col-span-7"
          action={<PeriodSelector value={health.period} onChange={health.setPeriod} />}
          source={simulationOn ? 'simulation' : dataSource}
          footer={
            <>
              <span className="flex items-center gap-1.5">
                <History size={12} /> {health.points.length} samples in window
              </span>
              <span className="font-mono">
                SOH {reading ? `${formatNumber(reading.soh, 2)}%` : '—'}
              </span>
            </>
          }
        >
          <SohChart data={health.data} period={health.period} height={252} />
        </ChartCard>

        <div className="xl:col-span-5">
          <LifespanCard history={history} settings={settings} reading={reading} isDemo={simulationOn} />
        </div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-12">
        <ChartCard
          title="Charge / discharge performance"
          subtitle="Current direction and magnitude over the last 24 hours."
          icon={Zap}
          className="xl:col-span-7"
          action={<PeriodSelector value={performance.period} onChange={performance.setPeriod} />}
          source={simulationOn ? 'simulation' : dataSource}
        >
          <PerformanceChart data={performance.data} period={performance.period} height={248} />
        </ChartCard>

        <Card
          title="Pack specification"
          subtitle="Configuration used for calculations and estimates"
          icon={ClipboardList}
          className="xl:col-span-5"
          action={
            <Link to="/settings" className="text-[11px] font-semibold text-emerald-300 hover:text-emerald-200">
              Edit
            </Link>
          }
        >
          <div className="grid grid-cols-2 gap-2.5">
            {specs.map((spec) => (
              <div key={spec.label} className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                <p className="text-[10px] uppercase tracking-[0.1em] text-ink-500">{spec.label}</p>
                <p className="mt-1 font-mono text-xs font-semibold text-ink-100">{spec.value}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-sky-500/20 bg-sky-500/[0.05] p-3">
            <Gauge size={14} className="mt-0.5 shrink-0 text-sky-300" />
            <p className="text-[10px] leading-relaxed text-sky-100/70">
              SOH and remaining capacity are derived from BMS telemetry and configured pack capacity. Always validate with a controlled capacity test.
            </p>
          </div>
        </Card>
      </div>
    </>
  )
}
