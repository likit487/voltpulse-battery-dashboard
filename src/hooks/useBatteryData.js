import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocalStorage } from './useLocalStorage.js'
import { useNow } from './useRelativeTime.js'
import {
  DEFAULT_SETTINGS,
  advanceSimulation,
  buildSensors,
  createSimulationSeed,
  scenarioBias,
} from '../services/simulationService.js'
import { normalizeReading } from '../services/normalizeReading.js'
import { api } from '../services/api.js'
import { createHardwareSocket, disconnectHardwareSocket } from '../services/socketService.js'

const MAX_HISTORY = 5000

function appendReading(history, reading) {
  if (!reading) return history
  const merged = [...history, reading]
  return merged.length > MAX_HISTORY ? merged.slice(merged.length - MAX_HISTORY) : merged
}

export function useBatteryData() {
  const [storedSettings, setStoredSettings] = useLocalStorage('voltpulse.settings', DEFAULT_SETTINGS)
  const [simulationOn, setSimulationOn] = useLocalStorage('voltpulse.simulation', true)

  const settings = useMemo(
    () => ({ ...DEFAULT_SETTINGS, ...(storedSettings || {}) }),
    [storedSettings],
  )
  const settingsRef = useRef(settings)
  settingsRef.current = settings

  const initialSeedRef = useRef(null)
  if (!initialSeedRef.current) {
    initialSeedRef.current = createSimulationSeed(settings)
  }
  const initialSeed = initialSeedRef.current

  const [simData, setSimData] = useState(() => ({
    history: initialSeed.readings,
    state: initialSeed.state,
    latest: initialSeed.latest,
  }))
  const simStateRef = useRef(initialSeed.state)

  const [hardware, setHardware] = useState({ latest: null, history: [] })
  const [socketConnected, setSocketConnected] = useState(false)
  const [socketError, setSocketError] = useState(null)
  const [backend, setBackend] = useState({
    online: false,
    checking: false,
    error: null,
    lastCheck: null,
    uptime: null,
    readings: 0,
    deviceConnected: false,
  })
  const [sensorOverrides, setSensorOverrides] = useState({})
  const [retryToken, setRetryToken] = useState(0)
  const clock = useNow(5000)

  const prevProfileRef = useRef(settings.profile)

  const regenerate = useCallback((profileKey, overrides = {}) => {
    const nextSettings = {
      ...settingsRef.current,
      ...overrides,
      ...(profileKey ? { profile: profileKey } : {}),
    }
    const seed = createSimulationSeed(nextSettings)
    simStateRef.current = seed.state
    setSimData({ history: seed.readings, state: seed.state, latest: seed.latest })
    setSensorOverrides({})
  }, [])

  // Rebuild the demo dataset when the battery profile changes.
  useEffect(() => {
    if (prevProfileRef.current !== settings.profile) {
      prevProfileRef.current = settings.profile
      regenerate(settings.profile)
    }
  }, [settings.profile, regenerate])

  // Simulation tick — fully isolated from hardware telemetry.
  useEffect(() => {
    if (!simulationOn) return undefined
    const interval = Math.max(500, Number(settings.sampleInterval) || 2000)
    const tick = () => {
      const config = settingsRef.current
      const result = advanceSimulation(simStateRef.current, config, interval, {
        mode: 'live',
        source: 'simulation',
      })
      simStateRef.current = result.state
      setSimData((previous) => ({
        state: result.state,
        latest: result.reading,
        history: appendReading(previous.history, result.reading),
      }))
    }
    const timer = setInterval(tick, interval)
    return () => clearInterval(timer)
  }, [simulationOn, settings.sampleInterval])

  // Hardware transport — only active when simulation is off.
  useEffect(() => {
    if (simulationOn) {
      disconnectHardwareSocket()
      setSocketConnected(false)
      setSocketError(null)
      return undefined
    }

    let active = true
    let healthTimer = null

    const checkHealth = async () => {
      setBackend((prev) => ({ ...prev, checking: true }))
      try {
        const health = await api.health()
        if (!active) return
        setBackend((prev) => ({
          ...prev,
          online: true,
          checking: false,
          error: null,
          lastCheck: Date.now(),
          uptime: health.uptimeSeconds ?? null,
          readings: health.readings ?? 0,
          deviceConnected: Boolean(health.deviceConnected),
        }))
      } catch (error) {
        if (!active) return
        setBackend((prev) => ({
          ...prev,
          online: false,
          checking: false,
          error: error?.message || 'Backend unavailable',
          lastCheck: Date.now(),
          deviceConnected: false,
        }))
      }
    }

    const socket = createHardwareSocket({
      onReading: (raw) => {
        if (!active) return
        const reading = normalizeReading(raw)
        setHardware((prev) => ({
          latest: reading,
          history: appendReading(prev.history, reading),
        }))
      },
      onStatus: (status) => {
        if (!active) return
        setBackend((prev) => ({
          ...prev,
          deviceConnected: Boolean(status?.deviceConnected),
          readings: status?.readings ?? prev.readings,
        }))
      },
      onConnectionChange: ({ connected, error }) => {
        if (!active) return
        setSocketConnected(connected)
        setSocketError(error)
        if (connected) {
          setBackend((prev) => ({ ...prev, online: true, error: null, lastCheck: Date.now() }))
        }
      },
    })

    checkHealth()
    healthTimer = setInterval(checkHealth, 12000)

    api
      .history(800)
      .then((response) => {
        if (!active) return
        const readings = Array.isArray(response?.readings)
          ? response.readings.map(normalizeReading)
          : []
        if (!readings.length) return
        readings.sort((a, b) => a.timestamp - b.timestamp)
        setHardware((prev) => ({
          latest: readings[readings.length - 1] || prev.latest,
          history: readings.slice(-MAX_HISTORY),
        }))
      })
      .catch(() => {
        // No backend yet — expected until `npm run server` is started.
      })

    return () => {
      active = false
      clearInterval(healthTimer)
      socket?.removeAllListeners()
      disconnectHardwareSocket()
    }
  }, [simulationOn, retryToken])

  const updateSettings = useCallback(
    (patch) => {
      setStoredSettings((previous) => ({ ...DEFAULT_SETTINGS, ...(previous || {}), ...patch }))
    },
    [setStoredSettings],
  )

  const resetSettings = useCallback(() => {
    setStoredSettings(DEFAULT_SETTINGS)
    regenerate('normal')
    prevProfileRef.current = 'normal'
  }, [regenerate, setStoredSettings])

  const toggleSensor = useCallback((sensorId) => {
    setSensorOverrides((previous) => ({ ...previous, [sensorId]: !previous[sensorId] }))
  }, [])

  const resetSensors = useCallback(() => setSensorOverrides({}), [])

  const setSimulationEnabled = useCallback(
    (enabled) => {
      setSimulationOn(Boolean(enabled))
    },
    [setSimulationOn],
  )

  const retryConnection = useCallback(() => setRetryToken((n) => n + 1), [])

  const injectScenario = useCallback(
    (scenario) => {
      if (!simulationOn) return false
      if (scenario === 'disconnect') {
        setSensorOverrides((previous) => ({ ...previous, temperature: true }))
        return true
      }
      const biased = scenarioBias(simStateRef.current, settingsRef.current, scenario)
      const result = advanceSimulation(biased, settingsRef.current, 0, {
        mode: 'live',
        source: 'simulation',
      })
      simStateRef.current = result.state
      setSimData((previous) => ({
        state: result.state,
        latest: result.reading,
        history: appendReading(previous.history, result.reading),
      }))
      return true
    },
    [simulationOn],
  )

  const hardwareFresh = Boolean(
    hardware.latest && clock - hardware.latest.timestamp < 20000,
  )

  const reading = simulationOn ? simData.latest : hardware.latest
  const history = simulationOn ? simData.history : hardware.history
  const dataSource = simulationOn ? 'simulation' : hardware.latest ? 'esp32' : 'none'
  const isDemo = simulationOn

  const sensors = useMemo(
    () =>
      buildSensors({
        simulationOn,
        overrides: sensorOverrides,
        reading,
        hardwareOnline: socketConnected && hardwareFresh,
        backendOnline: backend.online,
      }),
    [simulationOn, sensorOverrides, reading, socketConnected, hardwareFresh, backend.online],
  )

  const health = useMemo(() => {
    if (!reading) {
      return { soh: null, soc: null, condition: '—', degradation: null, cycles: null }
    }
    return {
      soh: reading.soh,
      soc: reading.soc,
      condition: reading.condition,
      degradation: Number.isFinite(reading.soh) ? Math.max(0, 100 - reading.soh) : null,
      cycles: reading.cycleCount,
    }
  }, [reading])

  return {
    settings,
    updateSettings,
    resetSettings,
    simulationOn,
    setSimulationEnabled,
    simulation: {
      history: simData.history,
      latest: simData.latest,
      reset: regenerate,
      injectScenario,
    },
    reading,
    history,
    dataSource,
    isDemo,
    health,
    sensors,
    sensorOverrides,
    toggleSensor,
    resetSensors,
    backend: {
      ...backend,
      socketConnected,
      error: socketError || backend.error,
      fresh: hardwareFresh,
    },
    hardwareLatest: hardware.latest,
    retryConnection,
    lastUpdated: reading?.timestamp || null,
  }
}
