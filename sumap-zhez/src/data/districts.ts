import type { Localized } from '../types'

export interface District {
  id: string
  name: Localized
  /** У «Другого района» центра нет: для него нужна точка на карте. */
  center?: [number, number]
}

/** Центр из ТЗ. Используется, только когда на карте нет ни одной метки. */
export const CITY_CENTER: [number, number] = [47.7833, 67.7667]

/**
 * Координаты сверены с OpenStreetMap и Overture Maps (выпуск 2026-12-16).
 * У пунктов с пометкой «примерно» границы в данных не нашлись: уточните их.
 */
export const DISTRICTS: District[] = [
  { id: 'm6', name: { ru: '6-й микрорайон', kz: '6-шағынаудан' }, center: [47.8085, 67.7205] },
  { id: 'm7', name: { ru: '7-й микрорайон', kz: '7-шағынаудан' }, center: [47.8095, 67.7105] }, // примерно
  { id: 'center', name: { ru: 'Центр', kz: 'Орталық' }, center: [47.7992, 67.7125] },
  { id: 'west', name: { ru: 'Западный', kz: 'Батыс' }, center: [47.7945, 67.679] }, // примерно
  { id: 'station', name: { ru: 'Привокзальный', kz: 'Вокзал маңы' }, center: [47.7778, 67.6965] }, // у станции Жезқазған
  { id: 'market', name: { ru: 'Рынок', kz: 'Базар' }, center: [47.8022, 67.7023] }, // рынок «Шаруа», ул. Сейфуллина
  { id: 'bekbolatsai', name: { ru: 'Бекболатсай', kz: 'Бекболатсай' }, center: [47.804, 67.6776] },
  { id: 'kenesary', name: { ru: 'Кенесары хан', kz: 'Кенесары хан' }, center: [47.8183, 67.6701] },
  { id: 'kabanbay', name: { ru: 'Кабанбай батыр', kz: 'Қабанбай батыр' }, center: [47.7844, 67.664] },
  { id: 'zhezdy', name: { ru: 'Жезды (посёлок)', kz: 'Жезді (кент)' }, center: [48.0673, 67.045] },
  { id: 'other', name: { ru: 'Другой район', kz: 'Басқа аудан' } },
]

export const districtById = (id: string) =>
  DISTRICTS.find((d) => d.id === id) ?? DISTRICTS[DISTRICTS.length - 1]

/** Ближайший район не дальше 2,5 км от точки, иначе «Другой район». */
export function nearestDistrictId(lat: number, lng: number): string {
  let best = { id: 'other', km: 2.5 }
  for (const d of DISTRICTS) {
    if (!d.center) continue
    const dy = (lat - d.center[0]) * 111.2
    const dx = (lng - d.center[1]) * 111.2 * Math.cos((lat * Math.PI) / 180)
    const km = Math.hypot(dx, dy)
    if (km < best.km) best = { id: d.id, km }
  }
  return best.id
}
