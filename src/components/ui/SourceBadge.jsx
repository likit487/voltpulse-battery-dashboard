import { FlaskConical, Radio, WifiOff } from 'lucide-react'
import Badge from './Badge.jsx'

export function DemoBadge({ className = '' }) {
  return (
    <Badge tone="warning" icon={FlaskConical} dot pulse className={className}>
      DEMO DATA
    </Badge>
  )
}

export function LiveBadge({ className = '' }) {
  return (
    <Badge tone="success" icon={Radio} dot pulse className={className}>
      LIVE · ESP32
    </Badge>
  )
}

export function WaitingBadge({ className = '' }) {
  return (
    <Badge tone="neutral" icon={WifiOff} className={className}>
      NO LIVE SOURCE
    </Badge>
  )
}

export default function SourceBadge({ source, className = '' }) {
  if (source === 'simulation') return <DemoBadge className={className} />
  if (source === 'esp32') return <LiveBadge className={className} />
  return <WaitingBadge className={className} />
}
