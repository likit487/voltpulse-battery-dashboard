import express from 'express'
import cors from 'cors'
import { createServer } from 'node:http'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Server } from 'socket.io'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const PORT = Number(process.env.PORT || 3001)
const HOST = process.env.HOST || '0.0.0.0'
const MAX_HISTORY = Number(process.env.MAX_HISTORY || 5000)
const DEVICE_STALE_MS = Number(process.env.DEVICE_STALE_MS || 15000)
const INGEST_TOKEN = process.env.INGEST_TOKEN || ''
const ALLOWED_ORIGINS = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((origin) => origin.trim())
  : '*'

const app = express()
const httpServer = createServer(app)
const io = new Server(httpServer, {
  cors: {
    origin: ALLOWED_ORIGINS,
    methods: ['GET', 'POST'],
  },
  pingTimeout: 25000,
  pingInterval: 20000,
})

app.disable('x-powered-by')
app.use(cors({ origin: ALLOWED_ORIGINS === '*' ? true : ALLOWED_ORIGINS }))
app.use(express.json({ limit: '32kb' }))

const state = {
  latest: null,
  readings: [],
  lastSeen: null,
  deviceId: null,
  deviceConnected: false,
  startedAt: Date.now(),
  totalReadings: 0,
  rejectedReadings: 0,
}

const round = (value, digits = 1) => {
  const factor = 10 ** digits
  return Math.round(value * factor) / factor
}

function conditionFromSoh(soh) {
  if (!Number.isFinite(soh)) return null
  if (soh >= 90) return 'Excellent'
  if (soh >= 80) return 'Good'
  if (soh >= 70) return 'Fair'
  return 'Poor'
}

function parseTimestamp(value) {
  if (value === undefined || value === null) return Date.now()
  if (typeof value === 'number') return Number.isFinite(value) ? (value < 1e12 ? Math.round(value * 1000) : Math.round(value)) : null
  const parsed = Date.parse(value)
  return Number.isNaN(parsed) ? null : parsed
}

function validateReading(body) {
  const errors = []
  const numeric = (key, min, max, required = true) => {
    const value = body[key]
    if (value === undefined || value === null || value === '') {
      if (required) errors.push(`${key} is required`)
      return null
    }
    const number = Number(value)
    if (!Number.isFinite(number)) {
      errors.push(`${key} must be a finite number`)
      return null
    }
    if (number < min || number > max) {
      errors.push(`${key} must be between ${min} and ${max}`)
      return null
    }
    return number
  }

  const voltage = numeric('voltage', 0, 120)
  const current = numeric('current', -500, 500)
  const temperature = numeric('temperature', -40, 150)
  const soc = numeric('soc', 0, 100)
  const soh = numeric('soh', 0, 100, false)
  const cycleCount = numeric('cycleCount', 0, 250000, false)
  const timestamp = parseTimestamp(body.timestamp ?? body.ts)
  if (timestamp === null) errors.push('timestamp must be a valid ISO date or epoch milliseconds')

  let status = body.status
  if (status !== undefined && !['charging', 'discharging', 'idle'].includes(status)) {
    errors.push('status must be charging, discharging or idle')
  }
  if (!status && Number.isFinite(current)) {
    status = current > 0.35 ? 'charging' : current < -0.35 ? 'discharging' : 'idle'
  }

  return {
    errors,
    value: {
      voltage,
      current,
      temperature,
      soc,
      soh,
      cycleCount,
      timestamp,
      status: status || 'idle',
      deviceId: typeof body.deviceId === 'string' ? body.deviceId.slice(0, 80) : 'esp32-battery-monitor',
      nominalVoltage: Number.isFinite(Number(body.nominalVoltage)) ? Number(body.nominalVoltage) : null,
      capacityAh: Number.isFinite(Number(body.capacityAh)) ? Number(body.capacityAh) : null,
    },
  }
}

function getStatus() {
  const now = Date.now()
  return {
    deviceConnected: state.deviceConnected,
    lastSeen: state.lastSeen,
    staleAfterMs: DEVICE_STALE_MS,
    readings: state.readings.length,
    totalReadings: state.totalReadings,
    rejectedReadings: state.rejectedReadings,
    uptimeSeconds: Math.round((now - state.startedAt) / 1000),
    serverTime: now,
    latestTimestamp: state.latest?.timestamp || null,
  }
}

function requireIngestToken(req, res, next) {
  if (!INGEST_TOKEN) return next()
  const header = req.headers.authorization || ''
  if (header !== `Bearer ${INGEST_TOKEN}`) {
    return res.status(401).json({ error: 'Unauthorized', message: 'Provide the configured INGEST_TOKEN as a Bearer token.' })
  }
  return next()
}

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'voltpulse-backend',
    version: '1.0.0',
    uptimeSeconds: Math.round((Date.now() - state.startedAt) / 1000),
    readings: state.readings.length,
    totalReadings: state.totalReadings,
    deviceConnected: state.deviceConnected,
    lastSeen: state.lastSeen,
    storage: 'in-memory',
    timestamp: Date.now(),
  })
})

