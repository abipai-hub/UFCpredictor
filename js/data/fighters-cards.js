/* =====================================================================
   UFC Predictor — все участники полных кардов (main card + прелимы)
   ---------------------------------------------------------------------
   Бойцы, которых не было в ростере (вне топ-15 или женские дивизионы).
   Статы — официальные страницы ufc.com/athlete (сняты 5 дек 2026).
   Формат строки — как в fighters-ranked.js (та же функция build()):
   id, name, ru, nick, div, rank, country, age, 'W-L-D', heightIn, reachIn, stance,
   slpm, acc%, sapm, def%, td/15, tdAcc%, tdDef%, sub/15, KO-побед, SUB-побед, DEC-побед[, ufcMin]
   ufcMin (необязательно) — минут в октагоне UFC: значимые удары ÷ SLpM по ufc.com;
   ≤15 мин (один бой или меньше) — малая выборка, статы в прогнозе сглаживаются.
   null — ufc.com не показывает значение. Если у бойца нет UFC-статистики
   (дебют), подставляются средние значения и боец помечается est:true.
   Стойку ufc.com не публикует: указана редакционно, по умолчанию Orthodox.
   Ранги — по метке на странице ufc.com (C — чемпион, NR — вне рейтинга).
   ===================================================================== */
window.UFC = window.UFC || {};

