/* =====================================================================
   UFC Predictor — официальные рейтинги UFC (голосование медиа)
   ---------------------------------------------------------------------
   Снимок ufc.com/rankings (Media Panel), обновление от 8 декабря 2026;
   после UFC 335 рейтинги ещё не обновлялись (проверено 14 дек 2026).
   Сверено со снимком ufcalendar.com/rankings/2026-12-08: дивизионы и P4P совпадают.
   divisions[DIV] = [[место, 'Имя как на ufc.com'], ...], 'C' — чемпион.
   p4p.men / p4p.women = [[место, 'Имя как на ufc.com'], ...] — pound-for-pound.
   Одинаковые места (например, два №1) — официальные «ничьи» в голосовании.
   Имена сопоставляются с ростером автоматически; бойцы, которых нет
   в базе, показываются в рейтинге без ссылки на профиль.
   ===================================================================== */
window.UFC = window.UFC || {};

UFC.OFFICIAL_RANKINGS = {
  source: 'https://www.ufc.com/rankings',
  date: '2026-12-08',
  updated: { ru: 'ufc.com, 8 декабря 2026', en: 'ufc.com, Dec 8, 2026' },
  p4p: {
    men: [[1, 'Islam Makhachev'], [2, 'Alexander Volkanovski'], [3, 'Petr Yan'], [4, 'Justin Gaethje'], [5, 'Ilia Topuria'],
      [6, 'Joshua Van'], [7, 'Sean Strickland'], [8, 'Ciryl Gane'], [9, 'Tom Aspinall'], [10, 'Merab Dvalishvili'],
      [11, 'Alex Pereira'], [12, 'Khamzat Chimaev'], [13, 'Arman Tsarukyan'], [14, 'Alexandre Pantoja'], [15, 'Carlos Ulberg']],
    women: [[1, 'Kayla Harrison'], [2, 'Valentina Shevchenko'], [3, 'Zhang Weili'], [4, 'Natalia Silva'], [5, 'Mackenzie Dern'],
      [6, 'Alexa Grasso'], [7, 'Amanda Nunes'], [8, 'Manon Fiorot'], [9, 'Tatiana Suarez'], [10, 'Jasmine Jasudavicius'],
      [11, 'Erin Blanchfield'], [12, 'Julianna Peña'], [13, 'Rose Namajunas'], [14, 'Denise Gomes'], [15, 'Joselyne Edwards']]
  },
  divisions: {
    FLW: [['C', 'Joshua Van'], [1, 'Alexandre Pantoja'], [1, 'Manel Kape'], [3, 'Brandon Royval'], [4, 'Tatsuro Taira'], [5, 'Kyoji Horiguchi'],
      [6, "Lone'er Kavanagh"], [7, 'Asu Almabayev'], [8, 'Brandon Moreno'], [9, 'Amir Albazi'], [10, 'Ramazan Temirov'], [11, 'Tim Elliott'],
      [12, 'Steve Erceg'], [12, 'Sumudaerji'], [14, 'Charles Johnson'], [15, 'Tagir Ulanbekov']],
    BW: [['C', 'Petr Yan'], [1, 'Merab Dvalishvili'], [2, "Sean O'Malley"], [3, 'Song Yadong'], [4, 'Umar Nurmagomedov'], [5, 'Mario Bautista'],
      [6, 'Cory Sandhagen'], [7, 'Payton Talbott'], [8, 'David Martinez'], [9, 'Aiemann Zahabi'], [10, 'Raul Rosas Jr.'], [11, 'Marlon Vera'],
      [12, 'Marcus McGhee'], [12, 'Deiveson Figueiredo'], [14, 'Raoni Barcelos'], [15, 'Bryce Mitchell']],
    FW: [['C', 'Alexander Volkanovski'], [1, 'Movsar Evloev'], [1, 'Diego Lopes'], [3, 'Lerone Murphy'], [4, 'Jean Silva'], [5, 'Kevin Vallejos'],
      [6, 'Aljamain Sterling'], [7, 'Arnold Allen'], [8, 'Yair Rodriguez'], [9, 'Youssef Zalal'], [10, 'Steve Garcia'], [11, 'Aaron Pico'],
      [12, 'Patricio Pitbull'], [13, 'Pat Sabatini'], [14, 'David Onama'], [15, 'Josh Emmett']],
    LW: [['C', 'Justin Gaethje'], [1, 'Ilia Topuria'], [2, 'Arman Tsarukyan'], [3, 'Charles Oliveira'], [4, 'Max Holloway'], [5, 'Paddy Pimblett'],
      [6, 'Benoît Saint Denis'], [7, 'Quillan Salkilld'], [8, 'Mauricio Ruffy'], [9, 'Salahdine Parnasse'], [10, 'Mateusz Gamrot'], [11, 'Rafael Fiziev'],
      [12, 'Tom Nolan'], [13, 'Renato Moicano'], [14, 'Dan Hooker'], [15, 'Grant Dawson']],
    WW: [['C', 'Islam Makhachev'], [1, 'Ian Machado Garry'], [2, 'Carlos Prates'], [3, 'Michael Morales'], [4, 'Jack Della Maddalena'], [5, 'Gabriel Bonfim'],
      [6, 'Sean Brady'], [7, 'Belal Muhammad'], [8, 'Leon Edwards'], [9, 'Mike Malott'], [10, 'Kamaru Usman'], [11, 'Uroš Medić'],
      [12, 'Yaroslav Amosov'], [13, 'Joaquin Buckley'], [14, 'Kevin Holland'], [15, 'Daniel Rodriguez']],
    MW: [['C', 'Sean Strickland'], [1, 'Khamzat Chimaev'], [2, 'Dricus Du Plessis'], [3, 'Nassourdine Imavov'], [4, 'Brendan Allen'], [5, 'Caio Borralho'],
      [6, 'Joe Pyfer'], [7, 'Gregory Rodrigues'], [8, 'Anthony Hernandez'], [9, 'Christian Leroy Duncan'], [10, 'Roman Kopylov'], [11, 'Ikram Aliskerov'],
      [12, 'Abus Magomedov'], [13, 'Israel Adesanya'], [14, 'Bo Nickal'], [15, 'Shara Magomedov']],
    LHW: [['C', 'Carlos Ulberg'], [1, 'Magomed Ankalaev'], [2, 'Navajo Stirling'], [3, 'Jiří Procházka'], [4, 'Alex Pereira'], [5, 'Khalil Rountree Jr.'],
      [6, 'Dominick Reyes'], [7, 'Paulo Costa'], [8, 'Bogdan Guskov'], [9, 'Azamat Murzakanov'], [10, 'Robert Whittaker'], [11, 'Jan Błachowicz'],
      [12, 'Abdul Rakhman Yakhyaev'], [13, 'Alonzo Menifield'], [14, 'Reinier de Ridder'], [15, 'Nikita Krylov']],
    HW: [['C', 'Ciryl Gane'], [1, 'Tom Aspinall'], [2, 'Alexander Volkov'], [3, 'Sergei Pavlovich'], [4, 'Josh Hokit'], [5, 'Curtis Blaydes'],
      [6, 'Johnny Walker'], [7, 'Rizvan Kuniev'], [8, 'Waldo Cortes Acosta'], [9, 'Vitor Petrino'], [10, 'Serghei Spivac'], [11, 'Ante Delija'],
      [12, 'Valter Walker'], [13, 'Tyrell Fortune'], [14, 'Derrick Lewis'], [15, 'Aleksandar Rakić']],
    WSW: [['C', 'Mackenzie Dern'], [1, 'Zhang Weili'], [2, 'Tatiana Suarez'], [3, 'Denise Gomes'], [4, 'Gillian Robertson'], [5, 'Fatima Kline'],
      [6, 'Yan Xiaonan'], [7, 'Loopy Godinez'], [8, 'Alexia Thainara'], [9, 'Tabatha Ricci'], [10, 'Amanda Lemos'], [11, 'Jéssica Andrade'],
      [12, 'Amanda Ribas'], [13, 'Piera Rodriguez'], [14, 'Angela Hill'], [15, 'Mizuki']],
    WFLW: [['C', 'Natalia Silva'], [1, 'Valentina Shevchenko'], [2, 'Alexa Grasso'], [3, 'Manon Fiorot'], [4, 'Jasmine Jasudavicius'], [5, 'Erin Blanchfield'],
      [6, 'Rose Namajunas'], [7, 'Maycee Barber'], [8, 'Wang Cong'], [9, 'Tracy Cortez'], [10, 'Miranda Maverick'], [11, 'Karine Silva'],
      [12, "Casey O'Neill"], [13, 'Eduarda Moura'], [14, 'Regina Tarin'], [15, 'Gabriella Fernandes']],
    WBW: [['C', 'Kayla Harrison'], [1, 'Amanda Nunes'], [2, 'Julianna Peña'], [2, 'Joselyne Edwards'], [4, 'Ailin Perez'], [5, 'Luana Santos'],
      [6, 'Yana Santos'], [7, 'Bia Mesquita'], [8, 'Raquel Pennington'], [9, 'Jacqueline Cavalcanti'], [10, 'Karol Rosa'], [11, 'Michelle Montague'],
      [12, 'Nora Cornolle'], [13, 'Alice Pereira'], [14, 'Chelsea Chandler'], [15, 'Melissa Croden']]
  }
};

