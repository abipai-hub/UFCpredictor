/* =====================================================================
   UFC Predictor — русские формы имён, прозвищ и мест (только для RU)
   ---------------------------------------------------------------------
   NICK_RU[id]   прозвище бойца на кириллице. Устоявшиеся в русскоязычных
                 СМИ формы («Поатан», «Борз», «Пуля», «Машина»), остальные —
                 перевод или транслитерация. В EN показывается f.nick.
   VENUE_RU      площадка турнира: бренды арен остаются как есть,
                 города и известные места — по-русски.
   RU_NAMES      (+) судьи и имена из официальных рейтингов вне ростера.
   ===================================================================== */
window.UFC = window.UFC || {};

UFC.NICK_RU = {
  'joshua-van': 'Бесстрашный', 'alexandre-pantoja': 'Каннибал', 'brandon-royval': 'Ро Дог', 'manel-kape': 'Старбой',
  'petr-yan': 'Без пощады', 'merab-dvalishvili': 'Машина', 'sean-omalley': 'Сага', 'cory-sandhagen': 'Сэндмэн',
  'alexander-volkanovski': 'Великий', 'max-holloway': 'Благословенный', 'jean-silva': 'Лорд', 'ilia-topuria': 'Эль Матадор',
  'arman-tsarukyan': 'Ахалкалакец', 'charles-oliveira': 'До Бронкс', 'justin-gaethje': 'Хайлайт', 'paddy-pimblett': 'Бэдди',
  'belal-muhammad': 'Запомни имя', 'shavkat-rakhmonov': 'Номад', 'ian-machado-garry': 'Будущее', 'khamzat-chimaev': 'Борз',
  'dricus-du-plessis': 'Стиллнокс', 'nassourdine-imavov': 'Снайпер', 'sean-strickland': 'Тарзан', 'caio-borralho': 'Прирождённый',
  'paulo-costa': 'Боррачинья', 'alex-pereira': 'Поатан', 'jiri-prochazka': 'Би-Джей-Пи', 'carlos-ulberg': 'Чёрный ягуар',
  'dominick-reyes': 'Опустошитель', 'ciryl-gane': 'Бон Гамен', 'alexander-volkov': 'Драго', 'curtis-blaydes': 'Бритва',
  'brandon-moreno': 'Малыш-убийца', 'kai-kara-france': 'Не моргай', 'song-yadong': 'Кунг-фу Кид', 'lerone-murphy': 'Чудо',
  'aljamain-sterling': 'Фанк Мастер', 'mateusz-gamrot': 'Геймер', 'renato-moicano': 'Мани', 'carlos-prates': 'Кошмар',
  'leon-edwards': 'Рокки', 'robert-whittaker': 'Жнец', 'reinier-de-ridder': 'Голландский рыцарь', 'khalil-rountree': 'Боевой конь',
  'jamahal-hill': 'Сладких снов', 'jailton-almeida': 'Мальядинью', 'kyoji-horiguchi': 'Малыш-каратист', 'asu-almabayev': 'Зульфикар',
  'amir-albazi': 'Принц', 'ramazan-temirov': 'Темурлан', 'steve-erceg': 'Астробой', 'sumudaerji': 'Тибетский орёл',
  'charles-johnson': 'Иннерджи', 'aiemann-zahabi': 'Айсмен', 'raul-rosas-jr': 'Эль Ниньо Проблема', 'marlon-vera': 'Чито',
  'marcus-mcghee': 'Маньяк', 'deiveson-figueiredo': 'Деус да Герра', 'bryce-mitchell': 'Таг Нэсти', 'kevin-vallejos': 'Эль Чино',
  'arnold-allen': 'Всемогущий', 'yair-rodriguez': 'Эль Пантера', 'youssef-zalal': 'Марокканский дьявол', 'steve-garcia': 'Злая машина',
  'patricio-pitbull': 'Питбуль', 'benoit-saint-denis': 'Бог войны', 'salahdine-parnasse': 'Лев Атласа', 'rafael-fiziev': 'Атаман',
  'tom-nolan': 'Большой поезд', 'dan-hooker': 'Палач', 'grant-dawson': 'Кей-Джи-Ди', 'gabriel-bonfim': 'Марретинья',
  'mike-malott': 'Пропер', 'kamaru-usman': 'Нигерийский кошмар', 'uros-medic': 'Доктор', 'joaquin-buckley': 'Нью Манса',
  'kevin-holland': 'Трейлблейзер', 'daniel-rodriguez': 'Ди-Род', 'brendan-allen': 'Ва-банк', 'joe-pyfer': 'Бодибэгз',
  'gregory-rodrigues': 'Робокоп', 'anthony-hernandez': 'Флаффи', 'israel-adesanya': 'Последний Стайлбендер', 'christian-leroy-duncan': 'Си-Эл-Ди',
  'shara-magomedov': 'Буллет', 'jared-cannonier': 'Килла Горилла', 'bogdan-guskov': 'Хитмэн', 'azamat-murzakanov': 'Профессионал',
  'abdul-rakhman-yakhyaev': 'Охотник', 'alonzo-menifield': 'Атомный', 'nikita-krylov': 'Шахтёр', 'waldo-cortes-acosta': 'Сальса Бой',
  'serghei-spivac': 'Полярный медведь', 'ante-delija': 'Ходячая проблема', 'valter-walker': 'Чистый монстр', 'derrick-lewis': 'Чёрный зверь',
  'aleksandar-rakic': 'Ракета', 'gabriel-santos': 'Москитинью', 'islam-dulatov': 'Потрошитель', 'mairon-santos': 'Легенда',
  'magomed-tuchalov': 'Тигр', 'ion-cutelaba': 'Халк', 'uran-satybaldiev': 'Горилла', 'ivan-gnizditskiy': 'Самурай',
  'abdul-hussein': 'Кинг', 'hecher-sosa': 'Воин гуанчей', 'bruno-silva': 'Бульдог', 'jafel-filho': 'Пастор',
  'mahammadali-osmanli': 'Неописуемый', 'marco-tulio': 'Матуту', 'junyong-park': 'Железная черепаха', 'anvarbek-daniyalbekov': 'Разрушитель',
  'damian-pinas': 'Баба-яга', 'christopher-ewert': 'Эль Танке', 'kyler-phillips': 'Матрица', 'ethyn-ewing': 'Профессор Финессер',
  'chase-hooper': 'Мечта', 'chris-padilla': 'Тако', 'chris-gutierrez': 'Эль Гуапо', 'lance-gibson-jr': 'Бесстрашный',
  'michael-johnson': 'Угроза', 'tanner-boser': 'Бульдозер', 'marc-andre-barriault': 'Пауэрбар', 'tresean-gore': 'Мистер Вишес',
  'terrance-chatman': 'Ответ', 'vlasto-cepo': 'Эль Чапо', 'michelle-montague': 'Необузданная', 'nilson-rojas': 'Эль Райо',
  'roberto-soldic': 'Робокоп', 'chris-curtis': 'Экшн-мэн', 'chidi-njokuani': 'Бэнг-Бэнг', 'ignacio-bahamondes': 'Ла Хаула',
  'ryan-spann': 'Супермен', 'louie-sutherland': 'Ванильная горилла', 'kennedy-nzechukwu': 'Избранный', 'elisha-ellison': 'Снэк-пантера',
  'gilbert-urbina': 'Плохой парень из Рио-Гранде', 'robert-valentin': 'Робзилла', 'alden-coria': 'Кобра', 'michael-aljarouj': 'Солдат',
  'magomed-zaynukov': 'Дикий Чанко', 'john-garza': 'Маугли', 'steven-asplund': 'Бетон', 'sam-hughes': 'Сэмпейдж',
  'neil-magny': 'Гаитянская сенсация', 'azamat-bekoev': 'Железный', 'yadier-del-valle': 'Кубинская проблема', 'nick-klein': 'Работяга',
  'ramon-taveras': 'Дикарь', 'jamall-emmers': 'Красавчик', 'anna-melisano': 'Бандана', 'marina-spasic': 'Маки Беки',
  'ty-miller': 'Триллер', 'melissa-mullins': 'Без суеты', 'jonathan-micallef': 'Капитан', 'marwan-rahiki': 'Фрики',
  'joosang-yoo': 'Зомби-младший', 'kaan-ofli': 'Чингис', 'joanderson-brito': 'Тубаран', 'marcos-degli': 'Тайландес',
  'brian-ortega': 'Ти-Сити', 'amanda-nunes': 'Львица', 'luis-gurule': 'Грим', 'bilal-hasan': 'Индониндзя',
  'virna-jandiroba': 'Каркара', 'elijah-smith': 'Свифт', 'davey-grant': 'Опасный', 'billy-elekana': 'Сын Сьюзи',
  'nina-milosevic': 'Королева-зверь', 'priscila-cachoeira': 'Девушка-зомби', 'losene-keita': 'Чёрная пантера', 'choi-doo-ho': 'Корейский супербой',
  'sean-sharaf': 'Смоук', 'iwo-baraniewski': 'Руди', 'gillian-robertson': 'Дикарка', 'jalin-turner': 'Тарантул',
  'esteban-ribovics': 'Эль Гринго', 'edson-barboza': 'Жуниор', 'hyder-amil': 'Ураган', 'murtazali-magomedov': 'Хайлайт',
  'melsik-baghdasaryan': 'Пушка', 'vinicius-oliveira': 'Локдог', 'andre-fili': 'Тачи', 'michael-chandler': 'Железный',
  'edmen-shahbazyan': 'Золотой мальчик', 'fares-ziam': 'Убийца с улыбкой', 'santiago-luna': 'Бордербой', 'junior-tafa': 'Джаггернаут',
  'king-green': 'Кинг', 'jeremy-stephens': 'Маленький язычник', 'nate-landwehr': 'Поезд', 'maycee-barber': 'Будущее',
  'michael-chiesa': 'Маверик', 'niko-price': 'Гибрид', 'lerryan-douglas': 'Стрелок', 'julian-erosa': 'Джуси Джей',
  'daniel-zellhuber': 'Золотой мальчик', 'edgar-chairez': 'Пуро Чикали', 'felipe-bunes': 'Фелипиньо', 'imanol-rodriguez': 'Химан',
  'kevin-borjas': 'Эль Гальо Негро', 'tallison-teixeira': 'Шикан', 'tai-tuivasa': 'Бам-Бам', 'jamie-mullarkey': 'Хулиган',
  'rose-namajunas': 'Таг', 'henry-cejudo': 'Трипл Си', 'valentina-shevchenko': 'Пуля', 'zhang-weili': 'Магнум',
  'geoff-neal': 'Стальные руки', 'michael-page': 'Веном', 'felipe-lima': 'Парень из джунглей',
  'jorge-masvidal': 'Геймбред', 'mike-perry': 'Платинум'
};

