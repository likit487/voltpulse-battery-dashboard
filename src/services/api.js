const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  })
  if (!response.ok) {
    let message = `Request failed with status ${response.status}`
    try {
      const body = await response.json()
      if (body?.error) message = body.error
    } catch {
      // response was not JSON
    }
    throw new Error(message)
  }
  return response.json()
}

export const api = {
  health: () => request('/api/health'),
  latest: () => request('/api/sensors/latest'),
  history: (limit = 500) => request(`/api/sensors/history?limit=${limit}`),
  status: () => request('/api/sensors/status'),
  sendReading: (reading) =>
    request('/api/sensors/reading', {
      method: 'POST',
      body: JSON.stringify(reading),
    }),
}

export function getApiBase() {
  return API_BASE || (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3001')
}
