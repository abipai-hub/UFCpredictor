import { useEffect, useMemo, useState } from 'react'
import { AppealDialog } from './components/AppealDialog'
import { FilterTab } from './components/FilterTab'
import { Icon } from './components/Icon'
import { MapPanel } from './components/MapPanel'
import { MapView } from './components/MapView'
import { ReportCard } from './components/ReportCard'
import { ReportForm } from './components/ReportForm'
import { StatsTab } from './components/StatsTab'
import { DEMO_REPORTS } from './data/demo'
import { districtById, nearestDistrictId } from './data/districts'
import { statusOf } from './data/problems'
import { DICT } from './i18n'
import { isComplaint, lastWeek, rankDistricts, worstDistrict } from './lib/stats'
import { load, save } from './lib/storage'
import type { Draft, Lang, Report, Status, Tab } from './types'

const TABS: Tab[] = ['map', 'stats', 'filter']
const EMPTY_DRAFT: Draft = { districtId: '', address: '', problem: '', comment: '' }

const tabFromHash = (): Tab => TABS.find((tab) => `#${tab}` === location.hash) ?? 'map'

export function App() {
  const [lang, setLang] = useState<Lang>(() => (load<Lang>('lang', 'ru') === 'kz' ? 'kz' : 'ru'))
  const [tab, setTab] = useState<Tab>(tabFromHash)
  const [own, setOwn] = useState<Report[]>(() => load('reports', []))
  const [confirmed, setConfirmed] = useState<string[]>(() => load('confirmed', []))
  const [showDemo, setShowDemo] = useState<boolean>(() => load('demo', true))
  const [districtId, setDistrictId] = useState('')
  const [hidden, setHidden] = useState<Status[]>([])
  const [selectedId, setSelectedId] = useState<string>()
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT)
  const [mode, setMode] = useState<'idle' | 'form' | 'pick'>('idle')
  const [appealFor, setAppealFor] = useState<string>()
  const [toast, setToast] = useState('')
  const t = DICT[lang]

  useEffect(() => {
    document.documentElement.lang = lang === 'kz' ? 'kk' : 'ru'
    document.title = `SuMap Zhez. ${t.tagline}`
    save('lang', lang)
  }, [lang, t])
  useEffect(() => void save('demo', showDemo), [showDemo])
  useEffect(() => {
    const onHash = () => {
      setTab(tabFromHash())
      setMode('idle')
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(''), 4500)
    return () => clearTimeout(id)
  }, [toast])

  const reports = useMemo(
    () =>
      [...own, ...(showDemo ? DEMO_REPORTS : [])].map((r) =>
        confirmed.includes(r.id) ? { ...r, confirmations: r.confirmations + 1 } : r,
      ),
    [own, showDemo, confirmed],
  )
  const inDistrict = useMemo(() => reports.filter((r) => !districtId || r.districtId === districtId), [reports, districtId])
  const visible = useMemo(() => inDistrict.filter((r) => !hidden.includes(statusOf(r.problem))), [inDistrict, hidden])
  const selected = visible.find((r) => r.id === selectedId)

  const week = lastWeek(inDistrict)
  const worst = districtId ? undefined : worstDistrict(rankDistricts(week))

  const go = (next: Tab) => {
    setTab(next)
    setSelectedId(undefined)
    if (location.hash !== `#${next}`) history.pushState(null, '', `#${next}`)
    window.scrollTo(0, 0)
  }

  const openForm = (inDistrictId = districtId) => {
    setAppealFor(undefined)
    setSelectedId(undefined)
    setDraft((d) => ({ ...d, districtId: d.districtId || inDistrictId }))
    setMode('form')
  }

  const startPicking = () => {
    if (tab !== 'map') go('map')
    window.scrollTo(0, 0)
    setMode('pick')
  }

  const submit = () => {
    if (!draft.problem) return
    const center = districtById(draft.districtId).center
    // Небольшой разброс, чтобы метки без точной точки не ложились друг на друга
    const jitter = () => (Math.random() - 0.5) * 0.003
    const point = draft.point ?? (center && { lat: center[0] + jitter(), lng: center[1] + jitter() })
    if (!point) return

    const report: Report = {
      id: `own-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      districtId: draft.districtId,
      address: draft.address.trim(),
      ...point,
      approximate: !draft.point,
      problem: draft.problem,
      comment: draft.comment.trim(),
      photo: draft.photo,
      createdAt: Date.now(),
      confirmations: 0,
    }
    let next = [report, ...own]
    let message = t.sent
    if (!save('reports', next)) {
      next = [{ ...report, photo: undefined }, ...own]
      message = save('reports', next) ? t.sentNoPhoto : t.notSaved
    }
    setOwn(next)
    setToast(message)
    setDraft(EMPTY_DRAFT)
    setMode('idle')
    setHidden([])
    if (districtId && districtId !== report.districtId) setDistrictId('')
    go('map')
    setSelectedId(report.id)
  }

  const remove = (id: string) => {
    const next = own.filter((r) => r.id !== id)
    save('reports', next)
    setOwn(next)
    setSelectedId(undefined)
    setToast(t.removed)
  }

  const toggleConfirm = (id: string) => {
    const next = confirmed.includes(id) ? confirmed.filter((x) => x !== id) : [...confirmed, id]
    save('confirmed', next)
    setConfirmed(next)
  }

  // Без выбранного района жалобу логичнее начать с самого проблемного
  const openAppeal = (id?: string) => setAppealFor(id || districtId || worst?.id || 'm6')

  const headline = (
    <>
      <h1 className="text-2xl leading-tight font-bold tracking-tight text-balance lg:text-3xl">{t.headline(week.filter(isComplaint).length)}</h1>
      {worst && <p className="mt-1 text-ink-2 lg:text-lg">{t.worstNow(districtById(worst.id).name[lang])}</p>}
    </>
  )

  const nav = (className: string, item: (tab: Tab, active: boolean) => string, icons: boolean) => (
    <nav aria-label={t.sections} className={className}>
      {TABS.map((id) => (
        <button key={id} type="button" aria-current={tab === id ? 'page' : undefined} onClick={() => { setMode('idle'); go(id) }} className={item(id, tab === id)}>
          {icons && <Icon name={id} className="size-6" />}
          {t.tabs[id]}
        </button>
      ))}
    </nav>
  )

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-6 bg-navy px-4 text-white lg:h-16 lg:px-6">
        <p className="flex items-center gap-2.5 text-lg font-bold whitespace-nowrap">
          <svg viewBox="0 0 20 26" className="h-6" aria-hidden="true">
            <path d="M10 1c5 7 9 11 9 16a9 9 0 0 1-18 0C1 12 5 8 10 1z" fill="#3CCFC0" />
          </svg>
          SuMap Zhez
        </p>
        {nav('hidden gap-1 lg:flex', (_, on) => `min-h-10 rounded-lg px-4 font-medium ${on ? 'bg-white text-navy' : 'hover:bg-navy-700'}`, false)}
        <div role="group" aria-label={t.language} className="ml-auto flex rounded-lg bg-navy-700 p-1">
          {(['ru', 'kz'] as const).map((l) => (
            <button key={l} type="button" lang={l === 'kz' ? 'kk' : 'ru'} aria-label={l === 'kz' ? 'Қазақша' : 'Русский'} aria-pressed={lang === l} onClick={() => setLang(l)} className={`h-9 min-w-11 rounded-md px-2.5 text-sm font-bold ${lang === l ? 'bg-white text-navy' : 'hover:bg-navy'}`}>
              {l.toUpperCase()}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => openForm()} className={`btn hidden min-h-10 bg-aqua text-navy hover:bg-white ${tab === 'map' ? '' : 'lg:inline-flex'}`}>
          {t.report}
        </button>
      </header>

      <main className={`flex-1 pb-36 lg:min-h-0 lg:pb-0 ${tab === 'map' ? 'lg:grid lg:grid-cols-[25rem_1fr]' : 'lg:overflow-y-auto'}`}>
        {tab === 'map' && (
          <>
            <div className="p-5 pb-4 lg:hidden">{headline}</div>
            <div className={`relative lg:order-2 lg:h-auto ${mode === 'pick' ? 'max-lg:fixed max-lg:inset-0 max-lg:z-50' : 'h-[52dvh]'}`}>
              <MapView
                t={t}
                lang={lang}
                reports={visible}
                districtId={districtId}
                selected={selected}
                onSelect={setSelectedId}
                picking={mode === 'pick'}
                pickStart={draft.point ?? toPoint(districtById(draft.districtId).center)}
                onPick={(point) => {
                  setDraft((d) => ({ ...d, point, districtId: d.districtId || nearestDistrictId(point.lat, point.lng) }))
                  setMode('form')
                }}
                onPickCancel={() => setMode('form')}
              />
              {selected && mode === 'idle' && (
                <div className="z-40 max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 lg:absolute lg:top-5 lg:right-5 lg:max-h-[calc(100%-2.5rem)] lg:w-96">
                  <ReportCard
                    key={selected.id}
                    t={t}
                    lang={lang}
                    report={selected}
                    own={own.some((r) => r.id === selected.id)}
                    confirmed={confirmed.includes(selected.id)}
                    onConfirm={() => toggleConfirm(selected.id)}
                    onRemove={() => remove(selected.id)}
                    onAppeal={() => openAppeal(selected.districtId)}
                    onClose={() => setSelectedId(undefined)}
                  />
                </div>
              )}
            </div>
            <aside className="lg:order-1 lg:min-h-0 lg:overflow-y-auto">
              <div className="hidden px-6 pt-7 lg:block">
                {headline}
                <button type="button" onClick={() => openForm()} className="btn btn-primary mt-5 w-full">
                  <Icon name="plus" />
                  {t.report}
                </button>
              </div>
              <MapPanel
                t={t}
                lang={lang}
                inDistrict={inDistrict}
                visible={visible}
                hidden={hidden}
                onToggle={(s) => setHidden((h) => (h.includes(s) ? h.filter((x) => x !== s) : [...h, s]))}
                districtId={districtId}
                onDistrict={(id) => {
                  setDistrictId(id)
                  setSelectedId(undefined)
                }}
                onSelect={setSelectedId}
                onAppeal={() => openAppeal()}
                showDemo={showDemo}
                onShowDemo={setShowDemo}
              />
            </aside>
          </>
        )}
        {tab === 'stats' && <StatsTab t={t} lang={lang} reports={reports} onAppeal={openAppeal} />}
        {tab === 'filter' && <FilterTab t={t} lang={lang} reports={reports} />}
      </main>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        <div className={tab === 'filter' ? 'hidden' : 'px-4 pt-3'}>
          <button type="button" onClick={() => openForm()} className="btn btn-primary w-full">
            <Icon name="plus" />
            {t.report}
          </button>
        </div>
        {nav('grid grid-cols-3', (_, on) => `flex min-h-15 flex-col items-center justify-center gap-0.5 text-xs ${on ? 'font-bold text-navy' : 'font-medium text-ink-2'}`, true)}
      </div>

      {mode === 'form' && (
        <ReportForm
          t={t}
          lang={lang}
          draft={draft}
          onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))}
          onPickPoint={startPicking}
          onSubmit={submit}
          onClose={() => setMode('idle')}
        />
      )}
      {appealFor && (
        <AppealDialog t={t} lang={lang} reports={reports} initialDistrict={appealFor} onHideDemo={() => setShowDemo(false)} onReport={openForm} onClose={() => setAppealFor(undefined)} />
      )}

      <div role="status" className="pointer-events-none fixed inset-x-4 top-18 z-50 flex justify-center">
        {toast && <p className="rounded-xl bg-navy px-5 py-3 text-center font-medium text-white shadow-lg">{toast}</p>}
      </div>
    </div>
  )
}

const toPoint = (c?: [number, number]) => c && { lat: c[0], lng: c[1] }
