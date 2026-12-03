import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BatteryCharging,
  BatteryMedium,
  CheckCircle2,
  Gauge,
  PlugZap,
  Settings2,
  Zap,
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
import ProgressBar from '../components/ui/ProgressBar.jsx'
import CurrentChart from '../charts/CurrentChart.jsx'
import PowerChart from '../charts/PowerChart.jsx'
import { formatDateTime, formatNumber, formatSigned } from '../services/format.js'
import { computeChargingPerformance, computeEnergyStats, summarizeHistory } from '../services/analytics.js'

export default function CurrentMonitoring() {
  const { data } = useDashboard()
  const { reading, history, settings, simulationOn, dataSource } = data
  const { period, setPeriod, points, data: chartData } = usePeriodData(history, '24h')
  const stats = summarizeHistory(points, 'current')
  const current = reading?.current ?? null
  const power = reading?.power ?? null
  const absCurrent = current !== null ? Math.abs(current) : null
  const highCurrent = absCurrent !== null && absCurrent > settings.currentHigh
  const charging = reading?.status === 'charging'
  const discharging = reading?.status === 'discharging'

  const performance = useMemo(() => computeChargingPerformance(points), [points])
  const energy = useMemo(() => computeEnergyStats(points), [points])
  const currentSpark = useMemo(() => points.map((point) => ({ value: point.power })), [points])
  const recentSamples = useMemo(() => [...points].slice(-8).reverse(), [points])
  const chargeShare = performance.chargeShare ?? 0
  const dischargeShare = performance.dischargeShare ?? 0

  return (
    <>
      <PageHeader
        eyebrow="Electrical telemetry · ACS712 + INA226"
        title="Current Monitoring"
        description="Inspect charge and discharge currents, instantaneous power and energy throughput across the pack."
        meta={
          <>
            <SourceBadge source={simulationOn ? 'simulation' : dataSource} />
            <Badge tone={charging ? 'success' : discharging ? 'warning' : 'neutral'} dot pulse={charging || discharging}>
              {reading?.status || 'No telemetry'}
            </Badge>
            <Badge tone="danger">Limit ±{settings.currentHigh} A</Badge>
          </>
        }
        actions={
          <>
            <PeriodSelector value={period} onChange={setPeriod} />
            <Link to="/settings" className="btn-ghost">
              <Settings2 size={15} /> Current limit
            </Link>
          </>
        }
      />

      <div className={`mb-4 flex items-start gap-3 rounded-xl border px-4 py-3.5 ${highCurrent ? 'border-red-500/30 bg-red-500/[0.07]' : 'border-emerald-500/25 bg-emerald-500/[0.05]'}`}>
        <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg border ${highCurrent ? 'border-red-500/30 bg-red-500/15 text-red-300' : 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300'}`}>
          {highCurrent ? <AlertTriangle size={15} /> : <CheckCircle2 size={15} />}
        </span>
        <div>
          <p className="text-xs font-semibold text-white">
            {highCurrent ? 'High current warning' : charging ? 'Charging current nominal' : discharging ? 'Discharge current nominal' : 'Pack at rest'}
          </p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-ink-300">
            {current !== null
              ? `Measured ${formatSigned(current, 2)} A at ${formatNumber(power, 0)} W. ${charging ? 'Positive current flows into the battery.' : discharging ? 'Negative current supplies the load.' : 'No meaningful current flow detected.'} Configured limit is ${settings.currentHigh} A.`
              : 'No live telemetry. Enable simulation or connect the ESP32 current sensor to stream readings.'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Current"
          value={current !== null ? formatSigned(current, 2) : '—'}
          unit="A"
          icon={Activity}
          tone={highCurrent ? 'red' : charging ? 'emerald' : discharging ? 'amber' : 'sky'}
          caption={charging ? 'Charging inflow' : discharging ? 'Discharge outflow' : 'Standby'}
          sparkData={currentSpark}
        />
        <StatCard
          label="Instantaneous power"
          value={power !== null ? formatNumber(power, 0) : '—'}
          unit="W"
          icon={Zap}
          tone="violet"
          caption={power !== null && power >= 0 ? 'Delivered to battery' : 'Supplied to load'}
        />
        <StatCard
          label="Peak charge"
          value={performance.peakChargeCurrent !== null ? formatNumber(performance.peakChargeCurrent, 2) : '—'}
          unit="A"
          icon={ArrowUpRight}
          tone="emerald"
          caption="Maximum positive current in period"
        />
        <StatCard
          label="Peak discharge"
          value={performance.peakDischargeCurrent !== null ? formatNumber(performance.peakDischargeCurrent, 2) : '—'}
          unit="A"
          icon={ArrowDownRight}
          tone="amber"
          caption="Most negative current in period"
        />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <ChartCard
          title="Pack current history"
          subtitle="Positive = charging · Negative = discharging · Dashed red lines mark the configured current limit."
          icon={Activity}
          className="xl:col-span-2"
          action={<PeriodSelector value={period} onChange={setPeriod} />}
          source={simulationOn ? 'simulation' : dataSource}
          footer={
            <>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-400" /> Charge
                <span className="ml-2 h-2 w-2 rounded-full bg-amber-400" /> Discharge
              </span>
              <span className="font-mono">{formatSigned(stats.avg, 2)} A avg</span>
            </>
          }
        >
          <CurrentChart data={chartData} period={period} height={280} showLimit={settings.currentHigh} />
        </ChartCard>

        <Card title="Charge / discharge balance" subtitle="Activity split in selected period" icon={BatteryCharging}>
          <div className="space-y-4">
            <div>
              <div className="mb-1.5 flex items-center justify-between text-[11px]">
                <span className="flex items-center gap-1.5 text-emerald-300">
                  <BatteryCharging size={12} /> Charging
                </span>
                <span className="font-mono font-semibold text-white">{formatNumber(chargeShare, 1)}%</span>
              </div>
              <ProgressBar value={chargeShare} tone="emerald" />
            </div>
            <div>
              <div className="mb-1.5 flex items-center justify-between text-[11px]">
                <span className="flex items-center gap-1.5 text-amber-300">
                  <BatteryMedium size={12} /> Discharging
                </span>
                <span className="font-mono font-semibold text-white">{formatNumber(dischargeShare, 1)}%</span>
              </div>
              <ProgressBar value={dischargeShare} tone="amber" />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                <p className="text-[10px] uppercase tracking-[0.1em] text-ink-500">Energy in</p>
                <p className="mt-1 font-mono text-base font-semibold text-emerald-300">
                  {formatNumber(energy.chargedKwh, 2)} <span className="text-[10px] text-ink-400">kWh</span>
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                <p className="text-[10px] uppercase tracking-[0.1em] text-ink-500">Energy out</p>
                <p className="mt-1 font-mono text-base font-semibold text-amber-300">
                  {formatNumber(energy.dischargedKwh, 2)} <span className="text-[10px] text-ink-400">kWh</span>
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                <p className="text-[10px] uppercase tracking-[0.1em] text-ink-500">Throughput</p>
                <p className="mt-1 font-mono text-base font-semibold text-white">
                  {formatNumber(energy.throughputAh, 1)} <span className="text-[10px] text-ink-400">Ah</span>
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                <p className="text-[10px] uppercase tracking-[0.1em] text-ink-500">Equivalent cycles</p>
                <p className="mt-1 font-mono text-base font-semibold text-white">
                  {formatNumber(energy.equivalentCycles, 2)}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-sky-500/15 bg-sky-500/[0.04] p-3 text-[10px] leading-relaxed text-sky-100/65">
              Energy figures integrate |voltage × current| over time. They are indicative for the selected window, not billed energy.
            </div>
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <ChartCard
          title="Power history"
          subtitle="Signed pack power in watts — positive while charging, negative under load."
          icon={Zap}
          className="xl:col-span-2"
          action={<PeriodSelector value={period} onChange={setPeriod} />}
          source={simulationOn ? 'simulation' : dataSource}
        >
          <PowerChart data={chartData} period={period} height={248} />
        </ChartCard>

        <Card title="Current statistics" subtitle="Window summary" icon={Gauge}>
          <div className="space-y-2.5">
            {[
              { label: 'Average current', value: `${formatSigned(stats.avg, 2)} A` },
              { label: 'Minimum current', value: `${formatNumber(stats.min, 2)} A` },
              { label: 'Maximum current', value: `${formatNumber(stats.max, 2)} A` },
              { label: 'Average charge current', value: `${formatNumber(performance.averageChargeCurrent, 2)} A` },
              { label: 'Average discharge current', value: `${formatNumber(performance.averageDischargeCurrent, 2)} A` },
              { label: 'Samples analysed', value: points.length.toLocaleString() },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2">
                <span className="text-[11px] text-ink-400">{row.label}</span>
                <span className="font-mono text-xs font-semibold text-ink-100">{row.value}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 text-[10px] text-ink-400">
            <PlugZap size={13} className="shrink-0 text-amber-300" />
            Sensor range ±30 A · {reading ? `${formatNumber(absCurrent, 2)} A current load` : 'no live reading'}
          </div>
        </Card>
      </div>

      <Card
        title="Recent current samples"
        subtitle="Newest telemetry packets first"
        icon={Activity}
        className="mt-4"
        bodyClassName="p-0"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.06] text-[10px] uppercase tracking-[0.1em] text-ink-500">
                <th className="px-5 py-3 font-semibold">Timestamp</th>
                <th className="px-4 py-3 font-semibold">Current</th>
                <th className="px-4 py-3 font-semibold">Power</th>
                <th className="px-4 py-3 font-semibold">Voltage</th>
                <th className="px-4 py-3 font-semibold">Temperature</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {recentSamples.length ? (
                recentSamples.map((sample) => (
                  <tr key={sample.id || sample.timestamp} className="border-b border-white/[0.04] last:border-0 hover:bg-white/[0.02]">
                    <td className="whitespace-nowrap px-5 py-2.5 font-mono text-[11px] text-ink-400">{formatDateTime(sample.timestamp)}</td>
                    <td className="px-4 py-2.5 font-mono font-semibold text-amber-300">{formatSigned(sample.current, 2)} A</td>
                    <td className="px-4 py-2.5 font-mono text-ink-200">{formatNumber(sample.power, 0)} W</td>
                    <td className="px-4 py-2.5 font-mono text-ink-200">{formatNumber(sample.voltage, 2)} V</td>
                    <td className="px-4 py-2.5 font-mono text-ink-200">{formatNumber(sample.temperature, 1)} °C</td>
                    <td className="px-4 py-2.5">
                      <Badge tone={sample.status === 'charging' ? 'success' : sample.status === 'discharging' ? 'warning' : 'neutral'}>
                        {sample.status}
                      </Badge>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-ink-400">No telemetry in this period.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  )
}
