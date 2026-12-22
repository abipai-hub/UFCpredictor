import { DISTRICTS } from '../data/districts'
import type { Lang } from '../types'

interface Props {
  lang: Lang
  value: string
  onChange: (id: string) => void
  /** Текст пустого варианта. Без него выбрать «ничего» нельзя. */
  empty?: string
  label: string
  hideLabel?: boolean
  invalid?: boolean
}

export function DistrictSelect({ lang, value, onChange, empty, label, hideLabel, invalid }: Props) {
  return (
    <label className="block">
      <span className={hideLabel ? 'sr-only' : 'mb-1.5 block font-medium'}>{label}</span>
      <select className="field" value={value} aria-invalid={invalid} onChange={(e) => onChange(e.target.value)}>
        {empty && <option value="">{empty}</option>}
        {DISTRICTS.map((d) => (
          <option key={d.id} value={d.id}>{d.name[lang]}</option>
        ))}
      </select>
    </label>
  )
}
