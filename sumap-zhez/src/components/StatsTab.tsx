import { DISTRICTS, districtById } from '../data/districts'
import { formatWeekday, type Dict } from '../i18n'
import { complaintsByDay, indexStatus, isComplaint, lastWeek, rankDistricts, startOfDay, worstDistrict } from '../lib/stats'
import type { Lang, Report, Status } from '../types'
import { Icon } from './Icon'

const BAR: Record<Status, string> = { bad: 'bg-bad', warn: 'bg-warn', ok: 'bg-ok' }

function Fact({ label, value, sub }: { label: string; value: string | number; sub: string }) {
  return (
    <div className="border-line py-5 max-md:border-b max-md:last:border-0 md:border-l md:px-6 md:py-1 md:first:border-0 md:first:pl-0">
      <dt className="text-ink-2">{label}</dt>
      <dd className="mt-1">
        <span className="block text-4xl leading-tight font-bold tracking-tight">{value}</span>
        <span className="mt-1 block text-ink-2">{sub}</span>
      </dd>
    </div>
  )
}

interface Props {
  t: Dict
  lang: Lang
  reports: Report[]
  onAppeal: (districtId: string) => void
}

export function StatsTab({ t, lang, reports, onAppeal }: Props) {
  const week = lastWeek(reports)
  const complaints = week.filter(isComplaint).length
  const rows = rankDistricts(week)
  const worst = worstDistrict(rows)
  const days = complaintsByDay(week)
  const maxDay = Math.max(1, ...days.map((d) => d.bad + d.warn))
  const today = days[6].bad + days[6].warn
  const silent = DISTRICTS.filter((d) => d.id !== 'other' && !rows.some((r) => r.id === d.id))
  const average = (complaints / 7).toLocaleString('ru-RU', { maximumFractionDigits: 1 })

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 lg:py-12">
      <h1 className="text-3xl font-bold tracking-tight lg:text-4xl">{t.statsTitle}</h1>
      <p className="mt-1 text-lg text-ink-2">{t.statsPeriod}</p>

      <dl className="mt-6 grid md:mt-8 md:grid-cols-3">
        <Fact label={t.kTotal} value={week.length} sub={t.kTotalSub(complaints)} />
        <Fact label={t.kWorst} value={worst ? districtById(worst.id).name[lang] : t.kWorstNone} sub={worst ? t.kIndex(worst.index) : ''} />
        <Fact label={t.kAvg} value={average} sub={t.kAvgSub(today)} />
      </dl>

      <div className="mt-8 grid gap-10 lg:mt-12 lg:grid-cols-[1.7fr_1fr] lg:gap-14">
        <section>
          <h2 className="text-2xl font-bold tracking-tight">{t.rankTitle}</h2>
          <p className="text-ink-2">{t.rankSub}</p>
          {rows.length === 0 && <p className="mt-4">{t.rankEmpty}</p>}
          <ol className="mt-4">
            {rows.map((row) => {
              const name = districtById(row.id).name[lang]
              return (
                <li key={row.id} className="grid grid-cols-[1fr_auto_2.75rem] items-center gap-x-3 py-2.5">
                  <span className="min-w-0">
                    <span className="font-semibold">{name}</span>{' '}
                    <span className="text-sm whitespace-nowrap text-ink-2">{t.rankReports(row.total)}</span>
                  </span>
                  <span className="text-xl font-bold tabular-nums">{row.index}</span>
                  {row.complaints > 0 ? (
                    <button type="button" onClick={() => onAppeal(row.id)} title={t.makeAppeal} aria-label={`${t.makeAppeal}: ${name}`} className="row-span-2 grid size-11 place-items-center rounded-xl bg-mist hover:bg-line">
                      <Icon name="doc" />
                    </button>
                  ) : (
                    <span className="row-span-2" />
                  )}
                  <span className="col-span-2 mt-1.5 block h-3 overflow-hidden rounded-full bg-mist" aria-hidden="true">
                    <span className={`block h-full rounded-full ${BAR[indexStatus(row.index)]}`} style={{ width: `${Math.max(row.index, 2)}%` }} />
                  </span>
                </li>
              )
            })}
          </ol>
          {silent.length > 0 && (
            <p className="mt-4 text-ink-2">
              {t.noReports}: {silent.map((d) => d.name[lang]).join(', ')}.
            </p>
          )}
          <p className="mt-4 max-w-[65ch] text-sm leading-relaxed text-ink-2">{t.rankHow}</p>
        </section>

        <section>
          <h2 className="text-2xl font-bold tracking-tight">{t.dayTitle}</h2>
          <ul className="mt-1 flex flex-wrap gap-x-4 text-ink-2">
            {(['bad', 'warn'] as const).map((s) => (
              <li key={s} className="flex items-center gap-2">
                <span className={`size-3 rounded-full ${BAR[s]}`} />
                {t.status[s]}
              </li>
            ))}
          </ul>
          <ol className="mt-6 flex gap-2">
            {days.map((d) => {
              const total = d.bad + d.warn
              const isToday = d.day === startOfDay()
              const label = isToday ? t.today : formatWeekday(d.day, lang)
              const detail = `${label}: ${t.status.bad} ${d.bad}, ${t.status.warn} ${d.warn}`
              return (
                <li key={d.day} tabIndex={0} aria-label={detail} className="group relative flex min-w-0 flex-1 flex-col items-center rounded-lg">
                  <span className="flex h-44 w-full flex-col items-center justify-end gap-0.5 border-b border-line">
                    <span className="mb-0.5 text-sm font-bold tabular-nums">{total || ''}</span>
                    {d.warn > 0 && <span className="w-6 rounded-t bg-warn" style={{ height: `${(d.warn / maxDay) * 80}%` }} />}
                    {d.bad > 0 && <span className={`w-6 bg-bad ${d.warn ? '' : 'rounded-t'}`} style={{ height: `${(d.bad / maxDay) * 80}%` }} />}
                  </span>
                  <span className={`mt-2 text-xs ${isToday ? 'font-bold' : 'text-ink-2'}`}>{label}</span>
                  <span aria-hidden="true" className="pointer-events-none absolute bottom-full z-10 hidden w-36 rounded-lg bg-navy px-3 py-2 text-xs leading-relaxed text-white group-hover:block group-focus:block group-first:left-0 group-last:right-0">
                    {t.status.bad}: {d.bad}
                    <br />
                    {t.status.warn}: {d.warn}
                  </span>
                </li>
              )
            })}
          </ol>
        </section>
      </div>
    </div>
  )
}
