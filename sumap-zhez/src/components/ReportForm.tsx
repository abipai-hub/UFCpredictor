import { useRef, useState } from 'react'
import { PROBLEMS } from '../data/problems'
import type { Dict } from '../i18n'
import { toPreview } from '../lib/photo'
import type { Draft, Lang } from '../types'
import { DistrictSelect } from './DistrictSelect'
import { Glass } from './Glass'
import { Icon } from './Icon'
import { Modal } from './Modal'

interface Props {
  t: Dict
  lang: Lang
  draft: Draft
  onChange: (patch: Partial<Draft>) => void
  onPickPoint: () => void
  onSubmit: () => void
  sending: boolean
  sendError: string
  onClose: () => void
}

export function ReportForm({ t, lang, draft, onChange, onPickPoint, onSubmit, sending, sendError, onClose }: Props) {
  const [tried, setTried] = useState(false)
  const [photoBad, setPhotoBad] = useState(false)
  const form = useRef<HTMLFormElement>(null)

  const problemError = draft.problem ? '' : t.errProblem
  const placeError = !draft.districtId ? t.errDistrict : draft.districtId === 'other' && !draft.point ? t.errPoint : ''

  const submit = () => {
    if (sending) return
    if (!problemError && !placeError) return onSubmit()
    setTried(true)
    form.current?.querySelector<HTMLElement>(problemError ? 'input[type=radio]' : 'select')?.focus()
  }

  return (
    <Modal title={t.formTitle} closeLabel={t.close} onClose={onClose}>
      <form
        ref={form}
        noValidate
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 pb-5 sm:px-7">
          <fieldset aria-describedby="problem-error">
            <legend className="mb-3 text-ink-2">{t.formProblem}</legend>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {PROBLEMS.map((p) => (
                <label
                  key={p.id}
                  className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-transparent bg-mist px-1.5 py-3 text-center text-sm leading-tight font-medium transition-colors hover:border-line has-checked:border-navy has-checked:bg-white has-focus-visible:outline-3 has-focus-visible:outline-aqua"
                >
                  <input type="radio" name="problem" value={p.id} checked={draft.problem === p.id} onChange={() => onChange({ problem: p.id })} className="sr-only" />
                  <Glass problem={p.id} className="h-16" />
                  {p.name[lang]}
                </label>
              ))}
            </div>
            <p id="problem-error" role="alert" className="mt-2 font-medium text-bad-ink empty:hidden">{tried ? problemError : ''}</p>
          </fieldset>

          <div className="space-y-3">
            <h3 className="text-lg font-bold">{t.formWhere}</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <DistrictSelect lang={lang} label={t.district} empty={t.formDistrict} value={draft.districtId} invalid={tried && !!placeError} onChange={(districtId) => onChange({ districtId })} />
              <label className="block">
                <span className="mb-1.5 block font-medium">{t.formAddress}</span>
                <input className="field" maxLength={80} value={draft.address} onChange={(e) => onChange({ address: e.target.value })} aria-describedby="address-hint" />
                <span id="address-hint" className="mt-1 block text-sm text-ink-2">{t.formAddressHint}</span>
              </label>
            </div>
            <button type="button" onClick={onPickPoint} className={`btn w-full ${draft.point ? 'bg-ok-soft text-ok-ink' : 'btn-quiet'}`}>
              <Icon name={draft.point ? 'check' : 'pin'} />
              {draft.point ? t.formPointSet : t.formPoint}
            </button>
            <p role="alert" className="font-medium text-bad-ink empty:hidden">{tried ? placeError : ''}</p>
          </div>

          <label className="block">
            <span className="mb-1.5 block font-medium">{t.formComment}</span>
            <textarea className="field min-h-24 py-3" maxLength={300} placeholder={t.formCommentHint} value={draft.comment} onChange={(e) => onChange({ comment: e.target.value })} />
          </label>

          <div>
            {draft.photo ? (
              <div className="flex items-center gap-4">
                <img src={draft.photo} alt={t.photoAlt} className="size-24 rounded-xl object-cover" />
                <button type="button" className="btn btn-quiet" onClick={() => onChange({ photo: undefined })}>{t.formPhotoRemove}</button>
              </div>
            ) : (
              <label className="btn btn-quiet w-full cursor-pointer has-focus-visible:outline-3 has-focus-visible:outline-aqua">
                <Icon name="camera" />
                {t.formPhoto}
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={async (e) => {
                    const file = e.target.files?.[0]
                    e.target.value = ''
                    if (!file) return
                    try {
                      onChange({ photo: await toPreview(file) })
                      setPhotoBad(false)
                    } catch {
                      setPhotoBad(true)
                    }
                  }}
                />
              </label>
            )}
            <p role="alert" className="mt-2 font-medium text-bad-ink empty:hidden">{photoBad ? t.formPhotoBad : ''}</p>
          </div>
        </div>
        <footer className="border-t border-line px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-7">
          <p role="alert" className="mb-2 font-medium text-bad-ink empty:hidden">{sendError}</p>
          <button type="submit" aria-disabled={sending} className={`btn btn-primary w-full ${sending ? 'opacity-60' : ''}`}>{sending ? t.formSending : t.formSend}</button>
          <p className="mt-2 text-center text-sm text-ink-2">{t.formPublic}</p>
        </footer>
      </form>
    </Modal>
  )
}
