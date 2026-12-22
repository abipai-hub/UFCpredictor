import type { Localized, ProblemId, Status } from '../types'

export const PROBLEMS: { id: ProblemId; status: Status; name: Localized }[] = [
  { id: 'rust', status: 'bad', name: { ru: 'Ржавая вода', kz: 'Тот басқан су' } },
  { id: 'smell', status: 'bad', name: { ru: 'Неприятный запах', kz: 'Жағымсыз иіс' } },
  { id: 'turbid', status: 'warn', name: { ru: 'Мутная вода', kz: 'Лай су' } },
  { id: 'pressure', status: 'warn', name: { ru: 'Слабый напор', kz: 'Су қысымы әлсіз' } },
  { id: 'outage', status: 'bad', name: { ru: 'Отключение', kz: 'Су жоқ' } },
  { id: 'accident', status: 'bad', name: { ru: 'Авария на трубе', kz: 'Құбырдағы апат' } },
  { id: 'ok', status: 'ok', name: { ru: 'Всё в норме', kz: 'Бәрі қалыпты' } },
]

export const problemById = (id: ProblemId) => PROBLEMS.find((p) => p.id === id)!
export const statusOf = (id: ProblemId): Status => problemById(id).status

export const STATUS_COLOR: Record<Status, string> = {
  bad: '#E5533D',
  warn: '#E9A820',
  ok: '#0FA596',
}
