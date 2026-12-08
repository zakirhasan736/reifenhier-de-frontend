'use client'

import { useEffect, useState } from 'react'
import { berlinToday } from '@/libs/priceTrend'

/**
 * "Today" (Europe/Berlin) that is identical on the server and during hydration.
 *
 * Product pages are cached (ISR / CDN), so the HTML can have been rendered
 * yesterday. Reading the clock while rendering then gives the browser a
 * different date, different text ("bis 08.12.", "↓ 4 %") and React throws
 * minified error #418. The first render uses `initial` (a date the server
 * passed in, or one taken from the data); the real date follows after mount.
 */
export function useBerlinToday(initial?: string | null) {
  const [today, setToday] = useState<string | null>(initial || null)
  useEffect(() => {
    const t = berlinToday()
    setToday(prev => (prev === t ? prev : t))
  }, [])
  return today
}
