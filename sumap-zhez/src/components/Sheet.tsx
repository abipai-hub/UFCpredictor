import { useRef, useState, type PointerEvent, type ReactNode } from 'react'

export type Snap = 'peek' | 'half' | 'full'

/** Видимая высота шторки в каждом положении. */
export const SNAP_HEIGHT: Record<Snap, string> = { peek: '6rem', half: '52%', full: 'calc(100% - 4.5rem)' }

interface Props {
  snap: Snap
  onSnap: (snap: Snap) => void
  openLabel: string
  closeLabel: string
  header: ReactNode
  children: ReactNode
  invisible: boolean
}

/** На телефоне шторка снизу с тремя положениями, на компьютере плавающая панель слева. */
export function Sheet({ snap, onSnap, openLabel, closeLabel, header, children, invisible }: Props) {
  const ref = useRef<HTMLElement>(null)
  const start = useRef<{ y: number; height: number; moved: boolean }>(null)
  const [drag, setDrag] = useState<number>()

  const down = (e: PointerEvent<HTMLElement>) => {
    if (window.matchMedia('(min-width: 64rem)').matches) return
    e.currentTarget.setPointerCapture(e.pointerId)
    start.current = { y: e.clientY, height: ref.current!.offsetHeight, moved: false }
  }
  const move = (e: PointerEvent) => {
    const s = start.current
    if (!s) return
    const dy = s.y - e.clientY
    if (Math.abs(dy) > 5) s.moved = true
    if (s.moved) setDrag(Math.max(96, Math.min(ref.current!.parentElement!.offsetHeight - 72, s.height + dy)))
  }
  const up = (e: PointerEvent) => {
    const s = start.current
    start.current = null
    setDrag(undefined)
    if (!s) return
    if (!s.moved) {
      onSnap(snap === 'peek' ? 'half' : 'peek')
      return
    }
    const total = ref.current!.parentElement!.offsetHeight
    const dy = s.y - e.clientY
    // Небольшой сдвиг в сторону уже считается жестом, тянуть до середины не нужно
    const share = (s.height + dy + Math.sign(dy) * total * 0.12) / total
    onSnap(share > 0.7 ? 'full' : share > 0.33 ? 'half' : 'peek')
  }

  return (
    <section
      ref={ref}
      style={{ ['--h' as string]: drag ? `${drag}px` : SNAP_HEIGHT[snap] }}
      className={`absolute z-20 flex flex-col overflow-hidden bg-white shadow-float max-lg:inset-x-0 max-lg:bottom-0 max-lg:h-(--h) max-lg:rounded-t-3xl lg:top-20 lg:bottom-4 lg:left-4 lg:w-96 lg:rounded-2xl ${drag ? '' : 'transition-[height] duration-200 ease-out'} ${invisible ? 'invisible' : ''}`}
    >
      <div
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => {
          start.current = null
          setDrag(undefined)
        }}
        className="shrink-0 px-5 pb-4 max-lg:cursor-grab max-lg:touch-none lg:pt-5"
      >
        <button
          type="button"
          aria-expanded={snap !== 'peek'}
          aria-label={snap === 'peek' ? openLabel : closeLabel}
          // Нажатие пальцем обрабатывает шторка, здесь только клавиатура и скринридер
          onClick={(e) => e.detail === 0 && onSnap(snap === 'peek' ? 'half' : 'peek')}
          className="mx-auto flex h-6 w-16 items-center justify-center lg:hidden"
        >
          <span className="h-1 w-10 rounded-full bg-[#8fa5b7]" />
        </button>
        {header}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
    </section>
  )
}
