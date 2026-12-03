import { conditionFromSoh, round } from './format.js'

function asNumber(value) {
  if (value === null || value === undefined || value === '') return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

function asTimestamp(value) {
  if (value === null || value === undefined) return Date.now()
  if (typeof value === 'number') return value < 1e12 ? value * 1000 : value
  const parsed = Date.parse(value)
  return Number.isNaN(parsed) ? Date.now() : parsed
}

/**
 * Normalises telemetry from the ESP32 / backend into the dashboard reading shape.
 * Hardware data always keeps source = "esp32"; it is never mixed with the simulator.
 */
export function normalizeReading(raw = {}) {
  const voltage = asNumber(raw.voltage)
  const current = asNumber(raw.current)
  const temperature = asNumber(raw.temperature)
  const soc = asNumber(raw.soc)
  const soh = asNumber(raw.soh)
  const cycleCount = asNumber(raw.cycleCount)
  const power = asNumber(raw.power) ?? (voltage !== null && current !== null ? voltage * current : null)
  const timestamp = asTimestamp(raw.timestamp ?? raw.ts)
  const status =
    raw.status === 'charging' || raw.status === 'discharging' || raw.status === 'idle'
      ? raw.status
      : current === null
        ? 'idle'
        : current > 0.35
          ? 'charging'
          : current < -0.35
            ? 'discharging'
            : 'idle'

  return {
    id: raw.id || `esp32-${timestamp}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp,
    voltage,
    current,
    temperature,
    soc,
    soh,
    power,
    cycleCount,
    status,
    condition: soh !== null ? conditionFromSoh(soh) : raw.condition || '—',
    source: 'esp32',
    deviceId: raw.deviceId || 'esp32-battery-monitor',
    nominalVoltage: asNumber(raw.nominalVoltage),
    capacityAh: asNumber(raw.capacityAh),
    ...(power !== null ? { power: round(power, 1) } : {}),
  }
}

export function isValidReading(reading) {
  return (
    reading &&
    Number.isFinite(reading.voltage) &&
    Number.isFinite(reading.current) &&
    Number.isFinite(reading.temperature) &&
    Number.isFinite(reading.soc)
  )
}
