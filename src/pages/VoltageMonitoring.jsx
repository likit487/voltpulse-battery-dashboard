import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BatteryCharging,
  CheckCircle2,
  Gauge,
  Settings2,
  ShieldCheck,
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
import VoltageChart from '../charts/VoltageChart.jsx'
import { clamp, formatChartTime, formatDateTime, formatNumber } from '../services/format.js'
import { summarizeHistory } from '../services/analytics.js'

export default function VoltageMonitoring() {
  const { data } = useDashboard()
  const { reading, history, settings, simulationOn, dataSource } = data
  const { period, setPeriod, points, data: chartData } = usePeriodData(history, '24h')
  const stats = summarizeHistory(points, 'voltage')
  const current = reading?.voltage ?? null
  const nominal = settings.nominalVoltage
  const cellVoltage = current !== null ? current / (settings.cellCount || 7) : null
  const deviation = current !== null ? ((current - nominal) / nominal) * 100 : null

  const stability = useMemo(() => {
    const values = points.map((point) => point.voltage).filter(Number.isFinite)
    if (!values.length) return { stdDev: null, spread: null }
    const avg = values.reduce((sum, value) => sum + value, 0) / values.length
    const variance = values.reduce((sum, value) => sum + (value - avg) ** 2, 0) / values.length
    return {
      stdDev: Math.sqrt(variance),
      spread: Math.max(...values) - Math.min(...values),
    }
  }, [points])

  const outOfRange =
    current !== null && (current > settings.voltageMax || current < settings.voltageMin)
  const sparkData = useMemo(() => points.map((point) => ({ value: point.voltage })), [points])
  const recentSamples = useMemo(() => [...points].slice(-8).reverse(), [points])
  const windowPosition =
    current !== null
      ? clamp(((current - settings.voltageMin) / (settings.voltageMax - settings.voltageMin)) * 100, 0, 100)
      : 0

  return (
    <>
      <PageHeader
        eyebrow="Electrical telemetry · INA226"
        title="Voltage Monitoring"
        description="Track pack voltage stability, cell-level averages and deviations from the configured safe operating window."
        meta={
          <>
            <SourceBadge source={simulationOn ? 'simulation' : dataSource} />
            <Badge tone="info">Nominal {nominal} V</Badge>
            <Badge tone={outOfRange ? 'danger' : 'success'} dot pulse={outOfRange}>
              {outOfRange ? 'Out of range' : 'Within safe window'}
            </Badge>
          </>
        }
        actions={
          <>
            <PeriodSelector value={period} onChange={setPeriod} />
            <Link to="/settings" className="btn-ghost">
              <Settings2 size={15} /> Voltage limits
            </Link>
          </>
        }
      />

      <div className={`mb-4 flex items-start gap-3 rounded-xl border px-4 py-3.5 ${outOfRange ? 'border-red-500/30 bg-red-500/[0.07]' : 'border-emerald-500/25 bg-emerald-500/[0.05]'}`}>
        <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg border ${outOfRange ? 'border-red-500/30 bg-red-500/15 text-red-300' : 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300'}`}>
          {outOfRange ? <AlertTriangle size={15} /> : <CheckCircle2 size={15} />}
        </span>
        <div>
          <p className="text-xs font-semibold text-white">
            {outOfRange ? 'Abnormal pack voltage' : 'Voltage operating window nominal'}
          </p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-ink-300">
            {current !== null
              ? `Current pack voltage ${formatNumber(current, 2)} V · configured safe window ${settings.voltageMin}–${settings.voltageMax} V · per-cell average ${formatNumber(cellVoltage, 3)} V.`
              : 'No telemetry available. Enable simulation or connect the ESP32 voltage sensor.'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Current voltage"
          value={current !== null ? formatNumber(current, 2) : '—'}
          unit="V"
          icon={Zap}
          tone={outOfRange ? 'red' : 'sky'}
          caption={`${deviation !== null ? `${deviation > 0 ? '+' : ''}${formatNumber(deviation, 1)}%` : '—'} vs nominal`}
          sparkData={sparkData}
        />
        <StatCard
          label="Minimum"
          value={stats.min !== null ? formatNumber(stats.min, 2) : '—'}
          unit="V"
          icon={ArrowDownRight}
          tone="amber"
          caption="Lowest voltage in period"
        />
        <StatCard
          label="Maximum"
          value={stats.max !== null ? formatNumber(stats.max, 2) : '—'}
          unit="V"
          icon={ArrowUpRight}
          tone="emerald"
          caption="Highest voltage in period"
        />
        <StatCard
          label="Average"
          value={stats.avg !== null ? formatNumber(stats.avg, 2) : '—'}
          unit="V"
          icon={Gauge}
          tone="violet"
          caption="Mean voltage across period"
        />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <ChartCard
          title="Pack voltage history"
          subtitle="Blue trace shows measured voltage. Dashed lines mark configured safe limits."
          icon={Zap}
          className="xl:col-span-2"
          action={<PeriodSelector value={period} onChange={setPeriod} />}
          source={simulationOn ? 'simulation' : dataSource}
          footer={
            <>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-sky-400" /> Pack voltage
              </span>
              <span className="font-mono">{formatNumber(current, 2)} V now</span>
            </>
          }
        >
          <VoltageChart data={chartData} period={period} height={280} thresholds={settings} showThresholds />
        </ChartCard>

        <div className="space-y-4">
          <Card title="Safe operating window" subtitle="Measured voltage against configured limits" icon={ShieldCheck}>
            <div className="space-y-4">
              <div>
                <div className="mb-2 flex items-center justify-between text-[11px]">
                  <span className="text-ink-400">{settings.voltageMin} V</span>
                  <span className="font-mono font-semibold text-white">{current !== null ? `${formatNumber(current, 2)} V` : '—'}</span>
                  <span className="text-ink-400">{settings.voltageMax} V</span>
                </div>
                <div className="relative h-3 overflow-hidden rounded-full border border-white/10 bg-gradient-to-r from-amber-500/40 via-emerald-500/50 to-red-500/40">
                  {current !== null ? (
                    <span
                      className="absolute top-1/2 h-5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.9)]"
                      style={{ left: `${windowPosition}%` }}
                    />
                  ) : null}
                </div>
                <div className="mt-1 flex justify-between text-[9px] text-ink-500">
                  <span>Under-voltage</span>
                  <span>Nominal band</span>
                  <span>Over-voltage</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                  <p className="text-[10px] uppercase tracking-[0.1em] text-ink-500">Per-cell average</p>
                  <p className="mt-1 font-mono text-base font-semibold text-white">
                    {cellVoltage !== null ? `${formatNumber(cellVoltage, 3)} V` : '—'}
                  </p>
                  <p className="text-[10px] text-ink-500">{settings.cellCount || 7}S pack</p>
                </div>
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                  <p className="text-[10px] uppercase tracking-[0.1em] text-ink-500">Deviation</p>
                  <p className={`mt-1 font-mono text-base font-semibold ${outOfRange ? 'text-red-300' : 'text-emerald-300'}`}>
                    {deviation !== null ? `${deviation > 0 ? '+' : ''}${formatNumber(deviation, 2)}%` : '—'}
                  </p>
                  <p className="text-[10px] text-ink-500">from {nominal} V nominal</p>
                </div>
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                  <p className="text-[10px] uppercase tracking-[0.1em] text-ink-500">Std. deviation</p>
                  <p className="mt-1 font-mono text-base font-semibold text-white">
                    {stability.stdDev !== null ? `${formatNumber(stability.stdDev, 3)} V` : '—'}
                  </p>
                </div>
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                  <p className="text-[10px] uppercase tracking-[0.1em] text-ink-500">Peak-to-peak</p>
                  <p className="mt-1 font-mono text-base font-semibold text-white">
                    {stability.spread !== null ? `${formatNumber(stability.spread, 2)} V` : '—'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-xl border border-sky-500/15 bg-sky-500/[0.04] p-3">
                <Activity size={13} className="mt-0.5 shrink-0 text-sky-300" />
                <p className="text-[10px] leading-relaxed text-sky-100/65">
                  Voltage rises under charge and sags under load because of internal resistance. Small variations are normal; sustained excursions outside the safe window trigger alerts.
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card
          title="Recent voltage samples"
          subtitle="Latest telemetry packets in the selected window"
          icon={BatteryCharging}
          className="xl:col-span-2"
          bodyClassName="p-0"
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-xs">
              <thead>
                <tr className="border-b border-white/[0.06] text-[10px] uppercase tracking-[0.1em] text-ink-500">
                  <th className="px-5 py-3 font-semibold">Timestamp</th>
                  <th className="px-4 py-3 font-semibold">Voltage</th>
                  <th className="px-4 py-3 font-semibold">Current</th>
                  <th className="px-4 py-3 font-semibold">SOC</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentSamples.length ? (
                  recentSamples.map((sample) => (
                    <tr key={sample.id || sample.timestamp} className="border-b border-white/[0.04] last:border-0 hover:bg-white/[0.02]">
                      <td className="whitespace-nowrap px-5 py-2.5 font-mono text-[11px] text-ink-400">{formatDateTime(sample.timestamp)}</td>
                      <td className="px-4 py-2.5 font-mono font-semibold text-sky-300">{formatNumber(sample.voltage, 2)} V</td>
                      <td className="px-4 py-2.5 font-mono text-ink-200">{sample.current > 0 ? '+' : ''}{formatNumber(sample.current, 2)} A</td>
                      <td className="px-4 py-2.5 font-mono text-ink-200">{formatNumber(sample.soc, 1)}%</td>
                      <td className="px-4 py-2.5">
                        <Badge tone={sample.status === 'charging' ? 'success' : sample.status === 'discharging' ? 'warning' : 'neutral'}>
                          {sample.status}
                        </Badge>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-ink-400">No samples in this period.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title="Voltage health checklist" subtitle="Interpretation guidance" icon={ShieldCheck}>
          <div className="space-y-2.5 text-[11px] leading-relaxed text-ink-300">
            <p className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
              <span className="font-semibold text-ink-100">Resting voltage</span> near {formatNumber(nominal, 1)} V indicates a mid-range state of charge for a 7S LiFePO4 pack.
            </p>
            <p className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
              <span className="font-semibold text-ink-100">Charging voltage</span> can climb toward {settings.voltageMax} V. Sustained readings above the limit indicate a charger or BMS issue.
            </p>
            <p className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
              <span className="font-semibold text-ink-100">Under load</span> a voltage sag below {settings.voltageMin} V may indicate high internal resistance or a nearly empty pack.
            </p>
          </div>
          <p className="mt-3 text-[10px] text-ink-500">
            Last chart timestamp: {formatChartTime(reading?.timestamp, period) || '—'}
          </p>
        </Card>
      </div>
    </>
  )
}
