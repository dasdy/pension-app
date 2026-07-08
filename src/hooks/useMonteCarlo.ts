import { useEffect, useRef, useState } from 'react'
import McWorker from '../lib/mcWorker?worker'
import type { McBundle, McRequest, McResponse } from '../lib/mcWorker'
import type { AppState } from '../lib/types'
import { useDebouncedValue } from './useDebouncedValue'

export interface UseMonteCarlo {
  /** Latest computed bundle, or null until the first worker result arrives. */
  data: McBundle | null
  /** True while a newer input is being computed and `data` is from a prior input. */
  isStale: boolean
}

/**
 * Runs the Monte Carlo fan + SWR search on a background worker so the ~15
 * stacked simulations per edit never block the main thread. Debounces the input,
 * keeps the previous result on screen while a fresh run is in flight
 * (stale-while-revalidate), and discards out-of-order replies.
 */
export interface UseMonteCarloOptions {
  /** Compute only the display run (success/fan), skipping the SWR search + tornado. */
  headlineOnly?: boolean
  /** Debounce window for input changes (ms). */
  debounceMs?: number
}

export function useMonteCarlo(
  appState: AppState,
  { headlineOnly, debounceMs = 150 }: UseMonteCarloOptions = {},
): UseMonteCarlo {
  const debounced = useDebouncedValue(appState, debounceMs)
  const workerRef = useRef<Worker | null>(null)
  const reqSeqRef = useRef(0)
  const appliedSeqRef = useRef(0)
  const [data, setData] = useState<McBundle | null>(null)
  const [pending, setPending] = useState(false)

  // One worker for the component's lifetime; torn down on unmount (tab switch).
  useEffect(() => {
    const worker = new McWorker()
    worker.onerror = (e) => {
      console.error('[useMonteCarlo] worker error:', e.message, e.filename, e.lineno)
    }
    worker.onmessage = ({ data: { id, result } }: MessageEvent<McResponse>) => {
      // Only the most recent request's result counts — drop anything older.
      if (id <= appliedSeqRef.current) return
      appliedSeqRef.current = id
      setData(result)
      if (id === reqSeqRef.current) setPending(false)
    }
    workerRef.current = worker
    return () => {
      worker.terminate()
      workerRef.current = null
    }
  }, [])

  // Dispatch a fresh run whenever the debounced input settles.
  useEffect(() => {
    const worker = workerRef.current
    if (!worker) return
    const id = ++reqSeqRef.current
    setPending(true)
    worker.postMessage({
      id,
      state: debounced,
      ...(headlineOnly ? { opts: { headlineOnly: true } } : {}),
    } satisfies McRequest)
  }, [debounced, headlineOnly])

  // `appState !== debounced` covers the debounce window; `pending` covers worker compute.
  const isStale = data !== null && (pending || appState !== debounced)
  return { data, isStale }
}
