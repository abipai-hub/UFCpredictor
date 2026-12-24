import { useEffect, useRef, useState } from 'react'
import { districtById } from '../data/districts'
import { problemById } from '../data/problems'
import { formatWhen, type Dict } from '../i18n'
import type { Lang, Report, Status } from '../types'
import { Glass } from './Glass'
import { Icon } from './Icon'

const TINT: Record<Status, string> = { bad: 'bg-bad-soft', warn: 'bg-warn-soft', ok: 'bg-ok-soft' }

interface Props {
  t: Dict
  lang: Lang
  report: Report
  own: boolean
  /** Владелец сайта может убрать любой отчёт. */
  canModerate: boolean
  /** Старый отчёт, который остался только в этом браузере. */
  onlyHere: boolean
  confirmed: boolean
  onConfirm: () => void
  onRemove: () => void
  onAppeal: () => void
  onClose: () => void
}

export function ReportCard({ t, lang, report, own, canModerate, onlyHere, confirmed, onConfirm, onRemove, onAppeal, onClose }: Props) {
  const [sure, setSure] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const problem = problemById(report.problem)

  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !document.querySelector('dialog[open]') && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <article className="max-h-full overflow-y-auto rounded-t-3xl bg-white shadow-float lg:rounded-2xl">
      <div className={`flex items-center gap-4 px-5 py-4 ${TINT[problem.status]}`}>
        <Glass problem={report.problem} className="h-20 shrink-0" />
        <div className="min-w-0 flex-1">
          <h2 ref={heading} tabIndex={-1} className="text-xl leading-tight font-bold outline-none">{problem.name[lang]}</h2>
          <p className="mt-1 leading-snug">
            {districtById(report.districtId).name[lang]}
            {report.address && `, ${report.address}`}
          </p>
        </div>
        <button type="button" onClick={onClose} aria-label={t.close} className="-mr-2 grid size-11 place-items-center self-start rounded-full hover:bg-white/60">
          <Icon name="close" />
        </button>
      </div>
      <div className="space-y-4 p-5">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-2">
          <time dateTime={new Date(report.createdAt).toISOString()}>{formatWhen(report.createdAt, lang)}</time>
          {report.demo && <span className="rounded-md bg-mist px-2 py-0.5 font-medium">{t.demoTag}</span>}
          {onlyHere && <span className="rounded-md bg-mist px-2 py-0.5 font-medium">{t.onlyHere}</span>}
          {report.approximate && <span className="rounded-md bg-mist px-2 py-0.5 font-medium">{t.approx}</span>}
        </p>
        {report.comment && <p className="leading-relaxed break-words">{report.comment}</p>}
        {report.photo && <img src={report.photo} alt={t.photoAlt} className="max-h-56 w-full rounded-xl object-cover" />}

        {own ? (
          <div className="flex items-center justify-between gap-3 rounded-xl bg-mist py-1.5 pr-1.5 pl-4">
            <span className="font-medium">{t.own}</span>
            <button type="button" onClick={() => (sure ? onRemove() : setSure(true))} className="min-h-10 rounded-lg px-3 font-semibold text-bad-ink hover:bg-white">
              {sure ? t.removeSure : t.remove}
            </button>
          </div>
        ) : (
          <button type="button" aria-pressed={confirmed} onClick={onConfirm} className={`btn w-full ${confirmed ? 'bg-ok-soft text-ok-ink' : 'btn-primary'}`}>
            {confirmed && <Icon name="check" />}
            {confirmed ? t.confirmed : problem.id === 'ok' ? t.confirmOk : t.confirm}
            {!confirmed && <span className="rounded-md bg-white/15 px-1.5 text-sm">+1</span>}
          </button>
        )}
        {canModerate && !own && (
          <button type="button" onClick={() => (sure ? onRemove() : setSure(true))} className="btn w-full bg-bad-soft text-bad-ink">
            {sure ? t.removeSure : t.remove}
          </button>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium" aria-live="polite">{t.confirmations(report.confirmations)}</span>
          {problem.id !== 'ok' && (
            <button type="button" onClick={onAppeal} className="-mr-2 inline-flex min-h-11 items-center gap-2 rounded-lg px-2 font-semibold underline decoration-aqua decoration-2 underline-offset-4 hover:bg-mist">
              <Icon name="doc" />
              {t.makeAppeal}
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
