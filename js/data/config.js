/* =====================================================================
   UFC Predictor — справочники
   Всё, что описывает «словарь» приложения: дивизионы, стили, стойки,
   флаги рисков и категории скаутских заметок. Каждая подпись хранится
   на двух языках (ru / en) — UI берёт нужную через UFC.L(obj).
   ===================================================================== */
window.UFC = window.UFC || {};

UFC.META = {
  dataAsOf: { ru: 'Рейтинги ufc.com: 8 декабря 2026', en: 'ufc.com rankings: Dec 8, 2026' },
  /* Последняя сверка базы с интернетом (веб-поиск): результаты, рейтинги, карды */
  syncedAt: '2026-12-14',
  syncNote: {
    ru: 'Сверено 14 дек 2026. UFC 335 (12 дек) внесён полностью: итоги всех 13 боёв по ufc.com, ufcstats.com и Wikipedia, записки судей по раундам и поударная статистика, рекорды участников обновлены. Официальные рейтинги и P4P — от 8 декабря: после UFC 335 ufc.com их ещё не обновлял. META — снимок от 5 декабря. В UFC 337 (20 февраля) объявлены главный и соглавный бои. Точность модели считается только по прогнозам, опубликованным до боя.',
    en: 'Checked Dec 14, 2026. UFC 335 (Dec 12) is in full: results of all 13 bouts from ufc.com, ufcstats.com and Wikipedia, round-by-round scorecards and fight stats, with fighters\' records updated. Official rankings and P4P are from Dec 8: ufc.com has not updated them since UFC 335. META is the Dec 5 snapshot. UFC 337 (Feb 20) has its main and co-main events announced. Model accuracy counts only picks published before the fight.'
  },
  disclaimer: {
    ru: 'Рекорды, ранги и статы — редакционный снимок по открытым данным (UFC Stats / ufc.com). Перед публикацией сверяйте чемпионские статусы с ufc.com/rankings.',
    en: 'Records, ranks and stats are an editorial snapshot of public data (UFC Stats / ufc.com). Verify title holders against ufc.com/rankings before publishing.'
  }
};

/* Дивизионы: порядок = порядок в фильтрах */
UFC.DIVISIONS = [
  { id: 'FLW', en: 'Flyweight',         ru: 'Наилегчайший', lbs: 125 },
  { id: 'BW',  en: 'Bantamweight',      ru: 'Легчайший',    lbs: 135 },
  { id: 'FW',  en: 'Featherweight',     ru: 'Полулёгкий',   lbs: 145 },
  { id: 'LW',  en: 'Lightweight',       ru: 'Лёгкий',       lbs: 155 },
  { id: 'WW',  en: 'Welterweight',      ru: 'Полусредний',  lbs: 170 },
  { id: 'MW',  en: 'Middleweight',      ru: 'Средний',      lbs: 185 },
  { id: 'LHW', en: 'Light Heavyweight', ru: 'Полутяжёлый',  lbs: 205 },
  /* fightLbs — типичный боевой вес: тяжи редко весят 265, для фактора веса берём 240 */
  { id: 'HW',  en: 'Heavyweight',       ru: 'Тяжёлый',      lbs: 265, fightLbs: 240 },
  /* Женские дивизионы — бойцы из полных кардов (рейтинги — по меткам ufc.com) */
  { id: 'WSW',  en: "Women's Strawweight",  ru: 'Минимальный (жен.)',   lbs: 115, women: true },
  { id: 'WFLW', en: "Women's Flyweight",    ru: 'Наилегчайший (жен.)',  lbs: 125, women: true },
  { id: 'WBW',  en: "Women's Bantamweight", ru: 'Легчайший (жен.)',     lbs: 135, women: true }
];

/* Стили боя → бейджи (бейджи всегда на английском — это термины). cls = цвет */
UFC.STYLES = {
  striker:  { en: 'Striker',           ru: 'Ударник',          cls: 'st-striker' },
  wrestler: { en: 'Wrestler',          ru: 'Борец',            cls: 'st-wrestler' },
  sub:      { en: 'Submission Threat', ru: 'Болевые/удушения', cls: 'st-sub' },
  pressure: { en: 'Pressure',          ru: 'Прессинг',         cls: 'st-pressure' },
  counter:  { en: 'Counter',           ru: 'Контрудар',        cls: 'st-counter' }
};

