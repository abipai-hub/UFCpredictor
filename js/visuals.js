/* =====================================================================
   UFC Predictor — визуальный слой «аналитического терминала»
   ---------------------------------------------------------------------
   UFC.vis.photos      — портреты бойцов: ufc.com → Википедия → аватар-плейсхолдер
   UFC.vis.live        — «живые» аватары при наведении + отклик на нажатие (волна)
   UFC.vis.lore        — бейджи-отсылки и фирменные фразы (тултипы)
   UFC.vis.form        — серия/форма по боям из базы карточек
   UFC.vis.scorecards  — записки судей по раундам, Media vs Judges
   UFC.vis.strikeMap   — карта зон попаданий (голова / корпус / ноги)
   Подключается до app.js; app.js вызывает UFC.vis.init(ctx).
   ===================================================================== */
window.UFC = window.UFC || {};

(function () {
  let C = null; // контекст из app.js: esc, tr, L, byId, surname, avatar
  const vis = (UFC.vis = {});
  vis.init = (ctx) => { C = ctx; };

  /* ---------- детерминированный «рандом» (одинаковый при каждом рендере) ---------- */
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rng = (seed) => { let x = hash(seed) || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  /* ---------- цвета дивизионов для фолбэк-аватаров ---------- */
  vis.DIV_COLORS = {
    FLW: ['#1aa39a', '#08312e'], BW: ['#2a8fd6', '#0a2740'], FW: ['#3dbb6a', '#0d3320'], LW: ['#e0a32a', '#3f2b07'],
    WW: ['#e8742b', '#41200a'], MW: ['#d8423b', '#3f0f0d'], LHW: ['#9b5de5', '#2a1342'], HW: ['#7d8794', '#1d2127'],
    WSW: ['#e05a9b', '#3d1028'], WFLW: ['#c86bd6', '#33123a'], WBW: ['#d4708a', '#3a1420']
  };
  vis.silhouette = '<svg class="ava-sil" viewBox="0 0 64 64" aria-hidden="true"><path d="M32 8c7 0 12 5.5 12 13s-5 14-12 14-12-6.5-12-14S25 8 32 8zm-22 56c1-13 10-21 22-21s21 8 22 21z"/></svg>';

  /* =====================================================================
     1) ФОТО. Основной источник — официальные портреты ufc.com (js/data/photos.js,
        прозрачный фон, лицо по центру). Если портрет не загрузился — запасной путь:
        Wikipedia Action API (prop=pageimages) → thumbnail с Wikimedia Commons.
        Один запрос на пачку до 25 бойцов (до 50 заголовков): «Имя» и «Имя (fighter)».
        Несуществующие статьи приходят как missing, а не 404 — консоль чистая.
        Проверяем, что статья про бойца (описание содержит martial/fighter…)
        и это не страница неоднозначности. Ответы кэшируются в localStorage.
        Нет фото / ошибка загрузки → остаётся стильный аватар-бейдж.
     ===================================================================== */
  const PHOTO_KEY = 'ufc-photos-v2';
  const WIKI_TITLE = { // явные заголовки там, где имя неоднозначно
    'charles-johnson': 'Charles Johnson (fighter)', 'david-martinez': 'David Martínez (fighter)',
    'daniel-rodriguez': 'Daniel Rodriguez (fighter)', 'johnny-walker': 'Johnny Walker (fighter)',
    'steve-garcia': 'Steve Garcia (fighter)', 'tom-nolan': 'Tom Nolan (fighter)', 'patricio-pitbull': 'Patrício Freire',
    'valter-walker': 'Valter Walker', 'kevin-holland': 'Kevin Holland (fighter)', 'sean-brady': 'Sean Brady (fighter)',
    'josh-emmett': 'Josh Emmett', 'arnold-allen': 'Arnold Allen (fighter)', 'brendan-allen': 'Brendan Allen (fighter)',
    'anthony-hernandez': 'Anthony Hernandez (fighter)', 'mike-malott': 'Mike Malott', 'tim-elliott': 'Tim Elliott (fighter)',
    // тёзки: в UFC два Бруно Силвы (наш — наилегчайший «Bulldog», 1990 г. р.)
    'bruno-silva': 'Bruno Silva (fighter, born 1990)', 'junyong-park': 'Park Jun-yong', 'mateusz-rebecki': 'Mateusz Rębecki'
  };
  let cache = {};
  try { cache = JSON.parse(localStorage.getItem(PHOTO_KEY) || '{}'); } catch (e) { cache = {}; }
  const saveCache = () => { try { localStorage.setItem(PHOTO_KEY, JSON.stringify(cache)); } catch (e) { /* quota */ } };
  const isFighterPage = (desc) => /martial|fighter|wrestler|kickbox|boxer|judoka|sambo|grappl/i.test(desc || '');
  const API = 'https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&redirects=1'
    + '&prop=pageimages%7Cdescription%7Cpageprops&ppprop=disambiguation&piprop=thumbnail&pithumbsize=320&titles=';

  /* titles[] → { title: { thumb, desc, disamb } | null } с учётом нормализации и редиректов */
  async function lookup(titles) {
    const r = await fetch(API + encodeURIComponent(titles.join('|')));
    if (!r.ok) throw new Error('wiki ' + r.status);
    const q = (await r.json()).query || {};
    const final = {};
    titles.forEach((t) => { final[t] = t; });
    const follow = (list) => (list || []).forEach((n) => Object.keys(final).forEach((k) => { if (final[k] === n.from) final[k] = n.to; }));
    follow(q.normalized); follow(q.redirects);
    const pages = {};
    (q.pages || []).forEach((p) => { pages[p.title] = p; });
    const out = {};
    titles.forEach((t) => {
      const p = pages[final[t]];
      out[t] = p && !p.missing && !p.invalid
        ? { thumb: (p.thumbnail && p.thumbnail.source) || '', desc: p.description || '', disamb: !!(p.pageprops && 'disambiguation' in p.pageprops) }
        : null;
    });
    return out;
  }

  /* Пачки: собираем бойцов без кэша и спрашиваем Википедию по 25 за раз */
  const wanted = new Set(), inflight = new Set();
  let flushTimer = 0, busy = false;
  const candidates = (f) => (WIKI_TITLE[f.id] ? [WIKI_TITLE[f.id]] : [f.name, f.name + ' (fighter)']);
  function attachAll(id, url) { document.querySelectorAll(`.ava[data-fid="${id}"]`).forEach((n) => attach(n, url, 'wiki')); }
  async function flush() {
    flushTimer = 0;
    if (busy) return;
    busy = true;
    try {
      while (wanted.size) {
        const ids = [...wanted].slice(0, 25);
        ids.forEach((id) => { wanted.delete(id); inflight.add(id); });
        const fs = ids.map((id) => C.byId[id]).filter(Boolean);
        let res;
        try { res = await lookup([...new Set(fs.flatMap(candidates))]); }
        catch (e) { ids.forEach((id) => inflight.delete(id)); break; } // сеть недоступна — не кэшируем, попробуем позже
        fs.forEach((f) => {
          const hit = candidates(f).map((t) => res[t]).find((p) => p && !p.disamb && isFighterPage(p.desc));
          cache[f.id] = (hit && hit.thumb) || '';
          inflight.delete(f.id);
          attachAll(f.id, cache[f.id]);
        });
        saveCache();
      }
    } finally { busy = false; }
  }
  function want(f) {
    if (inflight.has(f.id) || wanted.has(f.id)) return;
    wanted.add(f.id);
    if (!flushTimer) flushTimer = setTimeout(flush, 60);
  }
  /* kind: 'ufc' — официальный портрет ufc.com (headshot на прозрачном фоне), 'wiki' — фото из Википедии */
  function attach(el, url, kind, onFail) {
    if (!url || el.querySelector('img')) return;
    const img = new Image();
    img.className = 'ava-img'; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; img.referrerPolicy = 'no-referrer';
    el.classList.toggle('is-ufc', kind === 'ufc');
    img.addEventListener('load', () => {
      el.classList.add('has-img');
      // крупный портрет (профиль, карточка боя) — второй кадр подгружаем заранее, в простое
      if (kind === 'ufc' && HOVERABLE && (el.classList.contains('ava-xl') || el.classList.contains('ava-lg'))) idle(() => prepLive(el));
    });
    img.addEventListener('error', () => { // битая ссылка: убираем картинку, остаётся аватар-плейсхолдер
      img.remove(); el.classList.remove('has-img', 'is-ufc', 'has-live');
      el.querySelectorAll('.ava-live').forEach((n) => n.remove()); // второй кадр рассчитан под портрет ufc.com
      if (onFail) onFail();
    });
    img.src = url;
    el.appendChild(img);
  }
  /* Запасной путь: фото из Википедии (кэш или пакетный запрос), иначе — плейсхолдер */
  function wikiPhoto(el, f) {
    if (cache[f.id] !== undefined) { attach(el, cache[f.id], 'wiki'); return; }
    want(f);
  }
  const ufcFailed = new Set(); // портреты ufc.com, которые не загрузились в этой сессии
  vis.hydratePhotos = (root) => {
    if (!C) return;
    (root || document).querySelectorAll('.ava[data-fid]:not([data-ph])').forEach((el) => {
      el.dataset.ph = '1';
      const f = C.byId[el.dataset.fid];
      if (!f) return;
      if (f.photo) { attach(el, f.photo, 'wiki'); return; }
      const big = el.classList.contains('ava-lg') || el.classList.contains('ava-xl');
      const url = !ufcFailed.has(f.id) && UFC.photoUrl ? UFC.photoUrl(f.id, big) : '';
      if (url) { attach(el, url, 'ufc', () => { ufcFailed.add(f.id); wikiPhoto(el, f); }); return; }
      wikiPhoto(el, f);
    });
  };
  /* Любой перерендер (роуты, ростер, пикер, лента) — сразу подтягиваем фото */
  vis.watch = () => {
    let raf = 0;
    new MutationObserver(() => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; vis.hydratePhotos(); }); })
      .observe(document.body, { childList: true, subtree: true });
    vis.hydratePhotos();
    vis.live();
  };

  /* =====================================================================
     1б) ЖИВОЙ АВАТАР. Наведение на карточку бойца или боя (или фокус с клавиатуры)
         «оживляет» портрет: плавный кроссфейд на второй официальный кадр
         (js/data/photos-live.js), микро-зум, лёгкий наклон к сопернику, блик
         и подсветка угла. Кадр грузится только при первом наведении и показывается
         лишь после decode() — без рывков и битых картинок; не загрузился —
         остаются зум и подсветка на основном портрете. Крупные аватары
         (профиль, карточка боя) подгружают второй кадр заранее, в простое.
         На тач-устройствах наведения нет — только отклик на нажатие.
     ===================================================================== */
  const HOVERABLE = !!(window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches);
  const idle = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 2500 }) : setTimeout(fn, 500));
  const liveFailed = new Set(); // вторые кадры, которые не загрузились в этой сессии
  function prepLive(el) {
    if (el.dataset.live || !el.classList.contains('is-ufc')) return;
    const id = el.dataset.fid, v = UFC.PHOTOS_LIVE && UFC.PHOTOS_LIVE[id];
    if (!v || liveFailed.has(id)) { el.dataset.live = 'none'; return; }
    el.dataset.live = 'loading';
    const img = new Image();
    img.className = 'ava-live'; img.alt = ''; img.decoding = 'async'; img.referrerPolicy = 'no-referrer';
    img.style.width = v[1] + '%'; img.style.left = v[2] + '%'; img.style.top = v[3] + '%';
    img.src = UFC.liveUrl(id);
    img.decode().then(() => {
      if (!el.classList.contains('is-ufc')) { el.dataset.live = 'none'; return; } // основной портрет ушёл на запасной источник
      el.appendChild(img);
      void img.offsetWidth; // фиксируем прозрачное состояние — кроссфейд проиграется, а не «щёлкнет»
      el.dataset.live = 'ready';
      el.classList.add('has-live');
    }).catch(() => { liveFailed.add(id); el.dataset.live = 'none'; });
  }

  // «Хозяева» аватаров: наведение на любую точку карточки оживляет её портреты
  const HOSTS = '.fcard, .mcard, .fc, .hl, .quote, .rcard, .rk-row, .rk-champ, .p-head, .post, .sc-f, .champ, .tale-f, .ptile, .slot';
  const avasOf = (host) => [...host.querySelectorAll('.ava')].filter((a) => a.closest(HOSTS) === host);
  function setLive(host, on) {
    avasOf(host).forEach((a) => {
      a.classList.toggle('is-live', on);
      if (on && a.dataset.fid) prepLive(a);
    });
  }
  // цепочка вложенных карточек от узла вверх (цитата внутри карточки боя и т. п.)
  const chainOf = (node) => {
    const c = [];
    for (let n = node && node.closest ? node.closest(HOSTS) : null; n; n = n.parentElement ? n.parentElement.closest(HOSTS) : null) c.push(n);
    return c;
  };
  // мышь и клавиатура ведут свои цепочки: прокрутка под неподвижным курсором не гасит карточку в фокусе
  let ptrChain = [], kbChain = [], liveHosts = [];
  function syncLive() {
    const next = [...new Set([...ptrChain, ...kbChain])];
    liveHosts.forEach((h) => { if (!next.includes(h)) setLive(h, false); });
    next.forEach((h) => { if (!liveHosts.includes(h)) setLive(h, true); });
    liveHosts = next;
  }

  // Нажатие: аватары карточки коротко «вдавливаются»
  let pressed = [];
  const release = () => { pressed.forEach((a) => a.classList.remove('is-press')); pressed = []; };
  function press(e) {
    const host = e.target.closest && e.target.closest(HOSTS);
    if (!host) return;
    pressed = avasOf(host);
    pressed.forEach((a) => a.classList.add('is-press'));
  }

  // Волна от точки нажатия на кнопках, вкладках и фильтрах
  const RIPPLE = '.btn, .chip, .poll-btn, .pick, .seg span, .sc-tabs button, .smap-tabs button, .lang button, .rk-div, .rv-chip, .sync-btn, .sync-gear';
  function ripple(e, center) {
    const b = e.target.closest && e.target.closest(RIPPLE);
    if (!b || b.disabled || !b.isConnected) return;
    const r = b.getBoundingClientRect(), s = Math.max(r.width, r.height) * 2;
    const x = center ? r.width / 2 : e.clientX - r.left, y = center ? r.height / 2 : e.clientY - r.top;
    const i = document.createElement('i');
    i.className = 'rip'; i.setAttribute('aria-hidden', 'true');
    i.style.cssText = `width:${s}px;height:${s}px;left:${x - s / 2}px;top:${y - s / 2}px`;
    b.appendChild(i);
    const done = () => i.remove();
    i.addEventListener('animationend', done, { once: true });
    setTimeout(done, 800); // анимации отключены (reduced motion) — всё равно убираем
  }

  let liveOn = false;
  vis.live = () => {
    if (liveOn) return;
    liveOn = true;
    const byMouse = (e) => e.pointerType === 'mouse' || e.pointerType === 'pen';
    document.addEventListener('pointerover', (e) => { if (byMouse(e)) { ptrChain = chainOf(e.target); syncLive(); } }, { passive: true });
    document.addEventListener('pointerout', (e) => { if (byMouse(e) && !e.relatedTarget) { ptrChain = []; syncLive(); } }, { passive: true });
    const kbFocus = (n) => { try { return n.matches(':focus-visible'); } catch (err) { return false; } };
    document.addEventListener('focusin', (e) => { kbChain = e.target.matches && kbFocus(e.target) ? chainOf(e.target) : []; syncLive(); });
    document.addEventListener('focusout', (e) => { if (!e.relatedTarget) { kbChain = []; syncLive(); } });
    // мышь — волна сразу при нажатии; палец — только на настоящий тап (click), чтобы не «плескать» при прокрутке
    let lastPointer = 'mouse';
    document.addEventListener('pointerdown', (e) => {
      lastPointer = e.pointerType;
      if (e.button > 0) return;
      press(e);
      if (e.pointerType !== 'touch') ripple(e);
    }, { passive: true });
    document.addEventListener('click', (e) => {
      if (e.detail === 0) ripple(e, true); // Enter / пробел с клавиатуры — волна из центра
      else if (lastPointer === 'touch') ripple(e);
    }, { passive: true });
    ['pointerup', 'pointercancel', 'dragstart'].forEach((t) => document.addEventListener(t, release, { passive: true }));
    window.addEventListener('blur', () => { release(); ptrChain = []; kbChain = []; syncLive(); });
  };

  /* =====================================================================
     2) ЛОР: бейджи-отсылки и фирменные фразы. Это фан-сервис, а не статистика.
     ===================================================================== */
  /* [бейдж EN, тултип RU, тултип EN, бейдж RU] — в RU бейдж выводится кириллицей */
  const LORE = {
    'islam-makhachev': [['Dagestani Wrestling', 'Цепные переводы дагестанской школы · 17 побед подряд — рекорд UFC', 'Dagestani chain wrestling · 17 straight wins — a UFC record', 'Дагестанская борьба']],
    'umar-nurmagomedov': [['Dagestani Wrestling', 'Школа Нурмагомедовых: давление и контроль', 'The Nurmagomedov school: pressure and control', 'Дагестанская борьба']],
    'alex-pereira': [['Left Hook Cemetery 🏹', '«Шама!» — левый хук, на котором закончилось немало карьер', '"Chama!" — the left hook that ended plenty of careers', 'Кладбище левого хука 🏹']],
    'charles-oliveira': [['BMF Champion', 'Обладатель пояса BMF · «До Бронкс»', 'BMF belt holder · "Do Bronx"', 'Чемпион BMF']],
    'diego-lopes': [['BMF Contender', 'UFC 335: бой за пояс BMF с Оливейрой', 'UFC 335: BMF title fight with Oliveira', 'Претендент на BMF']],
    'max-holloway': [['Blessed Express', '«Всё благословенно!» — король объёма', '"It\'s Blessed!" — the volume king', 'Благословенный экспресс']],
    'justin-gaethje': [['The Highlight', 'Лоукики и война в каждом раунде', 'Leg kicks and a war every round', 'Хайлайт']],
    'ilia-topuria': [['El Matador', 'Охотник за нокаутами · левый хук', 'KO hunter · the left hook', 'Эль Матадор']],
    'khamzat-chimaev': [['Smash Everybody 🐺', '«Я разнесу всех»', '"I smash everybody"', 'Разнесу всех 🐺']],
    'sean-strickland': [['Tarzan', 'Джеб, глухая защита и треш-ток', 'The jab, the shell and the trash talk', 'Тарзан']],
    'merab-dvalishvili': [['The Machine', 'Бесконечный темп и десятки проходов', 'Endless pace and dozens of shots', 'Машина']],
    'petr-yan': [['No Mercy', 'Чемпионские раунды — его территория', 'Championship rounds are his territory', 'Без пощады']],
    'sean-omalley': [['Suga 🍬', 'Точность и дистанция', 'Accuracy and range', 'Сага 🍬']],
    'joshua-van': [['The Fearless', 'Объём и давление пять раундов', 'Volume and pressure for five rounds', 'Бесстрашный']],
    'alexander-volkanovski': [['The Great', 'Финты, IQ и камбэки', 'Feints, IQ and comebacks', 'Великий']],
    'paddy-pimblett': [['Scouse Baddy', '«Лэд!» — шоумен из Ливерпуля', '"Lad!"', 'Бэдди из Ливерпуля']],
    'israel-adesanya': [['Stylebender', 'Кикбоксер-шоумен', 'The kickboxing showman', 'Стайлбендер']],
    'tom-aspinall': [['Fast Finisher', 'Взрывные первые минуты', 'Explosive opening minutes', 'Быстрый финиш']],
    'ciryl-gane': [['Bon Gamin', 'Движение средневеса в теле тяжеловеса', 'Middleweight movement in a heavyweight frame', 'Бон Гамен']],
    'arman-tsarukyan': [['Ahalkalakets', 'Контроль сверху и граунд-энд-паунд', 'Top control and ground and pound', 'Ахалкалакец']],
    'josh-hokit': [['Pressure Cooker', 'Почти 8 значимых ударов в минуту', 'Nearly 8 significant strikes per minute', 'Скороварка']],
    'derrick-lewis': [['Black Beast', 'Мастер нокаутов тяжёлого веса', 'Heavyweight knockout artist', 'Чёрный зверь']],
    'bo-nickal': [['Folkstyle Elite', 'Элитная студенческая борьба', 'Elite collegiate wrestling', 'Элита фолкстайла']],
    'yaroslav-amosov': [['30-1', 'Один из лучших рекордов в ММА', 'One of the best records in MMA', '30-1']],
    'carlos-ulberg': [['Black Jag', 'Нокаут-левый хук, принёсший пояс', 'The left hook that won the belt', 'Чёрный ягуар']],
    'dricus-du-plessis': [['Stillknocks', 'Неудобный, но эффективный', 'Awkward but effective', 'Стиллнокс']],
    'joe-pyfer': [['Bodybagz', 'Финишировал Адесанью', 'Finished Adesanya', 'Бодибэгз']],
    'roman-kopylov': [['Short-Notice Hero', 'Вышел за три дня до турнира и победил Адесанью в Эр-Рияде', 'Took the Riyadh main event on three days\' notice and beat Adesanya', 'Герой замены']]
  };
  vis.lore = (f, max) => {
    const own = (LORE[f.id] || []).slice();
    if (f.rec && f.rec[1] === 0 && f.rec[0] >= 8) own.push(['Undefeated', `Без поражений: ${f.rec[0]}-0`, `Unbeaten: ${f.rec[0]}-0`, UFC.isWomen(f.div) ? 'Непобеждённая' : 'Непобеждённый']);
    return own.slice(0, max || 2).map(([t, ru, en, tRu]) => `<span class="lore" title="${C.esc(C.tr(ru, en))}">${C.esc(C.tr(tRu || t, t))}</span>`).join('');
  };

  /* =====================================================================
     3) ФОРМА: серия по боям в базе карточек (+ подтверждённые серии из СМИ)
     ===================================================================== */
  const KNOWN_STREAK = { 'islam-makhachev': 'W17', 'israel-adesanya': 'L5' }; // ufc.com / ESPN / Sky Sports; L5 — после Копылова (5 дек 2026)
  vis.form = (f) => {
    const out = [];
    (UFC.EVENTS || []).filter((e) => e.status === 'past').forEach((e) => e.fights.forEach((x) => {
      if (!x.result || (x.a !== f.id && x.b !== f.id)) return;
      const r = x.result;
      out.push({ date: e.date || '', res: r.nc ? 'NC' : r.draw ? 'D' : r.winner === f.id ? 'W' : 'L' });
    }));
    out.sort((x, y) => y.date.localeCompare(x.date));
    const last = out.slice(0, 5).map((o) => o.res);
    let streak = '';
    if (KNOWN_STREAK[f.id]) streak = KNOWN_STREAK[f.id];
    else if (last.length && (last[0] === 'W' || last[0] === 'L')) {
      let n = 0; while (n < last.length && last[n] === last[0]) n++;
      streak = last[0] + n;
    }
    return { last, streak, known: !!KNOWN_STREAK[f.id] };
  };
  vis.streakChip = (f) => {
    const fm = vis.form(f);
    if (!fm.streak) return '';
    const tip = fm.known ? C.tr('Подтверждённая серия (СМИ / ufc.com)', 'Confirmed streak (media / ufc.com)') : C.tr('Серия по боям в базе карточек (2025–26)', 'Streak from fights in the card database (2025–26)');
    return `<span class="streak streak-${fm.streak[0].toLowerCase()}" title="${tip}">${fm.streak}</span>`;
  };
  vis.formDots = (f) => vis.form(f).last.map((r) => `<i class="fd fd-${r.toLowerCase()}" title="${r}"></i>`).join('');

  /* =====================================================================
     4) ЗАПИСКИ СУДЕЙ ПО РАУНДАМ
        • прошедший бой: итоговые записки официальные; разбивка по раундам
          берётся из данных (rounds) или РЕКОНСТРУИРУЕТСЯ по итоговому счёту;
        • предстоящий бой / сравнение: СИМУЛЯЦИЯ по прогнозу модели;
        • «Media vs Judges» — смоделированная оценка медиа/фанатов (SIM).
     ===================================================================== */
  // Разложить итог (sa:sb, n раундов) на раунды. order — порядок «силы» раундов стороны A.
  function splitCard(sa, sb, n, order) {
    const hi = Math.max(sa, sb), lo = Math.min(sa, sb), aHi = sa >= sb;
    const k = hi - 9 * n;                 // раундов, где «старшая» сторона получила 10
    const e = 10 * n - k - lo;            // из них 10-8
    if (k < 0 || k > n || e < 0 || e > k) return null;
    const rounds = Array.from({ length: n }, () => null);
    const pref = aHi ? order : order.slice().reverse();
    pref.slice(0, k).forEach((ri, j) => { rounds[ri] = j < e ? [10, 8] : [10, 9]; });
    rounds.forEach((r, i) => { if (!r) rounds[i] = [9, 10]; });
    return aHi ? rounds : rounds.map(([x, y]) => [y, x]);
  }

  function roundOrder(seed, n, lateBias) {
    const rnd = rng(seed);
    return Array.from({ length: n }, (_, i) => ({ i, s: rnd() + (lateBias || 0) * (i / Math.max(1, n - 1)) }))
      .sort((x, y) => y.s - x.s).map((x) => x.i);
  }

  function mediaFor(judgeRounds, seed) {
    const rnd = rng(seed + ':media');
    const n = judgeRounds[0].length;
    return Array.from({ length: n }, (_, i) => {
      const redVotes = judgeRounds.filter((j) => j[i][0] > j[i][1]).length;
      const base = [18, 42, 58, 82][redVotes] ?? 50;
      return Math.round(clamp(base + (rnd() - 0.5) * 18, 6, 94)); // % медиа/фанатов за красный угол
    });
  }

  /* Прошедший бой → данные таблицы */
  vis.cardsFromResult = (fight, a, b) => {
    const r = fight.result;
    if (!r || !r.cards) return null;
    if (!r.judgeRounds && r.cardsFor && r.cardsFor.includes('?')) return null; // сторона неизвестна — не реконструируем
    const n = fight.rounds;
    const winnerIsA = r.winner ? r.winner === a.id : true;
    // Сильные раунды стороны A: у кого кардио лучше, тот чаще забирает поздние раунды
    const lateBias = clamp((a.r.cardio - b.r.cardio) / 10, -1, 1) * 0.6;
    const order = roundOrder(fight.a + fight.b + 'R', n, lateBias);
    const judges = r.cards.map((c, i) => {
      if (r.judgeRounds && r.judgeRounds[i]) return r.judgeRounds[i]; // точная разбивка из данных
      const [x, y] = c.split('-').map(Number);           // x — очки победителя (или угла A при ничьей)
      const [sa, sb] = winnerIsA ? [x, y] : [y, x];
      return splitCard(sa, sb, n, order) || null;
    });
    if (judges.some((j) => !j)) return null;
    return { n, judges, exact: !!r.judgeRounds, kind: 'past', source: r.judgeRoundsSource, names: r.judgeNames, src: r.judgeSrc, deduction: r.deduction };
  };

  /* Предстоящий бой / сравнение → симуляция по прогнозу */
  vis.cardsFromSim = (res, n, seed) => {
    const pA = res.winA / 100;
    const cardioTilt = clamp((res.a.r.cardio - res.b.r.cardio) / 40, -0.25, 0.25);
    const judges = [[], [], []];
    const rnd = rng(seed);
    for (let i = 0; i < n; i++) {
      const late = n > 1 ? i / (n - 1) - 0.5 : 0;
      const pr = clamp(0.5 + (pA - 0.5) * 0.95 + cardioTilt * late * 0.5 + (rnd() - 0.5) * 0.18, 0.05, 0.95);
      const clear = Math.abs(pr - 0.5) > 0.16;
      const consensus = rnd() < pr;
      judges.forEach((j) => {
        const red = clear ? consensus : rnd() < pr;
        const blowout = (red ? pr : 1 - pr) > 0.86 && rnd() < 0.5;
        j.push(red ? [10, blowout ? 8 : 9] : [blowout ? 8 : 9, 10]);
      });
    }
    return { n, judges, kind: 'sim', decPct: res.method.dec };
  };

  vis.scorecards = ({ a, b, data, seed }) => {
    if (!data) return '';
    const { esc, tr, surname, avatar } = C;
    const n = data.n;
    const media = mediaFor(data.judges, seed);
    const tot = (j) => j.reduce((s, [x, y]) => [s[0] + x, s[1] + y], [0, 0]);
    const disputed = Array.from({ length: n }, (_, i) => {
      const reds = data.judges.filter((j) => j[i][0] > j[i][1]).length;
      const blues = data.judges.filter((j) => j[i][0] < j[i][1]).length;
      const judgesRed = reds > blues, judgesBlue = blues > reds;
      const mediaRed = media[i] >= 50;
      return { split: reds > 0 && blues > 0, media: (judgesRed && !mediaRed) || (judgesBlue && mediaRed) };
    });
    const official = data.source === 'official';
    const label = { past: official ? tr('Официальные записки по раундам', 'Official round-by-round cards') : data.exact ? tr('Разбивка по раундам — по данным отчётов', 'Round-by-round split — from published reports') : tr('Итоговые записки официальные; разбивка по раундам реконструирована по итоговому счёту', 'Final cards are official; the round-by-round split is reconstructed from the totals'),
      sim: tr(`Симуляция модели: так могли бы выглядеть записки, если бой дойдёт до решения (≈${data.decPct}% по модели)`, `Model simulation: what the cards could look like if it goes the distance (≈${data.decPct}% per the model)`) }[data.kind];
    const cell = ([x, y], i) => `<td class="sc-c ${x > y ? 'sc-r' : x < y ? 'sc-b' : 'sc-e'} ${x === 8 || y === 8 ? 'sc-8' : ''} ${disputed[i].split ? 'sc-disp' : ''}">${x}-${y}</td>`;
    const rowsJ = data.judges.map((j, ji) => {
      const [ta, tb] = tot(j);
      const nm = data.names && data.names[ji] && UFC.latinName(data.names[ji]);
      return `<tr style="--i:${ji}"><th${nm ? ' class="sc-judge"' : ''}>${nm ? esc(nm) :`${tr('Судья', 'Judge')} ${'ABC'[ji]}`}</th>${j.map(cell).join('')}<td class="sc-t ${ta > tb ? 'sc-r' : ta < tb ? 'sc-b' : 'sc-e'}">${ta}-${tb}</td></tr>`;
    }).join('');
    const rowM = `<tr class="sc-media"><th>${tr('Медиа / фанаты', 'Media / fans')} <span class="sim">SIM</span></th>${media.map((m, i) => `<td class="sc-c ${disputed[i].media ? 'sc-flag' : ''}"><span class="sc-mbar"><i style="width:${m}%"></i></span><small>${m}% · ${100 - m}%</small></td>`).join('')}<td class="sc-t muted">—</td></tr>`;
    const nDisp = disputed.filter((d) => d.split || d.media).length;
    return `<div class="sc" data-tab="judges">
      <div class="sc-head">
        <span class="sc-f red">${avatar(a, 'a', 'sm')}<b>${esc(surname(a))}</b></span>
        <div class="sc-tabs" role="tablist">
          <button type="button" data-sc-tab="judges" class="on">${tr('Судьи', 'Judges')}</button>
          <button type="button" data-sc-tab="media">${tr('Медиа vs судьи', 'Media vs judges')}</button>
        </div>
        <span class="sc-f blue"><b>${esc(surname(b))}</b>${avatar(b, 'b', 'sm')}</span>
      </div>
      <div class="sc-scroll"><table class="sc-table">
        <thead><tr><th></th>${Array.from({ length: n }, (_, i) => `<th class="${disputed[i].split || disputed[i].media ? 'sc-hd' : ''}">R${i + 1}${disputed[i].split || disputed[i].media ? ' ⚑' : ''}</th>`).join('')}<th>${tr('Итог', 'Total')}</th></tr></thead>
        <tbody>${rowsJ}${rowM}</tbody>
      </table></div>
      <p class="sc-note">${nDisp ? `⚑ ${tr(`Спорных раундов: ${nDisp} — судьи разошлись между собой или с медиа.`, `Disputed rounds: ${nDisp} — judges split or disagreed with the media.`)}` : tr('Спорных раундов нет — единогласная картина.', 'No disputed rounds — a unanimous picture.')}</p>
      ${data.deduction ? `<p class="sc-note">⚠ ${esc(C.L(data.deduction))}</p>` : ''}
      <p class="muted small">${label}${official && data.src ? ` (<a href="${esc(data.src)}" target="_blank" rel="noopener">mmadecisions.com</a>)` : ''}. ${data.names
        ? tr('Строка медиа — модельная оценка (SIM).', 'The media row is a model estimate (SIM).')
        : data.kind === 'sim'
          ? tr('Судьи A/B/C условные: бой ещё не прошёл. Строка медиа — модельная оценка (SIM).', 'Judges A/B/C are placeholders: the fight hasn\'t happened. The media row is a model estimate (SIM).')
          : tr('Судьи обозначены A/B/C: имена для этого боя не внесены. Строка медиа — модельная оценка (SIM).', 'Judges are labelled A/B/C: names for this fight aren\'t entered. The media row is a model estimate (SIM).')}</p>
    </div>`;
  };

  /* =====================================================================
     5) КАРТА ЗОН ПОПАДАНИЙ
        Профиль зон (голова/корпус/ноги) — оценка по стилю и статам бойца;
        число ударов — из статистики боя (если есть) или из SLpM × минуты.
     ===================================================================== */
  const LEG_KICKERS = new Set(['justin-gaethje', 'alex-pereira', 'alexander-volkanovski', 'rafael-fiziev', 'yair-rodriguez', 'israel-adesanya', 'jiri-prochazka', 'dan-hooker', 'kevin-vallejos', 'navajo-stirling', 'carlos-ulberg']);
  vis.zoneProfile = (f) => {
    let head = 58, body = 22, legs = 20;
    if (f.styles.includes('wrestler') && f.s.td >= 3) { head += 10; body -= 4; legs -= 6; }
    if (f.styles.includes('pressure')) { body += 5; head -= 5; }
    if (f.styles.includes('counter')) { head += 4; legs -= 4; }
    if (LEG_KICKERS.has(f.id)) { legs += 12; head -= 8; body -= 4; }
    // точность по зонам — оценка от карьерной точности; у дебютанта без статов её нет
    const acc = (f.imp || []).includes('acc') ? null : f.s.acc;
    const za = (k, lo, hi) => (acc == null ? null : Math.round(clamp(acc * k, lo, hi)));
    return {
      head: { share: head, acc: za(0.82, 20, 80) },
      body: { share: body, acc: za(1.3, 30, 90) },
      legs: { share: legs, acc: za(1.45, 35, 92) }
    };
  };

  function zoneComment(f, z, share) {
    const { tr } = C;
    if (z === 'legs') {
      if (f.id === 'alex-pereira') return tr('Лоукики, ломающие опорную ногу, — фирменное оружие наравне с левым хуком.', 'Calf-killing low kicks — a signature weapon alongside the left hook.');
      return share >= 28 ? tr('Акцент на лоу-кики для замедления передвижения и снятия опоры.', 'Low kicks to slow the movement and take away the base.')
        : tr('По ногам бьёт мало — резерв на случай смены плана.', 'Rarely kicks the legs — a reserve if the plan changes.');
    }
    if (z === 'body') {
      return f.styles.includes('pressure') ? tr('Работа по корпусу в прессинге: урон копится к чемпионским раундам.', 'Body work under pressure: damage that adds up for the championship rounds.')
        : tr('Корпус — точечно, чтобы открыть голову и сбить дыхание.', 'Pinpoint body shots to open up the head and sap the gas tank.');
    }
    if (f.styles.includes('wrestler') && f.s.td >= 3) return tr('Граунд-энд-паунд: значительная часть ударов в голову приходит из партера и клинча.', 'Ground and pound: much of the head damage comes from top position and the clinch.');
    if (f.r.pow >= 85) return tr('Тяжёлые попадания в голову на встречных — охота за нокаутом.', 'Heavy counter shots to the head — hunting the knockout.');
    return tr('Объём в голову: джеб и двойки с дистанции.', 'Volume to the head: the jab and one-twos at range.');
  }

  const BODY_SVG = (zones, prefix) => `
    <svg class="smap-svg" viewBox="0 0 120 250" aria-hidden="true">
      <defs><linearGradient id="${prefix}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".95"/><stop offset="1" stop-color="currentColor" stop-opacity=".55"/></linearGradient></defs>
      <g class="smap-zone" data-zone="head" style="--o:${zones.head}"><circle cx="60" cy="26" r="19"/><rect x="53" y="44" width="14" height="8" rx="3"/></g>
      <g class="smap-zone" data-zone="body" style="--o:${zones.body}"><path d="M30 56 Q60 48 90 56 L96 112 Q60 122 24 112 Z"/><path d="M28 60 L12 112 L20 116 L36 74 Z"/><path d="M92 60 L108 112 L100 116 L84 74 Z"/></g>
      <g class="smap-zone" data-zone="legs" style="--o:${zones.legs}"><path d="M26 116 Q60 126 94 116 L90 140 L66 140 L62 236 L48 236 L44 142 L30 140 Z"/><path d="M62 140 L90 140 L86 236 L72 236 Z"/></g>
    </svg>`;

  /* stats: { sigA, sigB, minutes, approxCount } */
  vis.strikeMap = ({ a, b, sigA, sigB, minutes, countSource, real, noCounts }) => {
    const { esc, tr, surname } = C;
    const zones = ['head', 'body', 'legs'];
    const zName = { head: tr('Голова', 'Head'), body: tr('Корпус', 'Body'), legs: tr('Ноги', 'Legs') };
    let pa, pb, ca, cb;
    if (real) {
      // Официальные попадания по зонам: доли считаются из реальных чисел
      const prof = (i) => {
        const c = Object.fromEntries(zones.map((z) => [z, real.zones[z][i]]));
        const tot = zones.reduce((s, z) => s + c[z], 0) || 1;
        const acc = real.sigAtt ? Math.round(real.sig[i] / Math.max(1, real.sigAtt[i]) * 100) : null;
        const p = Object.fromEntries(zones.map((z) => [z, { share: Math.round(c[z] / tot * 100), acc }]));
        return [p, c];
      };
      [pa, ca] = prof(0); [pb, cb] = prof(1);
    } else {
      pa = vis.zoneProfile(a); pb = vis.zoneProfile(b);
      if (!noCounts) {
        const landedA = sigA != null ? sigA : Math.round(a.s.slpm * minutes);
        const landedB = sigB != null ? sigB : Math.round(b.s.slpm * minutes);
        const split = (p, total) => {
          const raw = zones.map((z) => Math.round(total * p[z].share / 100));
          raw[0] += total - raw.reduce((s, v) => s + v, 0);
          return Object.fromEntries(zones.map((z, i) => [z, raw[i]]));
        };
        ca = split(pa, landedA); cb = split(pb, landedB);
      }
    }
    const side = (att, def, p, c, corner) => {
      const maxShare = Math.max(...zones.map((z) => p[z].share));
      const op = Object.fromEntries(zones.map((z) => [z, (0.25 + 0.75 * p[z].share / maxShare).toFixed(2)]));
      return `<div class="smap-side smap-${corner}">
        <p class="smap-cap"><b class="${corner === 'a' ? 'red' : 'blue'}">${esc(surname(att))}</b> → ${tr('по', 'on')} ${esc(surname(def, 'd'))}</p>
        <div class="smap-fig">${BODY_SVG(op, 'g' + corner)}
          <ul class="smap-legend">${zones.map((z) => `<li data-zone="${z}"><span>${zName[z]}</span>${c ? `<b>${c[z]}</b><small>${p[z].share}%</small>` : `<b>${p[z].share}%</b>`}</li>`).join('')}</ul>
        </div>
        ${zones.map((z) => `<div class="smap-info" data-z="${z}"><b>${zName[z]}: ${c ? `${c[z]} ${tr('уд.', 'sig.')} · ` : ''}${p[z].share}%${p[z].acc != null ? ` · ${real ? tr('точн. значимых', 'sig. acc.') : tr('оценка точн.', 'est. acc.')} ${p[z].acc}%` : ''}</b><p>${esc(zoneComment(att, z, p[z].share))}</p></div>`).join('')}
      </div>`;
    };
    return `<div class="smap" data-active="head">
      <div class="smap-tabs">${zones.map((z) => `<button type="button" data-zone="${z}" class="${z === 'head' ? 'on' : ''}">${zName[z]}</button>`).join('')}</div>
      <div class="smap-grid">${side(a, b, pa, ca, 'a')}${side(b, a, pb, cb, 'b')}</div>
      <p class="muted small">${real ? `✓ ${countSource}. ${tr('Наведите или нажмите на зону.', 'Hover or tap a zone.')}` : `≈ ${countSource}. ${tr('Распределение по зонам — оценка по стилю и статам бойцов (для этого боя официальной разбивки по зонам нет). Наведите или нажмите на зону.', 'The zone split is an estimate from each fighter\'s style and stats (no official per-zone data for this fight). Hover or tap a zone.')}`}</p>
    </div>`;
  };

  /* Делегированные обработчики: вкладки записок и зоны карты ударов */
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-sc-tab]');
    if (t) {
      const box = t.closest('.sc'); box.dataset.tab = t.dataset.scTab;
      box.querySelectorAll('[data-sc-tab]').forEach((x) => x.classList.toggle('on', x === t));
      return;
    }
    const z = e.target.closest('.smap [data-zone]');
    if (z) setZone(z);
  });
  document.addEventListener('mouseover', (e) => { const z = e.target.closest('.smap [data-zone]'); if (z) setZone(z); });
  function setZone(el) {
    const box = el.closest('.smap'); const zone = el.dataset.zone;
    if (box.dataset.active === zone) return;
    box.dataset.active = zone;
    box.querySelectorAll('.smap-tabs [data-zone]').forEach((x) => x.classList.toggle('on', x.dataset.zone === zone));
  }
})();
