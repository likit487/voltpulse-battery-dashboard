import { useMemo, useState } from 'react'
import { downsample, filterHistoryByPeriod } from '../services/format.js'

export function usePeriodData(history, initialPeriod = '24h') {
  const [period, setPeriod] = useState(initialPeriod)
  const referenceTime = history?.length ? history[history.length - 1].timestamp : Date.now()

  const points = useMemo(
    () => filterHistoryByPeriod(history || [], period, referenceTime),
    [history, period, referenceTime],
  )

  const data = useMemo(() => downsample(points, 200), [points])

  return { period, setPeriod, points, data, referenceTime }
}
