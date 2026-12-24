import { useEffect, useMemo, useState } from 'react'
import { AppealDialog } from './components/AppealDialog'
import { FilterTab } from './components/FilterTab'
import { Icon } from './components/Icon'
import { MapPanel } from './components/MapPanel'
import { MapToolbar } from './components/MapToolbar'
import { MapView } from './components/MapView'
import { ReportCard } from './components/ReportCard'
import { ReportForm } from './components/ReportForm'
import { Sheet, SNAP_HEIGHT, type Snap } from './components/Sheet'
import { StatsTab } from './components/StatsTab'
import { DEMO_REPORTS } from './data/demo'
import { districtById, nearestDistrictId } from './data/districts'
import { statusOf } from './data/problems'
import { DICT } from './i18n'
import { isComplaint, lastWeek, rankDistricts, worstDistrict } from './lib/stats'
import { ApiError, deleteReport, sendConfirm, sendReport } from './lib/api'
import { load, save } from './lib/storage'
import { useSharedReports } from './lib/useSharedReports'
import type { Draft, Lang, Point, Report, Status, Tab } from './types'

const TABS: Tab[] = ['map', 'stats', 'filter']
const EMPTY_DRAFT: Draft = { districtId: '', address: '', problem: '', comment: '' }

const tabFromHash = (): Tab => TABS.find((tab) => `#${tab}` === location.hash) ?? 'map'

/** Ссылка вида /?admin=КЛЮЧ включает на этом устройстве удаление чужих отчётов. */
function readAdminKey(): boolean {
  const url = new URL(location.href)
  const key = url.searchParams.get('admin')
  if (key !== null) {
    save('admin', key)
    url.searchParams.delete('admin')
    history.replaceState(null, '', url)
  }
  return Boolean(load('admin', ''))
}

const errorCode = (error: unknown) => (error instanceof ApiError ? error.code : 'server')

