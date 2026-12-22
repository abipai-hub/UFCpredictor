import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Icon } from './Icon'

interface Props {
  title: string
  subtitle?: string
  closeLabel: string
  onClose: () => void
  children: ReactNode
}

/** Нативный dialog: фокус остаётся внутри, Esc закрывает. На телефоне окно выезжает снизу. */
export function Modal({ title, subtitle, closeLabel, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      dialog.close()
      document.body.style.overflow = ''
    }
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        // cancel всплывает и от выбора файла, его пропускаем
        if (e.target !== ref.current) return
        e.preventDefault()
        onClose()
      }}
      onMouseDown={(e) => e.target === ref.current && onClose()}
      className="max-h-[92dvh] w-full max-w-none overflow-hidden rounded-t-3xl bg-white p-0 text-navy max-sm:mb-0 sm:max-w-2xl sm:rounded-3xl"
    >
      <div className="flex max-h-[92dvh] flex-col">
        <header className="flex items-start gap-4 px-5 pt-5 pb-3 sm:px-7 sm:pt-6">
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-2xl leading-tight font-bold tracking-tight">{title}</h2>
            {subtitle && <p className="mt-1 text-ink-2">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label={closeLabel} className="-mt-1 -mr-2 grid size-11 place-items-center rounded-full hover:bg-mist">
            <Icon name="close" />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
