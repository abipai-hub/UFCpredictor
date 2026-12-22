import type { Report } from '../types'

const HOUR = 3_600_000

type Seed = Omit<Report, 'id' | 'createdAt' | 'demo'> & { hoursAgo: number }

/** Вымышленные отчёты для показа. Время считается от текущего, чтобы неделя не пустела. */
const SEEDS: Seed[] = [
  { districtId: 'm6', address: 'ул. Есенберлина', lat: 47.8055, lng: 67.7184, problem: 'rust', comment: 'Утром первые десять минут идёт рыжая вода, бельё стирать нельзя.', confirmations: 14, hoursAgo: 5 },
  { districtId: 'm6', address: 'двор у набережной', lat: 47.8091, lng: 67.7212, problem: 'smell', comment: 'Холодная вода пахнет тиной, после отстаивания запах остаётся.', confirmations: 9, hoursAgo: 27 },
  { districtId: 'm7', address: 'ул. Деева', lat: 47.8099, lng: 67.7078, problem: 'pressure', comment: 'На пятом этаже вечером еле течёт, колонка не включается.', confirmations: 6, hoursAgo: 14 },
  { districtId: 'm7', address: 'ул. Анаркулова', lat: 47.8072, lng: 67.7066, problem: 'rust', comment: 'После ремонта на трассе вода жёлто-коричневая.', confirmations: 4, hoursAgo: 76 },
  { districtId: 'center', address: 'пр. Мира, у площади', lat: 47.7985, lng: 67.7132, problem: 'ok', comment: 'Вода прозрачная, напор хороший.', confirmations: 7, hoursAgo: 9 },
  { districtId: 'center', address: 'бул. Гарышкерлер', lat: 47.8003, lng: 67.7046, problem: 'turbid', comment: 'Белёсая вода, осадок в чайнике за два дня.', confirmations: 3, hoursAgo: 52 },
  { districtId: 'west', address: 'ул. Жезды', lat: 47.7962, lng: 67.6809, problem: 'pressure', comment: 'Напор пропадает с семи до девяти вечера.', confirmations: 5, hoursAgo: 33 },
  { districtId: 'station', address: 'ул. Железнодорожная', lat: 47.7773, lng: 67.6953, problem: 'accident', comment: 'Прорыв у колодца, вода течёт по дороге второй день.', confirmations: 18, hoursAgo: 20 },
  { districtId: 'station', address: 'пер. Майлина', lat: 47.7788, lng: 67.6992, problem: 'rust', comment: 'Ржавчина и песок, фильтр забился за неделю.', confirmations: 8, hoursAgo: 98 },
  { districtId: 'market', address: 'ул. Сейфуллина', lat: 47.8024, lng: 67.7021, problem: 'outage', comment: 'Воды нет с утра, объявления не было.', confirmations: 11, hoursAgo: 3 },
  { districtId: 'bekbolatsai', address: 'ул. Муканова', lat: 47.8058, lng: 67.6773, problem: 'turbid', comment: 'Мутная после включения, через полчаса проходит.', confirmations: 2, hoursAgo: 121 },
  { districtId: 'kabanbay', address: 'ул. Ферсмана', lat: 47.7857, lng: 67.6614, problem: 'ok', comment: 'За последнюю неделю проблем не было.', confirmations: 4, hoursAgo: 45 },
]

export const DEMO_REPORTS: Report[] = SEEDS.map(({ hoursAgo, ...seed }, i) => ({
  ...seed,
  id: `demo-${i + 1}`,
  createdAt: Date.now() - hoursAgo * HOUR,
  demo: true,
}))
