/* =====================================================================
   UFC Predictor — движок прогноза
   ---------------------------------------------------------------------
   Детерминированная модель без случайности:
     1. Каждый фактор (ударка, борьба, сабмишены, мощь/подбородок, кардио,
        габариты, стойка, IQ, возраст, активность) возвращает очки:
        > 0 — перевес красного угла (A), < 0 — синего (B).
     2. Сумма очков → логистическая функция → вероятность победы.
     3. Вклад каждого фактора в п.п. считается как разница вероятности
        «со всеми факторами» и «без этого фактора».
     4. Отдельно считается вероятный способ победы и скаутский разбор.
   Все коэффициенты собраны в WEIGHTS и в calc() факторов.
   Тексты пояснений двуязычные: tr('ru', 'en').
   ===================================================================== */
window.UFC = window.UFC || {};

(function () {
  const WEIGHTS = {
    scale: 7,          // чем больше, тем «осторожнее» проценты
    clampMin: 0.12,    // модель никогда не даёт больше 88%
    clampMax: 0.88,
    noStatsDamp: 0.55  // множитель перевесов, если у бойца ещё нет статистики UFC
  };

  const tr = (ru, en) => UFC.tr(ru, en);
  const L = (o) => UFC.L(o);
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const has = (f, flag) => (f.flags || []).includes(flag);
  // Возраст: от точной даты рождения (js/data/dob.js), иначе по году
  const age = (f) => {
    const now = new Date();
    if (!f.dob) return now.getFullYear() - f.born;
    const [y, m, d] = f.dob.split('-').map(Number);
    return now.getFullYear() - y - ((now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) ? 1 : 0);
  };
  // Фамилия на языке интерфейса; cs — падеж для RU ('g' род., 'd' дат., 'a' вин.), см. config.js
  const short = (f, cs) => UFC.surnameOf(f, cs);
  const years = (n) => `${n} ${UFC.tr(UFC.ruPlural(n, ['год', 'года', 'лет']), n === 1 ? 'year' : 'years')}`;
  const sign = (v) => (v > 0 ? '+' : '') + v;
  const stanceName = (f) => L(UFC.STANCES[f.stance]);
  const flagNames = (f, keys) => keys.filter((fl) => has(f, fl)).map((fl) => L(UFC.FLAGS[fl]).toLowerCase());
  // Стат известен (не подставлен моделью вместо пустого значения ufc.com)
  const known = (f, key) => !(f.imp || []).includes(key);
  const isSmall = (f) => (f.small != null ? f.small : UFC.isSmallSample ? UFC.isSmallSample(f) : false);
  // «Модельные» статы: малая выборка ограничена и сжата к средним UFC (config.js)
  const S = (f) => (UFC.modelStats ? UFC.modelStats(f.s, isSmall(f)) : f.s);
  const lbs = (f) => (UFC.fightLbs ? UFC.fightLbs(f.div) : 170);
  const women = (f) => (UFC.isWomen ? UFC.isWomen(f.div) : false);
  // Пометка к цифрам, снятым с малой выборки UFC (в модели они сглажены)
  const smallNote = (...fs) => {
    const sm = fs.filter(isSmall);
    return sm.length ? tr(` Цифры ${sm.map((f) => short(f, 'g')).join(' и ')} — по малой выборке UFC, в расчёте сглажены.`, ` ${sm.map((f) => short(f)).join(' and ')}: small UFC sample, smoothed in the model.`) : '';
  };

  /* ---------- угрозы, переиспользуемые в нескольких местах ---------- */

  // Насколько боец A способен навязать борьбу B
  function tdThreat(a, b) {
    const sa = S(a), sb = S(b);
    // 100% защиты от ТД на малой выборке — артефакт, поэтому режем до 92%
    const gate = 1 - Math.min(sb.tdDef, 92) / 100;
    const skill = Math.max(0, (a.r.wre - 55) / 45);
    const volume = sa.td * (sa.tdAcc / 100);
    return skill * 4 * (0.4 + gate) + volume * gate * 1.5 + Math.max(0, a.r.wre - b.r.wre) * 0.03;
  }

  function subThreat(a, b) {
    return S(a).sub * 1.0 + Math.max(0, a.r.grap - b.r.grap) * 0.07;
  }

  function strikeIndex(f) {
    // «чистый» объём: что наносит минус что пропускает с учётом защиты
    const s = S(f);
    return s.slpm * (s.acc / 100) * 2 - s.sapm * (1 - s.def / 100) * 2;
  }

  /* ---------- факторы ---------- */
  // Каждый фактор: { key, title, calc(a,b,ctx), why(winner, loser, ctx) }
  const FACTORS = [
    {
      key: 'striking', title: { ru: 'Ударная техника', en: 'Striking' },
      calc(a, b) {
        return clamp((a.r.str - b.r.str) * 0.22 + (strikeIndex(a) - strikeIndex(b)) * 0.9, -6, 6);
      },
      why(w, l) {
        if (!known(w, 'slpm') || !known(l, 'slpm')) {
          const nd = known(w, 'slpm') ? l : w;
          return tr(
            `${short(w)} сильнее в стойке по оценке модели (ударка ${w.r.str} против ${l.r.str}); у ${short(nd, 'g')} ещё нет ударной статистики UFC.`,
            `${short(w)} has the stand-up edge by the model's rating (striking ${w.r.str} vs ${l.r.str}); ${short(nd)} has no UFC striking stats yet.`);
        }
        return tr(
          `${short(w)} выигрывает стойку: ${w.s.slpm} значимых в минуту при ${w.s.acc}% точности против ${l.s.slpm} и ${l.s.acc}% у ${short(l, 'g')}.`,
          `${short(w)} wins the stand-up: ${w.s.slpm} significant strikes per minute at ${w.s.acc}% accuracy vs ${l.s.slpm} and ${l.s.acc}% for ${short(l)}.`) + smallNote(w, l);
      }
    },
    {
      key: 'wrestling', title: { ru: 'Борьба и тейкдауны', en: 'Wrestling & takedowns' },
      calc(a, b) { return clamp(tdThreat(a, b) - tdThreat(b, a), -5.5, 5.5); },
      why(w, l) {
        const def = known(l, 'tdDef')
          ? tr(`а защита ${short(l, 'g')} от тейкдаунов — ${l.s.tdDef}%`, `and ${short(l)} defends ${l.s.tdDef}%`)
          : tr(`а данных о защите ${short(l, 'g')} от тейкдаунов на ufc.com нет`, `and ufc.com has no takedown-defence data for ${short(l)}`);
        const td = known(w, 'td')
          ? tr(`${short(w)} переводит ${w.s.td} раза за 15 минут`, `${short(w)} lands ${w.s.td} takedowns per 15 minutes`)
          : tr(`${short(w)} сильнее в борьбе по оценке модели (${w.r.wre} против ${l.r.wre})`, `${short(w)} is the better wrestler by the model's rating (${w.r.wre} vs ${l.r.wre})`);
        return tr(
          `${td}, ${def}. Бой с высокой вероятностью уйдёт туда, где ${short(w)} сильнее.`,
          `${td}, ${def}. The fight is likely to go where ${short(w)} is stronger.`) + smallNote(w, l);
      }
    },
    {
      key: 'subs', title: { ru: 'Угроза сабмишена', en: 'Submission threat' },
      calc(a, b) {
        // сабмишен реализуется, только если бой вообще попадает в партер
        const ga = 0.5 + Math.min(1, tdThreat(a, b) / 4) * 0.5;
        const gb = 0.5 + Math.min(1, tdThreat(b, a) / 4) * 0.5;
        return clamp(subThreat(a, b) * ga - subThreat(b, a) * gb, -3.5, 3.5);
      },
      why(w, l) {
        if (!known(w, 'sub')) {
          return tr(
            `${short(w)} опаснее в партере: грэпплинг ${w.r.grap}/100 против ${l.r.grap}/100 у ${short(l, 'g')} (статистики сабмишенов в UFC пока нет).`,
            `${short(w)} is more dangerous on the mat: grappling ${w.r.grap}/100 vs ${l.r.grap}/100 for ${short(l)} (no UFC submission stats yet).`);
        }
        return tr(
          `${short(w)} — ${w.s.sub} попытки сабмишена за 15 минут и партер на ${w.r.grap}/100 против ${l.r.grap}/100 у ${short(l, 'g')}.`,
          `${short(w)} attempts ${w.s.sub} submissions per 15 minutes, grappling ${w.r.grap}/100 vs ${l.r.grap}/100 for ${short(l)}.`) + smallNote(w, l);
      }
    },
    {
      key: 'power', title: { ru: 'Мощь против подбородка', en: 'Power vs chin' },
      calc(a, b) {
        let v = ((a.r.pow - b.r.chin) - (b.r.pow - a.r.chin)) * 0.12;
        if (has(b, 'chin') && a.r.pow >= 80) v += 1.8;
        if (has(a, 'chin') && b.r.pow >= 80) v -= 1.8;
        return clamp(v, -5, 5);
      },
      why(w, l) {
        const chin = has(l, 'chin')
          ? tr(` У ${short(l, 'g')} уже были досрочные поражения — подбородок под вопросом.`, ` ${short(l)} has been stopped before — the chin is a question mark.`)
          : '';
        return tr(
          `Мощь ${short(w, 'g')} (${w.r.pow}) против подбородка ${short(l, 'g')} (${l.r.chin}): каждый чистый удар опаснее, чем в обратную сторону.`,
          `${short(w)}'s power (${w.r.pow}) against ${short(l)}'s chin (${l.r.chin}): every clean shot is more dangerous going this way than the other.`) + chin;
      }
    },
    {
      key: 'cardio', title: { ru: 'Кардио и поздние раунды', en: 'Cardio & late rounds' },
      calc(a, b, ctx) {
        let v = (a.r.cardio - b.r.cardio) * (ctx.rounds === 5 ? 0.13 : 0.07);
        const late = ctx.rounds === 5 ? 1.6 : 0.8;
        ['fade', 'u5'].forEach((fl) => {
          const k = fl === 'u5' && ctx.rounds === 3 ? 0.3 : 1;
          if (has(a, fl)) v -= late * k;
          if (has(b, fl)) v += late * k;
        });
        if (ctx.rounds === 5) {
          if (has(a, 'proven5')) v += 0.8;
          if (has(b, 'proven5')) v -= 0.8;
        }
        return clamp(v, -5, 5);
      },
      why(w, l, ctx) {
        const flags = flagNames(l, ['fade', 'u5']);
        const extra = flags.length ? tr(` У ${short(l, 'g')}: ${flags.join(', ')}.`, ` ${short(l)}: ${flags.join(', ')}.`) : '';
        return tr(
          `${ctx.rounds === 5 ? 'Пять раундов' : 'Даже в трёх раундах'} — мотор ${short(w, 'g')} (${w.r.cardio}) против ${l.r.cardio} у ${short(l, 'g')}.`,
          `${ctx.rounds === 5 ? 'Five rounds' : 'Even over three rounds'} — ${short(w)}'s engine (${w.r.cardio}) vs ${l.r.cardio} for ${short(l)}.`) + extra;
      }
    },
    {
      key: 'size', title: { ru: 'Габариты и размах', en: 'Size & reach' },
      // неизвестные рост/размах (нет на ufc.com) в расчёт не идут
      calc(a, b) {
        const r = known(a, 'reach') && known(b, 'reach') ? (a.reach - b.reach) * 0.08 : 0;
        const h = known(a, 'h') && known(b, 'h') ? (a.h - b.h) * 0.03 : 0;
        return clamp(r + h, -2, 2);
      },
      why(w, l) {
        if (!known(w, 'reach') || !known(l, 'reach')) {
          return tr(
            `Рост ${w.h} см против ${l.h} см (${sign(w.h - l.h)}); размах одного из бойцов ufc.com не публикует.`,
            `Height ${w.h} cm vs ${l.h} cm (${sign(w.h - l.h)}); ufc.com does not list one fighter's reach.`);
        }
        return tr(
          `Размах ${w.reach} см против ${l.reach} см (${sign(w.reach - l.reach)}) — ${short(w)} контролирует дистанцию джебом и ногами.`,
          `Reach ${w.reach} cm vs ${l.reach} cm (${sign(w.reach - l.reach)}) — ${short(w)} controls range with the jab and kicks.`);
      }
    },
    {
      key: 'stance', title: { ru: 'Стойка', en: 'Stance' },
      calc(a, b) {
        let v = 0;
        // Левша против правши: статистический бонус — правши реже тренируются против левшей
        if (a.stance === 'Southpaw' && b.stance === 'Orthodox') v += 0.8;
        if (b.stance === 'Southpaw' && a.stance === 'Orthodox') v -= 0.8;
        if (a.stance === 'Switch' && b.stance !== 'Switch') v += 0.4;
        if (b.stance === 'Switch' && a.stance !== 'Switch') v -= 0.4;
        // Индивидуальная проблема с левшами (флаг swp)
        if (has(a, 'swp') && b.stance !== 'Orthodox') v -= 2.4;
        if (has(b, 'swp') && a.stance !== 'Orthodox') v += 2.4;
        return clamp(v, -3.5, 3.5);
      },
      why(w, l) {
        if (has(l, 'swp')) {
          return tr(
            `${short(l)} системно испытывает проблемы против левшей и свитчеров — ${short(w)} (${stanceName(w).toLowerCase()}) получает «открытую» линию.`,
            `${short(l)} consistently struggles with southpaws and switch-hitters — ${short(w)} (${stanceName(w).toLowerCase()}) gets the open line.`);
        }
        return tr(
          `${stanceName(w)} против ${stanceName(l).toLowerCase()}: ${short(w)} получает преимущество в бою за внешнюю позицию передней ноги.`,
          `${stanceName(w)} vs ${stanceName(l).toLowerCase()}: ${short(w)} has the edge in the battle for outside lead-foot position.`);
      }
    },
    {
      key: 'iq', title: { ru: 'Fight IQ и опыт', en: 'Fight IQ & experience' },
      calc(a, b) {
        const expA = a.rec[0] + a.rec[1], expB = b.rec[0] + b.rec[1];
        return clamp((a.r.iq - b.r.iq) * 0.1 + (expA - expB) * 0.02, -3, 3);
      },
      why(w, l) {
        return tr(
          `Fight IQ ${w.r.iq} против ${l.r.iq}: ${short(w)} лучше корректирует план между раундами.`,
          `Fight IQ ${w.r.iq} vs ${l.r.iq}: ${short(w)} adjusts better between rounds.`);
      }
    },
    {
      key: 'age', title: { ru: 'Возраст', en: 'Age' },
      calc(a, b) {
        if (!a.born || !b.born) return 0; // возраст неизвестен — фактор не считаем
        const pen = (f) => Math.max(0, age(f) - 34) * 0.55;
        return clamp(pen(b) - pen(a), -3, 3);
      },
      why(w, l) {
        return tr(
          `${short(l)} — ${years(age(l))} против ${age(w)} у ${short(w, 'g')}: скорость реакции и восстановление на стороне ${women(w) ? 'младшей' : 'младшего'}.`,
          `${short(l)} is ${age(l)} vs ${age(w)} for ${short(w)}: reaction speed and recovery favour the younger ${women(w) ? 'woman' : 'man'}.`);
      }
    },
    {
      key: 'activity', title: { ru: 'Активность', en: 'Activity' },
      calc(a, b) { return (has(b, 'layoff') ? 1.5 : 0) - (has(a, 'layoff') ? 1.5 : 0); },
      why(w, l) {
        return tr(`${short(l)} возвращается после долгого простоя — первый раунд может быть «ржавым».`,
          `${short(l)} returns from a long layoff — round 1 could be rusty.`);
      }
    },
    {
      /* Межвесовые и смешанные сравнения: в реальных кардах бойцы почти всегда
         из одного дивизиона, и фактор равен нулю. ~0.07 очка за фунт боевого веса
         (одна весовая — около 3 п.п.), плюс поправка, если сравнивают мужчину и женщину. */
      key: 'weight', title: { ru: 'Весовая категория', en: 'Weight class' },
      calc(a, b) {
        let v = (lbs(a) - lbs(b)) * 0.07;
        if (women(a) !== women(b)) v += women(b) ? 5 : -5;
        return clamp(v, -12, 12);
      },
      why(w, l) {
        const d = lbs(w) - lbs(l);
        const mixed = women(w) !== women(l);
        return mixed
          ? tr(`Мужчина против женщины — гипотетический матчап: разница в массе и силе удара (${d > 0 ? '+' + d + ' фунтов' : 'весовые сопоставимы'}) решает больше любых статов.`,
            `Man vs woman is a purely hypothetical matchup: the gap in mass and punching power (${d > 0 ? '+' + d + ' lbs' : 'similar weight classes'}) outweighs any stats.`)
          : tr(`${short(w)} выступает в весе ${lbs(w)} фунтов против ${lbs(l)} у ${short(l, 'g')}: +${d} фунтов массы — это сила удара, клинч и контроль.`,
            `${short(w)} competes at ${lbs(w)} lbs against ${lbs(l)} for ${short(l)}: +${d} lbs of mass means power, clinch strength and control.`);
      }
    }
  ];

  /* ---------- короткая подпись фактора для карточек боёв ----------
     Одна живая фраза вместо полного разбора (полный текст — в why(), на странице матчапа) */
  const BRIEF = {
    // фактор считает «чистый» размен, поэтому называем только то, в чём победитель реально лучше
    striking: (w, l) => {
      // нет статов или малая выборка UFC (цифры вроде «32 в минуту» — артефакт) — без чисел
      if (!known(w, 'slpm') || !known(l, 'slpm') || isSmall(w) || isSmall(l)) return tr(`${short(w)} острее в стойке.`, `${short(w)} is the sharper striker.`);
      if (w.s.slpm > l.s.slpm) return tr(`${short(w)} бьёт больше: ${w.s.slpm} значимых в минуту против ${l.s.slpm}.`, `${short(w)} throws more: ${w.s.slpm} significant strikes a minute vs ${l.s.slpm}.`);
      if (w.s.acc > l.s.acc) return tr(`${short(w)} точнее: ${w.s.acc}% попаданий против ${l.s.acc}%.`, `${short(w)} is more accurate: ${w.s.acc}% vs ${l.s.acc}%.`);
      if (w.s.sapm < l.s.sapm) return tr(`${short(w)} меньше пропускает: ${w.s.sapm} в минуту против ${l.s.sapm}.`, `${short(w)} gets hit less: ${w.s.sapm} absorbed a minute vs ${l.s.sapm}.`);
      return tr(`${short(w)} выигрывает размены в стойке.`, `${short(w)} wins the exchanges on the feet.`);
    },
    wrestling: (w) => tr(`${short(w)} может утащить бой в партер.`, `${short(w)} can drag this one to the mat.`),
    subs: (w) => tr(`${short(w)} опаснее на земле — одна ошибка, и сабмишен.`, `${short(w)} is the bigger threat on the mat.`),
    power: (w) => tr(`Удары ${short(w, 'g')} опаснее — одно чистое попадание может всё решить.`, `${short(w)}'s shots carry more danger — one clean hit can end it.`),
    cardio: (w, l, ctx) => tr(`${short(w)} свежее ${ctx.rounds === 5 ? 'в чемпионских раундах' : 'к концу боя'}.`, `${short(w)} has more gas ${ctx.rounds === 5 ? 'in the championship rounds' : 'down the stretch'}.`),
    size: (w, l) => {
      const r = known(w, 'reach') && known(l, 'reach') ? w.reach - l.reach : 0, h = w.h - l.h;
      if (r > 0) return tr(`Размах +${r} см — ${short(w)} держит дистанцию джебом.`, `+${r} cm of reach — ${short(w)} owns the range.`);
      if (h > 0) return tr(`${short(w)} выше на ${h} см.`, `${short(w)} is ${h} cm taller.`);
      return tr(`${short(w)} крупнее.`, `${short(w)} is the bigger fighter.`);
    },
    stance: (w, l) => (has(l, 'swp')
      ? tr(`${short(l, 'd')} неуютно против левшей и свитчеров.`, `${short(l)} struggles with southpaws and switch-hitters.`)
      : tr(`Стойка даёт ${short(w, 'd')} удобные углы.`, `The stance matchup gives ${short(w)} better angles.`)),
    iq: (w) => tr(`${short(w)} грамотнее строит бой и перестраивается по ходу.`, `${short(w)} is the smarter tactician in there.`),
    age: (w, l) => tr(`${short(l, 'd')} ${years(age(l))} — молодость на стороне ${short(w, 'g')}.`, `${short(l)} is ${age(l)} — youth is on ${short(w)}'s side.`),
    activity: (w, l) => tr(`${short(l)} после долгой паузы — возможна ржавчина.`, `${short(l)} is coming off a long layoff — expect rust.`),
    weight: (w, l) => (women(w) !== women(l)
      ? tr('Гипотетический бой: разница в габаритах решает всё.', 'Hypothetical bout: the size gap decides it.')
      : tr(`${short(w)} тяжелее на ${lbs(w) - lbs(l)} фунтов.`, `${short(w)} is ${lbs(w) - lbs(l)} lbs heavier.`))
  };

  const toProb = (total) => clamp(1 / (1 + Math.exp(-total / WEIGHTS.scale)), WEIGHTS.clampMin, WEIGHTS.clampMax);

  /* ---------- способ победы ---------- */
  function methodFor(w, l, ctx) {
    let ko = 0.14 + Math.max(0, w.r.pow - l.r.chin) * 0.014 + Math.max(0, w.r.str - l.r.str) * 0.004;
    if (has(l, 'chin')) ko += 0.08;
    if (has(w, 'fast')) ko += 0.05;
    const subSkill = w.styles.includes('sub') ? 1.5 : 0.5;
    let sub = 0.04 + S(w).sub * 0.09 + Math.max(0, w.r.grap - l.r.grap) * 0.006 * subSkill + Math.min(1, tdThreat(w, l) / 5) * 0.04 * subSkill;
    let dec = 0.3 + Math.max(0, l.r.chin - 75) * 0.006 + (ctx.rounds === 5 ? -0.03 : 0.03);
    if (w.r.pow < 70) dec += 0.12;          // «очковые» бойцы
    if (has(w, 'proven5') && ctx.rounds === 5) dec += 0.04;
    ko = clamp(ko, 0.04, 0.75); sub = clamp(sub, 0.03, 0.6); dec = clamp(dec, 0.12, 0.8);
    const t = ko + sub + dec;
    const res = { ko: Math.round(ko / t * 100), sub: Math.round(sub / t * 100) };
    res.dec = 100 - res.ko - res.sub;
    const top = Object.entries(res).sort((x, y) => y[1] - x[1])[0][0];
    let win = { ru: 'Полная дистанция', en: 'Goes the distance' };
    if (top === 'ko') win = (has(w, 'fast') || w.r.pow >= 90) ? { ru: 'Раунды 1–2', en: 'Rounds 1–2' } : { ru: 'Раунды 2–3', en: 'Rounds 2–3' };
    if (top === 'sub') win = { ru: 'Раунды 2–3', en: 'Rounds 2–3' };
    if (top !== 'dec' && ctx.rounds === 5 && has(l, 'fade')) win = { ru: 'Раунды 3–4', en: 'Rounds 3–4' };
    return { ...res, top, window: L(win) };
  }

  /* ---------- скаутский разбор ---------- */
  function pickNote(f, cat) {
    const idx = (f.notes || []).findIndex((x) => x[0] === cat);
    return idx === -1 ? null : { cat, text: UFC.noteText(f, idx), who: f };
  }
  const both = (x, y, cat) => [pickNote(x, cat), pickNote(y, cat)].filter(Boolean);

  function scouting(a, b, ctx) {
    const out = [];

    // 1. Стойка
    const open = (a.stance === 'Southpaw' && b.stance === 'Orthodox') || (b.stance === 'Southpaw' && a.stance === 'Orthodox');
    const stanceLine = open
      ? tr('Открытая стойка (правша против левши): бой за внешнюю позицию передней ноги, прямой по центру и удар ногой в печень становятся главными инструментами.',
        'Open stance (orthodox vs southpaw): the fight is about outside lead-foot position; the straight down the middle and the liver kick become the main weapons.')
      : (a.stance === 'Switch' || b.stance === 'Switch')
        ? tr('В матчапе есть свитчер — углы будут меняться посреди серии, и тот, кто дольше удерживает удобную ему стойку, забирает центр.',
          'There is a switch-hitter here — angles will change mid-combination, and whoever holds his preferred stance longer owns the centre.')
        : tr('Закрытая стойка: джебы встречаются, решают лоукики под переднюю ногу и работа по корпусу.',
          'Closed stance: jabs collide, so low kicks to the lead leg and body work decide it.');
    out.push({ cat: 'stance', title: tr('Стойки', 'Stances'), text: stanceLine, notes: both(a, b, 'stance') });

    // 2. Кто первым номером
    const leadScore = (f) => S(f).slpm + (f.styles.includes('pressure') ? 1 : 0) - (f.styles.includes('counter') ? 1.2 : 0);
    const leader = leadScore(a) >= leadScore(b) ? a : b, other = leader === a ? b : a;
    const counterText = other.styles.includes('counter')
      ? tr(`${short(other)} будет ловить на контратаках — на шаге вперёд ${short(leader)} ${women(leader) ? 'открыта' : 'открыт'}.`, `${short(other)} will look to counter — ${short(leader)} is open on the step in.`)
      : tr(`${short(other, 'd')} придётся отвечать в темпе, а не ждать.`, `${short(other)} will have to answer in rhythm rather than wait.`);
    out.push({ cat: 'lead', title: tr('Кто ведёт бой', 'Who leads'),
      text: (known(leader, 'slpm')
        ? tr(`Первым номером пойдёт ${short(leader)} (${leader.s.slpm} уд/мин). `, `${short(leader)} will be the one leading (${leader.s.slpm} strikes/min). `)
        : tr(`Первым номером, по оценке модели, пойдёт ${short(leader)}. `, `By the model's estimate, ${short(leader)} will be the one leading. `)) + counterText,
      notes: both(leader, other, 'lead') });

    // 3. Борьба
    const ta = tdThreat(a, b), tb = tdThreat(b, a);
    const wr = ta >= tb ? a : b, df = wr === a ? b : a;
    const tdText = Math.max(ta, tb) < 1.2
      ? tr('Борьба вряд ли станет фактором: оба предпочитают стойку, тейкдауны будут разовыми.',
        'Wrestling is unlikely to matter: both prefer to stand, takedowns will be one-offs.')
      : tr(`${short(wr)} будет искать переводы${known(wr, 'td') ? ` (${wr.s.td}/15 мин${known(wr, 'tdAcc') ? `, точность ${wr.s.tdAcc}%` : ''})` : ''} против ${known(df, 'tdDef') ? `${df.s.tdDef}% защиты ${short(df, 'g')}` : `защиты ${short(df, 'g')} (на ufc.com нет данных)`}. `,
        `${short(wr)} will hunt takedowns${known(wr, 'td') ? ` (${wr.s.td}/15 min${known(wr, 'tdAcc') ? `, ${wr.s.tdAcc}% accuracy` : ''})` : ''} against ${known(df, 'tdDef') ? `${short(df)}'s ${df.s.tdDef}% defence` : `${short(df)}'s defence (no ufc.com data)`}. `) +
        (S(df).tdDef >= 85
          ? tr('Защита сильная — понадобится цепочка из клинча.', `The defence is strong — ${women(wr) ? 'she' : 'he'} will need chains from the clinch.`)
          : tr('Защита пробиваемая — ожидаем контроль сверху.', 'The defence can be broken — expect top control.'));
    out.push({ cat: 'td', title: tr('Борьба', 'Wrestling'), text: tdText, notes: both(wr, df, 'td') });

    // 4. Чемпионские раунды / кардио
    const cw = a.r.cardio >= b.r.cardio ? a : b, cl = cw === a ? b : a;
    const risk = flagNames(cl, ['fade', 'u5']);
    const cText = ctx.rounds === 5
      ? tr(`Чемпионские раунды за ${short(cw, 'a')} (кардио ${cw.r.cardio} против ${cl.r.cardio}).`, `Championship rounds favour ${short(cw)} (cardio ${cw.r.cardio} vs ${cl.r.cardio}).`) +
        (risk.length ? tr(` Риски ${short(cl, 'g')}: ${risk.join(', ')}.`, ` ${short(cl)} risks: ${risk.join(', ')}.`) : '')
      : tr(`В трёх раундах кардио влияет меньше, но к 3-му раунду ${short(cw)} свежее.`, `Over three rounds cardio matters less, but ${short(cw)} is fresher by round 3.`);
    out.push({ cat: 'cardio', title: ctx.rounds === 5 ? tr('Чемпионские раунды', 'Championship rounds') : tr('Кардио', 'Cardio'), text: cText, notes: both(cl, cw, 'cardio') });

    // 5. Опасность
    const danger = [a, b].map((f) => {
      const o = f === a ? b : a;
      return { f, o, v: f.r.pow - o.r.chin + (has(o, 'chin') ? 8 : 0) + (has(o, 'slow') && has(f, 'fast') ? 6 : 0) };
    }).sort((x, y) => y.v - x.v)[0];
    const slow = has(danger.o, 'slow')
      ? tr(` ${short(danger.o)} начинает медленно — первые 5 минут самые опасные.`, ` ${short(danger.o)} starts slow — the first 5 minutes are the most dangerous.`)
      : '';
    out.push({ cat: 'danger', title: tr('Где может закончиться', 'Where it can end'),
      text: tr(`Главная угроза досрочки — удары ${short(danger.f, 'g')} (мощь ${danger.f.r.pow}) по подбородку ${short(danger.o, 'g')} (${danger.o.r.chin}).`,
        `The main stoppage threat is ${short(danger.f)}'s power (${danger.f.r.pow}) against ${short(danger.o)}'s chin (${danger.o.r.chin}).`) + slow,
      notes: both(danger.f, danger.o, 'danger') });

    return out;
  }

  /* ---------- перевесы по статам ---------- */
  function edges(a, b) {
    const stats = UFC.STAT_ROWS.map((row) => {
      // null — ufc.com значение не публикует (модель подставила типичное — не показываем его как стат)
      const va = known(a, row.key) ? a.s[row.key] : null, vb = known(b, row.key) ? b.s[row.key] : null;
      const both = va != null && vb != null;
      let lead = 0;
      if (both && va !== vb) lead = (row.better === 'hi' ? va > vb : va < vb) ? -1 : 1; // -1 → A, 1 → B
      const rel = both ? Math.abs(va - vb) / Math.max(Math.abs(va), Math.abs(vb), 0.1) : 0;
      return { ...row, label: L(row), a: va, b: vb, lead, big: rel >= 0.25 };
    });
    const unit = tr(' см', ' cm');
    const phys = (key, prop, label) => {
      const va = known(a, prop) ? a[prop] : null, vb = known(b, prop) ? b[prop] : null;
      const both = va != null && vb != null;
      return { key, label, unit, a: va, b: vb, lead: !both || va === vb ? 0 : (va > vb ? -1 : 1), big: both && Math.abs(va - vb) >= 6 };
    };
    stats.push(phys('reach', 'reach', tr('Размах', 'Reach')));
    stats.push(phys('height', 'h', tr('Рост', 'Height')));
    return { stats };
  }

  /* ---------- главный вход ---------- */
  function predict(a, b, opts) {
    const ctx = { rounds: (opts && opts.rounds) || 3 };
    // Дебютант без статистики UFC: его факторы посчитаны по средним UFC, поэтому
    // все перевесы сжимаем — модель не должна быть уверена в бою, о котором мало знает
    const damp = a.est || b.est ? WEIGHTS.noStatsDamp : 1;
    const factors = FACTORS.map((F) => ({ F, key: F.key, title: L(F.title), value: +(F.calc(a, b, ctx) * damp).toFixed(2) }));
    const total = factors.reduce((s, f) => s + f.value, 0);
    const pA = toProb(total);
    factors.forEach((f) => { f.pp = Math.round((pA - toProb(total - f.value)) * 100); });

    const winA = Math.round(pA * 100);
    const fav = winA >= 50 ? a : b, dog = fav === a ? b : a;
    const favSide = fav === a ? 1 : -1;

    const ranked = factors.filter((f) => Math.abs(f.value) >= 0.3).sort((x, y) => Math.abs(y.value) - Math.abs(x.value));
    const pub = (f) => {
      if (!f) return null;
      const w = f.value > 0 ? a : b, l = w === a ? b : a;
      return { key: f.key, title: f.title, value: f.value, pp: f.pp, side: f.value > 0 ? 'a' : 'b', text: f.F.why(w, l, ctx), brief: BRIEF[f.key] ? BRIEF[f.key](w, l, ctx) : '' };
    };

    const margin = Math.abs(winA - 50);
    /* Те же пороги, что у статуса в карде: ≥65 / 55–64 / <55 */
    const confidence = margin >= 15 ? tr('Явный фаворит', 'Clear Favorite')
      : margin >= 5 ? tr('Небольшой перевес', 'Slight Edge') : tr('Равный бой', 'Coin Flip');

    return {
      a, b, rounds: ctx.rounds,
      winA, winB: 100 - winA,
      fav, dog, confidence,
      total: +total.toFixed(2),
      factors: ranked.map(pub),
      keyFactor: pub(ranked.find((f) => Math.sign(f.value) === favSide) || ranked[0]),
      counterFactor: pub(ranked.find((f) => Math.sign(f.value) === -favSide)),
      method: methodFor(fav, dog, ctx),
      scouting: scouting(a, b, ctx),
      edges: edges(a, b)
    };
  }

  UFC.engine = { predict, tdThreat, age, WEIGHTS, FACTORS, isSmall, known, lbs, women };
})();
