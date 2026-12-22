import { useState } from 'react'
import { districtById } from '../data/districts'
import { problemById, statusOf } from '../data/problems'
import { formatWhen, type Dict } from '../i18n'
import type { Lang, Report, Status } from '../types'
import { DistrictSelect } from './DistrictSelect'
import { Glass } from './Glass'
import { Icon } from './Icon'

const STATUSES: Status[] = ['bad', 'warn', 'ok']
const DOT: Record<Status, string> = { bad: 'bg-bad', warn: 'bg-warn', ok: 'bg-ok' }

interface Props {
  t: Dict
  lang: Lang
  /** Отчёты района до фильтра по статусу, чтобы счётчики не обнулялись. */
  inDistrict: Report[]
  visible: Report[]
  hidden: Status[]
  onToggle: (s: Status) => void
  districtId: string
  onDistrict: (id: string) => void
  onSelect: (id: string) => void
  onAppeal: () => void
  showDemo: boolean
  onShowDemo: (v: boolean) => void
}

export function MapPanel(p: Props) {
  const { t, lang } = p
  const [all, setAll] = useState(false)
  const sorted = [...p.visible].sort((a, b) => b.createdAt - a.createdAt)
  const shown = all ? sorted : sorted.slice(0, 20)

  return (
    <div className="space-y-5 p-5 lg:p-6">
      <DistrictSelect lang={lang} label={t.district} hideLabel empty={t.wholeCity} value={p.districtId} onChange={p.onDistrict} />

      <div role="group" aria-label={t.statusFilter} className="flex flex-wrap gap-2">
        {STATUSES.map((s) => {
          const on = !p.hidden.includes(s)
          return (
            <button
              key={s}
              type="button"
              aria-pressed={on}
              onClick={() => p.onToggle(s)}
              className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-colors ${on ? 'border-line bg-white hover:bg-mist' : 'border-transparent bg-mist text-ink-2 line-through'}`}
            >
              <span className={`size-3 rounded-full ${DOT[s]} ${on ? '' : 'opacity-40'}`} />
              {t.status[s]}
              <span className="font-bold tabular-nums">{p.inDistrict.filter((r) => statusOf(r.problem) === s).length}</span>
            </button>
          )
        })}
      </div>

      <button type="button" onClick={p.onAppeal} className="btn btn-quiet w-full">
        <Icon name="doc" />
        {t.makeAppeal}
      </button>

      <section>
        <h2 className="text-lg font-bold">{t.latest}</h2>
        {shown.length === 0 && <p className="mt-2 text-ink-2">{t.emptyList}</p>}
        <ul className="mt-2 -mx-3">
          {shown.map((r) => (
            <li key={r.id}>
              <button type="button" onClick={() => p.onSelect(r.id)} className="flex w-full items-center gap-3.5 rounded-2xl px-3 py-2.5 text-left hover:bg-mist">
                <Glass problem={r.problem} className="h-12 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block leading-snug font-semibold">{problemById(r.problem).name[lang]}</span>
                  <span className="block truncate text-sm">
                    {districtById(r.districtId).name[lang]}
                    {r.address && `, ${r.address}`}
                  </span>
                  <span className="block text-sm text-ink-2">{formatWhen(r.createdAt, lang)}</span>
                </span>
                {r.confirmations > 0 && (
                  <span className="text-sm font-bold tabular-nums" aria-label={t.confirmations(r.confirmations)}>+{r.confirmations}</span>
                )}
              </button>
            </li>
          ))}
        </ul>
        {sorted.length > shown.length && (
          <button type="button" className="btn btn-quiet mt-2 w-full" onClick={() => setAll(true)}>+{sorted.length - shown.length}</button>
        )}
      </section>

      <div className="text-sm text-ink-2">
        {p.showDemo ? (
          <p>
            <b className="text-navy">{t.demoOn}.</b> {t.demoText}{' '}
            <button type="button" className="min-h-6 font-semibold text-navy underline underline-offset-4" onClick={() => p.onShowDemo(false)}>{t.demoHide}</button>
          </p>
        ) : (
          <button type="button" className="min-h-6 font-semibold text-navy underline underline-offset-4" onClick={() => p.onShowDemo(true)}>{t.demoShow}</button>
        )}
      </div>
    </div>
  )
}
