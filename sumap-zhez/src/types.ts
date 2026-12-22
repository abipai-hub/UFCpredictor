export type Lang = 'ru' | 'kz'
export type Localized = Record<Lang, string>
export type Tab = 'map' | 'stats' | 'filter'

/** Цвет метки: красный, жёлтый, зелёный. */
export type Status = 'bad' | 'warn' | 'ok'
export type ProblemId = 'rust' | 'smell' | 'pressure' | 'turbid' | 'outage' | 'accident' | 'ok'

export interface Report {
  id: string
  districtId: string
  /** Улица или ориентир, необязательно. */
  address: string
  lat: number
  lng: number
  /** true, если человек не указал точку и метка стоит около центра района. */
  approximate?: boolean
  problem: ProblemId
  comment: string
  /** Уменьшенное превью в виде data URL. */
  photo?: string
  createdAt: number
  confirmations: number
  demo?: boolean
}

export interface Point {
  lat: number
  lng: number
}

export interface Draft {
  districtId: string
  address: string
  problem: ProblemId | ''
  comment: string
  photo?: string
  point?: Point
}
