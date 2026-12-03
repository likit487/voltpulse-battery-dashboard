import { average, maxOf, minOf } from './format.js'

export function summarizeHistory(history, key) {
  return {
    current: history?.length ? history[history.length - 1]?.[key] ?? null : null,
    min: minOf(history, key),
    max: maxOf(history, key),
    avg: average(history, key),
  }
}

function integrateEnergy(history) {
  let chargedWh = 0
  let dischargedWh = 0
  let throughputAh = 0
  for (let i = 1; i < history.length; i += 1) {
    const prev = history[i - 1]
    const current = history[i]
    const dtHours = Math.max(0, (current.timestamp - prev.timestamp) / 3600000)
    const power = Math.abs((prev.power ?? 0) + (current.power ?? 0)) / 2
    const energy = power * dtHours
    if (energy > 720) continue // ignore seed gaps / clock jumps
    if ((current.current ?? 0) >= 0) chargedWh += energy
    else dischargedWh += energy
    throughputAh += ((Math.abs(prev.current ?? 0) + Math.abs(current.current ?? 0)) / 2) * dtHours
  }
  return { chargedWh, dischargedWh, throughputAh }
}

export function computeEnergyStats(history) {
  const { chargedWh, dischargedWh, throughputAh } = integrateEnergy(history || [])
  return {
    chargedKwh: chargedWh / 1000,
    dischargedKwh: dischargedWh / 1000,
    throughputAh,
    equivalentCycles: throughputAh / 200,
  }
}

export function computeChargingPerformance(history) {
  const charging = (history || []).filter((point) => point.current > 0.35)
  const discharging = (history || []).filter((point) => point.current < -0.35)
  return {
    chargingSamples: charging.length,
    dischargingSamples: discharging.length,
    chargeShare: history?.length ? (charging.length / history.length) * 100 : null,
    dischargeShare: history?.length ? (discharging.length / history.length) * 100 : null,
    peakChargeCurrent: charging.length ? Math.max(...charging.map((p) => p.current)) : null,
    peakDischargeCurrent: discharging.length ? Math.min(...discharging.map((p) => p.current)) : null,
    averageChargeCurrent: average(charging, 'current'),
    averageDischargeCurrent: average(discharging, 'current'),
  }
}

/**
 * Lifespan estimate. Deliberately conservative and always presented as an estimate:
 * without months of real measurements this can only be an indicative projection.
 */
export function estimateLifespan({ history, settings, reading }) {
  const data = history || []
  const latest = reading || data[data.length - 1]
  const soh = latest?.soh
  const cycles = latest?.cycleCount

  if (!data.length || !Number.isFinite(soh) || !Number.isFinite(cycles)) {
    return {
      available: false,
      message: 'Collect at least a few days of telemetry before a lifespan projection can be calculated.',
    }
  }

  const first = data[0]
  const spanDays = Math.max(0.01, (latest.timestamp - first.timestamp) / 86400000)
  const sohDrop = Math.max(0, (first.soh ?? soh) - soh)
  const cycleDelta = Math.max(0, cycles - (first.cycleCount ?? cycles))
  const degradationPerCycle = cycleDelta > 2 ? sohDrop / cycleDelta : null
  const eolSoh = 60
  const ratedCycles = 3000
  const remainingByRating = Math.max(0, ratedCycles - cycles)
  const remainingBySoh =
    degradationPerCycle && degradationPerCycle > 0.000005
      ? Math.max(0, (soh - eolSoh) / degradationPerCycle)
      : null

  const remainingCycles = Math.min(
    remainingByRating,
    remainingBySoh === null ? remainingByRating : remainingBySoh,
  )

  const cyclesPerMonth = cycleDelta > 0 && spanDays > 0.5 ? cycleDelta / (spanDays / 30.44) : null
  const avgTemp = average(data, 'temperature')
  const thermalPenalty =
    avgTemp === null ? 1 : avgTemp >= 40 ? 0.7 : avgTemp >= 35 ? 0.82 : avgTemp >= 30 ? 0.93 : 1

  let remainingMonths = null
  if (cyclesPerMonth && cyclesPerMonth > 0) {
    remainingMonths = (remainingCycles / cyclesPerMonth) * thermalPenalty
  }

  const confidence = spanDays >= 30 ? 'Moderate' : spanDays >= 7 ? 'Low–moderate' : 'Low'
  const basis = [
    `Current SOH ${soh.toFixed(1)}% measured against ${settings.capacityAh} Ah rated capacity`,
    `${Math.round(cycles)} charge cycles logged · ${ratedCycles.toLocaleString()} cycle design rating`,
    `${spanDays >= 2 ? spanDays.toFixed(0) : spanDays.toFixed(1)} days of history · ${Math.round(cyclesPerMonth || 0)} cycles/month usage`,
    `Average pack temperature ${avgTemp !== null ? `${avgTemp.toFixed(1)} °C` : '—'} · thermal factor ×${thermalPenalty.toFixed(2)}`,
  ]

  return {
    available: true,
    remainingCycles: Math.round(remainingCycles),
    remainingMonths,
    remainingYears: remainingMonths !== null ? remainingMonths / 12 : null,
    degradationPerCycle,
    cyclesPerMonth,
    avgTemp,
    spanDays,
    confidence,
    thermalPenalty,
    eolSoh,
    ratedCycles,
    basis,
    caveat:
      'Estimate only. Projection uses the available history and assumes typical usage. Real service life depends on load profile, depth of discharge, ambient conditions and cell balancing. Verify with a capacity test before making warranty or replacement decisions.',
  }
}

export function pickWORST(a, b, mode = 'max') {
  if (a === null || a === undefined) return b
  if (b === null || b === undefined) return a
  return mode === 'max' ? Math.max(a, b) : Math.min(a, b)
}
