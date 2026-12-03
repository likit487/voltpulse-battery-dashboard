import { Zap } from 'lucide-react'
import Card from '../ui/Card.jsx'
import SourceBadge from '../ui/SourceBadge.jsx'

export default function ChartCard({
  title,
  subtitle,
  icon,
  action,
  source,
  children,
  footer,
  className = '',
  bodyClassName = 'px-2 pb-3 pt-4 sm:px-3',
}) {
  return (
    <Card
      title={title}
      subtitle={subtitle}
      icon={icon || Zap}
      action={
        action || (source ? <SourceBadge source={source} /> : null)
      }
      className={className}
      bodyClassName={bodyClassName}
      accent="from-transparent via-sky-400/30 to-transparent"
    >
      {children}
      {footer ? (
        <div className="mx-3 mb-1 mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] px-1 pt-3 text-[11px] text-ink-400">
          {footer}
        </div>
      ) : null}
    </Card>
  )
}
