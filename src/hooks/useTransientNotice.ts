import { useEffect, useState } from 'react'

/** How long a correction notice ("changed to …", "kept …") stays on screen. */
export const NOTICE_MS = 6000

/** State that clears itself `NOTICE_MS` after each non-null set. */
export function useTransientNotice<T>(): [T | null, (next: T | null) => void] {
  const [notice, setNotice] = useState<T | null>(null)
  useEffect(() => {
    if (notice === null) return
    const timer = setTimeout(() => setNotice(null), NOTICE_MS)
    return () => clearTimeout(timer)
  }, [notice])
  return [notice, setNotice]
}
