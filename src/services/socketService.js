import { io } from 'socket.io-client'

let socket = null

export function createHardwareSocket({ onReading, onStatus, onConnectionChange }) {
  disconnectHardwareSocket()
  const base = import.meta.env.VITE_API_URL || undefined

  socket = io(base, {
    path: '/socket.io',
    transports: ['websocket', 'polling'],
    reconnectionAttempts: 5,
    reconnectionDelay: 2500,
    timeout: 6000,
    autoConnect: true,
  })

  socket.on('connect', () => onConnectionChange?.({ connected: true, error: null }))
  socket.on('disconnect', (reason) =>
    onConnectionChange?.({ connected: false, error: reason === 'io client disconnect' ? null : reason }),
  )
  socket.on('connect_error', (error) => onConnectionChange?.({ connected: false, error: error.message }))
  socket.on('battery:reading', (reading) => onReading?.(reading))
  socket.on('sensors:status', (status) => onStatus?.(status))

  return socket
}

export function disconnectHardwareSocket() {
  if (socket) {
    socket.removeAllListeners()
    socket.disconnect()
    socket = null
  }
}
