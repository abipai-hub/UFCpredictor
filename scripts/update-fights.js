#!/usr/bin/env node
/* =====================================================================
   UFC Predictor — автообновление src/data/fights.json
   ---------------------------------------------------------------------
   Запуск:  node scripts/update-fights.js        (Node 18+, без npm-зависимостей)
   Переменные окружения:
     DRY_RUN=1          только показать изменения, файлы не записывать
     HORIZON_DAYS=70    на сколько дней вперёд брать анонсы
     LOOKBACK_DAYS=21   на сколько дней назад искать итоги

   Источники (публичные JSON, без ключей):
     ESPN — site.api.espn.com (календарь, карды, итоги, суммы записок судей),
            sports.core.api.espn.com (точный метод победы, профиль бойца);
     UFC  — официальный JSON турниров ufc.com на CDN
            (d29dxerjsp82wz.cloudfront.net/api/v3/event/live/<id>.json):
            кард, деление на main card / prelims, итоги, записки судей, бойцы.

   Правила — те же, что при ручных обновлениях сайта:
     • итог боя пишется, только если ESPN и UFC совпали по победителю,
       методу, раунду и времени; иначе бой остаётся «итоги ожидаются»
       и попадает в отчёт;
     • бой из анонса добавляется, только если он есть в обоих источниках;
       бой, пропавший из обоих, переносится в cancelled (не удаляется молча);
     • нового бойца скрипт заводит в src/data/fighters-auto.json, только если
       рекорд и стойка совпали в ESPN и UFC; рост, размах и дата рождения
       пишутся при совпадении, иначе остаются пустыми; русское имя — сверенная
       форма из данных сайта (UFC.RU_NAMES), иначе по словарю ростера
       и транслитерации, с пометкой ruAuto (проверьте вручную);
     • прогноз сайта (pre) фиксируется у предстоящих боёв до начала турнира
       и потом не меняется — точность модели считается только по нему.
   Отчёт печатается в консоль и в $GITHUB_STEP_SUMMARY.
   ===================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const FIGHTS_FILE = path.join(ROOT, 'src', 'data', 'fights.json');
const AUTO_FILE = path.join(ROOT, 'src', 'data', 'fighters-auto.json');
const FEED_FILE = path.join(ROOT, 'data', 'live-feed.json');
/* Скрипты сайта, нужные движку прогнозов, и словари русских имён (порядок как в index.html) */
const SITE_SCRIPTS = ['js/data/config.js', 'js/data/fighters.js', 'js/data/i18n-en.js', 'js/data/fighters-ranked.js',
  'js/data/fighters-cards.js', 'js/data/dob.js', 'js/data/rankings-official.js', 'js/data/names-ru.js', 'js/i18n.js', 'js/engine.js'];

const DRY_RUN = !!process.env.DRY_RUN && process.env.DRY_RUN !== '0' && process.env.DRY_RUN !== 'false';
const HORIZON_DAYS = Number(process.env.HORIZON_DAYS) || 70;
const LOOKBACK_DAYS = Number(process.env.LOOKBACK_DAYS) || 21;

const ESPN_SITE = 'https://site.api.espn.com/apis/site/v2/sports/mma/ufc';
const ESPN_CORE = 'https://sports.core.api.espn.com/v2/sports/mma/leagues/ufc';
const ESPN_ATHLETE = 'https://sports.core.api.espn.com/v2/sports/mma/athletes';
const UFC_EVENT_JSON = 'https://d29dxerjsp82wz.cloudfront.net/api/v3/event/live';
/* id турниров UFC на CDN растут по мере создания, но не строго по датам
   (1349 — UFC 335). Скрипт просматривает окно вокруг последнего найденного id. */
const UFC_EVENT_ID_START = 1340;
const USER_AGENT = 'UFCPredictorUpdater/1.0 (static fan site data updater)';

/* ───────────── сеть ───────────── */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function getJSON(url, tries = 3) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' }, signal: AbortSignal.timeout(25000) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json();
      await sleep(120); // не нагружаем источники
      return j;
    } catch (e) {
      if (i >= tries) throw new Error(`${url} — ${e.message}`);
      await sleep(1500 * i);
    }
  }
}

/* ───────────── даты (турниры датируем по Восточному времени США, как ufc.com) ───────────── */
const ET = 'America/New_York';
const etDate = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: ET, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
const dayNum = (iso) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 864e5;
const dayDiff = (a, b) => Math.abs(dayNum(a) - dayNum(b));
const addDays = (iso, n) => new Date((dayNum(iso) + n) * 864e5).toISOString().slice(0, 10);