(function () {
  const N = null;
  const ROWS = [
    /* ── UFC Saudi Arabia (5 дек 2026) ──
       Рекорды и счёт побед (KO/SUB/DEC) — уже с учётом итогов турнира (ufc.com, 6 дек).
       Карьерные статы (удары/мин, точность, ufcMin) — снимок до турнира: ufc.com их ещё не пересчитал. */
    ['luke-riley', 'Luke Riley', 'Люк Райли', '', 'FW', 'NR', 'GBR', 27, '15-0-0', 69, 69, 'Orthodox', 6.67, 59, 3.86, 61, 0.00, N, 38, 0.00, 10, 0, 5],
    ['gabriel-santos', 'Gabriel Santos', 'Габриэл Сантос', 'Mosquitinho', 'FW', 'NR', 'BRA', 30, '12-3-0', 69, 70, 'Orthodox', 4.35, 61, 4.31, 45, 3.80, 21, 88, 1.17, 3, 5, 4],
    ['levan-chokheli', 'Levan Chokheli', 'Леван Чохели', '', 'WW', 'NR', 'GEO', 30, '16-3-0', 71, 72, 'Orthodox', 15.65, 55, 0.00, 100, 0.00, N, N, 0.00, 12, 0, 4],
    ['islam-dulatov', 'Islam Dulatov', 'Ислам Дулатов', 'The Ripper', 'WW', 'NR', 'RUS', 28, '12-2-0', 75, 75, 'Orthodox', 8.78, 55, 4.24, 50, 2.20, N, 100, 0.00, 7, 5, 0],
    ['mairon-santos', 'Mairon Santos', 'Майрон Сантос', 'The Legend', 'LW', 'NR', 'BRA', 26, '19-1-0', 67, 72, 'Orthodox', 3.33, 48, 2.24, 66, 0.00, N, 69, 0.00, 10, 0, 9],
    ['akbar-abdullaev', 'Akbar Abdullaev', 'Акбар Абдуллаев', '', 'LW', 'NR', 'KGZ', 29, '14-1-0', 69, 70, 'Orthodox', 9.47, 100, 0.00, 100, 0.00, N, N, 0.00, 13, 1, 0],
    ['magomed-tuchalov', 'Magomed Tuchalov', 'Магомед Тучалов', 'Tiger', 'LHW', 'NR', 'RUS', 26, '8-0-0', 77, 78, 'Orthodox', 2.33, 44, 2.60, 67, 8.00, N, 100, 1.00, 5, 1, 2],
    ['ion-cutelaba', 'Ion Cutelaba', 'Ион Куцелаба', 'The Hulk', 'LHW', 'NR', 'MDA', 32, '20-13-1', 73, 75, 'Southpaw', 4.13, 44, 3.42, 46, 4.02, 7, 76, 0.27, 13, 4, 3],
    ['uran-satybaldiev', 'Uran Satybaldiev', 'Уран Сатыбалдиев', 'Gorilla', 'LHW', 'NR', 'KGZ', 32, '10-1-0', 76, 79, 'Orthodox', 2.14, 25, 3.66, 45, 0.00, N, 50, 1.69, 6, 2, 2],
    ['ivan-gnizditskiy', 'Ivan Gnizditskiy', 'Иван Гнездицкий', 'Samurai', 'LHW', 'NR', 'RUS', 30, '7-1-0', 73, N, 'Orthodox', N, N, N, N, N, N, N, N, 6, 1, 0],
    ['abdul-hussein', 'Abdul Hussein', 'Абдул Хуссейн', 'King', 'BW', 'NR', 'LBN', 29, '17-2-0', 65, 67, 'Orthodox', 4.96, 66, 3.35, 46, 1.14, N, 67, 3.43, 5, 10, 2],
    ['hecher-sosa', 'Hecher Sosa', 'Эчер Соса', 'Guanche Warrior', 'BW', 'NR', 'ESP', 31, '15-2-0', 69, 70, 'Orthodox', 4.53, 48, 2.50, 62, 2.00, N, 69, 1.00, 6, 3, 6],
    /* остальные прелимы — по ufc.com/event/ufc-fight-night-december-05-2026.
       Точность ТД = N там, где ufc.com не показывает число успешных тейкдаунов
       (0% при ненулевом среднем) или оно противоречит среднему за 15 мин. */
    ['mateusz-rebecki', 'Mateusz Rębecki', 'Матеуш Ребецкий', '', 'LW', 'NR', 'POL', 34, '21-6-0', 67, 66, 'Southpaw', 5.28, 49, 4.19, 55, 3.05, N, 53, 0.42, 10, 7, 4, 108],
    ['elves-brener', 'Elves Brener', 'Элвес Бренер', '', 'LW', 'NR', 'BRA', 29, '18-6-0', 70, 72.5, 'Orthodox', 4.82, 48, 5.67, 51, 0.94, N, 71, 0.00, 5, 11, 2, 80],
    ['modestino-rodrigues', 'Modestino Rodrigues', 'Модестино Родригес', '', 'MW', 'NR', 'BRA', 23, '8-2-0', 75, 77.5, 'Orthodox', 32.00, 42, 0.00, 100, 0.00, N, N, 0.00, 8, 0, 0, 0.25],
    ['matthieu-duclos', 'Matthieu Duclos', 'Матьё Дюкло', '', 'MW', 'NR', 'FRA', 31, '12-3-0', 75.5, 76.5, 'Orthodox', 3.93, 39, 6.06, 50, 0.00, N, 100, 0.00, 9, 0, 3, 12.2],
    ['bruno-silva', 'Bruno Silva', 'Бруно Силва', 'Bulldog', 'FLW', 'NR', 'BRA', 36, '15-10-2', 64, 65, 'Orthodox', 3.95, 51, 4.72, 51, 1.94, N, 72, 0.24, 6, 5, 4, 124],
    ['jafel-filho', 'Jafel Filho', 'Жафел Филью', 'Pastor', 'FLW', 'NR', 'BRA', 33, '18-5-0', 67, 68.5, 'Orthodox', 1.78, 41, 1.76, 51, 2.40, N, 50, 1.75, 5, 12, 1, 68.5],
    ['pavel-andrusca', 'Pavel Andrusca', 'Павел Андруска', '', 'BW', 'NR', 'MDA', 24, '10-0-0', 67, 66.5, 'Orthodox', 3.33, 48, 1.87, 67, 4.00, N, N, 1.00, 6, 1, 3, 15],
    ['mahammadali-osmanli', 'Mahammadali Osmanli', 'Махаммадали Османлы', 'The Ineffable', 'BW', 'NR', 'AZE', 22, '13-3-0', 69.5, 71.5, 'Southpaw', 2.59, 46, 2.59, 50, 0.00, N, 50, 0.00, 2, 9, 2, 2.3],
    /* Тулио, Пак, Даниялбеков, Брычек: страницы ufc.com/athlete на 6 дек ещё показывают рекорд
       до турнира — здесь он пересчитан по официальному итогу боя (+1 победа / +1 поражение). */
    ['marco-tulio', 'Marco Tulio', 'Марко Тулио', 'Matuto', 'MW', 'NR', 'BRA', 32, '14-5-0', 72, 74.5, 'Orthodox', 6.02, 54, 2.97, 57, 1.05, N, N, 0.26, 10, 1, 3, 57.3],
    ['junyong-park', 'JunYong Park', 'Пак Джун Ён', 'The Iron Turtle', 'MW', 'NR', 'KOR', 35, '21-7-0', 70, 73, 'Orthodox', 4.64, 52, 3.82, 51, 1.69, N, 55, 0.85, 5, 6, 9, 160],
    ['anvarbek-daniyalbekov', 'Anvarbek Daniyalbekov', 'Анварбек Даниялбеков', 'The Destroyer', 'MW', 'NR', 'RUS', 31, '16-1-0', 71, N, 'Orthodox', N, N, N, N, N, N, N, N, 12, 0, 3],
    ['robert-bryczek', 'Robert Bryczek', 'Роберт Брычек', '', 'MW', 'NR', 'POL', 36, '18-10-0', 72, 75, 'Orthodox', 2.72, 40, 3.74, 54, 0.26, N, 79, 0.26, 12, 1, 5, 56.6],
    /* ── UFC 335 (12 дек 2026) ── */
    ['damian-pinas', 'Damian Pinas', 'Дамиан Пинас', 'The Baba Yaga', 'LHW', 'NR', 'SUR', 24, '12-1-0', 73, 79.5, 'Orthodox', 6.05, 64, 5.56, 42, 0.00, N, 86, 0.00, 11, 1, 0],
    ['christopher-ewert', 'Christopher Ewert', 'Кристофер Эверт', 'El Tanke', 'LHW', 'NR', 'CHL', 33, '9-3-0', 73, 75, 'Orthodox', 3.40, 38, 4.33, 51, 0.00, N, 43, 0.00, 5, 0, 2],
    ['kyler-phillips', 'Kyler Phillips', 'Кайлер Филлипс', 'The Matrix', 'BW', 'NR', 'USA', 31, '12-6-0', 68, 72, 'Orthodox', 4.75, 43, 3.83, 59, 2.82, 25, 76, 0.33, 5, 2, 5],
    ['ethyn-ewing', 'Ethyn Ewing', 'Итан Юинг', 'The Professor Finesser', 'BW', 'NR', 'USA', 28, '11-2-0', 66.5, 69.5, 'Orthodox', 7.44, 55, 4.53, 63, 1.68, 60, 100, 0.00, 7, 1, 3],
    ['chase-hooper', 'Chase Hooper', 'Чейз Хупер', 'The Dream', 'LW', 'NR', 'USA', 26, '17-5-1', 73, 74, 'Southpaw', 4.44, 49, 2.97, 40, 2.50, N, 55, 2.16, 4, 9, 4],
    ['chris-padilla', 'Chris Padilla', 'Крис Падилья', 'Taco', 'LW', 'NR', 'USA', 30, '18-6-1', 69, 74, 'Orthodox', 6.67, 54, 4.85, 51, 1.10, 18, 83, 0.44, 9, 6, 3],
    ['chris-gutierrez', 'Chris Gutierrez', 'Крис Гутьеррес', 'El Guapo', 'BW', 'NR', 'USA', 34, '22-8-2', 69, 67, 'Orthodox', 4.40, 58, 2.65, 63, 0.30, N, 68, 0.07, 9, 1, 12],
    ['cody-haddon', 'Cody Haddon', 'Коди Хэддон', '', 'BW', 'NR', 'AUS', 27, '10-1-0', 67, 69, 'Orthodox', 8.84, 57, 2.72, 63, 2.96, 14, 83, 0.59, 6, 3, 1],
    /* ── UFC 336 (30 янв 2027) ── */
    ['lance-gibson-jr', 'Lance Gibson Jr.', 'Лэнс Гибсон-младший', 'Fearless', 'LW', 'NR', 'USA', 31, '10-2-0', 69, 72, 'Switch', 2.40, 46, 4.24, 56, 1.67, 67, 75, 0.00, 5, 3, 2],
    ['michael-johnson', 'Michael Johnson', 'Майкл Джонсон', 'The Menace', 'LW', 'NR', 'USA', 40, '25-20-0', 70, 73.5, 'Southpaw', 4.27, 40, 3.78, 59, 0.57, 22, 81, 0.04, 10, 2, 13],
    ['tanner-boser', 'Tanner Boser', 'Таннер Бозер', 'The Bulldozer', 'HW', 'NR', 'CAN', 35, '23-11-1', 74, 75.5, 'Orthodox', 4.63, 54, 2.78, 58, 0.34, N, 70, 0.11, 13, 2, 8],
    ['jose-montanha', 'José Montanha', 'Жозе Монтанья', '', 'HW', 'NR', 'BRA', 29, '7-1-0', 76, 76, 'Orthodox', N, N, N, N, N, N, N, N, 1, 6, 0],
    ['marc-andre-barriault', 'Marc-André Barriault', 'Марк-Андре Барриолт', 'Powerbar', 'MW', 'NR', 'CAN', 36, '18-11-0', 73, 74, 'Orthodox', 5.69, 48, 5.82, 49, 0.33, 7, 68, 0.08, 12, 1, 5],
    ['tresean-gore', 'Tresean Gore', 'Трезин Гор', 'Mr. Vicious', 'MW', 'NR', 'USA', 32, '8-4-0', 72, 75, 'Switch', 3.59, 49, 6.24, 44, 1.54, 15, 84, 0.96, 2, 4, 1],
    ['gable-steveson', 'Gable Steveson', 'Гейбл Стивсон', '', 'HW', 'NR', 'USA', 26, '4-1-0', 71, 74, 'Orthodox', 15.46, 71, 5.89, 59, 0.00, N, N, 0.00, 4, 0, 0],
    ['terrance-chatman', 'Terrance Chatman', 'Терренс Чатмен', 'The Answer', 'HW', 'NR', 'USA', 29, '5-2-0', 74, N, 'Orthodox', 0.22, 25, 1.12, 44, 0.00, N, 67, 3.35, 4, 0, 1],
    ['serhiy-sidey', 'Serhiy Sidey', 'Сергей Сидей', '', 'BW', 'NR', 'UKR', 28, '12-2-0', 71, 72, 'Switch', 4.49, 40, 4.26, 54, 1.58, N, 20, 1.26, 7, 1, 4],
    ['louis-lee-scott', 'Louis Lee Scott', 'Луис Ли Скотт', '', 'BW', 'NR', 'GBR', 26, '10-0-0', 68, 70, 'Orthodox', 5.35, 58, 0.81, 71, 2.43, N, 100, 0.00, 0, 0, 0],
    ['cam-nelson', 'Cam Nelson', 'Кэм Нельсон', '', 'WW', 'NR', 'CAN', 28, '8-1-0', 72, N, 'Orthodox', 2.73, 59, 2.60, 51, 4.00, N, 100, 0.00, 2, 3, 3],
    ['sean-clancy-jr', 'Sean Clancy Jr.', 'Шон Клэнси-младший', '', 'WW', 'NR', 'GBR', 23, '9-0-0', 73, 72, 'Orthodox', 5.73, 60, 1.24, 67, 1.69, N, N, 0.00, 0, 0, 0],
    ['julien-leblanc', 'Julien Leblanc', 'Жюльен Леблан', '', 'MW', 'NR', 'CAN', 34, '10-4-0', 74, 74.5, 'Southpaw', 1.05, 57, 2.11, 47, 0.00, N, N, 0.00, 4, 4, 2],
    ['vlasto-cepo', 'Vlasto Čepo', 'Власто Чепо', 'El Chapo', 'MW', 'NR', 'SRB', 31, '14-4-0', 73, N, 'Orthodox', 6.89, 29, 29.51, 38, 0.00, N, N, 0.00, 10, 4, 0],
    /* ── UFC 335: ранние прелимы ── */
    ['quentin-pasley', 'Quentin Pasley', 'Квентин Пэсли', '', 'LHW', 'NR', 'USA', 24, '4-1-0', 76, 78, 'Orthodox', 5.98, 62, 2.99, 39, 3.20, N, 100, 0.00, 0, 0, 0],
    ['jacqueline-cavalcanti', 'Jacqueline Cavalcanti', 'Жаклин Кавалканти', '', 'WBW', 9, 'BRA', 29, '10-3-0', 68, 70, 'Orthodox', 5.30, 47, 2.98, 69, 0.00, 0, 86, 0.00, 3, 0, 7],
    ['michelle-montague', 'Michelle Montague', 'Мишель Монтегю', 'The Wild One', 'WBW', 11, 'NZL', 33, '9-0-0', 69, 68.5, 'Southpaw', 2.77, 49, 2.47, 42, 3.50, 38, N, 0.00, 0, 7, 2],
    ['roque-conceicao', 'Roque Conceicao', 'Роке Консейсан', '', 'FLW', 'NR', 'BRA', 26, '13-3-0', N, N, 'Orthodox', 4.81, 50, 5.67, 42, 0.00, N, N, 5.16, 0, 0, 0],
    ['nilson-rojas', 'Nilson Rojas', 'Нильсон Рохас', 'El Rayo', 'FLW', 'NR', 'PER', 27, '9-2-0', 65, N, 'Orthodox', 4.42, 50, 7.10, 59, 0.00, N, N, 0.00, 7, 0, 2],
    /* ── UFC 335: участники боёв, которых не было на сайте (кард и статы — ufc.com, 12 дек 2026) ── */
    ['jared-gordon', 'Jared Gordon', 'Джаред Гордон', 'Flash', 'LW', 'NR', 'USA', 38, '22-10-0', 69, 68, 'Orthodox', 5.26, 53, 4.07, 56, 2.06, 7, 60, 0.00, 8, 2, 12],
    ['malcolm-wellmaker', 'Malcolm Wellmaker', 'Малкольм Уэллмейкер', 'The Machine', 'FW', 'NR', 'USA', 32, '10-4-0', 70, 71.5, 'Switch', 4.12, 50, 4.37, 50, 0.00, N, 47, 0.00, 6, 2, 2, 39],
    ['john-yannis', 'John Yannis', 'Джон Яннис', '', 'FW', 'NR', 'USA', 32, '11-5-0', 67, 70.5, 'Southpaw', 3.56, 49, 4.07, 63, 0.00, N, 80, 0.00, 6, 0, 5, 21],
    ['angela-hill', 'Angela Hill', 'Анджела Хилл', 'Overkill', 'WSW', 14, 'USA', 41, '20-16-0', 63, 64.5, 'Orthodox', 5.46, 51, 5.00, 60, 0.76, 4, 73, 0.17, 5, 1, 14],
    ['shanelle-dyer', 'Shanelle Dyer', 'Шанель Дайер', 'The Nightmare', 'WSW', 'NR', 'GBR', 25, '8-2-0', 66, 65, 'Orthodox', 9.10, 53, 5.82, 52, 0.91, 8, 100, 0.00, 6, 0, 2, 33],
    /* ── UFC Dallas (16 янв 2027) ── */
    ['roberto-soldic', 'Roberto Soldić', 'Роберто Солдич', 'Robocop', 'WW', 'NR', 'BIH', 31, '22-4-0', 70.5, 73, 'Southpaw', 6.27, 58, 1.80, 75, 3.00, N, N, 0.00, 18, 1, 3],
    ['chris-curtis', 'Chris Curtis', 'Крис Кёртис', 'Action-Man', 'WW', 'NR', 'USA', 39, '32-13-0', 70, 75.5, 'Orthodox', 5.52, 51, 5.75, 54, 0.00, N, 65, 0.00, 17, 1, 14],
    ['chidi-njokuani', 'Chidi Njokuani', 'Чиди Нжокуани', 'Bang Bang', 'WW', 'NR', 'USA', 37, '26-12-0', 75, 80, 'Orthodox', 5.78, 63, 3.51, 57, 0.00, N, 76, 0.12, 15, 1, 10],
    ['ignacio-bahamondes', 'Ignacio Bahamondes', 'Игнасио Бахамондес', 'La Jaula', 'WW', 'NR', 'CHL', 29, '18-7-0', 75, 75.5, 'Orthodox', 5.90, 46, 3.93, 56, 0.00, N, 69, 0.56, 11, 2, 5],
    ['ryan-spann', 'Ryan Spann', 'Райан Спанн', 'Superman', 'HW', 'NR', 'USA', 35, '24-12-0', 77, 79, 'Orthodox', 3.06, 40, 4.16, 42, 1.14, N, 51, 1.71, 7, 14, 3],
    ['louie-sutherland', 'Louie Sutherland', 'Луи Сазерленд', 'Vanilla Gorilla', 'HW', 'NR', 'GBR', 32, '11-6-0', 75, 76, 'Orthodox', 1.80, 69, 1.95, 35, 4.49, N, 33, 0.00, 8, 0, 3],
    ['kennedy-nzechukwu', 'Kennedy Nzechukwu', 'Кеннеди Нзечукву', 'Chosen', 'HW', 'NR', 'USA', 34, '14-7-1', 77, 83, 'Southpaw', 4.94, 47, 4.55, 51, 0.49, N, 80, 0.20, 10, 1, 3],
    ['elisha-ellison', 'Elisha Ellison', 'Элайша Эллисон', 'The Snack Panther', 'HW', 'NR', 'USA', 29, '5-3-0', 72, 78, 'Orthodox', 3.61, 38, 15.79, 34, 0.00, 0, 100, 0.00, 4, 1, 0],
    ['gilbert-urbina', 'Gilbert Urbina', 'Гилберт Урбина', 'The RGV Bad Boy', 'MW', 'NR', 'USA', 30, '8-5-0', 69, 75, 'Orthodox', 6.68, 58, 4.72, 48, 2.73, 22, N, 0.68, 3, 2, 3],
    ['robert-valentin', 'Robert Valentin', 'Роберт Валентин', 'Robzilla', 'MW', 'NR', 'CHE', 31, '13-6-0', 74, 77, 'Orthodox', 1.15, 55, 2.37, 33, 1.01, N, 52, 2.54, 3, 9, 1],
    ['alden-coria', 'Alden Coria', 'Олден Кориа', 'Cobra', 'FLW', 'NR', 'USA', 28, '13-4-0', 68, 67, 'Orthodox', 3.84, 41, 2.50, 68, 2.05, 18, 53, 1.36, 5, 4, 4],
    ['michael-aljarouj', 'Michael Aljarouj', 'Майкл Альжаруж', 'The Soldier', 'FLW', 'NR', 'SYR', 29, '13-4-0', 65, 66, 'Orthodox', 0.67, 31, 1.87, 43, 0.00, 0, 63, 1.00, 7, 3, 3],
    ['diego-ferreira', 'Diego Ferreira', 'Диего Феррейра', '', 'LW', 'NR', 'BRA', 41, '20-7-0', 69, 74, 'Orthodox', 4.95, 41, 3.58, 57, 1.08, N, 58, 0.50, 5, 7, 8],
    ['marquel-mederos', 'MarQuel Mederos', 'Маркел Медерос', '', 'LW', 'NR', 'USA', 29, '12-1-1', 70, 69.5, 'Orthodox', 5.94, 60, 5.21, 52, 0.21, N, 81, 0.00, 7, 0, 5],
    ['magomed-zaynukov', 'Magomed Zaynukov', 'Магомед Зайнуков', 'Wild Chanko', 'LW', 'NR', 'RUS', 31, '9-0-0', 70, 68.5, 'Orthodox', 10.30, 60, 2.93, 62, 2.00, N, 86, 0.00, 5, 0, 4],
    ['piero-guaylupo', 'Piero Guaylupo', 'Пьеро Гуайлупо', '', 'LW', 'NR', 'PER', 21, '12-0-0', 68, 68.5, 'Switch', 13.93, 67, 17.67, 30, 0.00, N, 100, 0.00, 0, 0, 0],
    ['john-garza', 'John Garza', 'Джон Гарза', 'Mowgli', 'BW', 'NR', 'USA', 23, '6-2-0', 68, N, 'Orthodox', 5.47, 44, 5.73, 36, 0.00, N, 77, 0.00, 3, 1, 2],
    ['toshiomi-kazama', 'Toshiomi Kazama', 'Тосиоми Кадзама', '', 'BW', 'NR', 'JPN', 28, '11-5-0', 67, 69, 'Orthodox', 1.49, 53, 4.56, 38, 1.94, N, 67, 0.97, 3, 6, 2],
    ['steven-asplund', 'Steven Asplund', 'Стивен Асплунд', 'Concrete', 'HW', 'NR', 'USA', 28, '8-2-0', 77, 78, 'Orthodox', 7.88, 53, 5.25, 48, 0.00, 0, 100, 0.38, 6, 0, 2],
    ['gokhan-saricam', 'Gokhan Saricam', 'Гёкхан Сарычам', '', 'HW', 'NR', 'BEL', 35, '12-2-0', 75, 75.5, 'Orthodox', 5.87, 47, 6.18, 38, 0.00, 0, 100, 0.00, 9, 0, 3],
    ['sam-hughes', 'Sam Hughes', 'Сэм Хьюз', 'Sampage', 'WSW', 'NR', 'USA', 34, '11-7-0', 65, 64, 'Orthodox', 4.41, 48, 4.69, 58, 1.12, N, 63, 0.19, 2, 4, 5],
    ['karolina-kowalkiewicz', 'Karolina Kowalkiewicz', 'Каролина Ковалькевич', '', 'WSW', 'NR', 'POL', 39, '16-10-0', 63, 64, 'Orthodox', 5.54, 43, 5.77, 57, 0.36, N, 75, 0.18, 1, 3, 12],
    /* ── UFC Fight Night · Brady vs Bonfim (23 янв 2027) ── */
    ['neil-magny', 'Neil Magny', 'Нил Магни', 'The Haitian Sensation', 'WW', 'NR', 'USA', 39, '32-15-0', 75, 80, 'Orthodox', 3.39, 47, 2.41, 52, 2.13, 25, 56, 0.30, 10, 5, 17],
    ['daniil-donchenko', 'Daniil Donchenko', 'Даниил Донченко', '', 'WW', 'NR', 'UKR', 25, '16-2-0', 71, 71, 'Orthodox', 7.14, 62, 2.14, 73, 0.37, 25, 67, 0.00, 10, 2, 4],
    ['azamat-bekoev', 'Azamat Bekoev', 'Азамат Бекоев', 'Iron', 'MW', 'NR', 'RUS', 30, '20-5-0', 72, 72, 'Orthodox', 4.57, 52, 6.83, 31, 3.48, N, 63, 0.00, 8, 8, 4],
    ['eric-mcconico', 'Eric McConico', 'Эрик Макконико', '', 'MW', 'NR', 'USA', 36, '11-5-1', 72, 77, 'Southpaw', 2.95, 47, 3.18, 48, 0.61, N, 69, 0.00, 4, 3, 4],
    ['yadier-del-valle', 'Yadier del Valle', 'Ядьер дель Валье', 'The Cuban Problem', 'FW', 'NR', 'CUB', 30, '11-1-0', 69, 69, 'Southpaw', 4.12, 61, 2.13, 56, 1.21, 14, 62, 2.02, 3, 4, 4],
    ['ezra-elliot', 'Ezra Elliott', 'Эзра Эллиотт', '', 'FW', 'NR', 'USA', 26, '8-0-0', 69, 72, 'Orthodox', 0.40, 55, 0.47, 65, 12.00, N, 100, 3.00, 2, 5, 1],
    ['trent-miller', 'Trent Miller', 'Трент Миллер', '', 'MW', 'NR', 'USA', 30, '10-3-0', 70.5, 72, 'Orthodox', 2.13, 33, 5.94, 48, 3.36, N, N, 1.68, 0, 0, 0],
    ['nick-klein', 'Nick Klein', 'Ник Кляйн', 'Blue Collar', 'MW', 'NR', 'USA', 31, '6-4-0', 73, 77, 'Orthodox', 2.37, 50, 3.19, 38, 5.47, N, 50, 1.37, 2, 3, 1],
    ['ramon-taveras', 'Ramon Taveras', 'Рамон Таверас', 'The Savage', 'FW', 'NR', 'USA', 31, '10-4-0', 68, 70, 'Southpaw', 4.07, 43, 6.45, 54, 0.00, 0, 73, 0.00, 5, 3, 2],
    ['roman-puga', 'Roman Puga', 'Роман Пуга', '', 'FW', 'NR', 'USA', 29, '6-1-0', 67.5, 71.5, 'Orthodox', 12.40, 53, 9.20, 54, 0.00, N, 91, 0.00, 0, 0, 0],
    ['jamall-emmers', 'Jamall Emmers', 'Джамалл Эммерс', 'Pretty Boy', 'FW', 'NR', 'USA', 37, '23-8-0', 70, 74, 'Orthodox', 5.09, 49, 3.91, 57, 2.49, 23, 81, 0.31, 10, 3, 10],
    ['ramiro-jimenez', 'Ramiro Jimenez', 'Рамиро Хименес', '', 'FW', 'NR', 'MEX', 27, '11-0-0', 69.5, 73, 'Southpaw', 14.22, 65, 2.43, 82, 5.20, N, 100, 0.00, 0, 0, 0],
    ['anna-melisano', 'Anna Melisano', 'Анна Мелисано', 'Bandana', 'WSW', 'NR', 'USA', 29, '6-2-0', 64.5, 68, 'Orthodox', 0.49, 33, 1.23, 29, 0.00, N, 50, 0.00, 2, 1, 3],
    ['marina-spasic', 'Marina Spasić', 'Марина Спасич', 'Maki Beki', 'WSW', 'NR', 'SRB', 32, '7-2-0', 64, N, 'Orthodox', 7.50, 47, 6.00, 57, 0.00, N, 50, 0.00, 6, 0, 1],
    ['ty-miller', 'Ty Miller', 'Тай Миллер', 'Thriller', 'WW', 'NR', 'USA', 26, '8-0-0', 74, 77.5, 'Orthodox', 9.13, 47, 3.90, 63, 0.00, N, 92, 0.00, 4, 0, 4],
    ['christopher-alvidrez', 'Christopher Alvidrez', 'Кристофер Альвидрес', '', 'WW', 'NR', 'USA', 29, '7-1-0', 72, 74.5, 'Orthodox', 6.97, 62, 2.11, 50, 0.00, 0, 100, 0.00, 0, 0, 0],
    ['smilla-sundell', 'Smilla Sundell', 'Смилла Сунделл', '', 'WBW', 'NR', 'SWE', 21, '3-0-0', N, N, 'Orthodox', 7.07, 30, 5.67, 56, 0.00, N, N, 0.00, 0, 0, 0],
    ['melissa-mullins', 'Melissa Mullins', 'Мелисса Маллинс', 'No Mess', 'WBW', 'NR', 'GBR', 35, '7-3-0', 67, 68, 'Orthodox', 3.67, 50, 4.15, 53, 2.20, N, 86, 0.00, 4, 0, 3],
    /* ── UFC Sydney · Salkilld vs Saint Denis (7 фев 2027) ── */
    ['jonathan-micallef', 'Jonathan Micallef', 'Джонатан Микаллеф', 'The Captain', 'WW', 'NR', 'AUS', 27, '10-1-0', 72, 77, 'Southpaw', 3.85, 44, 3.64, 56, 1.08, N, 67, 0.72, 2, 4, 4],
    ['sam-patterson', 'Sam Patterson', 'Сэм Паттерсон', '', 'WW', 'NR', 'GBR', 30, '15-3-1', 75, 78, 'Orthodox', 3.58, 41, 2.82, 59, 0.67, N, 50, 1.34, 7, 7, 1],
    ['marwan-rahiki', 'Marwan Rahiki', 'Марван Рахики', 'Freaky', 'FW', 'NR', 'MAR', 24, '9-1-0', 68, 72, 'Orthodox', 6.69, 49, 5.91, 60, 0.43, N, 38, 0.43, 8, 1, 0],
    ['joosang-yoo', 'JooSang Yoo', 'Ю Джу Сан', 'Zombie Jr.', 'FW', 'NR', 'KOR', 32, '9-2-0', 67, 71.5, 'Orthodox', 3.99, 43, 4.76, 53, 0.72, N, 67, 0.00, 4, 1, 4],
    ['kaan-ofli', 'Kaan Ofli', 'Каан Офли', 'Genghis', 'FW', 'NR', 'AUS', 33, '15-4-1', 67, 66, 'Orthodox', 2.49, 48, 3.17, 57, 0.34, N, N, 0.68, 2, 8, 5],
    ['joanderson-brito', 'Joanderson Brito', 'Жоандерсон Брито', 'Tubarão', 'FW', 'NR', 'BRA', 31, '20-5-1', 68, 72, 'Orthodox', 2.53, 52, 2.31, 44, 3.16, N, 58, 1.21, 9, 8, 3],
    /* ── UFC Cleveland · Pyfer vs Nickal (13 фев 2027): бои, объявленные после 6 дек (ufc.com, 12 дек 2026) ──
       Трембли: на ufc.com 0-1-0 и статы с Contender Series (UFC-боёв ещё не было). Профессиональный
       рекорд 7-1-0 — по ESPN и Sherdog; статы не вносим (дебют), способ побед не детализирован. */
    ['cody-garbrandt', 'Cody Garbrandt', 'Коди Гарбрандт', 'No Love', 'BW', 'NR', 'USA', 35, '15-8-0', 68, 65.5, 'Orthodox', 2.82, 40, 3.69, 59, 0.84, 11, 82, 0.00, 11, 0, 4],
    ['carlos-vera', 'Carlos Vera', 'Карлос Вера', 'Pequeno', 'BW', 'NR', 'ECU', 37, '12-4-0', 66, 69, 'Orthodox', 1.53, 57, 2.79, 50, 0.00, N, 25, 1.64, 1, 6, 5, 18],
    ['jovan-leka', 'Jovan Leka', 'Йован Лека', '', 'HW', 'NR', 'SRB', 24, '14-2-0', 76, 75, 'Orthodox', 1.96, 71, 0.98, 50, 0.86, N, 56, 0.86, 8, 4, 2, 17],
    ['thomas-petersen', 'Thomas Petersen', 'Томас Петерсен', 'The Train', 'HW', 'NR', 'USA', 31, '12-5-0', 73, 74, 'Southpaw', 3.16, 61, 2.73, 53, 2.81, N, 88, 0.47, 8, 1, 3],
    ['taner-trembley', 'Taner Trembley', 'Танер Трембли', '', 'FW', 'NR', 'USA', 31, '7-1-0', 69, 69.5, 'Orthodox', N, N, N, N, N, N, N, N, 0, 0, 0],
    ['manolo-zecchini', 'Manolo Zecchini', 'Маноло Дзеккини', 'Angelo Veneziano', 'FW', 'NR', 'ITA', 29, '11-5-0', 68, 68, 'Orthodox', 3.72, 28, 12.82, 45, 0.00, N, N, 0.00, 9, 1, 1, 8],
    ['alex-perez', 'Alex Perez', 'Алекс Перес', '', 'FLW', 'NR', 'USA', 34, '26-11-0', 66, 65.5, 'Orthodox', 3.79, 44, 3.18, 58, 2.31, N, 76, 0.73, 7, 7, 12],
    ['sean-king-iii', 'Sean King III', 'Шон Кинг III', 'The King of New Orleans', 'FW', 'NR', 'USA', 22, '7-0-0', 72, N, 'Orthodox', 11.67, 54, 5.00, 50, 25.00, N, N, 0.00, 4, 1, 2, 1],
    ['ollie-schmid', 'Ollie Schmid', 'Олли Шмид', 'The Hungarian Stallion', 'FW', 'NR', 'USA', 25, '5-3-0', 71, N, 'Orthodox', 4.50, 41, 6.52, 49, 0.84, N, N, 0.00, 3, 0, 2, 18],
    ['cezary-oleksiejczuk', 'Cezary Oleksiejczuk', 'Цезары Олексейчук', '', 'MW', 'NR', 'POL', 25, '17-3-0', 75, 75.5, 'Southpaw', 1.99, 86, 0.77, 48, 5.77, 86, 100, 0.00, 9, 2, 6, 16],
    ['ryan-loder', 'Ryan Loder', 'Райан Лодер', 'Man of Steel', 'MW', 'NR', 'USA', 34, '8-3-0', 74, 76, 'Southpaw', 5.10, 69, 2.46, 50, 1.37, 14, 100, 1.37, 5, 0, 3, 11],
    /* ── UFC 337 · соглавный бой (ufc.com, 12 дек 2026): статы — ufc.com, сверены с ufcstats.com.
       Точность тейкдаунов не вносим: ufc.com (15 из 59 / 4 из 22) и ufcstats (59% / 40%) расходятся. ── */
    ['jorge-masvidal', 'Jorge Masvidal', 'Хорхе Масвидаль', 'Gamebred', 'WW', 'NR', 'USA', 42, '35-17-0', 71, 74, 'Orthodox', 4.05, 48, 3.05, 64, 1.38, N, 73, 0.32, 16, 2, 17],
    ['mike-perry', 'Mike Perry', 'Майк Перри', 'Platinum', 'WW', 'NR', 'USA', 35, '14-8-0', 70, 71, 'Orthodox', 4.32, 47, 5.16, 53, 0.81, N, 79, 0.18, 11, 0, 3],
    /* ── UFC Vegas 124: 6-й бой карда ── */
    ['mitch-raposo', 'Mitch Raposo', 'Митч Рапосо', '', 'FLW', 'NR', 'USA', 28, '12-3-0', 65, 64.5, 'Switch', 2.42, 38, 2.97, 61, 1.80, N, 70, 0.00, 4, 3, 5],
    ['marcos-degli', 'Marcos Degli', 'Маркос Дельи', 'Tailandês', 'FLW', 'NR', 'BRA', 26, '15-4-0', 66, 67, 'Orthodox', 2.71, 41, 3.07, 65, 1.82, N, N, 1.82, 9, 5, 1],
    /* ── Прошедшие карды 2026 ── */
    ['brian-ortega', 'Brian Ortega', 'Брайан Ортега', 'T-City', 'LW', 'NR', 'USA', 35, '16-6-0', 68, 69, 'Switch', 3.90, 37, 6.62, 49, 1.01, N, 55, 0.94, 3, 8, 5],
    ['kayla-harrison', 'Kayla Harrison', 'Кейла Харрисон', '', 'WBW', 'C', 'USA', 36, '20-1-0', 68, 66, 'Southpaw', 3.34, 62, 1.37, 60, 2.80, 8, 78, 1.25, 6, 9, 5],
    ['amanda-nunes', 'Amanda Nunes', 'Аманда Нунес', 'The Lioness', 'WBW', 1, 'BRA', 38, '23-6-0', 68, 69, 'Orthodox', 4.36, 52, 2.55, 57, 2.66, 14, 79, 0.65, 13, 4, 6],
    ['yousri-belgaroui', 'Yousri Belgaroui', 'Юсри Бельгаруи', '', 'MW', 'NR', 'NLD', 34, '11-4-0', 78, 79, 'Orthodox', 5.48, 63, 2.08, 62, 0.21, N, 65, 0.21, 9, 0, 2],
    ['luis-gurule', 'Luis Gurule', 'Луис Гуруле', 'Grim', 'FLW', 'NR', 'USA', 32, '12-4-0', 65, 64, 'Orthodox', 4.94, 43, 5.02, 57, 0.88, N, 61, 0.18, 5, 1, 6],
    ['bilal-hasan', 'Bilal Hasan', 'Билал Хасан', 'The IndoNinja', 'FLW', 'NR', 'USA', 25, '10-1-0', 67, 70, 'Switch', 5.43, 48, 3.23, 56, 0.65, N, 60, 0.00, 8, 1, 1],
    ['tatiana-suarez', 'Tatiana Suarez', 'Татьяна Суарес', '', 'WSW', 2, 'USA', 35, '14-1-0', 65, 66, 'Southpaw', 2.75, 59, 1.57, 46, 3.99, 22, 67, 0.59, 2, 7, 5],
    ['virna-jandiroba', 'Virna Jandiroba', 'Вирна Жандироба', 'Carcara', 'WSW', 'NR', 'BRA', 38, '23-5-0', 63, 64, 'Orthodox', 2.18, 41, 2.78, 55, 2.96, N, 78, 1.36, 1, 14, 8],
    ['elijah-smith', 'Elijah Smith', 'Элайджа Смит', 'Swift', 'BW', 'NR', 'USA', 24, '11-1-0', 69, 71, 'Orthodox', 4.34, 49, 3.08, 46, 2.91, 20, 53, 1.09, 6, 2, 3],
    ['davey-grant', 'Davey Grant', 'Дэйви Грант', 'Dangerous', 'BW', 'NR', 'GBR', 40, '18-9-0', 68, 69, 'Orthodox', 5.60, 46, 4.08, 55, 0.94, 10, 65, 0.16, 4, 9, 5],
    ['lucas-fernando', 'Lucas Fernando', 'Лукас Фернандо', '', 'LHW', 'NR', 'BRA', 29, '15-3-0', 75, 80, 'Orthodox', 3.91, 59, 2.53, 51, 1.09, N, 50, 0.36, 8, 2, 5],
    ['billy-elekana', 'Billy Elekana', 'Билли Элекана', 'Son of Susie', 'LHW', 'NR', 'USA', 31, '10-3-0', 75, 77, 'Southpaw', 2.30, 56, 3.79, 44, 0.89, 8, N, 0.60, 3, 3, 4],
    ['nina-milosevic', 'Nina Milošević', 'Нина Милошевич', 'Queen Beast', 'WBW', 'NR', '', 30, '10-1-0', N, N, 'Orthodox', 5.34, 59, 1.94, 72, 2.43, N, 100, 0.00, 5, 2, 3],
    ['priscila-cachoeira', 'Priscila Cachoeira', 'Присцила Кашоэйра', 'Zombie Girl', 'WBW', 'NR', 'BRA', 38, '13-10-0', 67, 65, 'Orthodox', 4.14, 44, 7.30, 46, 0.35, N, 70, 0.00, 8, 0, 5],
    ['losene-keita', 'Losene Keita', 'Лосене Кейта', 'Black Panther', 'FW', 'NR', 'GIN', 28, '17-3-0', 69, 71.5, 'Orthodox', 3.76, 47, 4.02, 64, 0.00, N, 67, 0.00, 11, 0, 6],
    ['choi-doo-ho', 'Choi Doo-ho', 'Чхве Ду Хо', 'The Korean Superboy', 'FW', 'NR', 'KOR', 35, '17-5-1', 70, 70, 'Orthodox', 5.03, 55, 4.69, 56, 1.21, 8, 59, 0.52, 14, 1, 2],
    ['sean-sharaf', 'Sean Sharaf', 'Шон Шараф', 'The Smoke', 'HW', 'NR', 'USA', 33, '5-2-0', 74, 76, 'Orthodox', 7.50, 44, 14.88, 43, 0.92, 11, N, 0.00, 5, 0, 0],
    ['iwo-baraniewski', 'Iwo Baraniewski', 'Иво Бараневский', 'Rudy', 'LHW', 'NR', 'POL', 27, '9-1-0', 72.5, 73.5, 'Orthodox', 5.83, 56, 5.03, 59, 0.80, N, 83, 0.00, 7, 2, 0],
    ['mackenzie-dern', 'Mackenzie Dern', 'Маккензи Дерн', '', 'WSW', 'C', 'USA', 33, '17-5-0', 64, 63, 'Orthodox', 3.38, 41, 3.74, 53, 1.07, N, 41, 1.01, 0, 8, 9],
    ['gillian-robertson', 'Gillian Robertson', 'Джиллиан Робертсон', 'The Savage', 'WSW', 4, 'CAN', 31, '17-9-0', 65, 63, 'Orthodox', 2.63, 47, 2.83, 57, 2.53, N, 38, 0.78, 3, 9, 5],
    ['jalin-turner', 'Jalin Turner', 'Джейлин Тёрнер', 'The Tarantula', 'LW', 'NR', 'USA', 31, '16-9-0', 75, 77, 'Southpaw', 5.84, 49, 4.53, 42, 0.75, N, 75, 1.05, 12, 4, 0],
    ['kaue-fernandes', 'Kauê Fernandes', 'Кауэ Фернандес', '', 'LW', 'NR', 'BRA', 31, '11-3-0', 69, 73, 'Orthodox', 0.41, 50, 5.70, 29, 0.00, N, N, 0.00, 6, 2, 3],
    ['dustin-stoltzfus', 'Dustin Stoltzfus', 'Дастин Штольцфус', '', 'MW', 'NR', 'USA', 34, '17-8-0', 72, 75, 'Orthodox', 3.40, 47, 3.26, 48, 2.17, 9, 44, 1.15, 3, 7, 7],
    ['mansur-abdul-malik', 'Mansur Abdul-Malik', 'Мансур Абдул-Малик', '', 'MW', 'NR', 'USA', 28, '9-2-1', 74, 79.5, 'Orthodox', 3.34, 46, 4.50, 45, 1.64, N, 80, 0.27, 7, 2, 0],
    ['esteban-ribovics', 'Esteban Ribovics', 'Эстебан Рибовикс', 'El Gringo', 'LW', 'NR', 'ARG', 30, '17-3-0', 70, 69, 'Orthodox', 7.48, 44, 5.78, 54, 0.31, N, 67, 0.15, 9, 5, 3],
    ['edson-barboza', 'Edson Barboza', 'Эдсон Барбоза', 'Junior', 'LW', 'NR', 'BRA', 40, '24-15-0', 71, 75, 'Orthodox', 4.15, 45, 4.76, 56, 0.42, 32, 73, 0.08, 14, 1, 9],
    ['christian-rodriguez', 'Christian Rodriguez', 'Кристиан Родригес', '', 'FW', 'NR', 'USA', 28, '12-4-0', 67, 71.5, 'Orthodox', 3.90, 50, 2.94, 57, 1.81, N, 68, 1.13, 3, 5, 5],
    ['hyder-amil', 'Hyder Amil', 'Хайдер Амиль', 'The Hurricane', 'FW', 'NR', 'PHL', 36, '11-3-0', 69, 70, 'Switch', 5.83, 53, 4.04, 51, 0.52, 8, 66, 0.78, 6, 1, 4],
    ['murtazali-magomedov', 'Murtazali Magomedov', 'Муртазали Магомедов', 'The Highlight', 'FW', 'NR', 'KGZ', 27, '12-0-0', 69, 70.5, 'Orthodox', 3.18, 47, 5.14, 56, 4.19, N, N, 0.84, 5, 6, 1],
    ['melsik-baghdasaryan', 'Melsik Baghdasaryan', 'Мелсик Багдасарян', 'The Gun', 'FW', 'NR', 'ARM', 34, '8-4-0', 69, 70, 'Southpaw', 4.98, 59, 3.15, 56, 0.00, N, 71, 0.00, 5, 0, 3],
    ['vinicius-oliveira', 'Vinicius Oliveira', 'Винисиус Оливейра', 'LokDog', 'FW', 'NR', 'BRA', 30, '24-4-0', 69, 70.5, 'Switch', 5.44, 48, 2.86, 59, 1.27, 13, 71, 0.18, 17, 2, 5],
    ['andre-fili', 'Andre Fili', 'Андре Фили', 'Touchy', 'FW', 'NR', 'USA', 36, '26-14-0', 71, 74, 'Orthodox', 3.99, 38, 4.58, 50, 2.20, 25, 72, 0.20, 11, 3, 12],
    ['michael-chandler', 'Michael Chandler', 'Майкл Чендлер', 'Iron', 'LW', 'NR', 'USA', 40, '23-11-0', 68, 71.5, 'Orthodox', 3.91, 49, 4.51, 44, 1.88, N, 62, 0.54, 11, 7, 5],
    ['kyle-daukaus', 'Kyle Daukaus', 'Кайл Даукаус', '', 'MW', 'NR', 'USA', 33, '17-6-0', 75, 76, 'Southpaw', 3.06, 53, 3.15, 41, 2.04, 20, 79, 1.87, 2, 12, 3],
    ['edmen-shahbazyan', 'Edmen Shahbazyan', 'Эдмен Шахбазян', 'The Golden Boy', 'MW', 'NR', 'USA', 28, '17-6-0', 74.5, 74, 'Orthodox', 4.06, 50, 3.69, 52, 1.38, 22, 67, 0.32, 13, 1, 3],
    ['fares-ziam', 'Farès Ziam', 'Фарес Зиам', 'Smile Killer', 'LW', 'NR', 'FRA', 29, '18-6-0', 73, 75, 'Orthodox', 2.70, 52, 1.63, 63, 1.84, N, 71, 0.51, 7, 4, 7],
    ['santiago-luna', 'Santiago Luna', 'Сантьяго Луна', 'BorderBoy', 'BW', 'NR', 'USA', 22, '9-1-0', 69, 74, 'Orthodox', 6.23, 45, 3.25, 64, 1.57, N, 57, 0.63, 3, 4, 2],
    ['junior-tafa', 'Junior Tafa', 'Джуниор Тафа', 'The Juggernaut', 'LHW', 'NR', 'AUS', 29, '8-6-0', 75, 75, 'Orthodox', 3.53, 52, 2.70, 52, 0.00, N, 73, 0.00, 8, 0, 0],
    ['king-green', 'King Green', 'Кинг Грин', 'King', 'LW', 'NR', 'USA', 40, '36-19-1', 70, 71, 'Orthodox', 6.49, 53, 3.69, 62, 1.30, 9, 72, 0.30, 13, 10, 13],
    ['jeremy-stephens', 'Jeremy Stephens', 'Джереми Стивенс', "Lil' Heathen", 'LW', 'NR', 'USA', 40, '29-23-0', 68.5, 71, 'Orthodox', 3.13, 41, 3.25, 58, 1.10, 35, 62, 0.40, 19, 2, 8],
    ['cub-swanson', 'Cub Swanson', 'Каб Суонсон', '', 'FW', 'NR', 'USA', 42, '31-14-0', 68, 70, 'Orthodox', 4.84, 52, 3.99, 59, 1.00, 21, 64, 0.39, 15, 4, 12],
    ['nate-landwehr', 'Nate Landwehr', 'Нейт Ландвер', 'The Train', 'LW', 'NR', 'USA', 38, '18-9-0', 69, 72, 'Orthodox', 5.38, 45, 6.18, 51, 0.69, N, 70, 0.69, 9, 2, 7],
    ['alexa-grasso', 'Alexa Grasso', 'Алекса Грассо', '', 'WFLW', 2, 'MEX', 33, '18-5-1', 65, 66, 'Orthodox', 4.19, 41, 3.78, 60, 0.38, 6, 55, 0.63, 5, 2, 11],
    ['maycee-barber', 'Maycee Barber', 'Мэйси Барбер', 'The Future', 'WFLW', 7, 'USA', 28, '15-3-0', 65, 65, 'Switch', 4.56, 53, 2.78, 55, 1.56, N, 52, 0.09, 6, 2, 7],
    ['michael-chiesa', 'Michael Chiesa', 'Майкл Кьеза', 'Maverick', 'WW', 'NR', 'USA', 38, '20-7-0', 73, 75.5, 'Southpaw', 2.02, 41, 1.73, 58, 3.11, 19, 66, 1.04, 0, 13, 7],
    ['niko-price', 'Niko Price', 'Нико Прайс', 'The Hybrid', 'WW', 'NR', 'USA', 37, '17-11-0', 72, 76, 'Orthodox', 5.29, 44, 5.51, 48, 1.05, 10, 52, 0.61, 11, 3, 3],
    ['lerryan-douglas', 'Lerryan Douglas', 'Лерриан Дуглас', 'Gunslinger', 'FW', 'NR', 'BRA', 31, '14-6-0', 69, 72, 'Orthodox', 6.42, 60, 4.75, 56, 0.00, N, N, 0.00, 8, 3, 3],
    ['julian-erosa', 'Julian Erosa', 'Джулиан Эроса', 'Juicy J', 'FW', 'NR', 'USA', 37, '32-14-0', 73, 74.5, 'Southpaw', 6.22, 48, 6.31, 49, 1.72, 7, 62, 0.71, 13, 14, 5],
    ['daniel-zellhuber', 'Daniel Zellhuber', 'Даниэль Зельхубер', 'Golden Boy', 'LW', 'NR', 'MEX', 27, '15-4-0', 73, 77, 'Switch', 5.45, 38, 6.17, 55, 0.14, N, 82, 0.28, 7, 3, 5],
    ['edgar-chairez', 'Édgar Cháirez', 'Эдгар Чаирес', 'Puro Chicali', 'FLW', 'NR', 'MEX', 30, '14-7-0', 67, 71, 'Orthodox', 3.78, 46, 4.64, 52, 0.00, N, 50, 1.37, 4, 9, 1],
    ['felipe-bunes', 'Felipe Bunes', 'Фелипе Бунес', 'Felipinho', 'FLW', 'NR', 'BRA', 36, '14-9-0', 67, 69, 'Orthodox', 3.17, 46, 4.57, 47, 1.08, 17, 40, 1.44, 3, 9, 2],
    ['imanol-rodriguez', 'Imanol Rodriguez', 'Иманол Родригес', 'Himan', 'FLW', 'NR', 'MEX', 26, '8-0-0', 64, 64.5, 'Orthodox', 5.84, 52, 2.17, 62, 2.04, 25, N, 0.00, 7, 1, 0],
    ['kevin-borjas', 'Kevin Borjas', 'Кевин Борхас', 'El Gallo Negro', 'FLW', 'NR', 'PER', 28, '11-6-0', 65, 68, 'Orthodox', 3.70, 43, 5.44, 50, 0.00, N, 70, 0.00, 8, 0, 3],
    ['angel-pacheco', 'Angel Pacheco', 'Анхель Пачеко', '', 'BW', 'NR', 'USA', 34, '7-4-0', 68, 70, 'Orthodox', 7.58, 36, 10.56, 42, 0.33, N, 17, 0.00, 5, 2, 0],
    ['tallison-teixeira', 'Tallison Teixeira', 'Таллисон Тейшейра', 'Xicao', 'HW', 'NR', 'BRA', 26, '9-2-0', 79, 83, 'Orthodox', 4.09, 53, 2.72, 47, 1.33, N, N, 0.00, 7, 1, 2],
    ['tai-tuivasa', 'Tai Tuivasa', 'Тай Туиваса', 'Bam Bam', 'HW', 'NR', 'AUS', 33, '15-11-0', 74, 75, 'Southpaw', 3.25, 48, 4.36, 44, 0.09, N, 56, 0.00, 14, 0, 1],
    ['jamie-mullarkey', 'Jamie Mullarkey', 'Джейми Малларки', 'Hooligan', 'LW', 'NR', 'AUS', 32, '18-9-0', 72, 74, 'Orthodox', 4.10, 47, 4.28, 54, 2.46, N, 71, 0.12, 10, 3, 5],
    ['natalia-silva', 'Natália Silva', 'Наталия Силва', '', 'WFLW', 'C', 'BRA', 29, '21-5-1', 64, 65, 'Southpaw', 4.72, 46, 2.66, 63, 0.70, 13, 90, 0.00, 5, 7, 8],
    ['rose-namajunas', 'Rose Namajunas', 'Роуз Намаюнас', 'Thug', 'WFLW', 6, 'USA', 34, '15-8-0', 65, 65, 'Orthodox', 3.50, 41, 3.38, 64, 1.47, 27, 62, 0.35, 2, 6, 7],
    ['henry-cejudo', 'Henry Cejudo', 'Генри Сехудо', 'Triple C', 'BW', 'NR', 'USA', 39, '16-6-0', 64, 64, 'Orthodox', 3.83, 47, 3.84, 57, 1.78, 22, 72, 0.14, 8, 0, 8],
    ['valentina-shevchenko', 'Valentina Shevchenko', 'Валентина Шевченко', 'Bullet', 'WFLW', 1, 'KGZ', 38, '26-4-1', 65, 67, 'Southpaw', 3.04, 53, 2.00, 64, 2.65, 12, 76, 0.29, 8, 7, 11],
    ['zhang-weili', 'Zhang Weili', 'Чжан Вэйли', 'Magnum', 'WSW', 1, 'CHN', 37, '26-4-0', 64, 63, 'Switch', 4.66, 53, 2.63, 53, 1.96, N, 64, 0.45, 11, 8, 7],
    ['beneil-dariush', 'Beneil Dariush', 'Бенейл Дариуш', '', 'LW', 'NR', 'IRN', 37, '23-8-1', 70, 72, 'Southpaw', 3.74, 49, 2.63, 57, 2.21, 10, 83, 0.81, 5, 8, 10],
    ['geoff-neal', 'Geoff Neal', 'Джефф Нил', 'Handz of Steel', 'WW', 'NR', 'USA', 35, '16-8-0', 71, 75, 'Southpaw', 5.02, 51, 5.50, 57, 0.54, N, 88, 0.11, 10, 2, 4],
    ['michael-page', 'Michael Page', 'Майкл Пейдж', 'Venom', 'MW', 'NR', 'GBR', 39, '26-3-0', 75, 79, 'Switch', 2.04, 57, 1.36, 63, 0.16, N, 65, 0.16, 13, 3, 10],
    ['kai-asakura', 'Kai Asakura', 'Кай Асакура', '', 'BW', 'NR', 'JPN', 32, '23-6-0', 68, 69, 'Orthodox', 3.07, 40, 3.15, 52, 0.00, N, 50, 0.00, 15, 3, 5],
    ['felipe-lima', 'Felipe Lima', 'Фелипе Лима', 'Jungle Boy', 'FW', 'NR', 'BRA', 28, '15-2-0', 66, 68, 'Orthodox', 4.09, 48, 2.77, 68, 2.13, N, 90, 0.53, 4, 3, 8]
  ];

  /* Средние по UFC — подставляются, если у бойца ещё нет UFC-статистики */
  const AVG = { slpm: 3.8, acc: 47, sapm: 3.4, def: 55, td: 1.2, sub: 0.4 };
  const DEF_H = { FLW: 66, BW: 68, FW: 69, LW: 70, WW: 72, MW: 73, LHW: 75, HW: 76, WSW: 63, WFLW: 65, WBW: 67 };
  const build = UFC._buildFighterRow;
  if (!build) return;
  const have = new Set(UFC.FIGHTERS.map((f) => f.id));
  UFC.EN_NOTES = UFC.EN_NOTES || {};

  /* Добавляет бойца из строки формата ROWS. auto — профиль завёл скрипт обновления
     (src/data/fighters-auto.json): статистики UFC у такого бойца в базе нет. */
  function addRow(src, auto) {
    if (have.has(src[0])) return null;
    const row = src.slice();
    const est = row[12] == null; // нет UFC-статистики
    if (est) { row[12] = AVG.slpm; row[13] = AVG.acc; row[14] = AVG.sapm; row[15] = AVG.def; row[16] = AVG.td; row[19] = AVG.sub; }
    const wins = +row[8].split('-')[0];
    if (row[20] == null) { row[20] = Math.round(wins * 0.45); row[21] = Math.round(wins * 0.25); row[22] = wins - row[20] - row[21]; }
    // рост/размах, которых нет на ufc.com: модель берёт типичный рост дивизиона и размах = рост,
    // но в интерфейсе они помечаются как неизвестные (imp) и показываются «—»
    const impPhys = [];
    if (row[9] == null) { row[9] = DEF_H[row[4]] || 70; impPhys.push('h'); }
    if (row[10] == null) { row[10] = row[9]; impPhys.push('reach'); }
    // точность тейкдаунов ufc.com часто показывает 0–5% при десятках попыток — не доверяем
    if (row[17] != null && row[17] <= 5 && row[16] > 0.3) row[17] = null;
    const age = row[7];
    if (age == null) row[7] = 30;
    const built = build(row);
    const fighter = built.fighter;
    let notesEn = built.notesEn;
    if (age == null) fighter.born = null;
    // у дебютанта все статы — средние UFC: для интерфейса они неизвестны
    const impStats = est ? ['slpm', 'acc', 'sapm', 'def', 'td', 'tdAcc', 'tdDef', 'sub'] : [];
    const imp = [...new Set([...(fighter.imp || []), ...impStats, ...impPhys])];
    if (imp.length) fighter.imp = imp;
    fighter.card = true;
    if (est) {
      fighter.est = true;
      // заметки «UFC: N ударов в минуту…» и «Тейкдауны…» собраны из подставленных средних —
      // реальных цифр у дебютанта нет, поэтому убираем их (RU и EN выровнены по индексу)
      const keep = fighter.notes.map(([c]) => c !== 'lead' && c !== 'td');
      fighter.notes = fighter.notes.filter((_, i) => keep[i]);
      notesEn = notesEn.filter((_, i) => keep[i]);
      if (auto) {
        fighter.notes.unshift(['game', 'Профиль добавлен автоматически по ESPN и ufc.com, статистики UFC в базе пока нет: в модели средние значения UFC, поэтому прогноз с этим бойцом менее надёжен.']);
        notesEn.unshift('Profile added automatically from ESPN and ufc.com; there are no UFC stats in the database yet: the model uses UFC averages, so forecasts involving this fighter are less reliable.');
      } else {
        fighter.notes.unshift(['game', 'Дебют или нет статистики на ufc.com: в модели средние значения UFC, поэтому прогноз с этим бойцом осторожнее и менее надёжен.']);
        notesEn.unshift('UFC debut or no ufc.com stats yet: the model uses UFC averages, so forecasts involving this fighter are more cautious and less reliable.');
      }
    }
    UFC.FIGHTERS.push(fighter);
    UFC.EN_NOTES[fighter.id] = notesEn;
    have.add(fighter.id);
    return fighter;
  }
  ROWS.forEach((src) => addRow(src, false));

  /* Бойцы из src/data/fighters-auto.json (их заводит scripts/update-fights.js):
     { id, name, ru, ruAuto, nick, div, country, dob: 'YYYY-MM-DD'|null, rec: 'W-L-D',
       h, reach (дюймы, null — неизвестно), stance, sources }
     Способы побед неизвестны (0-0-0), статы — средние UFC с пометкой «нет данных». */
  UFC._addAutoFighters = (list) => (list || []).forEach((x) => {
    if (!x || !x.id || have.has(x.id)) return;
    let age = null;
    if (x.dob) {
      const [y, m, d] = x.dob.split('-').map(Number), now = new Date();
      age = now.getFullYear() - y - ((now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) ? 1 : 0);
    }
    const f = addRow([x.id, x.name, x.ru || x.name, x.nick || '', x.div, 'NR', x.country || '', age, x.rec,
      x.h == null ? null : x.h, x.reach == null ? null : x.reach, x.stance,
      null, null, null, null, null, null, null, null, 0, 0, 0], true);
    if (!f) return;
    f.auto = true;
    if (x.ruAuto) f.ruAuto = true;
    if (x.dob) { f.dob = x.dob; f.born = +x.dob.slice(0, 4); }
  });
})();
