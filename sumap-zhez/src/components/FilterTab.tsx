import { useEffect, useRef, useState } from 'react'
import { DISTRICTS, districtById } from '../data/districts'
import { ADVICE, BUDGETS, FILTER_PROBLEMS, usesOsmosis, type Budget, type FilterProblem } from '../data/filters'
import type { Dict } from '../i18n'
import { lastWeek } from '../lib/stats'
import type { Lang, ProblemId, Report } from '../types'
import { Icon } from './Icon'

function Option({ name, hint, active, onClick }: { name: string; hint?: string; active: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className={`min-h-14 rounded-2xl border-2 px-4 py-3 text-left sm:px-5 transition-colors ${active ? 'border-navy bg-white' : 'border-transparent bg-mist hover:border-line'}`}>
      <span className="block leading-snug font-semibold sm:text-lg">{name}</span>
      {hint && <span className="block text-ink-2">{hint}</span>}
    </button>
  )
}

export function FilterTab({ t, lang, reports }: { t: Dict; lang: Lang; reports: Report[] }) {
  const [step, setStep] = useState(0)
  const [district, setDistrict] = useState('')
  const [problem, setProblem] = useState<FilterProblem>()
  const [budget, setBudget] = useState<Budget>()
  const heading = useRef<HTMLHeadingElement>(null)
  const first = useRef(true)

  // После ответа фокус уходит на новый вопрос, иначе он потеряется вместе с кнопкой
  useEffect(() => {
    if (first.current) first.current = false
    else heading.current?.focus()
  }, [step])

  const result = step === 3 && problem && budget ? ADVICE[problem][budget] : undefined
  const here = lastWeek(reports).filter((r) => r.districtId === district)
  const has = (...ids: ProblemId[]) => here.some((r) => ids.includes(r.problem))
  const local: string[] = []
  if (budget && usesOsmosis(budget) && has('pressure')) local.push(t.localPressure)
  if (problem !== 'rust' && has('rust', 'turbid')) local.push(t.localRust)
  if (problem !== 'smell' && has('smell')) local.push(t.localSmell)

  const restart = () => {
    setStep(0)
    setDistrict('')
    setProblem(undefined)
    setBudget(undefined)
  }

  return (
    <div className="mx-auto max-w-3xl px-5 py-8 lg:py-12">
      {!result && (
        <>
          <h1 className="text-3xl leading-tight font-bold tracking-tight lg:text-4xl">{t.quizTitle}</h1>
          <p className="mt-2 text-lg text-ink-2">{t.quizSub}</p>

          <div className="mt-8 flex gap-1.5" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-ok' : 'bg-line'}`} />
            ))}
          </div>
          <p className="mt-3 text-ink-2">{t.quizStep(step + 1)}</p>
          <h2 ref={heading} tabIndex={-1} className="mt-1 text-2xl font-bold tracking-tight outline-none">{[t.q1, t.q2, t.q3][step]}</h2>

          <div className={`mt-5 grid gap-2.5 ${step === 0 ? 'grid-cols-2 sm:grid-cols-3' : 'sm:grid-cols-3'}`}>
            {step === 0 &&
              DISTRICTS.map((d) => (
                <Option key={d.id} name={d.name[lang]} active={district === d.id} onClick={() => { setDistrict(d.id); setStep(1) }} />
              ))}
            {step === 1 &&
              FILTER_PROBLEMS.map((p) => (
                <Option key={p.id} name={p.name[lang]} hint={p.hint[lang]} active={problem === p.id} onClick={() => { setProblem(p.id); setStep(2) }} />
              ))}
            {step === 2 &&
              BUDGETS.map((b) => (
                <Option key={b.id} name={b.name[lang]} hint={b.hint[lang]} active={budget === b.id} onClick={() => { setBudget(b.id); setStep(3) }} />
              ))}
          </div>
          {step > 0 && (
            <button type="button" onClick={() => setStep(step - 1)} className="btn btn-quiet mt-6">
              <Icon name="back" />
              {t.back}
            </button>
          )}
        </>
      )}

      {result && (
        <article>
          <p className="text-lg text-ink-2">{t.advice}</p>
          <h1 ref={heading} tabIndex={-1} className="mt-1 text-3xl leading-tight font-bold tracking-tight outline-none lg:text-4xl">{result.title[lang]}</h1>
          <p className="mt-3 max-w-[62ch] text-lg leading-relaxed">{result.why[lang]}</p>

          <section className="mt-8 rounded-3xl bg-navy p-6 text-white sm:p-8">
            <h2 className="text-xl font-bold">{t.replace}</h2>
            <dl className="mt-3">
              {result.parts.map((p) => (
                <div key={p.name.ru} className="flex flex-wrap justify-between gap-x-6 border-t border-white/15 py-3 first:border-0">
                  <dt>{p.name[lang]}</dt>
                  <dd className="font-semibold text-aqua">{p.every[lang]}</dd>
                </div>
              ))}
            </dl>
          </section>

          <div className="mt-8 grid gap-8 sm:grid-cols-2">
            <section>
              <h2 className="text-xl font-bold">{t.limitTitle}</h2>
              <p className="mt-2 leading-relaxed">{result.limit[lang]}</p>
            </section>
            <section>
              <h2 className="text-xl font-bold">{t.localTitle(districtById(district).name[lang])}</h2>
              {(local.length ? local : [t.localNone]).map((text) => (
                <p key={text} className="mt-2 leading-relaxed">{text}</p>
              ))}
            </section>
          </div>
          <p className="mt-8 max-w-[65ch] text-sm leading-relaxed text-ink-2">{t.quizNote}</p>
          <button type="button" onClick={restart} className="btn btn-primary mt-6">{t.again}</button>
        </article>
      )}
    </div>
  )
}
