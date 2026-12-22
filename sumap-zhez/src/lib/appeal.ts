import { districtById } from '../data/districts'
import { problemById } from '../data/problems'
import type { Lang, Report } from '../types'

export type Recipient = 'akimat' | 'utility'

export interface AppealInput {
  lang: Lang
  districtId: string
  recipient: Recipient
  name: string
  contact: string
  problems: Report[]
}

export const formatDate = (t: number) =>
  new Date(t).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' })

const oneLine = (s: string) => s.replace(/\s+/g, ' ').trim()

export function buildAppeal({ lang, districtId, recipient, name, contact, problems }: AppealInput): string {
  const district = districtById(districtId).name[lang]
  const today = formatDate(Date.now())
  const sorted = [...problems].sort((a, b) => a.createdAt - b.createdAt)
  const from = formatDate(sorted[0].createdAt)
  const to = formatDate(sorted[sorted.length - 1].createdAt)
  const blank = '____________________'

  const list = sorted
    .map((r, i) => {
      const parts = [`${i + 1}. ${formatDate(r.createdAt)}`]
      if (r.address) parts.push(oneLine(r.address))
      let line = `${parts.join(', ')}: ${problemById(r.problem).name[lang].toLowerCase()}.`
      if (r.comment) line += lang === 'ru' ? ` Комментарий: «${oneLine(r.comment)}»` : ` Пікір: «${oneLine(r.comment)}»`
      if (r.confirmations) line += lang === 'ru' ? ` Подтверждений: ${r.confirmations}.` : ` Растағандар саны: ${r.confirmations}.`
      return line
    })
    .join('\n')

  if (lang === 'kz') {
    const head = recipient === 'akimat' ? 'Жезқазған қаласының әкімдігіне' : 'Жезқазған қаласының сумен жабдықтау ұйымына'
    return `${head}

Өтініш беруші: ${name || blank}
Мекенжайы, телефоны: ${contact || blank}

ӨТІНІШ
Сумен жабдықтау сапасы туралы

Құрметті мамандар!

Сіздерден мына аудандағы сумен жабдықтау жағдайына назар аударуды сұраймын: ${district}. Тұрғындар SuMap Zhez халықтық картасында ${from} мен ${to} аралығында келесі мәселелерді белгіледі (барлығы: ${sorted.length}):

${list}

Осыған байланысты сұраймын:
1. Аталған мекенжайлардағы су құбыры желілерінің жай-күйін тексеру.
2. Судың сынамасын алып, зерттеу нәтижелерін хабарлау.
3. Мәселелердің себептерін және оларды жою мерзімін хабарлау.
4. Қызмет тиісті сапада көрсетілмеген кезең үшін төлемді қайта есептеу мүмкіндігін қарау.

Жауапты Қазақстан Республикасының Әкімшілік рәсімдік-процестік кодексінде белгіленген мерзімде жіберуді сұраймын.

Құрметпен,
${name || blank}
Күні: ${today}
Қолы: ${blank}
`
  }

  const head = recipient === 'akimat' ? 'В акимат города Жезказгана' : 'В организацию водоснабжения города Жезказгана'
  return `${head}

Заявитель: ${name || blank}
Адрес, телефон: ${contact || blank}

ОБРАЩЕНИЕ
о качестве водоснабжения

Уважаемые специалисты!

Прошу обратить внимание на состояние водоснабжения в районе: ${district}. С ${from} по ${to} жители отметили на народной карте SuMap Zhez следующие проблемы (всего: ${sorted.length}):

${list}

В связи с этим прошу:
1. Проверить состояние водопроводных сетей по указанным адресам.
2. Отобрать пробы воды и сообщить результаты исследования.
3. Сообщить причины проблем и сроки их устранения.
4. Рассмотреть возможность перерасчёта за период, когда услуга оказывалась ненадлежащим образом.

Ответ прошу направить в срок, установленный Административным процедурно-процессуальным кодексом Республики Казахстан.

С уважением,
${name || blank}
Дата: ${today}
Подпись: ${blank}
`
}
