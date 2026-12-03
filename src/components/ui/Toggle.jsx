export default function Toggle({ checked, onChange, label, description, disabled = false, size = 'md' }) {
  const dimensions =
    size === 'sm'
      ? { track: 'h-5 w-9', thumb: 'h-3.5 w-3.5', shift: 'translate-x-4' }
      : { track: 'h-6 w-11', thumb: 'h-[18px] w-[18px]', shift: 'translate-x-5' }
  return (
    <div className="flex items-center justify-between gap-4">
      {label ? (
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink-100">{label}</p>
          {description ? <p className="mt-0.5 text-xs leading-relaxed text-ink-400">{description}</p> : null}
        </div>
      ) : null}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label || 'Toggle'}
        disabled={disabled}
        onClick={() => onChange?.(!checked)}
        className={`relative inline-flex shrink-0 items-center rounded-full border transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-40 ${
          checked
            ? 'border-emerald-400/50 bg-emerald-500/80 shadow-[0_0_18px_-4px_rgba(34,197,94,0.7)]'
            : 'border-white/10 bg-navy-700'
        } ${dimensions.track}`}
      >
        <span
          className={`ml-0.5 inline-block rounded-full bg-white shadow-md transition-transform duration-300 ${
            checked ? dimensions.shift : 'translate-x-0'
          } ${dimensions.thumb}`}
        />
      </button>
    </div>
  )
}
