import { clamp, conditionFromSoh, round } from './format.js'

export const DEFAULT_SETTINGS = {
  profile: 'normal',
  sampleInterval: 2000,
  capacityAh: 100,
  nominalVoltage: 25.6,
  cellCount: 7,
  tempWarning: 45,
  tempCritical: 58,
  socLow: 20,
  socCritical: 10,
  voltageMin: 21.5,
  voltageMax: 28.8,
  currentHigh: 40,
  autoAlerts: true,
}

export const PROFILES = {
  normal: {
    key: 'normal',
    name: 'Normal operation',
    description: 'A healthy 100 Ah pack with moderate charge and discharge currents.',
    soc: 72,
    soh: 96.4,
    cycles: 218,
    ambient: 24,
    chargeCurrent: 16,
    dischargeCurrent: 11.5,
    heatFactor: 0.32,
    internalResistance: 0.018,
    degradationFactor: 1,
    spikeRate: 0.35,
  },
  stress: {
    key: 'stress',
    name: 'High stress',
    description: 'Aggressive loads, elevated ambient heat and frequent thermal events.',
    soc: 63,
    soh: 85.6,
    cycles: 764,
    ambient: 31,
    chargeCurrent: 27,
    dischargeCurrent: 23,
    heatFactor: 0.55,
    internalResistance: 0.031,
    degradationFactor: 2.6,
    spikeRate: 1,
  },
  aged: {
    key: 'aged',
    name: 'Aged battery',
    description: 'A heavily cycled pack showing capacity fade and higher internal resistance.',
    soc: 43,
    soh: 72.1,
    cycles: 1548,
    ambient: 26.5,
    chargeCurrent: 9.5,
    dischargeCurrent: 8.2,
    heatFactor: 0.46,
    internalResistance: 0.049,
    degradationFactor: 2.1,
    spikeRate: 0.7,
  },
}

const jitter = (scale) => (Math.random() - 0.5) * 2 * scale

function createState(settings) {
  const profile = PROFILES[settings.profile] || PROFILES.normal
  return {
    soc: profile.soc,
    soh: profile.soh,
    cycleCount: profile.cycles,
    temperature: profile.ambient + 6,
    phase: 'discharging',
    phaseHours: 0,
    throughputAh: 0,
    voltageBias: 0,
    currentBias: 0,
    temperatureOffset: 0,
    lastTimestamp: Date.now(),
  }
}

function pickPhase(state, profile) {
  if (state.phase === 'charging' && state.soc >= 96.5) {
    state.phase = Math.random() < 0.8 ? 'discharging' : 'idle'
    state.phaseHours = 0
  } else if (state.phase === 'discharging' && state.soc <= 18) {
    state.phase = 'charging'
    state.phaseHours = 0
  } else if (state.phase === 'idle' && state.phaseHours > 0.35) {
    state.phase = state.soc > 55 ? 'discharging' : 'charging'
    state.phaseHours = 0
  } else if (state.phaseHours > 9) {
    state.phase = state.phase === 'charging' ? 'discharging' : 'charging'
    state.phaseHours = 0
  }
}

function phaseCurrent(state, profile) {
  if (state.phase === 'charging') {
    const taper = state.soc > 90 ? 0.45 : 1
    return profile.chargeCurrent * taper + jitter(0.9)
  }
  if (state.phase === 'discharging') {
    return -profile.dischargeCurrent + jitter(1.1)
  }
  return jitter(0.25)
}

/**
 * Advance the simulation by dtMs. Returns a new immutable reading plus the next state.
 * Simulation is intentionally isolated from hardware telemetry.
 */
