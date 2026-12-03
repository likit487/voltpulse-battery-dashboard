import { Inbox } from 'lucide-react'

export default function EmptyState({ icon: Icon = Inbox, title, message, action, compact = false }) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-xl border border-dashed border-white/10 bg-navy-950/40 px-6 text-center ${
        compact ? 'py-8' : 'py-14'
      }`}
    >
      <span className="mb-3 grid h-11 w-11 place-items-center rounded-2xl border border-white/10 bg-white/[0.03] text-ink-400">
        <Icon size={20} />
      </span>
      <p className="font-display text-sm font-semibold text-ink-100">{title}</p>
      {message ? <p className="mt-1 max-w-sm text-xs leading-relaxed text-ink-400">{message}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}
