import { Zap } from 'lucide-react'

export default function Logo({ compact = false }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="relative grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-xl border border-emerald-400/30 bg-gradient-to-br from-emerald-500/25 to-sky-500/10 shadow-glow">
        <span className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(52,211,153,0.5),transparent_60%)]" />
        <Zap size={18} className="relative fill-emerald-300 text-emerald-200" strokeWidth={2.4} />
      </span>
      {!compact ? (
        <div className="leading-none">
          <p className="font-display text-[17px] font-semibold tracking-tight text-white">
            Volt<span className="text-emerald-400">Pulse</span>
          </p>
          <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.2em] text-ink-500">
            Battery Intelligence
          </p>
        </div>
      ) : null}
    </div>
  )
}
