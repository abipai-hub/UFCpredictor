/* =====================================================================
   UFC Predictor — раздел RAF (Real American Freestyle, вольная борьба)
   ---------------------------------------------------------------------
   #/raf                   главная RAF: ближайший турнир, матчапы, чемпионы, итоги
   #/raf/events            все турниры
   #/raf/event/<id>        кард турнира
   #/raf/bout/<id>/<n>     схватка: расклад по фактам, история, голосование
   #/raf/champions         чемпионы
   #/raf/wrestlers         борцы
   #/raf/wrestler/<id>     профиль борца
   Данные — src/data/raf.json: официальный сайт RAF, сверенный с Википедией.
   Победитель есть у каждой прошедшей схватки (оба источника совпали);
   счёт, способ и период — только там, где источники совпали.
   Прогнозов модели здесь нет: модель сайта построена на статистике UFC.
   Русские имена — из нашего ростера UFC и русской Википедии; без
   устоявшегося русского написания имя остаётся латиницей.
   ===================================================================== */
(function () {
  const R = UFC.raf = {};
  let C = null, D = null, loading = null;
  R.init = (ctx) => { C = ctx; };

  const nn = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/\b(jr|sr)\b/g, '').replace(/[^a-z]/g, '');
  const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

  /* ---------------- справочники ---------------- */
  const DIV = {
    HW: ['Тяжёлый вес', 'Heavyweight'], LHW: ['Полутяжёлый вес', 'Light Heavyweight'], CRW: ['Крейсерский вес', 'Cruiserweight'],
    MW: ['Средний вес', 'Middleweight'], WW: ['Полусредний вес', 'Welterweight'], LW: ['Лёгкий вес', 'Lightweight'],
    FW: ['Полулёгкий вес', 'Featherweight'], BW: ['Легчайший вес', 'Bantamweight'], FLW: ['Наилегчайший вес', 'Flyweight'],
    SW: ['Минимальный вес', 'Strawweight'], CATCH: ['Промежуточный вес', 'Catchweight'], OPEN: ['Абсолютная категория', 'Openweight']
  };
  const DIV_ORDER = ['HW', 'LHW', 'CRW', 'MW', 'WW', 'LW', 'FW', 'BW', 'FLW', 'SW', 'CATCH', 'OPEN'];
  // женская категория — W + код (WBW, WSW, WWW…); WW и WWX — мужской полусредний вес
  const WOMEN = /^W(?!WX?$)/;
  const METHOD = { dec: ['по очкам', 'decision'], tf: ['тех. превосходство', 'technical fall'], fall: ['туше', 'fall'], inj: ['травма соперника', 'injury default'] };
  const CITY = {
    'Cleveland, Ohio': 'Кливленд, Огайо', 'State College, Pennsylvania': 'Стейт-Колледж, Пенсильвания', 'Chicago, Illinois': 'Чикаго, Иллинойс',
    'Fishers, Indiana': 'Фишерс, Индиана', 'Miami, Florida': 'Майами, Флорида', 'Tempe, Arizona': 'Темпе, Аризона', 'Tampa, Florida': 'Тампа, Флорида',
    'Philadelphia, Pennsylvania': 'Филадельфия, Пенсильвания', 'Dallas, Texas': 'Даллас, Техас', 'St. Louis, Missouri': 'Сент-Луис, Миссури',
    'Tbilisi, Georgia': 'Тбилиси, Грузия', 'Milwaukee, Wisconsin': 'Милуоки, Висконсин', 'Moscow, Russia': 'Москва, Россия',
    'Las Vegas, Nevada': 'Лас-Вегас, Невада', 'Abu Dhabi, United Arab Emirates': 'Абу-Даби, ОАЭ', 'Uniondale, New York': 'Юниондейл, Нью-Йорк',
    'Charlotte, North Carolina': 'Шарлотт, Северная Каролина', 'Fresno, California': 'Фресно, Калифорния', 'New York, New York': 'Нью-Йорк'
  };

  /* ---------------- загрузка и подготовка ---------------- */
  R.load = () => loading || (loading = fetch('src/data/raf.json', { cache: 'no-cache' })
    .then((r) => { if (!r.ok) throw new Error('raf.json ' + r.status); return r.json(); })
    .then((d) => (D = prep(d))));
  R.ready = () => !!D;

  function prep(d) {
    const ufcBy = new Map(UFC.FIGHTERS.map((f) => [nn(f.name), f]));
    const W = d.wrestlers, today = todayISO();
    Object.entries(W).forEach(([id, w]) => { w.id = id; w.bouts = []; w.titles = []; w.ufc = ufcBy.get(nn(w.name)) || null; });
    d.events.forEach((e) => {
      e.past = !!e.date && e.date < today;
      e.pending = e.past && e.bouts.some((b) => !b.res);
      e.bouts.forEach((b, i) => { b.n = i + 1; b.ev = e; [b.a, b.b].forEach((id) => W[id] && W[id].bouts.push(b)); });
    });
    const evDate = (b) => b.ev.date || '9999';
    Object.values(W).forEach((w) => {
      w.bouts.sort((x, y) => evDate(y).localeCompare(evDate(x)));
      const real = w.bouts.find((b) => b.div && !/CATCH|OPEN/.test(b.div)) || w.bouts[0];
      w.div = real && real.div ? real.div : null;
    });
    d.champions.forEach((c) => W[c.id] && W[c.id].titles.push(c));
    d.past = d.events.filter((e) => e.past).sort((x, y) => y.date.localeCompare(x.date));
    d.upcoming = d.events.filter((e) => !e.past).sort((x, y) => (x.date || '9999').localeCompare(y.date || '9999'));
    d.results = d.events.reduce((s, e) => s + e.bouts.filter((b) => b.res).length, 0);
    return d;
  }

  /* ---------------- отображение ---------------- */
  const tr = (...a) => C.tr(...a), esc = (s) => C.esc(s);
  const ru = () => UFC.getLang() !== 'en';
  const Wr = (id) => D.wrestlers[id];
  // объект для склонения и инициалов (UFC.surnameOf): у бойцов UFC — их имя из ростера
  const shim = (w) => (w.ufc ? w.ufc : { id: w.id, name: w.name, ru: w.ru, div: w.w ? 'WBW' : 'LW' });
  const nm = (w) => UFC.nameOf(shim(w));
  const sur = (w, cs) => UFC.surnameOf(shim(w), cs);
  const gv = (w, m, f) => (w.w ? f : m);                      // глагол по роду: победил / победила
  const rec = (w) => `${w.rec[0]}-${w.rec[1]}`;
  const cc = (w) => (w.cc ? `<span class="cc">${esc(w.cc)}</span>` : '');
  const nickTxt = (w) => (w.nick ? `«${esc(w.nick)}»` : '');
  const boutHref = (b) => `#/raf/bout/${b.ev.id}/${b.n}`;
  const wHref = (w) => `#/raf/wrestler/${w.id}`;
  const keyOf = (b) => `raf:${b.ev.id}:${b.a}:${b.b}`;

  function divName(id) {
    if (!id) return '';
    let k = id; const women = WOMEN.test(k); if (women) k = k.slice(1);
    const x = k.length > 1 && k.endsWith('X'); if (x) k = k.slice(0, -1);
    const [r, e] = DIV[k] || [k, k];
    return tr((women ? 'Женский ' + r.charAt(0).toLowerCase() + r.slice(1) : r) + (x ? ', кроссовер' : ''),
      (women ? "Women's " : '') + e + (x ? ' Crossover' : ''));
  }
  const divShort = (id) => divName(id).replace(/ вес(?=,|$)/, '');
  const methodTxt = (m) => (METHOD[m] ? tr(...METHOD[m]) : '');
  const scoreTxt = (s) => (s ? `${s[0]}–${s[1]}` : '');
  const periodTxt = (p) => (p ? tr(`${p}-й период`, `P${p}`) : '');
  const place = (e) => { const loc = (e.loc || '').replace(/, U\.S\.$/, ''); return ru() ? (CITY[loc] || loc) : loc.replace(/^New York, New York$/, 'New York'); };
  const fmtDate = (e, opts) => (e.date ? new Date(e.date + 'T12:00:00').toLocaleDateString(ru() ? 'ru-RU' : 'en-GB', opts || { day: 'numeric', month: 'short', year: 'numeric' })
    : e.season ? C.L(e.season) : 'TBA');
  const mainBout = (e) => e.bouts.find((b) => b.slot === 'main') || e.bouts[0];
  function evTitle(e) {
    const b = mainBout(e);
    return b ? `${e.name} · ${sur(Wr(b.a))} vs ${sur(Wr(b.b))}` : e.name;
  }
  const nBouts = (n) => tr(`${n} ${UFC.ruPlural(n, ['схватка', 'схватки', 'схваток'])}`, `${n} ${n === 1 ? 'bout' : 'bouts'}`);
  const slotLabel = (b) => (b.slot === 'main' ? 'Main event' : b.slot === 'co' ? 'Co-main' : esc(divShort(b.div)));

  function ava(w, corner, size) {
    if (w.ufc && C.avatar) return C.avatar(w.ufc, corner, size).replace(/<i>[^<]*<\/i>/, '');
    return `<span class="ava ava-${corner || 'n'} ${size ? 'ava-' + size : ''}" aria-hidden="true"><b>${esc(UFC.initialsOf(shim(w)))}</b></span>`;
  }

  // итог схватки: только сверенные части
  function resultBits(b) {
    const r = b.res; if (!r) return '';
    const bits = [methodTxt(r.m), scoreTxt(r.s), r.m && r.m !== 'dec' ? periodTxt(r.p) : ''].filter(Boolean);
    return bits.join(' · ');
  }
  const winnerOf = (b) => (b.res ? Wr(b.res.w === 'a' ? b.a : b.b) : null);
  const loserOf = (b) => (b.res ? Wr(b.res.w === 'a' ? b.b : b.a) : null);
  function resultLine(b) {
    const w = winnerOf(b); if (!w) return tr('Итог ещё не внесён', 'Result not in yet');
    const bits = resultBits(b);
    return `<span class="res res-w">W</span> <b>${esc(sur(w))}</b>${bits ? ' · ' + esc(bits) : ''}`;
  }
  const evBadge = (e) => (e.past
    ? (e.pending ? `<span class="ev-badge ev-pending">${tr('Итоги ожидаются', 'Results pending')}</span>` : `<span class="ev-badge ev-past">${tr('Завершён', 'Completed')}</span>`)
    : `<span class="ev-badge ev-up">${tr('Скоро', 'Upcoming')}</span>`);

  /* ---------------- факты для матчапа (только из сверенных данных) ---------------- */
  const verified = (w) => w.bouts.filter((b) => b.res);
  function streak(w) {
    let n = 0; const list = verified(w);
    for (const b of list) { if (winnerOf(b) === w) n++; else break; }
    return n;
  }
  function facts(b, max) {
    const A = Wr(b.a), B = Wr(b.b), out = [];
    if (b.title) out.push(tr('Бой за пояс RAF', 'RAF title on the line'));
    [A, B].forEach((w) => w.titles.forEach((t) => out.push(tr(`${sur(w)} — ${gv(w, 'чемпион', 'чемпионка')} RAF: ${divName(t.div).toLowerCase()}`, `${sur(w)} holds the RAF ${divName(t.div)} title`))));
    const meet = verified(A).filter((x) => x !== b && (x.a === B.id || x.b === B.id));
    meet.forEach((x) => { const w = winnerOf(x); const s = x.res.s ? ` ${scoreTxt(x.res.s)}` : '';
      out.push(tr(`Реванш: на ${x.ev.name} ${gv(w, 'победил', 'победила')} ${sur(w)}${s}`, `Rematch: ${sur(w)} won at ${x.ev.name}${s}`)); });
    [A, B].forEach((w) => {
      const [wn, ls] = w.rec, st = streak(w);
      if (!wn && !ls) out.push(tr(`${sur(w)}: дебют в RAF`, `${sur(w)}: RAF debut`));
      else if (!ls) out.push(tr(`${sur(w)} без поражений в RAF: ${wn}-0`, `${sur(w)} is unbeaten in RAF: ${wn}-0`));
      else if (st >= 3) out.push(tr(`${sur(w)}: ${st} ${UFC.ruPlural(st, ['победа', 'победы', 'побед'])} подряд`, `${sur(w)}: ${st} straight wins`));
    });
    [A, B].forEach((w) => { if (w.ufc) out.push(tr(`${sur(w)} — ${gv(w, 'боец', 'боец')} UFC`, `${sur(w)} fights in the UFC`)); });
    return max ? out.slice(0, max) : out;
  }
  function form(w, n) {
    const list = verified(w).slice(0, n || 5);
    if (!list.length) return `<span class="muted">${tr('нет схваток', 'no bouts')}</span>`;
    return `<span class="rform">${list.map((x) => { const won = winnerOf(x) === w; const opp = Wr(x.a === w.id ? x.b : x.a);
      return `<i class="${won ? 'rf-w' : 'rf-l'}" title="${esc(`${x.ev.name}: ${won ? 'W' : 'L'} — ${nm(opp)}`)}">${won ? 'W' : 'L'}</i>`; }).join('')}</span>`;
  }

  /* ---------------- компоненты ---------------- */
  const pollFor = (b, compact) => UFC.community.poll(keyOf(b), (() => { const a = shim(Wr(b.a)), z = shim(Wr(b.b)); return { a, b: z, fav: a, winA: 50, winB: 50 }; })(), { compact, plain: true });

  function headlineBout(b) {
    const A = Wr(b.a), B = Wr(b.b);
    const fs = facts(b, 3);
    return `<article class="hl hl-${b.slot === 'main' ? 'main' : 'co'}">
      <header class="hl-head"><span class="slot-tag slot-${b.slot === 'main' ? 'main' : 'co'}">${slotLabel(b)}</span>${b.title ? '<span class="belt">Title</span>' : ''}<span class="rounds">${esc(divShort(b.div))}</span></header>
      <a class="hl-fighters" href="${boutHref(b)}">
        <div class="hlf hlf-a">${ava(A, 'a')}<div><span class="hlf-meta">${rec(A)} ${cc(A)}</span><b>${esc(nm(A))}</b><small>${A.titles.length ? tr(gv(A, 'Чемпион RAF', 'Чемпионка RAF'), 'RAF champion') : nickTxt(A)}</small></div></div>
        <span class="vs">VS</span>
        <div class="hlf hlf-b"><div><span class="hlf-meta">${cc(B)} ${rec(B)}</span><b>${esc(nm(B))}</b><small>${B.titles.length ? tr(gv(B, 'Чемпион RAF', 'Чемпионка RAF'), 'RAF champion') : nickTxt(B)}</small></div>${ava(B, 'b')}</div>
      </a>
      ${fs.length ? `<div class="hl-verdict"><ul class="rfacts">${fs.map((f) => `<li>${esc(f)}</li>`).join('')}</ul></div>` : ''}
      ${pollFor(b, b.slot !== 'main')}
      <a class="hl-more" href="${boutHref(b)}">${tr('Расклад и история', 'Tale of the tape')} →</a>
    </article>`;
  }

  function boutCard(b) {
    const A = Wr(b.a), B = Wr(b.b), f1 = facts(b, 1)[0];
    return `<article class="fc">
      <header class="fc-head"><span class="slot-tag">${esc(divShort(b.div))}</span>${b.title ? '<span class="belt">Title</span>' : ''}</header>
      <a class="fc-fighters" href="${boutHref(b)}">
        <span class="fc-f fc-a">${ava(A, 'a', 'sm')}<span><b>${esc(nm(A))}</b><small>${rec(A)} ${cc(A)}</small></span></span>
        <span class="fc-p"><span class="vs">VS</span></span>
        <span class="fc-f fc-b"><span><b>${esc(nm(B))}</b><small>${cc(B)} ${rec(B)}</small></span>${ava(B, 'b', 'sm')}</span>
      </a>
      ${f1 ? `<p class="fc-key">${esc(f1)}</p>` : ''}
      <a class="fc-more" href="${boutHref(b)}">${tr('Расклад и голосование', 'Tale of the tape & poll')} →</a>
    </article>`;
  }

  function resultCard(b) {
    const A = Wr(b.a), B = Wr(b.b), w = winnerOf(b);
    const cls = (x) => (w ? (w === x ? 'won' : 'lost') : '');
    return `<a class="rcard ${b.slot === 'main' || b.slot === 'co' ? 'rcard-big' : ''}" href="${boutHref(b)}">
      <header><span class="slot-tag slot-${b.slot || 'card'}">${slotLabel(b)}</span>${b.title ? '<span class="belt">Title</span>' : ''}</header>
      <div class="rcard-f">
        <span class="${cls(A)}">${ava(A, 'a', 'sm')}<b>${esc(nm(A))}</b></span>
        <span class="${cls(B)}">${ava(B, 'b', 'sm')}<b>${esc(nm(B))}</b></span>
      </div>
      <p class="rcard-res">${resultLine(b)}</p>
    </a>`;
  }

  function resultRow(b) {
    const w = winnerOf(b), l = loserOf(b);
    if (!w) return '';
    return `<a class="frow frow-done" href="${boutHref(b)}">
      <span class="frow-slot">${slotLabel(b)}</span>
      <span class="frow-f frow-a won">${esc(nm(w))}</span>
      <span class="frow-mid">def.</span>
      <span class="frow-f frow-b lost">${esc(nm(l))}</span>
      <span class="frow-info">${esc(resultBits(b) || tr('победа', 'win'))}${b.title ? ' · ' + tr('пояс', 'title') : ''}</span>
    </a>`;
  }

  const srcLinks = (e) => {
    const s = e.src || {};
    const items = [s.off && `<a href="${esc(s.off)}" target="_blank" rel="noopener">realamericanfreestyle.com</a>`,
      s.wiki && `<a href="${esc(s.wiki)}" target="_blank" rel="noopener">Wikipedia</a>`,
      s.news && `<a href="${esc(s.news)}" target="_blank" rel="noopener">Fightful</a>`].filter(Boolean);
    return items.length ? `<p class="ev-note">${tr('Источники', 'Sources')}: ${items.join(' · ')}</p>` : '';
  };

  function eventBlock(e, compact) {
    const head = `<header class="event-head">
        <div><h2><a href="#/raf/event/${e.id}">${esc(evTitle(e))}</a></h2><p>${fmtDate(e)} · ${esc(e.venue)}${place(e) ? ', ' + esc(place(e)) : ''}</p>${compact ? '' : srcLinks(e)}</div>
        ${evBadge(e)}
      </header>`;
    if (!e.bouts.length) return `<section class="event">${head}<p class="muted">${tr('RAF ещё не объявил схватки этого турнира.', 'RAF has not announced the bouts for this event yet.')}</p></section>`;
    if (e.past) {
      return `<section class="event">${head}
        <section class="cardsec cs-main"><h3 class="cs-head"><span class="cs-label">${tr('Итоги', 'Results')}</span><small>${nBouts(e.bouts.length)}</small></h3>
        <div class="rgrid">${e.bouts.map(resultCard).join('')}</div></section></section>`;
    }
    const top = e.bouts.filter((b) => b.slot === 'main' || b.slot === 'co'), rest = e.bouts.filter((b) => !top.includes(b));
    return `<section class="event">${head}
      <section class="cardsec cs-main">
        <h3 class="cs-head"><span class="cs-label">${tr('Кард', 'Card')}</span><small>${nBouts(e.bouts.length)}</small></h3>
        ${top.length ? `<div class="hl-grid">${top.map(headlineBout).join('')}</div>` : ''}
        ${rest.length ? `<div class="fc-grid">${rest.map(boutCard).join('')}</div>` : ''}
      </section></section>`;
  }

  function pastCard(e) {
    const top = e.bouts.filter((b) => b.res && (b.slot || b.title)).slice(0, 4);
    const list = top.length ? top : e.bouts.filter((b) => b.res).slice(0, 3);
    const more = e.bouts.length - list.length;
    return `<article class="pcard">
      <header class="pcard-head"><a href="#/raf/event/${e.id}"><b>${esc(evTitle(e))}</b></a><span>${fmtDate(e)}</span>${evBadge(e)}</header>
      ${list.map(resultRow).join('')}
      ${more > 0 ? `<a class="pcard-more" href="#/raf/event/${e.id}">+ ${nBouts(more)} →</a>` : ''}
    </article>`;
  }

  function champChip(c, full) {
    const w = Wr(c.id);
    const since = c.since ? tr(`с ${fmtDate({ date: c.since }, { day: 'numeric', month: 'short', year: 'numeric' })}`, `since ${fmtDate({ date: c.since })}`) : '';
    const def = c.def != null ? tr(`защит: ${c.def}`, `defences: ${c.def}`) : '';
    return `<a class="champ" href="${wHref(w)}">${ava(w, 'n', 'sm')}<span><b>${esc(sur(w))}</b><small>${esc(divShort(c.div))}</small>${full ? `<small>${[since, def].filter(Boolean).join(' · ') || tr('дата и защиты — источники расходятся', 'reign details disputed')}</small>` : ''}</span></a>`;
  }

  // главные матчапы: главные и титульные схватки, реванши и бои чемпионов
  function featured(limit) {
    const pool = [];
    D.upcoming.forEach((e) => e.bouts.forEach((b) => {
      const A = Wr(b.a), B = Wr(b.b);
      const rematch = verified(A).some((x) => x.a === B.id || x.b === B.id);
      const score = (b.slot === 'main' ? 6 : b.slot === 'co' ? 5 : 0) + (b.title ? 4 : 0) + (rematch ? 3 : 0)
        + (A.titles.length + B.titles.length) * 2 + (A.rec[1] === 0 && A.rec[0] ? 1 : 0) + (B.rec[1] === 0 && B.rec[0] ? 1 : 0);
      if (score >= 3) pool.push({ b, score, rematch });
    }));
    return pool.sort((x, y) => y.score - x.score || (x.b.ev.date || '').localeCompare(y.b.ev.date || '')).slice(0, limit || 6);
  }
  function matchupCard({ b, rematch }) {
    const A = Wr(b.a), B = Wr(b.b);
    const kind = b.title ? ['title', tr('Титул', 'Title')] : rematch ? ['dream', tr('Реванш', 'Rematch')] : b.slot === 'main' ? ['title', 'Main event'] : ['contender', b.slot === 'co' ? 'Co-main' : tr('Матчап', 'Matchup')];
    const fs = facts(b, 2);
    return `<article class="mcard mcard-${kind[0]}">
      <a class="mcard-link" href="${boutHref(b)}" aria-label="${esc(nm(A))} vs ${esc(nm(B))}"></a>
      <header class="mcard-head"><span class="kind">${kind[1]}</span><span>${esc(b.ev.name)} · ${fmtDate(b.ev, { day: 'numeric', month: 'short' })}</span><span class="rounds">${esc(divShort(b.div))}</span></header>
      <div class="mcard-fighters">
        <div class="mf mf-a">${ava(A, 'a')}<div><b>${esc(sur(A))}</b><small>${rec(A)} ${cc(A)}</small></div></div>
        <span class="vs">VS</span>
        <div class="mf mf-b"><div><b>${esc(sur(B))}</b><small>${cc(B)} ${rec(B)}</small></div>${ava(B, 'b')}</div>
      </div>
      ${fs.length ? `<p class="mcard-angle">${fs.map(esc).join('. ')}.</p>` : ''}
    </article>`;
  }

  const back = (href, label) => `<a class="back" href="${href}">← ${label}</a>`;
  const notFound = (what) => `<div class="empty"><b>${what}</b> <a href="#/raf">${tr('На главную RAF', 'RAF home')} →</a></div>`;
  const aboutNote = () => `<p class="raf-note">${tr('Прогнозов модели в разделе RAF нет: модель сайта построена на статистике UFC. Здесь только сверенные факты и ваш голос.',
    'There are no model forecasts in the RAF section: the site model is built on UFC stats. Here you get cross-checked facts and your own vote.')}</p>`;

  /* ================= VIEW: главная RAF ================= */
  function viewHome(app) {
    const [next, ...more] = D.upcoming;
    const groups = champGroups();
    app.innerHTML = `
      <section class="hero hero-compact raf-hero">
        <div class="hero-copy">
          <p class="eyebrow">Real American Freestyle · ${tr('вольная борьба', 'freestyle wrestling')}</p>
          <h1>${tr('Борьба без клетки: <em>RAF</em>.', 'Wrestling, no cage: <em>RAF</em>.')}</h1>
          <p class="lead">${tr('Профессиональная лига вольной борьбы: олимпийские чемпионы, звёзды NCAA и бойцы UFC. Карды, чемпионы и итоги — с официального сайта RAF, сверенные с Википедией.',
            'A professional freestyle wrestling league: Olympic champions, NCAA stars and UFC fighters. Cards, champions and results come from the official RAF site, cross-checked against Wikipedia.')}</p>
          <ul class="hero-nums">
            <li><b>${D.past.length}</b><span>${tr(UFC.ruPlural(D.past.length, ['турнир', 'турнира', 'турниров']), 'events')}</span></li>
            <li><b>${D.results}</b><span>${tr(UFC.ruPlural(D.results, ['итог сверен', 'итога сверены', 'итогов сверены']), 'verified results')}</span></li>
            <li><b>${Object.keys(D.wrestlers).length}</b><span>${tr('борцов', 'wrestlers')}</span></li>
            <li><b>${D.champions.length}</b><span>${tr(UFC.ruPlural(D.champions.length, ['пояс', 'пояса', 'поясов']), 'belts')}</span></li>
          </ul>
          ${aboutNote()}
        </div>
      </section>

      ${next ? `<div class="home-top">
        <div class="block-head block-head-top"><h2>${tr('Ближайший турнир', 'Next event')}</h2>
          ${more.length ? `<p class="sub">${tr('Ещё', 'Also')}: ${more.map((e) => `<a href="#/raf/event/${e.id}">${esc(evTitle(e))}</a>`).join(', ')}</p>` : ''}
          <a href="#/raf/events" class="more">${tr('Все турниры', 'All events')} →</a></div>
        ${eventBlock(next)}
      </div>` : ''}

      <section class="block">
        <div class="block-head"><h2>${tr('Главные матчапы', 'Top matchups')}</h2><p class="sub">${tr('Титулы, реванши и бои чемпионов в объявленных кардах', 'Title bouts, rematches and champions on the announced cards')}</p></div>
        <div class="mgrid">${featured(6).map(matchupCard).join('') || `<div class="empty">${tr('Карды пока не объявлены.', 'No cards announced yet.')}</div>`}</div>
      </section>

      <section class="block">
        <div class="block-head"><h2>${tr('Чемпионы', 'Champions')}</h2><a href="#/raf/champions" class="more">${tr('Все пояса', 'All belts')} →</a></div>
        <div class="champs">${groups.flatMap((g) => g.list).map((c) => champChip(c)).join('')}</div>
      </section>

      <section class="block">
        <div class="block-head"><h2>${tr('Последние результаты', 'Latest results')}</h2><a href="#/raf/events" class="more">${tr('Архив', 'Archive')} →</a></div>
        <div class="pgrid">${D.past.slice(0, 3).map(pastCard).join('')}</div>
      </section>`;
  }

  /* ================= VIEW: турниры ================= */
  function viewEvents(app) {
    app.innerHTML = `
      <section class="block">
        <div class="block-head"><h2>${tr('Предстоящие турниры', 'Upcoming events')}</h2><p class="sub">${tr('Карды по официальному сайту RAF; в список попали схватки, которые подтверждает второй источник', 'Cards from the official RAF site; listed bouts are confirmed by a second source')}</p></div>
        ${D.upcoming.map((e) => eventBlock(e)).join('') || `<div class="empty">${tr('Нет объявленных турниров.', 'No announced events.')}</div>`}
      </section>
      <section class="block">
        <div class="block-head"><h2>${tr('Прошедшие турниры', 'Past events')}</h2><p class="sub">${tr(`${D.results} ${UFC.ruPlural(D.results, ['итог', 'итога', 'итогов'])} сверены по двум источникам`, `${D.results} results cross-checked against two sources`)}</p></div>
        <div class="pgrid">${D.past.map(pastCard).join('')}</div>
      </section>`;
  }

  function viewEvent(app, id) {
    const e = D.events.find((x) => x.id === id);
    if (!e) { app.innerHTML = notFound(tr('Турнир не найден.', 'Event not found.')); return; }
    app.innerHTML = back('#/raf/events', tr('Все турниры', 'All events')) + eventBlock(e);
  }

  /* ================= VIEW: схватка ================= */
  function tapeRow(label, a, b) { return `<div class="rtape-row"><span class="rtape-a">${a}</span><span class="rtape-l">${label}</span><span class="rtape-b">${b}</span></div>`; }
  function historyList(w, skip) {
    const list = verified(w).filter((x) => x !== skip);
    if (!list.length) return `<p class="muted">${tr('В RAF пока без схваток.', 'No RAF bouts yet.')}</p>`;
    return `<ul class="rhist">${list.map((x) => { const won = winnerOf(x) === w; const opp = Wr(x.a === w.id ? x.b : x.a);
      return `<li><a href="${boutHref(x)}"><i class="${won ? 'rf-w' : 'rf-l'}">${won ? 'W' : 'L'}</i><span><b>${esc(nm(opp))}</b><small>${esc(x.ev.name)} · ${fmtDate(x.ev)}${resultBits(x) ? ' · ' + esc(resultBits(x)) : ''}${x.title ? ' · ' + tr('пояс', 'title') : ''}</small></span></a></li>`; }).join('')}</ul>`;
  }
  function viewBout(app, evId, n) {
    const e = D.events.find((x) => x.id === evId), b = e && e.bouts[(+n || 0) - 1];
    if (!b) { app.innerHTML = notFound(tr('Схватка не найдена.', 'Bout not found.')); return; }
    const A = Wr(b.a), B = Wr(b.b), w = winnerOf(b);
    const titles = (x) => (x.titles.length ? x.titles.map((t) => esc(divShort(t.div))).join(', ') : '—');
    const ufcLink = (x) => (x.ufc ? `<a href="#/fighter/${x.ufc.id}">${tr('профиль UFC', 'UFC profile')} →</a>` : '—');
    const fs = facts(b);
    app.innerHTML = `${back(`#/raf/event/${e.id}`, esc(evTitle(e)))}
      <section class="event">
        <header class="event-head"><div><h2>${esc(nm(A))} vs ${esc(nm(B))}</h2><p>${esc(e.name)} · ${fmtDate(e)} · ${esc(divName(b.div))}${b.title ? ' · ' + tr('бой за пояс', 'title bout') : ''}</p>${b.src ? `<p class="ev-note">${tr('Схватки нет в Википедии; второй источник', 'Not on Wikipedia yet; second source')}: <a href="${esc(b.src)}" target="_blank" rel="noopener">${esc(b.src.replace(/^https?:\/\/(www\.)?([^/]+).*$/, '$2'))}</a></p>` : ''}</div>${evBadge(e)}</header>
        <div class="hl-fighters rbout-head">
          <a class="hlf hlf-a ${w ? (w === A ? 'won' : 'lost') : ''}" href="${wHref(A)}">${ava(A, 'a')}<div><span class="hlf-meta">${rec(A)} ${cc(A)}</span><b>${esc(nm(A))}</b><small>${nickTxt(A)}</small></div></a>
          <span class="vs">VS</span>
          <a class="hlf hlf-b ${w ? (w === B ? 'won' : 'lost') : ''}" href="${wHref(B)}"><div><span class="hlf-meta">${cc(B)} ${rec(B)}</span><b>${esc(nm(B))}</b><small>${nickTxt(B)}</small></div>${ava(B, 'b')}</a>
        </div>
        ${b.res ? `<p class="rcard-res rbout-res">${resultLine(b)}</p>` : ''}
        <div class="rtape">
          ${tapeRow(tr('Рекорд в RAF', 'RAF record'), rec(A), rec(B))}
          ${tapeRow(tr('Последние схватки', 'Recent form'), form(A), form(B))}
          ${tapeRow(tr('Пояса RAF', 'RAF belts'), titles(A), titles(B))}
          ${tapeRow(tr('Страна', 'Country'), A.cc ? esc(A.cc) : '—', B.cc ? esc(B.cc) : '—')}
          ${tapeRow('UFC', ufcLink(A), ufcLink(B))}
        </div>
        ${fs.length ? `<ul class="rfacts rbout-facts">${fs.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}
        ${b.res ? '' : pollFor(b, false)}
      </section>
      <div class="p-grid">
        <div class="panel"><h2 class="panel-title">${tr('Схватки в RAF', 'RAF bouts')}: ${esc(sur(A))}</h2>${historyList(A, b)}</div>
        <div class="panel"><h2 class="panel-title">${tr('Схватки в RAF', 'RAF bouts')}: ${esc(sur(B))}</h2>${historyList(B, b)}</div>
      </div>
      ${aboutNote()}`;
  }

  /* ================= VIEW: чемпионы ================= */
  function champGroups() {
    const ord = (c) => DIV_ORDER.indexOf(c.div.replace(WOMEN, '').replace(/X$/, ''));
    const by = (f) => D.champions.filter(f).sort((x, y) => ord(x) - ord(y));
    return [
      { key: 'm', title: tr('Мужчины', 'Men'), list: by((c) => !WOMEN.test(c.div) && !/X$/.test(c.div)) },
      { key: 'x', title: tr('Кроссовер — бойцы MMA', 'Crossover — MMA fighters'), list: by((c) => /X$/.test(c.div)) },
      { key: 'w', title: tr('Женщины', 'Women'), list: by((c) => WOMEN.test(c.div)) }
    ].filter((g) => g.list.length);
  }
  function viewChampions(app) {
    app.innerHTML = champGroups().map((g) => `
      <section class="block">
        <div class="block-head"><h2>${g.title}</h2>${g.key === 'x' ? `<p class="sub">${tr('Отдельные пояса для бойцов MMA, которые выходят в RAF', 'Separate belts for MMA fighters competing in RAF')}</p>` : ''}</div>
        <div class="champs champs-full">${g.list.map((c) => champChip(c, true)).join('')}</div>
      </section>`).join('') + `<p class="raf-note">${tr('Чемпион — победитель последнего титульного боя; список сверен с таблицей чемпионов в Википедии.', 'The champion is the winner of the latest title bout; the list is checked against the champions table on Wikipedia.')}</p>`;
  }

  /* ================= VIEW: борцы ================= */
  const rq = { q: '' };
  function viewWrestlers(app) {
    app.innerHTML = `
      <section class="block">
        <div class="block-head"><h2>${tr('Борцы RAF', 'RAF wrestlers')}</h2><p class="sub">${tr('Рекорды — по сверенным итогам схваток', 'Records come from cross-checked results')}</p>
          <label class="search raf-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
            <input id="raf-q" type="search" autocomplete="off" value="${esc(rq.q)}" placeholder="${tr('Имя или прозвище…', 'Name or nickname…')}"></label></div>
        <div id="raf-list"></div>
      </section>`;
    const list = document.getElementById('raf-list');
    const draw = () => {
      const q = rq.q.trim().toLowerCase();
      const all = Object.values(D.wrestlers).filter((w) => !q || [w.name, w.ru, w.nick, w.ufc && w.ufc.ru].join(' ').toLowerCase().includes(q));
      const key = (w) => (w.div || 'CATCH').replace(WOMEN, '').replace(/X$/, '');
      const groups = [];
      [false, true].forEach((women) => DIV_ORDER.forEach((k) => {
        const ws = all.filter((w) => !!w.w === women && key(w) === k).sort((x, y) => (y.titles.length - x.titles.length) || (y.rec[0] - x.rec[0]) || (x.rec[1] - y.rec[1]) || nm(x).localeCompare(nm(y)));
        if (ws.length) groups.push({ title: divName((women ? 'W' : '') + k), ws });
      }));
      list.innerHTML = groups.map((g) => `<h3 class="raf-div">${esc(g.title)} <small>${g.ws.length}</small></h3>
        <div class="champs raf-roster">${g.ws.map((w) => `<a class="champ" href="${wHref(w)}">${ava(w, 'n', 'sm')}<span><b>${esc(nm(w))}</b><small>${rec(w)}${w.cc ? ' · ' + esc(w.cc) : ''}${w.titles.length ? ' · ' + tr(gv(w, 'чемпион', 'чемпионка'), 'champion') : ''}</small></span></a>`).join('')}</div>`).join('')
        || `<div class="empty">${tr('Никого не нашли.', 'No one found.')}</div>`;
    };
    draw();
    document.getElementById('raf-q').addEventListener('input', (ev) => { rq.q = ev.target.value; draw(); });
  }

  function viewWrestler(app, id) {
    const w = Wr(id);
    if (!w) { app.innerHTML = notFound(tr('Борец не найден.', 'Wrestler not found.')); return; }
    const next = w.bouts.find((b) => !b.res && !b.ev.past);
    const finishes = verified(w).filter((b) => winnerOf(b) === w && b.res.m && b.res.m !== 'dec').length;
    app.innerHTML = `${back('#/raf/wrestlers', tr('Борцы', 'Wrestlers'))}
      <section class="profile">
        <header class="p-head">
          ${ava(w, 'n', 'xl')}
          <div class="p-id">
            <div class="fcard-meta">${w.titles.map(() => '<span class="rank rank-c">Champ</span>').join('')}<span>${esc(divName(w.div))}</span>${cc(w)}</div>
            <h1>${esc(nm(w))}</h1>
            <p class="nick">${nickTxt(w)}</p>
            ${w.ufc ? `<p><a class="btn" href="#/fighter/${w.ufc.id}">${tr('Профиль UFC и прогнозы', 'UFC profile & forecasts')} →</a></p>` : ''}
          </div>
          <dl class="p-phys raf-phys">
            <div><dt>${tr('Рекорд RAF', 'RAF record')}</dt><dd>${rec(w)}</dd></div>
            <div><dt>${tr('Досрочно', 'Finishes')}</dt><dd>${finishes}</dd></div>
            <div><dt>${tr('Пояса', 'Belts')}</dt><dd>${w.titles.length}</dd></div>
          </dl>
        </header>
        <div class="p-grid">
          <div class="panel">
            <h2 class="panel-title">${tr('Схватки в RAF', 'RAF bouts')}</h2>
            ${historyList(w)}
            ${finishes ? `<p class="muted small">${tr('«Досрочно» — тех. превосходство, туше и травма соперника там, где способ совпал в обоих источниках.', '“Finishes” counts technical falls, falls and injury defaults where both sources agree on the method.')}</p>` : ''}
          </div>
          <div class="panel">
            <h2 class="panel-title">${tr('Ближайшая схватка', 'Next bout')}</h2>
            ${next ? `${boutCard(next)}<p class="muted small">${esc(evTitle(next.ev))} · ${fmtDate(next.ev)}</p>` : `<p class="muted">${tr('Пока не объявлена.', 'Not announced yet.')}</p>`}
            ${w.titles.length ? `<h2 class="panel-title mt">${tr('Пояса', 'Belts')}</h2><div class="champs champs-full">${w.titles.map((c) => champChip(c, true)).join('')}</div>` : ''}
          </div>
        </div>
      </section>`;
  }

  /* ================= роутер раздела ================= */
  R.view = (args) => {
    const app = C.app;
    const [page, ...rest] = args;
    const draw = () => {
      if (page === 'events') viewEvents(app);
      else if (page === 'event') viewEvent(app, rest[0]);
      else if (page === 'bout') viewBout(app, rest[0], rest[1]);
      else if (page === 'champions') viewChampions(app);
      else if (page === 'wrestlers') viewWrestlers(app);
      else if (page === 'wrestler') viewWrestler(app, rest[0]);
      else viewHome(app);
    };
    if (D) { draw(); return; }
    app.innerHTML = `<div class="empty">${tr('Загружаем данные RAF…', 'Loading RAF data…')}</div>`;
    R.load().then(() => { if (location.hash.startsWith('#/raf')) { draw(); if (C.onReady) C.onReady(); } })
      .catch((err) => { console.error(err); app.innerHTML = `<div class="empty"><b>${tr('Не удалось загрузить данные RAF.', 'Could not load the RAF data.')}</b> ${tr('Обновите страницу.', 'Please reload the page.')}</div>`; });
  };

  R.nav = (page) => [
    ['home', '#/raf', tr('Главная', 'Home')],
    ['events', '#/raf/events', tr('Турниры', 'Events')],
    ['champions', '#/raf/champions', tr('Чемпионы', 'Champions')],
    ['wrestlers', '#/raf/wrestlers', tr('Борцы', 'Wrestlers')]
  ].map(([r, href, label]) => `<a href="${href}" class="${r === ({ event: 'events', bout: 'events', wrestler: 'wrestlers' }[page] || page || 'home') ? 'on' : ''}">${label}</a>`).join('');

  /* Боковые HUD-панели в разделе RAF: объём базы и ближайший турнир */
  R.rails = (red, blue) => {
    if (!D) { red.innerHTML = ''; blue.innerHTML = ''; return; }
    const ico = C.HUD_ICO;
    red.innerHTML = `
      <section class="hud-card">
        <header class="hud-h"><i></i>RAF</header>
        <div class="hud-m">
          <div><b>${D.past.length}</b><span>${tr(UFC.ruPlural(D.past.length, ['турнир', 'турнира', 'турниров']), 'events')}</span></div>
          <div><b>${D.results}</b><span>${tr(UFC.ruPlural(D.results, ['итог', 'итога', 'итогов']), 'results')}</span></div>
          <div><b>${D.champions.length}</b><span>${tr(UFC.ruPlural(D.champions.length, ['пояс', 'пояса', 'поясов']), 'belts')}</span></div>
        </div>
      </section>`;
    const next = D.upcoming.find((e) => e.date) || D.upcoming[0];
    if (!next) { blue.innerHTML = ''; return; }
    const d = next.date ? C.daysTo(next.date) : null;
    const cd = d == null ? '' : d === 0 ? tr('Сегодня', 'Today') : d === 1 ? tr('Завтра', 'Tomorrow') : d > 0 ? tr(`Через ${d} дн.`, `In ${d} days`) : '';
    const later = D.upcoming.filter((e) => e !== next).slice(0, 3);
    const mb = mainBout(next);
    blue.innerHTML = `
      <a class="hud-card hud-next" href="#/raf/event/${next.id}" tabindex="-1">
        <header class="hud-h"><i></i>${tr('Ближайший турнир', 'Next event')}</header>
        <span class="hud-pre">${esc(next.name)}</span>
        <b class="hud-title">${mb ? esc(`${sur(Wr(mb.a))} vs ${sur(Wr(mb.b))}`) : esc(next.name)}</b>
        ${cd ? `<span class="hud-cd">${cd}</span>` : ''}
        <ul class="hud-rows">
          <li>${ico.cal}<span>${next.date ? C.shortDate(next.date) : fmtDate(next)}</span></li>
          <li class="hud-x">${ico.pin}<span>${esc(place(next))}</span></li>
          <li>${ico.list}<span>${nBouts(next.bouts.length)}</span></li>
        </ul>
      </a>
      ${later.length ? `<section class="hud-card hud-x">
        <header class="hud-h"><i></i>${tr('Далее', 'Up next')}</header>
        <ul class="hud-list">${later.map((e) => `<li><a href="#/raf/event/${e.id}" tabindex="-1"><span>${esc(e.name)}</span><small>${e.date ? C.shortDate(e.date) : fmtDate(e)}</small></a></li>`).join('')}</ul>
      </section>` : ''}`;
  };
})();
