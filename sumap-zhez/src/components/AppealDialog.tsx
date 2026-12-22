import { useRef, useState } from 'react'
import type { Dict } from '../i18n'
import { buildAppeal, type Recipient } from '../lib/appeal'
import { isComplaint, startOfDay } from '../lib/stats'
import type { Lang, Report } from '../types'
import { DistrictSelect } from './DistrictSelect'
import { Icon } from './Icon'
import { Modal } from './Modal'

interface Props {
  t: Dict
  lang: Lang
  reports: Report[]
  initialDistrict: string
  onHideDemo: () => void
  onReport: (districtId: string) => void
  onClose: () => void
}

export function AppealDialog({ t, lang, reports, initialDistrict, onHideDemo, onReport, onClose }: Props) {
  const [districtId, setDistrictId] = useState(initialDistrict)
  const [recipient, setRecipient] = useState<Recipient>('akimat')
  const [name, setName] = useState('')
  const [contact, setContact] = useState('')
  const [copyState, setCopyState] = useState<'idle' | 'done' | 'fail'>('idle')
  const area = useRef<HTMLTextAreaElement>(null)

  const problems = reports.filter((r) => r.districtId === districtId && isComplaint(r) && r.createdAt >= startOfDay(29))
  const text = problems.length
    ? buildAppeal({ lang, districtId, recipient, name: name.trim(), contact: contact.trim(), problems })
    : ''

  const copy = async () => {
    const el = area.current!
    let ok: boolean
    try {
      await navigator.clipboard.writeText(el.value)
      ok = true
    } catch {
      // Без https буфер обмена недоступен, пробуем старый способ
      el.select()
      ok = document.execCommand('copy')
    }
    setCopyState(ok ? 'done' : 'fail')
    if (ok) setTimeout(() => setCopyState('idle'), 2500)
  }

  const download = () => {
    // BOM нужен старому Блокноту, чтобы он понял кириллицу
    const url = URL.createObjectURL(new Blob(['\ufeff' + area.current!.value], { type: 'text/plain;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `sumap-${districtId}-${new Date().toLocaleDateString('sv-SE')}.txt`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <Modal title={t.appealTitle} subtitle={t.appealSub} closeLabel={t.close} onClose={onClose}>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 pb-5 sm:px-7">
        <div className="grid gap-3 sm:grid-cols-2">
          <DistrictSelect lang={lang} label={t.district} value={districtId} onChange={setDistrictId} />
          <label className="block">
            <span className="mb-1.5 block font-medium">{t.appealTo}</span>
            <select className="field" value={recipient} onChange={(e) => setRecipient(e.target.value as Recipient)}>
              <option value="akimat">{t.akimat}</option>
              <option value="utility">{t.utility}</option>
            </select>
          </label>
        </div>

        {text ? (
          <>
            {problems.some((r) => r.demo) && (
              <div role="note" className="rounded-2xl bg-warn-soft p-4">
                <p className="leading-relaxed">{t.appealDemo}</p>
                <button type="button" onClick={onHideDemo} className="mt-1 min-h-8 font-semibold underline underline-offset-4">{t.appealDemoHide}</button>
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block font-medium">{t.appealName}</span>
                <input className="field" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
              </label>
              <label className="block">
                <span className="mb-1.5 block font-medium">{t.appealContact}</span>
                <input className="field" autoComplete="street-address" value={contact} onChange={(e) => setContact(e.target.value)} />
              </label>
            </div>
            <p className="text-sm text-ink-2">{t.appealPrivacy}</p>
            <label className="block">
              <span className="mb-1.5 block font-medium">{t.appealText}</span>
              {/* key: при смене данных выше текст собирается заново */}
              <textarea key={text} ref={area} defaultValue={text} className="field h-72 py-3 leading-relaxed" />
            </label>
            <p className="text-sm text-ink-2">{t.appealWhere}</p>
          </>
        ) : (
          <div className="rounded-2xl bg-mist p-5">
            <p className="leading-relaxed">{t.appealEmpty}</p>
            <button type="button" className="btn btn-primary mt-4" onClick={() => onReport(districtId)}>{t.report}</button>
          </div>
        )}
      </div>
      {text && (
        <footer className="border-t border-line px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-7">
          <div className="flex gap-2">
            <button type="button" onClick={copy} className="btn btn-primary flex-1 max-sm:px-3">
              <Icon name={copyState === 'done' ? 'check' : 'copy'} />
              <span aria-live="polite">{copyState === 'done' ? t.copied : t.copy}</span>
            </button>
            <button type="button" onClick={download} className="btn btn-quiet flex-1 max-sm:px-3">
              <Icon name="download" />
              {t.download}
            </button>
          </div>
          <p role="alert" className="mt-2 font-medium text-bad-ink empty:hidden">{copyState === 'fail' ? t.copyFail : ''}</p>
        </footer>
      )}
    </Modal>
  )
}