/* ───────────── имена ───────────── */
const fold = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[łŁ]/g, 'l').replace(/[øØ]/g, 'o').replace(/[đĐ]/g, 'd').replace(/ß/g, 'ss');
const normName = (s) => fold(s).toLowerCase().replace(/['’`.]/g, '').replace(/[^a-z]+/g, ' ')
  .replace(/\b(jr|sr|ii|iii|iv)\b/g, ' ').replace(/\s+/g, ' ').trim();
const slugify = (s) => fold(s).toLowerCase().replace(/['’`.]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
/* Один ли это боец в разных источниках: «Chris / Christopher Ewert», «JooSang / Joo Sang Yoo»,
   «Song Yadong / Yadong Song», «Ezra Elliot / Elliott»; диакритика и дефисы не мешают */
function editDistance1(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, diff = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++diff > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return diff + (a.length - i) + (b.length - j) <= 1;
}
function sameFighter(x, y) {
  const a = normName(x), b = normName(y);
  if (!a || !b) return false;
  if (a === b) return true;
  const ta = a.split(' '), tb = b.split(' ');
  if ([...ta].sort().join(' ') === [...tb].sort().join(' ')) return true;
  if (ta.join('') === tb.join('')) return true;
  if (ta.length < 2 || tb.length < 2) return false;
  const la = ta[ta.length - 1], lb = tb[tb.length - 1];
  const firstOk = ta[0].startsWith(tb[0]) || tb[0].startsWith(ta[0]);
  return firstOk && (la === lb || (la.length >= 5 && ta[0] === tb[0] && editDistance1(la, lb)));
}
const sameBout = (x1, x2, y1, y2) => (sameFighter(x1, y1) && sameFighter(x2, y2)) || (sameFighter(x1, y2) && sameFighter(x2, y1));

/* Поиск бойца в ростере сайта по имени из источника */
function makeRoster(fighters) {
  const list = fighters.map((f) => ({ id: f.id, name: f.name }));
  return {
    add: (f) => list.push({ id: f.id, name: f.name }),
    has: (id) => list.some((f) => f.id === id),
    find(name) {
      const n = normName(name);
      if (!n) return null;
      const exact = list.filter((f) => normName(f.name) === n);
      if (exact.length) return exact[0].id;
      const c = list.filter((f) => sameFighter(f.name, name));
      return c.length === 1 ? c[0].id : null; // двусмысленность — не угадываем
    }
  };
}

/* Русское имя: сверенная форма из данных сайта (UFC.RU_NAMES — рейтинги ufc.com, судьи),
   иначе слова, уже переведённые в ростере (Крис, Сильва…), иначе — транслитерация */
function makeRuNamer(fighters, known) {
  const verified = new Map(Object.entries(known || {}).map(([en, ru]) => [normName(en), ru]));
  const dict = new Map();
  fighters.forEach((f) => {
    const en = String(f.name).split(/\s+/), ru = String(f.ru || '').split(/\s+/);
    if (en.length === ru.length) en.forEach((w, i) => { const k = normName(w); if (k && !k.includes(' ') && !dict.has(k)) dict.set(k, ru[i]); });
  });
  const word = (w) => {
    if (/^(jr|sr)\.?$/i.test(w)) return '';
    if (/^(ii|iii|iv)$/i.test(w)) return w.toUpperCase();
    return w.split('-').map((part) => dict.get(normName(part)) || translitWord(part)).join('-');
  };
  const ruName = (name) => String(name).trim().split(/\s+/).map(word).filter(Boolean).join(' ');
  ruName.verified = (name) => verified.get(normName(name)) || null;
  return ruName;
}
function translitWord(word) {
  let s = fold(word).toLowerCase().replace(/[^a-z']/g, '');
  if (!s) return word;
  // «немая e» в конце: Mike → Майк, Stone → Стоун
  s = s.replace(/([aiou])([bcdfgklmnprstvz])e$/, (m, v, c) => ({ a: 'ei', i: 'ai', o: 'ou', u: 'yu' })[v] + c);
  const RULES = [['shch', 'щ'], ['sch', 'ш'], ['tch', 'ч'], ['zh', 'ж'], ['kh', 'х'], ['sh', 'ш'], ['ch', 'ч'], ['ts', 'ц'],
    ['ph', 'ф'], ['th', 'т'], ['ck', 'к'], ['qu', 'кв'], ['gh', 'г'], ['wh', 'у'], ['ya', 'я'], ['yu', 'ю'],
    ['ye', 'е'], ['ee', 'и'], ['oo', 'у'], ['ou', 'оу'], ['ay', 'эй'], ['ey', 'ей'], ['oy', 'ой'], ['ai', 'ай'], ['ei', 'ей'],
    ['x', 'кс'], ['j', 'дж'], ['w', 'у'], ['q', 'к'], ["'", '']];
  const ONE = { a: 'а', b: 'б', d: 'д', e: 'е', f: 'ф', g: 'г', h: 'х', i: 'и', k: 'к', l: 'л', m: 'м', n: 'н', o: 'о',
    p: 'п', r: 'р', s: 'с', t: 'т', u: 'у', v: 'в', z: 'з' };
  const vowel = (ch) => 'aeiouy'.includes(ch || '');
  let out = '';
  for (let i = 0; i < s.length;) {
    const rule = RULES.find(([k]) => s.startsWith(k, i));
    if (rule) { out += rule[1]; i += rule[0].length; continue; }
    const ch = s[i], prev = s[i - 1], next = s[i + 1];
    if (ch === 'y' && next === 'o') { out += i === 0 || vowel(prev) ? 'йо' : 'ё'; i += 2; continue; } // Ryo → Рё, Yoshi → Йоши
    if (ch === 'c') out += 'eiy'.includes(next || '') ? 'с' : 'к';
    else if (ch === 'y') out += (i === 0 || vowel(prev)) ? 'й' : 'и';
    else if (ch === 'e' && (i === 0 || vowel(prev))) out += 'э';
    else out += ONE[ch] || '';
    i++;
  }
  return out.charAt(0).toUpperCase() + out.slice(1);
}

/* ───────────── методы победы ───────────── */
const SUBS = {
  'rear naked choke': ['удушение сзади', 'rear-naked choke'], 'guillotine choke': ['гильотина', 'guillotine choke'],
  'guillotine': ['гильотина', 'guillotine choke'], 'arm triangle': ['треугольник руками', 'arm-triangle choke'],
  'arm triangle choke': ['треугольник руками', 'arm-triangle choke'], 'triangle choke': ['треугольник', 'triangle choke'],
  'triangle': ['треугольник', 'triangle choke'], 'inverted triangle': ['обратный треугольник', 'inverted triangle'],
  'armbar': ['рычаг локтя', 'armbar'], 'kimura': ['кимура', 'kimura'], 'americana': ['американа', 'americana'],
  'anaconda choke': ['анаконда', 'anaconda choke'], 'darce choke': ["д'Арс", "d'Arce choke"],
  'north south choke': ['удушение «север — юг»', 'north-south choke'], 'face crank': ['скручивание лица', 'face crank'],
  'neck crank': ['скручивание шеи', 'neck crank'], 'heel hook': ['скручивание пятки', 'heel hook'], 'kneebar': ['рычаг колена', 'kneebar'],
  'ankle lock': ['ущемление ахилла', 'ankle lock'], 'achilles lock': ['ущемление ахилла', 'Achilles lock'],
  'von flue choke': ['удушение фон Флю', 'von Flue choke'], 'peruvian necktie': ['перуанский галстук', 'Peruvian necktie'],
  'twister': ['твистер', 'twister'], 'ezekiel choke': ['удушение Иезекииля', 'Ezekiel choke'], 'scarf hold': ['удержание сбоку', 'scarf hold']
};
const STRIKES = {
  'punch': ['удар', 'punch'], 'punches': ['удары', 'punches'], 'kick': ['удар ногой', 'kick'], 'kicks': ['удары ногами', 'kicks'],
  'knee': ['удар коленом', 'knee'], 'knees': ['удары коленями', 'knees'], 'elbow': ['удар локтем', 'elbow'], 'elbows': ['удары локтями', 'elbows'],
  'flying knee': ['колено в прыжке', 'flying knee'], 'spinning back fist': ['бэкфист с разворота', 'spinning back fist'],
  'spinning back elbow': ['локоть с разворота', 'spinning back elbow'], 'spinning back kick': ['удар ногой с разворота', 'spinning back kick'],
  'slam': ['бросок', 'slam']
};
const keyOf = (s) => normName(String(s || '').replace(/-/g, ' '));
/* класс метода: ko | sub | dec | draw | nc | dq | other */
function espnClass(name, anyWinner) {
  const n = String(name || '').toLowerCase();
  if (n.includes('no-contest') || n.includes('no contest')) return 'nc';
  if (n.includes('draw')) return 'draw';
  if (n.startsWith('decision')) return anyWinner ? 'dec' : 'draw';
  if (n.includes('sub')) return 'sub';
  if (n.includes('dq') || n.includes('disqual')) return 'dq';
  if (n.includes('ko') || n.includes('doctor')) return 'ko';
  return 'other';
}
function ufcClass(method, outcomes) {
  if (outcomes.length && outcomes.every((o) => /no contest/i.test(o))) return 'nc';
  if (outcomes.length && outcomes.every((o) => /draw/i.test(o))) return 'draw';
  const m = String(method || '').toLowerCase();
  if (m.startsWith('decision')) return 'dec';
  if (m.includes('submission')) return 'sub';
  if (m.includes('dq') || m.includes('disqual')) return 'dq';
  if (m.includes('ko') || m.includes('doctor')) return 'ko';
  return 'other';
}
const decKind = (s) => { const m = String(s || '').toLowerCase(); return m.includes('split') ? 'split' : m.includes('majority') ? 'majority' : m.includes('unanimous') ? 'unanimous' : ''; };
function methodText(cls, kind, r) {
  const DK = { unanimous: ['единогласное', 'unanimous'], split: ['раздельное', 'split'], majority: ['большинством', 'majority'] };
  if (cls === 'dec') return DK[kind] ? { ru: `Решение (${DK[kind][0]})`, en: `Decision (${DK[kind][1]})` } : { ru: 'Решение', en: 'Decision' };
  if (cls === 'draw') return DK[kind] ? { ru: `Ничья (${kind === 'majority' ? 'большинством судей' : DK[kind][0]})`, en: `Draw (${DK[kind][1]})` } : { ru: 'Ничья', en: 'Draw' };
  if (cls === 'nc') return { ru: 'Бой не состоялся', en: 'No Contest' };
  if (cls === 'dq') return { ru: 'Дисквалификация', en: 'Disqualification' };
  if (cls === 'sub') {
    const s = SUBS[keyOf(r.EndingSubmission)], tech = /technical/i.test(r.EndingNotes || '');
    const ru = tech ? 'Техн. сабмишен' : 'Сабмишен', en = tech ? 'Technical submission' : 'Submission';
    return s ? { ru: `${ru} (${s[0]})`, en: `${en} (${s[1]})` } : { ru, en };
  }
  if (cls === 'ko') {
    if (/doctor/i.test(r.Method || '')) return { ru: 'KO/TKO (остановка врачом)', en: 'KO/TKO (doctor stoppage)' };
    const k = keyOf(r.EndingStrike), base = STRIKES[k];
    if (!base) return { ru: 'KO/TKO', en: 'KO/TKO' };
    let [ru, en] = base;
    const target = String(r.EndingTarget || '').toLowerCase(), pos = String(r.EndingPosition || '').toLowerCase();
    if (k === 'kick' || k === 'kicks') {
      if (target === 'head') { ru += ' в голову'; en = 'head ' + en; } else if (target === 'body') { ru += ' в корпус'; en = 'body ' + en; } else if (target === 'leg') { ru = 'лоу-кик'; en = 'leg ' + en; }
    } else if (/ground|mount|back|guard|side/.test(pos)) { ru += ' в партере'; en += ' on the ground'; }
    return { ru: `KO/TKO (${ru})`, en: `KO/TKO (${en})` };
  }
  return null; // неизвестный метод — итог не пишем
}

/* ───────────── ESPN ───────────── */
async function espnCalendar(fromIso, toIso) {
  const years = [...new Set([fromIso.slice(0, 4), toIso.slice(0, 4)])];
  const all = new Map();
  for (const y of years) {
    const sb = await getJSON(`${ESPN_SITE}/scoreboard?dates=${y}`);
    for (const c of (sb.leagues && sb.leagues[0] && sb.leagues[0].calendar) || []) {
      const m = String((c.event && c.event.$ref) || '').match(/events\/(\d+)/);
      const start = Date.parse(c.startDate);
      if (m && Number.isFinite(start)) all.set(m[1], { id: m[1], label: c.label || '', start });
    }
  }
  return [...all.values()].filter((e) => { const d = etDate(e.start); return d >= fromIso && d <= toIso; }).sort((a, b) => a.start - b.start);
}
async function espnEvent(cal) {
  for (const shiftH of [6, 0, 30]) {
    const day = new Date(cal.start - shiftH * 3600e3).toISOString().slice(0, 10).replace(/-/g, '');
    const sb = await getJSON(`${ESPN_SITE}/scoreboard?dates=${day}`);
    const ev = (sb.events || []).find((e) => e.id === cal.id);
    if (ev) return parseEspnEvent(ev, cal);
  }
  return null;
}
function parseEspnEvent(ev, cal) {
  const comps = ev.competitions || [];
  const v = (ev.venues && ev.venues[0]) || (comps[0] && comps[0].venue) || null;
  const starts = comps.map((c) => Date.parse(c.startDate || c.date)).filter(Number.isFinite);
  return {
    id: ev.id, name: ev.name || cal.label,
    firstStart: starts.length ? Math.min(...starts) : Date.parse(ev.date) || cal.start,
    venue: v ? { name: v.fullName || '', city: (v.address && v.address.city) || '' } : null,
    bouts: comps.map((c) => ({
      cid: c.id,
      periods: (c.format && c.format.regulation && c.format.regulation.periods) || null,
      final: !!(c.status && c.status.type && c.status.type.completed),
      round: c.status ? c.status.period : null,
      time: c.status ? c.status.displayClock : null,
      fighters: (c.competitors || []).map((p) => ({
        espnId: p.id,
        name: (p.athlete && (p.athlete.fullName || p.athlete.displayName)) || '',
        winner: !!p.winner,
        record: (p.records && p.records[0] && p.records[0].summary) || null,
        judges: ((p.linescores && p.linescores[0] && p.linescores[0].linescores) || []).map((x) => Number(x.value))
      }))
    })).filter((b) => b.fighters.length === 2)
  };
}
const espnResult = async (eventId, cid) => (await getJSON(`${ESPN_CORE}/events/${eventId}/competitions/${cid}/status`)).result || {};

/* ───────────── UFC (официальный JSON турниров) ───────────── */
function parseUfcEvent(d) {
  const fights = (d.FightCard || []).map((x) => {
    const belt = (x.Accolades || []).filter((a) => /belt/i.test(a.Type || '')).map((a) => a.Name || '').join(' ');
    const seg = String(x.CardSegment || '').toLowerCase();
    const fighter = (p) => ({
      ufcId: p.FighterId,
      name: `${(p.Name && p.Name.FirstName) || ''} ${(p.Name && p.Name.LastName) || ''}`.trim(),
      nick: (p.Name && p.Name.NickName) || '',
      record: p.Record ? `${p.Record.Wins}-${p.Record.Losses}-${p.Record.Draws}` : null,
      dob: p.DOB || null, h: p.Height || null, reach: p.Reach || null, stance: p.Stance || null,
      outcome: (p.Outcome && p.Outcome.Outcome) || ''
    });
    const ps = x.Fighters || [];
    const red = ps.find((p) => /red/i.test(p.Corner || '')) || ps[0], blue = ps.find((p) => p !== red);
    return {
      fightId: x.FightId, order: x.FightOrder || 0,
      segment: seg.startsWith('main') ? 'main' : seg.includes('prelim') ? 'prelims' : null,
      cls: (x.WeightClass && x.WeightClass.Description) || '',
      rounds: (x.RuleSet && x.RuleSet.PossibleRounds) || null,
      belt: /bmf/i.test(belt) ? 'BMF' : /interim/i.test(belt) ? 'Interim' : null,
      title: !!belt && !/bmf/i.test(belt),
      red: red ? fighter(red) : null, blue: blue ? fighter(blue) : null,
      result: x.Result || {}
    };
  }).filter((f) => f.red && f.blue && f.red.name && f.blue.name).sort((a, b) => a.order - b.order);
  return { id: d.EventId, name: d.Name, start: Date.parse(d.StartTime), status: d.Status || '', fights };
}
async function ufcEvents(data) {
  const hint = Math.max(UFC_EVENT_ID_START, Number(data.ufcEventIdHint) || 0);
  const out = [];
  let maxId = hint;
  const one = async (id) => {
    const j = await getJSON(`${UFC_EVENT_JSON}/${id}.json`);
    const d = j && j.LiveEventDetail;
    return d && d.EventId && d.Name ? parseUfcEvent(d) : null;
  };
  for (let id = Math.max(1, hint - 20); id <= hint; id++) { const e = await one(id); if (e) out.push(e); }
  for (let id = hint + 1, empty = 0; empty < 8; id++) {
    const e = await one(id);
    if (e) { out.push(e); maxId = id; empty = 0; } else empty++;
  }
  return { list: out, maxId };
}

/* ───────────── модель сайта (для прогноза pre) ───────────── */
function loadSite(autoFighters, feed) {
  const sandbox = { console, setTimeout, clearTimeout };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
  sandbox.document = { documentElement: { lang: 'ru' }, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener: () => {} };
  vm.createContext(sandbox);
  for (const rel of SITE_SCRIPTS) vm.runInContext(fs.readFileSync(path.join(ROOT, rel), 'utf8'), sandbox, { filename: rel });
  const UFC = sandbox.UFC;
  if (UFC._addAutoFighters) UFC._addAutoFighters(autoFighters);
  // рейтинги из data/live-feed.json сайт применяет при загрузке — делаем так же
  Object.entries((feed && feed.rankings) || {}).forEach(([id, rank]) => {
    const f = UFC.FIGHTERS.find((x) => x.id === id);
    if (f && (rank === 'C' || rank === 'NR' || rank === 'P' || (Number.isInteger(rank) && rank >= 1 && rank <= 15))) f.rank = rank;
  });
  return UFC;
}
/* Тот же прогноз, что показывает сайт (predictFight в js/app.js; замене по короткому сроку −8 к кардио) */
function sitePick(UFC, f) {
  const byId = Object.fromEntries(UFC.FIGHTERS.map((x) => [x.id, x]));
  if (!byId[f.a] || !byId[f.b]) return null;
  const prep = (id) => (!f.shortNotice || f.shortNotice.who !== id ? byId[id]
    : Object.assign({}, byId[id], { r: Object.assign({}, byId[id].r, { cardio: Math.max(40, byId[id].r.cardio - 8) }) }));
  const res = UFC.engine.predict(prep(f.a), prep(f.b), { rounds: f.rounds });
  return { fav: res.fav.id, pct: res.fav === res.a ? res.winA : res.winB, method: res.method.top };
}

/* ───────────── отчёт ───────────── */
const report = { results: [], archived: [], events: [], bouts: [], cancelled: [], fighters: [], pre: [], pending: [], errors: [] };
function printReport(changed) {
  const sec = (title, list) => (list.length ? `\n### ${title}\n` + list.map((x) => `- ${x}`).join('\n') + '\n' : '');
  const md = `## Обновление боёв · ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC${DRY_RUN ? ' · DRY RUN' : ''}\n`
    + (changed ? '' : '\nИзменений нет.\n')
    + sec('Итоги внесены (ESPN и UFC совпали)', report.results)
    + sec('Турниры перенесены в архив', report.archived)
    + sec('Новые турниры', report.events)
    + sec('Новые бои и слоты в анонсах', report.bouts)
    + sec('Сняты с карда', report.cancelled)
    + sec('Новые бойцы (русское имя — автоматически, проверьте)', report.fighters)
    + sec('Прогнозы до боя (pre) обновлены', report.pre)
    + sec('Не подтвердилось — оставлено без изменений', report.pending)
    + sec('Ошибки источников', report.errors);
  console.log(md);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md);
}

/* ───────────── основной сценарий ───────────── */
async function main() {
  const now = Date.now(), today = etDate(now);
  const fightsRaw = fs.readFileSync(FIGHTS_FILE, 'utf8');
  const data = JSON.parse(fightsRaw);
  const auto = fs.existsSync(AUTO_FILE) ? JSON.parse(fs.readFileSync(AUTO_FILE, 'utf8')) : { version: 1, fighters: [] };
  auto.fighters = auto.fighters || [];
  const feed = fs.existsSync(FEED_FILE) ? JSON.parse(fs.readFileSync(FEED_FILE, 'utf8')) : null;

  let site = loadSite(auto.fighters, feed);
  const roster = makeRoster(site.FIGHTERS);
  const ruName = makeRuNamer(site.FIGHTERS, site.RU_NAMES);
  const nameOf = (id) => { const f = site.FIGHTERS.find((x) => x.id === id); return f ? f.name : id; };
  const newFighters = [];
  const touch = () => { data.updatedAt = today; };

  // источники: нужны оба, иначе ничего не меняем
  const from = addDays(today, -LOOKBACK_DAYS), to = addDays(today, HORIZON_DAYS);
  let cal = [], ufc = { list: [], maxId: 0 };
  try { cal = await espnCalendar(from, to); } catch (e) { report.errors.push(`ESPN, календарь: ${e.message}`); }
  try { ufc = await ufcEvents(data); } catch (e) { report.errors.push(`UFC, турниры: ${e.message}`); }
  if (!cal.length || !ufc.list.length) { printReport(false); return; }
  if (ufc.maxId > (Number(data.ufcEventIdHint) || 0)) data.ufcEventIdHint = ufc.maxId; // ускоряет следующий запуск

  const espnCache = new Map();
  const espnOf = async (c) => { if (!espnCache.has(c.id)) espnCache.set(c.id, await espnEvent(c)); return espnCache.get(c.id); };
  const calFor = (iso) => cal.filter((c) => dayDiff(etDate(c.start), iso) <= 1).sort((x, y) => dayDiff(etDate(x.start), iso) - dayDiff(etDate(y.start), iso))[0] || null;
  const ufcFor = (c) => ufc.list.filter((u) => Math.abs(u.start - c.start) <= 36 * 3600e3).sort((x, y) => Math.abs(x.start - c.start) - Math.abs(y.start - c.start))[0] || null;

  /* Пары боёв, которые есть и в ESPN, и в UFC */
  const joinBouts = (e, u) => e.bouts.map((b) => {
    const f = u.fights.find((x) => sameBout(b.fighters[0].name, b.fighters[1].name, x.red.name, x.blue.name));
    return f ? { espn: b, ufc: f } : null;
  }).filter(Boolean);
  const inEspn = (e, n1, n2) => e.bouts.some((b) => sameBout(n1, n2, b.fighters[0].name, b.fighters[1].name));
  const inUfc = (u, n1, n2) => u.fights.some((x) => sameBout(n1, n2, x.red.name, x.blue.name));
  /* Бои сайта, которых нет ни в ESPN, ни в UFC. Если таких больше половины карда,
     вероятнее сбой сопоставления, чем отмена, — ничего не снимаем и пишем в отчёт. */
  function vanished(ev, e, u) {
    if (!e.bouts.length || !u.fights.length) return [];
    const gone = ev.fights.filter((f) => !f.result && !inEspn(e, nameOf(f.a), nameOf(f.b)) && !inUfc(u, nameOf(f.a), nameOf(f.b)));
    if (gone.length > Math.max(1, Math.floor(ev.fights.length / 2))) {
      report.pending.push(`${ev.name}: в источниках не нашлись ${gone.length} из ${ev.fights.length} боёв — похоже на сбой сопоставления, ничего не снимаем`);
      return [];
    }
    return gone;
  }
  function cancel(ev, f, ru, en) {
    ev.fights.splice(ev.fights.indexOf(f), 1);
    (ev.cancelled = ev.cancelled || []).push({ a: f.a, b: f.b, ru, en, date: today });
    report.cancelled.push(`${ev.name}: ${nameOf(f.a)} — ${nameOf(f.b)} (нет ни в ESPN, ни в UFC)`);
    touch();
  }
  const DIVS = [["women's strawweight", 'WSW'], ["women's flyweight", 'WFLW'], ["women's bantamweight", 'WBW'], ['w strawweight', 'WSW'],
    ['w flyweight', 'WFLW'], ['w bantamweight', 'WBW'], ['light heavyweight', 'LHW'], ['heavyweight', 'HW'], ['middleweight', 'MW'],
    ['welterweight', 'WW'], ['lightweight', 'LW'], ['featherweight', 'FW'], ['bantamweight', 'BW'], ['flyweight', 'FLW']];
  const divOf = (s) => {
    const t = String(s || '').toLowerCase();
    if (/women|^w /.test(t) && /featherweight/.test(t)) return null; // женского полулёгкого на сайте нет
    const hit = DIVS.find(([k]) => t.includes(k));
    return hit ? hit[1] : null;
  };
  /* id бойца сайта; при необходимости заводим профиль — только по совпавшим данным двух источников */
  async function resolveFighter(espnF, ufcF, cls) {
    const id = roster.find(espnF.name) || roster.find(ufcF.name);
    if (id) return { id };
    const made = newFighters.find((x) => sameFighter(x.name, espnF.name));
    if (made) return { id: made.id };
    try {
      const ea = await getJSON(`${ESPN_ATHLETE}/${espnF.espnId}`);
      if (!espnF.record || !ufcF.record || espnF.record !== ufcF.record) return { err: `${espnF.name}: рекорд не совпал (ESPN ${espnF.record || '—'}, UFC ${ufcF.record || '—'})` };
      const stance = ea.stance && ea.stance.text;
      if (!/^(Orthodox|Southpaw|Switch)$/.test(stance || '') || stance !== ufcF.stance) return { err: `${espnF.name}: стойка не совпала (ESPN ${stance || '—'}, UFC ${ufcF.stance || '—'})` };
      const div = divOf(cls) || divOf(ea.weightClass && ea.weightClass.text);
      if (!div) return { err: `${espnF.name}: весовая «${cls}» не поддерживается сайтом` };
      const near = (x, y) => x != null && y != null && Math.abs(x - y) <= 0.5;
      const dobE = ea.dateOfBirth ? String(ea.dateOfBirth).slice(0, 10) : null;
      const name = ufcF.name || ea.displayName || espnF.name;
      let newId = slugify(name);
      while (roster.has(newId) || newFighters.some((x) => x.id === newId)) newId += '-2';
      const ruKnown = ruName.verified(name) || ruName.verified(espnF.name);
      const f = {
        id: newId, name, ru: ruKnown || ruName(name), ...(ruKnown ? {} : { ruAuto: true }), nick: ufcF.nick || ea.nickname || '', div,
        country: (ea.citizenshipCountry && ea.citizenshipCountry.abbreviation) || '',
        dob: dobE && dobE === ufcF.dob ? dobE : null, rec: espnF.record,
        h: near(ea.height, ufcF.h) ? ufcF.h : null, reach: near(ea.reach, ufcF.reach) ? ufcF.reach : null, stance,
        sources: { espn: String(espnF.espnId), ufc: String(ufcF.ufcId) }, added: today
      };
      return { id: f.id, fresh: f }; // в базу попадёт, только если бой добавлен (commitFighter)
    } catch (e) {
      return { err: `${espnF.name}: ${e.message}` };
    }
  }
  function commitFighter(res) {
    const f = res && res.fresh;
    if (!f || newFighters.some((x) => x.id === f.id)) return;
    newFighters.push(f);
    site.FIGHTERS.push({ id: f.id, name: f.name, ru: f.ru });
    roster.add(f);
    const gaps = [f.h == null && 'рост', f.reach == null && 'размах', f.dob == null && 'дата рождения'].filter(Boolean);
    report.fighters.push(`${f.name} → ${f.ru}${f.ruAuto ? ' [транслитерация — проверьте]' : ''} (${f.div}, ${f.rec}${gaps.length ? '; не совпали и оставлены пустыми: ' + gaps.join(', ') : ''})`);
  }
  /* Сверка итога одного боя по двум источникам */
  async function verifiedResult(ev, f, pair, espnEventId) {
    const b = pair.espn, u = pair.ufc, r0 = u.result || {};
    if (!b.final) return { wait: 'ESPN: бой не завершён' };
    if (!r0.Method) return { wait: 'UFC: итога ещё нет' };
    const er = await espnResult(espnEventId, b.cid);
    const idOf = (name) => roster.find(name);
    const ufcFighters = [u.red, u.blue];
    const espnWinner = b.fighters.find((x) => x.winner), ufcWinner = ufcFighters.find((x) => /^win$/i.test(x.outcome));
    const wE = espnWinner ? idOf(espnWinner.name) : null, wU = ufcWinner ? idOf(ufcWinner.name) : null;
    const cE = espnClass(er.name, !!espnWinner), cU = ufcClass(r0.Method, ufcFighters.map((x) => x.outcome));
    const kE = decKind(er.name), kU = decKind(r0.Method);
    const tE = String(b.time || '').replace(/^0(\d:)/, '$1'), tU = String(r0.EndingTime || '').replace(/^0(\d:)/, '$1');
    const rU = Number(r0.EndingRound);
    const diffs = [];
    if (wE !== wU) diffs.push(`победитель: ESPN ${espnWinner ? espnWinner.name : '—'}, UFC ${ufcWinner ? ufcWinner.name : '—'}`);
    if (wE && wE !== f.a && wE !== f.b) diffs.push('победитель не из этой пары');
    if (cE !== cU) diffs.push(`метод: ESPN ${er.displayName || er.name || '—'}, UFC ${r0.Method}`);
    if ((cE === 'dec' || cE === 'draw') && kE !== kU) diffs.push(`решение: ESPN ${kE || '—'}, UFC ${kU || '—'}`);
    if (Number(b.round) !== rU) diffs.push(`раунд: ESPN ${b.round}, UFC ${rU}`);
    if (tE !== tU) diffs.push(`время: ESPN ${tE}, UFC ${tU}`);
    if (diffs.length) return { wait: diffs.join('; ') };
    const method = methodText(cU, kU, r0);
    if (!method) return { wait: `неизвестный метод «${r0.Method}»` };
    const r = { winner: cU === 'nc' || cU === 'draw' ? null : wU };
    if (cU === 'nc') r.nc = true;
    if (cU === 'draw') r.draw = true;
    Object.assign(r, { method, round: rU, time: tU, cards: null });
    // записки судей: суммы UFC против сумм ESPN по каждому судье
    if (cU === 'dec' || cU === 'draw') {
      const idOfUfc = Object.fromEntries(ufcFighters.map((x) => [x.ufcId, idOf(x.name)]));
      const ufcCards = (r0.FightScores || []).map((j) => {
        const s = {};
        (j.Fighters || []).forEach((x) => { s[idOfUfc[x.FighterId]] = Number(x.Score); });
        return [s[f.a], s[f.b]];
      }).filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y));
      const ea = b.fighters.find((x) => idOf(x.name) === f.a), eb = b.fighters.find((x) => idOf(x.name) === f.b);
      const espnCards = ea && eb ? ea.judges.map((x, i) => [x, eb.judges[i]]).filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y)) : [];
      const sig = (list) => list.map(([x, y]) => `${x}-${y}`).sort().join(',');
      if (ufcCards.length === 3 && sig(ufcCards) === sig(espnCards)) {
        r.cards = ufcCards.map(([x, y]) => (r.winner === f.b ? `${y}-${x}` : `${x}-${y}`));
        if (cU === 'draw' || kU !== 'unanimous') r.cardsFor = ufcCards.map(([x, y]) => (x > y ? f.a : y > x ? f.b : null));
      } else {
        report.pending.push(`${ev.name}: ${nameOf(f.a)} — ${nameOf(f.b)} — записки судей не совпали или неполные, оставлены пустыми`);
      }
    }
    r.stats = null;
    r.verifiedBy = ['ESPN', 'UFC'];
    return { result: r };
  }
  /* Слот по делению UFC: первый бой основного карда — main, второй — co */
  const slotFor = (x, u) => {
    if (x.segment !== 'main') return 'prelim';
    const i = u.fights.filter((y) => y.segment === 'main').indexOf(x);
    return i === 0 ? 'main' : i === 1 ? 'co' : 'card';
  };
  const SPLIT_NOTE = { ru: 'Деление на Main Card / Prelims UFC ещё не объявил — первые пять боёв по порядку анонса.', en: 'UFC has not announced the main card / prelims split yet — the first five bouts follow the announcement order.' };

  /* 1. Итоги прошедших турниров: upcoming → archive */
  for (const ev of data.upcoming.slice()) {
    if (!ev.date || ev.date > today) continue;
    const c = calFor(ev.date), u = c && ufcFor(c);
    if (!c || !u) { report.pending.push(`${ev.name}: турнир не найден ${!c ? 'в календаре ESPN' : 'в JSON UFC'}`); continue; }
    let e;
    try { e = await espnOf(c); } catch (err) { report.errors.push(`${ev.name}: ${err.message}`); continue; }
    if (!e) { report.pending.push(`${ev.name}: ESPN не отдал кард`); continue; }
    const joined = joinBouts(e, u);
    for (const f of vanished(ev, e, u)) cancel(ev, f, 'не состоялся', 'did not take place');
    for (const f of ev.fights.slice()) {
      if (f.result) continue;
      const pair = joined.find((p) => sameBout(nameOf(f.a), nameOf(f.b), p.espn.fighters[0].name, p.espn.fighters[1].name));
      if (!pair) { report.pending.push(`${ev.name}: ${nameOf(f.a)} — ${nameOf(f.b)} — бой нашёлся только в одном источнике`); continue; }
      try {
        const v = await verifiedResult(ev, f, pair, e.id);
        if (!v.result) { report.pending.push(`${ev.name}: ${nameOf(f.a)} — ${nameOf(f.b)} — ${v.wait}`); continue; }
        f.result = v.result;
        touch();
        const w = v.result.winner ? nameOf(v.result.winner) : (v.result.nc ? 'no contest' : 'ничья');
        report.results.push(`${ev.name}: ${nameOf(f.a)} — ${nameOf(f.b)} → ${w}, ${v.result.method.en}, R${v.result.round} ${v.result.time}`);
      } catch (err) { report.errors.push(`${ev.name}: ${nameOf(f.a)} — ${nameOf(f.b)}: ${err.message}`); }
    }
    // бои, которых не было в карде сайта (замены в последний момент), — если их подтверждают оба источника
    for (const pair of joined) {
      const [fa, fb] = pair.espn.fighters;
      const known = (x) => sameBout(nameOf(x.a), nameOf(x.b), fa.name, fb.name);
      if (ev.fights.some(known) || (ev.cancelled || []).some(known) || !pair.espn.final) continue;
      const [ur, ub] = sameFighter(pair.ufc.red.name, fa.name) ? [pair.ufc.red, pair.ufc.blue] : [pair.ufc.blue, pair.ufc.red];
      const A = await resolveFighter(fa, ur, pair.ufc.cls), B = await resolveFighter(fb, ub, pair.ufc.cls);
      if (A.err || B.err) { report.pending.push(`${ev.name}: новый бой ${fa.name} — ${fb.name} — ${A.err || B.err}`); continue; }
      const f = { slot: slotFor(pair.ufc, u), a: A.id, b: B.id, rounds: pair.ufc.rounds || pair.espn.periods || 3 };
      if (pair.ufc.title) f.title = true;
      if (pair.ufc.belt) f.belt = pair.ufc.belt;
      const v = await verifiedResult(ev, f, pair, e.id).catch((err) => ({ wait: err.message }));
      if (!v.result) { report.pending.push(`${ev.name}: новый бой ${fa.name} — ${fb.name} — ${v.wait}`); continue; }
      commitFighter(A); commitFighter(B);
      f.result = v.result;
      ev.fights.push(f);
      touch();
      report.results.push(`${ev.name}: ${fa.name} — ${fb.name} (не было в карде сайта) → ${v.result.winner ? nameOf(v.result.winner) : 'без победителя'}, ${v.result.method.en}`);
    }
    if (ev.fights.length && ev.fights.every((f) => f.result)) {
      ev.status = 'past';
      data.upcoming.splice(data.upcoming.indexOf(ev), 1);
      data.archive.push(ev);
      report.archived.push(`${ev.name} (${ev.date})`);
      touch();
    }
  }

  /* 2. Анонсы: новые турниры и бои в ближайшие HORIZON_DAYS дней */
  for (const c of cal) {
    const d = etDate(c.start);
    if (d <= today || d > to) continue;
    const u = ufcFor(c);
    let ev = data.upcoming.find((x) => x.date && dayDiff(x.date, d) <= 1);
    if (!u) { if (!ev) report.pending.push(`${c.label} (${d}): есть в ESPN, нет в JSON UFC — не добавляем`); continue; }
    let e;
    try { e = await espnOf(c); } catch (err) { report.errors.push(`${c.label}: ${err.message}`); continue; }
    if (!e) continue;
    // деление считаем объявленным, только если UFC разметил все бои (часто размечены лишь главный и соглавный)
    const sectionsKnown = u.fights.length > 0 && u.fights.every((x) => x.segment);
    const isNew = !ev;
    if (isNew) {
      const num = String(u.name).match(/^UFC (\d{3,})/);
      let id = num ? `ufc-${num[1]}` : `ufc-fn-${d}`;
      if ([...data.upcoming, ...data.archive].some((x) => x.id === id)) id += '-' + u.id;
      ev = { id, name: String(u.name).replace(/\bvs\.\s*/g, 'vs ').replace(/:\s*/, ' · '), date: d,
        venue: e.venue ? [e.venue.name, e.venue.city].filter(Boolean).join(', ') : '', status: 'upcoming', confirmed: true, fights: [] };
      data.upcoming.push(ev);
      report.events.push(`${ev.name} — ${ev.date}, ${ev.venue}`);
      touch();
    }
    for (const pair of joinBouts(e, u).sort((x, y) => x.ufc.order - y.ufc.order)) {
      const [fa, fb] = pair.espn.fighters;
      if (ev.fights.some((x) => sameBout(nameOf(x.a), nameOf(x.b), fa.name, fb.name))) continue;
      // красный угол — как у UFC
      const [er, eb] = sameFighter(pair.ufc.red.name, fa.name) ? [fa, fb] : [fb, fa];
      const A = await resolveFighter(er, pair.ufc.red, pair.ufc.cls), B = await resolveFighter(eb, pair.ufc.blue, pair.ufc.cls);
      if (A.err || B.err) { report.pending.push(`${ev.name}: бой ${er.name} — ${eb.name} не добавлен — ${A.err || B.err}`); continue; }
      commitFighter(A); commitFighter(B);
      const idx = u.fights.indexOf(pair.ufc);
      const slot = sectionsKnown ? slotFor(pair.ufc, u) : !isNew ? 'prelim' : idx === 0 ? 'main' : idx === 1 ? 'co' : idx < 5 ? 'card' : 'prelim';
      const f = { slot, a: A.id, b: B.id, rounds: pair.ufc.rounds || pair.espn.periods || (slot === 'main' || pair.ufc.title ? 5 : 3) };
      if (pair.ufc.title) f.title = true;
      if (pair.ufc.belt) f.belt = pair.ufc.belt;
      ev.fights.push(f);
      report.bouts.push(`${ev.name}: ${er.name} — ${eb.name} (${slot})`);
      touch();
    }
    if (sectionsKnown) {
      // UFC объявил деление на основной кард и прелимы — расставляем слоты по нему
      for (const f of ev.fights) {
        const x = u.fights.find((y) => sameBout(nameOf(f.a), nameOf(f.b), y.red.name, y.blue.name));
        const slot = x && slotFor(x, u);
        if (slot && slot !== f.slot) { report.bouts.push(`${ev.name}: ${nameOf(f.a)} — ${nameOf(f.b)}: ${f.slot} → ${slot}`); f.slot = slot; touch(); }
      }
      if (ev.note && ev.note.ru === SPLIT_NOTE.ru) { delete ev.note; touch(); }
    } else if (isNew && ev.fights.length) ev.note = SPLIT_NOTE;
    if (isNew && !ev.fights.length) ev.note = { ru: 'Турнир анонсирован, бои пока не названы (ESPN, UFC).', en: 'The event is announced; no bouts are named yet (ESPN, UFC).' };
    for (const f of vanished(ev, e, u)) cancel(ev, f, 'снят с карда', 'removed from the card');
    ev._start = e.firstStart; // для фиксации прогнозов (в файл не пишется)
  }

  /* 3. Прогнозы до боя (pre): обновляем, пока турнир не начался */
  if (newFighters.length) site = loadSite([...auto.fighters, ...newFighters], feed);
  for (const ev of data.upcoming) {
    const start = ev._start || (ev.date ? Date.parse(ev.date + 'T00:00:00Z') - 24 * 3600e3 : NaN);
    delete ev._start;
    if (!Number.isFinite(start) || now >= start - 3600e3) continue;
    let n = 0;
    for (const f of ev.fights) {
      if (f.result) continue;
      const p = sitePick(site, f);
      if (!p) continue;
      if (!f.pre || f.pre.fav !== p.fav || f.pre.pct !== p.pct || f.pre.method !== p.method) { f.pre = p; n++; }
    }
    if (n) { report.pre.push(`${ev.name}: ${n}`); touch(); }
  }

  /* запись */
  data.upcoming.sort((x, y) => (x.date || '9999').localeCompare(y.date || '9999'));
  data.archive.sort((x, y) => (y.date || '').localeCompare(x.date || ''));
  auto.fighters.push(...newFighters);
  const outFights = JSON.stringify(data, null, 2) + '\n';
  const changed = outFights !== fightsRaw || newFighters.length > 0;
  if (changed && !DRY_RUN) {
    fs.writeFileSync(FIGHTS_FILE, outFights);
    if (newFighters.length) fs.writeFileSync(AUTO_FILE, JSON.stringify(auto, null, 2) + '\n');
  }
  printReport(changed);
}

main().catch((e) => {
  console.error(e);
  report.errors.push(String((e && e.stack) || e));
  try { printReport(false); } catch (_) { /* ignore */ }
  process.exitCode = 1;
});
