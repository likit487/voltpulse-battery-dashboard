import { useEffect, useRef, useState } from 'react'

export function useRelativeTime(timestamp, intervalMs = 15000) {
  const [, force] = useState(0)
  const timer = useRef(null)

  useEffect(() => {
    timer.current = setInterval(() => force((n) => n + 1), intervalMs)
    return () => clearInterval(timer.current)
  }, [intervalMs])

  if (!timestamp) return 'never'
  const diff = Math.max(0, Date.now() - timestamp)
  if (diff < 5000) return 'just now'
  if (diff < 60000) return `${Math.floor(diff / 1000)}s ago`
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`
  return `${Math.floor(diff / 86400000)}d ago`
}

export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return now
}
