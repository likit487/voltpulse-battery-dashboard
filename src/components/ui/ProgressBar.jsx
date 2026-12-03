export default function ProgressBar({ value, max = 100, tone = 'emerald', height = 'h-2', className = '' }) {
  const percent = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0
  const tones = {
    emerald: 'from-emerald-400 to-teal-500',
    sky: 'from-sky-400 to-blue-500',
    amber: 'from-amber-400 to-orange-500',
    red: 'from-red-400 to-rose-500',
    violet: 'from-violet-400 to-fuchsia-500',
  }
  return (
    <div
      className={`w-full overflow-hidden rounded-full bg-white/[0.07] ${height} ${className}`}
      role="progressbar"
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={max}
    >
      <div
        className={`h-full rounded-full bg-gradient-to-r ${tones[tone] || tones.emerald} transition-all duration-700 ease-out`}
        style={{ width: `${percent}%` }}
      />
    </div>
  )
}
