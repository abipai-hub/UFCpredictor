import { DISTRICTS } from '../data/districts'
import { statusOf } from '../data/problems'
import type { Dict } from '../i18n'
import type { Lang, Report, Status } from '../types'

const STATUSES: Status[] = ['bad', 'warn', 'ok']
const DOT: Record<Status, string> = { bad: 'bg-bad', warn: 'bg-warn', ok: 'bg-ok' }

interface Props {
  t: Dict
  lang: Lang
  onLang: (lang: Lang) => void
  /** Отчёты района до фильтра по статусу, чтобы счётчики не обнулялись. */
  inDistrict: Report[]
  hidden: Status[]
  onToggle: (s: Status) => void
  districtId: string
  onDistrict: (id: string) => void
}

/** Строка района и фильтры поверх карты. Фильтры заодно служат легендой. */
export function MapToolbar({ t, lang, onLang, inDistrict, hidden, onToggle, districtId, onDistrict }: Props) {
  const other: Lang = lang === 'ru' ? 'kz' : 'ru'
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col gap-2 pt-[max(0.75rem,env(safe-area-inset-top))] lg:flex-row lg:items-center lg:gap-3 lg:px-4 lg:pt-4">
      <div className="pointer-events-auto mx-3 flex h-12 items-center rounded-xl bg-white shadow-float has-[select:focus-visible]:outline-3 has-[select:focus-visible]:outline-aqua lg:mx-0 lg:w-96">
        <svg viewBox="0 0 20 26" className="ml-4 h-5 shrink-0" aria-hidden="true">
          <path d="M10 1c5 7 9 11 9 16a9 9 0 0 1-18 0C1 12 5 8 10 1z" fill="#0FA596" />
        </svg>
        <select aria-label={t.district} value={districtId} onChange={(e) => onDistrict(e.target.value)} className="mr-3 h-full min-w-0 flex-1 bg-transparent px-2.5 text-base font-semibold outline-none">
          <option value="">{t.wholeCity}</option>
          {DISTRICTS.map((d) => (
            <option key={d.id} value={d.id}>{d.name[lang]}</option>
          ))}
        </select>
        <button type="button" lang={other === 'kz' ? 'kk' : 'ru'} aria-label={t.otherLang} onClick={() => onLang(other)} className="h-full min-w-12 rounded-r-xl border-l border-line px-3 text-sm font-bold hover:bg-mist lg:hidden">
          {other.toUpperCase()}
        </button>
      </div>
      <div role="group" aria-label={t.statusFilter} className="pointer-events-auto -mt-2 flex gap-2 overflow-x-auto px-3 pt-2 pb-4 [scrollbar-width:none] lg:mt-0 lg:overflow-visible lg:p-0">
        {STATUSES.map((s) => {
          const on = !hidden.includes(s)
          return (
            <button
              key={s}
              type="button"
              aria-pressed={on}
              onClick={() => onToggle(s)}
              className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full px-3.5 text-sm font-medium shadow-float transition-colors ${on ? 'bg-white hover:bg-mist' : 'bg-line text-ink-2 line-through'}`}
            >
              <span className={`size-3 rounded-full ${DOT[s]} ${on ? '' : 'opacity-40'}`} />
              {t.status[s]}
              <span className="font-bold tabular-nums">{inDistrict.filter((r) => statusOf(r.problem) === s).length}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
