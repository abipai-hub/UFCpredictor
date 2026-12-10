/* =====================================================================
   UFC Predictor — Octagon Buzz / Social Pulse
   ---------------------------------------------------------------------
   ВАЖНО: все посты смоделированы для демо — это стилизация «в характере»
   персонажа, а не реальные публикации. В UI каждый пост помечен SIM.
   Для продакшена замените массив POSTS на ответ реального API.

   AUTHORS  — кто пишет: name, handle, role (fighter|manager|insider),
              fighter — id бойца, если автор сам боец (берётся аватар)
   POSTS    — author, tag (trash|callout|camp|intel), ago,
              text — оригинал (EN), ru — перевод для русской версии,
              about — id бойцов, к которым относится пост,
              matchup — id из UFC.MATCHUPS (необязательно)
   ===================================================================== */
window.UFC = window.UFC || {};

UFC.BUZZ_SIMULATED = true;

UFC.AUTHORS = {
  topuria:   { name: 'Ilia Topuria',        handle: '@Topuriailia',       role: 'fighter', fighter: 'ilia-topuria' },
  tsarukyan: { name: 'Arman Tsarukyan',     handle: '@ArmanUfc',          role: 'fighter', fighter: 'arman-tsarukyan' },
  gaethje:   { name: 'Justin Gaethje',      handle: '@Justin_Gaethje',    role: 'fighter', fighter: 'justin-gaethje' },
  oliveira:  { name: 'Charles Oliveira',    handle: '@CharlesDoBronxs',   role: 'fighter', fighter: 'charles-oliveira' },
  lopes:     { name: 'Diego Lopes',         handle: '@diegolopesmma',     role: 'fighter', fighter: 'diego-lopes' },
  chimaev:   { name: 'Khamzat Chimaev',     handle: '@KChimaev',          role: 'fighter', fighter: 'khamzat-chimaev' },
  strickland:{ name: 'Sean Strickland',     handle: '@SStricklandMMA',    role: 'fighter', fighter: 'sean-strickland' },
  pereira:   { name: 'Alex Pereira',        handle: '@AlexPereiraUFC',    role: 'fighter', fighter: 'alex-pereira' },
  pavlovich: { name: 'Sergei Pavlovich',    handle: '@pavlovich_mma',     role: 'fighter', fighter: 'sergei-pavlovich' },
  gane:      { name: 'Ciryl Gane',          handle: '@ciryl_gane',        role: 'fighter', fighter: 'ciryl-gane' },
  aspinall:  { name: 'Tom Aspinall',        handle: '@AspinallMMA',       role: 'fighter', fighter: 'tom-aspinall' },
  ulberg:    { name: 'Carlos Ulberg',       handle: '@carlosulberg',      role: 'fighter', fighter: 'carlos-ulberg' },
  omalley:   { name: "Sean O'Malley",       handle: '@SugaSeanMMA',       role: 'fighter', fighter: 'sean-omalley' },
  merab:     { name: 'Merab Dvalishvili',   handle: '@MerabDvalishvili',  role: 'fighter', fighter: 'merab-dvalishvili' },
  paddy:     { name: 'Paddy Pimblett',      handle: '@theufcbaddy',       role: 'fighter', fighter: 'paddy-pimblett' },
  volk:      { name: 'Alexander Volkanovski', handle: '@alexvolkanovski', role: 'fighter', fighter: 'alexander-volkanovski' },
  kape:      { name: 'Manel Kape',          handle: '@manelkape',         role: 'fighter', fighter: 'manel-kape' },
  ali:       { name: 'Ali Abdelaziz', ru: 'Али Абделазиз', handle: '@AliAbdelaziz00', role: 'manager' },
  /* Инсайдеры — вымышленные аккаунты */
  wire:      { name: 'Octagon Wire',        handle: '@octagonwire',       role: 'insider' },
  ledger:    { name: 'Cage Ledger',         handle: '@cageledger',        role: 'insider' },
  tape:      { name: 'Film Room Tape',      handle: '@filmroomtape',      role: 'insider' }
};