/* Кириллица для бойцов из рейтингов (официальных и META), которых нет в ростере:
   в RU-версии они показываются по-русски (UFC.latinName в config.js) */
UFC.RU_NAMES = {
  'Denise Gomes': 'Дениз Гомес', 'Fatima Kline': 'Фатима Клайн', 'Yan Xiaonan': 'Ян Сяонань', 'Loopy Godinez': 'Лупита Годинес',
  'Alexia Thainara': 'Алексия Тайнара', 'Tabatha Ricci': 'Табата Риччи', 'Amanda Lemos': 'Аманда Лемус', 'Jéssica Andrade': 'Жессика Андради',
  'Amanda Ribas': 'Аманда Рибас', 'Piera Rodriguez': 'Пьера Родригес', 'Angela Hill': 'Анджела Хилл', 'Manon Fiorot': 'Манон Фьоро',
  'Jasmine Jasudavicius': 'Жасмин Ясудавичюс', 'Erin Blanchfield': 'Эрин Бланчфилд', 'Wang Cong': 'Ван Цун', 'Tracy Cortez': 'Трейси Кортес',
  'Miranda Maverick': 'Миранда Маверик', 'Karine Silva': 'Карини Силва', "Casey O'Neill": "Кейси О'Нил", 'Eduarda Moura': 'Эдуарда Моура',
  'Regina Tarin': 'Регина Тарин', 'Gabriella Fernandes': 'Габриэлла Фернандес', 'Julianna Peña': 'Джулианна Пенья', 'Joselyne Edwards': 'Хоселин Эдвардс',
  'Ailin Perez': 'Айлин Перес', 'Luana Santos': 'Луана Сантос', 'Yana Santos': 'Яна Сантос', 'Bia Mesquita': 'Биа Мескита',
  'Raquel Pennington': 'Ракель Пеннингтон', 'Karol Rosa': 'Кароль Роза', 'Macy Chiasson': 'Мэйси Чиассон', 'Nora Cornolle': 'Нора Корноль',
  'Alice Pereira': 'Алиси Перейра', 'Chelsea Chandler': 'Челси Чендлер', 'Iasmin Lucindo': 'Иасмин Лусиндо', 'Talita Alencar': 'Талита Аленкар',
  'Carli Judice': 'Карли Джудис', 'Melissa Croden': 'Мелисса Кроден',
  'Rei Tsuruya': 'Рэй Цуруя', 'Montel Jackson': 'Монтел Джексон', 'Nathaniel Wood': 'Натаниэль Вуд', 'Tofiq Musayev': 'Тофиг Мусаев',
  'Jacobe Smith': 'Джейкоб Смит', 'Muhammad Saidov': 'Мухаммад Саидов', 'Modestas Bukauskas': 'Модестас Букаускас', 'Mario Pinto': 'Марио Пинто',
  'Brando Peričić': 'Брандо Перичич'
};
