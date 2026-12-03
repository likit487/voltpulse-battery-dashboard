import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createDemoAlerts } from '../services/simulationService.js'

const COOLDOWN_MS = 90000
const MAX_ALERTS = 100

function makeId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  return `alert-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function useAlerts({ reading, sensors, settings, enabled, isDemo }) {
  const [alerts, setAlerts] = useState(() => (isDemo ? createDemoAlerts() : []))
  const cooldownRef = useRef({})
  const isDemoRef = useRef(isDemo)
  isDemoRef.current = isDemo

  useEffect(() => {
    if (!enabled || !reading) return
    if (!Number.isFinite(reading.voltage) && !Number.isFinite(reading.temperature)) return

    const now = Date.now()
    const candidates = []
    const add = (key, severity, type, title, message, value) => {
      const last = cooldownRef.current[key] || 0
      if (now - last < COOLDOWN_MS) return
      cooldownRef.current[key] = now
      candidates.push({
        id: makeId(),
        type,
        severity,
        title,
        message,
        value,
        timestamp: now,
        acknowledged: false,
        source: reading.source || 'esp32',
      })
    }

    if (Number.isFinite(reading.temperature)) {
      if (reading.temperature >= settings.tempCritical) {
        add(
          'temperature-critical',
          'critical',
          'temperature',
          'Critical battery overheating',
          `Pack temperature reached ${reading.temperature.toFixed(1)} °C, above the critical limit of ${settings.tempCritical} °C. Stop charging and allow the pack to cool.`,
          `${reading.temperature.toFixed(1)} °C`,
        )
      } else if (reading.temperature >= settings.tempWarning) {
        add(
          'temperature-warning',
          'warning',
          'temperature',
          'High battery temperature',
          `Pack temperature is ${reading.temperature.toFixed(1)} °C. Reduce load and verify cooling airflow.`,
          `${reading.temperature.toFixed(1)} °C`,
        )
      }
    }

    if (Number.isFinite(reading.soc)) {
      if (reading.soc <= settings.socCritical) {
        add(
          'soc-critical',
          'critical',
          'soc',
          'Battery critically low',
          `State of charge is ${reading.soc.toFixed(1)}%. Connect a charger immediately to prevent deep discharge.`,
          `${reading.soc.toFixed(1)}%`,
        )
      } else if (reading.soc <= settings.socLow) {
        add(
          'soc-warning',
          'warning',
          'soc',
          'Low battery charge',
          `State of charge dropped to ${reading.soc.toFixed(1)}%, below the ${settings.socLow}% reserve threshold.`,
          `${reading.soc.toFixed(1)}%`,
        )
      }
    }

    if (Number.isFinite(reading.voltage)) {
      if (reading.voltage > settings.voltageMax) {
        add(
          'voltage-high',
          'critical',
          'voltage',
          'Abnormal over-voltage',
          `Measured pack voltage is ${reading.voltage.toFixed(2)} V, above the safe limit of ${settings.voltageMax} V.`,
          `${reading.voltage.toFixed(2)} V`,
        )
      } else if (reading.voltage < settings.voltageMin) {
        add(
          'voltage-low',
          'critical',
          'voltage',
          'Abnormal under-voltage',
          `Measured pack voltage is ${reading.voltage.toFixed(2)} V, below the safe limit of ${settings.voltageMin} V.`,
          `${reading.voltage.toFixed(2)} V`,
        )
      }
    }

    if (Number.isFinite(reading.current) && Math.abs(reading.current) > settings.currentHigh) {
      add(
        'current-high',
        'critical',
        'current',
        'High current draw',
        `Pack current reached ${reading.current.toFixed(2)} A, exceeding the ${settings.currentHigh} A configured limit.`,
        `${reading.current.toFixed(2)} A`,
      )
    }

    if (Number.isFinite(reading.soh)) {
      if (reading.soh < 70) {
        add(
          'health-poor',
          'critical',
          'health',
          'Battery health degraded',
          `State of health is ${reading.soh.toFixed(1)}%. Capacity fade is significant — plan battery servicing or replacement.`,
          `${reading.soh.toFixed(1)}%`,
        )
      } else if (reading.soh < 80) {
        add(
          'health-fair',
          'warning',
          'health',
          'Battery health declining',
          `State of health is ${reading.soh.toFixed(1)}%, below the 80% replacement guideline.`,
          `${reading.soh.toFixed(1)}%`,
        )
      }
    }

    sensors.forEach((sensor) => {
      if (sensor.status === 'disconnected') {
        const critical = sensor.id === 'esp32' || sensor.id === 'bms'
        add(
          `sensor-${sensor.id}`,
          critical ? 'critical' : 'warning',
          'sensor',
          `${sensor.name} disconnected`,
          isDemoRef.current
            ? `${sensor.name} is not reporting telemetry in simulation mode. Values may be incomplete.`
            : `${sensor.name} stopped sending telemetry. Check wiring, power and the ESP32 serial log.`,
          sensor.id === 'esp32' ? 'LINK DOWN' : 'NO SIGNAL',
        )
      }
    })

    if (candidates.length) {
      setAlerts((previous) => [...candidates, ...previous].slice(0, MAX_ALERTS))
    }
  }, [reading, sensors, enabled, settings])

  const acknowledge = useCallback((id) => {
    setAlerts((previous) =>
      previous.map((alert) => (alert.id === id ? { ...alert, acknowledged: true } : alert)),
    )
  }, [])

  const acknowledgeAll = useCallback(() => {
    setAlerts((previous) => previous.map((alert) => ({ ...alert, acknowledged: true })))
  }, [])

  const dismiss = useCallback((id) => {
    setAlerts((previous) => previous.filter((alert) => alert.id !== id))
  }, [])

  const clearAll = useCallback(() => setAlerts([]), [])

  const pushTestAlert = useCallback(() => {
    setAlerts((previous) =>
      [
        {
          id: makeId(),
          type: 'system',
          severity: 'info',
          title: 'Test notification',
          message: 'Notification pipeline is working. In production this event would be delivered to email and webhook subscribers.',
          timestamp: Date.now(),
          acknowledged: false,
          source: isDemoRef.current ? 'simulation' : 'esp32',
          value: 'TEST',
        },
        ...previous,
      ].slice(0, MAX_ALERTS),
    )
  }, [])

  const counts = useMemo(
    () => ({
      total: alerts.length,
      unread: alerts.filter((alert) => !alert.acknowledged).length,
      critical: alerts.filter((alert) => alert.severity === 'critical' && !alert.acknowledged).length,
      warning: alerts.filter((alert) => alert.severity === 'warning' && !alert.acknowledged).length,
      info: alerts.filter((alert) => alert.severity === 'info' && !alert.acknowledged).length,
    }),
    [alerts],
  )

  return {
    alerts,
    counts,
    acknowledge,
    acknowledgeAll,
    dismiss,
    clearAll,
    pushTestAlert,
  }
}
