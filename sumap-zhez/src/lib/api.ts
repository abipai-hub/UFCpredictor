import { PROBLEMS } from '../data/problems'
import type { Report } from '../types'
import { load, save } from './storage'

/** Случайный ключ устройства: по нему сервер узнаёт автора отчёта и не считает голос дважды. */
function device(): string {
  let id = load<string>('device', '')
  if (!id) {
    id = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('')
    save('device', id)
  }
  return id
}

export type ApiErrorCode = 'network' | 'rate' | 'bad' | 'gone' | 'busy' | 'forbidden' | 'server'
export class ApiError extends Error {
  constructor(public code: ApiErrorCode) {
    super(code)
  }
}

interface Answer {
  id?: string
  reports: Report[]
}

async function call(method: 'GET' | 'POST' | 'PATCH' | 'DELETE', body?: object): Promise<Answer> {
  let data: Partial<Answer> & { error?: ApiErrorCode }
  let ok: boolean
  try {
    const admin = method === 'DELETE' ? load<string>('admin', '') : ''
    const response = await fetch('/api/reports', {
      method,
      signal: AbortSignal.timeout(20_000),
      ...(body && {
        headers: { 'Content-Type': 'application/json', ...(admin ? { 'x-admin-key': admin } : {}) },
        body: JSON.stringify({ ...body, device: device() }),
      }),
    })
    ok = response.ok
    data = await response.json()
  } catch {
    throw new ApiError('network')
  }
  if (!ok || !Array.isArray(data.reports)) throw new ApiError(data.error ?? 'server')
  const known = data.reports.filter((r) => PROBLEMS.some((p) => p.id === r.problem))
  return { id: data.id, reports: known }
}

export const fetchReports = async () => (await call('GET')).reports
export const sendReport = (report: Omit<Report, 'id' | 'createdAt' | 'confirmations'>) => call('POST', report)
export const sendConfirm = async (id: string, on: boolean) => (await call('PATCH', { id, on })).reports
export const deleteReport = async (id: string) => (await call('DELETE', { id })).reports