UFC.VENUE_RU = {
  'The Venue, Riyadh': 'The Venue, Эр-Рияд',
  'T-Mobile Arena, Las Vegas': 'T-Mobile Arena, Лас-Вегас',
  'Scotiabank Arena, Toronto': 'Scotiabank Arena, Торонто',
  'American Airlines Center, Dallas': 'American Airlines Center, Даллас',
  'Meta APEX, Las Vegas': 'Meta APEX, Лас-Вегас',
  'Afterpay Arena, Sydney': 'Afterpay Arena, Сидней',
  'Rocket Arena, Cleveland': 'Rocket Arena, Кливленд',
  'Kia Center, Orlando': 'Kia Center, Орландо',
  'Mexico City': 'Мехико',
  'Doha, Qatar': 'Доха, Катар',
  'Climate Pledge Arena, Seattle': 'Climate Pledge Arena, Сиэтл',
  'Madison Square Garden, New York': 'Мэдисон-сквер-гарден, Нью-Йорк',
  'Etihad Arena, Abu Dhabi': 'Etihad Arena, Абу-Даби',
  'Crypto.com Arena, Los Angeles': 'Crypto.com Arena, Лос-Анджелес',
  'Philadelphia': 'Филадельфия',
  'White House, Washington, D.C.': 'Белый дом, Вашингтон',
  'Newark': 'Ньюарк',
  'Miami': 'Майами',
  'Sydney': 'Сидней',
  'United Center, Chicago': 'United Center, Чикаго'
};

