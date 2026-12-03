import { Activity, BatteryCharging, BatteryMedium, Gauge, Thermometer, Zap } from 'lucide-react'
import MetricTile from './MetricTile.jsx'
import Badge from './ui/Badge.jsx'
import { formatNumber } from '../services/format.js'

export default function LiveParameters({ reading, settings }) {
  const charging = reading?.status === 'charging'
  const discharging = reading?.status === 'discharging'

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
      <MetricTile
        label="Voltage"
        value={reading ? formatNumber(reading.voltage, 2) : '—'}
        unit="V"
        icon={Gauge}
        tone="sky"
        hint={`Nominal ${settings?.nominalVoltage ?? 25.6} V`}
      />
      <MetricTile
        label="Current"
        value={reading ? `${reading.current > 0 ? '+' : ''}${formatNumber(reading.current, 2)}` : '—'}
        unit="A"
        icon={Activity}
        tone={charging ? 'emerald' : discharging ? 'amber' : 'neutral'}
        hint={reading ? (charging ? 'Current flowing in' : discharging ? 'Current flowing out' : 'No significant current') : 'Awaiting data'}
      />
      <MetricTile
        label="Temperature"
        value={reading ? formatNumber(reading.temperature, 1) : '—'}
        unit="°C"
        icon={Thermometer}
        tone={
          reading && reading.temperature >= (settings?.tempCritical ?? 58)
            ? 'red'
            : reading && reading.temperature >= (settings?.tempWarning ?? 45)
              ? 'amber'
              : 'cyan'
        }
        hint={`Warning ≥ ${settings?.tempWarning ?? 45} °C`}
      />
      <MetricTile
        label="Power"
        value={reading ? formatNumber(reading.power, 0) : '—'}
        unit="W"
        icon={Zap}
        tone="violet"
        hint={reading ? (reading.power >= 0 ? 'Charging power' : 'Discharge load') : 'Calculated V × A'}
      />
      <MetricTile
        label="Status"
        value={
          <span className={`text-sm ${charging ? 'text-emerald-300' : discharging ? 'text-amber-300' : 'text-ink-300'}`}>
            {reading ? (charging ? 'Charging' : discharging ? 'Discharging' : 'Idle') : 'No data'}
          </span>
        }
        icon={charging ? BatteryCharging : BatteryMedium}
        tone={charging ? 'emerald' : discharging ? 'amber' : 'neutral'}
        hint={reading ? `${Math.abs(reading.current).toFixed(2)} A ${charging ? 'inflow' : discharging ? 'outflow' : 'standby'}` : '—'}
      />
      <MetricTile
        label="Cycle count"
        value={reading ? Math.round(reading.cycleCount).toLocaleString() : '—'}
        unit="cycles"
        icon={BatteryCharging}
        tone="neutral"
        hint={`SOH ${reading ? formatNumber(reading.soh, 1) : '—'}%`}
      />
    </div>
  )
}