export function App() {
  const [lang, setLang] = useState<Lang>(() => (load<Lang>('lang', 'ru') === 'kz' ? 'kz' : 'ru'))
  const [tab, setTab] = useState<Tab>(tabFromHash)
  const shared = useSharedReports()
  // Отчёты, созданные до появления общей базы: без спроса их не публикуем
  const [local, setLocal] = useState<Report[]>(() => load('reports', []))
  const [mine, setMine] = useState<string[]>(() => load('mine', []))
  const [isAdmin] = useState(readAdminKey)
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState('')
  const [confirmed, setConfirmed] = useState<string[]>(() => load('confirmed', []))
  const [demoChoice, setDemoChoice] = useState<boolean | null>(() => load('demo-choice', null))
  // Пока человек не решил сам: демо видно, только если настоящих отчётов ещё нет
  const showDemo = demoChoice ?? (shared.reports.length === 0 && shared.state !== 'loading')
  const [districtId, setDistrictId] = useState('')
  const [hidden, setHidden] = useState<Status[]>([])
  const [selectedId, setSelectedId] = useState<string>()
  const [spot, setSpot] = useState<Point>()
  const [snap, setSnap] = useState<Snap>('peek')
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

  const setShowDemo = (on: boolean) => {
    save('demo-choice', on)
    setDemoChoice(on)
  }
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
      [
        ...shared.reports,
        ...local,
        ...(showDemo ? DEMO_REPORTS : []).map((r) => (confirmed.includes(r.id) ? { ...r, confirmations: r.confirmations + 1 } : r)),
      ],
    [shared.reports, local, showDemo, confirmed],
  )
  const inDistrict = useMemo(() => reports.filter((r) => !districtId || r.districtId === districtId), [reports, districtId])
  const visible = useMemo(() => inDistrict.filter((r) => !hidden.includes(statusOf(r.problem))), [inDistrict, hidden])
  const selected = visible.find((r) => r.id === selectedId)

  const week = lastWeek(inDistrict)
  const worst = districtId ? undefined : worstDistrict(rankDistricts(week))

  const go = (next: Tab) => {
    setTab(next)
    setSelectedId(undefined)
    setSpot(undefined)
    if (location.hash !== `#${next}`) history.pushState(null, '', `#${next}`)
    window.scrollTo(0, 0)
  }

  const openForm = (inDistrictId = districtId) => {
    setAppealFor(undefined)
    setSelectedId(undefined)
    setSendError('')
    // Точка, отмеченная на карте, важнее того, что осталось в черновике
    if (spot && tab === 'map') setDraft((d) => ({ ...d, point: spot, districtId: nearestDistrictId(spot.lat, spot.lng) }))
    else setDraft((d) => ({ ...d, districtId: d.districtId || inDistrictId }))
    setMode('form')
  }

  const select = (id?: string) => {
    setSelectedId(id)
    if (id) setSpot(undefined)
  }

  const startPicking = () => {
    if (tab !== 'map') go('map')
    setSpot(undefined)
    setMode('pick')
  }

  const submit = async () => {
    if (!draft.problem || sending) return
    const center = districtById(draft.districtId).center
    // Небольшой разброс, чтобы метки без точной точки не ложились друг на друга
    const jitter = () => (Math.random() - 0.5) * 0.003
    const point = draft.point ?? (center && { lat: center[0] + jitter(), lng: center[1] + jitter() })
    if (!point) return

    setSending(true)
    setSendError('')
    try {
      const { id, reports: next } = await sendReport({
        districtId: draft.districtId,
        address: draft.address.trim(),
        ...point,
        approximate: !draft.point,
        problem: draft.problem,
        comment: draft.comment.trim(),
        photo: draft.photo,
      })
      if (id) {
        const ids = [id, ...mine]
        save('mine', ids)
        setMine(ids)
      }
      shared.apply(next)
      setToast(t.sent)
      setDraft(EMPTY_DRAFT)
      setMode('idle')
      setHidden([])
      setSnap('peek')
      if (districtId && districtId !== draft.districtId) setDistrictId('')
      go('map')
      setSelectedId(id)
    } catch (error) {
      // Черновик остаётся в форме, заново вводить ничего не нужно
      setSendError(t.apiError[errorCode(error)])
    } finally {
      setSending(false)
    }
  }

  const remove = async (id: string) => {
    if (local.some((r) => r.id === id)) {
      const next = local.filter((r) => r.id !== id)
      save('reports', next)
      setLocal(next)
    } else {
      try {
        shared.apply(await deleteReport(id))
      } catch (error) {
        setToast(t.apiError[errorCode(error)])
        if (errorCode(error) === 'gone') void shared.refresh()
        return
      }
    }
    setSelectedId(undefined)
    setToast(t.removed)
  }

  const toggleConfirm = async (id: string) => {
    const on = !confirmed.includes(id)
    const mark = (value: boolean) =>
      setConfirmed((list) => {
        const next = value ? [...list.filter((x) => x !== id), id] : list.filter((x) => x !== id)
        save('confirmed', next)
        return next
      })
    mark(on)
    if (!shared.reports.some((r) => r.id === id)) return
    // Счётчик меняем сразу, а если сервер откажет, вернём как было
    const before = shared.reports
    shared.apply(before.map((r) => (r.id === id ? { ...r, confirmations: r.confirmations + (on ? 1 : -1) } : r)))
    try {
      shared.apply(await sendConfirm(id, on))
    } catch (error) {
      mark(!on)
      shared.apply(before)
      setToast(t.apiError[errorCode(error)])
    }
  }

  // Без выбранного района жалобу логичнее начать с самого проблемного
  const openAppeal = (id?: string) => setAppealFor(id || districtId || worst?.id || 'm6')

  const headline = (
    <>
      <h1 className="text-xl leading-tight font-bold tracking-tight lg:text-2xl">{t.headline(week.filter(isComplaint).length)}</h1>
      {worst && <p className="mt-0.5 text-ink-2">{t.worstNow(districtById(worst.id).name[lang])}</p>}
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

  const onMap = tab === 'map'
  const picking = mode === 'pick'

  return (
    <div className={`flex flex-col ${onMap ? 'h-dvh overflow-hidden' : 'min-h-dvh lg:h-dvh'}`}>
      <header className={`sticky top-0 z-30 h-14 shrink-0 items-center gap-6 bg-navy px-4 text-white lg:flex lg:h-16 lg:px-6 ${onMap ? 'hidden' : 'flex'}`}>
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
      </header>

      <main className={onMap ? 'relative min-h-0 flex-1' : 'flex-1 pb-36 lg:min-h-0 lg:overflow-y-auto lg:pb-24'}>
        {onMap && (
          <div
            className={picking ? 'fixed inset-0 z-50 lg:top-16' : 'absolute inset-0 max-lg:bottom-(--tabs)'}
            style={{ ['--sheet' as string]: picking ? '0px' : SNAP_HEIGHT.peek }}
          >
            <MapView
              t={t}
              lang={lang}
              reports={visible}
              districtId={districtId}
              selected={selected}
              onSelect={select}
              spot={spot}
              onSpot={(point) => {
                setSpot(point)
                setSnap('peek')
              }}
              onLocateFail={() => setToast(t.locateFail)}
              picking={picking}
              pickStart={draft.point ?? toPoint(districtById(draft.districtId).center)}
              onPick={(point) => {
                setDraft((d) => ({ ...d, point, districtId: d.districtId || nearestDistrictId(point.lat, point.lng) }))
                setMode('form')
              }}
              onPickCancel={() => setMode('form')}
            />
            {!picking && (
              <>
                <MapToolbar
                  t={t}
                  lang={lang}
                  onLang={setLang}
                  inDistrict={inDistrict}
                  hidden={hidden}
                  onToggle={(s) => setHidden((h) => (h.includes(s) ? h.filter((x) => x !== s) : [...h, s]))}
                  districtId={districtId}
                  onDistrict={(id) => {
                    setDistrictId(id)
                    setSelectedId(undefined)
                    setSpot(undefined)
                    setSnap('peek')
                  }}
                />
                <Sheet snap={snap} onSnap={setSnap} openLabel={t.sheetOpen} closeLabel={t.sheetClose} header={headline} invisible={!!selected}>
                  <MapPanel
                    t={t}
                    lang={lang}
                    visible={visible}
                    onSelect={select}
                    onAppeal={() => openAppeal()}
                    failed={shared.state === 'failed'}
                    onRetry={shared.refresh}
                    showDemo={showDemo}
                    onShowDemo={setShowDemo}
                  />
                </Sheet>
                {selected && (
                  <div className="absolute z-20 flex flex-col max-lg:inset-x-0 max-lg:bottom-0 max-lg:max-h-[72%] lg:top-20 lg:left-4 lg:max-h-[calc(100%-6rem)] lg:w-96">
                    <ReportCard
                      key={selected.id}
                      t={t}
                      lang={lang}
                      report={selected}
                      own={mine.includes(selected.id) || local.some((r) => r.id === selected.id)}
                      canModerate={isAdmin && !selected.demo}
                      onlyHere={local.some((r) => r.id === selected.id)}
                      confirmed={confirmed.includes(selected.id)}
                      onConfirm={() => toggleConfirm(selected.id)}
                      onRemove={() => remove(selected.id)}
                      onAppeal={() => openAppeal(selected.districtId)}
                      onClose={() => setSelectedId(undefined)}
                    />
                  </div>
                )}
                {/* Под большим пальцем, сразу над шторкой. Когда открыт список или карточка, на телефоне не мешает. */}
                <button
                  type="button"
                  onClick={() => openForm()}
                  className={`btn btn-primary absolute right-3 bottom-[calc(var(--sheet)+1.75rem)] z-10 min-h-14 rounded-full shadow-float lg:right-4 lg:bottom-9 ${selected || snap !== 'peek' ? 'max-lg:hidden' : ''}`}
                >
                  <Icon name="plus" />
                  {spot ? t.reportHere : t.report}
                </button>
              </>
            )}
          </div>
        )}
        {tab === 'stats' && <StatsTab t={t} lang={lang} reports={reports} onAppeal={openAppeal} />}
        {tab === 'filter' && <FilterTab t={t} lang={lang} reports={reports} />}
      </main>

      {tab === 'stats' && (
        <button type="button" onClick={() => openForm()} className="btn btn-primary fixed right-3 bottom-[calc(var(--tabs)+0.75rem)] z-20 min-h-14 rounded-full shadow-float lg:right-6 lg:bottom-6">
          <Icon name="plus" />
          {t.report}
        </button>
      )}

      {nav('fixed inset-x-0 bottom-0 z-20 grid h-(--tabs) grid-cols-3 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden', (_, on) => `flex flex-col items-center justify-center gap-0.5 text-xs ${on ? 'font-bold text-navy' : 'font-medium text-ink-2'}`, true)}

      {mode === 'form' && (
        <ReportForm
          t={t}
          lang={lang}
          draft={draft}
          onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))}
          onPickPoint={startPicking}
          onSubmit={submit}
          sending={sending}
          sendError={sendError}
          onClose={() => setMode('idle')}
        />
      )}
      {appealFor && (
        <AppealDialog t={t} lang={lang} reports={reports} initialDistrict={appealFor} onHideDemo={() => setShowDemo(false)} onReport={openForm} onClose={() => setAppealFor(undefined)} />
      )}

      <div role="status" className="pointer-events-none fixed inset-x-4 top-30 z-50 lg:top-20 flex justify-center">
        {toast && <p className="rounded-xl bg-navy px-5 py-3 text-center font-medium text-white shadow-lg">{toast}</p>}
      </div>
    </div>
  )
}

const toPoint = (c?: [number, number]) => c && { lat: c[0], lng: c[1] }