/* Судьи (записки mmadecisions) и имя из официального рейтинга вне ростера */
Object.assign(UFC.RU_NAMES = UFC.RU_NAMES || {}, {
  'Eric Colón': 'Эрик Колон', "Sal D'Amato": "Сэл Д'Амато", 'Sue Sanidad': 'Сью Санидад', 'Michael Bell': 'Майкл Белл',
  'David Bruce': 'Дэвид Брюс', 'Chris Lee': 'Крис Ли', 'Adrian Castro': 'Адриан Кастро', 'Derek Cleary': 'Дерек Клири',
  'Ben Cartlidge': 'Бен Картлидж', 'Clemens Werner': 'Клеменс Вернер', 'David Lethaby': 'Дэвид Летаби', 'Vito Paolillo': 'Вито Паолилло',
  'Darryl Ransom': 'Даррил Рэнсом', 'Ron McCarthy': 'Рон Маккарти', 'Jacob Montalvo': 'Джейкоб Монтальво',
  'Cezary Wojciechowski': 'Цезарий Войцеховский', 'Anders Ohlsson': 'Андерс Ольссон', 'Scott Manhardt': 'Скотт Манхардт',
  'Mark Smith': 'Марк Смит', 'Junichiro Kamijo': 'Дзюнъитиро Камидзё', 'Tony Weeks': 'Тони Уикс',
  'Mizuki': 'Мидзуки'
});

UFC.nickOf = (f, lang) => (f && f.nick ? ((lang || UFC.langNow()) === 'ru' && UFC.NICK_RU[f.id]) || f.nick : '');
UFC.venueOf = (ev, lang) => (ev && ev.venue ? ((lang || UFC.langNow()) === 'ru' && UFC.VENUE_RU[ev.venue]) || ev.venue : '');
