const TONES = {
  success: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  info: 'border-sky-500/30 bg-sky-500/10 text-sky-300',
  warning: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  danger: 'border-red-500/30 bg-red-500/10 text-red-300',
  neutral: 'border-white/10 bg-white/[0.04] text-ink-300',
  violet: 'border-violet-500/30 bg-violet-500/10 text-violet-300',
}

const DOT_TONES = {
  success: 'bg-emerald-400',
  info: 'bg-sky-400',
  warning: 'bg-amber-400',
  danger: 'bg-red-400',
  neutral: 'bg-ink-400',
  violet: 'bg-violet-400',
}

export default function Badge({
  children,
  tone = 'neutral',
  icon: Icon,
  dot = false,
  pulse = false,
  className = '',
}) {
  return (
    <span
      className={`chip ${TONES[tone] || TONES.neutral} ${className}`}
      title={typeof children === 'string' ? children : undefined}
    >
      {dot ? (
        <span className="relative flex h-1.5 w-1.5 shrink-0">
          {pulse ? (
            <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-70 ${DOT_TONES[tone]}`} />
          ) : null}
          <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${DOT_TONES[tone]}`} />
        </span>
      ) : null}
      {Icon ? <Icon size={12} strokeWidth={2.4} /> : null}
      <span className="truncate">{children}</span>
    </span>
  )
}
