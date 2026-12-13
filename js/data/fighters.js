/* =====================================================================
   UFC Predictor — база бойцов
   ---------------------------------------------------------------------
   Чтобы добавить бойца, скопируйте любой объект и поменяйте поля:

   id       уникальный slug (латиница, дефисы) — используется в URL
   name/ru  имя латиницей и по-русски (поиск работает по обоим)
   nick     прозвище
   div      id дивизиона из UFC.DIVISIONS
   rank     'C' — чемпион, число — место в рейтинге, 'P' — проспект
   country  трёхбуквенный код страны
   born     год рождения (возраст считается автоматически)
   rec      [победы, поражения, ничьи]
   h/reach  рост и размах в сантиметрах
   stance   Orthodox | Southpaw | Switch
   styles   ключи из UFC.STYLES, первый — основной
   s        статы в формате UFC Stats (за карьеру в UFC)
   r        экспертные рейтинги 0–100 по осям из UFC.AXES
   flags    ключи из UFC.FLAGS — учитываются движком прогноза
   notes    скаутские заметки: [категория из UFC.NOTE_CATS, текст]
   ===================================================================== */
window.UFC = window.UFC || {};

UFC.FIGHTERS = [
  /* ───────────── FLYWEIGHT ───────────── */
  {
    id: 'joshua-van', name: 'Joshua Van', ru: 'Джошуа Ван', nick: 'The Fearless',
    div: 'FLW', rank: 'C', country: 'MMR', born: 2001, rec: [18, 2, 0],
    h: 165, reach: 165, stance: 'Orthodox', styles: ['striker', 'pressure'],
    s: { slpm: 7.0, acc: 52, sapm: 4.5, def: 55, td: 0.6, tdAcc: 40, tdDef: 80, sub: 0.1 },
    r: { str: 86, pow: 76, wre: 62, grap: 64, cardio: 88, chin: 85, iq: 78 },
    flags: ['fast'],
    notes: [
      ['lead', 'Работает первым номером сериями по 4–5 ударов, заканчивает каждую связку хуком в корпус — соперник не успевает вернуть темп.'],
      ['td', 'Защита от тейкдаунов держится на подшаге и рамке в бицепс; если борца прижать у сетки, Ван выкручивается сам, а не ждёт брейка.'],
      ['danger', 'В первые две минуты раскрывается на входе — подбородок поднят, контрудар через джеб проходит.']
    ]
  },
  {
    id: 'alexandre-pantoja', name: 'Alexandre Pantoja', ru: 'Александре Пантожа', nick: 'The Cannibal',
    div: 'FLW', rank: 1, country: 'BRA', born: 1990, rec: [30, 7, 0],
    h: 165, reach: 170, stance: 'Orthodox', styles: ['sub', 'pressure'],
    s: { slpm: 4.3, acc: 47, sapm: 3.6, def: 55, td: 1.7, tdAcc: 37, tdDef: 64, sub: 0.9 },
    r: { str: 76, pow: 70, wre: 74, grap: 92, cardio: 90, chin: 82, iq: 86 },
    flags: ['proven5'],
    notes: [
      ['game', 'Сам провоцирует размены, чтобы соперник пошёл в тейкдаун, и в скрэмбле забирает спину.'],
      ['cardio', 'Пять раундов держит темп: в защитах пояса Ройвала и Эрцега победил решением, Асакуру и Кара-Франса задушил во 2-м и 3-м раунде.'],
      ['stance', 'Против левшей охотно идёт в открытую стойку и бьёт правый кросс по внутренней линии — главный ударный инструмент.']
    ]
  },
  {
    id: 'tatsuro-taira', name: 'Tatsuro Taira', ru: 'Тацуро Тайра', nick: '',
    div: 'FLW', rank: 4, country: 'JPN', born: 2000, rec: [18, 2, 0],
    h: 170, reach: 178, stance: 'Orthodox', styles: ['sub', 'wrestler'],
    s: { slpm: 3.2, acc: 52, sapm: 2.5, def: 58, td: 3.5, tdAcc: 45, tdDef: 75, sub: 1.0 },
    r: { str: 72, pow: 62, wre: 84, grap: 90, cardio: 84, chin: 80, iq: 82 },
    flags: [],
    notes: [
      ['td', 'Цепочки из клинча: подсечка → проход в ноги → спина. Самые длинные руки в топ-5 дивизиона — легко замыкает захват.'],
      ['lead', 'В стойке пассивен, джеб нужен только чтобы измерить дистанцию. Против объёмного ударника проигрывает раунды по очкам, пока не переведёт.'],
      ['game', 'Сабмишены с верха — удушение треугольником руками и арм-трайэнгл; редко отдаёт позицию ради атаки.']
    ]
  },
  {
    id: 'brandon-royval', name: 'Brandon Royval', ru: 'Брэндон Ройвал', nick: 'Raw Dawg',
    div: 'FLW', rank: 3, country: 'USA', born: 1992, rec: [18, 9, 0],
    h: 175, reach: 173, stance: 'Southpaw', styles: ['striker', 'sub'],
    s: { slpm: 5.0, acc: 42, sapm: 5.4, def: 52, td: 0.5, tdAcc: 30, tdDef: 60, sub: 1.2 },
    r: { str: 80, pow: 74, wre: 55, grap: 82, cardio: 86, chin: 74, iq: 70 },
    flags: ['chin'],
    notes: [
      ['stance', 'Постоянно меняет стойку, прыгает с летящим коленом — читать его ритм сложно, но смена стойки часто оставляет его без опорной ноги.'],
      ['danger', 'Пропускает больше, чем наносит (5.4 против 5.0 в минуту): точный боксёр выигрывает у него размены.'],
      ['td', 'Борьбу почти не останавливает, зато с низа опасен гильотиной и кимурой — переводы против него стоят дорого.']
    ]
  },
  {
    id: 'manel-kape', name: 'Manel Kape', ru: 'Манел Капе', nick: 'StarBoy',
    div: 'FLW', rank: 1, country: 'AGO', born: 1993, rec: [23, 7, 0],
    h: 165, reach: 173, stance: 'Southpaw', styles: ['striker', 'counter'],
    s: { slpm: 4.4, acc: 51, sapm: 2.8, def: 63, td: 0.4, tdAcc: 35, tdDef: 78, sub: 0.2 },
    r: { str: 84, pow: 82, wre: 58, grap: 66, cardio: 74, chin: 80, iq: 76 },
    flags: ['slow'],
    notes: [
      ['lead', 'Контрпанчер: отходит по кругу и ловит входящего левым хуком и апперкотом. Если соперник не идёт вперёд — раунд пустой.'],
      ['danger', 'Начинает медленно: первые минуты в основном изучает соперника и бьёт мало.'],
      ['cardio', 'В третьем раунде объём заметно падает — борец с давлением забирает концовки.']
    ]
  },

  /* ───────────── BANTAMWEIGHT ───────────── */
  {
    id: 'petr-yan', name: 'Petr Yan', ru: 'Пётр Ян', nick: 'No Mercy',
    div: 'BW', rank: 'C', country: 'RUS', born: 1993, rec: [21, 5, 0],
    h: 170, reach: 170, stance: 'Switch', styles: ['striker', 'pressure'],
    s: { slpm: 5.1, acc: 54, sapm: 4.0, def: 58, td: 1.5, tdAcc: 43, tdDef: 83, sub: 0.2 },
    r: { str: 90, pow: 80, wre: 78, grap: 78, cardio: 88, chin: 88, iq: 92 },
    flags: ['slow', 'proven5'],
    notes: [
      ['lead', 'Первый раунд отдаёт на чтение: смотрит, как соперник реагирует на финты, и со второго раунда бьёт уже в готовые «окна».'],
      ['stance', 'Против правши уходит в левостороннюю стойку и бьёт левый кросс в печень — классический приём против закрытой стойки.'],
      ['cardio', 'Пятираундовая дистанция ему привычна: оба титульных боя с Двалишвили выиграл решением.']
    ]
  },
  {
    id: 'merab-dvalishvili', name: 'Merab Dvalishvili', ru: 'Мераб Двалишвили', nick: 'The Machine',
    div: 'BW', rank: 1, country: 'GEO', born: 1991, rec: [21, 6, 0],
    h: 168, reach: 173, stance: 'Orthodox', styles: ['wrestler', 'pressure'],
    s: { slpm: 4.5, acc: 43, sapm: 2.9, def: 52, td: 6.0, tdAcc: 37, tdDef: 77, sub: 0.4 },
    r: { str: 70, pow: 52, wre: 98, grap: 82, cardio: 99, chin: 90, iq: 84 },
    flags: ['proven5'],
    notes: [
      ['td', 'В среднем 6 тейкдаунов за 15 минут при точности 37% (ufc.com): берёт количеством попыток, а не точностью.'],
      ['cardio', 'К пятому раунду темп не падает: так выиграл решением у О\'Мэлли (UFC 306) и Умара Нурмагомедова (UFC 311).'],
      ['danger', 'Входит в ноги без подготовки ударами, поэтому встречный апперкот или колено на входе для него опасны.']
    ]
  },
  {
    id: 'umar-nurmagomedov', name: 'Umar Nurmagomedov', ru: 'Умар Нурмагомедов', nick: '',
    div: 'BW', rank: 4, country: 'RUS', born: 1996, rec: [20, 2, 0],
    h: 173, reach: 175, stance: 'Orthodox', styles: ['wrestler', 'counter'],
    s: { slpm: 4.6, acc: 57, sapm: 1.8, def: 70, td: 3.6, tdAcc: 50, tdDef: 90, sub: 0.6 },
    r: { str: 84, pow: 70, wre: 90, grap: 88, cardio: 80, chin: 82, iq: 88 },
    flags: ['fade'],
    notes: [
      ['stance', 'Работает с дальней дистанции: длинный прямой и боковой ногой в корпус, наказывает соперника за шаг вперёд.'],
      ['td', 'Совмещает удар и проход: двойка → проход в одну ногу. Защита от ТД 90% — перевести его почти невозможно.'],
      ['cardio', 'В бою с Мерабом (UFC 311) к концу снизил объём и отдал 4-й и 5-й раунды.']
    ]
  },
  {
    id: 'sean-omalley', name: "Sean O'Malley", ru: "Шон О'Мэлли", nick: 'Suga',
    div: 'BW', rank: 2, country: 'USA', born: 1994, rec: [20, 3, 0],
    h: 180, reach: 183, stance: 'Switch', styles: ['striker', 'counter'],
    s: { slpm: 6.6, acc: 60, sapm: 3.6, def: 61, td: 0.2, tdAcc: 30, tdDef: 64, sub: 0.2 },
    r: { str: 90, pow: 84, wre: 48, grap: 60, cardio: 78, chin: 78, iq: 82 },
    flags: [],
    notes: [
      ['lead', 'Контрпанчер на дальней дистанции: правый прямой на шаг соперника, бьёт без замаха.'],
      ['td', 'Мерабу проиграл дважды, решением на UFC 306 и удушением в 3-м раунде на UFC 316. Прижатый к сетке, почти не бьёт.'],
      ['stance', 'Смена стойки нужна ему для угла, а не для обороны — в левосторонней стойке открывает печень для правого бокового ногой.']
    ]
  },
  {
    id: 'cory-sandhagen', name: 'Cory Sandhagen', ru: 'Кори Сэндхаген', nick: 'The Sandman',
    div: 'BW', rank: 6, country: 'USA', born: 1992, rec: [18, 7, 0],
    h: 180, reach: 178, stance: 'Switch', styles: ['striker'],
    s: { slpm: 5.5, acc: 43, sapm: 3.6, def: 58, td: 0.8, tdAcc: 37, tdDef: 70, sub: 0.4 },
    r: { str: 86, pow: 76, wre: 66, grap: 68, cardio: 86, chin: 80, iq: 84 },
    flags: [],
    notes: [
      ['stance', 'Часто меняет стойку, добавляет вертушки и колено в прыжке. На открытой дистанции с ним неудобно.'],
      ['td', 'Проигрывает борцам, которые сокращают дистанцию: Умар Нурмагомедов и Двалишвили забирали у него раунды у сетки.'],
      ['cardio', 'Держит темп все пять раундов, но в позднем бою чаще перебивает, чем финиширует.']
    ]
  },

  /* ───────────── FEATHERWEIGHT ───────────── */
  {
    id: 'alexander-volkanovski', name: 'Alexander Volkanovski', ru: 'Александр Волкановски', nick: 'The Great',
    div: 'FW', rank: 'C', country: 'AUS', born: 1988, rec: [29, 4, 0],
    h: 168, reach: 180, stance: 'Orthodox', styles: ['striker', 'pressure'],
    s: { slpm: 6.2, acc: 56, sapm: 3.6, def: 58, td: 1.6, tdAcc: 37, tdDef: 70, sub: 0.1 },
    r: { str: 90, pow: 74, wre: 82, grap: 78, cardio: 92, chin: 74, iq: 96 },
    flags: ['proven5', 'chin'],
    notes: [
      ['game', 'Строит бой на финтах и ритме: показывает удар, смотрит реакцию и к третьему раунду бьёт туда, куда соперник уже закрывается неправильно.'],
      ['danger', 'Два нокаута подряд, от Махачева (2023) и Топурии (2024): ударник с мощью может закончить бой рано.'],
      ['td', 'Борьба используется точечно: тейкдаун в конце раунда, чтобы забрать его на картах судей.']
    ]
  },
  {
    id: 'diego-lopes', name: 'Diego Lopes', ru: 'Диего Лопес', nick: '',
    div: 'FW', rank: 1, country: 'BRA', born: 1994, rec: [29, 8, 0],
    h: 180, reach: 183, stance: 'Orthodox', styles: ['striker', 'sub'],
    s: { slpm: 4.1, acc: 55, sapm: 3.6, def: 52, td: 0.7, tdAcc: 30, tdDef: 60, sub: 1.4 },
    r: { str: 84, pow: 84, wre: 60, grap: 86, cardio: 82, chin: 84, iq: 74 },
    flags: ['fast'],
    notes: [
      ['danger', 'Вертушки, локти с разворота, атакующий партер с низа — финиширует из любой позиции, особенно в первом раунде.'],
      ['td', 'Защита от тейкдаунов средняя, но на спине он не ждёт: сразу ищет треугольник и рычаг на руку.'],
      ['game', 'Дисциплинированный техничный ударник (как Волкановски) переигрывает его по очкам — Лопес теряет терпение и форсирует.']
    ]
  },
  {
    id: 'movsar-evloev', name: 'Movsar Evloev', ru: 'Мовсар Евлоев', nick: '',
    div: 'FW', rank: 1, country: 'RUS', born: 1994, rec: [20, 1, 0],
    h: 170, reach: 183, stance: 'Orthodox', styles: ['wrestler', 'pressure'],
    s: { slpm: 4.2, acc: 49, sapm: 2.8, def: 61, td: 4.6, tdAcc: 42, tdDef: 75, sub: 0.2 },
    r: { str: 74, pow: 58, wre: 92, grap: 84, cardio: 90, chin: 84, iq: 86 },
    flags: [],
    notes: [
      ['td', 'Перевод из клинча у сетки — его основной путь. Контроль сверху без суеты: пробивает, держит, не даёт встать.'],
      ['lead', 'В стойке не панчер — джеб и лоу-кики, только чтобы зайти в клинч. Досрочных побед в UFC почти нет.'],
      ['cardio', 'Большинство побед в UFC — решения; к третьему раунду темп не падает.']
    ]
  },
  {
    id: 'max-holloway', name: 'Max Holloway', ru: 'Макс Холлоуэй', nick: 'Blessed',
    div: 'LW', rank: 4, country: 'USA', born: 1991, rec: [27, 9, 0],
    h: 180, reach: 175, stance: 'Orthodox', styles: ['striker', 'pressure'],
    s: { slpm: 7.2, acc: 48, sapm: 4.8, def: 59, td: 0.2, tdAcc: 50, tdDef: 84, sub: 0.3 },
    r: { str: 92, pow: 72, wre: 60, grap: 70, cardio: 97, chin: 88, iq: 90 },
    flags: ['proven5'],
    notes: [
      ['lead', '7.2 значимых удара в минуту (ufc.com): джеб в голову и корпус, давление без пауз.'],
      ['cardio', 'К концу боя не замедляется: в поздних раундах выбрасывает не меньше, чем в первом.'],
      ['danger', 'Нокаут от Топурии — первый в карьере; против взрывного панчера стоит в кармане дольше, чем нужно.']
    ]
  },
  {
    id: 'jean-silva', name: 'Jean Silva', ru: 'Жан Силва', nick: 'Lord',
    div: 'FW', rank: 4, country: 'BRA', born: 1996, rec: [18, 3, 0],
    h: 170, reach: 175, stance: 'Orthodox', styles: ['striker', 'pressure'],
    s: { slpm: 6.3, acc: 59, sapm: 4.0, def: 55, td: 0.5, tdAcc: 40, tdDef: 70, sub: 0.4 },
    r: { str: 82, pow: 86, wre: 56, grap: 66, cardio: 78, chin: 82, iq: 66 },
    flags: ['fast'],
    notes: [
      ['danger', 'Идёт вперёд с опущенными руками и бьёт тяжёлыми кроссами — нокаутирует, но и подставляется.'],
      ['game', 'Разносторонний опытный соперник (бой с Лопесом) переигрывает его на контратаках и в партере.'],
      ['td', 'Защита от ТД держится на агрессии: если его останавливают, не всегда знает план «Б» снизу.']
    ]
  },

  /* ───────────── LIGHTWEIGHT ───────────── */
  {
    id: 'ilia-topuria', name: 'Ilia Topuria', ru: 'Илия Топурия', nick: 'El Matador',
    div: 'LW', rank: 1, country: 'GEO', born: 1997, rec: [17, 1, 0],
    h: 170, reach: 175, stance: 'Orthodox', styles: ['striker', 'counter'],
    s: { slpm: 4.6, acc: 46, sapm: 3.1, def: 66, td: 1.9, tdAcc: 64, tdDef: 92, sub: 0.8 },
    r: { str: 94, pow: 96, wre: 78, grap: 86, cardio: 84, chin: 90, iq: 92 },
    flags: ['fast'],
    notes: [
      ['lead', 'Отходит на полшага назад и ловит входящего левым хуком за ухо — нокаутировал так Волкановски, Холлоуэя и Оливейру.'],
      ['td', 'Сам почти не переводит, но защита 92% и чёрный пояс по БЖЖ — для борца нет «безопасного» партера.'],
      ['cardio', 'Пятый раунд проходил только один раз; в длинном бою с борцом это единственная непроверенная переменная.']
    ]
  },
  {
    id: 'arman-tsarukyan', name: 'Arman Tsarukyan', ru: 'Арман Царукян', nick: 'Ahalkalakets',
    div: 'LW', rank: 2, country: 'ARM', born: 1996, rec: [24, 3, 0],
    h: 170, reach: 183, stance: 'Orthodox', styles: ['wrestler', 'pressure'],
    s: { slpm: 3.9, acc: 49, sapm: 1.6, def: 63, td: 3.4, tdAcc: 43, tdDef: 75, sub: 0.3 },
    r: { str: 82, pow: 76, wre: 92, grap: 86, cardio: 88, chin: 86, iq: 86 },
    flags: [],
    notes: [
      ['td', 'Переводы на скорости: проход в обе ноги с середины клетки, а не у сетки. Наверху сразу встаёт и бьёт.'],
      ['lead', 'Пропускает 1.6 значимых в минуту (ufc.com): против объёмного ударника выигрывает защитой, а не разменом.'],
      ['game', 'С Махачевым в 2019 году проиграл решением в равном трёхраундовом бою.']
    ]
  },
  {
    id: 'charles-oliveira', name: 'Charles Oliveira', ru: 'Чарльз Оливейра', nick: 'Do Bronx',
    div: 'LW', rank: 3, country: 'BRA', born: 1989, rec: [37, 12, 0],
    h: 178, reach: 188, stance: 'Orthodox', styles: ['sub', 'striker'],
    s: { slpm: 3.4, acc: 53, sapm: 3.2, def: 51, td: 2.3, tdAcc: 40, tdDef: 56, sub: 2.5 },
    r: { str: 82, pow: 80, wre: 70, grap: 98, cardio: 82, chin: 72, iq: 86 },
    flags: ['slow', 'chin'],
    notes: [
      ['danger', 'Рекордсмен UFC по сабмишенам: удушение сзади, гильотина, треугольник — любая ошибка соперника в партере заканчивает бой.'],
      ['game', 'Ранний нокдаун его не останавливает: Чендлер потряс его в 1-м раунде, а во 2-м Оливейра выиграл техническим нокаутом.'],
      ['td', 'Защита от ТД 56%, но переводить его рискованно: с низа он ищет сабмишен.']
    ]
  },
  {
    id: 'justin-gaethje', name: 'Justin Gaethje', ru: 'Джастин Гейджи', nick: 'The Highlight',
    div: 'LW', rank: 'C', country: 'USA', born: 1988, rec: [28, 5, 0],
    h: 180, reach: 178, stance: 'Orthodox', styles: ['striker', 'pressure'],
    s: { slpm: 7.3, acc: 60, sapm: 7.4, def: 54, td: 0.1, tdAcc: 0, tdDef: 75, sub: 0 },
    r: { str: 88, pow: 90, wre: 70, grap: 62, cardio: 84, chin: 72, iq: 78 },
    flags: ['chin'],
    notes: [
      ['lead', 'Лоукик под переднюю ногу — с первой минуты. К третьему раунду соперник стоит на одной ноге и не может бить.'],
      ['danger', 'Пропускает 7.4 значимых в минуту (ufc.com): точный панчер может перехватить его на входе.'],
      ['td', 'Борец по базе (NCAA), но борьбу использует только чтобы встать. Защита держится на расстоянии и лоукиках.']
    ]
  },
  {
    id: 'paddy-pimblett', name: 'Paddy Pimblett', ru: 'Пэдди Пимблетт', nick: 'The Baddy',
    div: 'LW', rank: 5, country: 'GBR', born: 1995, rec: [24, 4, 0],
    h: 178, reach: 185, stance: 'Orthodox', styles: ['sub', 'pressure'],
    s: { slpm: 4.8, acc: 47, sapm: 4.7, def: 47, td: 2.1, tdAcc: 42, tdDef: 47, sub: 1.6 },
    r: { str: 74, pow: 70, wre: 70, grap: 86, cardio: 86, chin: 84, iq: 72 },
    flags: [],
    notes: [
      ['danger', 'Защита в стойке — 47%, руки опущены. Против точного ударника топ-5 это серьёзная дыра.'],
      ['game', 'Сильнее всего в скрэмблах: забирает спину на выходе соперника из тейкдауна, удушение сзади — его основной финиш.'],
      ['cardio', 'Хорошо держит темп и подбородок — проигрывает раунды, но не «разваливается».']
    ]
  },
  {
    id: 'mauricio-ruffy', name: 'Mauricio Ruffy', ru: 'Маурисио Руффи', nick: '',
    div: 'LW', rank: 8, country: 'BRA', born: 1996, rec: [14, 3, 0],
    h: 180, reach: 190, stance: 'Orthodox', styles: ['striker'],
    s: { slpm: 4.8, acc: 59, sapm: 1.9, def: 62, td: 0.5, tdAcc: 50, tdDef: 80, sub: 0.3 },
    r: { str: 88, pow: 88, wre: 58, grap: 62, cardio: 74, chin: 78, iq: 74 },
    flags: ['u5'],
    notes: [
      ['lead', 'Расслабленная стойка, игра ног в стиле каратэ и вертушки с места — финиширует без раскачки.'],
      ['td', 'Первый бой с борцом из топ-5 проиграл: Царукян закончил его локтями в 1-м раунде (UFC 331).'],
      ['cardio', 'Ни разу не выходил на пятый раунд; в длинном бою с прессингом будет проверка.']
    ]
  },

  /* ───────────── WELTERWEIGHT ───────────── */
  {
    id: 'islam-makhachev', name: 'Islam Makhachev', ru: 'Ислам Махачев', nick: '',
    div: 'WW', rank: 'C', country: 'RUS', born: 1991, rec: [29, 1, 0],
    h: 178, reach: 179, stance: 'Southpaw', styles: ['wrestler', 'sub'],
    s: { slpm: 2.6, acc: 60, sapm: 1.4, def: 61, td: 3.1, tdAcc: 60, tdDef: 90, sub: 1.0 },
    r: { str: 84, pow: 76, wre: 96, grap: 98, cardio: 90, chin: 88, iq: 96 },
    flags: ['proven5'],
    notes: [
      ['stance', 'Левша: держит переднюю ногу снаружи и бьёт левый прямой в корпус и голову. Против правшей это открывает и удар ногой в печень.'],
      ['td', 'Переводы из клинча, подсечки, контроль запястья — 60% точности. Через тейкдаун переходит в треугольник руками.'],
      ['cardio', 'В 4–5 раундах давление не снижается; близким по очкам был только первый бой с Волкановски (2023).']
    ]
  },
  {
    id: 'jack-della-maddalena', name: 'Jack Della Maddalena', ru: 'Джек Делла Маддалена', nick: '',
    div: 'WW', rank: 4, country: 'AUS', born: 1996, rec: [18, 4, 0],
    h: 180, reach: 185, stance: 'Switch', styles: ['striker', 'pressure'],
    s: { slpm: 6.1, acc: 51, sapm: 4.1, def: 57, td: 0.2, tdAcc: 50, tdDef: 66, sub: 0.2 },
    r: { str: 90, pow: 82, wre: 58, grap: 72, cardio: 86, chin: 84, iq: 82 },
    flags: ['proven5'],
    notes: [
      ['lead', 'Бокс на сериях в 4–5 ударов с акцентом на корпус; в концовках раундов взрывается.'],
      ['td', 'Защита от ТД 66%: Махачев переводил его в каждом раунде и забрал пояс (UFC 322).'],
      ['cardio', 'Выиграл пояс в пятираундовом бою и выдерживает темп — но давление в партере его заметно замедляет.']
    ]
  },
  {
    id: 'belal-muhammad', name: 'Belal Muhammad', ru: 'Белал Мухаммад', nick: 'Remember the Name',
    div: 'WW', rank: 7, country: 'USA', born: 1988, rec: [24, 6, 0],
    h: 180, reach: 183, stance: 'Orthodox', styles: ['wrestler', 'pressure'],
    s: { slpm: 4.5, acc: 43, sapm: 3.5, def: 59, td: 2.1, tdAcc: 32, tdDef: 93, sub: 0.2 },
    r: { str: 74, pow: 58, wre: 86, grap: 78, cardio: 96, chin: 86, iq: 86 },
    flags: ['proven5'],
    notes: [
      ['td', 'Переводы у сетки цепочками: точность 32% (ufc.com), но соперник всё время отбивается.'],
      ['cardio', 'Пятый раунд выигрывает за счёт давления — «пересидеть» его в долгом бою не получится.'],
      ['danger', 'Мощи мало: большинство побед в UFC — решения.']
    ]
  },
  {
    id: 'shavkat-rakhmonov', name: 'Shavkat Rakhmonov', ru: 'Шавкат Рахмонов', nick: 'Nomad',
    div: 'WW', rank: 'NR', country: 'KAZ', born: 1994, rec: [19, 0, 0],
    h: 185, reach: 196, stance: 'Orthodox', styles: ['sub', 'striker'],
    s: { slpm: 4.4, acc: 61, sapm: 2.0, def: 60, td: 1.9, tdAcc: 43, tdDef: 100, sub: 2.1 },
    r: { str: 84, pow: 84, wre: 80, grap: 92, cardio: 80, chin: 86, iq: 86 },
    flags: ['layoff'],
    notes: [
      ['game', 'До боя с Гэрри (решение, UFC 310) все победы в UFC закончил досрочно. Часто ловит гильотину на проходе соперника.'],
      ['stance', 'Размах 196 см: фронт-кик и прямой не дают подойти.'],
      ['cardio', 'Долгий простой после травмы — ржавчина в первом раунде реальна.']
    ]
  },
  {
    id: 'ian-machado-garry', name: 'Ian Machado Garry', ru: 'Иэн Мачадо Гэрри', nick: 'The Future',
    div: 'WW', rank: 1, country: 'IRL', born: 1997, rec: [18, 2, 0], // ufc.com/athlete, 6 дек 2026 (после победы над Амосовым)
    h: 191, reach: 188, stance: 'Orthodox', styles: ['striker', 'counter'],
    s: { slpm: 5.3, acc: 53, sapm: 3.2, def: 60, td: 1.4, tdAcc: 45, tdDef: 74, sub: 0.1 },
    r: { str: 86, pow: 72, wre: 72, grap: 72, cardio: 88, chin: 80, iq: 84 },
    flags: [],
    notes: [
      ['lead', 'Длинная дистанция, лоукик и прямой правой — работает как классический каратист, не даёт войти.'],
      ['td', 'Против Рахмонова пять раундов защищался и вставал; борец, который держит у сетки, для него по-прежнему опасен.'],
      ['stance', 'Против левшей тяготеет к открытой стойке, где его правый прямой проходит через центр.']
    ]
  },
  {
    id: 'michael-morales', name: 'Michael Morales', ru: 'Майкл Моралес', nick: '',
    div: 'WW', rank: 3, country: 'ECU', born: 1999, rec: [19, 0, 0],
    h: 183, reach: 201, stance: 'Orthodox', styles: ['striker', 'counter'],
    s: { slpm: 4.8, acc: 52, sapm: 2.3, def: 64, td: 0.6, tdAcc: 50, tdDef: 86, sub: 0.2 },
    r: { str: 86, pow: 86, wre: 66, grap: 70, cardio: 78, chin: 82, iq: 78 },
    flags: ['u5'],
    notes: [
      ['lead', 'Хладнокровный контрпанчер с правым кроссом; финиширует сериями у сетки, как только соперник поплыл.'],
      ['td', 'Защита от ТД 86%: Брэди не смог его перевести, и Моралес остановил его в 1-м раунде.'],
      ['cardio', 'В 4–5 раундах ещё не был — для титульного боя это неизвестная переменная.']
    ]
  },

  /* ───────────── MIDDLEWEIGHT ───────────── */
  {
    id: 'khamzat-chimaev', name: 'Khamzat Chimaev', ru: 'Хамзат Чимаев', nick: 'Borz',
    div: 'MW', rank: 1, country: 'UAE', born: 1994, rec: [15, 1, 0],
    h: 188, reach: 191, stance: 'Orthodox', styles: ['wrestler', 'sub'],
    s: { slpm: 6.0, acc: 58, sapm: 2.0, def: 57, td: 4.8, tdAcc: 54, tdDef: 100, sub: 1.9 },
    r: { str: 80, pow: 84, wre: 98, grap: 96, cardio: 80, chin: 86, iq: 82 },
    flags: ['fast', 'fade'],
    notes: [
      ['td', 'Двойной проход с первой секунды, верх без отдыха — в бою с Дю Плесси держал верх почти весь бой.'],
      ['cardio', 'После боёв с Бернсом и Усманом были вопросы к 3-му раунду; против Дю Плесси сохранил темп, но всё ещё сбрасывает объём в конце.'],
      ['danger', 'Если тейкдауны не проходят в первых раундах, остаётся ударником без разнообразия.']
    ]
  },
  {
    id: 'dricus-du-plessis', name: 'Dricus Du Plessis', ru: 'Дрикус Дю Плесси', nick: 'Stillknocks',
    div: 'MW', rank: 2, country: 'ZAF', born: 1994, rec: [24, 3, 0],
    h: 185, reach: 193, stance: 'Switch', styles: ['pressure', 'striker'],
    s: { slpm: 6.5, acc: 51, sapm: 4.6, def: 50, td: 2.6, tdAcc: 46, tdDef: 58, sub: 1.0 },
    r: { str: 82, pow: 80, wre: 80, grap: 82, cardio: 92, chin: 90, iq: 82 },
    flags: ['proven5'],
    notes: [
      ['lead', 'Нестандартная техника: бьёт из неудобных углов, меняет стойку посреди серии, финтит корпусом.'],
      ['td', 'Защита от ТД всего 58% — против борца уровня Чимаева это стало решающим фактором.'],
      ['cardio', 'Поздние раунды — его время: Адесанью задушил в 4-м, оба боя со Стриклендом выиграл решением за пять раундов.']
    ]
  },
  {
    id: 'nassourdine-imavov', name: 'Nassourdine Imavov', ru: 'Нассурдин Имавов', nick: 'The Sniper',
    div: 'MW', rank: 3, country: 'FRA', born: 1995, rec: [17, 4, 0],
    h: 191, reach: 192, stance: 'Orthodox', styles: ['striker', 'counter'],
    s: { slpm: 4.6, acc: 54, sapm: 3.4, def: 57, td: 0.9, tdAcc: 45, tdDef: 72, sub: 0.3 },
    r: { str: 86, pow: 80, wre: 72, grap: 70, cardio: 82, chin: 84, iq: 84 },
    flags: [],
    notes: [
      ['lead', 'Точный правый прямой и смена ритма; лучше всего работает на шаг назад, когда соперник выпрыгивает.'],
      ['stance', 'Иногда переходит в левостороннюю стойку для бокового ногой в корпус — открывает угол против правшей.'],
      ['td', 'Защита от ТД 72%: сильный борец может удержать его у сетки.']
    ]
  },
  {
    id: 'sean-strickland', name: 'Sean Strickland', ru: 'Шон Стрикленд', nick: 'Tarzan',
    div: 'MW', rank: 'C', country: 'USA', born: 1991, rec: [31, 7, 0],
    h: 185, reach: 193, stance: 'Orthodox', styles: ['striker', 'pressure'],
    s: { slpm: 5.8, acc: 41, sapm: 4.4, def: 61, td: 1.0, tdAcc: 46, tdDef: 84, sub: 0.3 },
    r: { str: 82, pow: 64, wre: 70, grap: 72, cardio: 94, chin: 90, iq: 82 },
    flags: ['proven5'],
    notes: [
      ['lead', 'Стойка «филли-шелл» и джеб, джеб, джеб — 5 раундов. Не нокаутирует, но размывает соперника объёмом.'],
      ['danger', 'Мощь удара невысокая — против подбородка Дю Плесси или Чимаева работает только по очкам.'],
      ['cardio', 'Пять раундов держит темп: титульные бои с Адесаньей и оба с Дю Плесси прошли всю дистанцию.']
    ]
  },
  {
    id: 'caio-borralho', name: 'Caio Borralho', ru: 'Кайо Борральо', nick: 'The Natural',
    div: 'MW', rank: 5, country: 'BRA', born: 1993, rec: [19, 2, 0],
    h: 187, reach: 187, stance: 'Southpaw', styles: ['wrestler', 'counter'],
    s: { slpm: 3.8, acc: 58, sapm: 2.0, def: 60, td: 2.2, tdAcc: 50, tdDef: 85, sub: 0.4 },
    r: { str: 80, pow: 74, wre: 84, grap: 86, cardio: 82, chin: 84, iq: 86 },
    flags: [],
    notes: [
      ['stance', 'Левша с терпеливой контратакой — ждёт, пока правша шагнёт, и бьёт левый прямой по внутренней линии.'],
      ['td', 'Переводы в ответ на атаку: соперник бросается — Борральо приседает в проход.'],
      ['game', 'Пропускает 2.0 значимых в минуту (ufc.com): мало рискует и контролирует позицию.']
    ]
  },
  {
    id: 'paulo-costa', name: 'Paulo Costa', ru: 'Пауло Коста', nick: 'Borrachinha',
    div: 'LHW', rank: 7, country: 'BRA', born: 1991, rec: [16, 4, 0],
    h: 185, reach: 183, stance: 'Orthodox', styles: ['striker', 'pressure'],
    s: { slpm: 6.6, acc: 57, sapm: 6.5, def: 50, td: 0, tdAcc: 0, tdDef: 80, sub: 0 },
    r: { str: 82, pow: 86, wre: 56, grap: 60, cardio: 70, chin: 88, iq: 66 },
    flags: ['swp', 'fade'],
    notes: [
      ['stance', 'Стоит фронтально и почти не меняет стойку: против левши его передняя нога оказывается внутри, и левый кросс в печень проходит раз за разом. Против левшей ему нужен шаг правой ногой наружу — делает это редко.'],
      ['lead', 'Прёт вперёд и бьёт мощные боковые в корпус; первым номером работает всегда, но защищается мало (50%).'],
      ['cardio', 'В 3-м раунде скорость падает заметно — если соперник пережил первые 10 минут, бой поворачивается.']
    ]
  },

  /* ───────────── LIGHT HEAVYWEIGHT ───────────── */
  {
    id: 'alex-pereira', name: 'Alex Pereira', ru: 'Алекс Перейра', nick: 'Poatan',
    div: 'LHW', rank: 4, country: 'BRA', born: 1987, rec: [14, 4, 0],
    h: 193, reach: 200, stance: 'Orthodox', styles: ['striker', 'counter'],
    s: { slpm: 5.1, acc: 62, sapm: 3.6, def: 52, td: 0.2, tdAcc: 50, tdDef: 70, sub: 0 },
    r: { str: 94, pow: 99, wre: 58, grap: 60, cardio: 78, chin: 84, iq: 84 },
    flags: ['fast'],
    notes: [
      ['lead', 'Главный контрудар — левый хук на шаг назад. В реванше с Анкалаевым сам пошёл вперёд и закончил бой в 1-м раунде.'],
      ['danger', 'Лоукик под переднюю ногу и колено в клинче — всё, что он выбрасывает, может закончить бой.'],
      ['td', 'Защита от ТД 70%: опасен борец, который удержит его у сетки.']
    ]
  },
  {
    id: 'magomed-ankalaev', name: 'Magomed Ankalaev', ru: 'Магомед Анкалаев', nick: '',
    div: 'LHW', rank: 1, country: 'RUS', born: 1992, rec: [22, 2, 1],
    h: 191, reach: 191, stance: 'Orthodox', styles: ['striker', 'wrestler'],
    s: { slpm: 3.8, acc: 54, sapm: 2.4, def: 58, td: 1.4, tdAcc: 30, tdDef: 86, sub: 0.1 },
    r: { str: 84, pow: 82, wre: 84, grap: 78, cardio: 80, chin: 82, iq: 84 },
    flags: [],
    notes: [
      ['td', 'Сильный клинч у сетки — именно так выиграл первый бой у Перейры: отбирал у него дистанцию и угол.'],
      ['stance', 'Переходит в левостороннюю стойку для бокового ногой в корпус — смена угла неудобна правшам.'],
      ['danger', 'Медленный старт в разведке — в реванше Перейра наказал его за пассивность в первую минуту.']
    ]
  },
  {
    id: 'jiri-prochazka', name: 'Jiri Prochazka', ru: 'Иржи Прохазка', nick: 'BJP',
    div: 'LHW', rank: 3, country: 'CZE', born: 1992, rec: [32, 7, 1],
    h: 191, reach: 203, stance: 'Orthodox', styles: ['striker', 'pressure'],
    s: { slpm: 5.8, acc: 55, sapm: 5.6, def: 45, td: 0.4, tdAcc: 40, tdDef: 68, sub: 0.6 },
    r: { str: 88, pow: 92, wre: 60, grap: 72, cardio: 80, chin: 76, iq: 70 },
    flags: ['chin'],
    notes: [
      ['danger', 'Руки опущены, голова в линии атаки — защита 45%. Каждый бой похож на перестрелку.'],
      ['lead', 'Нестандартный ритм и удары из неудобных позиций; размах 203 см позволяет бить с дальней дистанции.'],
      ['game', 'В партере опаснее, чем кажется — задушил Тейшейру в пятом раунде.']
    ]
  },
  {
    id: 'carlos-ulberg', name: 'Carlos Ulberg', ru: 'Карлос Ульберг', nick: 'Black Jag',
    div: 'LHW', rank: 'C', country: 'NZL', born: 1990, rec: [15, 1, 0],
    h: 193, reach: 196, stance: 'Orthodox', styles: ['striker'],
    s: { slpm: 5.6, acc: 58, sapm: 2.8, def: 56, td: 0.3, tdAcc: 50, tdDef: 85, sub: 0 },
    r: { str: 86, pow: 86, wre: 56, grap: 58, cardio: 76, chin: 78, iq: 80 },
    flags: ['u5'],
    notes: [
      ['lead', 'Кикбоксёр из City Kickboxing: прямой правой по центру и боковой ногой в корпус. После поражения в дебюте в UFC (2021) не проигрывал.'],
      ['td', 'Защита от ТД 85% держится на дистанции и вставаниях.'],
      ['cardio', 'Ещё не проверен в 4–5 раундах против топ-соперника.']
    ]
  },
  {
    id: 'dominick-reyes', name: 'Dominick Reyes', ru: 'Доминик Рейес', nick: 'The Devastator',
    div: 'LHW', rank: 6, country: 'USA', born: 1989, rec: [17, 5, 0],
    h: 193, reach: 197, stance: 'Southpaw', styles: ['striker'],
    s: { slpm: 4.6, acc: 49, sapm: 3.6, def: 50, td: 0.3, tdAcc: 40, tdDef: 80, sub: 0 },
    r: { str: 84, pow: 86, wre: 56, grap: 62, cardio: 76, chin: 70, iq: 76 },
    flags: ['chin'],
    notes: [
      ['stance', 'Левша с боковым ногой в корпус и левым прямым — против правшей с закрытой стойкой бьёт печень без подготовки.'],
      ['danger', 'Три нокаута подряд в 2020–2022 — подбородок всё ещё под вопросом.'],
      ['lead', 'После возвращения стал работать как контрпанчер — ждёт атаку и ловит на встречном.']
    ]
  },

  /* ───────────── HEAVYWEIGHT ───────────── */
  {
    id: 'tom-aspinall', name: 'Tom Aspinall', ru: 'Том Аспиналл', nick: '',
    div: 'HW', rank: 1, country: 'GBR', born: 1993, rec: [15, 3, 0],
    h: 196, reach: 198, stance: 'Orthodox', styles: ['striker', 'sub'],
    s: { slpm: 7.7, acc: 66, sapm: 2.2, def: 60, td: 3.5, tdAcc: 80, tdDef: 100, sub: 1.3 },
    r: { str: 92, pow: 92, wre: 82, grap: 90, cardio: 74, chin: 80, iq: 88 },
    flags: ['fast', 'u5'],
    notes: [
      ['lead', 'Скорость полусреднего в теле тяжа: двойка с шагом вперёд — большинство боёв закончил в первом раунде.'],
      ['cardio', 'Пять раундов в UFC ни разу не проходил: как он выглядит в 4–5 раундах, неизвестно.'],
      ['td', 'Чёрный пояс по БЖЖ и борьба на уровне топ-10 — переводы против него не работают как план «Б».']
    ]
  },
  {
    id: 'ciryl-gane', name: 'Ciryl Gane', ru: 'Сирил Ган', nick: 'Bon Gamin',
    div: 'HW', rank: 'C', country: 'FRA', born: 1990, rec: [15, 2, 0],
    h: 193, reach: 206, stance: 'Orthodox', styles: ['striker', 'counter'],
    s: { slpm: 5.4, acc: 59, sapm: 2.4, def: 63, td: 0.6, tdAcc: 33, tdDef: 46, sub: 0.4 },
    r: { str: 88, pow: 76, wre: 56, grap: 66, cardio: 88, chin: 78, iq: 80 },
    flags: [],
    notes: [
      ['lead', 'Работа ног как у средневеса и размах 206 см — джеб, удар ногой в колено, уход. Очень тяжело поймать.'],
      ['td', 'Защита от ТД 46% — Нганну и Джонс переводили его без проблем. Борьба — его слабое место.'],
      ['cardio', 'Отлично двигается 5 раундов, но при давлении сжимается и перестаёт бить.']
    ]
  },
  {
    id: 'alexander-volkov', name: 'Alexander Volkov', ru: 'Александр Волков', nick: 'Drago',
    div: 'HW', rank: 2, country: 'RUS', born: 1988, rec: [41, 11, 0],
    h: 201, reach: 203, stance: 'Orthodox', styles: ['striker'],
    s: { slpm: 5.0, acc: 57, sapm: 2.6, def: 61, td: 0.2, tdAcc: 50, tdDef: 74, sub: 0.1 },
    r: { str: 86, pow: 82, wre: 52, grap: 58, cardio: 82, chin: 76, iq: 80 },
    flags: [],
    notes: [
      ['lead', 'Дисциплинированный ударник: джеб, удар ногой в корпус, дистанция. Рост 201 см использует полностью.'],
      ['td', 'Сильный борец его перегружает (Блейдс, 2020), а против ударника он выигрывает очки дистанцией.'],
      ['danger', 'На входе взрывного панчера пропускает: Льюис нокаутировал его в 2018 году.']
    ]
  },
  {
    id: 'curtis-blaydes', name: 'Curtis Blaydes', ru: 'Кёртис Блейдс', nick: 'Razor',
    div: 'HW', rank: 5, country: 'USA', born: 1991, rec: [20, 6, 0],
    h: 193, reach: 203, stance: 'Orthodox', styles: ['wrestler', 'pressure'],
    s: { slpm: 3.6, acc: 52, sapm: 2.0, def: 57, td: 5.5, tdAcc: 50, tdDef: 33, sub: 0 },
    r: { str: 74, pow: 82, wre: 94, grap: 74, cardio: 78, chin: 64, iq: 78 },
    flags: ['chin'],
    notes: [
      ['td', 'Рекордсмен дивизиона по тейкдаунам — проход в ноги с середины клетки и граунд-энд-паунд.'],
      ['danger', 'Нокаутом проигрывал Нганну, Льюису, Павловичу и Аспиналлу: против панчера рискует при каждом входе.'],
      ['lead', 'Ударка стала лучше, но работает она только как подготовка к проходу.']
    ]
  },
  {
    id: 'sergei-pavlovich', name: 'Sergei Pavlovich', ru: 'Сергей Павлович', nick: '',
    div: 'HW', rank: 3, country: 'RUS', born: 1992, rec: [21, 4, 0],
    h: 191, reach: 213, stance: 'Southpaw', styles: ['striker', 'pressure'],
    s: { slpm: 4.9, acc: 54, sapm: 2.0, def: 58, td: 0, tdAcc: 0, tdDef: 80, sub: 0 },
    r: { str: 82, pow: 96, wre: 50, grap: 52, cardio: 66, chin: 80, iq: 70 },
    flags: ['fast', 'fade'],
    notes: [
      ['lead', 'Размах 213 см и тяжелейший правый — серия из шести нокаутов в первом раунде.'],
      ['cardio', 'После 5–6 минут скорость падает заметно; если соперник пережил первый раунд, шансы выравниваются.'],
      ['td', 'Сам не переводит, но защиту от ТД держит за счёт массы и рамок — борец должен потратить силы.']
    ]
  },

  /* ═════════════ РАСШИРЕНИЕ РОСТЕРА ═════════════ */
  {
    id: 'brandon-moreno', name: 'Brandon Moreno', ru: 'Брэндон Морено', nick: 'The Assassin Baby',
    div: 'FLW', rank: 8, country: 'MEX', born: 1993, rec: [25, 10, 2],
    h: 170, reach: 178, stance: 'Orthodox', styles: ['striker', 'sub'],
    s: { slpm: 4.3, acc: 44, sapm: 3.6, def: 60, td: 1.5, tdAcc: 42, tdDef: 66, sub: 0.6 },
    r: { str: 82, pow: 72, wre: 74, grap: 84, cardio: 88, chin: 82, iq: 86 },
    flags: ['proven5'],
    notes: [
      ['lead', 'Боксёрские серии с уходом под углом и джеб в корпус — разносторонний, но без нокаутирующего удара.'],
      ['td', 'Сам переводит в концовках раундов, а из партера снизу опасен гильотиной.'],
      ['cardio', 'Четыре титульных боя с Фигейреду — пять раундов на высоком темпе для него норма.']
    ]
  },
  {
    id: 'kai-kara-france', name: 'Kai Kara-France', ru: 'Кай Кара-Франс', nick: "Don't Blink",
    div: 'FLW', rank: 'NR', country: 'NZL', born: 1993, rec: [25, 12, 0],
    h: 163, reach: 175, stance: 'Orthodox', styles: ['striker', 'counter'],
    s: { slpm: 4.5, acc: 41, sapm: 3.9, def: 61, td: 0.3, tdAcc: 40, tdDef: 77, sub: 0.1 },
    r: { str: 82, pow: 84, wre: 58, grap: 64, cardio: 80, chin: 78, iq: 78 },
    flags: [],
    notes: [
      ['lead', 'Контрпанчер из City Kickboxing: правый кросс на шаг соперника.'],
      ['td', 'Защита от ТД 77%, но у сетки против цепкого борца проигрывает позицию.'],
      ['danger', 'Против Пантожи (UFC 317) отдал спину в скрэмбле и проиграл удушением в 3-м раунде.']
    ]
  },
  {
    id: 'mario-bautista', name: 'Mario Bautista', ru: 'Марио Баутиста', nick: '',
    div: 'BW', rank: 5, country: 'USA', born: 1993, rec: [18, 3, 0],
    h: 175, reach: 175, stance: 'Switch', styles: ['striker', 'sub'],
    s: { slpm: 5.6, acc: 47, sapm: 3.9, def: 56, td: 1.7, tdAcc: 41, tdDef: 77, sub: 0.6 },
    r: { str: 80, pow: 72, wre: 74, grap: 80, cardio: 86, chin: 82, iq: 78 },
    flags: [],
    notes: [
      ['lead', 'Объём и смена уровней: удар в корпус → проход, давление без пауз.'],
      ['td', 'Сильный скрэмблер, ловит удушения на выходе соперника из тейкдауна.'],
      ['game', 'Против Умара Нурмагомедова не нашёл дистанцию и проиграл решением.']
    ]
  },
  {
    id: 'song-yadong', name: 'Song Yadong', ru: 'Сун Ядун', nick: 'Kung Fu Kid',
    div: 'BW', rank: 3, country: 'CHN', born: 1997, rec: [24, 9, 1],
    h: 173, reach: 171, stance: 'Orthodox', styles: ['striker', 'counter'],
    s: { slpm: 4.9, acc: 44, sapm: 4.4, def: 58, td: 0.5, tdAcc: 40, tdDef: 72, sub: 0.2 },
    r: { str: 84, pow: 84, wre: 62, grap: 64, cardio: 80, chin: 84, iq: 78 },
    flags: [],
    notes: [
      ['lead', 'Взрывные контратаки правой, ощутимая мощь для легчайшего веса.'],
      ['td', 'Защищается от переводов, но не наказывает борца — бой у сетки забирает очки.'],
      ['danger', 'Склонен к перестрелкам: пропускает почти столько же, сколько наносит.']
    ]
  },
  {
    id: 'lerone-murphy', name: 'Lerone Murphy', ru: 'Лерон Мёрфи', nick: 'The Miracle',
    div: 'FW', rank: 3, country: 'GBR', born: 1991, rec: [17, 1, 1],
    h: 175, reach: 185, stance: 'Orthodox', styles: ['striker', 'counter'],
    s: { slpm: 3.6, acc: 56, sapm: 2.3, def: 65, td: 1.4, tdAcc: 45, tdDef: 80, sub: 0.2 },
    r: { str: 84, pow: 82, wre: 72, grap: 72, cardio: 84, chin: 84, iq: 84 },
    flags: [],
    notes: [
      ['lead', 'Терпеливый контрпанчер: дистанция, лоукики и локоть с разворота — им и нокаутировал Пико.'],
      ['td', 'Защита 80% и вставания без паники; сам переводит, чтобы забрать раунд.'],
      ['game', 'Рекорд 17-1-1 (ufc.com): за карьеру проиграл один раз.']
    ]
  },
  {
    id: 'aljamain-sterling', name: 'Aljamain Sterling', ru: 'Альджамейн Стерлинг', nick: 'Funk Master',
    div: 'FW', rank: 6, country: 'USA', born: 1989, rec: [26, 6, 0],
    h: 170, reach: 180, stance: 'Orthodox', styles: ['wrestler', 'sub'],
    s: { slpm: 4.6, acc: 52, sapm: 2.5, def: 58, td: 2.2, tdAcc: 32, tdDef: 50, sub: 0.6 },
    r: { str: 74, pow: 58, wre: 86, grap: 92, cardio: 88, chin: 82, iq: 88 },
    flags: ['proven5'],
    notes: [
      ['td', 'Забирает спину из клинча и подолгу держит боди-трайэнгл.'],
      ['lead', 'В стойке — только подготовка: удары ногами с дальней дистанции и смена уровней.'],
      ['danger', 'Мощи нет: против крепкого борца (Евлоев) не смог ни финишировать, ни перевести.']
    ]
  },
  {
    id: 'mateusz-gamrot', name: 'Mateusz Gamrot', ru: 'Матеуш Гамрот', nick: 'Gamer',
    div: 'LW', rank: 10, country: 'POL', born: 1990, rec: [26, 5, 0],
    h: 178, reach: 178, stance: 'Southpaw', styles: ['wrestler', 'pressure'],
    s: { slpm: 3.7, acc: 41, sapm: 3.0, def: 61, td: 4.9, tdAcc: 38, tdDef: 87, sub: 0.4 },
    r: { str: 74, pow: 70, wre: 92, grap: 80, cardio: 94, chin: 82, iq: 82 },
    flags: [],
    notes: [
      ['td', 'Переводы цепочками без пауз: 4.9 тейкдауна за 15 минут (ufc.com).'],
      ['cardio', 'К третьему раунду темп не падает.'],
      ['danger', 'Решением проигрывал Царукяну и Дариушу (оба боя — 2022).']
    ]
  },
  {
    id: 'renato-moicano', name: 'Renato Moicano', ru: 'Ренато Мойкано', nick: 'Money',
    div: 'LW', rank: 13, country: 'BRA', born: 1989, rec: [21, 8, 1],
    h: 180, reach: 183, stance: 'Orthodox', styles: ['sub', 'striker'],
    s: { slpm: 4.3, acc: 52, sapm: 3.6, def: 54, td: 1.8, tdAcc: 38, tdDef: 60, sub: 0.6 },
    r: { str: 78, pow: 70, wre: 70, grap: 86, cardio: 76, chin: 78, iq: 80 },
    flags: ['fade'],
    notes: [
      ['lead', 'Длинный джеб и лоукик, работает первым номером на средней дистанции.'],
      ['td', 'Ищет спину и удушение сзади, но защита от тейкдаунов средняя — борец его контролирует.'],
      ['cardio', 'В концовке боя скорость заметно падает — третий раунд обычно отдаёт.']
    ]
  },
  {
    id: 'carlos-prates', name: 'Carlos Prates', ru: 'Карлос Пратес', nick: 'The Nightmare',
    div: 'WW', rank: 2, country: 'BRA', born: 1993, rec: [24, 7, 0],
    h: 185, reach: 198, stance: 'Switch', styles: ['striker', 'pressure'],
    s: { slpm: 5.0, acc: 54, sapm: 3.4, def: 55, td: 0, tdAcc: 0, tdDef: 64, sub: 0 },
    r: { str: 88, pow: 92, wre: 56, grap: 60, cardio: 80, chin: 80, iq: 76 },
    flags: ['fast'],
    notes: [
      ['stance', 'Меняет стойку и бьёт колено и прямой из обеих — угол атаки не прочитать.'],
      ['danger', 'Финиширует почти все бои: колено в клинче и левый кросс на отходе.'],
      ['td', 'Защита 64% — Гэрри переиграл его тейкдаунами и контролем.']
    ]
  },
  {
    id: 'leon-edwards', name: 'Leon Edwards', ru: 'Леон Эдвардс', nick: 'Rocky',
    div: 'WW', rank: 8, country: 'GBR', born: 1991, rec: [22, 6, 0],
    h: 183, reach: 188, stance: 'Southpaw', styles: ['striker', 'counter'],
    s: { slpm: 2.6, acc: 53, sapm: 2.5, def: 55, td: 1.2, tdAcc: 35, tdDef: 63, sub: 0.3 },
    r: { str: 84, pow: 76, wre: 74, grap: 76, cardio: 84, chin: 76, iq: 86 },
    flags: ['chin'],
    notes: [
      ['stance', 'Левша с высоким ударом ногой — так нокаутировал Усмана. Против правшей держит внешнюю позицию.'],
      ['td', 'Мухаммад перевёл и контролировал его 25 минут — защита от ТД стала проблемой.'],
      ['danger', 'Два поражения подряд, второе нокаутом от Пратеса — уверенности в разменах меньше.']
    ]
  },
  {
    id: 'robert-whittaker', name: 'Robert Whittaker', ru: 'Роберт Уиттакер', nick: 'The Reaper',
    div: 'LHW', rank: 10, country: 'AUS', born: 1990, rec: [28, 9, 0],
    h: 183, reach: 187, stance: 'Orthodox', styles: ['striker', 'counter'],
    s: { slpm: 4.6, acc: 41, sapm: 3.2, def: 60, td: 0.8, tdAcc: 37, tdDef: 82, sub: 0 },
    r: { str: 86, pow: 76, wre: 74, grap: 70, cardio: 86, chin: 80, iq: 88 },
    flags: [],
    notes: [
      ['lead', 'Атакует блицем «вход-выход»: правый кросс и удар ногой.'],
      ['td', 'Защита от ТД 82%, но Чимаев взял его в клинче и закончил бой скручиванием лица в 1-м раунде (UFC 308).'],
      ['danger', 'Досрочно проигрывал Дю Плесси (2023) и Чимаеву (2024).']
    ]
  },
  {
    id: 'reinier-de-ridder', name: 'Reinier de Ridder', ru: 'Райнир де Риддер', nick: 'The Dutch Knight',
    div: 'LHW', rank: 14, country: 'NLD', born: 1990, rec: [22, 4, 0],
    h: 193, reach: 198, stance: 'Southpaw', styles: ['sub', 'wrestler'],
    s: { slpm: 3.0, acc: 50, sapm: 2.9, def: 52, td: 2.8, tdAcc: 36, tdDef: 70, sub: 1.5 },
    r: { str: 70, pow: 66, wre: 84, grap: 94, cardio: 84, chin: 80, iq: 84 },
    flags: [],
    notes: [
      ['td', 'Клинч у сетки → подсечка → спина. 1.5 попытки сабмишена за 15 минут (ufc.com).'],
      ['lead', 'Неуклюжий в стойке, но длинный фронт-кик и колено держат дистанцию.'],
      ['game', 'Победы над Холландом и Никалом пришли из клинча — опасен для тех, кто сам идёт на сближение.']
    ]
  },
  {
    id: 'khalil-rountree', name: 'Khalil Rountree Jr.', ru: 'Халил Раунтри', nick: 'The War Horse',
    div: 'LHW', rank: 5, country: 'USA', born: 1990, rec: [15, 7, 0],
    h: 185, reach: 194, stance: 'Southpaw', styles: ['striker'],
    s: { slpm: 4.0, acc: 45, sapm: 3.4, def: 55, td: 0, tdAcc: 0, tdDef: 63, sub: 0 },
    r: { str: 84, pow: 92, wre: 54, grap: 60, cardio: 78, chin: 82, iq: 74 },
    flags: [],
    notes: [
      ['stance', 'Левша-тайбоксёр: лоукик под переднюю ногу правши и левый прямой — главные инструменты.'],
      ['danger', 'Бьёт тяжело: с Перейрой (UFC 307) продержался три раунда и проиграл техническим нокаутом в 4-м.'],
      ['td', 'Борьба — минимальная, защита держится на подвижности.']
    ]
  },
  {
    id: 'jamahal-hill', name: 'Jamahal Hill', ru: 'Джамал Хилл', nick: 'Sweet Dreams',
    div: 'LHW', rank: 'NR', country: 'USA', born: 1991, rec: [12, 4, 0],
    h: 193, reach: 201, stance: 'Southpaw', styles: ['striker'],
    s: { slpm: 6.8, acc: 54, sapm: 4.8, def: 50, td: 0, tdAcc: 0, tdDef: 72, sub: 0 },
    r: { str: 84, pow: 86, wre: 54, grap: 58, cardio: 74, chin: 70, iq: 70 },
    flags: ['chin'],
    notes: [
      ['stance', 'Левша с длинным прямым: 6.8 значимых удара в минуту (ufc.com).'],
      ['danger', 'После травмы ахилла досрочно проиграл Перейре (2024) и Раунтри (2025).'],
      ['td', 'Защита от ТД 72% держится на рамках и размахе.']
    ]
  },
  {
    id: 'jailton-almeida', name: 'Jailton Almeida', ru: 'Жаилтон Алмейда', nick: 'Malhadinho',
    div: 'HW', rank: 'NR', country: 'BRA', born: 1991, rec: [22, 5, 0],
    h: 191, reach: 201, stance: 'Orthodox', styles: ['wrestler', 'sub'],
    s: { slpm: 2.3, acc: 54, sapm: 1.5, def: 58, td: 5.6, tdAcc: 43, tdDef: 60, sub: 2.1 },
    r: { str: 64, pow: 66, wre: 92, grap: 94, cardio: 80, chin: 76, iq: 78 },
    flags: [],
    notes: [
      ['td', '5.6 тейкдауна за 15 минут (ufc.com) и быстрый переход в маунт.'],
      ['danger', 'В стойке ограничен: если перевод не проходит, становится мишенью для панчера.'],
      ['game', 'Удушение сзади и треугольник руками — главный путь к победе.']
    ]
  }
];
