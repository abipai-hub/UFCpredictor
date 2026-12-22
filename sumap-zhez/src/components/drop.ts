import { STATUS_COLOR } from '../data/problems'
import type { Status } from '../types'

const SIGN: Record<Status, string> = {
  bad: '<path d="M16 15.500v6.500M16 26v.2" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
  warn: '<path d="M10.500 21.500c1.800-2.500 3.700-2.500 5.500 0s3.700 2.500 5.500 0" fill="none" stroke="#0B2545" stroke-width="2.800" stroke-linecap="round"/>',
  ok: '<path d="M11 21l3.700 3.700L21.500 18" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
}

/** Перевёрнутая капля: острый конец показывает точку на карте. Знак дублирует цвет. */
export const dropSvg = (status: Status) =>
  `<svg viewBox="0 0 32 42" aria-hidden="true"><g transform="rotate(180 16 21)"><path d="M16 1.500c7 9.500 13.500 15.500 13.500 24a13.500 13.500 0 0 1-27 0c0-8.500 6.500-14.500 13.500-24z" fill="${STATUS_COLOR[status]}" stroke="#fff" stroke-width="2"/></g><g transform="translate(0 -5)">${SIGN[status]}</g></svg>`

/** Тёмная капля: место, которое человек выбирает сам. */
export const spotSvg =
  '<svg viewBox="0 0 32 42" aria-hidden="true"><path transform="rotate(180 16 21)" d="M16 1.500c7 9.500 13.500 15.500 13.500 24a13.500 13.500 0 0 1-27 0c0-8.500 6.500-14.500 13.500-24z" fill="#0B2545" stroke="#fff" stroke-width="2"/><circle cx="16" cy="16" r="5" fill="#3CCFC0"/></svg>'
