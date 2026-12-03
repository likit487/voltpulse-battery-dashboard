export const PERIODS = [
  { key: '1h', label: 'Last hour', short: '1H', ms: 60 * 60 * 1000 },
  { key: '24h', label: 'Last 24 hours', short: '24H', ms: 24 * 60 * 60 * 1000 },
  { key: '7d', label: 'Last 7 days', short: '7D', ms: 7 * 24 * 60 * 60 * 1000 },
  { key: '30d', label: 'Last 30 days', short: '30D', ms: 30 * 24 * 60 * 60 * 1000 },
]

export const CONDITION_META = {
  Excellent: {
    color: '#22c55e',
    text: 'text-emerald-300',
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/25',
    gradient: 'from-emerald-400 to-teal-500',
    label: 'Excellent',
  },
  Good: {
    color: '#38bdf8',
    text: 'text-sky-300',
    bg: 'bg-sky-500/10',
    border: 'border-sky-500/25',
    gradient: 'from-sky-400 to-blue-500',
    label: 'Good',
  },
  Fair: {
    color: '#f59e0b',
    text: 'text-amber-300',
    bg: 'bg-amber-500/10',
    border: 'border-amber-500/25',
    gradient: 'from-amber-400 to-orange-500',
    label: 'Fair',
  },
  Poor: {
    color: '#ef4444',
    text: 'text-red-300',
    bg: 'bg-red-500/10',
    border: 'border-red-500/25',
    gradient: 'from-red-400 to-rose-600',
    label: 'Poor',
  },
}

export const SEVERITY_META = {
  critical: {
    label: 'Critical',
    color: '#ef4444',
    chip: 'border-red-500/30 bg-red-500/10 text-red-300',
    dot: 'bg-red-500',
    glow: 'shadow-glow-red',
  },
  warning: {
    label: 'Warning',
    color: '#f59e0b',
    chip: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
    dot: 'bg-amber-500',
  },
  info: {
    label: 'Info',
    color: '#38bdf8',
    chip: 'border-sky-500/30 bg-sky-500/10 text-sky-300',
    dot: 'bg-sky-500',
  },
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

export function round(value, digits = 1) {
  if (!Number.isFinite(value)) return 0
  const factor = 10 ** digits
  return Math.round(value * factor) / factor
}

export function formatNumber(value, digits = 1, fallback = '—') {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return fallback
  return Number(value).toFixed(digits)
}

export function formatSigned(value, digits = 1) {
  if (!Number.isFinite(Number(value))) return '—'
  const n = Number(value)
  return `${n > 0 ? '+' : ''}${n.toFixed(digits)}`
}

export function conditionFromSoh(soh) {
  if (soh === null || soh === undefined || !Number.isFinite(Number(soh))) return '—'
  if (soh >= 90) return 'Excellent'
  if (soh >= 80) return 'Good'
  if (soh >= 70) return 'Fair'
  return 'Poor'
}

export function healthFromReading(reading) {
  if (!reading) return '—'
  return reading.condition || conditionFromSoh(reading.soh)
}

export function findPeriod(key) {
  return PERIODS.find((p) => p.key === key) || PERIODS[1]
}

export function filterHistoryByPeriod(history, periodKey, referenceTime) {
  const period = findPeriod(periodKey)
  const end = referenceTime || Date.now()
  const cutoff = end - period.ms
  return history.filter((point) => point.timestamp >= cutoff && point.timestamp <= end + 5000)
}

export function downsample(data, maxPoints = 220) {
  if (!Array.isArray(data) || data.length <= maxPoints) return data
  const step = Math.ceil(data.length / maxPoints)
  const sampled = []
  for (let i = 0; i < data.length; i += step) sampled.push(data[i])
  if (sampled[sampled.length - 1] !== data[data.length - 1]) sampled.push(data[data.length - 1])
  return sampled
}

export function average(data, key) {
  if (!data?.length) return null
  const values = data.map((d) => Number(d[key])).filter(Number.isFinite)
  if (!values.length) return null
  return values.reduce((a, b) => a + b, 0) / values.length
}

export function minOf(data, key) {
  if (!data?.length) return null
  const values = data.map((d) => Number(d[key])).filter(Number.isFinite)
  return values.length ? Math.min(...values) : null
}

export function maxOf(data, key) {
  if (!data?.length) return null
  const values = data.map((d) => Number(d[key])).filter(Number.isFinite)
  return values.length ? Math.max(...values) : null
}

export function formatChartTime(timestamp, periodKey) {
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return ''
  if (periodKey === '1h') {
    return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  }
  if (periodKey === '24h') {
    return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
  }
  if (periodKey === '7d') {
    return date.toLocaleDateString(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit' })
  }
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function formatDateTime(timestamp) {
  if (!timestamp) return '—'
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

export function formatTimeAgo(timestamp) {
  if (!timestamp) return 'never'
  const diff = Math.max(0, Date.now() - timestamp)
  if (diff < 5000) return 'just now'
  if (diff < 60000) return `${Math.floor(diff / 1000)}s ago`
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`
  return `${Math.floor(diff / 86400000)}d ago`
}

export function downloadJson(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}
