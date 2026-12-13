/* =====================================================================
   UFC Predictor — карды (предстоящие и прошедшие)
   ---------------------------------------------------------------------
   EVENT
     id, name, date ('YYYY-MM-DD' или null), venue
     status     'upcoming' | 'past'
     confirmed  false — демо-кард, не анонсирован официально (бейдж в UI)
     note       {ru,en} — пояснение к карду (например, деление не объявлено)
     fights     порядок не важен: UI сортирует main → co → card → prelim;
                предстоящие карды UI сортирует по дате
   FIGHT
     slot       'main' | 'co' | 'card' (основной кард) | 'prelim' (прелимы)
     a / b      id бойцов (a — красный угол)
     rounds     3 | 5,   title — титульный бой
     result     только у прошедших:
                winner (id | null при no contest), nc, method {ru,en}, round, time,
                cards  записки судей ['50-45', ...] или null (не внесены),
                stats  официальная поударная статистика { sig:[a,b], td:[a,b],
                       ctrl:[a,b], kd:[a,b] } или null — тогда UI честно пишет,
                       что цифр нет (оценок «на глаз» не вносим),
                why    {ru,en} — почему победил
     pre        прогноз, который сайт опубликовал ДО боя: { fav: id, pct, method: 'ko'|'sub'|'dec' }.
                Берётся из последней версии сайта на GitHub Pages перед турниром
                (не пересчитывается задним числом). Только бои с pre входят
                в точность модели; без pre бой не засчитывается.
     quotes     [{ who: id, phase: 'pre'|'post', pick?: {ru,en}, ru, text }]
                text — оригинал (EN), ru — перевод для русской версии.
                Цитаты СМОДЕЛИРОВАНЫ для демо и помечаются SIM.
   ===================================================================== */
window.UFC = window.UFC || {};

