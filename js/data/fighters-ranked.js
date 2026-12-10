/* =====================================================================
   UFC Predictor — рейтинговые контендеры (топ-15 ufc.com, 24.11.2026)
   ---------------------------------------------------------------------
   Компактная таблица: статы взяты с официальных страниц ufc.com/athlete
   (декабрь 2026). Экспертные рейтинги r, стили, флаги и заметки
   ВЫЧИСЛЯЮТСЯ из этих статов функцией build() ниже — поправьте вручную,
   если хотите авторскую оценку (можно перенести бойца в fighters.js).

   Колонки строки:
   id, name, ru, nick, div, rank, country, age, 'W-L-D', heightIn, reachIn, stance,
   slpm, acc%, sapm, def%, td/15, tdAcc%, tdDef%, sub/15, KO-побед, SUB-побед, DEC-побед
   null в tdAcc/tdDef — ufc.com не показывает значение.
   Стойка на ufc.com не публикуется — указана редакционно, сверяйте.
   ===================================================================== */
window.UFC = window.UFC || {};

(function () {
  const ROWS = [
    /* ── FLYWEIGHT ── */
    ['kyoji-horiguchi', 'Kyoji Horiguchi', 'Кёдзи Хоригути', 'Karate Kid', 'FLW', 5, 'JPN', 36, '37-6-0', 64, 63, 'Orthodox', 3.41, 47, 1.94, 64, 1.61, 35, 55, 0.27, 15, 6, 16],
    ['loneer-kavanagh', "Lone'er Kavanagh", 'Лонер Кавана', '', 'FLW', 6, 'GBR', 27, '11-2-0', 66, 67, 'Orthodox', 4.18, 51, 3.95, 54, 1.06, null, 83, 0.35, 5, 1, 5],
    ['asu-almabayev', 'Asu Almabayev', 'Асу Алмабаев', 'Zulfikar', 'FLW', 7, 'KAZ', 32, '24-4-0', 64, 65, 'Orthodox', 2.06, 50, 1.83, 54, 5.03, null, 40, 1.26, 3, 11, 10],
    ['amir-albazi', 'Amir Albazi', 'Амир Альбази', 'The Prince', 'FLW', 9, 'IRQ', 33, '18-3-0', 65, 68, 'Orthodox', 2.41, 35, 3.51, 60, 1.94, null, 38, 0.52, 5, 10, 3],
    ['ramazan-temirov', 'Ramazan Temirov', 'Рамазан Темиров', 'Temurlan', 'FLW', 10, 'UZB', 29, '20-4-0', 64, 63, 'Orthodox', 4.62, 42, 3.90, 60, 0.56, null, 100, 0.0, 12, 1, 7],
    ['tim-elliott', 'Tim Elliott', 'Тим Эллиотт', '', 'FLW', 11, 'USA', 39, '23-14-1', 67, 66, 'Orthodox', 3.55, 42, 3.05, 56, 3.69, 23, 59, 1.0, 3, 8, 12],
    ['steve-erceg', 'Steve Erceg', 'Стив Эрцег', 'Astroboy', 'FLW', 12, 'AUS', 31, '14-5-0', 68, 68, 'Orthodox', 4.56, 47, 4.14, 56, 1.09, null, 67, 0.36, 2, 6, 6],
    ['sumudaerji', 'Sumudaerji', 'Сумудаэрцзи', 'The Tibetan Eagle', 'FLW', 12, 'CHN', 30, '20-7-0', 68, 72, 'Southpaw', 4.21, 51, 2.10, 64, 0.68, null, 70, 0.45, 13, 1, 6],
    ['charles-johnson', 'Charles Johnson', 'Чарльз Джонсон', 'InnerG', 'FLW', 14, 'USA', 35, '20-9-0', 69, 70, 'Orthodox', 4.60, 50, 3.93, 56, 0.44, null, 67, 0.44, 8, 4, 8],
    ['tagir-ulanbekov', 'Tagir Ulanbekov', 'Тагир Уланбеков', '', 'FLW', 15, 'RUS', 35, '17-3-0', 67, 70, 'Orthodox', 3.01, 48, 3.44, 51, 2.73, 24, 63, 1.52, 1, 7, 9],

    /* ── BANTAMWEIGHT ── */
    ['payton-talbott', 'Payton Talbott', 'Пэйтон Тэлботт', '', 'BW', 7, 'USA', 28, '12-1-0', 70, 70.5, 'Orthodox', 6.75, 57, 3.38, 46, 0.76, null, 78, 0.19, 8, 1, 3],
    ['david-martinez', 'David Martinez', 'Давид Мартинес', '', 'BW', 8, 'MEX', 28, '15-1-0', 65, 67.5, 'Orthodox', 4.50, 45, 2.65, 71, 0.70, null, 100, 0.0, 10, 0, 5],
    ['aiemann-zahabi', 'Aiemann Zahabi', 'Айеманн Захаби', 'Icemann', 'BW', 9, 'CAN', 38, '14-3-0', 68, 68.5, 'Orthodox', 4.47, 48, 4.11, 68, 0.12, null, 84, 0.0, 6, 2, 6],
    ['raul-rosas-jr', 'Raul Rosas Jr.', 'Рауль Росас-младший', 'El Niño Problema', 'BW', 10, 'USA', 22, '13-1-0', 69, 67, 'Orthodox', 2.12, 44, 2.17, 48, 5.02, null, 54, 0.70, 3, 6, 4],
    ['marlon-vera', 'Marlon Vera', 'Марлон Вера', 'Chito', 'BW', 11, 'ECU', 33, '24-12-1', 68, 70.5, 'Switch', 4.24, 48, 5.39, 50, 0.57, null, 72, 0.74, 9, 10, 5],
    ['marcus-mcghee', 'Marcus McGhee', 'Маркус Макги', 'The Maniac', 'BW', 12, 'USA', 36, '12-2-0', 68, 69, 'Orthodox', 5.54, 44, 3.57, 57, 0.22, null, 82, 0.22, 9, 1, 2],
    ['deiveson-figueiredo', 'Deiveson Figueiredo', 'Дейвисон Фигейреду', 'Deus da Guerra', 'BW', 12, 'BRA', 38, '25-8-1', 65, 68, 'Orthodox', 2.56, 54, 3.50, 49, 1.60, null, 57, 1.17, 9, 9, 7],
    ['raoni-barcelos', 'Raoni Barcelos', 'Раони Барселос', '', 'BW', 14, 'BRA', 39, '22-6-0', 67.5, 67, 'Orthodox', 4.77, 52, 4.34, 60, 2.88, null, 86, 0.96, 8, 3, 11],
    ['bryce-mitchell', 'Bryce Mitchell', 'Брайс Митчелл', 'Thug Nasty', 'BW', 15, 'USA', 32, '19-4-0', 70, 70, 'Southpaw', 2.19, 59, 1.51, 59, 3.12, null, 38, 1.27, 1, 10, 8],

    /* ── FEATHERWEIGHT ── */
    ['kevin-vallejos', 'Kevin Vallejos', 'Кевин Вальехос', 'El Chino', 'FW', 5, 'ARG', 24, '19-1-0', 67, 68, 'Orthodox', 5.22, 47, 3.85, 59, 0.50, null, 88, 0.0, 13, 2, 4],
    ['arnold-allen', 'Arnold Allen', 'Арнольд Аллен', 'Almighty', 'FW', 7, 'GBR', 32, '21-4-0', 68, 70, 'Southpaw', 3.52, 44, 3.15, 60, 1.24, 27, 73, 0.28, 7, 4, 10],
    ['yair-rodriguez', 'Yair Rodriguez', 'Яир Родригес', 'El Pantera', 'FW', 8, 'MEX', 34, '21-5-0', 71, 71, 'Switch', 4.65, 47, 3.78, 53, 0.71, 24, 59, 0.64, 8, 5, 8],
    ['youssef-zalal', 'Youssef Zalal', 'Юссеф Залаль', 'The Moroccan Devil', 'FW', 9, 'MAR', 30, '18-6-1', 70, 72, 'Orthodox', 2.78, 51, 1.79, 65, 1.84, null, 56, 1.29, 4, 10, 4],
    ['steve-garcia', 'Steve Garcia', 'Стив Гарсия', 'Mean Machine', 'FW', 10, 'USA', 34, '19-6-0', 72, 75, 'Orthodox', 5.46, 49, 2.22, 60, 0.77, 40, 89, 0.39, 15, 0, 4],
    ['aaron-pico', 'Aaron Pico', 'Аарон Пико', '', 'FW', 11, 'USA', 30, '15-5-0', 68, 70.5, 'Orthodox', 6.08, 54, 3.01, 45, 6.89, null, null, 0.0, 10, 2, 3],
    ['patricio-pitbull', 'Patricio Pitbull', 'Патрисио Питбуль', 'Pitbull', 'FW', 12, 'BRA', 39, '38-9-0', 66, 67, 'Orthodox', 3.06, 46, 4.66, 56, 1.21, null, 74, 0.46, 13, 12, 13],
    ['pat-sabatini', 'Pat Sabatini', 'Пэт Сабатини', '', 'FW', 13, 'USA', 36, '22-5-0', 68, 70, 'Orthodox', 1.69, 55, 1.16, 54, 4.27, null, 50, 1.28, 2, 12, 8],
    ['david-onama', 'David Onama', 'Дэвид Онама', '', 'FW', 14, 'UGA', 32, '14-3-0', 71, 74, 'Orthodox', 5.07, 50, 4.89, 52, 1.05, null, 53, 0.45, 7, 4, 3],
    ['josh-emmett', 'Josh Emmett', 'Джош Эмметт', '', 'FW', 15, 'USA', 41, '19-7-0', 66.5, 70, 'Orthodox', 3.67, 36, 4.52, 60, 1.07, 22, 44, 0.07, 7, 2, 10],

    /* ── LIGHTWEIGHT ── */
    ['benoit-saint-denis', 'Benoît Saint Denis', 'Бенуа Сен-Дени', 'God of War', 'LW', 6, 'FRA', 30, '17-4-0', 71, 73, 'Southpaw', 5.58, 58, 4.09, 42, 4.15, null, 72, 1.73, 6, 11, 0],
    ['quillan-salkilld', 'Quillan Salkilld', 'Куиллан Салкилд', '', 'LW', 7, 'AUS', 26, '13-1-0', 72, 75, 'Orthodox', 4.73, 57, 2.79, 46, 6.86, null, 81, 1.03, 5, 5, 3],
    ['salahdine-parnasse', 'Salahdine Parnasse', 'Салахдин Парнасс', 'Lion of Atlas', 'LW', 9, 'FRA', 28, '24-2-0', 70, 71.5, 'Orthodox', 4.65, 71, 5.42, 55, 0.0, null, null, 0.0, 9, 7, 8],
    ['rafael-fiziev', 'Rafael Fiziev', 'Рафаэль Физиев', 'Ataman', 'LW', 11, 'KGZ', 33, '14-5-0', 68, 71.5, 'Switch', 4.71, 53, 4.81, 50, 1.0, null, 90, 0.0, 9, 1, 4],
    ['tom-nolan', 'Tom Nolan', 'Том Нолан', 'Big Train', 'LW', 12, 'AUS', 26, '12-1-0', 74, 73, 'Orthodox', 5.04, 50, 3.23, 48, 1.12, null, 53, 1.12, 6, 1, 5],
    ['dan-hooker', 'Dan Hooker', 'Дэн Хукер', 'The Hangman', 'LW', 14, 'NZL', 36, '25-15-0', 72, 75, 'Switch', 5.11, 49, 4.92, 50, 0.63, null, 78, 0.52, 11, 7, 7],
    ['grant-dawson', 'Grant Dawson', 'Грант Доусон', 'KGD', 'LW', 15, 'USA', 32, '25-3-1', 70, 72, 'Orthodox', 3.39, 51, 2.31, 44, 3.69, null, 64, 1.34, 5, 14, 6],

    /* ── WELTERWEIGHT ── */
    ['gabriel-bonfim', 'Gabriel Bonfim', 'Габриэл Бонфим', 'Marretinha', 'WW', 5, 'BRA', 29, '20-1-0', 73, 72.5, 'Orthodox', 4.76, 47, 3.61, 65, 2.57, null, 79, 1.03, 4, 13, 3],
    ['sean-brady', 'Sean Brady', 'Шон Брэди', '', 'WW', 6, 'USA', 34, '19-2-0', 70, 72, 'Orthodox', 4.08, 53, 2.77, 60, 3.58, null, 87, 0.82, 3, 6, 10],
    ['mike-malott', 'Mike Malott', 'Майк Мэлотт', 'Proper', 'WW', 9, 'USA', 35, '15-2-1', 73, 73, 'Southpaw', 4.09, 50, 2.99, 58, 1.51, null, 57, 0.60, 7, 6, 2],
    ['kamaru-usman', 'Kamaru Usman', 'Камару Усман', 'Nigerian Nightmare', 'WW', 10, 'NGA', 39, '21-5-0', 72, 76, 'Orthodox', 4.13, 51, 2.86, 55, 2.60, null, 90, 0.08, 9, 1, 11],
    ['uros-medic', 'Uroš Medić', 'Урош Медич', 'The Doctor', 'WW', 11, 'SRB', 33, '14-3-1', 73, 71, 'Southpaw', 4.90, 61, 3.44, 55, 0.25, null, 63, 0.0, 12, 2, 0],
    ['yaroslav-amosov', 'Yaroslav Amosov', 'Ярослав Амосов', '', 'WW', 12, 'UKR', 33, '30-2-0', 72, 75, 'Orthodox', 2.65, 53, 1.38, 61, 11.11, null, null, 3.17, 9, 13, 8],
    ['joaquin-buckley', 'Joaquin Buckley', 'Хоакин Бакли', 'New Mansa', 'WW', 13, 'USA', 32, '21-9-0', 70, 76, 'Orthodox', 3.55, 36, 3.16, 58, 1.37, null, 70, 0.07, 15, 0, 6],
    ['kevin-holland', 'Kevin Holland', 'Кевин Холланд', 'Trailblazer', 'WW', 14, 'USA', 34, '29-15-1', 75, 81, 'Orthodox', 4.21, 50, 3.17, 50, 0.84, null, 58, 0.66, 14, 9, 6],
    ['daniel-rodriguez', 'Daniel Rodriguez', 'Дэниел Родригес', 'D-Rod', 'WW', 15, 'USA', 39, '20-6-0', 73, 74, 'Southpaw', 7.19, 49, 5.44, 57, 0.51, null, 64, 0.08, 9, 4, 7],

    /* ── MIDDLEWEIGHT ── */
    ['brendan-allen', 'Brendan Allen', 'Брендан Аллен', 'All In', 'MW', 4, 'USA', 30, '28-7-0', 74, 75, 'Orthodox', 3.61, 52, 3.86, 47, 1.63, null, 58, 1.08, 6, 15, 7],
    ['joe-pyfer', 'Joe Pyfer', 'Джо Пайфер', 'Bodybagz', 'MW', 6, 'USA', 30, '16-3-0', 74, 75, 'Orthodox', 3.52, 44, 3.22, 53, 1.45, null, 63, 0.91, 10, 4, 2],
    ['gregory-rodrigues', 'Gregory Rodrigues', 'Грегори Родригес', 'Robocop', 'MW', 7, 'BRA', 34, '20-6-0', 75, 75, 'Orthodox', 5.78, 53, 4.57, 50, 1.57, null, 85, 0.31, 12, 3, 5],
    ['anthony-hernandez', 'Anthony Hernandez', 'Энтони Эрнандес', 'Fluffy', 'MW', 8, 'USA', 33, '15-4-0', 72, 75, 'Orthodox', 4.42, 60, 3.69, 48, 5.25, null, 68, 1.38, 3, 9, 3],
    ['israel-adesanya', 'Israel Adesanya', 'Исраэль Адесанья', 'The Last Stylebender', 'MW', 9, 'NGA', 37, '24-7-0', 76, 80, 'Switch', 4.03, 48, 3.22, 56, 0.05, null, 76, 0.14, 16, 0, 8],
    ['christian-leroy-duncan', 'Christian Leroy Duncan', 'Кристиан Лерой Дункан', 'CLD', 'MW', 10, 'GBR', 31, '15-3-0', 74, 79, 'Orthodox', 4.49, 58, 2.34, 54, 0.35, null, 59, 0.0, 10, 1, 4],
    ['ikram-aliskerov', 'Ikram Aliskerov', 'Икрам Алискеров', '', 'MW', 11, 'RUS', 33, '19-2-0', 72, 76, 'Orthodox', 4.80, 59, 3.32, 51, 3.87, null, 100, 1.29, 7, 5, 7],
    ['abus-magomedov', 'Abus Magomedov', 'Абус Магомедов', '', 'MW', 12, 'RUS', 36, '30-7-1', 74, 78, 'Orthodox', 3.13, 49, 3.28, 57, 2.44, null, 83, 0.75, 14, 9, 7],
    ['bo-nickal', 'Bo Nickal', 'Бо Никал', '', 'MW', 13, 'USA', 30, '9-1-0', 73, 76, 'Orthodox', 3.36, 62, 1.93, 60, 3.12, null, 100, 2.27, 4, 4, 1],
    ['shara-magomedov', 'Shara Magomedov', 'Шара Магомедов', 'Bullet', 'MW', 14, 'RUS', 32, '17-1-0', 74, 73, 'Orthodox', 5.55, 63, 3.62, 45, 0.0, null, 73, 0.0, 12, 0, 5],
    ['roman-kopylov', 'Roman Kopylov', 'Роман Копылов', '', 'MW', 'NR', 'RUS', 34, '17-5-0', 72, 75, 'Orthodox', 4.57, 51, 5.02, 54, 1.10, null, 89, 0.0, 13, 0, 4],
    ['jared-cannonier', 'Jared Cannonier', 'Джаред Каннонье', 'Tha Killa Gorilla', 'MW', 15, 'USA', 42, '18-11-0', 71, 77.5, 'Orthodox', 4.11, 49, 4.27, 56, 0.73, null, 62, 0.0, 11, 2, 5],

    /* ── LIGHT HEAVYWEIGHT ── */
    ['navajo-stirling', 'Navajo Stirling', 'Навахо Стирлинг', '', 'LHW', 2, 'NZL', 29, '12-0-0', 76, 79, 'Orthodox', 6.27, 55, 2.53, 57, 0.73, null, 71, 0.0, 8, 0, 4],
    ['bogdan-guskov', 'Bogdan Guskov', 'Богдан Гуськов', 'Hitman', 'LHW', 8, 'UZB', 33, '18-3-1', 75, 76, 'Orthodox', 3.87, 51, 3.40, 50, 0.0, null, 50, 0.0, 15, 3, 0],
    ['azamat-murzakanov', 'Azamat Murzakanov', 'Азамат Мурзаканов', 'Professional', 'LHW', 9, 'RUS', 37, '16-2-0', 70, 71.5, 'Southpaw', 4.28, 56, 3.28, 55, 0.65, null, 89, 0.22, 12, 1, 3],
    ['jan-blachowicz', 'Jan Błachowicz', 'Ян Блахович', '', 'LHW', 11, 'POL', 43, '29-12-2', 74, 78, 'Orthodox', 3.53, 50, 3.23, 52, 0.97, 31, 70, 0.36, 9, 9, 11],
    ['abdul-rakhman-yakhyaev', 'Abdul Rakhman Yakhyaev', 'Абдул-Рахман Яхьяев', 'The Hunter', 'LHW', 12, 'RUS', 25, '11-0-0', 74, 78, 'Orthodox', 6.13, 68, 1.95, 54, 8.98, 60, 100, 6.73, 5, 5, 1],
    ['alonzo-menifield', 'Alonzo Menifield', 'Алонзо Менифилд', 'Atomic', 'LHW', 13, 'USA', 39, '19-6-1', 72, 76, 'Orthodox', 3.87, 51, 3.86, 51, 0.53, null, 78, 0.18, 11, 3, 5],
    ['nikita-krylov', 'Nikita Krylov', 'Никита Крылов', 'The Miner', 'LHW', 15, 'UKR', 34, '31-13-0', 75, 77.5, 'Orthodox', 4.33, 54, 2.74, 48, 2.16, null, 52, 1.13, 13, 16, 2],

    /* ── HEAVYWEIGHT ── */
    ['josh-hokit', 'Josh Hokit', 'Джош Хокит', '', 'HW', 4, 'USA', 29, '10-1-0', 73, 73.5, 'Orthodox', 7.88, 60, 7.00, 40, 2.94, null, 78, 0.25, 6, 3, 1],
    ['johnny-walker', 'Johnny Walker', 'Джонни Уокер', '', 'HW', 6, 'BRA', 34, '24-10-0', 78, 82, 'Orthodox', 3.99, 56, 3.01, 47, 0.32, null, 57, 0.65, 19, 3, 2],
    ['rizvan-kuniev', 'Rizvan Kuniev', 'Ризван Куниев', '', 'HW', 7, 'RUS', 34, '14-4-1', 76, 76, 'Orthodox', 4.13, 55, 2.78, 50, 0.62, null, 94, 0.0, 7, 2, 5],
    ['waldo-cortes-acosta', 'Waldo Cortes Acosta', 'Вальдо Кортес-Акоста', 'Salsa Boy', 'HW', 8, 'DOM', 35, '17-5-0', 76, 78, 'Orthodox', 4.90, 47, 3.49, 54, 0.34, null, 70, 0.08, 9, 1, 7],
    ['vitor-petrino', 'Vitor Petrino', 'Витор Петрино', '', 'HW', 9, 'BRA', 29, '15-2-0', 74, 77.5, 'Orthodox', 3.37, 51, 2.56, 53, 2.78, null, 81, 0.63, 8, 2, 5],
    ['serghei-spivac', 'Serghei Spivac', 'Сергей Спивак', 'Polar Bear', 'HW', 10, 'MDA', 31, '18-7-0', 75, 78, 'Orthodox', 3.35, 47, 4.23, 51, 3.42, null, 53, 0.43, 7, 8, 3],
    ['ante-delija', 'Ante Delija', 'Анте Делия', 'Walking Trouble', 'HW', 11, 'HRV', 36, '26-8-0', 75.5, 78, 'Orthodox', 4.28, 38, 3.95, 53, 0.0, null, 75, 0.0, 12, 7, 7],
    ['valter-walker', 'Valter Walker', 'Валтер Уокер', 'The Clean Monster', 'HW', 12, 'BRA', 28, '16-1-0', 78, 78.5, 'Orthodox', 1.92, 53, 2.67, 43, 5.39, 31, 100, 3.59, 6, 6, 4],
    ['tyrell-fortune', 'Tyrell Fortune', 'Тайрелл Форчун', '', 'HW', 13, 'USA', 36, '18-4-0', 75, 75.5, 'Orthodox', 1.91, 49, 4.31, 51, 1.72, 43, 100, 0.0, 11, 1, 5],
    ['derrick-lewis', 'Derrick Lewis', 'Деррик Льюис', 'The Black Beast', 'HW', 14, 'USA', 41, '29-14-0', 75, 79, 'Orthodox', 2.41, 49, 2.79, 39, 0.53, null, 52, 0.0, 24, 1, 4],
    ['aleksandar-rakic', 'Aleksandar Rakić', 'Александар Ракич', 'Rocket', 'HW', 15, 'AUT', 34, '15-6-0', 76, 78, 'Orthodox', 4.20, 51, 2.78, 55, 0.57, null, 87, 0.11, 9, 1, 5]
  ];

  const clamp = (v, lo, hi) => Math.round(Math.max(lo, Math.min(hi, v)));
  const fmt = (v) => (Math.round(v * 100) / 100).toString();
  // русское склонение по числу: 1 решение, 2 решения, 5 решений
  const pl = (n, [one, few, many]) => (n % 10 === 1 && n % 100 !== 11 ? one
    : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many);

  function build(row) {
    const [id, name, ru, nick, div, rank, country, age, recStr, hIn, reachIn, stance,
      slpm, acc, sapm, def, td, tdAccRaw, tdDefRaw, sub, ko, subW, dec, ufcMinRaw] = row;
    // необязательный 24-й элемент: минут в октагоне UFC (значимые удары ÷ SLpM с ufc.com)
    const ufcMin = ufcMinRaw != null ? ufcMinRaw : null;
    const rec = recStr.split('-').map(Number);
    const wins = Math.max(rec[0], 1);
    // tdAcc/tdDef, которых нет на ufc.com, нужны модели — подставляем типичное значение,
    // но помечаем как «нет данных» (imp), чтобы UI не выдавал оценку за статистику
    const tdAcc = tdAccRaw != null ? tdAccRaw : td >= 3 ? 45 : td > 0.5 ? 35 : 25;
    const tdDef = tdDefRaw != null ? tdDefRaw : 70;
    const imp = [];
    if (tdAccRaw == null) imp.push('tdAcc');
    if (tdDefRaw == null) imp.push('tdDef');
    const koRate = ko / wins, subRate = subW / wins, decRate = dec / wins;
    const lossRatio = rec[1] / Math.max(1, rec[0] + rec[1]);
    const old = Math.max(0, age - 35);
    const topRank = rank === 'C' || (typeof rank === 'number' && rank <= 5);

    // Рейтинги считаем по «модельным» статам: экстремальные значения малой выборки
    // ограничены и сжаты к средним UFC (см. UFC.modelStats в config.js)
    const raw = { slpm, acc, sapm, def, td, tdAcc, tdDef, sub };
    const outliers = UFC.outlierKeys ? UFC.outlierKeys(raw) : [];
    const shortCage = ufcMin != null && ufcMin <= (UFC.SMALL_MIN || 15);
    const small = outliers.length > 0 || shortCage || rec[0] + rec[1] + (rec[2] || 0) <= 3;
    const m = UFC.modelStats ? UFC.modelStats(raw, small) : raw;

    const r = {
      str: clamp(42 + m.slpm * 4 + (m.acc - 45) * 0.5 + (m.def - 50) * 0.5 + (m.slpm - m.sapm) * 3, 45, 90),
      pow: clamp(50 + koRate * 45, 50, 92),
      wre: clamp(38 + m.td * 6 + (m.tdDef - 55) * 0.35, 40, 92),
      grap: clamp(45 + m.sub * 8 + subRate * 35, 42, 92),
      cardio: clamp(66 + decRate * 22 - old * 2, 55, 90),
      chin: clamp(84 - Math.max(0, m.sapm - 2.5) * 4 - lossRatio * 25 - old * 1.5, 55, 90),
      iq: clamp(58 + Math.min(rec[0], 30) * 0.5 + (m.def - 50) * 0.4 + (topRank ? 5 : 0), 58, 90)
    };

    const styles = [];
    if (m.td >= 3) styles.push('wrestler');
    if (m.sub >= 1 || subRate >= 0.45) styles.push('sub');
    if (m.slpm >= 4 || koRate >= 0.5) styles.push('striker');
    if (m.slpm >= 5.5 && m.sapm >= 3.5) styles.push('pressure');
    if (m.def >= 60 && m.slpm < 4.5 && !styles.includes('wrestler')) styles.push('counter');
    if (!styles.length) styles.push('striker');

    const flags = [];
    if (koRate >= 0.6) flags.push('fast');
    if (r.chin <= 62) flags.push('chin');
    if (rec[0] + rec[1] <= 13 || age <= 26) flags.push('u5');

    const noMethods = ko + subW + dec === 0;
    const notes = [
      ['lead', `UFC: ${fmt(slpm)} значимых удара в минуту при точности ${acc}% и защите ${def}%; пропускает ${fmt(sapm)} в минуту.`],
      ['td', `Тейкдауны: ${fmt(td)} за 15 минут${tdAccRaw != null ? ` (точность ${tdAccRaw}%)` : ''}; защита от переводов — ${tdDefRaw != null ? tdDefRaw + '%' : 'нет данных'}. Сабмишены: ${fmt(sub)} попытки за 15 минут.`],
      ['danger', noMethods
        ? 'Способ побед ufc.com пока не детализирует — опасность оцениваем по ударной статистике.'
        : `Победы: ${ko} KO/TKO, ${subW} ${pl(subW, ['сабмишен', 'сабмишена', 'сабмишенов'])}, ${dec} ${pl(dec, ['решение', 'решения', 'решений'])} — ${koRate >= 0.5 ? 'главная угроза — нокаут' : subRate >= 0.45 ? 'главная угроза — удушение или болевой' : 'чаще выигрывает по очкам'}.`]
    ];
    const notesEn = [
      `UFC: ${fmt(slpm)} significant strikes per minute at ${acc}% accuracy and ${def}% defence; absorbs ${fmt(sapm)} per minute.`,
      `Takedowns: ${fmt(td)} per 15 minutes${tdAccRaw != null ? ` (${tdAccRaw}% accuracy)` : ''}; takedown defence ${tdDefRaw != null ? tdDefRaw + '%' : 'n/a'}. Submissions: ${fmt(sub)} attempts per 15 minutes.`,
      noMethods
        ? 'ufc.com does not break down the method of wins yet — danger is judged from the striking numbers.'
        : `Wins: ${ko} KO/TKO, ${subW} submission${subW === 1 ? '' : 's'}, ${dec} decision${dec === 1 ? '' : 's'} —${koRate >= 0.5 ? 'the main threat is the knockout' : subRate >= 0.45 ? 'the main threat is the choke or joint lock' : 'usually wins on the cards'}.`
    ];
    if (small) {
      const mins = ufcMin != null ? Math.max(1, Math.round(ufcMin)) : null;
      const why = outliers.length
        ? ['статы посчитаны по немногим боям в UFC и выходят за типичный диапазон', 'the stats come from only a few UFC fights and fall outside the typical range']
        : mins != null
          ? [`статы посчитаны всего по ≈${mins} мин в октагоне UFC`, `the stats come from only ≈${mins} min in the UFC Octagon`]
          : ['статы посчитаны по немногим боям в UFC', 'the stats come from only a few UFC fights'];
      notes.unshift(['game', `Малая выборка UFC: ${why[0]}, поэтому показаны как есть, а в прогнозе сглажены к средним UFC.`]);
      notesEn.unshift(`Small UFC sample: ${why[1]}, so they are shown as-is but smoothed towards UFC averages in the forecast.`);
    }

    return {
      fighter: {
        id, name, ru, nick, div, rank, country, born: 2026 - age, rec,
        h: Math.round(hIn * 2.54), reach: Math.round(reachIn * 2.54), stance, styles: styles.slice(0, 3),
        s: { slpm, acc, sapm, def, td, tdAcc, tdDef, sub },
        imp, small, ufcMin,
        r, flags, notes, auto: true
      },
      notesEn
    };
  }

  UFC.EN_NOTES = UFC.EN_NOTES || {};
  UFC._buildFighterRow = build; // переиспользуется в fighters-cards.js
  const have = new Set(UFC.FIGHTERS.map((f) => f.id));
  ROWS.forEach((row) => {
    if (have.has(row[0])) return;
    const { fighter, notesEn } = build(row);
    UFC.FIGHTERS.push(fighter);
    UFC.EN_NOTES[fighter.id] = notesEn;
  });
})();
