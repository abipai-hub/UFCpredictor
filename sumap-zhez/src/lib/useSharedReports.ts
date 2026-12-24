import { useCallback, useEffect, useRef, useState } from 'react'
import type { Report } from '../types'
import { fetchReports } from './api'
import { load, save } from './storage'

const POLL_MS = 60_000

/** Общие отчёты: свежие с сервера, без сети последние сохранённые. */
export function useSharedReports() {
  const [reports, setReports] = useState<Report[]>(() => load('shared', []))
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const writes = useRef(0)

  /** Ответ сервера после записи. Более старые ответы на чтение после этого не учитываются. */
  const apply = useCallback((next: Report[]) => {
    writes.current++
    setReports(next)
    save('shared', next)
  }, [])

  const refresh = useCallback(async () => {
    const started = writes.current
    try {
      const next = await fetchReports()
      if (started === writes.current) {
        setReports((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next))
        save('shared', next)
      }
      setState('ready')
    } catch {
      setState('failed')
    }
  }, [])

  useEffect(() => {
    const tick = () => document.visibilityState === 'visible' && void refresh()
    tick()
    const timer = setInterval(tick, POLL_MS)
    document.addEventListener('visibilitychange', tick)
    window.addEventListener('online', tick)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
      window.removeEventListener('online', tick)
    }
  }, [refresh])

  return { reports, state, apply, refresh }
}
