import { useMemo } from 'react'
import { BarChart3, BatteryMedium, Download, Gauge, HeartPulse, Thermometer, TrendingDown, Zap } from 'lucide-react'
import { useDashboard } from '../context/DashboardContext.jsx'
import { usePeriodData } from '../hooks/usePeriodData.js'
import { useToast } from '../components/ui/ToastProvider.jsx'
import PageHeader from '../components/ui/PageHeader.jsx'
import ChartCard from '../components/ui/ChartCard.jsx'
import StatCard from '../components/StatCard.jsx'
import PeriodSelector from '../components/ui/PeriodSelector.jsx'
import SourceBadge from '../components/ui/SourceBadge.jsx'
import Badge from '../components/ui/Badge.jsx'
import LifespanCard from '../components/LifespanCard.jsx'
import VoltageChart from '../charts/VoltageChart.jsx'
import CurrentChart from '../charts/CurrentChart.jsx'
import TemperatureChart from '../charts/TemperatureChart.jsx'
import SocChart from '../charts/SocChart.jsx'
import SohChart from '../charts/SohChart.jsx'
import PowerChart from '../charts/PowerChart.jsx'
import PerformanceChart from '../charts/PerformanceChart.jsx'
import { downloadJson, formatNumber } from '../services/format.js'
import { computeChargingPerformance, computeEnergyStats, summarizeHistory } from '../services/analytics.js'

