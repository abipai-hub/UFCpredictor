/* =====================================================================
   UFC Predictor — интерфейс
   Хэш-роутинг без фреймворков:
     #/                     — главная: доска матчапов + Octagon Buzz
     #/roster               — ростер с поиском и фильтрами
     #/fighter/<id>         — профиль бойца
     #/vs/<a>/<b>/<rounds>  — сравнение и прогноз
   Выбор бойца везде идёт через модальный пикер (openPicker),
   язык переключается кнопками RU / EN в шапке.
   ===================================================================== */
/* Стартуем, когда загружены данные о боях (src/data/fights.json, см. js/data/events.js) */
(UFC.dataReady || Promise.resolve()).then(function () {
  // бойцы, которых добавил скрипт обновления (src/data/fighters-auto.json)
  if (UFC._addAutoFighters) UFC._addAutoFighters(UFC.AUTO_FIGHTERS);
  const { FIGHTERS, DIVISIONS, STYLES, STANCES, FLAGS, NOTE_CATS, AXES, MATCHUPS, POSTS, AUTHORS, BUZZ_TAGS, BUZZ_ROLES, engine, tr, L } = UFC;
  const byId = Object.fromEntries(FIGHTERS.map((f) => [f.id, f]));
  const divById = Object.fromEntries(DIVISIONS.map((d) => [d.id, d]));
  const app = document.getElementById('app');

  /* ---------------- helpers ---------------- */
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const initials = (n) => n.split(' ').map((p) => p[0]).filter((c) => /[A-ZА-ЯЁ]/.test(c || '')).slice(0, 2).join('');
  // Имя на языке интерфейса: RU — кириллица, EN — латиница (config.js → UFC.nameOf)
  const nm = (f) => UFC.nameOf(f);
  // «Фамилия» = всё после имени: Du Plessis / Дю Плесси, Della Maddalena / Делла Маддалена.
  // Падеж для RU-текстов: 'g' — родительный (у Копылова), 'd' — дательный, 'a' — винительный
  const surname = (f, cs) => UFC.surnameOf(f, cs);
  const evName = (ev) => UFC.evName(ev);
  const rec = (f) => f.rec[0] + '-' + f.rec[1] + (f.rec[2] ? '-' + f.rec[2] : '');
  const rankVal = (f) => (f.rank === 'C' ? 0 : f.rank === 'P' ? 99 : f.rank === 'NR' ? 50 : f.rank);
  const rankText = (f) => (f.rank === 'C' ? 'Champ' : f.rank === 'P' ? 'Prospect' : f.rank === 'NR' ? 'NR' : '#' + f.rank);
  const divIdx = (f) => DIVISIONS.findIndex((d) => d.id === f.div);
  const sortRoster = (list) => list.slice().sort((x, y) => divIdx(x) - divIdx(y) || rankVal(x) - rankVal(y));
  const divName = (id) => L(divById[id]);
  const cm = () => tr('см', 'cm');
  // русское склонение по числу: 1 боец, 2 бойца, 5 бойцов
  const ruPlural = (n, [one, few, many]) => (n % 10 === 1 && n % 100 !== 11 ? one
    : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many);
  const nFactors = engine.FACTORS.length;
  // Значения, которых нет на ufc.com (модель подставила типичное): в интерфейсе — «—», а не выдуманное число
  const NA = () => `<span class="na" title="${tr('ufc.com не публикует это значение', 'ufc.com does not publish this value')}">—</span>`;
  const reachTxt = (f) => (engine.known(f, 'reach') ? ` · ${f.reach} ${cm()}` : '');
  const matches = (f, q) => !q || [f.name, f.ru, f.nick, UFC.NICK_RU[f.id]].join(' ').toLowerCase().includes(q);

  function rankBadge(f) {
    if (f.rank === 'C') return '<span class="rank rank-c">Champ</span>';
    if (f.rank === 'P') return '<span class="rank rank-p">Prospect</span>';
    if (f.rank === 'NR') return `<span class="rank rank-p" title="${tr('Вне топ-15', 'Unranked')}">NR</span>`;
    return `<span class="rank">#${f.rank}</span>`;
  }
  /* ---- META-рейтинги ufc.com: сопоставляем имена с ростером ---- */
  // \u00ab\u0142\u00bb \u043d\u0435 \u0440\u0430\u0441\u043a\u043b\u0430\u0434\u044b\u0432\u0430\u0435\u0442\u0441\u044f \u0447\u0435\u0440\u0435\u0437 NFD \u2014 \u0437\u0430\u043c\u0435\u043d\u044f\u0435\u043c \u0432\u0440\u0443\u0447\u043d\u0443\u044e (B\u0142achowicz = Blachowicz)
  const normName = (s) => s.replace(/[\u0142\u0141]/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '');
  const META_R = UFC.META_RANKINGS;
  const idByName = Object.fromEntries(FIGHTERS.map((f) => [normName(f.name), f.id]));
  const metaIdx = {}; // id -> [{ div, rank, move }]
  if (META_R) Object.entries(META_R.divisions).forEach(([div, d]) => d.list.forEach(([name, move], i) => {
    const id = idByName[normName(name)];
    if (id) (metaIdx[id] = metaIdx[id] || []).push({ div, rank: i + 1, move });
  }));
  const metaOf = (f) => (f.rank === 'C' ? null : (metaIdx[f.id] || []).find((m) => m.div === f.div) || (metaIdx[f.id] || [])[0] || null);
  const moveTag = (m) => (m === 'NR' ? '<i class="mv mv-new">NEW</i>' : m > 0 ? `<i class="mv mv-up">▲${m}</i>` : m < 0 ? `<i class="mv mv-dn">▼${-m}</i>` : '');
  function metaBadge(f) {
    const m = metaOf(f);
    if (!m) return '';
    return `<span class="rank rank-meta" title="${tr('META-рейтинг ufc.com', 'ufc.com META ranking')}${m.div !== f.div ? ' · ' + m.div : ''}">META #${m.rank}${m.div !== f.div ? ' ' + m.div : ''}</span>`;
  }
  const cc = (f) => (f.country ? `<span class="cc">${esc(f.country)}</span>` : '');
  // Бейдж надёжности статов: дебют без статов (est) или малая выборка UFC
  function sampleBadge(f) {
    if (f.est) return ` <span class="qbadge qb-est" title="${tr('Статистики UFC нет — в модели средние значения', 'No UFC stats — the model uses averages')}">${tr('нет статов', 'no stats')}</span>`;
    if (engine.isSmall(f)) return ` <span class="qbadge qb-small" title="${tr('Статы по немногим боям в UFC: показаны как есть, в прогнозе сглажены к средним UFC', 'Stats from only a few UFC fights: shown as-is, smoothed towards UFC averages in the forecast')}">${tr('малая выборка', 'small sample')}</span>`;
    return '';
  }
  const styleBadges = (f, max) => f.styles.slice(0, max || 9).map((s) => `<span class="style ${STYLES[s].cls}" title="${esc(STYLES[s].ru)}">${STYLES[s].en}</span>`).join('');
  const stanceTag = (f) => `<span class="stance stance-${f.stance.toLowerCase()}" title="${esc(L(STANCES[f.stance]))}">${f.stance}</span>`;
  // Под именем — только прозвище на языке интерфейса (RU — кириллицей, см. data/names-ru.js)
  const subName = (f) => (f.nick ? '«' + esc(UFC.nickOf(f)) + '»' : '');

  function avatar(f, corner, size) {
    const [c1, c2] = (UFC.vis && UFC.vis.DIV_COLORS[f.div]) || [];
    const tint = !corner || corner === 'n' ? ` style="--c1:${c1};--c2:${c2}"` : '';
    return `<span class="ava ava-${corner || 'n'} ${size ? 'ava-' + size : ''}" data-fid="${f.id}"${tint} aria-hidden="true">${UFC.vis ? UFC.vis.silhouette : ''}<b>${UFC.initialsOf(f)}</b><i>${f.div}</i></span>`;
  }

  const vsHref = (a, b, r) => `#/vs/${a}/${b}/${r || 3}`;

  /* «Слот» угла — кнопка, открывающая пикер (вместо <select>) */
  function slot(corner, f) {
    return `<button type="button" class="slot slot-${corner}" data-slot="${corner}" aria-haspopup="dialog">
      <span class="slot-label">${corner === 'a' ? tr('Красный угол', 'Red corner') : tr('Синий угол', 'Blue corner')}</span>
      <span class="slot-body">
        ${f ? avatar(f, corner, 'sm') : '<span class="ava ava-sm ava-n" aria-hidden="true"><b>?</b></span>'}
        <span class="slot-id">
          <b>${f ? esc(nm(f)) : tr('Выбрать бойца', 'Pick a fighter')}</b>
          <small>${f ? `${rankText(f)} ·${divName(f.div)} · ${rec(f)}` : tr('Откроется ростер', 'Opens the roster')}</small>
        </span>
        <span class="slot-cta">${tr('Сменить', 'Change')}</span>
      </span>
    </button>`;
  }

  /* ================= ПИКЕР БОЙЦА ================= */
  const picker = { el: null, opts: null, q: '', div: 'all' };

  function openPicker(opts) {
    picker.opts = opts;
    picker.q = '';
    const cur = byId[opts.current];
    picker.div = cur ? cur.div : 'all';
    if (!picker.el) {
      picker.el = document.createElement('div');
      picker.el.className = 'picker';
      document.body.appendChild(picker.el);
      picker.el.addEventListener('click', onPickerClick);
      picker.el.addEventListener('input', (e) => { if (e.target.id === 'pk-q') { picker.q = e.target.value; if (picker.q) picker.div = 'all'; renderPickerGrid(); syncPickerChips(); } });
      picker.el.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closePicker();
        if (e.key === 'Enter' && e.target.id === 'pk-q') { const first = picker.el.querySelector('.ptile:not([disabled])'); if (first) first.click(); }
      });
    }
    const corner = opts.corner;
    picker.el.innerHTML = `
      <div class="picker-backdrop" data-close></div>
      <div class="picker-sheet picker-${corner}" role="dialog" aria-modal="true" aria-labelledby="pk-title">
        <header class="picker-head">
          <h2 id="pk-title"><i class="dot-${corner}"></i>${corner === 'a' ? tr('Красный угол', 'Red corner') : tr('Синий угол', 'Blue corner')}</h2>
          <button class="picker-x" data-close aria-label="${tr('Закрыть', 'Close')}">×</button>
        </header>
        <label class="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
          <input id="pk-q" type="search" autocomplete="off" placeholder="${tr('Имя или прозвище…', 'Name or nickname…')}"></label>
        <div class="chips picker-chips" role="group" aria-label="${tr('Весовые категории', 'Weight classes')}">
          <button type="button" class="chip" data-pdiv="all">${tr('Все веса', 'All divisions')}</button>
          ${DIVISIONS.map((d) => `<button type="button" class="chip pk-div" data-pdiv="${d.id}" title="${esc(divName(d.id))} · ${d.lbs} lbs"><span>${esc(divName(d.id))}</span><small>${d.id}</small></button>`).join('')}
        </div>
        <div class="picker-grid" id="pk-grid"></div>
      </div>`;
    syncPickerChips();
    renderPickerGrid();
    document.body.classList.add('no-scroll');
    picker.el.hidden = false;
    requestAnimationFrame(() => { const q = document.getElementById('pk-q'); if (q && window.matchMedia('(pointer:fine)').matches) q.focus(); });
  }

  function closePicker() {
    if (!picker.el) return;
    picker.el.hidden = true;
    document.body.classList.remove('no-scroll');
  }

  function syncPickerChips() {
    picker.el.querySelectorAll('[data-pdiv]').forEach((c) => c.classList.toggle('on', c.dataset.pdiv === picker.div));
    // если вкладки весов идут одной прокручиваемой строкой (телефон, низкий экран) — показываем активную по центру
    const on = picker.el.querySelector('[data-pdiv].on'), row = on && on.parentElement;
    if (row && row.scrollWidth > row.clientWidth) {
      const a = on.getBoundingClientRect(), c = row.getBoundingClientRect();
      row.scrollLeft += a.left - c.left - (c.width - a.width) / 2;
    }
  }

  function renderPickerGrid() {
    const { current, exclude } = picker.opts;
    const q = picker.q.trim().toLowerCase();
    const list = sortRoster(FIGHTERS.filter((f) => matches(f, q) && (picker.div === 'all' || f.div === picker.div)));
    const grid = document.getElementById('pk-grid');
    grid.innerHTML = list.length ? list.map((f) => {
      const isCur = f.id === current, isOpp = f.id === exclude;
      return `<button type="button" class="ptile ${isCur ? 'cur' : ''}" data-pick-id="${f.id}" ${isOpp ? 'disabled' : ''}>
        ${avatar(f, isCur ? picker.opts.corner : 'n', 'sm')}
        <span class="ptile-id">
          <span class="ptile-meta">${rankBadge(f)}<span>${f.div}</span>${isOpp ? `<em>${tr('соперник', 'opponent')}</em>` : ''}</span>
          <b>${esc(nm(f))}</b>
          <small>${rec(f)} · ${f.stance} · ${STYLES[f.styles[0]].en}</small>
        </span>
      </button>`;
    }).join('') : `<div class="empty"><b>${tr('Никого не нашли.', 'No fighters found.')}</b></div>`;
  }

  function onPickerClick(e) {
    if (e.target.closest('[data-close]')) return closePicker();
    const chip = e.target.closest('[data-pdiv]');
    if (chip) { picker.div = chip.dataset.pdiv; syncPickerChips(); renderPickerGrid(); return; }
    const tile = e.target.closest('[data-pick-id]');
    if (tile && !tile.disabled) { const cb = picker.opts.onPick; closePicker(); cb(tile.dataset.pickId); }
  }

  /* ================= OCTAGON BUZZ ================= */
  function postCard(p, compact) {
    const au = AUTHORS[p.author];
    if (!au) return '';
    const f = au.fighter && byId[au.fighter];
    // Автор-боец — по имени из ростера (RU — кириллица); менеджер — au.ru; инсайдеры — бренды, латиницей
    const auName = f ? nm(f) : tr(au.ru || au.name, au.name);
    const ava = f ? avatar(f, 'n', 'sm') : `<span class="ava ava-sm ava-${au.role}" aria-hidden="true"><b>${initials(auName)}</b></span>`;
    const tag = BUZZ_TAGS[p.tag];
    const about = (p.about || []).filter((id) => byId[id] && id !== au.fighter).slice(0, 2)
      .map((id) => `<a href="#/fighter/${id}" class="post-about">${esc(surname(byId[id]))}</a>`).join('');
    return `<article class="post ${compact ? 'post-compact' : ''}">
      <header class="post-head">
        ${ava}
        <div class="post-who">
          <span class="post-name">${esc(auName)}<svg class="verified" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.4 2.1 3.2-.3.9 3.1 2.8 1.6-1.1 3 1.1 3-2.8 1.6-.9 3.1-3.2-.3L12 22l-2.4-2.1-3.2.3-.9-3.1-2.8-1.6 1.1-3-1.1-3 2.8-1.6.9-3.1 3.2.3z"/><path d="M8.5 12.2l2.3 2.3 4.7-4.8" fill="none" stroke="#0b0c0e" stroke-width="2"/></svg></span>
          <span class="post-handle">${esc(au.handle)} · ${esc(UFC.getLang() === 'en' ? p.ago.replace('ч', 'h').replace('д', 'd') : p.ago)}</span>
        </div>
        <span class="role role-${au.role}">${BUZZ_ROLES[au.role]}</span>
      </header>
      <p class="post-text">${esc(tr(p.ru || p.text, p.text))}</p>
      <footer class="post-foot">
        <span class="tag ${tag.cls}">${tag.label}</span>
        ${about}
        <span class="sim" title="${tr('Смоделированный пост для демо — не реальная публикация', 'Simulated post for the demo — not a real publication')}">SIM</span>
      </footer>
    </article>`;
  }

  function postsFor({ fighter, pair, matchup, limit }) {
    const score = (p) => {
      let s = 0;
      if (matchup && p.matchup === matchup) s += 10;
      if (pair) s += pair.filter((id) => (p.about || []).includes(id)).length * 3;
      if (fighter && (p.about || []).includes(fighter)) s += 3;
      if (fighter && AUTHORS[p.author] && AUTHORS[p.author].fighter === fighter) s += 2;
      return s;
    };
    return POSTS.map((p) => ({ p, s: score(p) })).filter((x) => x.s > 0).sort((x, y) => y.s - x.s).slice(0, limit || 4).map((x) => x.p);
  }

  /* ================= КОМПОНЕНТЫ ПРОГНОЗА ================= */
  function probBar(res, big) {
    return `<div class="prob ${big ? 'prob-big' : ''}">
      <div class="prob-labels"><span class="red">${res.winA}%</span><span class="prob-conf">${res.confidence}</span><span class="blue">${res.winB}%</span></div>
      <div class="prob-track"><span class="prob-a" style="width:${res.winA}%"></span><span class="prob-b" style="width:${res.winB}%"></span><i class="prob-mid"></i></div>
    </div>`;
  }

  function radar(res) {
    const { a, b } = res;
    const S = 360, C = S / 2, R = 118, n = AXES.length;
    const lo = 40; // шкала 40–100 — разница между элитными бойцами видна лучше
    const pt = (i, v) => {
      const ang = -Math.PI / 2 + (i * 2 * Math.PI) / n;
      const k = Math.max(0, (v - lo) / (100 - lo));
      return [C + Math.cos(ang) * R * k, C + Math.sin(ang) * R * k];
    };
    const poly = (f) => AXES.map((ax, i) => pt(i, f.r[ax.key]).map((x) => x.toFixed(1)).join(',')).join(' ');
    const rings = [55, 70, 85, 100].map((v) => `<polygon class="rd-ring" points="${AXES.map((_, i) => pt(i, v).join(',')).join(' ')}"/>`).join('');
    const spokes = AXES.map((_, i) => { const [x, y] = pt(i, 100); return `<line class="rd-spoke" x1="${C}" y1="${C}" x2="${x}" y2="${y}"/>`; }).join('');
    const labels = AXES.map((ax, i) => {
      const ang = -Math.PI / 2 + (i * 2 * Math.PI) / n;
      const x = C + Math.cos(ang) * (R + 30), y = C + Math.sin(ang) * (R + 22);
      const gap = a.r[ax.key] - b.r[ax.key];
      const cls = Math.abs(gap) >= 8 ? (gap > 0 ? 'rd-lab rd-a' : 'rd-lab rd-b') : 'rd-lab';
      const anchor = Math.abs(Math.cos(ang)) < 0.2 ? 'middle' : Math.cos(ang) > 0 ? 'start' : 'end';
      const g = Math.abs(gap) >= 8 ? `<tspan x="${x}" dy="14" class="rd-gap">${gap > 0 ? '◀ +' + gap : '+' + -gap + ' ▶'}</tspan>` : '';
      return `<text class="${cls}" x="${x}" y="${y}" text-anchor="${anchor}">${L(ax)}${g}</text>`;
    }).join('');
    const dots = AXES.map((ax, i) => {
      const gap = a.r[ax.key] - b.r[ax.key];
      if (Math.abs(gap) < 8) return '';
      const f = gap > 0 ? a : b; const [x, y] = pt(i, f.r[ax.key]);
      return `<circle class="${gap > 0 ? 'rd-dot-a' : 'rd-dot-b'}" cx="${x}" cy="${y}" r="4.5"/>`;
    }).join('');
    return `<svg class="radar" viewBox="-40 -10 ${S + 80} ${S + 20}" role="img" aria-label="${esc(nm(a))} vs ${esc(nm(b))}">
      ${rings}${spokes}
      <polygon class="rd-a-poly" points="${poly(a)}"/>
      <polygon class="rd-b-poly" points="${poly(b)}"/>
      ${dots}${labels}
    </svg>`;
  }

  function statEdges(res) {
    return `<div class="edges">${res.edges.stats.map((s) => {
      const fmt = (v) => (v == null ? `<span class="na" title="${tr('ufc.com не публикует', 'not published by ufc.com')}">—</span>` : (s.fmt ? Number(v).toFixed(s.fmt) : v) + (s.unit || ''));
      const max = Math.max(s.a || 0, s.b || 0, 0.1);
      return `<div class="edge ${s.big ? 'edge-big' : ''}">
        <span class="edge-v ${s.lead === -1 ? 'win-a' : ''}">${fmt(s.a)}</span>
        <div class="edge-mid">
          <span class="edge-label">${s.label}${s.better === 'lo' ? ` <em>${tr('меньше = лучше', 'lower = better')}</em>` : ''}</span>
          <div class="edge-bars"><span class="eb-a ${s.lead === -1 ? 'on' : ''}" style="width:${((s.a || 0) / max) * 100}%"></span><span class="eb-b ${s.lead === 1 ? 'on' : ''}" style="width:${((s.b || 0) / max) * 100}%"></span></div>
        </div>
        <span class="edge-v ${s.lead === 1 ? 'win-b' : ''}">${fmt(s.b)}</span>
      </div>`;
    }).join('')}</div>`;
  }

  function factorList(res) {
    const max = Math.max(...res.factors.map((f) => Math.abs(f.value)), 1);
    const pp = tr('п.п.', 'pts');
    return `<ol class="factors">${res.factors.map((f) => {
      const w = (Math.abs(f.value) / max) * 50;
      const who = f.side === 'a' ? res.a : res.b;
      return `<li class="factor">
        <div class="factor-row">
          <span class="factor-title">${f.title}</span>
          <span class="factor-pp ${f.side === 'a' ? 'red' : 'blue'}">${esc(surname(who))} ${f.pp > 0 ? '+' : f.pp < 0 ? '−' : '±'}${Math.abs(f.pp)} ${pp}</span>
        </div>
        <div class="factor-axis"><span class="fa-${f.side}" style="width:${w}%"></span><i></i></div>
        <p class="factor-text">${esc(f.text)}</p>
      </li>`;
    }).join('')}</ol>`;
  }

  function keyFactorBlock(res) {
    const k = res.keyFactor;
    const label = tr('Главный фактор боя', 'Key factor');
    if (!k) return `<div class="keyfactor"><span class="kf-label">${label}</span><p>${tr('Перевесов нет — бой решат детали.', 'No clear edges — details will decide it.')} ${res.winA}/${res.winB}.</p></div>`;
    const fav = res.fav, side = fav === res.a ? 'red' : 'blue';
    const c = res.counterFactor;
    const favPct = fav === res.a ? res.winA : res.winB;
    const counter = c ? tr(
      ` Главный контраргумент — «${c.title.toLowerCase()}» (${Math.abs(c.pp)} п.п. в пользу ${esc(surname(c.side === 'a' ? res.a : res.b, 'g'))}).`,
      ` The main counter-argument is “${c.title.toLowerCase()}” (${Math.abs(c.pp)} pts for ${esc(surname(c.side === 'a' ? res.a : res.b))}).`) : '';
    return `<div class="keyfactor kf-${side}">
      <span class="kf-label">${label}</span>
      <h3 class="kf-title">${k.title}</h3>
      <p class="kf-text">${esc(k.text)}</p>
      <p class="kf-math">${tr(
        `Почему <b>${favPct}%</b>: этот фактор сам по себе сдвигает прогноз на <b>${Math.abs(k.pp)} п.п.</b> в пользу ${esc(surname(fav, 'g'))}.`,
        `Why <b>${favPct}%</b>: this factor alone moves the forecast by <b>${Math.abs(k.pp)} pts</b> towards ${esc(surname(fav))}.`)}${counter}</p>
    </div>`;
  }

  function methodBlock(res) {
    const m = res.method;
    const row = (k, l) => `<div class="meth ${m.top === k ? 'meth-top' : ''}"><span>${l}</span><div class="meth-bar"><i style="width:${m[k]}%"></i></div><b>${m[k]}%</b></div>`;
    return `<div class="method">
      <p class="method-head">${tr(`Если побеждает <b>${esc(nm(res.fav))}</b> — способ:`, `If <b>${esc(nm(res.fav))}</b> wins — method:`)}</p>
      ${row('ko', 'KO / TKO')}${row('sub', tr('Сабмишен', 'Submission'))}${row('dec', tr('Решение', 'Decision'))}
      <p class="method-win">${tr('Окно', 'Window')}: <b>${m.window}</b></p>
    </div>`;
  }

  function scoutingBlock(res) {
    return `<div class="scout">${res.scouting.map((s) => `
      <section class="scout-item">
        <h4><span class="cat cat-${s.cat}">${L(NOTE_CATS[s.cat])}</span>${s.title}</h4>
        <p class="scout-text">${esc(s.text)}</p>
        ${s.notes.map((n) => `<blockquote class="note note-${n.who === res.a ? 'a' : 'b'}"><span>${esc(surname(n.who))}</span>${esc(n.text)}</blockquote>`).join('')}
      </section>`).join('')}</div>`;
  }

  /* ================= КАРТОЧКИ ================= */
  function matchupCard(m) {
    const a = byId[m.a], b = byId[m.b];
    if (!a || !b) return '';
    const res = engine.predict(a, b, { rounds: m.rounds });
    const mt = UFC.matchupText(m);
    const post = postsFor({ pair: [m.a, m.b], matchup: m.id, limit: 1 })[0];
    return `<article class="mcard mcard-${m.kind}">
      <a class="mcard-link" href="${vsHref(m.a, m.b, m.rounds)}" aria-label="${esc(nm(a))} vs ${esc(nm(b))}"></a>
      <header class="mcard-head"><span class="kind">${m.kind === 'booked' ? tr('Подписан', 'Booked') : m.kind === 'title' ? tr('Титул', 'Title') : m.kind === 'dream' ? tr('Мечта', 'Dream') : tr('Претендент', 'Contender')}</span><span>${esc(mt.label)}</span><span class="rounds">${m.rounds}×5</span></header>
      <div class="mcard-fighters">
        <div class="mf mf-a">${avatar(a, 'a')}<div><b>${esc(surname(a))}</b><small>${rec(a)} · ${a.stance}</small></div></div>
        <span class="vs">VS</span>
        <div class="mf mf-b"><div><b>${esc(surname(b))}</b><small>${rec(b)} · ${b.stance}</small></div>${avatar(b, 'b')}</div>
      </div>
      ${probBar(res)}
      <p class="mcard-angle">${esc(mt.angle)}</p>
      ${res.keyFactor ? `<p class="mcard-key"><span>${tr('Фактор', 'Factor')}</span>${res.keyFactor.title} → ${esc(surname(res.fav))}</p>` : ''}
      ${post ? postCard(post, true) : ''}
    </article>`;
  }

  function fighterCard(f, i) {
    return `<article class="fcard" style="--d:${Math.min(i, 20) * 18}ms">
      <a class="fcard-link" href="#/fighter/${f.id}" aria-label="${esc(nm(f))}"></a>
      <div class="fcard-top">${avatar(f)}<div class="fcard-id">
        <div class="fcard-meta">${rankBadge(f)}${metaBadge(f)}<span>${divName(f.div)}</span>${cc(f)}</div>
        <h3>${esc(nm(f))}</h3>
        <p class="nick">${subName(f) || '&nbsp;'}</p>
      </div></div>
      <div class="fcard-styles">${styleBadges(f, 2)}${stanceTag(f)}${UFC.vis.streakChip(f)}${UFC.vis.lore(f, 1)}</div>
      <dl class="fcard-stats">
        <div><dt>${tr('Рекорд', 'Record')}</dt><dd>${rec(f)}</dd></div>
        <div><dt>${tr('Уд/мин', 'SLpM')}</dt><dd>${engine.known(f, 'slpm') ? f.s.slpm.toFixed(1) : NA()}</dd></div>
        <div><dt>${tr('Защ. ТД', 'TD def')}</dt><dd>${engine.known(f, 'tdDef') ? f.s.tdDef + '%' : NA()}</dd></div>
        <div><dt>${tr('Размах', 'Reach')}</dt><dd>${engine.known(f, 'reach') ? f.reach : NA()}</dd></div>
      </dl>
      <div class="fcard-pick">
        <button class="pick pick-a ${pick.a === f.id ? 'on' : ''}" data-pick="a" data-id="${f.id}" title="${tr('В красный угол', 'To red corner')}">R</button>
        <button class="pick pick-b ${pick.b === f.id ? 'on' : ''}" data-pick="b" data-id="${f.id}" title="${tr('В синий угол', 'To blue corner')}">B</button>
      </div>
    </article>`;
  }

  /* ================= КАРДЫ: helpers ================= */
  const EVENTS = UFC.EVENTS || [];

  /* Подпись источника — по домену ссылки (ESPN Fightcenter, ufc.com, mmadecisions.com…) */
  const srcName = (url, full) => {
    let h = '';
    try { h = new URL(url).hostname.replace(/^www\./, ''); } catch (e) { /* не URL */ }
    if (h === 'espn.com') return full ? 'ESPN Fightcenter' : 'ESPN';
    if (h === 'ufc.com') return 'UFC.com';
    return h || tr('источник', 'source');
  };
  /* Официальная статистика боёв (js/data/fight-stats.js) → result.stats
     в ориентации «угол A – угол B». */
  (UFC.FIGHT_STATS || []).forEach(([evId, x, y, sx, sy, src]) => {
    const ev = EVENTS.find((e) => e.id === evId);
    const f = ev && ev.fights.find((q) => (q.a === x && q.b === y) || (q.a === y && q.b === x));
    if (!f || !f.result) return;
    const [A, B] = f.a === x ? [sx, sy] : [sy, sx];
    const two = (k) => [A[k], B[k]];
    f.result.stats = {
      approx: false, src,
      sig: two('sl'), sigAtt: two('sa'), kd: two('kd'), ctrl: two('ctrl'),
      td: two('tdl'), tdAtt: two('tda'),
      zones: { head: two('head'), body: two('body'), legs: two('legs') }
    };
  });

  /* Официальные записки судей (js/data/judges.js) → result боя.
     Раунды переводятся в ориентацию «угол A – угол B», итоги и cardsFor
     пересчитываются из раундов, чтобы всё совпадало с источником. */
  (UFC.JUDGE_CARDS || []).forEach((jc) => {
    const ev = EVENTS.find((e) => e.id === jc.ev);
    const f = ev && ev.fights.find((x) => jc.pair.includes(x.a) && jc.pair.includes(x.b));
    if (!f || !f.result) return;
    const r = f.result;
    const flip = jc.first !== f.a;
    r.judgeNames = jc.judges.map((j) => j[0]);
    r.judgeRounds = jc.judges.map((j) => j[1].split(' ').map((s) => {
      const p = s.split('-').map(Number);
      return flip ? [p[1], p[0]] : p;
    }));
    r.judgeRoundsSource = 'official';
    r.judgeSrc = jc.src;
    if (jc.deduction) r.deduction = jc.deduction;
    const tots = r.judgeRounds.map((j) => j.reduce((s, [x, y]) => [s[0] + x, s[1] + y], [0, 0]));
    r.cardsFor = tots.map(([x, y]) => (x > y ? f.a : y > x ? f.b : null));
    r.cards = tots.map(([x, y]) => (r.winner === f.b ? `${y}-${x}` : `${x}-${y}`));
  });
  const SLOT_ORDER = { main: 0, co: 1, card: 2, prelim: 3 };
  /* Предстоящие — по дате (в events.js порядок произвольный), TBA — в конце */
  const upcoming = () => EVENTS.filter((e) => e.status === 'upcoming').sort((x, y) => (x.date || '9999').localeCompare(y.date || '9999'));
  const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  /* Дата турнира прошла, а итогов в базе ещё нет */
  const isPending = (ev) => ev.status === 'upcoming' && !!ev.date && ev.date < todayISO();
  const past = () => EVENTS.filter((e) => e.status === 'past').sort((x, y) => (y.date || '').localeCompare(x.date || ''));
  const fightsOf = (ev) => ev.fights.map((f, i) => ({ ...f, idx: i })).sort((x, y) => SLOT_ORDER[x.slot] - SLOT_ORDER[y.slot]);
  const fightHref = (ev, f) => `#/fight/${ev.id}/${f.idx}`;
  /* Короткий срок подготовки: заменяющему бойцу модель режет кардио (−8) — лагеря под соперника не было */
  const SN_CARDIO = 8;
  const prepFighter = (f, id) => {
    const x = byId[id];
    if (!f.shortNotice || f.shortNotice.who !== id) return x;
    return { ...x, r: { ...x.r, cardio: Math.max(40, x.r.cardio - SN_CARDIO) } };
  };
  const predictFight = (f) => engine.predict(prepFighter(f, f.a), prepFighter(f, f.b), { rounds: f.rounds });
  const snBadge = (f, noName) => (f.shortNotice ? `<span class="sn" title="${esc(L(f.shortNotice))}">${tr('Замена', 'Short notice')}${noName ? '' : ` · ${esc(surname(byId[f.shortNotice.who]))}`}</span>` : '');
  /* Одна строка о замене для карточки боя: «Копылов вышел за три дня…»; полная история и поправка модели — в подсказке */
  const snBrief = (f) => {
    const sn = f.shortNotice;
    if (!sn) return '';
    const txt = sn.brief ? L(sn.brief) : L(sn);
    const line = sn.brief ? `<b>${esc(surname(byId[sn.who]))}</b> ${esc(txt.charAt(0).toLowerCase() + txt.slice(1))}` : esc(txt);
    const tip = L(sn) + (f.result ? '' : ' ' + tr(`Модель снижает кардио заменяющего на ${SN_CARDIO}.`, `The model cuts the replacement's cardio by ${SN_CARDIO}.`));
    return `<p class="sn-note sn-brief" title="${esc(tip)}">${line}</p>`;
  };
  const snNote = (f) => (f.shortNotice ? `<p class="sn-note"><b>${tr('Короткий срок', 'Short notice')}:</b> ${esc(L(f.shortNotice))}${f.result ? '' : ` <span class="muted">${tr(`Модель снижает кардио заменяющего на ${SN_CARDIO}.`, `The model cuts the replacement's cardio by ${SN_CARDIO}.`)}</span>`}</p>` : '');
  const slotLabel = (s) => ({ main: 'Main event', co: 'Co-main', card: tr('Основной кард', 'Main card'), prelim: 'Prelims' }[s]);
  const isMainCard = (f) => f.slot !== 'prelim';
  const nFights = (n) => tr(`${n} ${n % 10 === 1 && n % 100 !== 11 ? 'бой' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'боя' : 'боёв'}`, `${n} ${n === 1 ? 'Fight' : 'Fights'}`);
  const methodName = (k) => ({ ko: 'KO/TKO', sub: tr('сабмишен', 'submission'), dec: tr('решение', 'decision') })[k];
  /* Итог одной строкой: «Прогноз  Адесанья, KO/TKO · раунды 1–2» */
  const outcomeLine = (res, cls) => `<p class="${cls}"><span class="out-l">${tr('Прогноз', 'Pick')}</span><b>${esc(surname(res.fav))}, ${methodName(res.method.top)}</b><span class="out-w">· ${esc(res.method.window.toLowerCase())}</span></p>`;


  /* Точность модели по карду турнира */
  function cardAccuracy(ev) {
    const o = { mh: 0, mt: 0, th: 0, tt: 0, pre: false };
    ev.fights.forEach((f) => {
      if (!isMainCard(f)) o.pre = true;
      const c = modelCheck(f);
      if (!c) return;
      o.tt++; if (c.hit) o.th++;
      if (isMainCard(f)) { o.mt++; if (c.hit) o.mh++; }
    });
    return o;
  }
  function cardAccChips(ev) {
    const o = cardAccuracy(ev);
    if (!o.tt) return '';
    const tip = tr('Фаворит модели в прогнозе до боя против реального победителя (ничьи и NC не считаются)', 'The model\'s pre-fight favourite vs the actual winner (draws and NCs excluded)');
    return `<span class="cacc" title="${tip}"><span class="acc"><b>${o.mh}/${o.mt}</b> Main Card Hits</span>${o.pre ? `<span class="acc"><b>${o.th}/${o.tt}</b> Total Card Accuracy</span>` : ''}</span>`;
  }

  /* Заголовок секции карда */
  const cardSecTitle = (label, n, extra) => `<span class="cs-label">${label}</span><small>${nFights(n)}</small>${extra || ''}`;

  /* Компактная карточка боя (остальной Main Card и Prelims) — полный ИИ-вердикт */
  function fightCard(ev, f) {
    const a = byId[f.a], b = byId[f.b];
    const res = predictFight(f);
    const fv = res.fav;
    return `<article class="fc fc-${f.slot}">
      <header class="fc-head"><span class="slot-tag slot-${f.slot}">${f.slot === 'prelim' ? 'Prelims' : esc(a.div)}</span>${f.title ? '<span class="belt">Title</span>' : ''}${snBadge(f)}<span class="rounds">${f.rounds}×5</span></header>
      <a class="fc-fighters" href="${fightHref(ev, f)}">
        <span class="fc-f fc-a ${fv === res.a ? 'is-fav' : ''}">${avatar(a, 'a', 'sm')}<span><b>${esc(nm(a))}</b><small>${rankBadge(a)} ${rec(a)}</small></span></span>
        <span class="fc-p"><i class="red">${res.winA}%</i><i class="blue">${res.winB}%</i></span>
        <span class="fc-f fc-b ${fv === res.b ? 'is-fav' : ''}"><span><b>${esc(nm(b))}</b><small>${rankBadge(b)} ${rec(b)}</small></span>${avatar(b, 'b', 'sm')}</span>
      </a>
      <div class="fc-bar" aria-hidden="true"><span style="width:${res.winA}%"></span></div>
      ${res.keyFactor && res.keyFactor.brief ? `<p class="fc-key">${esc(res.keyFactor.brief)}</p>` : ''}
      ${outcomeLine(res, 'fc-out')}
      <a class="fc-more" href="${fightHref(ev, f)}">${tr('Разбор и голосование', 'Breakdown & poll')} →</a>
    </article>`;
  }

  function fmtDate(ev) {
    if (!ev.date) return 'TBA';
    const d = new Date(ev.date + 'T12:00:00');
    return d.toLocaleDateString(UFC.getLang() === 'en' ? 'en-GB' : 'ru-RU', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  // Совпал ли с итогом прогноз, который сайт опубликовал ДО боя (f.pre, см. events.js).
  // Задним числом не пересчитываем: без f.pre бой в точность не входит; null — ещё и no contest/ничья.
  function modelCheck(f) {
    if (!f.result || !f.result.winner || !f.pre || !byId[f.pre.fav]) return null;
    return { fav: byId[f.pre.fav], pct: f.pre.pct, method: f.pre.method, hit: f.pre.fav === f.result.winner };
  }

  function modelAccuracy() {
    let hit = 0, total = 0;
    EVENTS.forEach((ev) => ev.fights.forEach((f) => { const c = modelCheck(f); if (c) { total++; if (c.hit) hit++; } }));
    return { hit, total };
  }

  function eventBadge(ev) {
    if (ev.status === 'past') return `<span class="ev-badge ev-past">${tr('Завершён', 'Completed')}</span>`;
    if (isPending(ev)) return `<span class="ev-badge ev-pending" title="${tr('Дата турнира прошла — итоги ещё не внесены в базу', 'The event date has passed — results are not in the database yet')}">${tr('Итоги ожидаются', 'Results pending')}</span>`;
    return ev.confirmed
      ? `<span class="ev-badge ev-up">${tr('Скоро', 'Upcoming')}</span>`
      : `<span class="ev-badge ev-demo" title="${tr('Демо-кард: замените реальными данными в js/data/events.js', 'Demo card: replace with real data in js/data/events.js')}">${tr('Демо · не анонсирован', 'Demo · not announced')}</span>`;
  }

  function quoteCard(q, f) {
    const who = byId[q.who];
    if (!who) return '';
    const corner = q.who === f.a ? 'a' : 'b';
    return `<figure class="quote quote-${corner}">
      <figcaption>
        ${avatar(who, corner, 'sm')}
        <span><b>${esc(nm(who))}</b><small>${q.phase === 'pre' ? tr('До боя', 'Pre-fight') : tr('После боя', 'Post-fight')}</small></span>
        ${q.pick ? `<span class="pick-badge">${tr('Прогноз', 'Pick')}: ${esc(L(q.pick))}</span>` : ''}
      </figcaption>
      <blockquote>${esc(tr(q.ru || q.text, q.text))}</blockquote>
      <span class="sim" title="${tr('Смоделированная цитата для демо', 'Simulated quote for the demo')}">SIM</span>
    </figure>`;
  }

  function resultLine(f) {
    const r = f.result;
    if (r.nc || r.draw) return `<span class="res res-nc">${r.draw ? tr('Н', 'D') : 'NC'}</span> ${esc(L(r.method))} · R${r.round}${r.time ? ' ' + r.time : ''}`;
    const w = byId[r.winner];
    return `<span class="res res-w">W</span> <b>${esc(surname(w))}</b> · ${esc(L(r.method))} · R${r.round}${r.time ? ' ' + r.time : ''}`;
  }

  /* Кому отдал бой судья i: cardsFor (для ничьих/раздельных) или победитель */
  function judgeFor(r, i) {
    const id = r.cardsFor ? r.cardsFor[i] : r.winner;
    if (id && !byId[id]) return tr('сторона не указана', 'side not stated');
    return id ? esc(surname(byId[id])) : tr('ничья', 'draw');
  }

  function modelChip(f) {
    const c = modelCheck(f);
    if (!c) return f.pre && f.result && (f.result.nc || f.result.draw) ? `<span class="mchip mchip-na">${tr('Модель: —', 'Model: —')}</span>` : '';
    return `<span class="mchip ${c.hit ? 'mchip-hit' : 'mchip-miss'}" title="${tr('Прогноз до боя', 'Pre-fight pick')}: ${esc(nm(c.fav))} ${c.pct}%">${c.hit ? '✓' : '✗'} <span class="mchip-l">${tr('Модель', 'Model')}: </span>${esc(surname(c.fav))} ${c.pct}%</span>`;
  }

  /* Стабильный ключ боя для голосований/оценок (не зависит от порядка в карде) */
  const fightKey = (ev, f) => `${ev.id}:${f.a}:${f.b}`;

  /* Большая карточка боя (main / co-main) для предстоящего карда */
  function headlineFight(ev, f) {
    const a = byId[f.a], b = byId[f.b];
    const res = predictFight(f);
    const quotes = (f.quotes || []).filter((q) => q.phase === 'pre');
    return `<article class="hl hl-${f.slot}">
      <header class="hl-head"><span class="slot-tag slot-${f.slot}">${slotLabel(f.slot)}</span>${f.title ? '<span class="belt">Title</span>' : ''}${snBadge(f, true)}<span class="rounds">${f.rounds}×5</span></header>
      <a class="hl-fighters" href="${fightHref(ev, f)}">
        <div class="hlf hlf-a">${avatar(a, 'a')}<div><span class="hlf-meta">${rankBadge(a)} ${rec(a)}</span><b>${esc(nm(a))}</b><small>${a.stance}${reachTxt(a)}</small></div></div>
        <span class="vs">VS</span>
        <div class="hlf hlf-b"><div><span class="hlf-meta">${rankBadge(b)} ${rec(b)}</span><b>${esc(nm(b))}</b><small>${b.stance}${reachTxt(b)}</small></div>${avatar(b, 'b')}</div>
      </a>
      ${probBar(res, f.slot === 'main')}
      ${snBrief(f)}
      <div class="hl-verdict">
        ${res.keyFactor ? `<p class="hl-key"><span>${res.keyFactor.title}</span>${esc(res.keyFactor.brief || res.keyFactor.text)}</p>` : ''}
        ${outcomeLine(res, 'hl-method')}
      </div>
      ${UFC.community.poll(fightKey(ev, f), res, { compact: f.slot !== 'main' })}
      ${quotes.length ? `<div class="quotes">${quotes.map((q) => quoteCard(q, f)).join('')}</div>` : ''}
      <a class="hl-more" href="${vsHref(f.a, f.b, f.rounds)}">${tr('Полный разбор', 'Full breakdown')} →</a>
    </article>`;
  }

  /* Строка боя в списке карда */
  function fightRow(ev, f) {
    const done = !!f.result;
    const res = done ? null : predictFight(f);
    const win = done && f.result.winner;
    /* У завершённого боя победитель всегда слева — «Копылов def. Адесанья» читается верно
       и при победе синего угла; у предстоящего — красный угол слева, синий справа */
    const [a, b] = win && win === f.b ? [byId[f.b], byId[f.a]] : [byId[f.a], byId[f.b]];
    return `<a class="frow ${done ? 'frow-done' : ''}" href="${fightHref(ev, f)}">
      <span class="frow-slot slot-${f.slot}">${f.slot === 'card' ? a.div : slotLabel(f.slot)}</span>
      <span class="frow-f frow-a ${win === a.id ? 'won' : win ? 'lost' : ''}">${esc(nm(a))}</span>
      ${done ? `<span class="frow-mid">${f.result.nc ? 'NC' : f.result.draw ? tr('ничья', 'draw') : 'def.'}</span>` : `<span class="frow-mid frow-p"><i class="red">${res.winA}</i>–<i class="blue">${res.winB}</i></span>`}
      <span class="frow-f frow-b ${win === b.id ? 'won' : win ? 'lost' : ''}">${esc(nm(b))}</span>
      <span class="frow-info">${f.shortNotice ? `<i class="sn-dot" title="${esc(L(f.shortNotice))}">SN</i> ` : ''}${done ? `${esc(L(f.result.method))} · R${f.result.round}` : `${f.rounds} ${tr('р.', 'rds')}`}</span>
      ${done ? modelChip(f) : ''}
    </a>`;
  }

  /* Блок «предстоящий кард»: main + co сверху, остальное списком */
  const eventNote = (ev) => (ev.note ? `<p class="ev-note">ⓘ ${esc(L(ev.note))}</p>` : '')
    + ((ev.cancelled || []).length ? `<p class="ev-note">ⓘ ${tr('Сняты с карда', 'Removed from the card')}: ${ev.cancelled.map((x) => {
      const who = (id, name) => (byId[id] ? surname(byId[id]) : name || id);
      return esc(`${who(x.a, x.aName)} vs ${who(x.b, x.bName)}`) + (L(x) ? ` (${esc(L(x))})` : '');
    }).join(', ')}</p>` : '');

  /* Сворачиваемая секция Prelims */
  const prelimSection = (ev, list, render, open) => (list.length ? `<details class="cardsec cs-prelims"${open ? ' open' : ''}>
      <summary class="cs-head"><span class="prelim-badge">PRELIMS</span>${cardSecTitle('Preliminary card', list.length)}<i class="cs-chev" aria-hidden="true"></i></summary>
      ${render(list)}
    </details>` : '');

  /* Блок «предстоящий кард»: MAIN CARD (main + co + остальные) и свёрнутые Prelims */
  function upcomingEventBlock(ev, compact) {
    const fights = fightsOf(ev);
    const main = fights.filter(isMainCard);
    const top = main.filter((f) => f.slot === 'main' || f.slot === 'co');
    const rest = main.filter((f) => f.slot === 'card');
    const pre = fights.filter((f) => !isMainCard(f));
    return `<section class="event ${compact ? 'event-compact' : ''}">
      <header class="event-head">
        <div><h2><a href="#/event/${ev.id}">${esc(evName(ev))}</a></h2><p>${fmtDate(ev)} · ${esc(UFC.venueOf(ev))}</p>${eventNote(ev)}</div>
        ${eventBadge(ev)}
      </header>
      ${main.length ? `<section class="cardsec cs-main">
        <h3 class="cs-head">${cardSecTitle('Main card', main.length)}</h3>
        <div class="hl-grid">${top.map((f) => headlineFight(ev, f)).join('')}</div>
        ${rest.length ? `<div class="fc-grid">${rest.map((f) => fightCard(ev, f)).join('')}</div>` : ''}
      </section>` : ''}
      ${prelimSection(ev, pre, (l) => `<div class="fc-grid">${l.map((f) => fightCard(ev, f)).join('')}</div>`)}
    </section>`;
  }

  /* Карточка прошедшего ивента (компактная): Main Card + счётчик Prelims */
  function pastEventCard(ev) {
    const fights = fightsOf(ev);
    const pre = fights.filter((f) => !isMainCard(f));
    return `<article class="pcard">
      <header class="pcard-head"><a href="#/event/${ev.id}"><b>${esc(evName(ev))}</b></a><span>${fmtDate(ev)}</span>${eventBadge(ev)}</header>
      ${cardAccChips(ev)}
      ${fights.filter(isMainCard).map((f) => fightRow(ev, f)).join('')}
      ${pre.length ? `<a class="pcard-more" href="#/event/${ev.id}"><span class="prelim-badge">PRELIMS</span> + ${nFights(pre.length)} →</a>` : ''}
    </article>`;
  }

  function accuracyBadge() {
    const { hit, total } = modelAccuracy();
    return total ? `<span class="acc" title="${tr('Прогнозы, опубликованные до боя, против реальных итогов', 'Picks published before the fight vs actual results')}"><b>${hit}/${total}</b> ${tr('точность модели', 'model accuracy')}</span>` : '';
  }

  /* ================= VIEW: карды ================= */
  function viewEvents() {
    app.innerHTML = `
      <section class="block">
        <div class="block-head"><h2>${tr('Предстоящие карды', 'Upcoming cards')}</h2><p class="sub">${tr('Полный Main Card с ИИ-прогнозом на каждый бой, Prelims — в свёрнутом блоке', 'The full main card with an AI forecast for every bout, prelims in a collapsible block')}</p></div>
        ${upcoming().map((ev) => upcomingEventBlock(ev)).join('') || `<div class="empty">${tr('Нет предстоящих кардов.', 'No upcoming cards.')}</div>`}
      </section>
      <section class="block">
        <div class="block-head"><h2>${tr('Прошедшие карды', 'Past cards')}</h2>${accuracyBadge()}</div>
        <div class="pgrid">${past().map(pastEventCard).join('')}</div>
      </section>`;
  }

  function viewEvent(id) {
    const ev = EVENTS.find((e) => e.id === id);
    if (!ev) { app.innerHTML = `<div class="empty"><b>${tr('Кард не найден.', 'Card not found.')}</b> <a href="#/events">${tr('Все карды', 'All cards')} →</a></div>`; return; }
    app.innerHTML = `<a class="back" href="#/events">← ${tr('Все карды', 'All cards')}</a>` +
      (ev.status === 'upcoming'
        ? upcomingEventBlock(ev)
        : pastEventBlock(ev));
  }

  function pastEventBlock(ev) {
    const fights = fightsOf(ev);
    const main = fights.filter(isMainCard), pre = fights.filter((f) => !isMainCard(f));
    return `<section class="event">
      <header class="event-head"><div><h2>${esc(evName(ev))}</h2><p>${fmtDate(ev)} · ${esc(UFC.venueOf(ev))}</p>${eventNote(ev)}</div>${eventBadge(ev)}</header>
      ${cardAccChips(ev)}
      <section class="cardsec cs-main">
        <h3 class="cs-head">${cardSecTitle('Main card', main.length)}</h3>
        <div class="rgrid">${main.map((f) => resultCard(ev, f)).join('')}</div>
      </section>
      ${prelimSection(ev, pre, (l) => `<div class="rgrid">${l.map((f) => resultCard(ev, f)).join('')}</div>`)}
    </section>`;
  }

  /* Карточка результата прошедшего боя */
  function resultCard(ev, f) {
    const a = byId[f.a], b = byId[f.b], r = f.result;
    return `<a class="rcard ${f.slot === 'main' || f.slot === 'co' ? 'rcard-big' : ''}" href="${fightHref(ev, f)}">
      <header><span class="slot-tag slot-${f.slot}">${f.slot === 'card' ? esc(a.div) : slotLabel(f.slot)}</span>${f.title ? '<span class="belt">Title</span>' : ''}${snBadge(f)}${modelChip(f)}</header>
      <div class="rcard-f">
        <span class="${r.winner === a.id ? 'won' : r.winner ? 'lost' : ''}">${avatar(a, 'a', 'sm')}<b>${esc(nm(a))}</b></span>
        <span class="${r.winner === b.id ? 'won' : r.winner ? 'lost' : ''}">${avatar(b, 'b', 'sm')}<b>${esc(nm(b))}</b></span>
      </div>
      <p class="rcard-res">${resultLine(f)}</p>
      ${L(r.why) ? `<p class="rcard-why">${esc(L(r.why))}</p>` : ''}
    </a>`;
  }

  /* ================= VIEW: бой ================= */
  /* Записки по раундам (прошедший бой) */
  function roundCardsPanel(ev, f, a, b) {
    const d = UFC.vis.cardsFromResult(f, a, b);
    if (!d) return '';
    return `<section class="panel"><h2 class="panel-title">${tr('Записки по раундам', 'Round-by-round scorecards')}</h2>${UFC.vis.scorecards({ a, b, data: d, seed: ev.id + ':' + f.idx })}</section>`;
  }
  /* Карта попаданий: реальные значимые удары, если внесены; у прошедшего боя без статистики —
     только доли по зонам (оценка по стилю), без выдуманных чисел; у предстоящего — проекция по SLpM */
  function strikeMapFor(f, a, b, r) {
    let minutes = f.rounds * 5, sigA = null, sigB = null, src, noCounts = false;
    if (r) {
      const [mm, ss] = (r.time || '5:00').split(':').map(Number);
      minutes = (r.round - 1) * 5 + mm + (ss || 0) / 60;
    }
    if (r && r.stats && r.stats.zones && !r.stats.approx) {
      return UFC.vis.strikeMap({ a, b, minutes, real: r.stats,
        countSource: tr(`Официальная статистика боя (${srcName(r.stats.src)}): значимые удары по зонам`, `Official fight stats (${srcName(r.stats.src)}): significant strikes by target`) });
    }
    if (r && r.stats && r.stats.sig && !r.stats.approx) {
      [sigA, sigB] = r.stats.sig;
      src = tr('Значимые удары — из статистики боя', 'Significant strikes — from the fight stats');
    } else if (r) {
      noCounts = true;
      src = tr('Официальной поударной статистики этого боя в базе нет — чисел ударов не показываем', 'No official strike stats for this fight in the database — so no strike counts are shown');
    } else {
      src = tr(`Проекция модели на полную дистанцию (${minutes} мин) по SLpM бойцов`, `Model projection over the full distance (${minutes} min) from each fighter's SLpM`);
    }
    return UFC.vis.strikeMap({ a, b, sigA, sigB, minutes, countSource: src, noCounts });
  }

  function viewFight(evId, idx) {
    const ev = EVENTS.find((e) => e.id === evId);
    const f = ev && ev.fights[+idx] && { ...ev.fights[+idx], idx: +idx };
    if (!f) { app.innerHTML = `<div class="empty"><b>${tr('Бой не найден.', 'Fight not found.')}</b> <a href="#/events">${tr('Все карды', 'All cards')} →</a></div>`; return; }
    const a = byId[f.a], b = byId[f.b], r = f.result;
    const res = predictFight(f);
    const pre = (f.quotes || []).filter((q) => q.phase === 'pre');
    const post = (f.quotes || []).filter((q) => q.phase === 'post');
    const check = modelCheck(f);
    const side = (id) => (id === a.id ? 'a' : 'b');

    const st = r && r.stats;
    const pct = (l, at) => (at ? Math.round(l / at * 100) : 0);
    const statDefs = st ? [
      ['sig', tr('Значимые удары', 'Significant strikes'), st.sig, st.sigAtt && st.sig.map((v, i) => `${v}/${st.sigAtt[i]}`)],
      st.sigAtt && ['acc', tr('Точность значимых', 'Sig. strike accuracy'), st.sig.map((v, i) => pct(v, st.sigAtt[i])), st.sig.map((v, i) => pct(v, st.sigAtt[i]) + '%')],
      st.zones && ['head', tr('В голову', 'Head'), st.zones.head],
      st.zones && ['body', tr('В корпус', 'Body'), st.zones.body],
      st.zones && ['legs', tr('По ногам', 'Legs'), st.zones.legs],
      st.td && ['td', tr('Тейкдауны', 'Takedowns'), st.td, st.tdAtt && st.td.map((v, i) => `${v}/${st.tdAtt[i]}`)],
      st.kd && ['kd', tr('Нокдауны', 'Knockdowns'), st.kd],
      st.ctrl && ['ctrl', tr('Время контроля', 'Control time'), st.ctrl]
    ].filter(Boolean) : [];
    const statRows = statDefs.map(([k, label, vals, disp]) => {
      const [va, vb] = disp || vals;
      const num = (v) => (typeof v === 'string' ? v.split(':').reduce((m, s) => m * 60 + +s, 0) : v);
      const na = num(vals[0]), nb = num(vals[1]), max = Math.max(na, nb, 1);
      return `<div class="edge ${['head', 'body', 'legs'].includes(k) ? 'edge-sub' : ''}">
        <span class="edge-v ${na > nb ? 'win-a' : ''}">${va}</span>
        <div class="edge-mid"><span class="edge-label">${label}</span><div class="edge-bars"><span class="eb-a ${na > nb ? 'on' : ''}" style="width:${na / max * 100}%"></span><span class="eb-b ${nb > na ? 'on' : ''}" style="width:${nb / max * 100}%"></span></div></div>
        <span class="edge-v ${nb > na ? 'win-b' : ''}">${vb}</span>
      </div>`;
    }).join('');

    app.innerHTML = `
      <a class="back" href="#/event/${ev.id}">← ${esc(evName(ev))}</a>
      <section class="fight-head">
        <div class="fh-meta"><span class="slot-tag slot-${f.slot}">${slotLabel(f.slot)}</span>${f.title ? '<span class="belt">Title</span>' : ''}${snBadge(f)}<span>${esc(evName(ev))} · ${fmtDate(ev)}</span>${eventBadge(ev)}</div>
        ${snNote(f)}
        <div class="tale">
          <a class="tale-f tale-a ${r && r.winner === a.id ? 'won' : r && r.winner ? 'lost' : ''}" href="#/fighter/${a.id}">${avatar(a, 'a', 'lg')}<div><div class="fcard-meta">${rankBadge(a)}<span>${a.div}</span></div><h2>${esc(nm(a))}</h2><p>${rec(a)} · ${a.stance}</p></div></a>
          <div class="tale-mid"><span class="vs">VS</span><small>${f.rounds}×5</small></div>
          <a class="tale-f tale-b ${r && r.winner === b.id ? 'won' : r && r.winner ? 'lost' : ''}" href="#/fighter/${b.id}">${avatar(b, 'b', 'lg')}<div><div class="fcard-meta">${rankBadge(b)}<span>${b.div}</span></div><h2>${esc(nm(b))}</h2><p>${rec(b)} · ${b.stance}</p></div></a>
        </div>
      </section>

      ${r ? `
      <section class="verdict result-box ${r.nc || r.draw ? 'kf-none' : 'kf-' + (side(r.winner) === 'a' ? 'red' : 'blue')}">
        <span class="kf-label">${tr('Итог боя', 'Result')}</span>
        <h3 class="kf-title">${r.nc ? tr('Бой не состоялся', 'No Contest') : r.draw ? tr('Ничья', 'Draw') : esc(nm(byId[r.winner]))}</h3>
        <p class="res-meta">${esc(L(r.method))} · ${tr('Раунд', 'Round')} ${r.round}${r.time ? ' · ' + r.time : ''}</p>
        ${L(r.why) ? `<h4 class="sub-h">${tr('Почему так вышло', 'Why it happened')}</h4>
        <p class="kf-text">${esc(L(r.why))}</p>` : ''}
      </section>

      <div class="vs-grid">
        <section class="panel">
          <h2 class="panel-title">${tr('Статистика боя', 'Fight stats')} ${r.stats && r.stats.approx ? `<span class="approx" title="${tr('Редакционная оценка — сверьте с ufcstats.com', 'Editorial estimate — verify at ufcstats.com')}">≈ ${tr('оценка', 'estimate')}</span>` : ''}</h2>
          <div class="legend-row"><span class="red">${esc(surname(a))}</span><span class="blue">${esc(surname(b))}</span></div>
          ${statRows ? `<div class="edges">${statRows}</div>` : `<div class="empty-stats"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg><div><b>${tr('Поударной статистики этого боя в базе нет', 'No strike-by-strike stats for this fight in the database')}</b><span>${tr('Итог, способ и время — официальные. Цифры ударов не выдумываем: полная статистика — на', 'Result, method and time are official. We do not invent strike counts: full stats are on')} <a href="http://ufcstats.com/statistics/events/completed" target="_blank" rel="noopener">ufcstats.com</a>.</span></div></div>`}
          ${st && st.src ? `<p class="muted small">${tr('Официальная статистика', 'Official stats')}: <a href="${esc(st.src)}" target="_blank" rel="noopener">${esc(srcName(st.src, true))}</a></p>` : ''}
        </section>
        <section class="panel">
          <h2 class="panel-title">${tr('Решение судей', 'Judges\' scorecards')}</h2>
          ${r.cards ? `<div class="cards">${r.cards.map((c, i) => `<div class="judge"><span>${r.judgeNames ? esc(UFC.latinName(r.judgeNames[i])) :`${tr('Судья', 'Judge')} ${i + 1}`}</span><b>${c}</b><small>${judgeFor(r, i)}</small></div>`).join('')}</div>
            ${r.deduction ? `<p class="muted small">⚠ ${esc(L(r.deduction))}</p>` : ''}
            ${r.judgeSrc ? `<p class="muted small">${tr('Источник', 'Source')}: <a href="${esc(r.judgeSrc)}" target="_blank" rel="noopener">${esc(srcName(r.judgeSrc, true))}</a></p>` : ''}`
            : `<p class="muted">${r.method.en.startsWith('Decision')
              ? tr('Записок судей по этому решению в базе пока нет.', 'The scorecards for this decision are not in the database yet.')
              : tr('Бой закончился досрочно — записки судей не понадобились.', 'The fight ended early — no scorecards needed.')}</p>`}
          <h2 class="panel-title mt">${tr('Модель против реальности', 'Model vs reality')}</h2>
          ${check ? `<p class="model-check ${check.hit ? 'hit' : 'miss'}">${check.hit ? '✓' : '✗'} ${tr(
            `Выбор модели — <b>${esc(nm(check.fav))}</b> (${check.pct}%, ${({ ko: 'KO/TKO', sub: 'сабмишен', dec: 'решение' })[check.method]}).`,
            `The model picked <b>${esc(nm(check.fav))}</b> (${check.pct}%, ${({ ko: 'KO/TKO', sub: 'submission', dec: 'decision' })[check.method]}).`)}
            ${check.hit ? tr('Прогноз совпал.', 'The pick was right.') : tr('Апсет по версии модели.', 'An upset by the model\'s numbers.')}</p>
            <p class="muted small">${tr('Этот прогноз сайт опубликовал до боя.', 'The site published this pick before the fight.')}</p>`
            : `<p class="muted">${(r.draw ? tr('Ничья — проверить прогноз нельзя.', 'Draw — nothing to check.') : r.nc ? tr('Бой признан несостоявшимся — проверить прогноз нельзя.', 'No contest — nothing to check.') : tr('До этого боя сайт прогноз не публиковал, поэтому в точность модели бой не входит.', 'The site did not publish a pick before this fight, so it does not count towards model accuracy.'))}</p>`}
        </section>
      </div>
      ${roundCardsPanel(ev, f, a, b)}
      <section class="panel"><h2 class="panel-title">${tr('Карта попаданий', 'Strike target map')}</h2>${strikeMapFor(f, a, b, r)}</section>
      <section class="panel"><h2 class="panel-title">${tr('Оценки и отзывы фанатов', 'Fan fight rating & reviews')}</h2>${UFC.community.rating(fightKey(ev, f), f)}</section>
      ${post.length ? `<section class="panel"><h2 class="panel-title">${tr('Вердикты после боя', 'Post-fight verdicts')}</h2><div class="quotes">${post.map((q) => quoteCard(q, f)).join('')}</div></section>` : ''}
      ` : `
      <section class="verdict">
        ${probBar(res, true)}
        <div class="verdict-grid">${keyFactorBlock(res)}${methodBlock(res)}</div>
        ${UFC.community.poll(fightKey(ev, f), res)}
      </section>
      ${pre.length ? `<section class="panel"><h2 class="panel-title">${tr('Слово бойцам', 'Fighters\' words')}</h2><div class="quotes">${pre.map((q) => quoteCard(q, f)).join('')}</div></section>` : ''}
      <section class="panel"><h2 class="panel-title">${tr('Симуляция записок судей', 'Simulated scorecards')}</h2>${UFC.vis.scorecards({ a, b, data: UFC.vis.cardsFromSim(res, f.rounds, ev.id + ':' + f.idx), seed: ev.id + ':' + f.idx })}</section>
      <section class="panel"><h2 class="panel-title">${tr('Карта попаданий — проекция', 'Strike target map — projection')}</h2>${strikeMapFor(f, a, b, null)}</section>
      `}
      ${r && pre.length ? `<section class="panel"><h2 class="panel-title">${tr('Что говорили до боя', 'What they said before')}</h2><div class="quotes">${pre.map((q) => quoteCard(q, f)).join('')}</div></section>` : ''}
      <a class="btn btn-wide mt" href="${vsHref(f.a, f.b, f.rounds)}">${tr('Полный разбор матчапа: радар, факторы, скаутинг', 'Full matchup breakdown: radar, factors, scouting')} →</a>`;
  }

  /* ================= СОСТОЯНИЕ ================= */
  const filters = { q: '', div: 'all', style: 'all', stance: 'all' };
  const pick = { a: null, b: null };                       // выбор в ростере (R/B)
  const builder = { a: 'ilia-topuria', b: 'islam-makhachev', r: 5 }; // «Собрать бой» на главной
  let buzzTag = 'all';

  /* ================= ШАПКА / ПОДВАЛ ================= */
  function renderChrome(route) {
    const nav = document.getElementById('nav');
    nav.innerHTML = [
      ['home', '#/', tr('Главная', 'Home')],
      ['events', '#/events', tr('Карды', 'Cards')],
      ['roster', '#/roster', tr('Ростер', 'Roster')],
      ['rankings', '#/rankings', tr('Рейтинги', 'Rankings')],
      ['vs', '#/vs/ilia-topuria/arman-tsarukyan/5', tr('Сравнение', 'Compare')]
    ].map(([r, href, label]) => `<a href="${href}" class="${r === route ? 'on' : ''}">${label}</a>`).join('');
    document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === UFC.getLang())));
    UFC.sync.renderBadge();
    document.getElementById('disclaimer').textContent = L(UFC.META.disclaimer);
    document.getElementById('foot-note').textContent = tr('Независимый хакатон-проект, не связан с UFC. Посты в Octagon Buzz смоделированы (SIM).',
      'Independent hackathon project, not affiliated with the UFC. Octagon Buzz posts are simulated (SIM).');
    renderRails();
  }

  /* ================= БОКОВЫЕ ЗОНЫ: HUD красного и синего углов =================
     Только реальные данные базы: точность модели по завершённым боям, объём
     базы, дата официальных рейтингов, ближайший кард и обратный отсчёт.
     Блоки декоративные (aside aria-hidden): ссылки не в порядке табуляции. */
  const HUD_ICO = {
    target: '<svg class="hud-ico" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.5"/><circle cx="8" cy="8" r="3.5"/><circle cx="8" cy="8" r=".9"/></svg>',
    cal: '<svg class="hud-ico" viewBox="0 0 16 16"><rect x="2" y="3" width="12" height="11" rx="1.5"/><path d="M2 6.5h12M5 1.5v3M11 1.5v3"/></svg>',
    pin: '<svg class="hud-ico" viewBox="0 0 16 16"><path d="M8 15s5-4.6 5-8.5A5 5 0 0 0 3 6.5C3 10.4 8 15 8 15z"/><circle cx="8" cy="6.5" r="1.8"/></svg>',
    list: '<svg class="hud-ico" viewBox="0 0 16 16"><path d="M2 4h12M2 8h12M2 12h8"/></svg>',
    trophy: '<svg class="hud-ico" viewBox="0 0 16 16"><path d="M5 2h6v4a3 3 0 0 1-6 0zM5 3.5H2.5a2.5 2.5 0 0 0 2.6 3M11 3.5h2.5a2.5 2.5 0 0 1-2.6 3M8 9v3M5.5 14h5"/></svg>',
    layers: '<svg class="hud-ico" viewBox="0 0 16 16"><path d="M8 1.5l6.5 3.5L8 8.5 1.5 5zM1.5 8.2L8 11.7l6.5-3.5M1.5 11.2L8 14.7l6.5-3.5"/></svg>',
    sliders: '<svg class="hud-ico" viewBox="0 0 16 16"><path d="M2 4h7M13 4h1M2 12h1M7 12h7M2 8h3M9 8h5"/><circle cx="11" cy="4" r="1.8"/><circle cx="5" cy="12" r="1.8"/><circle cx="7" cy="8" r="1.8"/></svg>'
  };
  const splitEvName = (name) => { const i = name.indexOf(' · '); return i < 0 ? ['', name] : [name.slice(0, i), name.slice(i + 3)]; };
  const shortDate = (iso) => (iso ? new Date(iso + 'T12:00:00').toLocaleDateString(UFC.getLang() === 'en' ? 'en-GB' : 'ru-RU', { day: 'numeric', month: 'short' }) : 'TBA');
  const daysTo = (iso) => Math.round((new Date(iso + 'T12:00:00') - new Date(todayISO() + 'T12:00:00')) / 864e5);

  function renderRails() {
    const red = document.getElementById('hud-red'), blue = document.getElementById('hud-blue');
    if (!red || !blue) return;
    const acc = modelAccuracy();
    const pct = acc.total ? Math.round((acc.hit / acc.total) * 100) : 0;
    const bouts = EVENTS.reduce((s, e) => s + e.fights.length, 0);
    const rk = UFC.OFFICIAL_RANKINGS;
    red.innerHTML = `
      <section class="hud-card">
        <header class="hud-h"><i></i>${tr('Модель', 'Model')}</header>
        ${acc.total ? `<div class="hud-acc">
          <div class="hud-acc-top"><span>${HUD_ICO.target}${tr('Точность', 'Accuracy')}</span><b>${pct}%</b></div>
          <div class="hud-bar"><i style="width:${pct}%"></i></div>
          <small class="hud-x">${tr(`${acc.hit} из ${acc.total} ${acc.total % 10 === 1 && acc.total % 100 !== 11 ? 'боя' : 'боёв'} с итогом`,`${acc.hit} of ${acc.total} decided bouts`)}</small>
          <small class="hud-c">${acc.hit}/${acc.total}</small>
        </div>` : ''}
        <div class="hud-m">
          <div><b>${FIGHTERS.length}</b><span>${tr(ruPlural(FIGHTERS.length, ['боец', 'бойца', 'бойцов']), 'fighters')}</span></div>
          <div><b>${EVENTS.length}</b><span>${tr(ruPlural(EVENTS.length, ['турнир', 'турнира', 'турниров']), 'events')}</span></div>
          <div><b>${bouts}</b><span>${tr(ruPlural(bouts, ['бой', 'боя', 'боёв']), 'bouts')}</span></div>
        </div>
      </section>
      <section class="hud-card hud-x">
        <header class="hud-h"><i></i>${tr('Данные', 'Data')}</header>
        ${rk && rk.date ? `<div class="hud-kv"><span>${HUD_ICO.trophy}${tr('Рейтинги UFC', 'UFC rankings')}</span><b>${shortDate(rk.date)}</b></div>` : ''}
        <div class="hud-kv"><span>${HUD_ICO.layers}${tr('Дивизионы', 'Divisions')}</span><b>${UFC.DIVISIONS.length}</b></div>
        <div class="hud-kv"><span>${HUD_ICO.sliders}${tr('Факторы модели', 'Model factors')}</span><b>${engine.FACTORS.length}</b></div>
      </section>`;

    const up = upcoming();
    const live = up.filter((e) => !isPending(e));
    const next = live[0] || up[0];
    if (!next) { blue.innerHTML = ''; return; }
    const [pre, head] = splitEvName(evName(next));
    const d = next.date ? daysTo(next.date) : null;
    const cd = d == null ? '' : d < 0 ? tr('Итоги ожидаются', 'Results pending') : d === 0 ? tr('Сегодня', 'Today')
      : d === 1 ? tr('Завтра', 'Tomorrow') : tr(`Через ${d} дн.`, `In ${d} days`);
    const later = (live.length ? live : up).filter((e) => e !== next).slice(0, 3);
    blue.innerHTML = `
      <a class="hud-card hud-next" href="#/event/${next.id}" tabindex="-1">
        <header class="hud-h"><i></i>${tr('Ближайший кард', 'Next card')}</header>
        ${pre ? `<span class="hud-pre">${esc(pre)}</span>` : ''}
        <b class="hud-title">${esc(head)}</b>
        ${cd ? `<span class="hud-cd${d === 0 ? ' now' : d < 0 ? ' wait' : ''}">${cd}</span>` : ''}
        <ul class="hud-rows">
          <li>${HUD_ICO.cal}<span>${next.date ? shortDate(next.date) : 'TBA'}</span></li>
          <li class="hud-x">${HUD_ICO.pin}<span>${esc(UFC.venueOf(next))}</span></li>
          <li>${HUD_ICO.list}<span>${nFights(next.fights.length)}</span></li>
        </ul>
      </a>
      ${later.length ? `<section class="hud-card hud-x">
        <header class="hud-h"><i></i>${tr('Далее', 'Up next')}</header>
        <ul class="hud-list">${later.map((e) => `<li><a href="#/event/${e.id}" tabindex="-1"><span>${esc(splitEvName(evName(e))[1])}</span><small>${shortDate(e.date)}</small></a></li>`).join('')}</ul>
      </section>` : ''}`;
  }

  /* ================= VIEW: главная ================= */
  function viewHome() {
    const champs = FIGHTERS.filter((f) => f.rank === 'C');
    const [nextEv, ...moreEv] = upcoming();
    app.innerHTML = `
      <section class="hero hero-compact">
        <div class="hero-copy">
          <p class="eyebrow">Fight analytics · ${esc(L(UFC.META.dataAsOf))}</p>
          <h1>${tr('Кто выиграет — и <em>почему</em>.', 'Who wins — and <em>why</em>.')}</h1>
          <p class="lead">${tr(`Модель из ${nFactors} ${nFactors % 10 === 1 && nFactors % 100 !== 11 ? 'фактора' : 'факторов'}: ударка, борьба, стойка, кардио в чемпионских раундах. Каждый процент раскладывается на вклад конкретного фактора.`,
            `${nFactors === 11 || nFactors === 18 || String(nFactors).startsWith('8') ? 'An' : 'A'} ${nFactors}-factor model: striking, wrestling, stance, championship-round cardio. Every percentage breaks down into the contribution of a specific factor.`)}</p>
          <ul class="hero-nums">
            <li><b>${FIGHTERS.length}</b><span>${tr(ruPlural(FIGHTERS.length, ['боец', 'бойца', 'бойцов']), 'fighters')}</span></li>
            <li><b>${DIVISIONS.length}</b><span>${tr(ruPlural(DIVISIONS.length, ['дивизион', 'дивизиона', 'дивизионов']), 'divisions')}</span></li>
            <li><b>${nFactors}</b><span>${tr(ruPlural(nFactors, ['фактор модели', 'фактора модели', 'факторов модели']), 'model factors')}</span></li>
            <li><b>0</b><span>${tr('случайности', 'randomness')}</span></li>
          </ul>
        </div>
        <form class="builder" id="builder">
          <p class="builder-title">${tr('Собрать бой', 'Build a fight')}</p>
          <div id="builder-slots">${slot('a', byId[builder.a])}${slot('b', byId[builder.b])}</div>
          <div class="builder-row">
            ${roundsSeg(builder.r)}
            <button class="btn btn-primary" type="submit">${tr('Прогноз', 'Predict')} →</button>
          </div>
        </form>
      </section>

      ${nextEv ? `<div class="home-top">
        <div class="block-head block-head-top"><h2>${tr('Ближайший кард', 'Next card')}</h2>
          ${moreEv.length ? `<p class="sub">${tr('Ещё', 'Also')}: ${moreEv.map((e) => `<a href="#/event/${e.id}">${esc(evName(e))}</a>`).join(', ')}</p>` : ''}
          <a href="#/events" class="more">${tr('Все карды', 'All cards')} →</a></div>
        ${upcomingEventBlock(nextEv)}
      </div>` : ''}

      <section class="block">
        <div class="block-head"><h2>${tr('Последние результаты', 'Latest results')}</h2>${accuracyBadge()}<a href="#/events" class="more">${tr('Архив', 'Archive')} →</a></div>
        <div class="pgrid">${past().slice(0, 3).map(pastEventCard).join('')}</div>
      </section>

      <section class="block">
        <div class="block-head"><h2>${tr('Чемпионы', 'Champions')}</h2><a href="#/roster" class="more">${tr('Весь ростер', 'Full roster')} →</a></div>
        <div class="champs">${champs.map((f) => `<a class="champ" href="#/fighter/${f.id}">${avatar(f, 'n', 'sm')}<span><b>${esc(surname(f))}</b><small>${divName(f.div)}</small></span></a>`).join('')}</div>
      </section>

      <section class="block">
        <div class="block-head"><h2>${tr('Доска матчапов', 'Matchup board')}</h2><p class="sub">${tr('Титульные бои, претенденты и dream fights — открывайте для полного разбора', 'Title fights, contenders and dream fights — open any card for the full breakdown')}</p></div>
        <div class="mgrid">${MATCHUPS.map(matchupCard).join('')}</div>
      </section>

      <section class="block" id="buzz">
        <div class="block-head"><h2>Octagon Buzz <span class="live">Social Pulse</span></h2>
          <div class="chips" id="buzz-tags">${[['all', tr('Все', 'All')], ...Object.entries(BUZZ_TAGS).map(([k, v]) => [k, v.label])].map(([k, l]) => `<button class="chip ${buzzTag === k ? 'on' : ''}" data-tag="${k}">${l}</button>`).join('')}</div>
        </div>
        <p class="sim-note">${tr('Посты смоделированы для демо в характере персонажей и помечены <b>SIM</b> — это не реальные публикации.',
          'Posts are simulated in character for the demo and marked <b>SIM</b> — they are not real publications.')}</p>
        <div class="feed" id="feed"></div>
      </section>`;

    renderFeed();
    const form = document.getElementById('builder');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      location.hash = vsHref(builder.a, builder.b, builder.r);
    });
    form.addEventListener('change', (e) => { if (e.target.name === 'r') builder.r = +e.target.value; });
    document.getElementById('builder-slots').addEventListener('click', (e) => {
      const s = e.target.closest('[data-slot]'); if (!s) return;
      const corner = s.dataset.slot, other = corner === 'a' ? 'b' : 'a';
      openPicker({ corner, current: builder[corner], exclude: builder[other], onPick: (id) => {
        builder[corner] = id;
        document.getElementById('builder-slots').innerHTML = slot('a', byId[builder.a]) + slot('b', byId[builder.b]);
      } });
    });
    document.getElementById('buzz-tags').addEventListener('click', (e) => {
      const t = e.target.closest('[data-tag]'); if (!t) return;
      buzzTag = t.dataset.tag;
      document.querySelectorAll('#buzz-tags .chip').forEach((c) => c.classList.toggle('on', c === t));
      renderFeed();
    });
  }

  function roundsSeg(r) {
    return `<div class="seg" role="radiogroup" aria-label="${tr('Раунды', 'Rounds')}">
      <label><input type="radio" name="r" value="3" ${r === 3 ? 'checked' : ''}><span>${tr('3 раунда', '3 rounds')}</span></label>
      <label><input type="radio" name="r" value="5" ${r === 5 ? 'checked' : ''}><span>${tr('5 раундов', '5 rounds')}</span></label></div>`;
  }

  function renderFeed() {
    const list = POSTS.filter((p) => buzzTag === 'all' || p.tag === buzzTag);
    document.getElementById('feed').innerHTML = list.map((p) => postCard(p)).join('');
  }

  /* ================= VIEW: ростер ================= */
  function chipGroup(name, items, current) {
    return `<div class="chips" data-filter="${name}">${items.map(([k, l]) => `<button class="chip ${current === k ? 'on' : ''}" data-val="${k}">${l}</button>`).join('')}</div>`;
  }

  function viewRoster() {
    const all = tr('Все', 'All');
    app.innerHTML = `
      <section class="block">
        <div class="block-head"><h2>${tr('Ростер', 'Roster')}</h2><p class="sub">${tr(`${FIGHTERS.length} ${ruPlural(FIGHTERS.length, ['боец', 'бойца', 'бойцов'])} · ${DIVISIONS.length} дивизионов (${DIVISIONS.filter((d) => !d.women).length} мужских, ${DIVISIONS.filter((d) => d.women).length} женских) · чемпионы, топ-15 ufc.com и все участники кардов`, `${FIGHTERS.length} fighters · ${DIVISIONS.length} divisions (${DIVISIONS.filter((d) => !d.women).length} men's, ${DIVISIONS.filter((d) => d.women).length} women's) · champions, the ufc.com top 15 and every fighter on the cards`)}</p></div>
        <div class="toolbar">
          <label class="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
            <input id="q" type="search" placeholder="${tr('Имя, фамилия или прозвище — «Poatan», «Махачев»…', 'Name or nickname — “Poatan”, “Makhachev”…')}" value="${esc(filters.q)}" autocomplete="off"></label>
          <div class="filter-row"><span class="filter-label">${tr('Дивизион', 'Division')}</span>${chipGroup('div', [['all', all], ...DIVISIONS.map((d) => [d.id, d.id])], filters.div)}</div>
          <div class="filter-row"><span class="filter-label">${tr('Стиль', 'Style')}</span>${chipGroup('style', [['all', all], ...Object.entries(STYLES).map(([k, v]) => [k, v.en])], filters.style)}</div>
          <div class="filter-row"><span class="filter-label">${tr('Стойка', 'Stance')}</span>${chipGroup('stance', [['all', all], ...Object.keys(STANCES).map((k) => [k, k])], filters.stance)}</div>
        </div>
        <p class="count" id="count"></p>
        <div class="fgrid" id="fgrid"></div>
      </section>`;

    renderGrid();
    document.getElementById('q').addEventListener('input', (e) => { filters.q = e.target.value; renderGrid(); });
    app.querySelectorAll('[data-filter]').forEach((g) => g.addEventListener('click', (e) => {
      const b = e.target.closest('[data-val]'); if (!b) return;
      filters[g.dataset.filter] = b.dataset.val;
      g.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c === b));
      renderGrid();
    }));
    document.getElementById('fgrid').addEventListener('click', onPick);
  }

  function renderGrid() {
    const q = filters.q.trim().toLowerCase();
    const list = sortRoster(FIGHTERS.filter((f) => matches(f, q) &&
      (filters.div === 'all' || f.div === filters.div) &&
      (filters.style === 'all' || f.styles.includes(filters.style)) &&
      (filters.stance === 'all' || f.stance === filters.stance)));
    document.getElementById('count').textContent = list.length ? `${tr('Найдено', 'Found')}: ${list.length}` : '';
    document.getElementById('fgrid').innerHTML = list.length
      ? list.map(fighterCard).join('')
      : `<div class="empty"><b>${tr('Никого не нашли.', 'No fighters found.')}</b> ${tr('Попробуйте прозвище латиницей или сбросьте фильтры.', 'Try a nickname or reset the filters.')}</div>`;
  }

  function onPick(e) {
    const b = e.target.closest('[data-pick]'); if (!b) return;
    e.preventDefault();
    const side = b.dataset.pick, id = b.dataset.id, other = side === 'a' ? 'b' : 'a';
    pick[side] = pick[side] === id ? null : id;
    if (pick[other] === id) pick[other] = null;
    document.querySelectorAll('[data-pick]').forEach((el) => el.classList.toggle('on', pick[el.dataset.pick] === el.dataset.id));
    renderTray();
  }

  function renderTray() {
    const tray = document.getElementById('tray');
    const onRoster = location.hash.startsWith('#/roster');
    if (!onRoster || (!pick.a && !pick.b)) { tray.hidden = true; return; }
    const a = byId[pick.a], b = byId[pick.b];
    tray.hidden = false;
    tray.innerHTML = `<div class="tray-in">
      <span class="tray-slot red">${a ? esc(nm(a)) : tr('Выберите красный угол (R)', 'Pick red corner (R)')}</span>
      <span class="vs">VS</span>
      <span class="tray-slot blue">${b ? esc(nm(b)) : tr('Выберите синий угол (B)', 'Pick blue corner (B)')}</span>
      ${a && b ? `<a class="btn btn-primary" href="${vsHref(a.id, b.id, 3)}">${tr('Сравнить', 'Compare')} →</a>` : ''}
      <button class="tray-x" id="tray-x" aria-label="${tr('Очистить выбор', 'Clear selection')}">×</button>
    </div>`;
    document.getElementById('tray-x').onclick = () => { pick.a = pick.b = null; renderTray(); document.querySelectorAll('[data-pick]').forEach((el) => el.classList.remove('on')); };
  }

  /* ================= VIEW: рейтинги (официальные vs META) ================= */
  /* Официальный топ-15 (js/data/rankings-official.js): [{ rank, name, id|null }].
     Без файла — запасной вариант по меткам rank из базы бойцов. */
  const OFF_R = UFC.OFFICIAL_RANKINGS;
  function officialList(div) {
    const list = OFF_R && OFF_R.divisions[div];
    if (!list) {
      return FIGHTERS.filter((f) => f.div === div && (typeof f.rank === 'number' || f.rank === 'C'))
        .sort((x, y) => (x.rank === 'C' ? 0 : x.rank) - (y.rank === 'C' ? 0 : y.rank))
        .map((f) => ({ rank: f.rank, name: f.name, id: f.id }));
    }
    return list.map(([rank, name]) => ({ rank, name, id: idByName[normName(name)] || null }));
  }
  function rankName(id, name) {
    return id ? `<a href="#/fighter/${id}">${esc(nm(byId[id]))}</a>` : `<span class="muted" title="${tr('Нет в ростере', 'Not in the roster')}">${esc(UFC.latinName(name))}</span>`;
  }

  const powerOf = (f) => Math.round(Object.values(f.r).reduce((s, v) => s + v, 0) / Object.values(f.r).length);
  const ghostAva = (name) => `<span class="ava ava-sm ava-ghost" aria-hidden="true">${UFC.vis.silhouette}<b>${initials(UFC.latinName(name))}</b></span>`;

  function rkRow(i, num, f, name, extra) {
    const p = f ? powerOf(f) : null;
    return `<li class="rk-row" style="--i:${i}">
      <span class="rk-n">${num}</span>
      ${f ? avatar(f, 'n', 'sm') : ghostAva(name)}
      <span class="rk-main">
        <span class="rk-name">${f ? `<a href="#/fighter/${f.id}">${esc(nm(f))}</a>` : `<span class="muted" title="${tr('Нет в ростере', 'Not in the roster')}">${esc(UFC.latinName(name))}</span>`}</span>
        <span class="rk-sub">${f ? `${UFC.vis.streakChip(f)}<span class="fdots">${UFC.vis.formDots(f)}</span>${UFC.vis.lore(f, 1)}<span class="rk-rec">${rec(f)}</span>` : `<span class="rk-rec">${tr('вне ростера', 'not in roster')}</span>`}</span>
      </span>
      ${p ? `<span class="rk-bar" title="${tr('Сила по рейтингам модели', 'Model rating power')}"><i style="--w:${(p - 40) / 60 * 100}%"></i><small>${p}</small></span>` : '<span></span>'}
      <span class="rk-cmp">${extra}</span>
    </li>`;
  }

  function viewRankings(divArg) {
    const div = DIVISIONS.some((d) => d.id === divArg) ? divArg : 'LW';
    const md = META_R && META_R.divisions[div];
    const offAll = officialList(div);
    const champEntry = offAll.find((x) => x.rank === 'C');
    const champ = (champEntry && champEntry.id && byId[champEntry.id]) || FIGHTERS.find((f) => f.div === div && f.rank === 'C');
    const off = offAll.filter((x) => x.rank !== 'C');
    // сопоставление списков по нормализованному имени — работает и для бойцов вне базы
    const offRankN = Object.fromEntries(off.map((x) => [normName(x.name), x.rank]));
    const metaPosN = {};
    if (md) md.list.forEach(([n], i) => { metaPosN[normName(n)] = i + 1; });

    const offRows = off.map((x, i) => {
      const f = x.id ? byId[x.id] : null;
      const m = metaPosN[normName(x.name)];
      const gap = m ? x.rank - m : null; // >0: модель ставит выше
      const extra = !md ? ''
        : !m ? `<i class="mv mv-dn" title="${tr('Модель META не видит бойца в топ-15', 'The META model has this fighter outside the top 15')}">${tr('нет в META', 'not in META')}</i>`
        : gap ? `<span class="${gap > 0 ? 'up' : 'dn'}" title="${tr('Место в META', 'META position')}">META #${m} ${gap > 0 ? '▲' + gap : '▼' + -gap}</span>` : `<span class="muted">META #${m} =</span>`;
      return rkRow(i, x.rank, f, x.name, extra);
    }).join('');
    const metaRows = md ? md.list.map(([name, move], i) => {
      const id = idByName[normName(name)], f = id && byId[id];
      const o = offRankN[normName(name)];
      const extra = `${moveTag(move)} ${o ? `<span class="muted">${tr('офиц.', 'off.')} #${o}</span>` : `<span class="muted">${tr('вне офиц.', 'unranked')}</span>`}`;
      return rkRow(i, i + 1, f, name, extra);
    }).join('') : '';

    const gaps = [];
    if (META_R) Object.entries(META_R.divisions).forEach(([d, m]) => {
      const offN = Object.fromEntries(officialList(d).filter((x) => x.rank !== 'C').map((x) => [normName(x.name), x.rank]));
      m.list.forEach(([name], i) => {
        const id = idByName[normName(name)], f = id && byId[id];
        const o = offN[normName(name)];
        if (f && typeof o === 'number' && Math.abs(o - (i + 1)) >= 3) gaps.push({ f, meta: i + 1, off: o, d });
      });
    });
    gaps.sort((x, y) => Math.abs(y.off - y.meta) - Math.abs(x.off - x.meta));

    app.innerHTML = `
      <section class="block rk">
        <div class="block-head"><h2>${tr('Рейтинги: официальные vs META', 'Rankings: official vs META')}</h2>
          <p class="sub">${tr('Официальный рейтинг — голосование медиа. META — модель UFC на данных боёв.', 'Official rankings are a media vote. META is the UFC\'s data-driven model.')} · ${OFF_R ? `${tr('офиц.', 'official')}: ${esc(L(OFF_R.updated))} · ` : ''}META: ${esc(L(META_R.updated))}</p></div>
        <p class="rk-about">${esc(L(META_R.about))} <a href="${META_R.source}" target="_blank" rel="noopener">ufc.com/rankings ↗</a></p>
        <nav class="rk-divs" aria-label="${tr('Дивизионы', 'Divisions')}">${DIVISIONS.map((d) => `<a class="rk-div ${d.id === div ? 'on' : ''}" href="#/rankings/${d.id}" style="--dc:${UFC.vis.DIV_COLORS[d.id][0]}"><b>${d.id}</b><small>${d.lbs}</small></a>`).join('')}</nav>
        ${champ ? `<a class="rk-champ" href="#/fighter/${champ.id}" style="--dc:${UFC.vis.DIV_COLORS[div][0]}">
          <span class="rk-champ-ava">${avatar(champ, 'n', 'xl')}<i class="rk-crown">C</i></span>
          <span class="rk-champ-id"><small>${esc(L(divById[div]))} · ${tr('Чемпион', 'Champion')}</small><b>${esc(nm(champ))}</b>
            <span class="rk-sub">${UFC.vis.streakChip(champ)}<span class="fdots">${UFC.vis.formDots(champ)}</span>${UFC.vis.lore(champ, 2)}<span class="rk-rec">${rec(champ)}</span></span></span>
          <span class="rk-champ-pow"><small>${tr('Сила', 'Power')}</small><b>${powerOf(champ)}</b></span>
        </a>` : ''}
        <div class="rk-grid">
          <section class="panel"><h3 class="panel-title">${tr('Официальный топ-15', 'Official top 15')}</h3><ol class="rk-list">${offRows || `<li class="muted small">${tr('Официального рейтинга для этого дивизиона нет в базе.', 'No official ranking for this division in the database.')}</li>`}</ol></section>
          <section class="panel"><h3 class="panel-title">META ${tr('топ-15', 'top 15')} <span class="rk-legend"><i class="mv mv-up">▲</i><i class="mv mv-dn">▼</i><i class="mv mv-new">NEW</i></span></h3><ol class="rk-list">${metaRows || `<li class="muted small">${tr('Для этого дивизиона нет данных META в базе.', 'No META data for this division in the database.')}</li>`}</ol></section>
        </div>
        <p class="muted small">${tr('Полоса «Сила» — среднее экспертных рейтингов модели (40–100). Серия W/L и точки формы — по боям из базы карточек; подтверждённые серии отмечены отдельно. Бейджи-отсылки — фан-сервис.', 'The "Power" bar is the average of the model\'s ratings (40–100). W/L streaks and form dots come from fights in the card database; confirmed streaks are marked. Lore badges are fan service.')}</p>
      </section>
      ${OFF_R && OFF_R.p4p ? `<section class="block">
        <div class="block-head"><h2>${tr('Pound-for-pound: официальный топ-15', 'Pound-for-pound: official top 15')}</h2>
          <p class="sub">${tr('Голосование медиа, все дивизионы', 'Media vote across all divisions')} · ${esc(L(OFF_R.updated))}</p></div>
        <div class="rk-grid">${[['men', tr('Мужчины', 'Men')], ['women', tr('Женщины', 'Women')]].map(([k, title]) => `<section class="panel"><h3 class="panel-title">${title}</h3><ol class="rk-list">${(OFF_R.p4p[k] || []).map(([rank, name], i) => {
          const id = idByName[normName(name)], f = id && byId[id];
          return rkRow(i, rank, f, name, f ? `<span class="muted">${esc(divName(f.div))}</span>` : '');
        }).join('')}</ol></section>`).join('')}</div>
      </section>` : ''}
      <section class="block">
        <div class="block-head"><h2>${tr('Где модель и медиа расходятся сильнее всего', 'Where the model and the media disagree most')}</h2>
          <p class="sub">${tr('Разница в 3+ места внутри своего дивизиона', 'A gap of 3+ places within the fighter\'s division')}</p></div>
        <ol class="rk-list rk-gaps">${gaps.slice(0, 12).map((g, i) => rkRow(i, g.d, g.f, null, `<span class="${g.off > g.meta ? 'up' : 'dn'}">${tr('офиц.', 'off.')} #${g.off} → META #${g.meta}</span>`)).join('')}</ol>
      </section>`;
  }
  /* ================= VIEW: профиль ================= */
  function viewFighter(id) {
    const f = byId[id];
    if (!f) { app.innerHTML = `<div class="empty"><b>${tr('Боец не найден.', 'Fighter not found.')}</b> <a href="#/roster">${tr('В ростер', 'To roster')} →</a></div>`; return; }
    const rivals = sortRoster(FIGHTERS.filter((x) => x.div === f.div && x.id !== f.id));
    const posts = postsFor({ fighter: f.id, limit: 4 });
    const div = divById[f.div];

    app.innerHTML = `
      <a class="back" href="#/roster">← ${tr('Ростер', 'Roster')}</a>
      <section class="profile">
        <header class="p-head">
          ${avatar(f, 'n', 'xl')}
          <div class="p-id">
            <div class="fcard-meta">${rankBadge(f)}${metaBadge(f)}<span>${L(div)} · ${div.lbs} lbs</span>${cc(f)}</div>
            <h1>${esc(nm(f))}</h1>
            <p class="nick">${subName(f)}</p>
            <div class="fcard-styles">${styleBadges(f)}${stanceTag(f)}${UFC.vis.streakChip(f)}${UFC.vis.lore(f, 3)}</div>
          </div>
          <dl class="p-phys">
            <div><dt>${tr('Рекорд', 'Record')}</dt><dd>${rec(f)}</dd></div>
            <div><dt>${tr('Возраст', 'Age')}</dt><dd>${f.born ? engine.age(f) : '—'}</dd></div>
            <div><dt>${tr('Рост', 'Height')}</dt><dd>${engine.known(f, 'h') ? `${f.h}<small>${cm()}</small>` : NA()}</dd></div>
            <div><dt>${tr('Размах', 'Reach')}</dt><dd>${engine.known(f, 'reach') ? `${f.reach}<small>${cm()}</small>` : NA()}</dd></div>
            <div><dt>${tr('Стойка', 'Stance')}</dt><dd class="sm">${L(STANCES[f.stance])}</dd></div>
          </dl>
        </header>

        <div class="p-grid">
          <div class="panel">
            <h2 class="panel-title">${tr('Скаутский отчёт', 'Scouting report')}</h2>
            ${(f.flags || []).length ? `<div class="flags">${f.flags.map((fl) => `<span class="flag flag-${FLAGS[fl].tone}">${L(FLAGS[fl])}</span>`).join('')}</div>` : ''}
            <ul class="notes">${f.notes.map(([c], i) => `<li><span class="cat cat-${c}">${L(NOTE_CATS[c])}</span><p>${esc(UFC.noteText(f, i))}</p></li>`).join('')}</ul>
          </div>

          <div class="panel">
            <h2 class="panel-title">${tr('Рейтинги модели', 'Model ratings')}</h2>
            <div class="bars">${AXES.map((ax) => `<div class="bar"><span>${L(ax)}</span><div class="bar-track"><i style="width:${f.r[ax.key]}%" class="${f.r[ax.key] >= 90 ? 'elite' : ''}"></i></div><b>${f.r[ax.key]}</b></div>`).join('')}</div>
            <h2 class="panel-title mt">${tr('Статистика (ufc.com)', 'Stats (ufc.com)')}${sampleBadge(f)}</h2>
            <dl class="tiles">${UFC.STAT_ROWS.map((s) => {
              const out = UFC.outlierKeys(f.s).includes(s.key);
              const v = !engine.known(f, s.key)
                ? `<span class="na" title="${tr('ufc.com не публикует это значение', 'ufc.com does not publish this value')}">—</span>`
                : (s.fmt ? f.s[s.key].toFixed(s.fmt) : f.s[s.key]) + (s.unit || '');
              return `<div class="${out ? 'tile-out' : ''}"${out ? ` title="${tr('Значение по малой выборке — в прогнозе сглажено', 'Small-sample value — smoothed in the forecast')}"` : ''}><dt>${L(s)}</dt><dd>${v}</dd></div>`;
            }).join('')}</dl>
            ${f.est ? `<p class="muted small">${tr('Статистики UFC ещё нет — модель использует средние значения UFC.', 'No UFC stats yet — the model uses UFC averages.')}</p>` : ''}
          </div>

          <div class="panel">
            <h2 class="panel-title">${tr('Матчапы в дивизионе', 'Divisional matchups')}</h2>
            <ul class="rivals">${rivals.map((r) => {
              const res = engine.predict(f, r, { rounds: f.rank === 'C' || r.rank === 'C' ? 5 : 3 });
              return `<li><a href="${vsHref(f.id, r.id, res.rounds)}">
                <span class="rv-name">${rankBadge(r)} ${esc(nm(r))}</span>
                <span class="rv-p ${res.winA >= 50 ? 'red' : 'blue'}">${res.winA}%</span>
                <span class="rv-k">${res.keyFactor ? res.keyFactor.title : '—'}</span></a></li>`;
            }).join('')}</ul>
            <button type="button" class="btn btn-wide mt" id="cmp">${tr('Сравнить с любым бойцом', 'Compare with any fighter')} →</button>
          </div>

          <div class="panel panel-buzz">
            <h2 class="panel-title">Octagon Buzz</h2>
            ${posts.length ? posts.map((p) => postCard(p)).join('') : `<p class="muted">${tr('Пока тихо — никто не вызывал.', 'Quiet so far — no callouts yet.')}</p>`}
          </div>
        </div>
      </section>`;

    document.getElementById('cmp').addEventListener('click', () => openPicker({
      corner: 'b', current: null, exclude: f.id, onPick: (opp) => { location.hash = vsHref(f.id, opp, 3); }
    }));
  }

  /* ================= VIEW: сравнение ================= */
  // Предупреждения о надёжности прогноза: межвесовой/смешанный матчап, малая выборка, нет статов
  function vsWarnings(a, b) {
    const out = [];
    const mixed = engine.women(a) !== engine.women(b);
    if (mixed) {
      out.push(tr('Мужчина против женщины — такой бой невозможен в UFC. Модель добавляет поправку на массу, но прогноз чисто гипотетический.',
        'Man vs woman — this fight cannot happen in the UFC. The model adds a mass adjustment, but the forecast is purely hypothetical.'));
    } else if (a.div !== b.div) {
      const d = Math.abs(engine.lbs(a) - engine.lbs(b));
      out.push(tr(`Разные дивизионы (${a.div} и ${b.div}, разница ~${d} фунтов): модель учитывает вес отдельным фактором, но прогноз условный.`,
        `Different divisions (${a.div} and ${b.div}, ~${d} lbs apart): the model counts weight as a separate factor, but treat the forecast as hypothetical.`));
    }
    const thin = [a, b].filter((f) => f.est || engine.isSmall(f));
    if (thin.length) {
      out.push(tr(`Мало данных UFC: ${thin.map((f) => esc(nm(f))).join(', ')} — статы сглажены к средним UFC, уверенность прогноза ниже.`,
        `Thin UFC data: ${thin.map((f) => esc(nm(f))).join(', ')} — stats are smoothed towards UFC averages, so the forecast is less certain.`));
    }
    return out.map((t) => `<p class="warn">${t}</p>`).join('');
  }

  function viewVs(aId, bId, rounds) {
    const a = byId[aId] || byId['ilia-topuria'], b = byId[bId] || byId['islam-makhachev'];
    rounds = rounds === '5' ? 5 : 3;
    const same = a.id === b.id;
    const res = same ? null : engine.predict(a, b, { rounds });
    const matchup = MATCHUPS.find((m) => (m.a === a.id && m.b === b.id) || (m.a === b.id && m.b === a.id));
    const mt = matchup && UFC.matchupText(matchup);
    const posts = postsFor({ pair: [a.id, b.id], matchup: matchup && matchup.id, limit: 4 });

    app.innerHTML = `
      <section class="vs-top">
        <form class="vs-pick" id="vsform">
          ${slot('a', a)}
          <button type="button" class="swap" id="swap" aria-label="${tr('Поменять углы', 'Swap corners')}">⇄</button>
          ${slot('b', b)}
          ${roundsSeg(rounds)}
        </form>
        ${same ? `<div class="empty"><b>${tr('Выберите двух разных бойцов.', 'Pick two different fighters.')}</b></div>` : ''}
      </section>
      ${same ? '' : `
      <section class="tale">
        <a class="tale-f tale-a" href="#/fighter/${a.id}">${avatar(a, 'a', 'lg')}<div><div class="fcard-meta">${rankBadge(a)}<span>${a.div}</span></div><h2>${esc(nm(a))}</h2><p>${rec(a)} · ${a.stance}${reachTxt(a)}</p><div class="fcard-styles">${styleBadges(a, 2)}</div></div></a>
        <div class="tale-mid"><span class="vs">VS</span><small>${mt ? esc(mt.label) : a.div === b.div ? divName(a.div) : tr('Межвесовой', 'Catchweight')}</small></div>
        <a class="tale-f tale-b" href="#/fighter/${b.id}">${avatar(b, 'b', 'lg')}<div><div class="fcard-meta">${rankBadge(b)}<span>${b.div}</span></div><h2>${esc(nm(b))}</h2><p>${rec(b)} · ${b.stance}${reachTxt(b)}</p><div class="fcard-styles">${styleBadges(b, 2)}</div></div></a>
      </section>
      ${vsWarnings(a, b)}

      <section class="verdict">
        ${probBar(res, true)}
        <div class="verdict-grid">${keyFactorBlock(res)}${methodBlock(res)}</div>
      </section>

      ${mt ? `<section class="panel angle"><h2 class="panel-title">${tr('Взгляд аналитика', 'Analyst\'s angle')}</h2><p class="angle-lead">${esc(mt.angle)}</p><ul>${mt.keys.map((k) => `<li>${esc(k)}</li>`).join('')}</ul></section>` : ''}

      <div class="vs-grid">
        <section class="panel">
          <h2 class="panel-title">${tr('Радар', 'Radar')} <span class="legend"><i class="lg-a"></i>${esc(surname(a))}<i class="lg-b"></i>${esc(surname(b))}</span></h2>
          ${radar(res)}
          <p class="muted small">${tr('Подсвечены оси с разницей от 8 пунктов. Шкала 40–100.', 'Axes with a gap of 8+ points are highlighted. Scale 40–100.')}</p>
        </section>
        <section class="panel">
          <h2 class="panel-title">${tr('Статистические перевесы', 'Statistical edges')}</h2>
          ${statEdges(res)}
        </section>
      </div>

      <div class="vs-grid">
        <section class="panel"><h2 class="panel-title">${tr('Симуляция записок судей', 'Simulated scorecards')}</h2>${UFC.vis.scorecards({ a, b, data: UFC.vis.cardsFromSim(res, rounds, a.id + ':' + b.id + ':' + rounds), seed: a.id + b.id + rounds })}</section>
        <section class="panel"><h2 class="panel-title">${tr('Карта попаданий — проекция', 'Strike target map — projection')}</h2>${strikeMapFor({ rounds }, a, b, null)}</section>
      </div>

      <section class="panel">
        <h2 class="panel-title">${tr('Как сложились проценты', 'How the percentages add up')}</h2>
        <p class="muted small">${tr('Вклад каждого фактора — на сколько п.п. он сдвигает вероятность. Базовая точка — 50/50.', 'Each factor\'s contribution — how many points it moves the probability. Baseline is 50/50.')}</p>
        ${factorList(res)}
      </section>

      <section class="panel">
        <h2 class="panel-title">${tr('Скаутский разбор', 'Scouting breakdown')}</h2>
        ${scoutingBlock(res)}
      </section>

      <section class="panel panel-buzz">
        <h2 class="panel-title">Octagon Buzz</h2>
        ${posts.length ? `<div class="feed feed-2">${posts.map((p) => postCard(p)).join('')}</div>` : `<p class="muted">${tr('Вокруг этого матчапа пока тихо.', 'Quiet around this matchup so far.')}</p>`}
      </section>`}`;

    const form = document.getElementById('vsform');
    form.addEventListener('change', (e) => { if (e.target.name === 'r') go(a.id, b.id, e.target.value); });
    form.addEventListener('click', (e) => {
      const s = e.target.closest('[data-slot]'); if (!s) return;
      const corner = s.dataset.slot;
      openPicker({
        corner, current: corner === 'a' ? a.id : b.id, exclude: corner === 'a' ? b.id : a.id,
        onPick: (id) => (corner === 'a' ? go(id, b.id, rounds) : go(a.id, id, rounds))
      });
    });
    document.getElementById('swap').addEventListener('click', () => go(b.id, a.id, rounds));
  }

  function go(a, b, r) {
    keepScroll = true;
    location.hash = vsHref(a, b, r);
  }

  /* ================= РОУТЕР ================= */
  let keepScroll = false;
  function currentRoute() {
    const [page, ...args] = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    const known = ['roster', 'fighter', 'vs', 'events', 'event', 'fight', 'rankings'];
    return { page: known.includes(page) ? page : 'home', args };
  }

  const NAV_OF = { fighter: 'roster', event: 'events', fight: 'events' };

  function route() {
    const { page, args } = currentRoute();
    closePicker();
    renderChrome(NAV_OF[page] || page);
    if (page === 'roster') viewRoster();
    else if (page === 'rankings') viewRankings(args[0]);
    else if (page === 'events') viewEvents();
    else if (page === 'event') viewEvent(args[0]);
    else if (page === 'fight') viewFight(args[0], args[1]);
    else if (page === 'fighter') viewFighter(args[0]);
    else if (page === 'vs') viewVs(args[0], args[1], args[2]);
    else viewHome();
    renderTray();
    if (!keepScroll) (UFC.scrollTop ? UFC.scrollTop() : window.scrollTo(0, 0));
    keepScroll = false;
  }

  /* Переключатель языка: перерисовываем текущую страницу, не сбрасывая скролл */
  document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => UFC.setLang(b.dataset.lang)));
  UFC.onLang(() => { keepScroll = true; route(); });

  UFC.vis.init({ esc, tr, L, byId, surname, avatar });
  UFC.vis.watch();
  UFC.community.init({ esc, tr, L, byId, surname });
  UFC.sync.init({ esc, tr, L, onUpdate: () => { keepScroll = true; route(); } });
  window.addEventListener('hashchange', route);
  route();
}).catch(function (err) {
  console.error(err);
  const app = document.getElementById('app');
  if (app) app.innerHTML = `<div class="empty"><b>${UFC.tr('Не удалось загрузить данные о боях.', 'Could not load the fight data.')}</b> ${UFC.tr('Обновите страницу.', 'Please reload the page.')}</div>`;
});