UFC.STANCES = {
  Orthodox: { en: 'Orthodox', ru: 'Правша' },
  Southpaw: { en: 'Southpaw', ru: 'Левша' },
  Switch:   { en: 'Switch',   ru: 'Свитч' }
};

/* Флаги рисков — используются движком и показываются в профиле */
UFC.FLAGS = {
  slow:    { ru: 'Медленный старт',        en: 'Slow starter',          tone: 'warn' },
  fade:    { ru: 'Проседает поздно',       en: 'Fades late',            tone: 'warn' },
  u5:      { ru: '4–5 раунды не проверены', en: 'Rounds 4–5 untested',  tone: 'warn' },
  chin:    { ru: 'Вопросы к подбородку',   en: 'Chin concerns',         tone: 'warn' },
  swp:     { ru: 'Неудобны левши',         en: 'Struggles vs southpaws', tone: 'warn' },
  layoff:  { ru: 'Долгий простой',         en: 'Long layoff',           tone: 'warn' },
  proven5: { ru: 'Чемпионские раунды',     en: 'Proven in rounds 4–5',  tone: 'good' },
  fast:    { ru: 'Взрывной первый раунд',  en: 'Explosive round 1',     tone: 'good' }
};

/* Категории скаутских заметок — движок выбирает их под матчап */
UFC.NOTE_CATS = {
  stance: { ru: 'Стойка',                en: 'Stance' },
  lead:   { ru: 'Первый номер / контры', en: 'Lead / counter' },
  td:     { ru: 'Борьба',                en: 'Wrestling' },
  cardio: { ru: 'Кардио',                en: 'Cardio' },
  danger: { ru: 'Опасность',             en: 'Danger' },
  game:   { ru: 'Геймплан',              en: 'Game plan' }
};

/* Рейтинговые оси (0–100). Порядок = порядок осей радара */
UFC.AXES = [
  { key: 'str',    ru: 'Ударка',     en: 'Striking' },
  { key: 'pow',    ru: 'Мощь',       en: 'Power' },
  { key: 'wre',    ru: 'Борьба',     en: 'Wrestling' },
  { key: 'grap',   ru: 'Партер',     en: 'Grappling' },
  { key: 'cardio', ru: 'Кардио',     en: 'Cardio' },
  { key: 'chin',   ru: 'Подбородок', en: 'Chin' },
  { key: 'iq',     ru: 'Fight IQ',   en: 'Fight IQ' }
];

/* Статы UFC Stats. better: 'hi' | 'lo' — что считается перевесом */
UFC.STAT_ROWS = [
  { key: 'slpm',  ru: 'Значимые удары / мин',    en: 'Sig. strikes / min',    better: 'hi', fmt: 1 },
  { key: 'acc',   ru: 'Точность ударов',         en: 'Striking accuracy',     better: 'hi', unit: '%' },
  { key: 'sapm',  ru: 'Пропускает / мин',        en: 'Absorbed / min',        better: 'lo', fmt: 1 },
  { key: 'def',   ru: 'Защита от ударов',        en: 'Striking defence',      better: 'hi', unit: '%' },
  { key: 'td',    ru: 'Тейкдауны / 15 мин',      en: 'Takedowns / 15 min',    better: 'hi', fmt: 1 },
  { key: 'tdAcc', ru: 'Точность тейкдаунов',     en: 'Takedown accuracy',     better: 'hi', unit: '%' },
  { key: 'tdDef', ru: 'Защита от тейкдаунов',    en: 'Takedown defence',      better: 'hi', unit: '%' },
  { key: 'sub',   ru: 'Попытки сабмишенов / 15', en: 'Sub attempts / 15 min', better: 'hi', fmt: 1 }
];

/* ---------- Малая выборка и «модельные» статы ----------
   Карьерные статы UFC за пределами этих границ почти всегда означают 1–2 боя
   (например, 15 ударов в минуту после быстрого нокаута). Такие статы показываем
   как есть, с пометкой «малая выборка», а в прогнозе — ограничиваем границами
   и сжимаем к средним UFC: тем сильнее, чем больше статов вышло за границы
   (1 → 50%, 2 → 60%, 3+ → 75%). Малая выборка также — рекорд из 1–3 боёв или
   ≤15 минут в октагоне UFC (ufcMin = значимые удары ÷ SLpM, если известно). */