UFC.POSTS = [
  /* UFC 335 — 12 декабря */
  { author: 'lopes', tag: 'callout', ago: '2ч', about: ['diego-lopes', 'charles-oliveira'], matchup: 'oliveira-lopes',
    ru: 'Говорят, я слишком мал для 155. Я дерусь не весами, а сердцем. 12 декабря пояс BMF уедет в Мексику. 🇲🇽',
    text: 'People say I am too small for 155. I don\'t fight with the scale, I fight with the heart. December 12, the BMF belt goes to Mexico. 🇲🇽' },
  { author: 'oliveira', tag: 'trash', ago: '4ч', about: ['charles-oliveira', 'diego-lopes'], matchup: 'oliveira-lopes',
    ru: 'Диего — воин, уважаю. Но он идёт в мой вес, в мой партер. Все знают, что бывает с теми, кто идёт в партер с До Бронксом. 🙏🏽',
    text: 'Diego is a warrior, respect. But he comes to my weight, to my ground. Everybody knows what happens when they go to the ground with Do Bronx. 🙏🏽' },
  { author: 'tape', tag: 'intel', ago: '6ч', about: ['diego-lopes', 'charles-oliveira'], matchup: 'oliveira-lopes',
    ru: 'Разбор записи: Лопес атакует со спины и любит скрэмблы — ровно там, где Оливейра опаснее всего. Если Лопес хочет сенсацию, выигрывать её нужно в стойке, а не в партере.',
    text: 'Film note: Lopes attacks from his back and loves scrambles — exactly where Oliveira is most dangerous. If Lopes wants the upset, he wins it on the feet, not on the mat.' },
  { author: 'pavlovich', tag: 'trash', ago: '5ч', about: ['sergei-pavlovich', 'alex-pereira'], matchup: 'pereira-pavlovich',
    ru: 'Перейра уже почувствовал мощь тяжёлого веса с Ганом. Со мной это случится быстрее.',
    text: 'Pereira feels heavyweight power with Gane. With me it will be faster.' },
  { author: 'pereira', tag: 'callout', ago: '7ч', about: ['alex-pereira', 'sergei-pavlovich'], matchup: 'pereira-pavlovich',
    ru: 'Одно поражение не меняет план. Тяжёлый вес. Шама. 🏹',
    text: 'One loss does not change the plan. Heavyweight. Chama. 🏹' },

  /* Lightweight */
  { author: 'gaethje', tag: 'callout', ago: '1д', about: ['justin-gaethje', 'arman-tsarukyan'], matchup: 'gaethje-tsarukyan',
    ru: 'Илии придётся заслужить его заново, как и всем остальным. Арман свою работу сделал. Погнали, малыш.',
    text: 'Ilia has to earn it back like everybody else. Arman has done the work. Let\'s go, kid.' },
  { author: 'tsarukyan', tag: 'callout', ago: '3ч', about: ['arman-tsarukyan', 'justin-gaethje'], matchup: 'gaethje-tsarukyan',
    ru: 'Руффи — в первом раунде. Теперь дайте мне чемпиона. Я переведу Джастина, и он не встанет 25 минут.',
    text: 'Ruffy — round one. Now give me the champion. I take Justin down and he will not get up for 25 minutes.' },
  { author: 'topuria', tag: 'trash', ago: '9ч', about: ['ilia-topuria', 'paddy-pimblett'], matchup: 'topuria-pimblett',
    ru: 'Одно поражение — много уроков. Я вернусь и заберу своё. Пэдди, ты много болтаешь — ты будешь первым.',
    text: 'One loss, many lessons. I come back and I take back what is mine. Paddy, you talk a lot — you will be first.' },
  { author: 'paddy', tag: 'trash', ago: '10ч', about: ['paddy-pimblett', 'ilia-topuria'], matchup: 'topuria-pimblett',
    ru: 'Отстоял пять раундов с Гейджи и попал больше него, лэд. А Илию он остановил. Посчитайте сами 😂',
    text: 'Went five rounds with Gaethje and landed more than him lad. Ilia got stopped by him. Do the maths 😂' },

  /* Welterweight / Middleweight */
  { author: 'ali', tag: 'intel', ago: '1д', about: ['islam-makhachev'], matchup: 'makhachev-morales',
    ru: '17 побед подряд. Больше, чем у Андерсона Силвы. Два дивизиона. Ну и кто теперь величайший в истории?',
    text: '17 in a row. More than Anderson Silva. Two divisions. Tell me who is the greatest of all time now.' },
  { author: 'ledger', tag: 'intel', ago: '11ч', about: ['islam-makhachev', 'ian-machado-garry'],
    ru: 'UFC 330: больше 12 минут контроля и нокдаун хайкиком — и всё равно 48-47 у одного из судей. Гэрри попадал достаточно, чтобы рассечь Ислама. Следующий претендент изучит эту запись.',
    text: 'UFC 330: 12+ minutes of control and a head-kick knockdown — and still 48-47 on one card. Garry landed enough to cut Islam. The next contender will study that tape.' },
  { author: 'strickland', tag: 'trash', ago: '2ч', about: ['sean-strickland', 'khamzat-chimaev'], matchup: 'strickland-chimaev',
    ru: 'Я же говорил. Три раунда обнимашек — и он сдулся. Реванш? Конечно. Результат будет тот же: чемпион — тот, кто делает кардио.',
    text: 'Told you. Three rounds of hugging, then he\'s done. Rematch? Sure. Same result, champ\'s still the guy who does cardio.' },
  { author: 'chimaev', tag: 'callout', ago: '4ч', about: ['khamzat-chimaev', 'sean-strickland'], matchup: 'strickland-chimaev',
    ru: 'Раздельное решение. Все всё видели. Дайте реванш — в этот раз я его финиширую. 🐺',
    text: 'Split decision. Everybody saw. Give me the rematch and I finish him this time. 🐺' },

  /* Light heavyweight / Heavyweight */
  { author: 'ulberg', tag: 'camp', ago: '2д', about: ['carlos-ulberg', 'magomed-ankalaev'], matchup: 'ulberg-ankalaev',
    ru: 'Колено крепнет с каждой неделей. Скоро вернусь к полноценным раундам в City Kickboxing. Кто бы ни был следующим — я буду готов.',
    text: 'Knee is getting stronger every week. City Kickboxing, back to full rounds soon. Whoever is next — I will be ready.' },
  { author: 'gane', tag: 'callout', ago: '1д', about: ['ciryl-gane', 'tom-aspinall'], matchup: 'gane-aspinall',
    ru: 'Бесспорный чемпион. Перейра, Хокит — готово. Том, у нашего первого боя не было концовки. Теперь пояс у меня. Приходи.',
    text: 'Undisputed champion. Pereira, Hokit — done. Tom, our first fight had no ending. Now I have the belt. Come.' },
  { author: 'aspinall', tag: 'callout', ago: '1д', about: ['tom-aspinall', 'ciryl-gane'], matchup: 'gane-aspinall',
    ru: 'Незаконченное дело. В этот раз без тычков в глаз — просто бой. Хочу вернуть свой пояс.',
    text: 'Unfinished business. No eye pokes this time, just fighting. I want my belt back.' },
  { author: 'wire', tag: 'camp', ago: '2д', about: ['ciryl-gane'], matchup: 'gane-aspinall',
    ru: 'На UFC 334 Ган выдержал 25 минут давления Хокита. Защита от тейкдаунов — по-прежнему главный вопрос перед реваншем с Аспиналлом.',
    text: 'Gane went 25 minutes with Hokit\'s pressure at UFC 334. Takedown defence still the question everyone asks before an Aspinall rematch.' },

  /* Bantam / Feather / Fly */
  { author: 'merab', tag: 'callout', ago: '3ч', about: ['merab-dvalishvili', 'petr-yan'],
    ru: '48-47 трижды. Так близко. Я не останавливаюсь. Вернусь и пробьюсь обратно победами. 🇬🇪',
    text: '48-47 three times. So close. I don\'t stop. I come back, I win my way back. 🇬🇪' },
  { author: 'omalley', tag: 'callout', ago: '5ч', about: ['sean-omalley', 'petr-yan'], matchup: 'yan-omalley',
    ru: 'Пётр, я уже побеждал тебя однажды. Давай реванш за пояс. 🍬',
    text: 'Petr, I already beat you once. Run it back for the belt. 🍬' },
  { author: 'volk', tag: 'camp', ago: '1д', about: ['alexander-volkanovski'],
    ru: 'Лопес и Евлоев за один год. Неплохо для старика, приятель. Кто следующий? Давайте.',
    text: 'Lopes and Evloev in one year. Not bad for an old man, mate. Who\'s next? Bring \'em.' },
  { author: 'kape', tag: 'callout', ago: '8ч', about: ['manel-kape', 'joshua-van'], matchup: 'van-kape',
    ru: 'Ван победил Тайру, победил Пантожу. Теперь ему нужно победить Старбоя. Я номер один. Дайте мне этот бой.',
    text: 'Van beat Taira, beat Pantoja. Now he has to beat StarBoy. I am number one. Give me the fight.' },
  { author: 'ledger', tag: 'intel', ago: '9ч', about: ['joshua-van', 'alexandre-pantoja'], matchup: 'van-kape',
    ru: 'UFC 331: Ван — 49-46, 49-47, 50-45 против Пантожи. Две защиты за год — реванш снял любые вопросы к первой титульной победе.',
    text: 'UFC 331: Van 49-46, 49-47, 50-45 over Pantoja. Two defences in one year — the rematch removed any asterisk from the first title win.' }
];