export function advanceSimulation(previousState, settings, dtMs, options = {}) {
  const profile = PROFILES[settings.profile] || PROFILES.normal
  const state = { ...previousState }
  const dtSeconds = Math.max(0, dtMs / 1000)
  const dtHours = dtSeconds / 3600
  const mode = options.mode || 'live'

  pickPhase(state, profile)
  state.phaseHours += dtHours

  const current = phaseCurrent(state, profile) + state.currentBias
  const charging = state.phase === 'charging'

  // State of charge integration (coulomb counting, simplified)
  if (dtHours > 0) {
    const deltaSoc = (current * dtHours * 100) / Math.max(1, settings.capacityAh)
    state.soc = clamp(state.soc + deltaSoc * 0.98, 0, 100)
    state.throughputAh += Math.abs(current) * dtHours
    state.cycleCount += (Math.abs(current) * dtHours) / Math.max(1, settings.capacityAh)
  }

  // Thermal model: approaches ambient + load-driven heat, with random thermal events.
  const targetTemp =
    profile.ambient +
    Math.abs(current) * profile.heatFactor +
    (charging ? 1.4 : 0) +
    (Math.abs(current) > settings.currentHigh ? 3 : 0) +
    state.temperatureOffset
  const thermalAlpha = dtSeconds > 0 ? 1 - Math.exp(-dtSeconds / 260) : 0
  state.temperature += (targetTemp - state.temperature) * thermalAlpha

  if (dtSeconds > 0) {
    const thermalEventChance = mode === 'seed' ? profile.spikeRate * 0.009 : profile.spikeRate * 0.00055
    if (Math.random() < thermalEventChance) {
      state.temperature += 12 + Math.random() * 14
    }
    state.temperature += jitter(0.12)
    state.temperature = clamp(state.temperature, -5, 92)
  }

  // Health fade based on throughput and thermal stress
  if (dtHours > 0) {
    const thermalStress = Math.max(0, state.temperature - 35) / 30
    state.soh = clamp(
      state.soh - dtHours * (0.00085 * profile.degradationFactor + thermalStress * 0.0032),
      35,
      100,
    )
  }

  // Open-circuit voltage approximates a 7S LiFePO4 curve, modified by IR drop.
  const ocv = 20.6 + 6.9 * Math.pow(clamp(state.soc, 0, 100) / 100, 0.92)
  const voltage = clamp(
    ocv + current * profile.internalResistance + state.voltageBias + jitter(0.025),
    17,
    31,
  )

  const timestamp = Date.now()
  const status = current > 0.35 ? 'charging' : current < -0.35 ? 'discharging' : 'idle'
  const soh = round(state.soh, 2)

  const reading = {
    id: `${options.source || 'simulation'}-${timestamp}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp,
    voltage: round(voltage, 2),
    current: round(current, 2),
    temperature: round(state.temperature, 1),
    soc: round(clamp(state.soc, 0, 100), 1),
    soh,
    power: round(voltage * current, 1),
    cycleCount: Math.round(state.cycleCount),
    status,
    condition: conditionFromSoh(soh),
    source: options.source || 'simulation',
    nominalVoltage: settings.nominalVoltage,
    capacityAh: settings.capacityAh,
  }

  if (dtSeconds > 0) {
    const decay = Math.exp(-dtSeconds / 45)
    state.voltageBias *= decay
    state.currentBias *= decay
    state.temperatureOffset *= decay
  }
  state.lastTimestamp = timestamp

  return { reading, state }
}

function buildSeedTimestamps(now) {
  const stamps = new Set()
  const day = 86400000
  for (let t = now - 30 * day; t <= now; t += day / 24) {
    stamps.add(Math.round(t / 1000) * 1000)
  }
  for (let t = now - day; t <= now; t += 5 * 60000) {
    stamps.add(Math.round(t / 1000) * 1000)
  }
  for (let t = now - 3600000; t <= now; t += 15000) {
    stamps.add(Math.round(t / 1000) * 1000)
  }
  return [...stamps].sort((a, b) => a - b)
}

/**
 * Builds 30 days of clearly-labelled demo history plus the live simulation state.
 */
export function createSimulationSeed(settings) {
  const now = Date.now()
  const state = createState(settings)
  const timestamps = buildSeedTimestamps(now)
  const readings = []
  let previousTimestamp = timestamps[0]

  for (let i = 0; i < timestamps.length; i += 1) {
    const timestamp = timestamps[i]
    const dt = i === 0 ? 0 : timestamp - previousTimestamp
    let result = advanceSimulation(state, settings, dt, { mode: 'seed', source: 'simulation' })
    result.reading.timestamp = timestamp
    result.reading.id = `simulation-${timestamp}-${i}`
    readings.push(result.reading)
    Object.assign(state, result.state)
    previousTimestamp = timestamp
  }

  const latest = readings[readings.length - 1]
  return { readings, state, latest }
}

export function scenarioBias(currentState, settings, scenario) {
  const state = { ...currentState }
  if (scenario === 'overheat') {
    state.temperature = Math.max(state.temperature, settings.tempCritical + 4 + Math.random() * 3)
  }
  if (scenario === 'lowSoc') {
    state.soc = Math.max(0, settings.socCritical - 3)
  }
  if (scenario === 'overvoltage') {
    state.voltageBias = Math.max(1.5, settings.voltageMax - (20.6 + 6.9 * Math.pow(state.soc / 100, 0.92)) + 1.2)
  }
  if (scenario === 'highCurrent') {
    state.currentBias = settings.currentHigh + 6 + Math.random() * 5
    state.phase = 'charging'
  }
  if (scenario === 'degradation') {
    state.soh = Math.max(42, state.soh - 14)
  }
  if (scenario === 'recover') {
    state.temperature = 30
    state.soc = 68
    state.voltageBias = 0
    state.currentBias = 0
    state.temperatureOffset = 0
    state.phase = 'discharging'
  }
  return state
}

export function createDemoAlerts(now = Date.now()) {
  return [
    {
      id: `demo-alert-${now}-1`,
      type: 'temperature',
      severity: 'warning',
      title: 'Elevated pack temperature',
      message: 'Pack temperature reached 47.8 °C for 4 consecutive samples during fast charging.',
      timestamp: now - 2.4 * 3600000,
      acknowledged: false,
      source: 'simulation',
      value: '47.8 °C',
    },
    {
      id: `demo-alert-${now}-2`,
      type: 'temperature',
      severity: 'critical',
      title: 'Thermal spike detected',
      message: 'A short 63.2 °C thermal event was recorded. Cooling recovered within 9 minutes.',
      timestamp: now - 27 * 3600000,
      acknowledged: true,
      source: 'simulation',
      value: '63.2 °C',
    },
    {
      id: `demo-alert-${now}-3`,
      type: 'health',
      severity: 'info',
      title: 'Capacity degradation trend',
      message: 'SOH declined by 0.4% over the last 30 days — within the expected degradation curve.',
      timestamp: now - 3 * 86400000,
      acknowledged: false,
      source: 'simulation',
      value: '−0.4%',
    },
    {
      id: `demo-alert-${now}-4`,
      type: 'soc',
      severity: 'warning',
      title: 'Low state of charge',
      message: 'State of charge dropped below 20%. Discharge load was limited automatically.',
      timestamp: now - 4.2 * 86400000,
      acknowledged: true,
      source: 'simulation',
      value: '18.2%',
    },
  ]
}

export const SENSOR_DEFINITIONS = [
  {
    id: 'esp32',
    name: 'ESP32 Controller',
    kind: 'controller',
    model: 'ESP32-WROOM-32',
    protocol: 'Wi-Fi · 2.4 GHz',
    pin: '—',
    description: 'Edge gateway sampling sensors and streaming telemetry over WebSocket.',
  },
  {
    id: 'temperature',
    name: 'Temperature Sensor',
    kind: 'sensor',
    model: 'DS18B20',
    protocol: '1-Wire',
    pin: 'GPIO 4',
    description: 'Digital probe mounted on the battery pack surface.',
  },
  {
    id: 'voltage',
    name: 'Voltage Sensor',
    kind: 'sensor',
    model: 'INA226 + divider',
    protocol: 'I²C',
    pin: 'GPIO 21/22',
    description: 'High-side pack voltage measurement with 0.1% precision divider.',
  },
  {
    id: 'current',
    name: 'Current Sensor',
    kind: 'sensor',
    model: 'ACS712 · 30 A',
    protocol: 'Analog',
    pin: 'GPIO 34',
    description: 'Hall-effect current sensing for charge and discharge paths.',
  },
  {
    id: 'bms',
    name: 'Battery Management System',
    kind: 'system',
    model: 'JBD-SP04S020',
    protocol: 'UART',
    pin: 'GPIO 16/17',
    description: 'Provides cell balancing, protection and cycle statistics.',
  },
]

export function buildSensors({ simulationOn, overrides = {}, reading, hardwareOnline, backendOnline }) {
  const now = Date.now()
  return SENSOR_DEFINITIONS.map((definition) => {
    let status = 'disconnected'
    let detail = 'No telemetry'
    let lastSeen = null
    let metrics = []

    if (simulationOn) {
      const forcedOffline = Boolean(overrides[definition.id])
      status = forcedOffline ? 'disconnected' : 'connected'
      lastSeen = forcedOffline ? now - 90000 : reading?.timestamp || now
      detail = forcedOffline ? 'Link lost · simulated fault' : 'Simulated device online'
      if (definition.id === 'esp32') {
        metrics = [
          { label: 'RSSI', value: forcedOffline ? '—' : '−58 dBm' },
          { label: 'Uptime', value: forcedOffline ? '—' : '6d 14h' },
          { label: 'Address', value: '192.168.1.42' },
        ]
      }
      if (definition.id === 'temperature' && reading) {
        metrics = [
          { label: 'Reading', value: `${reading.temperature.toFixed(1)} °C` },
          { label: 'Sample rate', value: '0.5 Hz' },
        ]
      }
      if (definition.id === 'voltage' && reading) {
        metrics = [
          { label: 'Reading', value: `${reading.voltage.toFixed(2)} V` },
          { label: 'Resolution', value: '1.25 mV' },
        ]
      }
      if (definition.id === 'current' && reading) {
        metrics = [
          { label: 'Reading', value: `${reading.current.toFixed(2)} A` },
          { label: 'Range', value: '±30 A' },
        ]
      }
      if (definition.id === 'bms' && reading) {
        metrics = [
          { label: 'Cycles', value: `${reading.cycleCount}` },
          { label: 'Pack', value: '7S · LiFePO4' },
        ]
      }
    } else if (hardwareOnline && reading) {
      status = 'connected'
      lastSeen = reading.timestamp || now
      detail = 'ESP32 telemetry online'
      if (definition.id === 'esp32') {
        metrics = [
          { label: 'Transport', value: 'Socket.IO' },
          { label: 'Backend', value: backendOnline ? 'reachable' : 'offline' },
        ]
      }
      if (definition.id === 'temperature') metrics = [{ label: 'Reading', value: `${reading.temperature.toFixed(1)} °C` }]
      if (definition.id === 'voltage') metrics = [{ label: 'Reading', value: `${reading.voltage.toFixed(2)} V` }]
      if (definition.id === 'current') metrics = [{ label: 'Reading', value: `${reading.current.toFixed(2)} A` }]
      if (definition.id === 'bms') metrics = [{ label: 'Cycles', value: `${reading.cycleCount}` }]
    } else {
      detail = backendOnline ? 'Waiting for ESP32 heartbeat' : 'Backend unreachable'
    }

    return {
      ...definition,
      status,
      detail,
      lastSeen,
      metrics,
      latencyMs: status === 'connected' ? 18 + Math.round(Math.random() * 22) : null,
    }
  })
}
