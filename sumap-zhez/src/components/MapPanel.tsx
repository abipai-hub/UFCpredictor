import { useState } from 'react'
import { districtById } from '../data/districts'
import { problemById } from '../data/problems'
import { formatWhen, type Dict } from '../i18n'
import type { Lang, Report } from '../types'
import { Glass } from './Glass'
import { Icon } from './Icon'

interface Props {
  t: Dict
  lang: Lang
  visible: Report[]
  onSelect: (id: string) => void
  onAppeal: () => void
  failed: boolean
  onRetry: () => void
  showDemo: boolean
  onShowDemo: (v: boolean) => void
}

export function MapPanel(p: Props) {
  const { t, lang } = p
  const [all, setAll] = useState(false)
  const sorted = [...p.visible].sort((a, b) => b.createdAt - a.createdAt)
  const shown = all ? sorted : sorted.slice(0, 20)

  return (
    <div className="space-y-5 px-5 pt-1 pb-6">
      {p.failed && (
        <p role="status" className="rounded-xl bg-warn-soft px-4 py-3">
          {t.sharedFailed}{' '}
          <button type="button" className="min-h-6 font-semibold underline underline-offset-4" onClick={p.onRetry}>{t.retry}</button>
        </p>
      )}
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
