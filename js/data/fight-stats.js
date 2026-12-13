/* =====================================================================
   UFC Predictor — официальная статистика прошедших боёв
   ---------------------------------------------------------------------
   Источник: ESPN Fightcenter и ufc.com (официальная статистика боя UFC);
   ссылка на источник — последнее поле строки, подпись в UI берётся из её домена.
   Каждая строка: [id события, боец X, боец Y, статы X, статы Y, url]
   статы = P(KD, sig landed, sig attempted, голова, корпус, ноги,
             TD landed, TD attempted, 'контроль м:сс')
   Статы привязаны к id бойца, поэтому порядок углов в events.js не важен.
   При загрузке app.js заменяет ими result.stats (approx: false).
   Бои, которых здесь нет, остаются с редакционной оценкой (≈).
   ===================================================================== */
window.UFC = window.UFC || {};

(function () {
  const P = (kd, sl, sa, head, body, legs, tdl, tda, ctrl) => ({ kd, sl, sa, head, body, legs, tdl, tda, ctrl });
  const E = (ev, fid) => `https://www.espn.com/mma/fightcenter/_/id/${ev}/league/ufc${fid ? '/fightId/' + fid : ''}`;
  const RIYADH = 'https://www.ufc.com/event/ufc-fight-night-december-05-2026';
  const U335 = 'https://www.ufc.com/event/ufc-335';

  UFC.FIGHT_STATS = [
    // ---------- UFC 335 · 12 дек 2026 (ufc.com, весь кард; сверено с ufcstats.com) ----------
    ['ufc-335', 'charles-oliveira', 'diego-lopes',
      P(0, 7, 13, 2, 3, 2, 0, 0, '0:00'), P(1, 7, 10, 5, 0, 2, 0, 0, '0:01'), U335],
    ['ufc-335', 'alex-pereira', 'sergei-pavlovich',
      P(1, 28, 69, 13, 3, 12, 0, 0, '0:01'), P(0, 25, 66, 21, 1, 3, 0, 2, '1:03'), U335],
    ['ufc-335', 'brandon-moreno', 'charles-johnson',
      P(0, 99, 212, 67, 24, 8, 3, 5, '2:10'), P(0, 56, 112, 35, 10, 11, 1, 1, '0:33'), U335],
    ['ufc-335', 'king-green', 'jared-gordon',
      P(0, 47, 97, 24, 19, 4, 1, 3, '2:03'), P(0, 40, 91, 24, 9, 7, 3, 5, '5:41'), U335],
    ['ufc-335', 'damian-pinas', 'christopher-ewert',
      P(1, 27, 40, 14, 6, 7, 0, 0, '0:02'), P(0, 19, 45, 10, 0, 9, 0, 0, '0:00'), U335],
    ['ufc-335', 'kyler-phillips', 'ethyn-ewing',
      P(0, 82, 252, 53, 28, 1, 0, 7, '0:10'), P(0, 129, 254, 94, 29, 6, 0, 0, '0:07'), U335],
    ['ufc-335', 'chase-hooper', 'chris-padilla',
      P(0, 23, 42, 13, 8, 2, 1, 4, '1:08'), P(0, 15, 30, 5, 0, 10, 0, 0, '0:30'), U335],
    ['ufc-335', 'chris-gutierrez', 'cody-haddon',
      P(0, 10, 27, 2, 0, 8, 0, 0, '0:00'), P(0, 12, 24, 8, 0, 4, 4, 5, '4:30'), U335],
    ['ufc-335', 'quentin-pasley', 'junior-tafa',
      P(0, 21, 36, 5, 2, 14, 2, 3, '0:42'), P(1, 13, 28, 9, 0, 4, 0, 0, '0:03'), U335],
    ['ufc-335', 'jacqueline-cavalcanti', 'michelle-montague',
      P(0, 37, 113, 22, 5, 10, 0, 0, '0:00'), P(0, 16, 68, 16, 0, 0, 1, 1, '0:42'), U335],
    ['ufc-335', 'malcolm-wellmaker', 'john-yannis',
      P(0, 83, 167, 36, 37, 10, 0, 1, '0:15'), P(2, 103, 188, 65, 16, 22, 1, 1, '0:24'), U335],
    ['ufc-335', 'angela-hill', 'shanelle-dyer',
      P(0, 97, 189, 78, 19, 0, 1, 2, '2:49'), P(0, 121, 261, 73, 33, 15, 0, 3, '0:57'), U335],
    ['ufc-335', 'roque-conceicao', 'nilson-rojas',
      P(1, 84, 177, 70, 10, 4, 2, 4, '7:34'), P(0, 53, 104, 20, 20, 13, 0, 0, '0:22'), U335],

    // ---------- UFC Saudi Arabia · 5 дек 2026 (ufc.com, весь кард) ----------
    ['ufc-fn-riyadh-2026', 'israel-adesanya', 'roman-kopylov',
      P(0, 114, 202, 40, 31, 43, 0, 0, '0:00'), P(0, 76, 159, 47, 23, 6, 5, 6, '1:52'), RIYADH],
    ['ufc-fn-riyadh-2026', 'ian-machado-garry', 'yaroslav-amosov',
      P(0, 50, 91, 26, 13, 11, 0, 0, '0:20'), P(0, 16, 70, 11, 1, 4, 8, 19, '7:21'), RIYADH],
    ['ufc-fn-riyadh-2026', 'luke-riley', 'gabriel-santos',
      P(0, 87, 167, 61, 22, 4, 0, 0, '0:00'), P(0, 52, 97, 32, 12, 8, 4, 9, '4:22'), RIYADH],
    ['ufc-fn-riyadh-2026', 'levan-chokheli', 'islam-dulatov',
      P(1, 64, 126, 42, 8, 14, 3, 3, '3:30'), P(0, 40, 105, 32, 6, 2, 0, 0, '0:17'), RIYADH],
    ['ufc-fn-riyadh-2026', 'mairon-santos', 'akbar-abdullaev',
      P(1, 12, 43, 9, 1, 2, 0, 0, '0:10'), P(0, 43, 73, 26, 13, 4, 1, 2, '0:45'), RIYADH],
    ['ufc-fn-riyadh-2026', 'magomed-tuchalov', 'ion-cutelaba',
      P(0, 34, 75, 23, 5, 6, 3, 6, '1:49'), P(0, 45, 157, 22, 16, 7, 0, 5, '1:54'), RIYADH],
    ['ufc-fn-riyadh-2026', 'uran-satybaldiev', 'ivan-gnizditskiy',
      P(0, 34, 73, 27, 2, 5, 4, 4, '4:18'), P(0, 22, 41, 11, 8, 3, 0, 0, '1:56'), RIYADH],
    ['ufc-fn-riyadh-2026', 'abdul-hussein', 'hecher-sosa',
      P(0, 93, 183, 55, 22, 16, 6, 13, '4:06'), P(0, 65, 192, 44, 9, 12, 0, 0, '0:17'), RIYADH],
    ['ufc-fn-riyadh-2026', 'mateusz-rebecki', 'elves-brener',
      P(0, 13, 28, 12, 0, 1, 2, 5, '4:32'), P(0, 49, 79, 36, 4, 9, 2, 2, '1:55'), RIYADH],
    ['ufc-fn-riyadh-2026', 'modestino-rodrigues', 'matthieu-duclos',
      P(1, 38, 122, 22, 3, 13, 1, 4, '0:46'), P(0, 59, 119, 34, 12, 13, 0, 3, '6:02'), RIYADH],
    ['ufc-fn-riyadh-2026', 'bruno-silva', 'jafel-filho',
      P(0, 5, 12, 2, 2, 1, 1, 1, '1:41'), P(0, 7, 18, 3, 4, 0, 0, 1, '0:00'), RIYADH],
    ['ufc-fn-riyadh-2026', 'pavel-andrusca', 'mahammadali-osmanli',
      P(0, 34, 78, 30, 2, 2, 8, 25, '9:47'), P(1, 41, 101, 21, 20, 0, 0, 3, '0:09'), RIYADH],
    ['ufc-fn-riyadh-2026', 'marco-tulio', 'junyong-park',
      P(0, 27, 66, 10, 16, 1, 0, 0, '0:41'), P(0, 31, 69, 30, 1, 0, 6, 8, '10:21'), RIYADH],
    ['ufc-fn-riyadh-2026', 'anvarbek-daniyalbekov', 'robert-bryczek',
      P(0, 83, 143, 42, 8, 33, 3, 7, '9:51'), P(0, 15, 52, 8, 6, 1, 1, 3, '0:24'), RIYADH],
    // ---------- 2026 ----------
    ['ufc-334', 'ciryl-gane', 'josh-hokit',
      P(0, 237, 343, 170, 63, 4, 0, 0, '0:04'), P(0, 146, 283, 138, 8, 0, 3, 30, '4:37'), E(600061400)],
    ['ufc-333', 'alexander-volkanovski', 'movsar-evloev',
      P(0, 56, 110, 48, 3, 5, 1, 2, '1:44'), P(0, 40, 65, 28, 8, 4, 3, 7, '0:50'), E(600061267)],
    ['ufc-333', 'petr-yan', 'merab-dvalishvili',
      P(0, 128, 228, 95, 18, 15, 0, 1, '0:24'), P(0, 131, 363, 100, 8, 23, 5, 58, '1:54'), E(600061267, 401911633)],
    ['ufc-331', 'joshua-van', 'alexandre-pantoja',
      P(1, 181, 305, 158, 17, 6, 0, 0, '2:13'), P(0, 147, 284, 91, 30, 26, 5, 18, '9:11'), E(600060963)],
    ['ufc-330', 'islam-makhachev', 'ian-machado-garry',
      P(1, 22, 44, 9, 3, 10, 7, 15, '12:30'), P(0, 29, 65, 7, 16, 6, 0, 0, '0:34'), E(600059185)],
    ['ufc-freedom-250', 'ilia-topuria', 'justin-gaethje',
      P(1, 97, 162, 55, 37, 5, 1, 3, '2:32'), P(0, 91, 192, 79, 8, 4, 0, 5, '1:32'), E(600058854)],
    ['ufc-328', 'khamzat-chimaev', 'sean-strickland',
      P(0, 98, 240, 52, 35, 11, 9, 13, '7:16'), P(0, 123, 312, 118, 5, 0, 0, 1, '3:01'), E(600058947)],
    ['ufc-328', 'joshua-van', 'tatsuro-taira',
      P(2, 131, 209, 118, 12, 1, 1, 2, '1:21'), P(0, 55, 151, 45, 3, 7, 8, 21, '10:38'), E(600058947, 401867610)],
    ['ufc-327', 'jiri-prochazka', 'carlos-ulberg',
      P(0, 14, 20, 6, 1, 7, 0, 0, '0:00'), P(1, 27, 42, 21, 1, 5, 0, 0, '0:04'), E(600058745)],
    ['ufc-325', 'alexander-volkanovski', 'diego-lopes',
      P(0, 98, 160, 72, 3, 23, 2, 7, '2:49'), P(0, 70, 158, 33, 17, 20, 2, 5, '1:50'), E(600057025)],
    ['ufc-324', 'justin-gaethje', 'paddy-pimblett',
      P(2, 144, 254, 120, 15, 9, 3, 3, '5:55'), P(0, 156, 311, 83, 48, 25, 0, 5, '0:48'), E(600057024)],
    ['ufc-fn-mexico-2026', 'brandon-moreno', 'loneer-kavanagh',
      P(0, 79, 168, 51, 15, 13, 0, 8, '7:20'), P(0, 97, 205, 60, 18, 19, 0, 1, '0:00'), E(600057330)],
    ['ufc-fn-seattle-2026', 'israel-adesanya', 'joe-pyfer',
      P(0, 42, 75, 22, 8, 12, 0, 2, '0:00'), P(0, 36, 70, 33, 2, 1, 2, 8, '2:44'), E(600057366)],
    ['ufc-fn-muhammad-bonfim', 'belal-muhammad', 'gabriel-bonfim',
      P(0, 86, 275, 52, 22, 12, 0, 2, '0:08'), P(0, 128, 260, 83, 11, 34, 0, 1, '0:00'), E(600058949)],
    ['ufc-fn-kape-horiguchi', 'manel-kape', 'kyoji-horiguchi',
      P(1, 19, 56, 11, 2, 6, 0, 0, '0:10'), P(0, 27, 53, 21, 4, 2, 2, 5, '4:00'), E(600059467)],
    ['ufc-vegas-124', 'waldo-cortes-acosta', 'johnny-walker',
      P(1, 40, 89, 36, 3, 1, 0, 0, '4:24'), P(1, 51, 77, 17, 11, 23, 0, 0, '0:09'), E(600061268)],
    ['ufc-fn-doha-2026', 'jiri-prochazka', 'navajo-stirling',
      P(0, 23, 45, 11, 0, 12, 0, 0, '0:18'), P(1, 48, 94, 8, 9, 31, 0, 0, '0:08'), E(600061665)],
    // ---------- 2025 ----------
    ['ufc-323', 'merab-dvalishvili', 'petr-yan',
      P(0, 134, 383, 105, 22, 7, 2, 29, '5:12'), P(0, 139, 230, 109, 17, 13, 5, 9, '2:55'), E(600056375, 401831048)],
    ['ufc-322', 'jack-della-maddalena', 'islam-makhachev',
      P(0, 18, 61, 10, 6, 2, 0, 1, '0:00'), P(0, 30, 57, 14, 6, 10, 4, 4, '19:10'), E(600055729)],
    ['ufc-321', 'tom-aspinall', 'ciryl-gane',
      P(0, 27, 39, 14, 5, 8, 0, 1, '0:00'), P(0, 30, 40, 8, 9, 13, 0, 0, '0:00'), E(600055085)],
    ['ufc-320', 'magomed-ankalaev', 'alex-pereira',
      P(0, 4, 9, 0, 3, 1, 0, 1, '0:00'), P(0, 28, 45, 21, 3, 4, 0, 0, '0:17'), E(600054473)],
    ['ufc-319', 'dricus-du-plessis', 'khamzat-chimaev',
      P(0, 13, 29, 10, 2, 1, 1, 1, '0:53'), P(0, 37, 47, 28, 3, 6, 12, 17, '21:40'), E(600054045)],
    ['ufc-317', 'charles-oliveira', 'ilia-topuria',
      P(0, 9, 16, 3, 2, 4, 0, 2, '0:21'), P(1, 21, 29, 17, 3, 1, 0, 0, '1:01'), E(600053168)]
  ];
})();
