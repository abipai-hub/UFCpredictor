import L from 'leaflet'
import { useEffect, useRef, useState } from 'react'
import { CITY_CENTER, districtById } from '../data/districts'
import { problemById } from '../data/problems'
import type { Dict } from '../i18n'
import type { Lang, Report } from '../types'
import { dropSvg } from './drop'
import { Icon } from './Icon'

interface Props {
  t: Dict
  lang: Lang
  reports: Report[]
  /** При смене района карта подстраивается под него. */
  districtId: string
  selected?: Report
  onSelect: (id: string) => void
  picking: boolean
  pickStart?: { lat: number; lng: number }
  onPick: (point: { lat: number; lng: number }) => void
  onPickCancel: () => void
}

export function MapView({ t, lang, reports, districtId, selected, onSelect, picking, pickStart, onPick, onPickCancel }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map>(null)
  const layer = useRef<L.LayerGroup>(null)
  const [tilesFailed, setTilesFailed] = useState(false)
  const latest = useRef({ reports, onSelect, picking, pickStart })
  latest.current = { reports, onSelect, picking, pickStart }

  useEffect(() => {
    const m = L.map(box.current!, { zoomControl: false, minZoom: 9 }).setView(CITY_CENTER, 13)
    let loaded = false
    L.control.zoom({ position: 'bottomright', zoomInTitle: '+', zoomOutTitle: '−' }).addTo(m)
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
    m.on('click', (e) => latest.current.picking && m.panTo(e.latlng))
    layer.current = L.layerGroup().addTo(m)
    map.current = m
    const observer = new ResizeObserver(() => m.invalidateSize())
    observer.observe(box.current!)
    return () => {
      observer.disconnect()
      m.remove()
      map.current = null
    }
  }, [])

  // Кадр: выбранный район или все городские метки
  useEffect(() => {
    const m = map.current!
    const center = districtId ? districtById(districtId).center : undefined
    if (center) {
      m.setView(center, 15)
      return
    }
    const points = latest.current.reports
      .filter((r) => (districtId ? r.districtId === districtId : r.districtId !== 'zhezdy'))
      .map((r) => [r.lat, r.lng] as [number, number])
    if (points.length) m.fitBounds(points, { padding: [48, 48], maxZoom: 15 })
  }, [districtId])

  useEffect(() => {
    const group = layer.current!
    group.clearLayers()
    if (picking) return
    for (const r of reports) {
      const problem = problemById(r.problem)
      const active = r.id === selected?.id
      const size = r.confirmations >= 10 ? [40, 52] : [32, 42]
      L.marker([r.lat, r.lng], {
        icon: L.divIcon({
          className: `drop-marker${active ? ' is-selected' : ''}`,
          html: dropSvg(problem.status),
          iconSize: size as [number, number],
          iconAnchor: [size[0] / 2, size[1]],
        }),
        title: `${problem.name[lang]}, ${districtById(r.districtId).name[lang]}`,
        zIndexOffset: active ? 1000 : 0,
      })
        .on('click', () => latest.current.onSelect(r.id))
        .addTo(group)
    }
  }, [reports, selected?.id, lang, picking])

  useEffect(() => {
    if (!selected) return
    const m = map.current!
    const at = L.latLng(selected.lat, selected.lng)
    if (!m.getBounds().pad(-0.15).contains(at)) m.setView(at, Math.max(m.getZoom(), 14))
  }, [selected?.id])

  useEffect(() => {
    if (picking && latest.current.pickStart) map.current!.setView(latest.current.pickStart, 16)
  }, [picking])

  return (
    <div className="absolute inset-0 isolate">
      <div ref={box} className="absolute inset-0" role="application" aria-label={t.mapLabel} />

      {tilesFailed && !picking && (
        <p role="status" className="absolute top-3 left-3 z-[500] max-w-72 rounded-xl bg-white px-3.5 py-2.5 text-sm text-ink-2 shadow-md">
          {t.tilesFailed}
        </p>
      )}

      {picking && (
        <>
          <div className="pointer-events-none absolute top-1/2 left-1/2 z-[600] h-[62px] w-12 -translate-x-1/2 -translate-y-full" aria-hidden="true">
            <svg viewBox="0 0 32 42" className="size-full drop-shadow-lg">
              <path transform="rotate(180 16 21)" d="M16 1.500c7 9.500 13.500 15.500 13.500 24a13.500 13.500 0 0 1-27 0c0-8.500 6.500-14.500 13.500-24z" fill="#0B2545" stroke="#fff" strokeWidth="2" />
              <circle cx="16" cy="16" r="5" fill="#3CCFC0" />
            </svg>
          </div>
          <div className="absolute inset-x-3 top-3 z-[600] mx-auto max-w-md rounded-2xl bg-navy p-4 text-white shadow-lg">
            <p className="font-medium" role="status">{t.pickHint}</p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                autoFocus
                className="btn flex-1 bg-aqua text-navy hover:bg-white"
                onClick={() => {
                  const { lat, lng } = map.current!.getCenter()
                  onPick({ lat, lng })
                }}
              >
                <Icon name="check" />
                {t.pickDone}
              </button>
              <button type="button" className="btn bg-navy-700 text-white hover:bg-white hover:text-navy" onClick={onPickCancel}>
                {t.cancel}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