UFC.STAT_AVG = { slpm: 3.8, acc: 47, sapm: 3.4, def: 55, td: 1.2, tdAcc: 35, tdDef: 65, sub: 0.4 };
UFC.STAT_BOUNDS = { slpm: [0.8, 9], acc: [25, 72], sapm: [0.9, 9], def: [30, 78], td: [0, 8], sub: [0, 4] };
UFC.SMALL_MIN = 15;
UFC.outlierKeys = (s) => Object.keys(UFC.STAT_BOUNDS).filter((k) => s && s[k] != null && (s[k] < UFC.STAT_BOUNDS[k][0] || s[k] > UFC.STAT_BOUNDS[k][1]));
UFC.isSmallSample = (f) => !!f && (UFC.outlierKeys(f.s).length > 0 || (f.ufcMin != null && f.ufcMin <= UFC.SMALL_MIN)
  || (f.rec ? f.rec[0] + f.rec[1] + (f.rec[2] || 0) <= 3 : false));
UFC.shrinkWeight = (s, small) => {
  if (!small) return 0;
  const n = UFC.outlierKeys(s).length;
  return n >= 3 ? 0.75 : n === 2 ? 0.6 : 0.5;
};
UFC.modelStats = (s, small) => {
  const w = typeof small === 'number' ? small : UFC.shrinkWeight(s, small);
  const out = Object.assign({}, s);
  Object.keys(UFC.STAT_BOUNDS).forEach((k) => {
    if (s[k] == null) return;
    const [lo, hi] = UFC.STAT_BOUNDS[k];
    let v = Math.min(hi, Math.max(lo, s[k]));
    if (w) v = v * (1 - w) + UFC.STAT_AVG[k] * w;
    out[k] = Math.round(v * 100) / 100;
  });
  if (w) ['tdAcc', 'tdDef'].forEach((k) => { if (out[k] != null) out[k] = Math.round(out[k] * (1 - w) + UFC.STAT_AVG[k] * w); });
  return out;
};
/* Боевой вес дивизиона (для межвесовых сравнений) */
UFC.fightLbs = (divId) => { const d = UFC.DIVISIONS.find((x) => x.id === divId); return d ? (d.fightLbs || d.lbs) : 170; };
UFC.isWomen = (divId) => { const d = UFC.DIVISIONS.find((x) => x.id === divId); return !!(d && d.women); };

/* =====================================================================
   ИМЕНА БОЙЦОВ: RU — кириллица (f.ru), EN — латиница (f.name)
   UFC.nameOf(f[, lang])              — полное имя
   UFC.surnameOf(f[, падеж[, lang]])  — фамилия; падеж для RU: 'g' род., 'd' дат., 'a' вин.
   UFC.initialsOf(f[, lang])          — инициалы для аватара-плейсхолдера
   UFC.evName(ev[, lang])             — название турнира («UFC 335 · Оливейра vs Лопес»)
   UFC.latinName(name[, lang])        — имя из рейтингов ufc.com, которого нет в ростере
   Склонение — по правилам для иностранных фамилий: мужские на согласный и -й/-ь
   склоняются, женские на согласный — нет; на -а/-я склоняются у всех;
   на -о/-е/-и/-у/-ю/-ы — несклоняемые; -ский/-цкий — как прилагательные.
   ===================================================================== */
UFC.langNow = () => (UFC.getLang ? UFC.getLang() : 'ru');
UFC.ruPlural = (n, [one, few, many]) => (n % 10 === 1 && n % 100 !== 11 ? one
  : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many);
