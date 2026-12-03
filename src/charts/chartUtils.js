export function numericDomain(data, key, options = {}) {
  const { pad = 1, floor = null, ceiling = null } = options
  const values = (data || []).map((d) => Number(d[key])).filter(Number.isFinite)
  if (!values.length) return [0, 1]
  let min = Math.min(...values)
  let max = Math.max(...values)
  if (min === max) {
    min -= pad
    max += pad
  } else {
    const spread = max - min
    min -= spread * 0.12 + pad * 0.15
    max += spread * 0.12 + pad * 0.15
  }
  if (floor !== null) min = Math.max(floor, min)
  if (ceiling !== null) max = Math.min(ceiling, max)
  return [Number(min.toFixed(2)), Number(max.toFixed(2))]
}

export const axisProps = {
  tickLine: false,
  axisLine: false,
  tick: { fill: '#7689a4', fontSize: 11 },
  minTickGap: 42,
  interval: 'preserveStartEnd',
}

export const gridProps = {
  strokeDasharray: '3 6',
  vertical: false,
  stroke: 'rgba(148,163,184,0.08)',
}
