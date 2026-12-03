export default function Card({
  title,
  subtitle,
  icon: Icon,
  action,
  children,
  className = '',
  bodyClassName = 'p-5',
  accent,
  hover = false,
}) {
  return (
    <section className={`panel ${hover ? 'panel-hover' : ''} ${className}`}>
      {accent ? <div className={`absolute inset-x-0 top-0 h-px bg-gradient-to-r ${accent}`} /> : null}
      {title ? (
        <header className="panel-header">
          <div className="flex min-w-0 items-start gap-3">
            {Icon ? (
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-emerald-300">
                <Icon size={17} strokeWidth={2} />
              </span>
            ) : null}
            <div className="min-w-0">
              <h2 className="font-display text-[15px] font-semibold tracking-tight text-white">{title}</h2>
              {subtitle ? <p className="mt-0.5 text-xs leading-relaxed text-ink-400">{subtitle}</p> : null}
            </div>
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </header>
      ) : null}
      <div className={bodyClassName}>{children}</div>
    </section>
  )
}
