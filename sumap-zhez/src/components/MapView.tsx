import L from 'leaflet'
import { useEffect, useRef, useState } from 'react'
import { CITY_CENTER, districtById } from '../data/districts'
import { problemById } from '../data/problems'
import type { Dict } from '../i18n'
import type { Lang, Point, Report } from '../types'
import { dropSvg, spotSvg } from './drop'
import { Icon } from './Icon'

interface Props {
  t: Dict
  lang: Lang
  reports: Report[]
  /** При смене района карта подстраивается под него. */
  districtId: string
  selected?: Report
  onSelect: (id?: string) => void
  /** Место, на которое человек нажал на карте. */
  spot?: Point
  onSpot: (point?: Point) => void
  onLocateFail: () => void
  picking: boolean
  pickStart?: Point
  onPick: (point: Point) => void
  onPickCancel: () => void
}

const isWide = () => window.matchMedia('(min-width: 64rem)').matches

/** Сколько пикселей карты закрывают плавающие панели. */
function insets(height: number, cardOpen: boolean) {
  return isWide()
    ? { left: 416, top: 72, right: 72, bottom: 24 }
    : { left: 12, top: 124, right: 64, bottom: cardOpen ? height * 0.55 : 180 }
}

export function MapView(props: Props) {
  const { t, lang, reports, districtId, selected, spot, picking, onPick, onPickCancel } = props
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map>(null)
  const layer = useRef<L.LayerGroup>(null)
  const me = useRef<L.CircleMarker>(null)
  const [tilesFailed, setTilesFailed] = useState(false)
  const latest = useRef(props)
  latest.current = props

  /** Ставит точку в центр свободной от панелей части карты. */
  const focus = (at: L.LatLngExpression, zoom: number, cardOpen = false) => {
    const m = map.current!
    const pad = latest.current.picking ? { left: 0, top: 0, right: 0, bottom: 0 } : insets(m.getSize().y, cardOpen)
    const shift = L.point((pad.right - pad.left) / 2, (pad.bottom - pad.top) / 2)
    m.setView(m.unproject(m.project(at, zoom).add(shift), zoom), zoom)
  }

  useEffect(() => {
    const m = L.map(box.current!, { zoomControl: false, minZoom: 9 }).setView(CITY_CENTER, 13)
    let loaded = false
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    })
      .on('tileload', () => {
        loaded = true
        setTilesFailed(false)
      })
      .on('tileerror', () => !loaded && setTilesFailed(true))
      .addTo(m)

    // Ждём, не станет ли нажатие двойным: двойное приближает карту, а не ставит точку
    let tap: ReturnType<typeof setTimeout> | undefined
    m.on('click', (e) => {
      clearTimeout(tap)
      tap = setTimeout(() => {
        const now = latest.current
        if (now.picking) m.panTo(e.latlng)
        else if (now.selected) now.onSelect(undefined)
        else now.onSpot({ lat: e.latlng.lat, lng: e.latlng.lng })
      }, 220)
    })
    m.on('dblclick', () => clearTimeout(tap))
    m.on('locationfound', (e) => {
      me.current?.remove()
      me.current = L.circleMarker(e.latlng, { radius: 9, color: '#fff', weight: 3, fillColor: '#1B6FD8', fillOpacity: 1 })
        .bindTooltip(latest.current.t.youHere)
        .addTo(m)
      focus(e.latlng, 17)
    })
    m.on('locationerror', () => latest.current.onLocateFail())

    layer.current = L.layerGroup().addTo(m)
    map.current = m
    const observer = new ResizeObserver(() => m.invalidateSize())
    observer.observe(box.current!)
    return () => {
      clearTimeout(tap)
      observer.disconnect()
      m.stopLocate()
      m.remove()
      map.current = null
    }
  }, [])

  // Кадр: выбранный район или все городские метки
  useEffect(() => {
    const m = map.current!
    const center = districtId ? districtById(districtId).center : undefined
    if (center) {
      focus(center, 15)
      return
    }
    const points = latest.current.reports
      .filter((r) => (districtId ? r.districtId === districtId : r.districtId !== 'zhezdy'))
      .map((r) => [r.lat, r.lng] as [number, number])
    if (!points.length) return
    const pad = insets(m.getSize().y, false)
    m.fitBounds(points, {
      paddingTopLeft: [pad.left + 24, pad.top + 44],
      paddingBottomRight: [pad.right, pad.bottom + 16],
      maxZoom: 15,
    })
  }, [districtId, reports.length > 0])

  useEffect(() => {
    const group = layer.current!
    group.clearLayers()
    if (picking) return
    for (const r of reports) {
      const problem = problemById(r.problem)
      const active = r.id === selected?.id
      const size: [number, number] = r.confirmations >= 10 ? [40, 52] : [32, 42]
      L.marker([r.lat, r.lng], {
        icon: L.divIcon({
          className: `drop-marker${active ? ' is-selected' : ''}`,
          html: dropSvg(problem.status),
          iconSize: size,
          iconAnchor: [size[0] / 2, size[1]],
        }),
        title: `${problem.name[lang]}, ${districtById(r.districtId).name[lang]}`,
        zIndexOffset: active ? 1000 : 0,
      })
        .on('click', () => latest.current.onSelect(r.id))
        .addTo(group)
    }
    if (spot) {
      L.marker(spot, {
        icon: L.divIcon({ className: 'drop-marker is-spot', html: spotSvg, iconSize: [40, 52], iconAnchor: [20, 52] }),
        title: t.spot,
        zIndexOffset: 2000,
      })
        .on('click', () => latest.current.onSpot(undefined))
        .addTo(group)
    }
  }, [reports, selected?.id, lang, picking, spot])

  useEffect(() => {
    if (!selected) return
    const m = map.current!
    const pad = insets(m.getSize().y, true)
    const p = m.latLngToContainerPoint([selected.lat, selected.lng])
    const { x, y } = m.getSize()
    const visible = p.x > pad.left && p.x < x - pad.right && p.y > pad.top + 40 && p.y < y - pad.bottom
    if (!visible) focus([selected.lat, selected.lng], Math.max(m.getZoom(), 14), true)
  }, [selected?.id])

  useEffect(() => {
    if (picking && latest.current.pickStart) map.current!.setView(latest.current.pickStart, 16)
  }, [picking])

  const control = 'grid size-11 place-items-center bg-white hover:bg-mist'

  return (
    <div className="absolute inset-0 isolate">
      <div ref={box} className="absolute inset-0" role="application" aria-label={t.mapLabel} />

      <div className="absolute top-32 right-3 z-[500] flex flex-col gap-2.5 lg:top-1/2 lg:right-4 lg:-translate-y-1/2">
        <div className="flex flex-col divide-y divide-line overflow-hidden rounded-xl shadow-float">
          <button type="button" className={control} aria-label={t.zoomIn} title={t.zoomIn} onClick={() => map.current!.zoomIn()}>
            <Icon name="plus" />
          </button>
          <button type="button" className={control} aria-label={t.zoomOut} title={t.zoomOut} onClick={() => map.current!.zoomOut()}>
            <Icon name="minus" />
          </button>
        </div>
        <button
          type="button"
          className={`${control} rounded-xl shadow-float`}
          aria-label={t.locate}
          title={t.locate}
          onClick={() => map.current!.locate({ enableHighAccuracy: true, timeout: 10_000 })}
        >
          <Icon name="locate" />
        </button>
      </div>

      {tilesFailed && !picking && (
        <p role="status" className="absolute top-32 left-3 z-[500] max-w-64 rounded-xl bg-white px-3.5 py-2.5 text-sm text-ink-2 shadow-float lg:top-20 lg:right-4 lg:left-auto">
          {t.tilesFailed}
        </p>
      )}

      {picking && (
        <>
          <div
            className="pointer-events-none absolute top-1/2 left-1/2 z-[600] h-[62px] w-12 -translate-x-1/2 -translate-y-full drop-shadow-lg"
            aria-hidden="true"
            dangerouslySetInnerHTML={{ __html: spotSvg }}
          />
          <p role="status" className="absolute inset-x-3 top-3 z-[600] mx-auto max-w-md rounded-xl bg-white px-4 py-3 text-center font-medium shadow-float">
            {t.pickHint}
          </p>
          <div className="absolute inset-x-3 bottom-[calc(1.75rem+env(safe-area-inset-bottom))] z-[600] mx-auto flex max-w-md gap-2">
            <button type="button" className="btn bg-white shadow-float hover:bg-mist" onClick={onPickCancel}>
              {t.cancel}
            </button>
            <button
              type="button"
              autoFocus
              className="btn btn-primary flex-1 shadow-float"
              onClick={() => {
                const { lat, lng } = map.current!.getCenter()
                onPick({ lat, lng })
              }}
            >
              <Icon name="check" />
              {t.pickDone}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
