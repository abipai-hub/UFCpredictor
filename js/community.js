/* =====================================================================
   UFC Predictor — сообщество: AI Verdict Poll, звёздный рейтинг боёв,
   отзывы фанатов с лайками.
   ---------------------------------------------------------------------
   Бэкенда нет: «база» голосов, средний рейтинг и предзаполненные отзывы —
   детерминированная модель (SIM, одинаковая у всех). Голоса, оценки,
   отзывы и лайки пользователя хранятся в localStorage этого браузера.
   ===================================================================== */
window.UFC = window.UFC || {};

(function () {
  const cm = (UFC.community = {});
  let C = null; // { esc, tr, L, byId, surname }
  cm.init = (ctx) => { C = ctx; };

  /* ---------- хранилище ---------- */
  const KEY = 'ufc-community-v1';
  const load = () => {
    try { return Object.assign({ votes: {}, ratings: {}, reviews: {}, likes: {} }, JSON.parse(localStorage.getItem(KEY) || '{}')); }
    catch (e) { return { votes: {}, ratings: {}, reviews: {}, likes: {} }; }
  };
  let db = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* приватный режим */ } };

  /* ---------- детерминированный RNG (одинаковая «база» у всех) ---------- */
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rng = (seed) => { let x = hash(seed) || 1; return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 100000) / 100000; }; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const plural = (n, one, few, many) => { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? few : many; };
  const fmtN = (n) => n.toLocaleString(C.tr('ru-RU', 'en-US'));

  /* Реестр отрисованных блоков: перерисовываем точечно, без перезагрузки страницы */
  const reg = new Map();
  const rerender = (key) => {
    const item = reg.get(key); if (!item) return;
    document.querySelectorAll(`[data-cm="${CSS.escape(key)}"]`).forEach((el) => { el.outerHTML = item.render(); });
  };

  /* =====================================================================
     1) AI VERDICT POLL
     ===================================================================== */
  cm.poll = (key, res, opts = {}) => {
    const render = () => {
      const { esc, tr, surname } = C;
      const fav = res.fav, pct = Math.round(Math.max(res.winA, res.winB));
      const r = rng('poll:' + key);
      const baseN = Math.round(180 + r() * 2200);
      const baseAgree = clamp(Math.round(pct + (r() - 0.62) * 30), 24, 90) / 100;
      const mine = db.votes[key] || null;
      const agree = Math.round(baseN * baseAgree) + (mine === 'agree' ? 1 : 0);
      const total = baseN + (mine ? 1 : 0);
      const pA = Math.round(agree / total * 100), pU = 100 - pA;
      const dog = fav === res.a ? res.b : res.a;
      return `<div class="poll ${mine ? 'voted' : ''} ${opts.compact ? 'poll-compact' : ''}" data-cm="${esc(key)}">
        <p class="poll-q">${tr('А ты за кого?', 'Who you got?')}</p>
        <div class="poll-btns">
          <button type="button" class="poll-btn poll-agree ${mine === 'agree' ? 'on' : ''}" data-poll-vote="agree" data-key="${esc(key)}" aria-pressed="${mine === 'agree'}" title="${tr('Фаворит модели', 'Model favourite')} · ${pct}%">${esc(surname(fav))}</button>
          <button type="button" class="poll-btn poll-upset ${mine === 'upset' ? 'on' : ''}" data-poll-vote="upset" data-key="${esc(key)}" aria-pressed="${mine === 'upset'}" title="${tr('Апсет', 'Upset')}">${esc(surname(dog))} <small>${tr('апсет', 'upset')}</small></button>
        </div>
        <div class="poll-res" ${mine ? '' : 'aria-hidden="true"'}>
          <div class="poll-bar"><i class="pa" style="width:${mine ? pA : 50}%"></i><i class="pu" style="width:${mine ? pU : 50}%"></i></div>
          <div class="poll-nums">
            <span class="pa-t">${mine ? pA : '—'}% ${tr(`за ${esc(surname(fav, 'a'))}`, esc(surname(fav)))}</span>
            <span class="muted">${fmtN(total)} ${tr(plural(total, 'голос', 'голоса', 'голосов'), total === 1 ? 'vote' : 'votes')} <span class="sim" title="${tr('Базовые голоса смоделированы: общего сервера нет. Ваш голос хранится в этом браузере.', 'Baseline votes are simulated: there is no shared server. Your vote is stored in this browser.')}">SIM</span></span>
            <span class="pu-t">${mine ? pU : '—'}% ${tr(`за ${esc(surname(dog, 'a'))}`, esc(surname(dog)))}</span>
          </div>
        </div>
      </div>`;
    };
    reg.set(key, { render });
    return render();
  };

  /* =====================================================================
     2) FAN FIGHT RATING & REVIEWS
     ===================================================================== */
  const TAGS = {
    fotn:   { ru: 'Бой вечера',        en: 'Fight of the Night', ico: '🏆' },
    ko:     { ru: 'Безумный нокаут',   en: 'Insane KO',          ico: '💥' },
    war:    { ru: 'Рубка',             en: 'Absolute war',       ico: '⚔️' },
    master: { ru: 'Мастер-класс',      en: 'Masterclass',        ico: '🎓' },
    boring: { ru: 'Скучная борьба',    en: 'Boring grappling',   ico: '😴' },
    robbery:{ ru: 'Ограбление судей',  en: 'Judges robbery',     ico: '🚨' }
  };
  /* Шаблоны отзывов по типу исхода. {w} — победитель, {l} — проигравший;
     {w:g}/{w:d}/{w:a} — фамилия в родительном/дательном/винительном падеже (RU);
     [мужской|женский] — форма слова по полу бойцов (в женских боях — вторая) */
  const TPL = {
    ko: [
      [5, 'ko', 'Пересматривал концовку раз десять. {w} просто [выключил|выключила] свет.', 'Rewatched the finish ten times. {w} just turned the lights off.'],
      [4.5, 'fotn', '{l} хорошо [начал|начала], но как только {w} [нашёл|нашла] дистанцию — всё было вопросом времени.', '{l} started well, but once {w} found the range it was only a matter of time.'],
      [4, 'war', 'Коротко, но плотно. Вот за такие бои и любим UFC.', 'Short but dense. This is exactly why we watch.'],
      [3.5, 'master', 'Хотелось посмотреть подольше, но победа {w:g} заслуженная.', 'Wanted it to last longer, but {w} earned it.'],
      [5, 'fotn', 'Арена взорвалась. Бонус за выступление обязан уйти {w:d}.', 'The arena exploded. {w} has to get the performance bonus.'],
      [4.5, 'ko', 'Подбородок {l:g} сегодня подвёл. Жёстко, но красиво.', '{l}\'s chin let [him|her] down tonight. Brutal but beautiful.']
    ],
    sub: [
      [5, 'master', '{w} [поймал|поймала] момент — чистая техника, без единого лишнего движения.', '{w} caught the moment — pure technique, not one wasted move.'],
      [4, 'fotn', 'Скрэмблы были топовые, {l} [держался|держалась] до последнего.', 'Elite scrambles, {l} hung on until the very end.'],
      [4.5, 'master', 'Партер уровня чемпиона. {w} [показал|показала], кто тут главный.', 'Championship-level grappling. {w} showed who is boss.'],
      [3.5, 'boring', 'Первый раунд затянут, зато финиш стоил ожидания.', 'Slow first round, but the finish was worth the wait.']
    ],
    dec: [
      [4.5, 'master', '{w} [провёл|провела] все раунды по плану — тактическая шахматная партия.', '{w} executed the plan every round — a tactical chess match.'],
      [4, 'war', 'Ни одной передышки, {l} не [сдавался|сдавалась] до гонга.', 'No breathers at all, {l} kept coming until the final horn.'],
      [3, 'boring', 'Перебор с клинчем у сетки, местами клонило в сон.', 'Too much clinching on the fence, I nodded off a couple of times.'],
      [4, 'fotn', 'Темп сумасшедший для такого уровня. Реванш?', 'Insane pace for this level. Rematch?'],
      [3.5, 'master', 'Записки честные — {w} [был|была] просто чуть точнее.', 'Fair cards — {w} was just a bit sharper.'],
      [4.5, 'war', 'Поздние раунды решили всё: кардио {w:g} — космос.', 'The late rounds decided it: {w}\'s cardio is out of this world.']
    ],
    split: [
      [2.5, 'robbery', 'Как можно было отдать бой {w:d}? Я считал в пользу {l:g}.', 'How do you give that to {w}? I had {l} winning.'],
      [4.5, 'fotn', 'Ровнейший бой, любой исход был бы нормальным. Реванш обязателен.', 'Dead-even fight, either result was fine. Rematch is a must.'],
      [3, 'robbery', 'Судейство опять в центре внимания вместо бойцов.', 'Judging is the headline again instead of the fighters.'],
      [4, 'war', 'Последний раунд всё решил — {w} [вырвал|вырвала] его характером.', 'The last round decided it — {w} won it on heart.'],
      [4, 'master', 'Жаль {l:a}, но джеб {w:g} набирал очки весь бой.', 'Feel for {l}, but {w}\'s jab was banking points all night.']
    ],
    draw: [
      [2, 'robbery', 'Ничья? Серьёзно? Снятый балл всё перевернул.', 'A draw? Seriously? The point deduction flipped everything.'],
      [3.5, 'war', 'Бой классный, а финал — странный.', 'Great fight, strange ending.'],
      [2.5, 'robbery', 'Судьи забрали шоу. Нужен немедленный реванш.', 'The judges stole the show. Run it back immediately.'],
      [4, 'fotn', 'Оба выложились полностью, ничья хотя бы честна к обоим.', 'Both left everything in there — at least a draw is fair to both.']
    ],
    nc: [
      [1.5, 'boring', 'Обидно — бой только начал разгораться.', 'Gutting — the fight was just heating up.'],
      [2.5, 'war', 'Нужен немедленный реванш, никто ничего не доказал.', 'Need an immediate rematch, nothing was settled.'],
      [2, 'boring', 'Деньги за PPV можно возвращать.', 'Can I get my PPV money back?']
    ]
  };
  const HANDLES = ['octagon_owl', 'LeftHookLarry', 'dagestan_dad', 'cage_side_cat', 'jab_and_jazz', 'nordic_ninja', 'ground_n_pound', 'BMF_believer',
    'sweep_the_leg', 'TapOrNap', 'five_rounds_fan', 'southpaw_sasha', 'MSG_regular', 'calf_kick_carl', 'judge_dredd99', 'pressure_pete', 'RNC_rita', 'iron_chin_ivan'];

  const kindOf = (r) => {
    if (r.nc) return 'nc';
    if (r.draw) return 'draw';
    const m = (r.method && r.method.en || '').toLowerCase();
    if (m.includes('split') || m.includes('majority') || (r.cardsFor && new Set(r.cardsFor).size > 1)) return 'split';
    if (m.startsWith('decision')) return 'dec';
    if (m.startsWith('sub')) return 'sub';
    return 'ko';
  };

  /* «База» рейтинга и предзаполненные отзывы — детерминированно по бою */
  function seedFor(key, fight) {
    const r = rng('rate:' + key), res = fight.result, kind = kindOf(res);
    const { byId } = C;
    const w = res.winner ? byId[res.winner] : byId[fight.a];
    const l = res.winner ? byId[res.winner === fight.a ? fight.b : fight.a] : byId[fight.b];
    const who = { w, l };
    const fem = UFC.isWomen(w.div);
    // Каждый язык заполняем своими фамилиями: RU — кириллица в нужном падеже, EN — латиница
    const fill = (s, lang) => s
      .replace(/\{(\w)(?::(\w))?\}/g, (_, k, cs) => (who[k] ? UFC.surnameOf(who[k], cs, lang) : ''))
      .replace(/\[([^|\]]*)\|([^\]]*)\]/g, (_, m, f) => (fem ? f : m));
    const pool = TPL[kind].slice();
    const reviews = [];
    const nRev = Math.min(pool.length, 3 + Math.floor(r() * 2));
    const handles = HANDLES.slice();
    for (let i = 0; i < nRev; i++) {
      const [stars, tag, ru, en] = pool.splice(Math.floor(r() * pool.length), 1)[0];
      const h = handles.splice(Math.floor(r() * handles.length), 1)[0];
      reviews.push({ id: key + '#s' + i, who: h, stars, tag, text: { ru: fill(ru, 'ru'), en: fill(en, 'en') }, likes: Math.round(4 + r() * 140), days: 1 + Math.floor(r() * 20), sim: true });
    }
    const mean = { ko: 4.5, sub: 4.4, dec: 3.9, split: 3.6, draw: 3.1, nc: 1.9 }[kind];
    const boost = fight.slot === 'main' ? 1.6 : fight.slot === 'co' ? 1.2 : 0.8;
    return { kind, avg: clamp(mean + (r() - 0.5) * 0.5, 1, 5), n: Math.round((60 + r() * 320) * boost), reviews };
  }

  const starsHTML = (val, cls = '') => `<span class="stars ${cls}" style="--v:${(val / 5 * 100).toFixed(1)}%" aria-hidden="true"><span class="stars-bg">★★★★★</span><span class="stars-fg">★★★★★</span></span>`;

  cm.rating = (key, fight) => {
    const render = () => {
      const { esc, tr, L } = C;
      const s = seedFor(key, fight);
      const mine = db.ratings[key];
      const myRev = db.reviews[key] || [];
      const n = s.n + (mine ? 1 : 0);
      const avg = mine ? (s.avg * s.n + mine.stars) / n : s.avg;
      const draft = (cm._draft[key] = cm._draft[key] || { stars: mine ? mine.stars : 0, tag: mine && mine.tag || null });
      const all = [...myRev.map((x) => ({ ...x, mine: true })), ...s.reviews]
        .map((x) => ({ ...x, liked: !!db.likes[x.id], likesN: x.likes + (db.likes[x.id] ? 1 : 0) }))
        .sort((x, y) => (Number(!!y.mine) - Number(!!x.mine)) || ((y.ts || 0) - (x.ts || 0)) || (y.likesN - x.likesN));
      const ago = (x) => x.mine ? tr('только что', 'just now') : tr(`${x.days} ${plural(x.days, 'день', 'дня', 'дней')} назад`, `${x.days} day${x.days === 1 ? '' : 's'} ago`);
      const tagChip = (t) => t && TAGS[t] ? `<span class="rv-tag rv-tag-${t}">${TAGS[t].ico} ${esc(L(TAGS[t]))}</span>` : '';
      return `<div class="rate" data-cm="${esc(key)}">
        <div class="rate-top">
          <div class="rate-avg">
            <b>${avg.toFixed(1)}</b>${starsHTML(avg, 'stars-lg')}
            <span class="muted">${fmtN(n)} ${tr(plural(n, 'оценка', 'оценки', 'оценок'), n === 1 ? 'rating' : 'ratings')} <span class="sim" title="${tr('Базовые оценки смоделированы', 'Baseline ratings are modelled')}">SIM</span></span>
          </div>
          <div class="rate-mine">
            <span class="muted small">${mine ? tr('Ваша оценка', 'Your rating') : tr('Оцените бой', 'Rate this fight')}</span>
            <span class="star-input" data-star-input data-key="${esc(key)}" role="slider" aria-label="${tr('Оценка от 0.5 до 5', 'Rating from 0.5 to 5')}" aria-valuemin="0.5" aria-valuemax="5" aria-valuenow="${draft.stars || 0}" tabindex="0" style="--v:${(draft.stars / 5 * 100).toFixed(1)}%">
              <span class="stars-bg">★★★★★</span><span class="stars-fg">★★★★★</span><span class="stars-hover">★★★★★</span>
            </span>
            <b class="star-val">${draft.stars ? draft.stars.toFixed(1) : '—'}</b>
          </div>
        </div>
        <form class="rv-form" data-rv-form data-key="${esc(key)}">
          <div class="rv-tags">${Object.keys(TAGS).map((t) => `<button type="button" class="rv-chip ${draft.tag === t ? 'on' : ''}" data-rv-tag="${t}" data-key="${esc(key)}" aria-pressed="${draft.tag === t}">${TAGS[t].ico} ${esc(L(TAGS[t]))}</button>`).join('')}</div>
          <textarea name="text" rows="2" maxlength="400" placeholder="${tr('Почему бой понравился или не зашёл?', 'Why did the fight land — or not?')}">${esc(cm._text[key] || '')}</textarea>
          <div class="rv-actions">
            <span class="rv-err muted small"></span>
            <button type="submit" class="btn btn-sm">${tr('Опубликовать отзыв', 'Post review')}</button>
          </div>
        </form>
        <ul class="rv-list">${all.map((x, i) => `<li class="rv ${x.mine ? 'rv-mine' : ''}" style="--i:${i}">
          <div class="rv-head"><span class="rv-ava">${x.mine ? '★' : esc((x.who || '?')[0].toUpperCase())}</span><b>${esc(x.mine ? tr('Вы', 'You') : '@' + x.who)}</b>${starsHTML(x.stars, 'stars-sm')}${tagChip(x.tag)}<span class="muted small">${ago(x)}</span>${x.sim ? '<span class="sim">SIM</span>' : ''}</div>
          ${x.text && L(x.text) ? `<p>${esc(L(x.text))}</p>` : ''}
          <button type="button" class="like ${x.liked ? 'on' : ''}" data-like="${esc(x.id)}" data-key="${esc(key)}" aria-pressed="${x.liked}"><span class="heart">❤️</span> ${x.likesN}</button>
        </li>`).join('')}</ul>
        <p class="muted small">${tr('Базовый рейтинг и отзывы с пометкой SIM смоделированы для демо. Ваши оценки, отзывы и лайки хранятся только в этом браузере.', 'The baseline rating and SIM-tagged reviews are modelled for the demo. Your ratings, reviews and likes are stored only in this browser.')}</p>
      </div>`;
    };
    reg.set(key, { render });
    return render();
  };
  cm._draft = {};
  cm._text = {};

  /* ---------- обработчики (делегированные) ---------- */
  const starFromEvent = (el, e) => {
    const r = el.getBoundingClientRect();
    const x = clamp((e.clientX - r.left) / r.width, 0, 0.9999);
    return Math.max(0.5, Math.ceil(x * 10) / 2); // шаг 0.5
  };
  const setRating = (key, stars) => {
    const d = (cm._draft[key] = cm._draft[key] || { stars: 0, tag: null });
    d.stars = stars;
    db.ratings[key] = { stars, tag: d.tag, ts: Date.now() };
    save(); keepText(key); rerender(key);
    const el = document.querySelector(`[data-cm="${CSS.escape(key)}"] [data-star-input]`);
    if (el) { el.classList.add('pop'); el.focus({ preventScroll: true }); }
  };
  const keepText = (key) => {
    const ta = document.querySelector(`[data-cm="${CSS.escape(key)}"] textarea`);
    if (ta) cm._text[key] = ta.value;
  };

  document.addEventListener('click', (e) => {
    const v = e.target.closest('[data-poll-vote]');
    if (v) {
      const k = v.dataset.key;
      db.votes[k] = v.dataset.pollVote; save(); rerender(k);
      const box = document.querySelector(`[data-cm="${CSS.escape(k)}"]`); if (box) box.classList.add('just');
      return;
    }
    const si = e.target.closest('[data-star-input]');
    if (si) { setRating(si.dataset.key, starFromEvent(si, e)); return; }
    const tg = e.target.closest('[data-rv-tag]');
    if (tg) {
      const k = tg.dataset.key; const d = (cm._draft[k] = cm._draft[k] || { stars: 0, tag: null });
      d.tag = d.tag === tg.dataset.rvTag ? null : tg.dataset.rvTag;
      keepText(k); rerender(k); return;
    }
    const lk = e.target.closest('[data-like]');
    if (lk) {
      const id = lk.dataset.like;
      if (db.likes[id]) delete db.likes[id]; else db.likes[id] = 1;
      save(); rerender(lk.dataset.key);
      const nb = document.querySelector(`[data-like="${CSS.escape(id)}"]`); if (nb && db.likes[id]) nb.classList.add('burst');
    }
  });
  document.addEventListener('mousemove', (e) => {
    const si = e.target.closest('[data-star-input]');
    if (si) si.style.setProperty('--h', (starFromEvent(si, e) / 5 * 100) + '%');
  });
  document.addEventListener('mouseout', (e) => {
    const si = e.target.closest('[data-star-input]');
    if (si && !si.contains(e.relatedTarget)) si.style.removeProperty('--h');
  });
  document.addEventListener('keydown', (e) => {
    const si = e.target.closest && e.target.closest('[data-star-input]');
    if (!si) return;
    const cur = (cm._draft[si.dataset.key] || {}).stars || 0;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); setRating(si.dataset.key, Math.min(5, (cur || 0) + 0.5)); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); setRating(si.dataset.key, Math.max(0.5, (cur || 1) - 0.5)); }
  });
  document.addEventListener('submit', (e) => {
    const f = e.target.closest('[data-rv-form]');
    if (!f) return;
    e.preventDefault();
    const k = f.dataset.key, d = cm._draft[k] || {};
    const text = f.text.value.trim();
    const err = f.querySelector('.rv-err');
    if (!d.stars) { err.textContent = C.tr('Сначала поставьте звёзды.', 'Pick a star rating first.'); f.classList.add('shake'); setTimeout(() => f.classList.remove('shake'), 400); return; }
    const list = (db.reviews[k] = db.reviews[k] || []);
    list.unshift({ id: k + '#u' + Date.now(), who: 'you', stars: d.stars, tag: d.tag, text: { ru: text, en: text }, likes: 0, ts: Date.now() });
    db.ratings[k] = { stars: d.stars, tag: d.tag, ts: Date.now() };
    cm._text[k] = '';
    save(); rerender(k);
  });

  cm.reset = () => { db = { votes: {}, ratings: {}, reviews: {}, likes: {} }; save(); };
})();