app.get('/api/sensors/status', (req, res) => {
  res.json(getStatus())
})

app.get('/api/sensors/latest', (req, res) => {
  res.json({
    reading: state.latest,
    deviceConnected: state.deviceConnected,
    lastSeen: state.lastSeen,
  })
})

app.get('/api/sensors/history', (req, res) => {
  const requested = req.query.limit === undefined ? 500 : Number(req.query.limit)
  if (!Number.isInteger(requested) || requested < 1 || requested > MAX_HISTORY) {
    return res.status(400).json({ error: `limit must be an integer between 1 and ${MAX_HISTORY}` })
  }
  const readings = state.readings.slice(-requested)
  return res.json({ count: readings.length, readings })
})

app.post('/api/sensors/reading', requireIngestToken, (req, res) => {
  const { errors, value } = validateReading(req.body || {})
  if (errors.length) {
    state.rejectedReadings += 1
    return res.status(422).json({ error: 'Invalid sensor reading', details: errors })
  }

  const timestamp = value.timestamp
  const status =
    value.status ||
    (value.current > 0.35 ? 'charging' : value.current < -0.35 ? 'discharging' : 'idle')
  const reading = {
    id: `esp32-${timestamp}-${state.totalReadings + 1}`,
    timestamp,
    deviceId: value.deviceId,
    voltage: round(value.voltage, 2),
    current: round(value.current, 2),
    temperature: round(value.temperature, 1),
    soc: round(value.soc, 1),
    soh: value.soh === null ? null : round(value.soh, 2),
    power: round(value.voltage * value.current, 1),
    cycleCount: Math.round(value.cycleCount || 0),
    status,
    condition: conditionFromSoh(value.soh),
    source: 'esp32',
    nominalVoltage: value.nominalVoltage,
    capacityAh: value.capacityAh,
    receivedAt: Date.now(),
  }

  state.latest = reading
  state.readings.push(reading)
  if (state.readings.length > MAX_HISTORY) {
    state.readings = state.readings.slice(state.readings.length - MAX_HISTORY)
  }
  state.lastSeen = Date.now()
  state.deviceId = value.deviceId
  state.totalReadings += 1
  if (!state.deviceConnected) state.deviceConnected = true

  io.emit('battery:reading', reading)
  io.emit('sensors:status', getStatus())

  return res.status(201).json({ accepted: true, reading })
})

app.post('/api/sensors/heartbeat', requireIngestToken, (req, res) => {
  const deviceId =
    typeof req.body?.deviceId === 'string' ? req.body.deviceId.slice(0, 80) : 'esp32-battery-monitor'
  state.lastSeen = Date.now()
  state.deviceId = deviceId
  if (!state.deviceConnected) {
    state.deviceConnected = true
    io.emit('sensors:status', getStatus())
  }
  res.json({ ok: true, deviceId, timestamp: state.lastSeen })
})

app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Not found', path: req.originalUrl })
})

// Serve the built dashboard when present (production mode).
const distDir = path.join(__dirname, '..', 'dist')
if (existsSync(distDir)) {
  app.use(express.static(distDir))
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) return next()
    return res.sendFile(path.join(distDir, 'index.html'))
  })
}

// JSON error handling (including malformed bodies and oversized payloads).
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error)
  if (error?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Malformed JSON body' })
  }
  if (error?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Payload too large', limit: '32kb' })
  }
  console.error('[voltpulse] unhandled request error:', error?.message || error)
  return res.status(500).json({ error: 'Internal server error' })
})

io.on('connection', (socket) => {
  socket.emit('sensors:status', getStatus())
  if (state.latest) socket.emit('battery:reading', state.latest)
  socket.on('disconnect', () => {
    // Hardware telemetry remains available to future clients; no per-socket state is kept.
  })
})

// Connection watchdog: mark the ESP32 offline when its heartbeat goes stale.
const watchdog = setInterval(() => {
  if (state.lastSeen && Date.now() - state.lastSeen > DEVICE_STALE_MS) {
    if (state.deviceConnected) {
      state.deviceConnected = false
      io.emit('sensors:status', getStatus())
    }
  }
  io.emit('sensors:status', getStatus())
}, 5000)

httpServer.listen(PORT, HOST, () => {
  console.log(`[voltpulse] API + Socket.IO listening on http://localhost:${PORT}`)
  console.log(`[voltpulse] ESP32 ingest: POST http://localhost:${PORT}/api/sensors/reading`)
  console.log(`[voltpulse] ingest auth: ${INGEST_TOKEN ? 'Bearer token required' : 'disabled (demo mode)'}`)
})

function shutdown(signal) {
  console.log(`[voltpulse] ${signal} received, shutting down…`)
  clearInterval(watchdog)
  io.close()
  httpServer.close(() => process.exit(0))
  setTimeout(() => process.exit(1), 5000).unref()
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