UFC.EVENTS = [
  /* ═════════════ ПРЕДСТОЯЩИЕ (официально анонсированы) ═════════════ */
  {
    id: 'ufc-336', name: 'UFC 336 · Van vs Kape', date: '2027-01-30', venue: 'Scotiabank Arena, Toronto', status: 'upcoming', confirmed: true,
    note: { ru: 'Деление на Main Card / Prelims UFC ещё не объявил — порядок по анонсу.', en: 'UFC has not announced the main card / prelims split yet — order follows the announcement.' },
    fights: [
      { slot: 'main', a: 'joshua-van', b: 'manel-kape', rounds: 5, title: true },
      { slot: 'co', a: 'carlos-prates', b: 'michael-morales', rounds: 5, title: true, belt: 'Interim' },
      { slot: 'card', a: 'lance-gibson-jr', b: 'michael-johnson', rounds: 3 },
      { slot: 'card', a: 'tanner-boser', b: 'jose-montanha', rounds: 3 },
      { slot: 'card', a: 'marc-andre-barriault', b: 'tresean-gore', rounds: 3 },
      { slot: 'prelim', a: 'gable-steveson', b: 'terrance-chatman', rounds: 3 },
      { slot: 'prelim', a: 'serhiy-sidey', b: 'louis-lee-scott', rounds: 3 },
      { slot: 'prelim', a: 'cam-nelson', b: 'sean-clancy-jr', rounds: 3 },
      { slot: 'prelim', a: 'julien-leblanc', b: 'vlasto-cepo', rounds: 3 }
    ]
  },
  {
    id: 'ufc-fn-dallas-2027', name: 'UFC Fight Night · Rodriguez vs Garcia', date: '2027-01-16', venue: 'American Airlines Center, Dallas', status: 'upcoming', confirmed: true,
    note: { ru: 'Деление на Main Card / Prelims UFC ещё не объявил — первые пять боёв по порядку анонса.', en: 'UFC has not announced the main card / prelims split yet — the first five bouts follow the announcement order.' },
    fights: [
      { slot: 'main', a: 'yair-rodriguez', b: 'steve-garcia', rounds: 5 },
      { slot: 'co', a: 'daniel-rodriguez', b: 'roberto-soldic', rounds: 3 },
      { slot: 'card', a: 'geoff-neal', b: 'chris-curtis', rounds: 3 },
      { slot: 'card', a: 'chidi-njokuani', b: 'ignacio-bahamondes', rounds: 3 },
      { slot: 'card', a: 'ryan-spann', b: 'louie-sutherland', rounds: 3 },
      { slot: 'prelim', a: 'kennedy-nzechukwu', b: 'elisha-ellison', rounds: 3 },
      { slot: 'prelim', a: 'gilbert-urbina', b: 'robert-valentin', rounds: 3 },
      { slot: 'prelim', a: 'alden-coria', b: 'michael-aljarouj', rounds: 3 },
      { slot: 'prelim', a: 'diego-ferreira', b: 'marquel-mederos', rounds: 3 },
      { slot: 'prelim', a: 'magomed-zaynukov', b: 'piero-guaylupo', rounds: 3 },
      { slot: 'prelim', a: 'john-garza', b: 'toshiomi-kazama', rounds: 3 },
      { slot: 'prelim', a: 'steven-asplund', b: 'gokhan-saricam', rounds: 3 },
      { slot: 'prelim', a: 'sam-hughes', b: 'karolina-kowalkiewicz', rounds: 3 }
    ]
  },
  {
    id: 'ufc-fn-apex-2027-01-23', name: 'UFC Fight Night · Brady vs Bonfim', date: '2027-01-23', venue: 'Meta APEX, Las Vegas', status: 'upcoming', confirmed: true,
    note: { ru: 'Деление на Main Card / Prelims UFC ещё не объявил — первые пять боёв по порядку анонса.', en: 'UFC has not announced the main card / prelims split yet — the first five bouts follow the announcement order.' },
    fights: [
      { slot: 'main', a: 'sean-brady', b: 'gabriel-bonfim', rounds: 5 },
      { slot: 'co', a: 'pat-sabatini', b: 'vinicius-oliveira', rounds: 3 },
      { slot: 'card', a: 'neil-magny', b: 'daniil-donchenko', rounds: 3 },
      { slot: 'card', a: 'azamat-bekoev', b: 'eric-mcconico', rounds: 3 },
      { slot: 'card', a: 'yadier-del-valle', b: 'ezra-elliot', rounds: 3 },
      { slot: 'prelim', a: 'trent-miller', b: 'nick-klein', rounds: 3 },
      { slot: 'prelim', a: 'ramon-taveras', b: 'roman-puga', rounds: 3 },
      { slot: 'prelim', a: 'jamall-emmers', b: 'ramiro-jimenez', rounds: 3 },
      { slot: 'prelim', a: 'anna-melisano', b: 'marina-spasic', rounds: 3 },
      { slot: 'prelim', a: 'ty-miller', b: 'christopher-alvidrez', rounds: 3 },
      { slot: 'prelim', a: 'smilla-sundell', b: 'melissa-mullins', rounds: 3 }
    ]
  },
  {
    id: 'ufc-fn-sydney-2027', name: 'UFC Fight Night · Salkilld vs Saint Denis', date: '2027-02-07', venue: 'Afterpay Arena, Sydney', status: 'upcoming', confirmed: true,
    note: { ru: 'UFC пока объявил пять боёв — прелимы добавим после анонса. Дата — по времени Сиднея.', en: 'UFC has announced five bouts so far — prelims will be added once announced. The date is Sydney local time.' },
    fights: [
      { slot: 'main', a: 'quillan-salkilld', b: 'benoit-saint-denis', rounds: 5 },
      { slot: 'co', a: 'bogdan-guskov', b: 'robert-whittaker', rounds: 3 },
      { slot: 'card', a: 'jonathan-micallef', b: 'sam-patterson', rounds: 3 },
      { slot: 'card', a: 'marwan-rahiki', b: 'joosang-yoo', rounds: 3 },
      { slot: 'card', a: 'kaan-ofli', b: 'joanderson-brito', rounds: 3 }
    ]
  },
  {
    id: 'ufc-fn-cleveland-2027', name: 'UFC Fight Night · Pyfer vs Nickal', date: '2027-02-13', venue: 'Rocket Arena, Cleveland', status: 'upcoming', confirmed: true,
    note: { ru: 'UFC объявил семь боёв, деление на Main Card и прелимы пока не объявлено. Порядок как в анонсе.', en: 'UFC has announced seven bouts; the main card / prelims split is not out yet. Order follows the announcement.' },
    fights: [
      { slot: 'main', a: 'joe-pyfer', b: 'bo-nickal', rounds: 5 },
      { slot: 'co', a: 'cody-garbrandt', b: 'carlos-vera', rounds: 3 },
      { slot: 'card', a: 'jovan-leka', b: 'thomas-petersen', rounds: 3 },
      { slot: 'card', a: 'taner-trembley', b: 'manolo-zecchini', rounds: 3 },
      { slot: 'card', a: 'mitch-raposo', b: 'alex-perez', rounds: 3 },
      { slot: 'prelim', a: 'sean-king-iii', b: 'ollie-schmid', rounds: 3 },
      { slot: 'prelim', a: 'cezary-oleksiejczuk', b: 'ryan-loder', rounds: 3 }
    ]
  },
  {
    /* Главный и соглавный бои — статья ufc.com от 12 дек 2026, ufcstats.com и Wikipedia.
       Остальные бои из Wikipedia (Борральо — Родригес и др.) пока ничем не подтверждены — не вносим. */
    id: 'ufc-337', name: 'UFC 337 · Strickland vs Imavov', date: '2027-02-20', venue: 'Kia Center, Orlando', status: 'upcoming', confirmed: true,
    note: { ru: 'UFC объявил главный и соглавный бои (ufc.com, 12 дек 2026). Остальной кард пока не объявлен.', en: 'UFC has announced the main and co-main events (ufc.com, Dec 12, 2026). The rest of the card is not announced yet.' },
    fights: [
      { slot: 'main', a: 'sean-strickland', b: 'nassourdine-imavov', rounds: 5, title: true },
      { slot: 'co', a: 'jorge-masvidal', b: 'mike-perry', rounds: 3 }
    ]
  },
  /* ═════════════ ПРОШЕДШИЕ · 2026 ═════════════ */
  {
    /* Итоги, способ и время — ufc.com, ufcstats.com и Wikipedia (совпадают по всем 13 боям).
       Записки судей по раундам — js/data/judges.js (ufc.com и mmadecisions.com),
       поударная статистика — js/data/fight-stats.js (ufc.com, сверена с ufcstats.com).
       Бонусы: «Бой вечера» — Яннис и Уэллмейкер, «Выступление вечера» — Лопес и Перейра.
       pre — прогнозы версии сайта 2b16096, опубликованной на GitHub Pages 12 дек 2026
       в 13:55 UTC, до начала турнира (ранние прелимы — 22:00 UTC). */
    id: 'ufc-335', name: 'UFC 335 · Oliveira vs Lopes', date: '2026-12-12', venue: 'T-Mobile Arena, Las Vegas', status: 'past', confirmed: true,
    fights: [
      { slot: 'main', a: 'charles-oliveira', b: 'diego-lopes', rounds: 5, title: false, belt: 'BMF',
        pre: { fav: 'diego-lopes', pct: 53, method: 'ko' },
        result: { winner: 'diego-lopes', method: { ru: 'KO/TKO (удар)', en: 'KO/TKO (punch)' }, round: 1, time: '0:58', cards: null, stats: null,
          why: {
            ru: 'Лопес забрал пояс BMF в первом бою в лёгком весе: нокаут ударом с дистанции на 58-й секунде, до остановки по значимым было 7–7. Бонус «Выступление вечера».',
            en: 'Lopes took the BMF belt in his first fight at lightweight: a knockout with a punch at range 58 seconds in, with significant strikes level at 7–7 before the stoppage. A Performance of the Night bonus.' } },
        quotes: [
          { who: 'charles-oliveira', phase: 'pre', pick: { ru: 'Сабмишен', en: 'Submission' },
            ru: 'Диего смелый, он выходит драться. Но в лёгком весе, в партере — это мой дом. До Бронкс!', text: 'Diego is brave, he comes to fight. But at lightweight, on the ground — this is my house. Do Bronx!' },
          { who: 'diego-lopes', phase: 'pre', pick: { ru: 'KO, 2-й раунд', en: 'KO, round 2' },
            ru: 'Я не боюсь партера с Чарльзом. Я поднимаюсь в весе ради боя с легендой — и иду его финишировать.', text: 'I am not afraid of the ground with Charles. I go up in weight to fight a legend, and I come to finish him.' }
        ] },
      { slot: 'co', a: 'alex-pereira', b: 'sergei-pavlovich', rounds: 5,
        pre: { fav: 'alex-pereira', pct: 54, method: 'ko' },
        result: { winner: 'alex-pereira', method: { ru: 'KO/TKO (удары)', en: 'KO/TKO (punches)' }, round: 2, time: '2:28', cards: null, stats: null,
          why: {
            ru: 'Во втором раунде Перейра выбил нокдаун и добил серией на 2:28. По значимым 28–25, из ударов Перейры 12 пришлись по ногам. Первая победа Перейры в тяжёлом весе и бонус «Выступление вечера».',
            en: 'In round 2 Pereira scored a knockdown and finished it with a flurry at 2:28. Significant strikes were 28–25, with 12 of Pereira\'s landing to the legs. Pereira\'s first win at heavyweight and a Performance of the Night bonus.' } },
        quotes: [
          { who: 'alex-pereira', phase: 'pre', pick: { ru: 'KO', en: 'KO' },
            ru: 'Проиграл — сделал выводы. Тяжёлый вес — всё ещё мой план. Шама.', text: 'I lost, I learned. Heavyweight is still my plan. Chama.' },
          { who: 'sergei-pavlovich', phase: 'pre', pick: { ru: 'KO, 1-й раунд', en: 'KO, round 1' },
            ru: 'Он полутяж. Один мой удар — и он почувствует тяжёлый вес.', text: 'He is light heavyweight. I hit him once — he feels heavyweight.' }
        ] },
      { slot: 'card', a: 'brandon-moreno', b: 'charles-johnson', rounds: 3,
        pre: { fav: 'brandon-moreno', pct: 84, method: 'sub' },
        result: { winner: 'brandon-moreno', method: { ru: 'Решение (единогласное)', en: 'Decision (unanimous)' }, round: 3, time: '5:00', cards: ['29-28', '29-28', '29-28'], stats: null,
          why: {
            ru: 'Джонсон взял первый раунд у всех судей, второй и третий забрал Морено: 99–56 по значимым, 3 тейкдауна из 5 и 2:10 контроля. 29-28 трижды.',
            en: 'Johnson took round 1 on every card, Moreno won rounds 2 and 3: 99–56 in significant strikes, 3 of 5 takedowns and 2:10 of control. 29-28 three times.' } } },
      { slot: 'card', a: 'king-green', b: 'jared-gordon', rounds: 3,   // кетчвейт 165 фунтов (ufc.com, Wikipedia)
        pre: { fav: 'king-green', pct: 66, method: 'dec' },
        result: { winner: 'jared-gordon', method: { ru: 'Решение (единогласное)', en: 'Decision (unanimous)' }, round: 3, time: '5:00', cards: ['29-27', '29-27', '29-27'], stats: null,
          why: {
            ru: 'Гордон перевёл 3 раза из 5 и набрал 5:41 контроля, хотя по значимым уступил 40–47. В первом раунде с Грина сняли очко за тычок в глаз, поэтому у всех трёх судей 29-27.',
            en: 'Gordon landed 3 of 5 takedowns and banked 5:41 of control, despite losing the significant strikes 40–47. Green was docked a point for an eye poke in round 1, so all three judges had it 29-27.' } } },
      { slot: 'card', a: 'damian-pinas', b: 'christopher-ewert', rounds: 3,
        pre: { fav: 'damian-pinas', pct: 77, method: 'ko' },
        result: { winner: 'damian-pinas', method: { ru: 'KO/TKO (удар)', en: 'KO/TKO (punch)' }, round: 1, time: '2:31', cards: null, stats: null,
          why: {
            ru: 'Пинас выбил нокдаун и остановил Эверта на 2:31 первого раунда. До остановки по значимым 27–19.',
            en: 'Pinas scored a knockdown and stopped Ewert at 2:31 of round 1. Significant strikes were 27–19 before the stoppage.' } } },
      /* прелимы (порядок ufc.com, 12 дек 2026) */
      { slot: 'prelim', a: 'kyler-phillips', b: 'ethyn-ewing', rounds: 3,
        pre: { fav: 'ethyn-ewing', pct: 72, method: 'ko' },
        result: { winner: 'ethyn-ewing', method: { ru: 'Решение (единогласное)', en: 'Decision (unanimous)' }, round: 3, time: '5:00', cards: ['29-28', '30-27', '29-28'], stats: null,
          why: {
            ru: 'Юинг перебил Филлипса 129–82 по значимым и защитился от всех 7 попыток перевода. Первый раунд двое судей отдали Филлипсу, Д\'Амато поставил Юингу 30-27.',
            en: 'Ewing outlanded Phillips 129–82 in significant strikes and stopped all 7 takedown attempts. Two judges gave Phillips round 1; D\'Amato had it 30-27 for Ewing.' } } },
      { slot: 'prelim', a: 'chase-hooper', b: 'chris-padilla', rounds: 3,
        pre: { fav: 'chris-padilla', pct: 63, method: 'dec' },
        result: { winner: null, nc: true, method: { ru: 'Бой не состоялся (случайный удар в пах)', en: 'No Contest (accidental low blow)' }, round: 2, time: '1:28', cards: null, stats: null,
          why: {
            ru: 'Во втором раунде Хупер случайно попал Падилье в пах, и тот не смог продолжить: бой признан несостоявшимся. До остановки Хупер вёл по значимым 23–15 и провёл 1 тейкдаун из 4.',
            en: 'In round 2 Hooper landed an accidental low blow and Padilla could not continue, so the bout was ruled a no contest. Hooper led 23–15 in significant strikes before the stoppage and landed 1 of 4 takedowns.' } } },
      { slot: 'prelim', a: 'chris-gutierrez', b: 'cody-haddon', rounds: 3,
        pre: { fav: 'cody-haddon', pct: 79, method: 'dec' },
        result: { winner: 'cody-haddon', method: { ru: 'Сабмишен (удушение сзади)', en: 'Submission (rear-naked choke)' }, round: 2, time: '1:36', cards: null, stats: null,
          why: {
            ru: 'Хэддон перевёл 4 раза из 5, набрал 4:30 контроля и во втором раунде задушил Гутьерреса сзади на 1:36.',
            en: 'Haddon landed 4 of 5 takedowns, built 4:30 of control and choked Gutierrez out from the back at 1:36 of round 2.' } } },
      /* Тафа не сделал вес: бой стал кетчвейтом 222 фунта, штраф 40% гонорара (Sherdog, Yahoo Sports, 11 дек) */
      { slot: 'prelim', a: 'quentin-pasley', b: 'junior-tafa', rounds: 3,
        pre: { fav: 'quentin-pasley', pct: 65, method: 'dec' },
        result: { winner: 'junior-tafa', method: { ru: 'KO/TKO (удар)', en: 'KO/TKO (punch)' }, round: 1, time: '3:54', cards: null, stats: null,
          why: {
            ru: 'Пэсли вёл по значимым 21–13 и перевёл 2 раза из 3, но на 3:54 первого раунда Тафа нокаутировал его ударом. Тафа перед боем не сделал вес.',
            en: 'Pasley led 21–13 in significant strikes and landed 2 of 3 takedowns, but Tafa knocked him out with a punch at 3:54 of round 1. Tafa had missed weight.' } } },
      /* ранние прелимы */
      { slot: 'prelim', a: 'jacqueline-cavalcanti', b: 'michelle-montague', rounds: 3,
        pre: { fav: 'jacqueline-cavalcanti', pct: 70, method: 'dec' },
        result: { winner: 'michelle-montague', method: { ru: 'Техн. сабмишен (кимура)', en: 'Technical submission (kimura)' }, round: 2, time: '2:20', cards: null, stats: null,
          why: {
            ru: 'Кавалканти перебивала её 37–16 по значимым, но во втором раунде Монтегю поймала кимуру в стойке: технический сабмишен на 2:20. Монтегю теперь 9-0.',
            en: 'Cavalcanti was outlanding her 37–16 in significant strikes, but in round 2 Montague caught a standing kimura for a technical submission at 2:20. Montague moves to 9-0.' } } },
      { slot: 'prelim', a: 'malcolm-wellmaker', b: 'john-yannis', rounds: 3,
        pre: { fav: 'john-yannis', pct: 55, method: 'dec' },
        result: { winner: 'john-yannis', method: { ru: 'Решение (раздельное)', en: 'Decision (split)' }, round: 3, time: '5:00', cards: ['29-28', '28-29', '29-28'], cardsFor: ['john-yannis', 'malcolm-wellmaker', 'john-yannis'], stats: null,
          why: {
            ru: 'Яннис дважды отправил Уэллмейкера в нокдаун и выиграл по значимым 103–83. Смит отдал бой Уэллмейкеру, двое других судей — Яннису: раздельное решение и бонус «Бой вечера» обоим.',
            en: 'Yannis dropped Wellmaker twice and won the significant strikes 103–83. Smith scored it for Wellmaker, the other two judges for Yannis: a split decision and a Fight of the Night bonus for both.' } } },
      { slot: 'prelim', a: 'angela-hill', b: 'shanelle-dyer', rounds: 3,
        pre: { fav: 'shanelle-dyer', pct: 77, method: 'ko' },
        result: { winner: 'angela-hill', method: { ru: 'Решение (единогласное)', en: 'Decision (unanimous)' }, round: 3, time: '5:00', cards: ['29-28', '29-28', '29-28'], stats: null,
          why: {
            ru: 'Дайер попала больше (121–97 по значимым), но первые два раунда все судьи отдали Хилл, у которой 2:49 контроля. Третий раунд за Дайер, итог 29-28 трижды.',
            en: 'Dyer landed more (121–97 in significant strikes), but every judge gave the first two rounds to Hill, who had 2:49 of control. Round 3 went to Dyer, 29-28 three times.' } } },
      { slot: 'prelim', a: 'roque-conceicao', b: 'nilson-rojas', rounds: 3,
        pre: { fav: 'nilson-rojas', pct: 53, method: 'ko' },
        result: { winner: 'roque-conceicao', method: { ru: 'Решение (единогласное)', en: 'Decision (unanimous)' }, round: 3, time: '5:00', cards: ['29-27', '29-27', '30-27'], stats: null,
          why: {
            ru: 'Консейсан выбил нокдаун, перевёл 2 раза из 4 и набрал 7:34 контроля: 84–53 по значимым. Двое судей поставили второй раунд 10-8, Уикс — 30-27.',
            en: 'Conceição scored a knockdown, landed 2 of 4 takedowns and banked 7:34 of control: 84–53 in significant strikes. Two judges scored round 2 10-8; Weeks had it 30-27.' } } }
    ]
  },
  {
    /* Итоги, способ и время — официальные данные ufc.com (турнир завершён 5 дек 2026).
       Записки судей по раундам — js/data/judges.js (mmadecisions.com, совпадают с итогами UFC),
       поударная статистика — js/data/fight-stats.js (ufc.com).
       Бонусы «Выступление вечера»: Копылов, Гэрри, Майрон Сантос, Жафел Филью. */
    id: 'ufc-fn-riyadh-2026', name: 'UFC Fight Night · Adesanya vs Kopylov', date: '2026-12-05', venue: 'The Venue, Riyadh', status: 'past', confirmed: true,
    fights: [
      { slot: 'main', a: 'israel-adesanya', b: 'roman-kopylov', rounds: 5,
        shortNotice: { who: 'roman-kopylov',
          ru: 'Шара Магомедов снялся из-за болезни за три дня до турнира; Копылов согласился на бой (по разным данным — за 48–72 часа) и сделал вес — 186 фунтов.',
          en: 'Shara Magomedov withdrew through illness three days before the event; Kopylov took the fight (reports say 48–72 hours\' notice) and made weight at 186 lbs.',
          /* brief — одна строка для карточки боя; полный текст выше — на странице боя */
          brief: { ru: 'Вышел за три дня вместо Шары Магомедова и сделал вес.', en: 'Stepped in on three days\' notice for Shara Magomedov and made weight.' } },
        result: { winner: 'roman-kopylov', method: { ru: 'Решение (единогласное)', en: 'Decision (unanimous)' }, round: 5, time: '5:00', cards: ['48-47', '49-46', '48-47'], stats: null,
          why: {
            ru: 'Замена за три дня — и победа. Адесанья взял первый раунд и перебил по объёму (114 значимых против 76, 43 из них — по ногам), но Копылов чаще попадал в голову (47–40), провёл 5 тейкдаунов из 6 и забрал 2-й, 4-й и 5-й раунды у всех судей: 48-47, 49-46, 48-47. Копылову — бонус «Выступление вечера», Адесанье — пятое поражение подряд.',
            en: 'Three days\' notice — and a win. Adesanya took round 1 and outworked him on volume (114 significant strikes to 76, 43 of them to the legs), but Kopylov landed more to the head (47–40), went 5 for 6 on takedowns and won rounds 2, 4 and 5 on every card: 48-47, 49-46, 48-47. A Performance of the Night bonus for Kopylov, a fifth straight loss for Adesanya.' } } },
      { slot: 'co', a: 'ian-machado-garry', b: 'yaroslav-amosov', rounds: 5,
        result: { winner: 'ian-machado-garry', method: { ru: 'KO/TKO (удары в партере)', en: 'KO/TKO (punches on the ground)' }, round: 4, time: '3:48', cards: null, stats: null,
          why: {
            ru: 'Амосов провёл 8 тейкдаунов из 19 и набрал 7:21 контроля, но по значимым ударам уступил 16–50. В четвёртом раунде Гэрри добил его ударами в партере на 3:48 — и бонус «Выступление вечера».',
            en: 'Amosov landed 8 of 19 takedowns and banked 7:21 of control, but lost the significant strikes 16–50. In round 4 Garry finished him with strikes on the ground at 3:48 — plus a Performance of the Night bonus.' } } },
      { slot: 'card', a: 'luke-riley', b: 'gabriel-santos', rounds: 3,
        result: { winner: 'luke-riley', method: { ru: 'Решение (единогласное)', en: 'Decision (unanimous)' }, round: 3, time: '5:00', cards: ['29-28', '29-28', '29-28'], stats: null,
          why: {
            ru: 'Сантос боролся (4 тейкдауна из 9, 4:22 контроля) и взял второй раунд, но первый и третий — за Райли: 87 значимых против 52. 29-28 у всех трёх судей, теперь он 15-0.',
            en: 'Santos wrestled (4 of 9 takedowns, 4:22 of control) and took round 2, but rounds 1 and 3 went to Riley: 87 significant strikes to 52. 29-28 on all three cards — he moves to 15-0.' } } },
      { slot: 'card', a: 'levan-chokheli', b: 'islam-dulatov', rounds: 3,
        result: { winner: 'levan-chokheli', method: { ru: 'Решение (раздельное)', en: 'Decision (split)' }, round: 3, time: '5:00', cards: ['30-27', '28-29', '29-28'], cardsFor: ['levan-chokheli', 'islam-dulatov', 'levan-chokheli'], stats: null,
          why: {
            ru: 'Нокдаун, 3 тейкдауна из 3 и 64–40 по значимым — по цифрам Чохели выиграл уверенно, но Манхардт отдал бой Дулатову. Раздельное решение: 30-27, 28-29, 29-28.',
            en: 'A knockdown, 3 of 3 takedowns and 64–40 in significant strikes — Chokheli won the numbers clearly, yet Manhardt scored it for Dulatov. A split decision: 30-27, 28-29, 29-28.' } } },
      { slot: 'card', a: 'mairon-santos', b: 'akbar-abdullaev', rounds: 3,
        result: { winner: 'mairon-santos', method: { ru: 'KO/TKO (удар ногой в голову)', en: 'KO/TKO (head kick)' }, round: 2, time: '0:44', cards: null, stats: null,
          why: {
            ru: 'Абдуллаев перебивал его (43–12 по значимым), но на 44-й секунде второго раунда Сантос попал ногой в голову. Первое поражение Акбара, у Майрона — бонус «Выступление вечера».',
            en: 'Abdullaev was outlanding him (43–12 in significant strikes), but 44 seconds into round 2 Santos landed a head kick. Akbar\'s first loss, and a Performance of the Night bonus for Mairon.' } } },
      { slot: 'card', a: 'magomed-tuchalov', b: 'ion-cutelaba', rounds: 3,
        result: { winner: 'magomed-tuchalov', method: { ru: 'Решение (раздельное)', en: 'Decision (split)' }, round: 3, time: '5:00', cards: ['28-29', '29-28', '29-28'], cardsFor: ['ion-cutelaba', 'magomed-tuchalov', 'magomed-tuchalov'], stats: null,
          why: {
            ru: 'Куцелаба выбросил вдвое больше (157 попыток против 75) и попал чаще (45–34), но Тучалов был точнее (45% против 29%) и провёл 3 тейкдауна. Двое судей из трёх — за него: раздельное решение и 8-0.',
            en: 'Cutelaba threw twice as much (157 attempts to 75) and landed more (45–34), but Tuchalov was more accurate (45% to 29%) and landed 3 takedowns. Two of three judges went his way — a split decision and 8-0.' } } },
      { slot: 'prelim', a: 'uran-satybaldiev', b: 'ivan-gnizditskiy', rounds: 3,
        result: { winner: 'uran-satybaldiev', method: { ru: 'KO/TKO (удары в партере)', en: 'KO/TKO (punches on the ground)' }, round: 2, time: '4:03', cards: null, stats: null,
          why: {
            ru: 'Сатыбалдиев перевёл 4 раза из 4 и набрал 4:18 контроля, а во втором раунде добил Гнездицкого ударами в партере за 57 секунд до гонга. Первое поражение Ивана.',
            en: 'Satybaldiev went 4 for 4 on takedowns with 4:18 of control, then finished Gnizditskiy with ground strikes 57 seconds before the horn in round 2. Ivan\'s first loss.' } } },
      { slot: 'prelim', a: 'abdul-hussein', b: 'hecher-sosa', rounds: 3,
        result: { winner: 'abdul-hussein', method: { ru: 'Решение (единогласное)', en: 'Decision (unanimous)' }, round: 3, time: '5:00', cards: ['29-28', '29-28', '29-28'], stats: null,
          why: {
            ru: 'Соса взял первый раунд у всех судей, но второй и третий — за Хуссейном: 6 тейкдаунов, 4:06 контроля и 93–65 по значимым за бой. 29-28 трижды.',
            en: 'Sosa took round 1 on every card, but rounds 2 and 3 went to Hussein: 6 takedowns, 4:06 of control and 93–65 in significant strikes over the fight. 29-28 three times.' } } },
      { slot: 'prelim', a: 'mateusz-rebecki', b: 'elves-brener', rounds: 3,
        result: { winner: 'elves-brener', method: { ru: 'KO/TKO (удары со спины)', en: 'KO/TKO (punches from back control)' }, round: 2, time: '4:01', cards: null, stats: null,
          why: {
            ru: 'Ребецкий провёл 2 тейкдауна и 4:32 контроля, но по значимым Бренер выиграл 49–13. Во втором раунде он забрал спину и добил ударами на 4:01.',
            en: 'Rębecki landed 2 takedowns and had 4:32 of control, but Brener won the significant strikes 49–13. In round 2 he took the back and finished it with punches at 4:01.' } } },
      { slot: 'prelim', a: 'modestino-rodrigues', b: 'matthieu-duclos', rounds: 3,
        result: { winner: 'matthieu-duclos', method: { ru: 'Решение (единогласное)', en: 'Decision (unanimous)' }, round: 3, time: '5:00', cards: ['29-28', '29-28', '29-28'], stats: null,
          why: {
            ru: 'У Родригеса нокдаун и первый раунд у всех судей, но второй и третий забрал Дюкло: 59–38 по значимым за бой и 6:02 контроля. 29-28 трижды.',
            en: 'Rodrigues had a knockdown and round 1 on every card, but Duclos took rounds 2 and 3: 59–38 in significant strikes over the fight and 6:02 of control. 29-28 three times.' } } },
      { slot: 'prelim', a: 'bruno-silva', b: 'jafel-filho', rounds: 3,
        result: { winner: 'jafel-filho', method: { ru: 'Сабмишен (треугольник)', en: 'Submission (triangle choke)' }, round: 1, time: '3:23', cards: null, stats: null,
          why: {
            ru: 'Силва перевёл и 1:41 контролировал сверху, но Филью закрыл треугольник снизу — сабмишен на 3:23 первого раунда и бонус «Выступление вечера».',
            en: 'Silva got the takedown and 1:41 of top control, but Filho locked up a triangle from his back — a submission at 3:23 of round 1 and a Performance of the Night bonus.' } } },
      { slot: 'prelim', a: 'pavel-andrusca', b: 'mahammadali-osmanli', rounds: 3,
        result: { winner: 'pavel-andrusca', method: { ru: 'Решение (раздельное)', en: 'Decision (split)' }, round: 3, time: '5:00', cards: ['29-28', '28-29', '29-28'], cardsFor: ['pavel-andrusca', 'mahammadali-osmanli', 'pavel-andrusca'], stats: null,
          why: {
            ru: 'Османлы попадал чаще (41–34) и выбил нокдаун, но Андруска 8 раз перевёл и провёл в контроле 9:47. Двое судей из трёх выбрали борьбу — раздельное решение и 10-0.',
            en: 'Osmanli landed more (41–34) and scored a knockdown, but Andrusca took him down 8 times and had 9:47 of control. Two of three judges rewarded the wrestling — a split decision and 10-0.' } } },
      { slot: 'prelim', a: 'marco-tulio', b: 'junyong-park', rounds: 3,
        result: { winner: 'junyong-park', method: { ru: 'Решение (раздельное)', en: 'Decision (split)' }, round: 3, time: '5:00', cards: ['29-28', '28-29', '29-28'], cardsFor: ['junyong-park', 'marco-tulio', 'junyong-park'], stats: null,
          why: {
            ru: 'Пак 6 раз перевёл (из 8 попыток) и 10:21 держал Тулио в контроле — больше двух третей боя. Манхардт всё равно отдал бой Тулио, двое других судей — Паку: раздельное решение.',
            en: 'Park took him down 6 times (from 8 attempts) and controlled Tulio for 10:21 — more than two-thirds of the fight. Manhardt still scored it for Tulio, the other two judges for Park: a split decision.' } } },
      { slot: 'prelim', a: 'anvarbek-daniyalbekov', b: 'robert-bryczek', rounds: 3,
        result: { winner: 'anvarbek-daniyalbekov', method: { ru: 'Решение (единогласное)', en: 'Decision (unanimous)' }, round: 3, time: '5:00', cards: ['30-27', '30-26', '30-27'], stats: null,
          why: {
            ru: '83–15 по значимым (33 — по ногам) и 9:51 контроля. Все раунды у всех судей, Ольссон поставил 30-26.',
            en: '83–15 in significant strikes (33 to the legs) and 9:51 of control. Every round on every card, with Ohlsson at 30-26.' } } }
    ]
  },
  {
    id: 'ufc-fn-mexico-2026', name: 'UFC Fight Night · Moreno vs Kavanagh', date: '2026-02-28', venue: 'Mexico City', status: 'past', confirmed: true,
    fights: [
      { slot: 'main', a: 'brandon-moreno', b: 'loneer-kavanagh', rounds: 5,
        shortNotice: { who: 'loneer-kavanagh',
          ru: 'Заменил травмированного Асу Алмабаева меньше чем за четыре недели; сам готовился к бою 14 марта в Лас-Вегасе.',
          en: 'Replaced the injured Asu Almabayev on less than four weeks\' notice; he had been preparing for a March 14 bout in Las Vegas.',
          brief: { ru: 'Заменил травмированного Асу Алмабаева меньше чем за месяц.', en: 'Replaced the injured Asu Almabayev on under a month\'s notice.' } },
        result: { winner: 'loneer-kavanagh', method: { ru: 'Решение (единогласное)', en: 'Decision (unanimous)' }, round: 5, time: '5:00', cards: ['49-46', '48-47', '48-47'], stats: null,
          why: {
            ru: 'Андердог на замене выиграл свой первый мейн-ивент: Кавана несколько раз потрясал Морено в стойке в ранних раундах, а клинч у сетки не дал бывшему чемпиону стабильного нападения.',
            en: 'The short-notice underdog won his first main event: Kavanagh hurt Moreno several times on the feet in the early rounds, and pinning him on the fence never gave the former champion consistent offence.' } } }
    ]
  },
  {
    id: 'ufc-fn-doha-2026', name: 'UFC Fight Night · Prochazka vs Stirling', date: '2026-11-21', venue: 'Doha, Qatar', status: 'past', confirmed: true,
    fights: [
      { slot: 'main', a: 'jiri-prochazka', b: 'navajo-stirling', rounds: 5,
        result: { winner: 'navajo-stirling', method: { ru: 'KO', en: 'KO' }, round: 2, time: '4:58', cards: null, stats: null,
          why: {
            ru: 'Непобеждённый Стирлинг нокаутировал Прохазку за две секунды до конца второго раунда и поднялся на №2 рейтинга полутяжей. Для Иржи — второе поражение подряд после боя с Ульбергом.',
            en: 'The unbeaten Stirling knocked Prochazka out two seconds before the end of round 2 and rose to #2 at light heavyweight. For Jiri it was a second straight loss after the Ulberg fight.' } } }
    ]
  },
  {
    id: 'ufc-vegas-124', name: 'UFC Vegas 124 · Cortes Acosta vs Walker', date: '2026-11-07', venue: 'Meta APEX, Las Vegas', status: 'past', confirmed: true,
    fights: [
      { slot: 'main', a: 'waldo-cortes-acosta', b: 'johnny-walker', rounds: 5,
        result: { winner: 'johnny-walker', method: { ru: 'TKO (хай-кик и добивание)', en: 'TKO (head kick and punches)' }, round: 3, time: '2:27', cards: null, stats: null,
          why: {
            ru: 'Бой попал в мейн-ивент после снятия Шона Брэди. Уокер проигрывал по ходу, но в третьем раунде отыгрался хай-киком и добиванием — «Бой вечера».',
            en: 'The bout was promoted to the main event after Sean Brady withdrew. Walker was behind, then rallied in round 3 with a head kick and punches — Fight of the Night.' } } }
    ]
  },
  {
    id: 'ufc-fn-kape-horiguchi', name: 'UFC Fight Night · Kape vs Horiguchi', date: '2026-06-20', venue: 'Meta APEX, Las Vegas', status: 'past', confirmed: true,
    fights: [
      { slot: 'main', a: 'manel-kape', b: 'kyoji-horiguchi', rounds: 5,
        result: { winner: 'manel-kape', method: { ru: 'TKO', en: 'TKO' }, round: 3, time: '2:42', cards: null, stats: null,
          why: {
            ru: 'Капе остановил Хоригути в третьем раунде — вторая подряд досрочная победа над топ-5 после нокаута Ройвала и аргумент за титульный бой с Ваном.',
            en: 'Kape stopped Horiguchi in round 3 — a second straight finish of a top-5 flyweight after knocking out Royval, and his case for a title shot against Van.' } } }
    ]
  },
  {
    id: 'ufc-fn-muhammad-bonfim', name: 'UFC Fight Night · Muhammad vs Bonfim', date: '2026-06-06', venue: 'Meta APEX, Las Vegas', status: 'past', confirmed: true,
    fights: [
      { slot: 'main', a: 'belal-muhammad', b: 'gabriel-bonfim', rounds: 5,
        result: { winner: 'gabriel-bonfim', method: { ru: 'Решение (единогласное)', en: 'Decision (unanimous)' }, round: 5, time: '5:00', cards: ['50-45', '50-45', '50-45'], stats: null,
          why: {
            ru: 'Бонфим забрал все пять раундов у всех трёх судей — бывший чемпион Белал не нашёл ответа (сейчас он №7).',
            en: 'Bonfim won all five rounds on all three cards — former champion Belal found no answer (he is now #7).' } } }
    ]
  },
  {
    id: 'ufc-fn-seattle-2026', name: 'UFC Fight Night · Adesanya vs Pyfer', date: '2026-03-28', venue: 'Climate Pledge Arena, Seattle', status: 'past', confirmed: true,
    fights: [
      { slot: 'main', a: 'israel-adesanya', b: 'joe-pyfer', rounds: 5,
        result: { winner: 'joe-pyfer', method: { ru: 'TKO (удары)', en: 'TKO (strikes)' }, round: 2, time: '4:18', cards: null, stats: null,
          why: {
            ru: 'Адесанья выиграл первый раунд в стойке (37 значимых против 9), но в конце раунда пропустил перевод. Во втором Пайфер снова положил его и добил в партере — Херб Дин остановил бой. Четвёртое поражение Адесаньи подряд и лучшая победа в карьере Пайфера.',
            en: 'Adesanya won round 1 on the feet (37 significant strikes to 9) but was taken down late in the round. In round 2 Pyfer put him down again and finished with ground and pound — Herb Dean stepped in. Adesanya\'s fourth straight loss and the best win of Pyfer\'s career.' } } }
    ]
  },
  {
    id: 'ufc-334', name: 'UFC 334', date: '2026-11-14', venue: 'Madison Square Garden, New York', status: 'past', confirmed: true,
    fights: [
      { slot: 'main', a: 'ciryl-gane', b: 'josh-hokit', rounds: 5, title: true,
        result: { winner: 'ciryl-gane', method: { ru: 'Решение (единогласное)', en: 'Decision (unanimous)' }, round: 5, time: '5:00', cards: ['48-47', '48-47', '48-47'], stats: null,
          why: {
            ru: 'Первая защита бесспорного пояса: Ган пережил безостановочный натиск Хокита и забрал близкий бой — все три судьи 48-47.',
            en: 'His first defence as undisputed champion: Gane survived Hokit\'s relentless assault and edged a close fight — 48-47 on all three cards.' } } },
      { slot: 'card', a: 'uros-medic', b: 'kevin-holland', rounds: 3,
        result: { winner: null, draw: true, method: { ru: 'Ничья (большинством судей)', en: 'Draw (majority)' }, round: 3, time: '5:00',
          cards: ['29-27', '28-28', '28-28'], cardsFor: ['uros-medic', null, null], stats: null,
          /* R1 — Холланд у двух судей, R2 — 10-9 Медичу минус очко за удар в пах = 9-9, R3 — Медич (по отчётам Cageside Press) */
          judgeRounds: [[[10, 9], [9, 9], [10, 9]], [[9, 10], [9, 9], [10, 9]], [[9, 10], [9, 9], [10, 9]]],
          why: {
            ru: 'Скандальная ничья: Холланд взял первый раунд, Медич — третий, но во втором у Медича сняли очко за повторный удар в пах, и раунд стал 9-9. Два судьи — 28-28, один — 29-27 Медичу. Брюс Баффер сначала зачитал записки неверно, Дана Уайт назвал итог «безумным».',
            en: 'A controversial draw: Holland took round 1, Medić took round 3, but Medić lost a point in round 2 for a repeat low blow, making it 9-9. Two judges had 28-28, one had 29-27 Medić. Bruce Buffer first misread the cards, and Dana White called the result "insane".' } } }
    ]
  },
  {
    id: 'ufc-333', name: 'UFC 333', date: '2026-10-24', venue: 'Etihad Arena, Abu Dhabi', status: 'past', confirmed: true,
    fights: [
      { slot: 'main', a: 'alexander-volkanovski', b: 'movsar-evloev', rounds: 5, title: true,
        result: { winner: 'alexander-volkanovski', method: { ru: 'TKO (удары)', en: 'TKO (strikes)' }, round: 2, time: '4:54', cards: null, stats: null,
          why: {
            ru: 'Первое поражение Евлоева в карьере. Волкановски не дал непобеждённому борцу навязать контроль и закончил бой на исходе второго раунда — вторая защита пояса за 2026 год.',
            en: 'Evloev\'s first career loss. Volkanovski kept the unbeaten wrestler from imposing control and finished him late in round 2 — his second title defence of 2026.' } } },
      { slot: 'co', a: 'petr-yan', b: 'merab-dvalishvili', rounds: 5, title: true,
        result: { winner: 'petr-yan', method: { ru: 'Решение (единогласное)', en: 'Decision (unanimous)' }, round: 5, time: '5:00', cards: ['48-47', '48-47', '48-47'], stats: null,
          why: {
            ru: 'Трилогия оказалась самой близкой из трёх: все судьи дали 48-47. Ян снова выиграл достаточно разменов, чтобы темп Мераба не превратился в раунды, и сохранил пояс.',
            en: 'The trilogy was the closest of the three: every judge had it 48-47. Yan again won enough exchanges that Merab\'s pace never turned into rounds, and he kept the belt.' } } }
    ]
  },
  {
    id: 'ufc-331', name: 'UFC 331', date: '2026-09-19', venue: 'Crypto.com Arena, Los Angeles', status: 'past', confirmed: true,
    fights: [
      { slot: 'main', a: 'joshua-van', b: 'alexandre-pantoja', rounds: 5, title: true,
        result: { winner: 'joshua-van', method: { ru: 'Решение (единогласное)', en: 'Decision (unanimous)' }, round: 5, time: '5:00', cards: ['49-46', '49-47', '50-45'], stats: null,
          why: {
            ru: 'Реванш после травмы Пантожи в первом бою: Ван выиграл единогласным решением (49-46, 49-47, 50-45) и провёл вторую защиту.',
            en: 'A rematch after Pantoja\'s injury in their first fight: Van won a unanimous decision (49-46, 49-47, 50-45) for his second defence.' } } },
      { slot: 'co', a: 'arman-tsarukyan', b: 'mauricio-ruffy', rounds: 3,
        result: { winner: 'arman-tsarukyan', method: { ru: 'KO/TKO (локти)', en: 'KO/TKO (elbows)' }, round: 1, time: '4:56', cards: null, stats: null,
          why: {
            ru: 'Царукян закончил бой локтями за четыре секунды до гонга — последний удар отправил Руффи в нокаут. После боя Арман потребовал титульный шанс.',
            en: 'Tsarukyan finished it with elbows four seconds before the horn — the last one knocked Ruffy out. Afterwards Arman demanded the title shot.' } } }
    ]
  },
  {
    id: 'ufc-330', name: 'UFC 330', date: '2026-08-15', venue: 'Philadelphia', status: 'past', confirmed: true,
    fights: [
      { slot: 'main', a: 'islam-makhachev', b: 'ian-machado-garry', rounds: 5, title: true,
        result: { winner: 'islam-makhachev', method: { ru: 'Решение (единогласное)', en: 'Decision (unanimous)' }, round: 5, time: '5:00', cards: ['49-46', '49-46', '48-47'], stats: null,
          why: {
            ru: 'Нокдаун хай-киком во втором раунде и больше 12 минут контроля в партере. Гэрри попадал жёстко и рассёк Ислама, но 17-я победа подряд — рекорд UFC, побивший серию Андерсона Силвы.',
            en: 'A head-kick knockdown in round 2 and more than 12 minutes of ground control. Garry landed hard and cut Islam, but it was a 17th straight win — a UFC record, breaking Anderson Silva\'s streak.' } } }
    ]
  },
  {
    id: 'ufc-freedom-250', name: 'UFC Freedom 250', date: '2026-06-14', venue: 'White House, Washington, D.C.', status: 'past', confirmed: true,
    fights: [
      { slot: 'main', a: 'ilia-topuria', b: 'justin-gaethje', rounds: 5, title: true,
        result: { winner: 'justin-gaethje', method: { ru: 'TKO (остановка углом)', en: 'TKO (corner stoppage)' }, round: 4, time: '5:00', cards: null, stats: null,
          why: {
            ru: 'Апсет: Гейджи выдержал ранний натиск, перевёл бой в изнурительную драку, и угол Топурии остановил бой после четвёртого раунда. Первое поражение Илии и объединение пояса для Гейджи.',
            en: 'An upset: Gaethje survived the early storm, dragged it into a war of attrition, and Topuria\'s corner stopped it after round 4. Ilia\'s first loss and the undisputed belt for Gaethje.' } } },
      { slot: 'co', a: 'ciryl-gane', b: 'alex-pereira', rounds: 5, title: true,
        result: { winner: 'ciryl-gane', method: { ru: 'TKO (удары)', en: 'TKO (punches)' }, round: 2, time: '1:27', cards: null, stats: null,
          why: {
            ru: 'Ган сорвал попытку Перейры стать первым чемпионом в трёх весах: размер и комбинации француза доминировали, во втором раунде серия закончила бой. Временный пояс, позже — бесспорный после ухода Аспиналла.',
            en: 'Gane spoiled Pereira\'s bid to become the first three-division champion: the Frenchman\'s size and combinations dominated and a flurry ended it in round 2. Interim belt, later undisputed after Aspinall vacated.' } } }
    ]
  },
  {
    id: 'ufc-328', name: 'UFC 328', date: '2026-05-09', venue: 'Newark', status: 'past', confirmed: true,
    fights: [
      { slot: 'main', a: 'khamzat-chimaev', b: 'sean-strickland', rounds: 5, title: true,
        result: { winner: 'sean-strickland', method: { ru: 'Решение (раздельное)', en: 'Decision (split)' }, round: 5, time: '5:00', cards: ['48-47', '48-47', '47-48'], cardsFor: ['sean-strickland', 'sean-strickland', 'khamzat-chimaev'], stats: null,
          why: {
            ru: 'Стрикленд вернул пояс раздельным решением: пережил давление Чимаева и набрал достаточно раундов джебом и объёмом, чтобы два судьи из трёх отдали бой ему.',
            en: 'Strickland regained the belt by split decision: he survived Chimaev\'s pressure and banked enough rounds with the jab and volume for two of three judges.' } } },
      { slot: 'co', a: 'joshua-van', b: 'tatsuro-taira', rounds: 5, title: true,
        result: { winner: 'joshua-van', method: { ru: 'TKO (фронт-кик в корпус и удары)', en: 'TKO (front kick to the body and punches)' }, round: 5, time: '1:32', cards: null, stats: null,
          why: {
            ru: 'Тяжёлый бой и первая защита Вана: Тайра держался четыре раунда, но объём чемпиона дал остановку в пятом.',
            en: 'A hard-fought first defence for Van: Taira hung in for four rounds, but the champion\'s volume produced a stoppage in the fifth.' } } }
    ]
  },
  {
    id: 'ufc-327', name: 'UFC 327', date: '2026-04-11', venue: 'Miami', status: 'past', confirmed: true,
    fights: [
      { slot: 'main', a: 'jiri-prochazka', b: 'carlos-ulberg', rounds: 5, title: true,
        result: { winner: 'carlos-ulberg', method: { ru: 'KO (левый хук)', en: 'KO (left hook)' }, round: 1, time: '3:45', cards: null, stats: null,
          why: {
            ru: 'Бой за вакантный пояс после ухода Перейры в тяжёлый вес. Ульберг повредил колено по ходу раунда, но поймал Прохазку левым хуком.',
            en: 'A fight for the belt Pereira vacated to move up. Ulberg hurt his knee during the round but caught Prochazka with a left hook.' } } }
    ]
  },
  {
    id: 'ufc-325', name: 'UFC 325', date: '2026-02-01', venue: 'Sydney', status: 'past', confirmed: true,
    fights: [
      { slot: 'main', a: 'alexander-volkanovski', b: 'diego-lopes', rounds: 5, title: true,
        result: { winner: 'alexander-volkanovski', method: { ru: 'Решение (единогласное)', en: 'Decision (unanimous)' }, round: 5, time: '5:00', cards: ['49-46', '49-46', '50-45'], stats: null,
          why: {
            ru: 'Реванш дома в Сиднее: Волкановски снова переиграл Лопеса по очкам, на этот раз увереннее, чем в первом бою.',
            en: 'A rematch at home in Sydney: Volkanovski outpointed Lopes again, more clearly than in their first fight.' } } }
    ]
  },
  {
    id: 'ufc-324', name: 'UFC 324', date: '2026-01-24', venue: 'T-Mobile Arena, Las Vegas', status: 'past', confirmed: true,
    fights: [
      { slot: 'main', a: 'justin-gaethje', b: 'paddy-pimblett', rounds: 5, title: true,
        result: { winner: 'justin-gaethje', method: { ru: 'Решение (единогласное)', en: 'Decision (unanimous)' }, round: 5, time: '5:00', cards: ['48-47', '49-46', '49-46'],
          stats: { approx: false, sig: [144, 156] },
          why: {
            ru: 'Временный пояс в перестрелке: Пимблетт выбросил больше (156 значимых против 144), но удары Гейджи были тяжелее и чаще меняли ход раундов.',
            en: 'An interim belt in a shootout: Pimblett landed more (156 significant strikes to 144), but Gaethje\'s shots were heavier and swung more rounds.' } } }
    ]
  },

  /* ═════════════ ПРОШЕДШИЕ · 2025 ═════════════ */
  {
    id: 'ufc-323', name: 'UFC 323', date: '2025-12-06', venue: 'T-Mobile Arena, Las Vegas', status: 'past', confirmed: true,
    fights: [
      { slot: 'main', a: 'merab-dvalishvili', b: 'petr-yan', rounds: 5, title: true,
        result: { winner: 'petr-yan', method: { ru: 'Решение (единогласное)', en: 'Decision (unanimous)' }, round: 5, time: '5:00', cards: null,
          stats: null,
          why: {
            ru: 'Ян остановил главный план Мераба: большинство проходов закончились у сетки без перевода. В стойке Петр бил чище — двойки в голову и левый в корпус из левосторонней стойки, а к чемпионским раундам объём Мераба уже не превращался в контроль.',
            en: 'Yan shut down Merab\'s main plan: most of the shots ended on the fence without a takedown. On the feet Petr was cleaner — one-twos upstairs and the southpaw left to the body — and by the championship rounds Merab\'s volume no longer turned into control.' } },
        quotes: [
          { who: 'petr-yan', phase: 'post', ru: 'Я всем говорил — в этот раз всё будет иначе. Я читал его проходы с первого раунда. Пояс дома.', text: 'I told everybody — this time is different. I read his entries from the first round. Belt is home.' },
          { who: 'merab-dvalishvili', phase: 'post', ru: 'Без оправданий. Пётр сегодня был лучше. Я вернусь сильнее и хочу реванш.', text: 'No excuses. Petr was better tonight. I will come back stronger and I want the rematch.' }
        ] },
      { slot: 'co', a: 'alexandre-pantoja', b: 'joshua-van', rounds: 5, title: true,
        result: { winner: 'joshua-van', nc: false, method: { ru: 'TKO (травма)', en: 'TKO (injury)' }, round: 1, time: '0:26', cards: null,
          stats: null,
          why: {
            ru: 'Бой закончился в первом размене: Пантожа неудачно упал на руку и не смог продолжать. Ван выиграл пояс, не успев показать свой объём, — исход скорее про случай, чем про стилистику.',
            en: 'It ended in the first exchange: Pantoja landed badly on his arm and could not continue. Van won the belt before he could show his volume — the outcome says more about bad luck than about styles.' } },
        quotes: [
          { who: 'joshua-van', phase: 'post', ru: 'Не так я хотел победить. Пантожа — легенда, я хочу дать ему реванш, когда он восстановится.', text: 'Not how I wanted to win it. Pantoja is a legend — I want to give him the rematch when he\'s healthy.' }
        ] }
    ]
  },
  {
    id: 'ufc-322', name: 'UFC 322', date: '2025-11-15', venue: 'Madison Square Garden, New York', status: 'past', confirmed: true,
    fights: [
      { slot: 'main', a: 'jack-della-maddalena', b: 'islam-makhachev', rounds: 5, title: true,
        result: { winner: 'islam-makhachev', method: { ru: 'Решение (единогласное)', en: 'Decision (unanimous)' }, round: 5, time: '5:00', cards: ['50-45', '50-45', '50-45'],
          stats: null,
          why: {
            ru: 'Махачев выиграл каждый раунд одной схемой: клинч у сетки → перевод → контроль со спины. Бокс Делла Маддалены почти не включился — 66% защиты от ТД против Махачева оказалось мало, а вставания съели всю энергию для разменов.',
            en: 'Makhachev won every round with one recipe: clinch on the fence → takedown → back control. Della Maddalena\'s boxing barely switched on — 66% takedown defence was not enough against Makhachev, and the get-ups drained the energy he needed for exchanges.' } },
        quotes: [
          { who: 'islam-makhachev', phase: 'post', ru: 'Два дивизиона, два пояса. Джек очень крепкий, но борьба есть борьба — в любой весовой категории.', text: 'Two divisions, two belts. Jack is very tough, but wrestling is wrestling — in every weight class.' },
          { who: 'jack-della-maddalena', phase: 'post', ru: 'Обидно. Не смог остановить тейкдауны в начале, а потом он не дал мне вздохнуть. Возвращаюсь в зал.', text: 'Gutted. Couldn\'t stop the takedowns early and he never let me breathe. Back to the gym.' }
        ] },
      { slot: 'card', a: 'leon-edwards', b: 'carlos-prates', rounds: 3,
        result: { winner: 'carlos-prates', method: { ru: 'KO (удары)', en: 'KO (punches)' }, round: 2, time: '1:28', cards: null,
          stats: null,
          why: {
            ru: 'Пратес задавил смену стоек и нашёл дистанцию для левого прямого. Эдвардс пытался переводить, но не удержал — во втором раунде пропустил чистый удар и серию добивания.',
            en: 'Prates\' stance switches and pressure found the range for the left straight. Edwards tried to wrestle but could not hold him down — in round 2 he got caught clean and finished with follow-ups.' } },
        quotes: [
          { who: 'carlos-prates', phase: 'post', ru: 'Бывший чемпион, громкое имя — я же говорил, что Кошмар финиширует всех. Дайте мне кого-то из топ-3.', text: 'Former champion, big name — I told you the Nightmare finishes everybody. Give me a top 3 next.' }
        ] }
    ]
  },
  {
    id: 'ufc-321', name: 'UFC 321', date: '2025-10-25', venue: 'Etihad Arena, Abu Dhabi', status: 'past', confirmed: true,
    fights: [
      { slot: 'main', a: 'tom-aspinall', b: 'ciryl-gane', rounds: 5, title: true,
        result: { winner: null, nc: true, method: { ru: 'Бой не состоялся (тычок в глаз)', en: 'No Contest (eye poke)' }, round: 1, time: '4:35', cards: null,
          stats: null,
          why: {
            ru: 'Победителя нет: после непреднамеренного тычка в оба глаза Аспиналл не смог продолжить, бой признан несостоявшимся. До этого раунд был равным — Ган работал джебом на дистанции, Аспиналл искал вход.',
            en: 'No winner: after an accidental poke to both eyes Aspinall could not continue and the bout was ruled a no contest. Before that the round was even — Gane worked the jab at range, Aspinall looked for the entry.' } },
        quotes: [
          { who: 'tom-aspinall', phase: 'post', ru: 'Ничего не видел. Обидно перед фанатами. Реванш — как только глаза придут в норму.', text: 'Couldn\'t see anything. Gutted for the fans. Run it back as soon as the eyes are right.' }
        ] },
      { slot: 'card', a: 'umar-nurmagomedov', b: 'mario-bautista', rounds: 3,
        result: { winner: 'umar-nurmagomedov', method: { ru: 'Решение (единогласное)', en: 'Decision (unanimous)' }, round: 3, time: '5:00', cards: null,
          stats: null,
          why: {
            ru: 'Умар держал внешнюю позицию левши и наказывал каждый вход Баутисты прямым и ударом ногой в корпус. Скрэмблы, в которых Баутиста опасен, просто не случились.',
            en: 'Umar held outside southpaw position and punished every Bautista entry with the straight and body kick. The scrambles where Bautista is dangerous simply never happened.' } },
        quotes: [
          { who: 'umar-nurmagomedov', phase: 'post', ru: 'Чистый бой, три раунда, без урона. Теперь я хочу титульный бой.', text: 'Clean fight, three rounds, no damage. Now I want the title shot.' }
        ] }
    ]
  },
  {
    id: 'ufc-320', name: 'UFC 320', date: '2025-10-04', venue: 'T-Mobile Arena, Las Vegas', status: 'past', confirmed: true,
    fights: [
      { slot: 'main', a: 'magomed-ankalaev', b: 'alex-pereira', rounds: 5, title: true,
        result: { winner: 'alex-pereira', method: { ru: 'TKO (удары)', en: 'TKO (punches)' }, round: 1, time: '1:20', cards: null,
          stats: null,
          why: {
            ru: 'Перейра изменил план по сравнению с первым боем: сам пошёл первым номером, не дал Анкалаеву войти в клинч и прижал его к сетке. Потрясённый Анкалаев упал, добивание в партере закончило бой за полторы минуты.',
            en: 'Pereira changed the plan from the first fight: he led himself, never let Ankalaev into the clinch and pinned him on the fence. A hurt Ankalaev went down and ground strikes ended it inside a minute and a half.' } },
        quotes: [
          { who: 'alex-pereira', phase: 'post', ru: 'В первом бою он меня обнимал. Сегодня на объятия времени не было. Шама!', text: 'First fight he hugged me. Tonight no time to hug. Chama!' },
          { who: 'magomed-ankalaev', phase: 'post', ru: 'Остановили рано. Хочу трилогию.', text: 'Stoppage was early. I want the trilogy.' }
        ] },
      { slot: 'co', a: 'merab-dvalishvili', b: 'cory-sandhagen', rounds: 5, title: true,
        result: { winner: 'merab-dvalishvili', method: { ru: 'Решение (единогласное)', en: 'Decision (unanimous)' }, round: 5, time: '5:00', cards: null,
          stats: null,
          why: {
            ru: 'Мераб пять раундов шёл в ноги, не снижая темпа. Сэндхаген выигрывал отдельные эпизоды в стойке, но у сетки терял раунды один за другим.',
            en: 'Merab kept shooting for five rounds without slowing down. Sandhagen won moments on the feet, but lost the rounds one by one on the fence.' } },
        quotes: [
          { who: 'merab-dvalishvili', phase: 'post', ru: 'Кори очень опасен, но мой темп не выдерживает никто. Кто следующий? Подерусь с кем угодно.', text: 'Cory is very dangerous, but nobody can keep my pace. Who is next? I fight anyone.' }
        ] }
    ]
  },
  {
    id: 'ufc-319', name: 'UFC 319', date: '2025-08-16', venue: 'United Center, Chicago', status: 'past', confirmed: true,
    fights: [
      { slot: 'main', a: 'dricus-du-plessis', b: 'khamzat-chimaev', rounds: 5, title: true,
        result: { winner: 'khamzat-chimaev', method: { ru: 'Решение (единогласное)', en: 'Decision (unanimous)' }, round: 5, time: '5:00', cards: ['50-44', '50-44', '50-44'],
          stats: null,
          why: {
            ru: 'Все три судьи — 50-44: Чимаев перевёл в первые секунды и держал верх почти все 25 минут. Темп в пятом раунде не упал.',
            en: 'All three judges had it 50-44: Chimaev took him down in the opening seconds and held top position for almost all 25 minutes. His pace did not drop in round 5.' } },
        quotes: [
          { who: 'khamzat-chimaev', phase: 'post', ru: 'Говорили, что у Борза нет кардио. Пять раундов — и я всё равно всех разношу. Следующие — все.', text: 'They said Borz has no cardio. Five rounds, I smash. Everybody is next.' },
          { who: 'dricus-du-plessis', phase: 'post', ru: 'Отдаю должное: борьба была на другом уровне. Я исправлю это и вернусь за поясом.', text: 'Credit to him, the wrestling was on another level. I\'ll fix it and I\'ll be back for that belt.' }
        ] }
    ]
  },
  {
    id: 'ufc-317', name: 'UFC 317', date: '2025-06-28', venue: 'T-Mobile Arena, Las Vegas', status: 'past', confirmed: true,
    fights: [
      { slot: 'main', a: 'charles-oliveira', b: 'ilia-topuria', rounds: 5, title: true,
        result: { winner: 'ilia-topuria', method: { ru: 'KO (удары)', en: 'KO (punches)' }, round: 1, time: '2:27', cards: null,
          stats: null,
          why: {
            ru: 'Топурия не дал Оливейре ни одной позиции для партера: держал центр, читал входы и при первой ошибке в обороне пробил серию — левый хук стал третьим нокаутом подряд над чемпионом.',
            en: 'Topuria never gave Oliveira a grappling position: he held the centre, read the entries and on the first defensive mistake landed a combination — the left hook made it three straight knockouts of champions.' } },
        quotes: [
          { who: 'ilia-topuria', phase: 'post', ru: 'Два дивизиона, два пояса, три легенды в нокауте. Я говорил, что так и будет.', text: 'Two divisions, two belts, three legends knocked out. I told you what would happen.' },
          { who: 'charles-oliveira', phase: 'post', ru: 'Илия — феномен. Сегодня была его ночь. Я вернусь: До Бронкс никогда не останавливается.', text: 'Ilia is a phenomenon. Tonight was his night. I will be back, Do Bronx never stops.' }
        ] },
      { slot: 'co', a: 'alexandre-pantoja', b: 'kai-kara-france', rounds: 5, title: true,
        result: { winner: 'alexandre-pantoja', method: { ru: 'Сабмишен (удушение сзади)', en: 'Submission (rear-naked choke)' }, round: 3, time: '1:55', cards: null,
          stats: null,
          why: {
            ru: 'Кара-Франс выигрывал отдельные размены, но Пантожа перевёл в скрэмбл, забрал спину и задушил в третьем раунде.',
            en: 'Kara-France won some exchanges, but Pantoja dragged it into a scramble, took the back and choked him out in round 3.' } },
        quotes: [
          { who: 'alexandre-pantoja', phase: 'post', ru: 'Кай бьёт сильно, но стоит мне взять спину — спокойной ночи. Каннибал всё ещё здесь!', text: 'Kai hits hard, but once I get the back — night night. The Cannibal is still here!' }
        ] }
    ]
  }
];

