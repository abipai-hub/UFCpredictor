import { DISTRICTS } from '../data/districts'
import { statusOf } from '../data/problems'
import type { Report, Status } from '../types'

const SCORE: Record<Status, number> = { bad: 0, warn: 0.5, ok: 1 }

/** Начало дня `daysAgo` дней назад по местному времени. */
export function startOfDay(daysAgo = 0): number {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - daysAgo)
  return d.getTime()
}

/** Сегодня и шесть предыдущих дней. */
export const lastWeek = (reports: Report[]) => reports.filter((r) => r.createdAt >= startOfDay(6))

export const isComplaint = (r: Report) => r.problem !== 'ok'

/**
 * Индекс чистоты 0-100. Отчёт весит 1 + число подтверждений.
 * Две условные «средние» оценки не дают одному отчёту увести район в 0 или 100.
 */
export function waterIndex(reports: Report[]): number {
  let sum = 1
  let weight = 2
  for (const r of reports) {
    const w = 1 + r.confirmations
    sum += w * SCORE[statusOf(r.problem)]
    weight += w
  }
  return Math.round((100 * sum) / weight)
}

export const indexStatus = (index: number): Status => (index < 35 ? 'bad' : index < 65 ? 'warn' : 'ok')

export interface DistrictRow {
  id: string
  index: number
  complaints: number
  total: number
}

/** Районы с отчётами, от худшего к лучшему. */
export function rankDistricts(reports: Report[]): DistrictRow[] {
  return DISTRICTS.map(({ id }) => {
    const own = reports.filter((r) => r.districtId === id)
    return { id, index: waterIndex(own), complaints: own.filter(isComplaint).length, total: own.length }
  })
    .filter((row) => row.total > 0)
    .sort((a, b) => a.index - b.index || b.complaints - a.complaints)
}

/** Худший район: первый в рейтинге, если на него вообще жаловались. */
export const worstDistrict = (rows: DistrictRow[]) => rows.find((r) => r.complaints > 0)

export interface DayRow {
  day: number
  bad: number
  warn: number
}

export function complaintsByDay(reports: Report[]): DayRow[] {
  return [6, 5, 4, 3, 2, 1, 0].map((ago) => {
    const from = startOfDay(ago)
    const to = startOfDay(ago - 1)
    const day = reports.filter((r) => r.createdAt >= from && r.createdAt < to)
    return {
      day: from,
      bad: day.filter((r) => statusOf(r.problem) === 'bad').length,
      warn: day.filter((r) => statusOf(r.problem) === 'warn').length,
    }
  })
}