// Фамилия идёт первой (Китай, Корея): [латиница, кириллица]
UFC.SURNAME = {
  'song-yadong': ['Song', 'Сун'], 'zhang-weili': ['Zhang', 'Чжан'], 'choi-doo-ho': ['Choi', 'Чхве'],
  'junyong-park': ['Park', 'Пак'], 'joosang-yoo': ['Yoo', 'Ю']
};
(function () {
  const PARTICLES = new Set(['де', 'дель', 'делла', 'дю', 'ди', 'да', 'дос', 'ван', 'фон', 'ли', 'ла', 'ле']);
  const ENDS = {
    adjM: { g: 'ого', d: 'ому', a: 'ого' }, adjF: { g: 'ой', d: 'ой', a: 'ую' },
    soft: { g: 'я', d: 'ю', a: 'я' }, hard: { g: 'а', d: 'у', a: 'а' }
  };
  function declWord(w, cs, fem) {
    const lw = w.toLowerCase(), end = lw.slice(-1), prev = lw.slice(-2, -1);
    if (!fem && /[сц]кий$/.test(lw)) return w.slice(0, -2) + ENDS.adjM[cs];   // Гнездицкий → Гнездицкого
    if (fem && /[сц]кая$/.test(lw)) return w.slice(0, -2) + ENDS.adjF[cs];
    if (lw.endsWith('иа')) return w;                                          // Кориа — не склоняется
    if (end === 'а') return w.slice(0, -1) + { g: 'гкхжшчщ'.includes(prev) ? 'и' : 'ы', d: 'е', a: 'у' }[cs]; // Пантожа → Пантожи
    if (end === 'я') return w.slice(0, -1) + { g: 'и', d: prev === 'и' ? 'и' : 'е', a: 'ю' }[cs];             // Адесанья → Адесаньи
    if (fem || 'аеёиоуыэю'.includes(end)) return w;                          // Нунес, Дю Плесси, Мачадо
    if (end === 'й' || end === 'ь') return w.slice(0, -1) + ENDS.soft[cs];    // Холлоуэй → Холлоуэя
    return w + ENDS.hard[cs];                                                 // Копылов → Копылова
  }
  // Фамилия из нескольких слов: частицы (де, дю, делла…) не меняются; у двойной через дефис склоняется последняя часть
  function declSurname(s, cs, fem) {
    if (!cs || cs === 'n') return s;
    return s.split(' ').map((word, i, all) => {
      if (i < all.length - 1 && PARTICLES.has(word.toLowerCase())) return word;
      const parts = word.split('-');
      if (parts.length > 1 && parts[parts.length - 1] === 'младший') {       // Росас-младший → Росаса-младшего
        const base = parts.slice(0, -1);
        base[base.length - 1] = declWord(base[base.length - 1], cs, fem);
        return base.join('-') + '-' + { g: 'младшего', d: 'младшему', a: 'младшего' }[cs];
      }
      parts[parts.length - 1] = declWord(parts[parts.length - 1], cs, fem);
      return parts.join('-');
    }).join(' ');
  }
  const ru = (lang) => (lang || UFC.langNow()) === 'ru';
  UFC.nameOf = (f, lang) => (!f ? '' : ru(lang) && f.ru ? f.ru : f.name);
  UFC.surnameOf = (f, cs, lang) => {
    if (!f) return '';
    const fix = UFC.SURNAME[f.id];
    if (!ru(lang) || !f.ru) return fix ? fix[0] : f.name.split(' ').slice(1).join(' ') || f.name;
    const s = fix ? fix[1] : f.ru.split(' ').slice(1).join(' ') || f.ru;
    return declSurname(s, cs, UFC.isWomen(f.div));
  };
  UFC.initialsOf = (f, lang) => UFC.nameOf(f, lang).split(' ').map((p) => p[0]).filter((c) => /[A-ZА-ЯЁ]/.test(c || '')).slice(0, 2).join('');
  // Имена из рейтингов ufc.com, которых нет в ростере (UFC.RU_NAMES — js/data/rankings-official.js)
  UFC.latinName = (name, lang) => (ru(lang) && UFC.RU_NAMES && UFC.RU_NAMES[name]) || name;
  // «UFC 335 · Oliveira vs Lopes» → «UFC 335 · Оливейра vs Лопес»: фамилии ищем сначала в карде турнира
  let byId = null;
  UFC.evName = (ev, lang) => {
    if (!ev) return '';
    if (!ru(lang)) return ev.name;
    const [pre, vs] = ev.name.split(' · ');
    if (!vs) return ev.name;
    byId = byId || Object.fromEntries(UFC.FIGHTERS.map((f) => [f.id, f]));
    const pool = [...(ev.fights || []).flatMap((x) => [byId[x.a], byId[x.b]]), ...UFC.FIGHTERS].filter(Boolean);
    const side = (s) => { const f = pool.find((x) => UFC.surnameOf(x, null, 'en') === s.trim()); return f ? UFC.surnameOf(f, null, 'ru') : s; };
    return pre + ' · ' + vs.split(' vs ').map(side).join(' vs ');
  };
})();

UFC.BUZZ_ROLES = { fighter: 'Fighter', manager: 'Manager', insider: 'Insider' };
UFC.BUZZ_TAGS = {
  trash:   { label: 'Trash Talk', cls: 'tag-trash' },
  callout: { label: 'Callout',    cls: 'tag-callout' },
  camp:    { label: 'Camp News',  cls: 'tag-camp' },
  intel:   { label: 'Intel',      cls: 'tag-intel' }
};
