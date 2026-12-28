/* =====================================================================
   UFC Predictor — сообщество: голосование «А ты за кого?», оценка боя
   звёздами и отзывы зрителей.
   ---------------------------------------------------------------------
   Общего сервера нет, поэтому показываем только настоящие данные этого
   браузера (localStorage): один голос и одна оценка на бой — повторный
   клик меняет выбор, а не добавляет голос. Счётчики начинаются с нуля,
   никаких «базовых» голосов, оценок и отзывов нет.
   ===================================================================== */
window.UFC = window.UFC || {};

(function () {
  const cm = (UFC.community = {});
  let C = null; // { esc, tr, L, surname }
  cm.init = (ctx) => { C = ctx; };

  /* ---------- хранилище ---------- */
  const KEY = 'ufc-community-v1';
  const empty = () => ({ votes: {}, ratings: {}, reviews: {} });
  const load = () => {
    try {
      const d = Object.assign(empty(), JSON.parse(localStorage.getItem(KEY) || '{}'));
      delete d.likes; // лайков больше нет — убираем старые данные
      return d;
    } catch (e) { return empty(); }
  };
  let db = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* приватный режим */ } };

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const plural = (n, one, few, many) => { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? few : many; };
  const fmtN = (n) => n.toLocaleString(C.tr('ru-RU', 'en-US'));
  const ago = (ts) => {
    if (!ts) return '';
    const s = Math.max(0, (Date.now() - ts) / 1000);
    if (s < 60) return C.tr('только что', 'just now');
    if (s < 3600) { const m = Math.floor(s / 60); return C.tr(`${m} мин назад`, `${m} min ago`); }
    if (s < 86400) { const h = Math.floor(s / 3600); return C.tr(`${h} ч назад`, `${h} h ago`); }
    return new Date(ts).toLocaleDateString(C.tr('ru-RU', 'en-US'), { day: 'numeric', month: 'short', year: 'numeric' });
  };

  /* Реестр отрисованных блоков: перерисовываем точечно, без перезагрузки страницы */
  const reg = new Map();
  const rerender = (key) => {
    const item = reg.get(key); if (!item) return;
    document.querySelectorAll(`[data-cm="${CSS.escape(key)}"]`).forEach((el) => { el.outerHTML = item.render(); });
  };

  /* =====================================================================
     1) ГОЛОСОВАНИЕ «А ТЫ ЗА КОГО?»
     ===================================================================== */
  // opts.plain — без прогноза модели (раздел RAF): просто два имени, без «фаворита» и «апсета»
  cm.poll = (key, res, opts = {}) => {
    const render = () => {
      const { esc, tr, surname } = C;
      const plain = !!opts.plain;
      const fav = plain ? res.a : res.fav, pct = Math.round(Math.max(res.winA, res.winB));
      const dog = fav === res.a ? res.b : res.a;
      const mine = db.votes[key] || null;
      // Только реальные голоса: до первого голоса — 0 и 50/50
      const total = mine ? 1 : 0;
      const agree = mine === 'agree' ? 1 : 0;
      const pA = total ? Math.round(agree / total * 100) : 50, pU = 100 - pA;
      return `<div class="poll ${mine ? 'voted' : ''} ${opts.compact ? 'poll-compact' : ''}" data-cm="${esc(key)}">
        <p class="poll-q">${tr('А ты за кого?', 'Who you got?')}</p>
        <div class="poll-btns">
          <button type="button" class="poll-btn poll-agree ${mine === 'agree' ? 'on' : ''}" data-poll-vote="agree" data-key="${esc(key)}" aria-pressed="${mine === 'agree'}"${plain ? '' : ` title="${tr('Фаворит модели', 'Model favourite')} · ${pct}%"`}>${esc(surname(fav))}</button>
          <button type="button" class="poll-btn poll-upset ${mine === 'upset' ? 'on' : ''}" data-poll-vote="upset" data-key="${esc(key)}" aria-pressed="${mine === 'upset'}"${plain ? '' : ` title="${tr('Апсет', 'Upset')}"`}>${esc(surname(dog))}${plain ? '' : ` <small>${tr('апсет', 'upset')}</small>`}</button>
        </div>
        <div class="poll-res" ${mine ? '' : 'aria-hidden="true"'}>
          <div class="poll-bar"><i class="pa" style="width:${pA}%"></i><i class="pu" style="width:${pU}%"></i></div>
          <div class="poll-nums">
            <span class="pa-t">${pA}% ${tr(`за ${esc(surname(fav, 'a'))}`, esc(surname(fav)))}</span>
            <span class="muted">${fmtN(total)} ${tr(plural(total, 'голос', 'голоса', 'голосов'), total === 1 ? 'vote' : 'votes')}</span>
            <span class="pu-t">${pU}% ${tr(`за ${esc(surname(dog, 'a'))}`, esc(surname(dog)))}</span>
          </div>
          ${mine && !opts.compact ? `<p class="poll-note muted">${tr('Ваш голос сохранён в этом браузере.', 'Your vote is saved in this browser.')}</p>` : ''}
        </div>
      </div>`;
    };
    reg.set(key, { render });
    return render();
  };

  /* =====================================================================
     2) ОЦЕНКА БОЯ И ОТЗЫВЫ
     ===================================================================== */
  const TAGS = {
    fotn:   { ru: 'Бой вечера',        en: 'Fight of the Night', ico: '🏆' },
    ko:     { ru: 'Безумный нокаут',   en: 'Insane KO',          ico: '💥' },
    war:    { ru: 'Рубка',             en: 'Absolute war',       ico: '⚔️' },
    master: { ru: 'Мастер-класс',      en: 'Masterclass',        ico: '🎓' },
    boring: { ru: 'Скучная борьба',    en: 'Boring grappling',   ico: '😴' },
    robbery:{ ru: 'Ограбление судей',  en: 'Judges robbery',     ico: '🚨' }
  };

  const starsHTML = (val, cls = '') => `<span class="stars ${cls}" style="--v:${(val / 5 * 100).toFixed(1)}%" aria-hidden="true"><span class="stars-bg">★★★★★</span><span class="stars-fg">★★★★★</span></span>`;

  cm.rating = (key) => {
    const render = () => {
      const { esc, tr, L } = C;
      const mine = db.ratings[key] || null;
      const n = mine ? 1 : 0;
      const avg = mine ? mine.stars : 0;
      const draft = (cm._draft[key] = cm._draft[key] || { stars: mine ? mine.stars : 0, tag: mine && mine.tag || null });
      const list = (db.reviews[key] || []).slice().sort((x, y) => (y.ts || 0) - (x.ts || 0));
      const tagChip = (t) => t && TAGS[t] ? `<span class="rv-tag rv-tag-${t}">${TAGS[t].ico} ${esc(L(TAGS[t]))}</span>` : '';
      return `<div class="rate" data-cm="${esc(key)}">
        <div class="rate-top">
          <div class="rate-avg">
            <b>${n ? avg.toFixed(1) : '—'}</b>${starsHTML(avg, 'stars-lg')}
            <span class="muted">${n ? `${fmtN(n)} ${tr(plural(n, 'оценка', 'оценки', 'оценок'), n === 1 ? 'rating' : 'ratings')}` : tr('Оценок пока нет', 'No ratings yet')}</span>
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
        ${list.length ? `<ul class="rv-list">${list.map((x, i) => `<li class="rv rv-mine" style="--i:${i}">
          <div class="rv-head"><span class="rv-ava" aria-hidden="true">★</span><b>${tr('Вы', 'You')}</b>${starsHTML(x.stars, 'stars-sm')}${tagChip(x.tag)}<span class="muted small">${ago(x.ts)}</span></div>
          ${x.text && L(x.text) ? `<p>${esc(L(x.text))}</p>` : ''}
        </li>`).join('')}</ul>`
          : `<p class="rv-empty">${tr('Пока нет отзывов. Будь первым, кто оценит бой!', 'No reviews yet. Be the first to rate this fight!')}</p>`}
        <p class="muted small">${tr('Оценка и отзывы сохраняются в этом браузере.', 'Your rating and reviews are saved in this browser.')}</p>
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
      keepText(k); rerender(k);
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
    list.unshift({ id: k + '#u' + Date.now(), stars: d.stars, tag: d.tag, text: { ru: text, en: text }, ts: Date.now() });
    db.ratings[k] = { stars: d.stars, tag: d.tag, ts: Date.now() };
    cm._text[k] = '';
    save(); rerender(k);
  });

  cm.reset = () => { db = empty(); save(); };
})();