/* =====================================================================
   Полные карды прошедших турниров: остальные бои Main Card (и co-main,
   если его не было выше). Источник итогов — Wikipedia / UFC.com,
   записки судей — Wikipedia / mmadecisions.com. Статистика ударов по
   этим боям не внесена (stats: null) — карта попаданий считает оценку.
   ===================================================================== */
(function () {
  const m = (ru, en) => ({ ru, en });
  const M = {
    ud: m('Решение (единогласное)', 'Decision (unanimous)'),
    sd: m('Решение (раздельное)', 'Decision (split)'),
    mdraw: m('Ничья (большинством судей)', 'Draw (majority)'),
    ko: m('KO (удары)', 'KO (punches)'),
    tko: m('TKO (удары)', 'TKO (punches)'),
    tkoPE: m('TKO (удары и локти)', 'TKO (punches and elbows)'),
    rnc: m('Сабмишен (удушение сзади)', 'Submission (rear-naked choke)')
  };
  const U3 = (c) => [c, c, c];
  /* R(победитель, метод, раунд, время, записки, why ru, why en, доп. поля) */
  const R = (winner, method, round, time, cards, ru, en, extra) =>
    Object.assign({ winner, method, round, time, cards: cards || null, stats: null, why: { ru, en } }, extra || {});
  const F = (slot, a, b, result, more) => Object.assign({ slot, a, b, rounds: 3, result }, more || {});

  const EXTRA = {
    'ufc-fn-doha-2026': [
      F('co', 'kevin-vallejos', 'aljamain-sterling', R('kevin-vallejos', M.ud, 3, '5:00', ['30-27', '30-27', '29-28'],
        'Молодой Вальехос перебил бывшего чемпиона в легчайшем на дистанции и не дал Стерлингу закрепиться в борьбе.',
        'The young Vallejos outstruck the former bantamweight champion at range and never let Sterling settle into his grappling.')),
      F('card', 'dan-hooker', 'brian-ortega', R('dan-hooker', M.ud, 3, '5:00', U3('30-27'),
        'Хукер выиграл все три раунда у всех судей: объём и работа по ногам против редкой активности Ортеги.',
        'Hooker swept all three rounds on every card: volume and leg kicks against Ortega\'s sparse output.')),
      F('card', 'kyoji-horiguchi', 'asu-almabayev', R('kyoji-horiguchi', M.ud, 3, '5:00', ['30-27', '30-27', '29-28'],
        'Хоригути после поражения от Капе вернулся в победную колонку: движение и входы-выходы не дали Алмабаеву бороться.',
        'Horiguchi bounced back from the Kape loss: his movement and in-and-out entries kept Almabayev from wrestling.')),
      F('card', 'ikram-aliskerov', 'jared-cannonier', R('ikram-aliskerov', M.ud, 3, '5:00', U3('30-27'),
        'Алискеров контролировал темп и чище попадал — уверенные 30-27 у всех трёх судей против ветерана топ-10.',
        'Aliskerov controlled the pace and landed cleaner — a clear 30-27 on all three cards against the top-10 veteran.'))
    ],
    'ufc-334': [
      F('co', 'kayla-harrison', 'amanda-nunes', R('kayla-harrison', M.rnc, 4, '1:29', null,
        'Защита пояса в легчайшем: Харрисон переборола Нуньес, забрала спину и задушила в четвёртом раунде.',
        'A bantamweight title defence: Harrison outwrestled Nunes, took the back and choked her out in round 4.'),
        { rounds: 5, title: true }),
      F('card', 'caio-borralho', 'yousri-belgaroui', R('caio-borralho', M.ud, 3, '5:00', U3('30-27'),
        'Борральо нейтрализовал ударку кикбоксера борьбой и контролем — все раунды у всех судей.',
        'Borralho neutralised the kickboxer\'s striking with wrestling and control — every round on every card.')),
      F('card', 'luis-gurule', 'bilal-hasan', R('luis-gurule', M.sd, 3, '5:00', ['29-28', '29-28', '28-29'],
        'Близкий бой, решённый одним раундом: два судьи отдали его Гуруле, один — Хасану.',
        'A close fight decided by a single round: two judges gave it to Gurule, one to Hasan.',
        { cardsFor: ['luis-gurule', 'luis-gurule', 'bilal-hasan'] }))
    ],
    'ufc-vegas-124': [
      F('co', 'tatiana-suarez', 'virna-jandiroba', R('tatiana-suarez', M.ud, 3, '5:00', ['30-27', '30-27', '29-28'],
        'Суарес задавила сильную в партере Жандиробу борьбой сверху и не дала ей начать атаки снизу.',
        'Suarez smothered the dangerous grappler Jandiroba with top wrestling and never let her attack from bottom.')),
      F('card', 'elijah-smith', 'davey-grant', R('elijah-smith', M.ko, 1, '1:00', null,
        'Быстрый нокаут: Смит поймал ветерана Гранта на первой же минуте.',
        'A quick knockout: Smith caught the veteran Grant inside the first minute.')),
      F('card', 'lucas-fernando', 'billy-elekana', R('lucas-fernando', M.ud, 3, '5:00', U3('29-28'),
        'Конкурентный бой — 29-28 у всех трёх судей в пользу Фернандо.',
        'A competitive fight — 29-28 on all three cards for Fernando.')),
      F('card', 'nina-milosevic', 'priscila-cachoeira', R('nina-milosevic', m('TKO (локти и удары)', 'TKO (elbows and punches)'), 2, '3:40', null,
        'Милошевич добила Кашоэйру локтями и ударами во втором раунде.',
        'Milošević finished Cachoeira with elbows and punches in round 2.')),
      F('prelim', 'mitch-raposo', 'marcos-degli', R('mitch-raposo', M.ud, 3, '5:00', U3('29-28'),
        'Равный бой наилегчайших: Рапосо взял два раунда из трёх у всех судей — 29-28 трижды.',
        'A close flyweight fight: Raposo took two of three rounds on every card — 29-28 three times.'))
    ],
    'ufc-333': [
      F('card', 'loneer-kavanagh', 'ramazan-temirov', R('loneer-kavanagh', M.tko, 1, '4:28', null,
        'Кавана продолжил подъём после победы над Морено — остановка в конце первого раунда.',
        'Kavanagh kept rising after the Moreno win — a stoppage late in round 1.')),
      F('card', 'alexander-volkov', 'rizvan-kuniev', R('alexander-volkov', M.ud, 3, '5:00', ['29-28', '30-27', '30-27'],
        'Волков удержал дистанцию длинными руками и защитой от переводов против борца Кунаева.',
        'Volkov held range with his reach and takedown defence against the wrestler Kuniev.')),
      F('card', 'aaron-pico', 'losene-keita', R('aaron-pico', M.tko, 1, '1:14', null,
        'Пико быстро нашёл чистый удар и закончил бой в начале первого раунда.',
        'Pico found a clean shot quickly and ended it early in round 1.'))
    ],
    'ufc-331': [
      F('card', 'patricio-pitbull', 'choi-doo-ho', R('patricio-pitbull', M.tkoPE, 1, '3:28', null,
        'Опыт Питбуля против агрессии «Корейского суперлюбителя» — остановка ударами и локтями в первом раунде.',
        'Pitbull\'s experience against the Korean\'s aggression — a stoppage with punches and elbows in round 1.')),
      F('card', 'sean-sharaf', 'gable-steveson', R('sean-sharaf', M.ko, 1, '0:12', null,
        'Апсет: олимпийский чемпион по борьбе Стивенсон пропустил первый же удар — нокаут за 12 секунд.',
        'An upset: Olympic wrestling champion Steveson walked into the first punch — knocked out in 12 seconds.')),
      F('card', 'alonzo-menifield', 'iwo-baraniewski', R('alonzo-menifield', M.sd, 3, '5:00', ['29-28', '29-28', '28-29'],
        'Раздельное решение: опыт и мощь Менифилда перевесили у двух судей из трёх.',
        'A split decision: Menifield\'s experience and power edged it on two of three cards.',
        { cardsFor: ['alonzo-menifield', 'alonzo-menifield', 'iwo-baraniewski'] }))
    ],
    'ufc-330': [
      F('co', 'mackenzie-dern', 'gillian-robertson', R('mackenzie-dern', M.ud, 5, '5:00', ['49-46', '49-46', '48-47'],
        'Первая защита пояса Дерн: в дуэли двух грэпплеров она выиграла стойку и большинство раундов.',
        'Dern\'s first title defence: in a battle of grapplers she won the striking and most of the rounds.'),
        { rounds: 5, title: true }),
      F('card', 'jalin-turner', 'kaue-fernandes', R('jalin-turner', M.ko, 1, '0:39', null,
        'Тёрнер использовал рост и размах — нокаут на 39-й секунде.',
        'Turner used his height and reach — a knockout at 0:39.')),
      F('card', 'dustin-stoltzfus', 'mansur-abdul-malik', R('dustin-stoltzfus', M.rnc, 2, '4:25', null,
        'Апсет: Штольцфус пережил ранний натиск, забрал спину и задушил Абдул-Малика во втором раунде.',
        'An upset: Stoltzfus survived the early storm, took the back and choked out Abdul-Malik in round 2.')),
      F('card', 'esteban-ribovics', 'edson-barboza', R('esteban-ribovics', M.tko, 2, '1:32', null,
        'Рибовикс переиграл ветерана Барбозу в разменах и остановил его во втором раунде.',
        'Ribovics beat the veteran Barboza in the exchanges and stopped him in round 2.'))
    ],
    'ufc-fn-kape-horiguchi': [
      F('co', 'navajo-stirling', 'ion-cutelaba', R('navajo-stirling', M.tkoPE, 2, '3:23', null,
        'Стирлинг выдержал взрывное начало Кутелабы и добил его ударами и локтями во втором раунде.',
        'Stirling weathered Cutelaba\'s explosive start and finished him with punches and elbows in round 2.')),
      F('card', 'christian-rodriguez', 'hyder-amil', R('christian-rodriguez', m('Техн. сабмишен (гильотина)', 'Technical submission (guillotine)'), 1, '3:43', null,
        'Родригес поймал гильотину на входе Амиля — Амиль потерял сознание.',
        'Rodriguez caught a guillotine as Amil came in — Amil went out.')),
      F('card', 'murtazali-magomedov', 'melsik-baghdasaryan', R('murtazali-magomedov', m('Сабмишен (твистер)', 'Submission (twister)'), 1, '1:17', null,
        'Редкий твистер в первом раунде — Магомедов забрал спину и закрутил приём.',
        'A rare twister in round 1 — Magomedov took the back and cranked it.')),
      F('card', 'vinicius-oliveira', 'andre-fili', R('vinicius-oliveira', m('TKO (локти и удары)', 'TKO (elbows and punches)'), 2, '4:56', null,
        'Оливейра остановил Фили локтями и ударами за 4 секунды до конца второго раунда.',
        'Oliveira stopped Fili with elbows and punches four seconds before the end of round 2.'))
    ],
    'ufc-freedom-250': [
      F('card', 'sean-omalley', 'aiemann-zahabi', R('sean-omalley', M.tko, 2, '4:02', null,
        'О\'Мэлли нашёл дистанцию для прямых и остановил Захаби во втором раунде.',
        'O\'Malley found his range for the straight shots and stopped Zahabi in round 2.')),
      F('card', 'josh-hokit', 'derrick-lewis', R('josh-hokit', M.tko, 2, '4:09', null,
        'Хокит выдержал мощь Льюиса и задавил его давлением — TKO во втором раунде.',
        'Hokit absorbed Lewis\'s power and overwhelmed him with pressure — TKO in round 2.')),
      F('card', 'mauricio-ruffy', 'michael-chandler', R('mauricio-ruffy', m('TKO (вертушка и удары)', 'TKO (spinning wheel kick and punches)'), 1, '4:29', null,
        'Руффи попал вертушкой с разворота и добил Чендлера.',
        'Ruffy landed a spinning wheel kick and finished Chandler.')),
      F('card', 'bo-nickal', 'kyle-daukaus', R('bo-nickal', M.tkoPE, 1, '4:34', null,
        'Никал перевёл и добил Даукауса ударами и локтями сверху.',
        'Nickal took Daukaus down and finished him with ground strikes and elbows.')),
      F('card', 'diego-lopes', 'steve-garcia', R('diego-lopes', M.ko, 2, '2:42', null,
        'Лопес нокаутировал Гарсию во втором раунде — путь к бою с Оливейрой за пояс BMF.',
        'Lopes knocked Garcia out in round 2 — the road to the BMF fight with Oliveira.'))
    ],
    'ufc-fn-muhammad-bonfim': [
      F('co', 'brendan-allen', 'edmen-shahbazyan', R('brendan-allen', M.ud, 3, '5:00', ['30-27', '30-27', '29-28'],
        'Аллен утащил бой в борьбу и не дал Шахбазяну использовать мощь в первых раундах.',
        'Allen dragged it into grappling and never let Shahbazyan use his early power.')),
      F('card', 'tom-nolan', 'fares-ziam', R('tom-nolan', M.ud, 3, '5:00', U3('29-28'),
        'Нолан чуть активнее в каждом раунде — 29-28 у всех трёх судей.',
        'Nolan was slightly busier each round — 29-28 on all three cards.')),
      F('card', 'bryce-mitchell', 'santiago-luna', R('bryce-mitchell', m('Сабмишен (треугольник руками)', 'Submission (arm-triangle choke)'), 3, '4:52', null,
        'Митчелл задушил Луну треугольником руками за 8 секунд до конца боя.',
        'Mitchell choked Luna out with an arm-triangle eight seconds from the end.')),
      F('card', 'iwo-baraniewski', 'junior-tafa', R('iwo-baraniewski', m('TKO (лоу-кик и удары)', 'TKO (leg kick and punches)'), 1, '1:25', null,
        'Барановский подбил ногу Тафы лоу-киком и добил ударами.',
        'Baraniewski chopped down Tafa\'s leg with a low kick and finished with punches.'))
    ],
    'ufc-328': [
      F('card', 'alexander-volkov', 'waldo-cortes-acosta', R('alexander-volkov', M.ud, 3, '5:00', ['30-27', '29-28', '29-28'],
        'Волков перебил Кортеса-Акосту на дистанции — джеб и удары ногами.',
        'Volkov outstruck Cortes-Acosta at range — the jab and the kicks.')),
      F('card', 'sean-brady', 'joaquin-buckley', R('sean-brady', M.ud, 3, '5:00', ['30-25', '30-25', '30-27'],
        'Брэди задавил Бакли борьбой, два судьи поставили 30-25.',
        'Brady smothered Buckley with wrestling, two judges had it 30-25.')),
      F('card', 'king-green', 'jeremy-stephens', R('king-green', M.rnc, 1, '4:20', null,
        'Грин забрал спину и задушил Стивенса в первом раунде (кетчвейт 160).',
        'Green took the back and choked Stephens out in round 1 (160-lb catchweight).'))
    ],
    'ufc-327': [
      F('co', 'paulo-costa', 'azamat-murzakanov', R('paulo-costa', m('TKO (хай-кик)', 'TKO (head kick)'), 3, '1:23', null,
        'Апсет: Коста первым нанёс непобеждённому Мурзаканову поражение — хай-кик в третьем раунде.',
        'An upset: Costa handed the unbeaten Murzakanov his first loss — a head kick in round 3.')),
      F('card', 'josh-hokit', 'curtis-blaydes', R('josh-hokit', M.ud, 3, '5:00', U3('29-28'),
        'Хокит перерабатывал Блейдса в темпе и забрал близкий бой — 29-28 у всех.',
        'Hokit outworked Blaydes on pace and took a close fight — 29-28 on all cards.')),
      F('card', 'dominick-reyes', 'johnny-walker', R('dominick-reyes', M.sd, 3, '5:00', ['29-28', '28-29', '29-28'],
        'Раздельное решение в пользу Рейеса: точнее в разменах у двух судей из трёх.',
        'A split decision for Reyes: cleaner in exchanges on two of three cards.',
        { cardsFor: ['dominick-reyes', 'johnny-walker', 'dominick-reyes'] })),
      F('card', 'cub-swanson', 'nate-landwehr', R('cub-swanson', M.tko, 1, '4:06', null,
        'Ветеран Свонсон остановил Ландвера ударами в первом раунде.',
        'The veteran Swanson stopped Landwehr with punches in round 1.'))
    ],
    'ufc-fn-seattle-2026': [
      F('co', 'alexa-grasso', 'maycee-barber', R('alexa-grasso', M.ko, 1, '2:42', null,
        'Грассо, бывшая чемпионка, нокаутировала Барбер точным ударом в первом раунде.',
        'The former champion Grasso knocked Barber out with a precise punch in round 1.')),
      F('card', 'michael-chiesa', 'niko-price', R('michael-chiesa', M.rnc, 1, '1:03', null,
        'Кьеза перевёл, забрал спину и задушил Прайса за минуту.',
        'Chiesa took Price down, took the back and choked him out in about a minute.')),
      F('card', 'lerryan-douglas', 'julian-erosa', R('lerryan-douglas', M.ko, 1, '3:33', null,
        'Дуглас нокаутировал Эросу в первом раунде.',
        'Douglas knocked Erosa out in round 1.')),
      F('card', 'yousri-belgaroui', 'mansur-abdul-malik', R('yousri-belgaroui', m('TKO (колено)', 'TKO (knee)'), 3, '3:39', null,
        'Бельгарауи остановил Абдул-Малика коленом в третьем раунде.',
        'Belgaroui stopped Abdul-Malik with a knee in round 3.'))
    ],
    'ufc-fn-mexico-2026': [
      F('co', 'david-martinez', 'marlon-vera', R('david-martinez', M.ud, 3, '5:00', U3('29-28'),
        'Мартинес дома в Мехико обыграл опытного Веру по очкам — 29-28 у всех судей.',
        'Martínez beat the veteran Vera on points at home in Mexico City — 29-28 on every card.')),
      F('card', 'king-green', 'daniel-zellhuber', R('king-green', M.tko, 2, '4:55', null,
        'Грин переиграл Цельхубера в стойке и остановил его на исходе второго раунда.',
        'Green outstruck Zellhuber and stopped him at the end of round 2.')),
      F('card', 'edgar-chairez', 'felipe-bunes', R('edgar-chairez', M.sd, 3, '5:00', ['29-28', '28-29', '29-28'],
        'Раздельное решение: два судьи отдали бой Чаиресу.',
        'A split decision: two judges gave it to Cháirez.',
        { cardsFor: ['edgar-chairez', 'felipe-bunes', 'edgar-chairez'] })),
      F('card', 'imanol-rodriguez', 'kevin-borjas', R('imanol-rodriguez', M.tko, 2, '4:21', null,
        'Родригес остановил Борхаса во втором раунде.',
        'Rodríguez stopped Borjas in round 2.')),
      F('card', 'santiago-luna', 'angel-pacheco', R('santiago-luna', M.ud, 3, '5:00', U3('30-27'),
        'Луна выиграл все раунды у всех трёх судей.',
        'Luna won every round on all three cards.'))
    ],
    'ufc-325': [
      F('co', 'benoit-saint-denis', 'dan-hooker', R('benoit-saint-denis', M.tko, 2, '4:45', null,
        'Сен-Дени задавил Хукера давлением и добил во втором раунде.',
        'Saint Denis broke Hooker with pressure and finished him in round 2.')),
      F('card', 'mauricio-ruffy', 'rafael-fiziev', R('mauricio-ruffy', M.tko, 2, '4:30', null,
        'Руффи выиграл перестрелку ударников и остановил Физиева во втором раунде.',
        'Ruffy won the strikers\' shootout and stopped Fiziev in round 2.')),
      F('card', 'tallison-teixeira', 'tai-tuivasa', R('tallison-teixeira', M.ud, 3, '5:00', U3('29-28'),
        'Тейшейра переработал Туивасу в близком бою тяжей — 29-28 у всех.',
        'Teixeira outworked Tuivasa in a close heavyweight fight — 29-28 on every card.')),
      F('card', 'quillan-salkilld', 'jamie-mullarkey', R('quillan-salkilld', m('Сабмишен (скручивание шеи)', 'Submission (neck crank)'), 1, '3:02', null,
        'Салкилд дома в Сиднее забрал спину и закончил бой скручиванием шеи.',
        'Salkilld took the back at home in Sydney and finished with a neck crank.'))
    ],
    'ufc-324': [
      F('co', 'sean-omalley', 'song-yadong', R('sean-omalley', M.ud, 3, '5:00', U3('29-28'),
        'О\'Мэлли переиграл Сун Ядуна на дистанции в трёх близких раундах.',
        'O\'Malley outpointed Song Yadong at range over three close rounds.')),
      F('card', 'waldo-cortes-acosta', 'derrick-lewis', R('waldo-cortes-acosta', M.tko, 2, '3:14', null,
        'Кортес-Акоста пережил мощь Льюиса и остановил его во втором раунде.',
        'Cortes-Acosta survived Lewis\'s power and stopped him in round 2.')),
      F('card', 'natalia-silva', 'rose-namajunas', R('natalia-silva', M.ud, 3, '5:00', U3('29-28'),
        'Силва чуть точнее Намаюнас в каждом раунде — шаг к титульному бою.',
        'Silva was slightly sharper than Namajunas in each round — a step towards a title shot.')),
      F('card', 'jean-silva', 'arnold-allen', R('jean-silva', M.ud, 3, '5:00', ['30-27', '29-28', '29-28'],
        'Жан Силва навязал Аллену свой темп и забрал решение.',
        'Jean Silva imposed his pace on Allen and took the decision.'))
    ],
    'ufc-323': [
      F('card', 'tatsuro-taira', 'brandon-moreno', R('tatsuro-taira', M.tko, 2, '2:24', null,
        'Тайра перевёл бывшего чемпиона и добил ударами сверху во втором раунде.',
        'Taira took the former champion down and finished with ground strikes in round 2.')),
      F('card', 'payton-talbott', 'henry-cejudo', R('payton-talbott', M.ud, 3, '5:00', U3('30-27'),
        'Талботт держал дистанцию против ветерана Сехудо и выиграл все раунды у всех судей.',
        'Talbott kept range against the veteran Cejudo and won every round on every card.')),
      F('card', 'jan-blachowicz', 'bogdan-guskov', R(null, M.mdraw, 3, '5:00', ['29-28', '28-28', '28-28'],
        'Ничья большинством: два судьи — 28-28, один — 29-28. Кому отдал бой третий судья, в найденных источниках не указано.',
        'A majority draw: two judges had 28-28, one had 29-28. The sources found do not say which fighter the third judge favoured.',
        { draw: true, cardsFor: ['?', null, null] }))
    ],
    'ufc-322': [
      F('co', 'valentina-shevchenko', 'zhang-weili', R('valentina-shevchenko', M.ud, 5, '5:00', U3('50-45'),
        'Шевченко выиграла все пять раундов у чемпионки минимального веса, поднявшейся в наилегчайший: 50-45 у всех судей.',
        'Shevchenko won all five rounds against the strawweight champion moving up: 50-45 on every card.'),
        { rounds: 5, title: true }),
      F('card', 'michael-morales', 'sean-brady', R('michael-morales', M.tko, 1, '3:27', null,
        'Моралес защитился от переводов и остановил Брэди ударами в первом раунде.',
        'Morales stuffed the takedowns and stopped Brady with punches in round 1.')),
      F('card', 'benoit-saint-denis', 'beneil-dariush', R('benoit-saint-denis', M.ko, 1, '0:16', null,
        'Нокаут за 16 секунд — Сен-Дени попал первым же серьёзным ударом.',
        'A 16-second knockout — Saint Denis landed the first real shot.'))
    ],
    'ufc-321': [
      F('co', 'mackenzie-dern', 'virna-jandiroba', R('mackenzie-dern', M.ud, 5, '5:00', ['48-47', '49-46', '48-47'],
        'Реванш за вакантный пояс: Дерн чаще попадала в стойке и не дала Жандиробе навязать партер.',
        'A rematch for the vacant belt: Dern landed more on the feet and kept Jandiroba from imposing her grappling.'),
        { rounds: 5, title: true }),
      F('card', 'alexander-volkov', 'jailton-almeida', R('alexander-volkov', M.sd, 3, '5:00', ['28-29', '29-28', '29-28'],
        'Волков защищался от переводов и забрал бой у двух судей из трёх.',
        'Volkov defended the takedowns and won on two of three cards.',
        { cardsFor: ['jailton-almeida', 'alexander-volkov', 'alexander-volkov'] })),
      F('card', 'azamat-murzakanov', 'aleksandar-rakic', R('azamat-murzakanov', M.tko, 1, '3:11', null,
        'Мурзаканов остановил Ракича в первом раунде.',
        'Murzakanov stopped Rakić in round 1.'))
    ],
    'ufc-320': [
      F('card', 'jiri-prochazka', 'khalil-rountree', R('jiri-prochazka', M.ko, 3, '3:04', null,
        'Прохазка пережил тяжёлые моменты и нокаутировал Раунтри в третьем раунде.',
        'Prochazka survived tough moments and knocked Rountree out in round 3.')),
      F('card', 'youssef-zalal', 'josh-emmett', R('youssef-zalal', m('Сабмишен (рычаг локтя)', 'Submission (armbar)'), 1, '1:38', null,
        'Залал поймал Эмметта на рычаг локтя в первом раунде.',
        'Zalal caught Emmett in an armbar in round 1.')),
      F('card', 'joe-pyfer', 'abus-magomedov', R('joe-pyfer', m('Сабмишен (скручивание лица)', 'Submission (face crank)'), 2, '1:46', null,
        'Пайфер закончил бой скручиванием лица во втором раунде.',
        'Pyfer finished with a face crank in round 2.'))
    ],
    'ufc-319': [
      F('co', 'lerone-murphy', 'aaron-pico', R('lerone-murphy', m('KO (локоть с разворота)', 'KO (spinning back elbow)'), 1, '3:21', null,
        'Мёрфи встретил входящего Пико локтем с разворота — нокаут в первом раунде.',
        'Murphy met the onrushing Pico with a spinning back elbow — knockout in round 1.')),
      F('card', 'carlos-prates', 'geoff-neal', R('carlos-prates', m('KO (локоть с разворота)', 'KO (spinning back elbow)'), 1, '4:59', null,
        'Пратес нокаутировал Нила локтем с разворота за секунду до гонга.',
        'Prates knocked Neal out with a spinning back elbow a second before the horn.')),
      F('card', 'michael-page', 'jared-cannonier', R('michael-page', M.ud, 3, '5:00', U3('29-28'),
        'Пейдж держал дистанцию и не дал Каннонье разогнаться — 29-28 у всех.',
        'Page kept range and never let Cannonier get going — 29-28 on every card.')),
      F('card', 'tim-elliott', 'kai-asakura', R('tim-elliott', m('Сабмишен (гильотина)', 'Submission (guillotine)'), 2, '4:39', null,
        'Эллиотт перебегал Асакуру в борьбе и задушил гильотиной во втором раунде.',
        'Elliott outscrambled Asakura and choked him with a guillotine in round 2.'))
    ],
    'ufc-317': [
      F('card', 'joshua-van', 'brandon-royval', R('joshua-van', M.ud, 3, '5:00', ['29-28', '29-28', '30-27'],
        'Ван выиграл перестрелку с Ройвалом объёмом — билет в титульный бой.',
        'Van won the shootout with Royval on volume — his ticket to a title shot.')),
      F('card', 'beneil-dariush', 'renato-moicano', R('beneil-dariush', M.ud, 3, '5:00', U3('29-28'),
        'Дариуш переборол Мойкано в близком бою — 29-28 у всех судей.',
        'Dariush edged Moicano in a close fight — 29-28 on every card.')),
      F('card', 'payton-talbott', 'felipe-lima', R('payton-talbott', M.ud, 3, '5:00', U3('29-28'),
        'Талботт работал на дистанции и забрал два раунда из трёх у всех судей.',
        'Talbott worked at range and took two of three rounds on every card.'))
    ]
  };
  UFC.EVENTS.forEach((ev) => { if (EXTRA[ev.id]) ev.fights.push(...EXTRA[ev.id]); });
})();