export default function BatteryAnalytics() {
  const { data } = useDashboard()
  const { toast } = useToast()
  const { reading, history, settings, simulationOn, dataSource } = data
  const { period, setPeriod, points, data: chartData } = usePeriodData(history, '7d')

  const energy = useMemo(() => computeEnergyStats(points), [points])
  const performance = useMemo(() => computeChargingPerformance(points), [points])
  const temperature = summarizeHistory(points, 'temperature')
  const voltage = summarizeHistory(points, 'voltage')
  const sohStart = points[0]?.soh ?? null
  const sohChange = reading && sohStart !== null ? reading.soh - sohStart : null

  const exportWindow = () => {
    downloadJson(`voltpulse-analytics-${period}-${new Date().toISOString().slice(0, 10)}.json`, {
      period,
      dataSource: simulationOn ? 'simulation' : dataSource,
      generatedAt: new Date().toISOString(),
      summary: { energy, performance, temperature, voltage, sohChange },
      points,
    })
    toast({
      variant: 'success',
      title: 'Analytics window exported',
      description: `${points.length} samples exported as JSON with the source clearly identified.`,
    })
  }

  return (
    <>
      <PageHeader
        eyebrow="Intelligence · Interactive analytics"
        title="Battery Analytics"
        description="Correlate electrical, thermal and health trends across configurable time windows. Hover any chart for exact values; charts share a synced cursor."
        meta={
          <>
            <SourceBadge source={simulationOn ? 'simulation' : dataSource} />
            <Badge tone="info">{points.length.toLocaleString()} samples</Badge>
            <Badge tone="neutral">Crosshair sync enabled</Badge>
          </>
        }
        actions={
          <>
            <PeriodSelector value={period} onChange={setPeriod} />
            <button type="button" onClick={exportWindow} className="btn-primary">
              <Download size={15} /> Export window
            </button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Energy cycled"
          value={formatNumber(energy.chargedKwh + energy.dischargedKwh, 2)}
          unit="kWh"
          icon={Zap}
          tone="violet"
          caption={`${formatNumber(energy.chargedKwh, 2)} kWh in · ${formatNumber(energy.dischargedKwh, 2)} kWh out`}
        />
        <StatCard
          label="Charge / discharge"
          value={formatNumber(performance.chargeShare, 0)}
          unit="% charge"
          icon={BatteryMedium}
          tone="emerald"
          caption={`${formatNumber(performance.chargeShare, 1)}% charging · ${formatNumber(performance.dischargeShare, 1)}% discharging`}
          progress={performance.chargeShare}
        />
        <StatCard
          label="Average temperature"
          value={temperature.avg !== null ? formatNumber(temperature.avg, 1) : '—'}
          unit="°C"
          icon={Thermometer}
          tone="amber"
          caption={`Peak ${temperature.max !== null ? `${formatNumber(temperature.max, 1)} °C` : '—'} in window`}
        />
        <StatCard
          label="SOH change"
          value={sohChange !== null ? `${sohChange > 0 ? '+' : ''}${formatNumber(sohChange, 2)}` : '—'}
          unit="pts"
          icon={HeartPulse}
          tone={sohChange !== null && sohChange < -1 ? 'amber' : 'emerald'}
          caption={reading ? `Current SOH ${formatNumber(reading.soh, 2)}%` : 'No telemetry'}
        />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <ChartCard
          title="Voltage history"
          subtitle="Measured pack voltage with safe operating limits."
          icon={Gauge}
          source={simulationOn ? 'simulation' : dataSource}
          syncId="analytics"
          footer={
            <>
              <span>Min {formatNumber(voltage.min, 2)} V · Max {formatNumber(voltage.max, 2)} V</span>
              <span className="font-mono">Now {formatNumber(reading?.voltage, 2)} V</span>
            </>
          }
        >
          <VoltageChart data={chartData} period={period} height={245} thresholds={settings} showThresholds syncId="analytics" />
        </ChartCard>

        <ChartCard
          title="Current history"
          subtitle="Charge and discharge current with configured limit."
          icon={BarChart3}
          source={simulationOn ? 'simulation' : dataSource}
          footer={
            <>
              <span>Peak charge {formatNumber(performance.peakChargeCurrent, 2)} A</span>
              <span>Peak discharge {formatNumber(performance.peakDischargeCurrent, 2)} A</span>
            </>
          }
        >
          <CurrentChart data={chartData} period={period} height={245} showLimit={settings.currentHigh} syncId="analytics" />
        </ChartCard>

        <ChartCard
          title="Temperature history"
          subtitle="Thermal trend with warning and critical reference lines."
          icon={Thermometer}
          source={simulationOn ? 'simulation' : dataSource}
          footer={
            <>
              <span>Avg {formatNumber(temperature.avg, 1)} °C</span>
              <span>Peak {formatNumber(temperature.max, 1)} °C</span>
            </>
          }
        >
          <TemperatureChart data={chartData} period={period} height={245} thresholds={settings} syncId="analytics" />
        </ChartCard>

        <ChartCard
          title="State of charge history"
          subtitle="Charge level across the window, with low-charge reference."
          icon={BatteryMedium}
          source={simulationOn ? 'simulation' : dataSource}
          footer={
            <>
              <span>Low reserve {settings.socLow}%</span>
              <span className="font-mono">Now {formatNumber(reading?.soc, 1)}%</span>
            </>
          }
        >
          <SocChart data={chartData} period={period} height={245} lowThreshold={settings.socLow} syncId="analytics" />
        </ChartCard>

        <ChartCard
          title="Battery health degradation"
          subtitle="SOH trajectory with the 80% replacement guideline."
          icon={TrendingDown}
          source={simulationOn ? 'simulation' : dataSource}
          footer={
            <>
              <span>
                {sohStart !== null ? `${formatNumber(sohStart, 2)}% → ${formatNumber(reading?.soh, 2)}%` : '—'}
              </span>
              <span className={sohChange !== null && sohChange < -1 ? 'text-amber-300' : 'text-emerald-300'}>
                {sohChange !== null ? `${sohChange > 0 ? '+' : ''}${formatNumber(sohChange, 2)} pts` : '—'}
              </span>
            </>
          }
        >
          <SohChart data={chartData} period={period} height={245} syncId="analytics" />
        </ChartCard>

        <ChartCard
          title="Power history"
          subtitle="Signed power flow: positive charging, negative discharging."
          icon={Zap}
          source={simulationOn ? 'simulation' : dataSource}
          footer={
            <>
              <span>Throughput {formatNumber(energy.throughputAh, 1)} Ah</span>
              <span className="font-mono">Now {formatNumber(reading?.power, 0)} W</span>
            </>
          }
        >
          <PowerChart data={chartData} period={period} height={245} syncId="analytics" />
        </ChartCard>

        <ChartCard
          title="Charging & discharging performance"
          subtitle="Per-sample current direction — green charges, amber discharges."
          icon={BarChart3}
          source={simulationOn ? 'simulation' : dataSource}
          footer={
            <>
              <span>Charge share {formatNumber(performance.chargeShare, 1)}%</span>
              <span>Equivalent cycles {formatNumber(energy.equivalentCycles, 2)}</span>
            </>
          }
        >
          <PerformanceChart data={chartData} period={period} height={245} syncId="analytics" />
        </ChartCard>

        <div>
          <LifespanCard history={history} settings={settings} reading={reading} isDemo={simulationOn} />
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3 text-[10px] leading-relaxed text-ink-500">
        All analytics shown here are derived from {simulationOn ? 'simulated DEMO DATA' : 'live ESP32 telemetry'}. Energy integration is indicative and assumes regular sampling. Switch the time period to compare short-term behaviour with long-term degradation.
      </div>
    </>
  )
}
