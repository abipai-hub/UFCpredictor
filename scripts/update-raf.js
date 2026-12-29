#!/usr/bin/env node
/* =====================================================================
   UFC Predictor — автообновление раздела RAF: src/data/raf.json
   ---------------------------------------------------------------------
   Запуск:  node scripts/update-raf.js        (Node 18+, без npm-зависимостей)
   Переменные окружения:
     DRY_RUN=1             только показать изменения, файл не записывать
     RAF_LOOKBACK_DAYS=30  сколько дней после турнира перепроверять его итоги
     RAF_FULL=1            перепроверить все турниры, а не только свежие
     RAF_TODAY=2027-01-24  считать сегодняшним этот день (для проверки)

   Логика перенесена из ручной сборки (raf-tools: parse-off.pl,
   parse-wiki.pl, cross.pl, merge.pl), источники те же:
     официальный сайт — www.realamericanfreestyle.com/events/<slug> (Webflow):
       кард, победитель, счёт, способ и период, страна борца;
     Википедия — статья Real_American_Freestyle (список турниров, таблица
       чемпионов) и статьи турниров (вики-разметка, шаблоны MMAevent bout);
       русские имена — ru-интервики статей борцов.

   Правила:
     • схватка попадает в файл, только если она есть в обоих источниках
       (исключения со сторонним источником — в ручных решениях ниже);
     • победитель пишется только при совпадении источников; счёт, способ
       и период — тоже только при совпадении;
     • записанный итог не меняется: расхождения с ним идут в отчёт,
       недостающие счёт, способ или период дописываются, если совпали;
     • схватка без итога, пропавшая из обоих источников, снимается с карда;
     • новый турнир заводится, только если дата в списке Википедии
       совпала с официальной страницей;
     • чемпион — победитель последнего титульного боя, если таблица
       чемпионов Википедии называет того же борца; дата и число защит —
       только при совпадении с таблицей.
   Всё, что не сверилось, попадает в отчёт (консоль и $GITHUB_STEP_SUMMARY),
   а не в файл.
   ===================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const RAF_FILE = path.join(ROOT, 'src', 'data', 'raf.json');

const on = (v) => !!v && v !== '0' && v !== 'false';
const DRY_RUN = on(process.env.DRY_RUN);
const FULL = on(process.env.RAF_FULL);
const LOOKBACK_DAYS = Number(process.env.RAF_LOOKBACK_DAYS) || 30;

const OFF_EVENTS = 'https://www.realamericanfreestyle.com/events/';
const WIKI = 'https://en.wikipedia.org';
const LEAGUE_PAGE = 'Real_American_Freestyle';
const USER_AGENT = 'UFCPredictorUpdater/1.0 (static fan site data updater)';
const SOURCES = [{ name: 'realamericanfreestyle.com', url: 'https://www.realamericanfreestyle.com/' },
  { name: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Real_American_Freestyle' }];

/* ───────────── ручные решения (из raf-tools/merge.pl, с источниками) ───────────── */
// имя в Википедии → slug борца на официальном сайте
const ALIAS = {
  'Mahamedkhabib Kadzimahamedau': 'mahamedkhabib-kadzimahamadeau', 'Keelon Jimison': 'mugzy',
  'Michael Holston': 'real-tarzann', 'Andriy Yatsenko': 'andrii-yatsenko', 'Amr Reda Hussen': 'amr-reda',
  'Mahmoud Fawzy': 'mahmoud-sebie', 'Patricio Lugo': 'pat-lugo', 'Hayden Zilmer': 'hayden-zillmer',
  'Connor Beebe': 'conor-beebe', 'Michael Vanschenkbrill': 'mike-vanbrill', 'Reineri Andreu': 'reineri-ortega',
  'Zeltzin Hernandez': 'zeltzin-hernandez-guerra', 'Vladimer Gamkrelidze': 'vladimeri-gamkrelidze',
  'Ernazar Akmataliev': 'enazar-akhmataliev', 'Sharabutdin Magomedov': 'sharaputdin-magomedov',
  'Alexander Romanov': 'alexandr-romanov', 'Cayden Henschell': 'cayden-henschel',
  'Zachery Elam': 'zach-elam',
  // Википедия ошибочно пишет Vinesh: официальный сайт и отчёт NWHOF — Sangeeta Phogat
  'Vinesh Phogat': 'sangeeta-phogat',
};
const aliasOf = (name) => (Object.prototype.hasOwnProperty.call(ALIAS, name) ? ALIAS[name] : undefined);
const NO_TITLE = new Set(['sangeeta-phogat']); // не брать статью Википедии из этой схватки
const DISPLAY = { // официальный сайт подписывает прозвищем: [имя, прозвище]
  'mugzy': ['Keelon Jimison', 'Mugzy'], 'mahamedkhabib-kadzimahamadeau': ['Mahamedkhabib Kadzimahamedau', 'Kadik'],
  'real-tarzann': ['Michael Holston', 'Real Tarzann'],
};
// RAF 01 — суббота 30 августа 2025: статья Википедии о турнире и отчёт USA Wrestling
// (официальный сайт и сводный список пишут 29-е)
const DATE_FIX = { raf01: '2025-08-30' };
// у женского минимального веса в таблице чемпионов опечатка (June 23), титульный бой RAF 10 прошёл 13 июня — верим боям;
// женский легчайший: таблица считает владение с титула наилегчайшего веса (RAF 02), по боям — с RAF 08,
// поэтому дату и защиты не показываем
const REIGN_TRUST_BOUTS = new Set(["RAF Women's Strawweight Championship"]);
const REIGN_HIDE = new Set(["RAF Women's Bantamweight Championship"]);
// анонсы, которых нет в Википедии, но есть второй источник
const EXTRA_OK = { 'raf17|wyatt-hendrickson|kyle-snyder': 'https://www.on3.com/pro/news/kyle-snyder-moves-up-to-heavyweight-will-wrestle-wyatt-hendrickson-at-raf-17/' };
// турнир без даты и без статьи в Википедии — официальная страница и новость Fightful;
// нужен только при сборке файла с нуля (если raf.json нет)
const MANUAL_EVENTS = [{ id: 'raf-times-square', name: 'RAF Times Square', season: { ru: 'Лето 2027', en: 'Summer 2027' },
  venue: 'Times Square', loc: 'New York, New York, U.S.', bouts: [],
  src: { off: OFF_EVENTS + 'raf-times-square', news: 'https://www.fightful.com/wrestling/megan-bayne-set-for-2027-jersey-j-cup-raf-coming-to-times-square-more-fight-size/' } }];
// slug официальной страницы, если он не выводится из названия статьи (RAF_19 → raf19, RAF_Abu_Dhabi → raf-abu-dhabi)
const SLUG_FIX = {};
// порядок турниров в merge.pl: от него зависит, какое написание имени и какая статья борца берутся при сборке
const MERGE_ORDER = ['raf01', 'raf02', 'raf03', 'raf04', 'raf05', 'raf06', 'raf07', 'raf08', 'raf09', 'raf10', 'raf11', 'raf12',
  'raf13', 'raf14', 'raf15', 'raf16', 'raf17', 'raf18', 'raf-georgia', 'raf-moscow', 'raf-abu-dhabi'];

/* ───────────── сеть ───────────── */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/* Текст страницы; null — страницы нет (404) */
async function getText(url, tries = 3) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(30000) });
      if (r.status === 404) { await sleep(150); return null; }
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const t = await r.text();
      await sleep(150); // не нагружаем источники
      return t;
    } catch (e) {
      if (i >= tries) throw new Error(`${url} — ${e.message}`);
      await sleep(1500 * i);
    }
  }
}
const rawUrl = (title) => `${WIKI}/w/index.php?title=${encodeURIComponent(title)}&action=raw`;
/* Вики-разметка статьи (перенаправление — один переход); null — статьи нет */
async function wikiRaw(title) {
  const t = await getText(rawUrl(title));
  const m = t && t.match(/^#REDIRECT\s*\[\[([^\]|#]+)/i);
  return m ? getText(rawUrl(m[1].trim().replace(/ /g, '_'))) : t;
}
/* Английская статья → название русской (ru-интервики, с учётом перенаправлений); '' — русской статьи нет */
async function ruTitles(titles) {
  const out = new Map();
  for (let i = 0; i < titles.length; i += 50) {
    const chunk = titles.slice(i, i + 50);
    const norm = new Map(), redir = new Map(), links = new Map();
    let cont = '';
    do {
      const j = JSON.parse(await getText(`${WIKI}/w/api.php?action=query&format=json&formatversion=2&redirects=1`
        + `&prop=langlinks&lllang=ru&lllimit=max&titles=${encodeURIComponent(chunk.join('|'))}${cont}`) || '{}');
      const q = j.query || {};
      (q.normalized || []).forEach((x) => norm.set(x.from, x.to));
      (q.redirects || []).forEach((x) => redir.set(x.from, x.to));
      (q.pages || []).forEach((p) => (p.langlinks || []).forEach((l) => { if (l.lang === 'ru') links.set(p.title, l.title); }));
      cont = j.continue ? Object.entries(j.continue).map(([k, v]) => `&${k}=${encodeURIComponent(v)}`).join('') : '';
    } while (cont);
    for (const t of chunk) { let k = norm.get(t) || t; k = redir.get(k) || k; out.set(t, links.get(k) || ''); }
  }
  return out;
}

/* ───────────── мелочи ───────────── */
const MONTHS = { January: 1, February: 2, March: 3, April: 4, May: 5, June: 6, July: 7, August: 8, September: 9, October: 10, November: 11, December: 12 };
const MON = Object.keys(MONTHS).join('|');
const pad = (n, w = 2) => String(n).padStart(w, '0');
const isoDate = (y, mon, d) => `${pad(+y, 4)}-${pad(MONTHS[mon] || 0)}-${pad(+d)}`;
const ET = 'America/New_York';
const etDate = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: ET, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
const dayNum = (iso) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 864e5;
const addDays = (iso, n) => new Date((dayNum(iso) + n) * 864e5).toISOString().slice(0, 10);
const clone = (x) => JSON.parse(JSON.stringify(x));
const sortKeys = (v) => (Array.isArray(v) ? v.map(sortKeys)
  : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeys(v[k])])) : v);
const same = (x, y) => JSON.stringify(sortKeys(x)) === JSON.stringify(sortKeys(y));
const truthy = (s) => s != null && s !== '' && s !== '0'; // истинность строки как в Perl
const pairKey = (a, b) => [a, b].sort().join('|');
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
/* имя для сравнения: без диакритики, регистра, Jr/Sr и всего, кроме букв (как nn в merge.pl) */
const nn = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
  .replace(/\b(jr|sr)\b/g, '').replace(/[^a-z]/g, '');
const unlink = (s) => s.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1');
const stripRefs = (w) => w.replace(/<ref[^>]*\/>/g, '').replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, '');
const eventName = (label) => (String(label).match(/^(RAF [^:]+)/) || [])[1];
/* статья Википедии ↔ slug официальной страницы: RAF_17 ↔ raf17, RAF_Abu_Dhabi ↔ raf-abu-dhabi */
const idOfWikiKey = (key) => SLUG_FIX[key] || (/^RAF_\d+$/.test(key) ? 'raf' + key.slice(4) : 'raf-' + key.slice(4).toLowerCase().replace(/_/g, '-'));
const wikiKeyOf = (e) => {
  const m = e.src && e.src.wiki && e.src.wiki.match(/\/wiki\/([^?#]+)$/);
  if (m) return decodeURIComponent(m[1]);
  const fix = Object.keys(SLUG_FIX).find((k) => SLUG_FIX[k] === e.id);
  if (fix) return fix;
  return /^raf\d+$/.test(e.id) ? 'RAF_' + e.id.slice(3)
    : 'RAF_' + e.id.replace(/^raf-/, '').split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join('_');
};

/* ───────────── официальная страница турнира (parse-off.pl) ───────────── */
const dec = (s) => String(s ?? '').replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ')
  .replace(/\s+/g, ' ').replace(/^ | $/g, '');
/* Схватки по порядку карда. Поля: [0] турнир, [1] №, [2] слот main/co, [3] категория, [4] титул 1/0,
   [5] slug A, [6] имя A, [7] slug B, [8] имя B, [9] победитель a/b/draw, [10] очки A, [11] очки B,
   [12] способ, [13] период способа, [14] сторона способа, [15] периоды «3-1,2-0,…», [16] тейкдауны,
   [17] страна A, [18] страна B, [19–24] возраст, клуб и родной город A/B */
function parseOff(ev, html) {
  const h = html.replace(/<(svg|script|style)\b[\s\S]*?<\/\1>/g, '');
  const out = [];
  for (const it of h.split('role="listitem" class="w-dyn-item"').slice(1)) {
    const ath = [], seen = new Set();
    for (const m of it.matchAll(/href="\/athletes\/([^"]+)"[^>]*>\s*<div class="[^"]*name[^"]*">([^<]+)</g)) {
      if (seen.has(m[1])) continue;
      seen.add(m[1]); ath.push([m[1], dec(m[2])]);
    }
    if (ath.length < 2) continue;
    const t86 = [...it.matchAll(/<div class="text-block-86[^"]*">([^<]*)<\/div>/g)].map((m) => dec(m[1]));
    const champ = /Championship Match/i.test(it) ? 1 : 0;
    let slot = '', weight = '';
    for (const t of t86) {
      if (/MAIN EVENT/i.test(t)) slot = /CO-MAIN/i.test(t) ? 'co' : 'main';
      else if (!/Championship/i.test(t) && t.length && !weight) weight = t;
    }
    let win = '';
    for (const m of it.matchAll(/div-block-498 (left|right)[^"]*">\s*<div class="text-block-93">\s*([A-Z]+)/g)) {
      if (m[2] === 'WIN') win = m[1] === 'left' ? 'a' : 'b';
      if (m[2] === 'DRAW' && !win) win = 'draw';
    }
    const row = Object.create(null);
    let method, mround, mside;
    for (const r of it.split('class="div-block-466"')) {
      const lm = /text-block-87-copy[^"]*">([^<]*)</.exec(r);
      if (!lm) continue;
      const lab = dec(lm[1]).toLowerCase();
      const left = r.slice(0, lm.index), right = r.slice(lm.index + lm[0].length);
      const As = [...left.matchAll(/text-block-87 right[^"]*">([^<]*)</g)];
      const A = As.length ? As[As.length - 1][1] : undefined;
      const B = (/text-block-87(?!-copy)[^"]*">([^<]*)</.exec(right) || [])[1];
      const mA = (/text-block-91[^"]*">([^<]*)</.exec(left) || [])[1], mB = (/text-block-91[^"]*">([^<]*)</.exec(right) || [])[1];
      if (!(lab in row)) row[lab] = [dec(A), dec(B)];
      if (!method && (truthy(mA) || truthy(mB))) { method = dec(truthy(mA) ? mA : mB); mround = lab; mside = truthy(mA) ? 'a' : 'b'; }
    }
    const g = (l, s) => (row[l] ? row[l][s] : '');
    const rounds = [1, 2, 3].filter((n) => row['round ' + n]).map((n) => row['round ' + n].join('-'));
    out.push([ev, out.length + 1, slot, weight, champ, ath[0][0], ath[0][1], ath[1][0], ath[1][1], win,
      g('total', 0), g('total', 1), method ?? '', mround ?? '', mside ?? '', rounds.join(','), g('takedowns', 0) + '-' + g('takedowns', 1),
      g('country', 0), g('country', 1), g('age', 0), g('age', 1), g('club', 0), g('club', 1), g('hometown', 0), g('hometown', 1)]);
  }
  return out;
}
/* дата турнира на официальной странице — первая «Month D, YYYY» в тексте (как в merge.pl) */
function offDate(html) {
  const m = html.match(new RegExp(`>\\s*(${MON}) (\\d{1,2}), (\\d{4})\\s*<`));
  return m ? isoDate(m[3], m[1], m[2]) : '';
}

/* ───────────── статья турнира в Википедии (parse-wiki.pl) ───────────── */
/* Поля: [0] турнир, [1] №, [2] категория, [3] имя A, [4] имя B, [5] def./vs., [6] способ, [7] счёт,
   [8] период, [9] время, [10] примечание, [11–12] (c) у A/B, [13–14] флаг A/B, [15–16] статья A/B */
function parseWiki(ev, text) {
  const w = stripRefs(text).replace(/<!--[\s\S]*?-->/g, '');
  const out = [];
  for (const mb of w.matchAll(/\{\{MMAevent bout\s*([\s\S]*?)\n\}\}/g)) {
    const body = mb[1].replace(/\{\{(?:nowrap|small)\|([^}]*)\}\}/g, '$1');
    const f = body.split(/\n?\s*\|(?![^\[]*\]\])(?![^{]*\}\})/).map((s) => s.replace(/^\s+|\s+$/g, ''));
    if (f.length && f[0] === '') f.shift();
    const [weight0, a0, sep, b0, method0, period, time, notes0] = Array.from({ length: 8 }, (_, k) => f[k] ?? '');
    const side = [a0, b0].map((t0) => {
      const flag = (t0.match(/\{\{flagicon\|([^}|]+)/) || [])[1] || '';
      const title = (t0.match(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/) || [])[1] || '';
      let t = unlink(t0.replace(/\{\{flagicon\|[^}]*\}\}/g, '')).replace(/\{\{[^}]*\}\}/g, '');
      const c = /\((?:c|ic)\)/.test(t) ? 1 : 0;
      t = t.replace(/\s*\((?:c|ic)\)\s*/g, '').replace(/^\s+|\s+$/g, '');
      return [t, c, flag, title];
    });
    const clean = (s) => unlink(s).replace(/\{\{[^}]*\}\}/g, '').replace(/^\s+|\s+$/g, '');
    const method = clean(method0), notes = clean(notes0), weight = clean(weight0);
    let m = method, score = '';
    const ms = method.match(/^(.*?)\s*\(([^)]*)\)\s*$/);
    if (ms) { m = ms[1]; score = ms[2]; }
    score = score.replace(/[–—−]/g, '-');
    out.push([ev, out.length + 1, weight, side[0][0], side[1][0], sep, m, score, period, time, notes,
      side[0][1], side[1][1], side[0][2], side[1][2], side[0][3], side[1][3]]);
  }
  return out;
}

/* ───────────── статья лиги: список турниров и таблица чемпионов (merge.pl) ───────────── */
function parseEventList(main) {
  const wev = {};
  for (const row of main.split(/\n\|-/)) {
    const lm = row.match(/\[\[(RAF[^\]|]*)\|(RAF[^\]]*)\]\]/);
    if (!lm) continue;
    const [, page, label] = lm;
    let date, dts = false, m;
    if ((m = row.match(/\{\{dts\|(\d{4})\|([A-Za-z]+)\|(\d+)\}\}/))) { date = isoDate(m[1], m[2], m[3]); dts = true; }
    else if ((m = row.match(new RegExp(`\\b(\\d{1,2}) (${MON}) (\\d{4})\\b`)))) date = isoDate(m[3], m[2], m[1]);
    else if ((m = row.match(new RegExp(`\\b(${MON}) (\\d{1,2}), (\\d{4})\\b`)))) date = isoDate(m[3], m[1], m[2]);
    else continue;
    const num = (row.match(/align="?center"?\s*\|\s*(\d+)/) || [])[1];
    // ссылки по порядку: событие, арена, город (+ хвост «, U.S.»)
    const links = [];
    for (const x of row.matchAll(/\[\[([^\]]+)\]\]([^\n|\[]*)/g)) if (!/^RAF/.test(x[1])) links.push([x[1].replace(/^[^|]*\|/, ''), x[2]]);
    wev[page.replace(/ /g, '_')] = { num: truthy(num) ? +num : undefined, label, head: (label.match(/:\s*(.+)$/) || [])[1] || '', date, dts,
      venue: links[0] ? links[0][0] : '', loc: links[1] ? links[1][0] + links[1][1].replace(/\s+$/, '') : '' };
  }
  return wev;
}
function parseChampionTable(main) {
  const t = { M: [], W: [] };
  let sect = '';
  for (const line of main.split('\n')) {
    if (/^=== Women ===/.test(line)) sect = 'W';
    if (/^=== Men ===/.test(line)) sect = 'M';
    if (/^== Wrestler salaries/.test(line)) break;
    const cur = t[sect] && t[sect][t[sect].length - 1];
    let m;
    if ((m = line.match(/^! style="text-align:left;"\|\s*([A-Za-z ]+?)\s*$/)) && !/lb/.test(line)) { if (t[sect]) t[sect].push({ div: m[1] }); }
    else if (!cur) continue;
    else if ((m = line.match(/^! style="text-align:left;"\|\s*(\d+) lb \((\d+) kg\)/))) { cur.lb = +m[1]; cur.kg = +m[2]; }
    else if ((m = line.match(/^\|\s*\{\{flagicon\|[^}]*\}\}\s*(.+)$/))) cur.champ = unlink(m[1]);
    else if ((m = line.match(/^\|\s*([A-Z][a-z]+ \d+, \d{4})\s*$/))) { const [, mm, d2, y2] = m[1].match(/(\w+) (\d+), (\d+)/); cur.since = isoDate(y2, mm, d2); }
    else if ((m = line.match(/^\|\s*(?:align=center\s*\||style="text-align:center;"\s*\|)\s*(\d+)\s*$/))) cur.def = +m[1];
  }
  return t;
}

/* ───────────── категории, способы, титулы, страны, русские имена (merge.pl) ───────────── */
const DIVS = new Map(Object.entries({ 'heavyweight': 'HW', 'light heavyweight': 'LHW', 'cruiserweight': 'CRW', 'middleweight': 'MW',
  'welterweight': 'WW', 'lightweight': 'LW', 'featherweight': 'FW', 'bantamweight': 'BW', 'flyweight': 'FLW', 'strawweight': 'SW',
  'catchweight': 'CATCH', 'openweight': 'OPEN' }));
function divOf(ow, ww) {
  let w = String(truthy(ow) ? ow : truthy(ww) ? ww : '').toLowerCase();
  const women = /^Women/.test(ww || '');
  w = w.replace(/^women['’]s /, '');
  let x = '';
  if (/\s*crossover/.test(w)) { w = w.replace(/\s*crossover/, ''); x = 'X'; }
  w = w.replace(/\s*\(.*/, '').replace(/^\s+|\s+$/g, '');
  const id = DIVS.get(w);
  return id ? (women ? 'W' : '') + id + x : undefined;
}
const catchLbs = (ww) => (String(ww || '').match(/\((\d+)\s*lbs?\.?\)/) || [])[1];
// женские категории: W + код (WBW, WSW, WWW…); WW и WWX — мужской полусредний; как WOMEN в js/raf.js
const isWomenDiv = (d) => /^W(?!WX?$)/.test(d || '');
function methodOff(o) {
  const mk = o[12] || '';
  const [wt, lt] = o[9] === 'a' ? [o[10], o[11]] : [o[11], o[10]];
  if (/TF/.test(mk)) return 'tf';
  if (/FALL|PIN/.test(mk)) return 'fall';
  if (/INJ/.test(mk)) return 'inj';
  if (!/^\d+$/.test(wt || '') || !/^\d+$/.test(lt || '')) return undefined;
  if (wt - lt >= 10) return 'tf';
  return ((o[15] || '').match(/\d+-\d+/g) || []).length === 3 ? 'dec' : undefined;
}
function methodWiki(m) {
  m = m || '';
  if (/^Technical fall/i.test(m)) return 'tf';
  if (/^Fall/i.test(m)) return 'fall';
  if (/^Injury/i.test(m)) return 'inj';
  if (/^Decision/i.test(m)) return 'dec';
  return undefined;
}
function normTitle(t) {
  const m = String(t || '').match(/(RAF .*?Championship)/);
  return m ? m[1].replace(/\b(inaugural|vacant|interim)\s+/gi, '').replace(/Crossover Cruiserweight/, 'Cruiserweight Crossover').replace(/Women’s/, "Women's") : undefined;
}
const TITLE_DIVS = { Heavyweight: 'HW', 'Light Heavyweight': 'LHW', Cruiserweight: 'CRW', Middleweight: 'MW', Welterweight: 'WW',
  Lightweight: 'LW', Featherweight: 'FW', Bantamweight: 'BW', Flyweight: 'FLW', Strawweight: 'SW' };
function titleDiv(t) {
  let n = t.replace(/^RAF (Women's )?/, '').replace(/ Championship$/, ''), x = '';
  if (/ Crossover/.test(n)) { n = n.replace(/ Crossover/, ''); x = 'X'; }
  return (/Women's/.test(t) ? 'W' : '') + (TITLE_DIVS[n] || '?') + x;
}
const CCEQ = new Map();
'PRI,PUR GRC,GRE BHR,BHN,BRN ARE,UAE NLD,NED DEU,GER BGR,BUL HRV,CRO CHE,SUI PRT,POR IRN,IRI MNG,MGL PHL,PHI'.split(' ')
  .forEach((g) => { const c = g.split(','); c.forEach((x) => CCEQ.set(x, c[0])); });
const cck = (c) => CCEQ.get(c) || c;
/* страна: только если официальный сайт и Википедия совпали хотя бы раз и нигде не спорят */
function countryOf(pairs) {
  const agree = new Set(), dis = new Set();
  for (const [o, k] of pairs) { if (!truthy(o) || !truthy(k)) continue; if (cck(o) === cck(k)) agree.add(o); else dis.add(`${o}/${k}`); }
  if (agree.size === 1 && !dis.size) return { cc: [...agree][0] };
  return dis.size || agree.size > 1 ? { note: [...agree, ...dis].join(', ') } : {};
}
/* «Садулаев, Абдулрашид Булачевич» → «Абдулрашид Садулаев» */
function ruName(r) {
  r = r.replace(/\s*\([^)]*\)\s*$/, '');
  const m = r.match(/^([^,]+),\s*(.+)$/);
  if (!m) return r;
  let g = m[2].split(/\s+/);
  while (g.length && g[g.length - 1] === '') g.pop();
  if (g.length >= 2 && /(вич|вна|ична|оглы|кызы|ович|евич|овна|евна)$/.test(g[g.length - 1])) g = [g[0]];
  return [...g, m[1]].join(' ');
}

/* ───────────── сверка источников по турнирам (основной цикл merge.pl) ───────────── */
function buildFresh(jobs, today) {
  const W = {}, events = new Map();
  for (const j of jobs) {
    const offB = parseOff(j.id, j.html), wikB = j.wiki ? parseWiki(j.wkey, j.wiki) : [];
    const name = (j.meta && eventName(j.meta.label)) || (j.base && j.base.name) || j.id;
    let wdate = j.meta ? j.meta.date : undefined, odate = offDate(j.html);
    const F = { id: j.id, name, meta: j.meta, offB, wikB, wikiExists: j.wiki != null, bouts: [], notes: [], known: [], noWin: new Map(), offOnly: [], wikiOnly: [] };
    if (j.meta && DATE_FIX[j.id]) {
      F.known.push(`${name}: дата ${DATE_FIX[j.id]} — статья о турнире и отчёт USA Wrestling (в списке Википедии ${wdate}, на официальном сайте ${odate || '—'})`);
      wdate = odate = DATE_FIX[j.id];
    }
    Object.assign(F, { wdate, odate });
    const date = j.meta ? wdate : j.base && j.base.date;
    F.upcoming = !date || date > today;
    const slugOf = (nm, ob) => aliasOf(nm) || (nn(ob[6]) === nn(nm) ? ob[5] : nn(ob[8]) === nn(nm) ? ob[7] : undefined);
    const used = new Set();
    for (const ob of offB) {
      const a = ob[5], b = ob[7];
      const wb = wikB.find((x) => { const s1 = slugOf(x[3], ob), s2 = slugOf(x[4], ob); return s1 && s2 && ((s1 === a && s2 === b) || (s1 === b && s2 === a)); });
      let src;
      if (!wb) {
        src = EXTRA_OK[`${j.id}|${a}|${b}`];
        if (!src) { F.offOnly.push(ob); continue; }
        F.known.push(`${name}: ${ob[6]} — ${ob[8]} — схватки нет в Википедии, второй источник: ${src}`);
      } else used.add(wb[1]);
      for (const [si, ni, ci] of [[5, 6, 17], [7, 8, 18]]) {
        const slug = ob[si], w = W[slug] || (W[slug] = { id: slug, cc: [] });
        const dn = DISPLAY[slug];
        w.name = dn ? dn[0] : ob[ni];
        if (dn) w.nick = dn[1];
        if (wb) {
          const ws = slugOf(wb[3], ob) === slug ? 0 : 1;
          const wtitle = wb[15 + ws] || '';
          if (wtitle && !NO_TITLE.has(slug) && w.title == null) w.title = wtitle;
          w.cc.push([ob[ci] || '', wb[13 + ws] || '']);
        } else w.cc.push([ob[ci] || '', '']);
      }
      const bout = { a, b };
      const div = divOf(ob[3], wb ? wb[2] : '');
      if (div) bout.div = div; else F.notes.push(`${name}: категория не определена — ${ob[6]} / ${ob[8]} (${ob[3]} / ${wb ? wb[2] : ''})`);
      const lbs = catchLbs(wb ? wb[2] : '');
      if (truthy(lbs)) bout.lbs = +lbs;
      if (ob[2]) bout.slot = ob[2];
      if (src) bout.src = src;
      // титул: отметка официального сайта + примечание Википедии
      const tn = wb ? normTitle(wb[10]) : undefined;
      if (ob[4] && (tn || !wb)) bout.title = tn ?? 1;
      else if (!!ob[4] !== !!tn) F.notes.push(`${name}: титул не совпал — ${ob[6]} / ${ob[8]} (официальный сайт: ${ob[4] ? 'бой за пояс' : 'нет'}, Википедия: ${tn || 'нет'})`);
      if (!F.upcoming) {
        const ow = ob[9] === 'a' ? a : ob[9] === 'b' ? b : '';
        const ww = wb && wb[5] === 'def.' ? slugOf(wb[3], ob) : '';
        if (!ow || !ww || ow !== ww) F.noWin.set(pairKey(a, b), `официальный сайт: ${ow ? (ow === a ? ob[6] : ob[8]) : 'нет'}, Википедия: ${ww ? (ww === a ? ob[6] : ob[8]) : wb ? 'нет' : 'схватки нет'}`);
        else {
          const r = { w: ow === a ? 'a' : 'b' };
          const [wt, lt] = ob[9] === 'a' ? [ob[10], ob[11]] : [ob[11], ob[10]];
          const mo = methodOff(ob), mw = methodWiki(wb[6]);
          if (mo && mw && mo === mw) r.m = mo;
          if ((wb[7] || '') !== '' && `${wt}-${lt}` === wb[7]) r.s = [+wt, +lt];
          if (r.m && r.m !== 'dec') { const op = (ob[13] || '').match(/(\d)/); if (op && op[1] === (wb[8] || '')) r.p = +op[1]; }
          bout.res = r;
        }
      }
      F.bouts.push(bout);
    }
    F.wikiOnly = wikB.filter((wb) => !used.has(wb[1]));
    F.offPairs = new Set(offB.map((o) => pairKey(o[5], o[7])));
    F.offName = new Map(offB.flatMap((o) => [[o[5], o[6]], [o[7], o[8]]]));
    events.set(j.id, F);
  }
  return { W, events };
}

/* ───────────── отчёт ───────────── */
const report = { events: [], results: [], bouts: [], cancelled: [], wrestlers: [], champions: [], unverified: [], conflicts: [], known: [], errors: [] };
let totals = '';
function printReport(changed) {
  const sec = (title, list) => (list.length ? `\n### ${title}\n` + list.map((x) => `- ${x}`).join('\n') + '\n' : '');
  const md = `## Обновление RAF · ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC${DRY_RUN ? ' · DRY RUN' : ''}\n`
    + (changed ? '' : '\nИзменений нет.\n') + (totals ? `\n${totals}\n` : '')
    + sec('Новые турниры и даты', report.events)
    + sec('Итоги внесены (официальный сайт и Википедия совпали)', report.results)
    + sec('Карды: новые схватки и изменения', report.bouts)
    + sec('Сняты с карда (нет ни на официальном сайте, ни в Википедии)', report.cancelled)
    + sec('Борцы', report.wrestlers)
    + sec('Чемпионы', report.champions)
    + sec('Не сверено — в файл не записано', report.unverified)
    + sec('Расходится с записанным — оставлено как было', report.conflicts)
    + sec('Ошибки источников', report.errors)
    + (report.known.length ? `\n<details><summary>Ручные решения из merge.pl (${report.known.length})</summary>\n\n`
      + report.known.map((x) => `- ${x}`).join('\n') + '\n\n</details>\n' : '');
  console.log(md);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md);
}
const METHOD_RU = { dec: 'по очкам', tf: 'тех. превосходство', fall: 'туше', inj: 'травма соперника' };
function resultText(b, nm) {
  const r = b.res, [w, l] = r.w === 'a' ? [b.a, b.b] : [b.b, b.a];
  const bits = [METHOD_RU[r.m], r.s && `${r.s[0]}–${r.s[1]}`, r.p && `${r.p}-й период`].filter(Boolean);
  return `победа ${nm(w)} над ${nm(l)}${bits.length ? ` (${bits.join(', ')})` : ''}`;
}
const boutChange = {
  div: (o, v) => `категория ${o || '—'} → ${v || '—'}`,
  lbs: (o, v) => `вес ${o || '—'} → ${v || '—'} lb`,
  slot: (o, v) => `слот ${o || 'кард'} → ${v || 'кард'}`,
  src: (o, v) => (v ? `второй источник: ${v}` : 'схватка появилась в Википедии'),
  title: (o, v) => (v ? `бой за пояс: ${v === 1 ? 'да' : v}` : 'больше не бой за пояс'),
};

/* ───────────── сведение с записанным файлом ───────────── */
const BOUT_KEYS = ['a', 'b', 'div', 'lbs', 'slot', 'src', 'title', 'res'];

function newEvent(F, j) {
  if (!F.meta) return null;
  if (!F.odate || F.odate !== F.wdate) {
    report.unverified.push(`${F.name}: новый турнир не заведён — дата в списке Википедии ${F.wdate}, на официальной странице ${F.odate || 'не найдена'}`);
    return null;
  }
  const E = { id: F.id, name: F.name, date: F.wdate, venue: F.meta.venue, loc: F.meta.loc, src: { off: OFF_EVENTS + F.id }, bouts: [] };
  if (F.wikiExists) E.src.wiki = `${WIKI}/wiki/${j.wkey}`;
  if (F.meta.num) E.num = F.meta.num;
  if (F.meta.head) E.head = F.meta.head;
  return E;
}

/* дата, место и подзаголовок — по списку Википедии, как при ручной сборке; дата — только если совпала с официальной */
function updateEventMeta(E, F, j, today) {
  const past = !!E.date && E.date <= today;
  if (F.wikiExists && E.src && !E.src.wiki) { E.src.wiki = `${WIKI}/wiki/${j.wkey}`; report.events.push(`${E.name}: появилась статья в Википедии`); }
  if (!F.meta) return;
  const verified = !!F.odate && F.odate === F.wdate;
  if (!E.date) {
    if (verified) { E.date = F.wdate; delete E.season; report.events.push(`${E.name}: дата ${E.date} (Википедия и официальный сайт)`); }
    else report.unverified.push(`${E.name}: дата не сверена — в списке Википедии ${F.wdate}, на официальной странице ${F.odate || 'не найдена'}`);
  } else if (E.date !== F.wdate || (F.odate && F.odate !== E.date)) {
    if (!past && verified) { report.events.push(`${E.name}: дата ${E.date} → ${F.wdate} (Википедия и официальный сайт)`); E.date = F.wdate; }
    else report[past ? 'conflicts' : 'unverified'].push(`${E.name}: дата в файле ${E.date}, в списке Википедии ${F.wdate}, на официальной странице ${F.odate || 'не найдена'}`);
  }
  const want = { name: F.name, venue: F.meta.venue, loc: F.meta.loc, num: F.meta.num || undefined, head: F.meta.head || undefined };
  const label = { name: 'название', venue: 'арена', loc: 'город', num: 'номер в списке', head: 'подзаголовок' };
  for (const [k, v] of Object.entries(want)) {
    if (E[k] === v || (!v && E[k] == null)) continue;
    if (past) { report.conflicts.push(`${E.name}: ${label[k]} в файле «${E[k] ?? ''}», в Википедии «${v ?? ''}»`); continue; }
    report.events.push(`${E.name}: ${label[k]} «${E[k] ?? '—'}» → «${v ?? '—'}» (Википедия)`);
    if (v === undefined || v === '') delete E[k]; else E[k] = v;
  }
}

function mergeBouts(E, F, isNew, nm) {
  const fresh = new Map(F.bouts.map((b) => [pairKey(b.a, b.b), b]));
  const healthy = F.offB.length > 0 && F.wikB.length > 0;
  const ident = (name, slug) => aliasOf(name) === slug || [nm(slug), F.offName.get(slug)].some((x) => x && nn(x) === nn(name));
  const inWiki = (a, b) => F.wikB.some((x) => (ident(x[3], a) && ident(x[4], b)) || (ident(x[3], b) && ident(x[4], a)));
  if (!isNew && E.bouts.length && !F.offB.length) report.errors.push(`${E.name}: на официальной странице не найдено ни одной схватки — разметка изменилась? Кард не трогаем`);
  if (!isNew && E.bouts.length && F.wikiExists && !F.wikB.length) report.errors.push(`${E.name}: в статье Википедии не найдено ни одной схватки — кард не трогаем`);
  const anyRes = E.bouts.some((b) => b.res);
  const kept = [], baseKeys = new Set();
  for (const bb of E.bouts) {
    const k = pairKey(bb.a, bb.b), fb = fresh.get(k);
    const who = `${E.name}: ${nm(bb.a)} — ${nm(bb.b)}`;
    const where = () => (!healthy ? 'источник не разобран' : F.offPairs.has(k) ? 'нет в Википедии' : inWiki(bb.a, bb.b) ? 'нет на официальном сайте' : 'нет ни в одном источнике');
    baseKeys.add(k);
    if (bb.res) { kept.push(bb); checkResult(bb, fb, who, where, nm); continue; }
    if (fb) { kept.push(applyFresh(bb, fb, who, nm)); continue; }
    if (healthy && !F.offPairs.has(k) && !inWiki(bb.a, bb.b)) { report.cancelled.push(who); continue; }
    kept.push(bb);
    report.unverified.push(`${who}: ${where()} — схватка оставлена как была`);
  }
  const added = F.bouts.filter((b) => !baseKeys.has(pairKey(b.a, b.b))).map(clone);
  for (const nb of added) {
    if (!isNew) report.bouts.push(`${E.name}: новая схватка ${nm(nb.a)} — ${nm(nb.b)}${nb.slot ? ` (${nb.slot === 'main' ? 'главный бой' : 'соглавный бой'})` : ''}${nb.title ? ' — бой за пояс' : ''}`);
    if (nb.res) report.results.push(`${E.name}: ${resultText(nb, nm)}`);
  }
  // порядок: у карда без итогов — как на официальном сайте, иначе — записанный;
  // остальные схватки встают за своим соседом по прежнему (или официальному) порядку
  const key = (b) => pairKey(b.a, b.b);
  const insertAfterNeighbour = (out, item, order) => {
    const idx = order.findIndex((b) => key(b) === key(item));
    let pos = 0;
    for (let i = idx - 1; i >= 0; i--) { const p = out.findIndex((b) => key(b) === key(order[i])); if (p >= 0) { pos = p + 1; break; } }
    out.splice(pos, 0, item);
  };
  let out;
  if (!anyRes) {
    const byKey = new Map([...kept, ...added].map((b) => [key(b), b]));
    out = F.bouts.map((b) => byKey.get(key(b))).filter(Boolean);
    for (const b of kept) if (!fresh.has(key(b))) insertAfterNeighbour(out, b, E.bouts);
  } else {
    out = kept.slice();
    for (const nb of added) insertAfterNeighbour(out, nb, F.bouts);
  }
  E.bouts = out;
  // что осталось несверенным в этом турнире
  for (const ob of F.offOnly) if (!baseKeys.has(pairKey(ob[5], ob[7]))) report.unverified.push(`${E.name}: ${ob[6]} — ${ob[8]} — только на официальном сайте, не добавлена`);
  for (const wb of F.wikiOnly) {
    const inBase = E.bouts.some((b) => (ident(wb[3], b.a) && ident(wb[4], b.b)) || (ident(wb[3], b.b) && ident(wb[4], b.a)));
    if (!inBase) report.unverified.push(`${E.name}: ${wb[3]} — ${wb[4]} — только в Википедии, не добавлена`);
  }
  if (!F.upcoming) for (const b of E.bouts) if (!b.res && F.noWin.has(pairKey(b.a, b.b))) report.unverified.push(`${E.name}: ${nm(b.a)} — ${nm(b.b)}: победитель не сверен (${F.noWin.get(pairKey(b.a, b.b))})`);
  F.notes.forEach((x) => report.unverified.push(x));
  F.known.forEach((x) => report.known.push(x));
}

/* схватка без итога: всё берём из свежей сверки */
function applyFresh(bb, fb, who, nm) {
  const x = clone(bb), ch = [];
  for (const k of BOUT_KEYS) {
    if (same(x[k], fb[k])) continue;
    if (boutChange[k]) ch.push(boutChange[k](x[k], fb[k]));
    if (fb[k] === undefined) delete x[k]; else x[k] = clone(fb[k]);
  }
  if (ch.length) report.bouts.push(`${who}: ${ch.join(', ')}`);
  if (x.res) report.results.push(`${who.split(':')[0]}: ${resultText(x, nm)}`);
  return x;
}

/* записанный итог не меняем: дописываем недостающее, если совпало, а расхождения — в отчёт */
function checkResult(bb, fb, who, where, nm) {
  if (!fb) { report.conflicts.push(`${who}: записан итог, а схватка не сверяется (${where()})`); return; }
  for (const [k, label] of [['title', 'титул'], ['div', 'категория']]) {
    if (!same(bb[k], fb[k])) report.conflicts.push(`${who}: ${label} в файле ${bb[k] ?? '—'}, в источниках ${fb[k] ?? '—'}`);
  }
  if (!fb.res) { report.conflicts.push(`${who}: записан итог, а сейчас победитель в источниках не совпадает или не указан`); return; }
  const winB = bb.res.w === 'a' ? bb.a : bb.b, winF = fb.res.w === 'a' ? fb.a : fb.b;
  if (winB !== winF) { report.conflicts.push(`${who}: победитель в файле ${nm(winB)}, в источниках ${nm(winF)}`); return; }
  const add = [];
  const fill = (k, txt) => {
    if (fb.res[k] === undefined) return true;
    if (bb.res[k] === undefined) { bb.res[k] = clone(fb.res[k]); add.push(txt(fb.res[k])); return true; }
    if (same(bb.res[k], fb.res[k])) return true;
    report.conflicts.push(`${who}: ${txt(bb.res[k])} в файле, ${txt(fb.res[k])} в источниках`);
    return false;
  };
  const mOk = fill('m', (v) => METHOD_RU[v] || v);
  fill('s', (v) => `счёт ${v[0]}–${v[1]}`);
  if (mOk && bb.res.m && bb.res.m !== 'dec') fill('p', (v) => `${v}-й период`);
  if (add.length) report.results.push(`${who}: дополнен итог — ${add.join(', ')}`);
}

/* чемпионы: последний титульный бой в каждой категории + сверка с таблицей Википедии */
function computeChampions(data, table) {
  const titleb = [];
  for (const e of data.events) for (const b of e.bouts) {
    if (b.res && b.title && e.date) titleb.push({ ev: e.id, date: e.date, title: b.title, win: b.res.w === 'a' ? b.a : b.b });
  }
  titleb.sort((x, y) => (x.date < y.date ? -1 : x.date > y.date ? 1 : 0));
  const reign = new Map();
  for (const t of titleb) {
    const cur = reign.get(t.title);
    if (cur && cur.id === t.win) cur.def++; else reign.set(t.title, { id: t.win, since: t.date, ev: t.ev, def: 0 });
  }
  const out = [];
  for (const sx of ['M', 'W']) for (const c of table[sx]) {
    const title = `RAF ${sx === 'W' ? "Women's " : ''}${c.div} Championship`;
    const r = reign.get(title);
    if (!r) { report.unverified.push(`чемпион: нет титульных боёв для «${title}»`); continue; }
    const w = data.wrestlers[r.id] || { name: r.id };
    const ch = { title, div: titleDiv(title), id: r.id };
    const ok = nn(w.name) === nn(c.champ || '') || aliasOf(c.champ || '') === r.id;
    if (!ok) report.unverified.push(`чемпион «${title}»: по боям ${w.name}, в таблице Википедии ${c.champ || '—'} — не показываем`);
    if (REIGN_HIDE.has(title)) {
      if (ok) out.push(ch);
      report.known.push(`чемпион «${title}»: дату и защиты не показываем (источники считают по-разному)`);
      continue;
    }
    let since = c.since;
    if (REIGN_TRUST_BOUTS.has(title)) {
      if (since !== r.since) report.known.push(`чемпион «${title}»: дата по боям ${r.since} (в таблице Википедии ${since || '—'} — опечатка)`);
      since = r.since;
    }
    if (r.since === (since || '')) { ch.since = r.since; ch.ev = r.ev; }
    else if (ok) report.unverified.push(`чемпион «${title}»: с ${r.since} по боям, с ${since || '?'} по таблице Википедии — дату не показываем`);
    if (c.def != null && r.def === c.def) ch.def = r.def;
    else if (ok) report.unverified.push(`чемпион «${title}»: защит по боям ${r.def}, по таблице Википедии ${c.def ?? '?'} — число не показываем`);
    if (ok) out.push(ch);
  }
  return out;
}

/* ───────────── основной сценарий ───────────── */
async function main() {
  const today = /^\d{4}-\d{2}-\d{2}$/.test(process.env.RAF_TODAY || '') ? process.env.RAF_TODAY : etDate(Date.now());
  const exists = fs.existsSync(RAF_FILE);
  const base = exists ? JSON.parse(fs.readFileSync(RAF_FILE, 'utf8'))
    : { version: 1, updatedAt: '', sources: SOURCES, champions: [], events: clone(MANUAL_EVENTS), wrestlers: {} };
  const data = clone(base);
  data.events = data.events || []; data.wrestlers = data.wrestlers || {}; data.champions = data.champions || [];
  data.events.forEach((e) => { e.bouts = e.bouts || []; });

  /* 1. Статья лиги: список турниров и таблица чемпионов — без неё ничего не меняем */
  let league = null;
  try { league = await wikiRaw(LEAGUE_PAGE); } catch (e) { report.errors.push(`Википедия, ${LEAGUE_PAGE}: ${e.message}`); }
  if (!league) {
    if (!report.errors.length) report.errors.push(`Википедия: нет статьи ${LEAGUE_PAGE}`);
    printReport(false);
    return;
  }
  const leagueText = stripRefs(league).replace(/<!--[\s\S]*?-->/g, '');
  const list = parseEventList(leagueText);
  const table = parseChampionTable(leagueText);

  /* 2. Какие турниры проверять: предстоящие и недавние, с несверенными схватками, новые из списка */
  const jobs = [];
  for (const e of data.events) {
    const recent = !e.date || e.date >= addDays(today, -LOOKBACK_DAYS);
    if (FULL || recent || e.bouts.some((b) => !b.res)) jobs.push({ id: e.id, wkey: wikiKeyOf(e), base: e });
  }
  const known = new Set(data.events.map((e) => e.id));
  for (const [key, m] of Object.entries(list)) {
    const id = idOfWikiKey(key);
    if (!known.has(id) && m.dts && m.num && !jobs.some((j) => j.id === id)) jobs.push({ id, wkey: key, base: null }); // строка таблицы турниров
  }
  jobs.forEach((j) => { j.meta = list[j.wkey] || null; });
  const rank = (j) => (MERGE_ORDER.includes(j.id) ? MERGE_ORDER.indexOf(j.id) : MERGE_ORDER.length);
  const jdate = (j) => (j.meta && j.meta.date) || (j.base && j.base.date) || '9999';
  jobs.sort((x, y) => rank(x) - rank(y) || cmp(jdate(x), jdate(y)) || cmp(x.id, y.id));

  /* 3. Страницы турниров: официальная и статья Википедии */
  for (const j of jobs) {
    const label = (j.base && j.base.name) || (j.meta && eventName(j.meta.label)) || j.id;
    try {
      j.html = await getText(OFF_EVENTS + j.id);
      if (j.html != null && /<title>\s*Not Found/i.test(j.html)) j.html = null;
      if (j.html == null) {
        if (j.base) report.errors.push(`${label}: нет официальной страницы ${OFF_EVENTS + j.id} — турнир не обновлялся`);
        else report.unverified.push(`${label}: есть в списке Википедии, но нет официальной страницы ${OFF_EVENTS + j.id} — турнир не заведён`);
        j.skip = true;
        continue;
      }
      j.wiki = await wikiRaw(j.wkey);
      if (j.wiki == null && j.base && j.base.src && j.base.src.wiki) { report.errors.push(`${label}: в Википедии нет статьи ${j.wkey} — турнир не обновлялся`); j.skip = true; }
    } catch (e) { report.errors.push(`${label}: ${e.message} — турнир не обновлялся`); j.skip = true; }
  }
  const ok = jobs.filter((j) => !j.skip);
  const fresh = buildFresh(ok, today);
  const nm = (id) => (data.wrestlers[id] && data.wrestlers[id].name) || (fresh.W[id] && fresh.W[id].name) || id;

  /* 4. Сведение с файлом */
  for (const j of ok) {
    const F = fresh.events.get(j.id);
    let E = data.events.find((e) => e.id === j.id);
    const isNew = !E;
    if (isNew) { E = newEvent(F, j); if (!E) continue; data.events.push(E); }
    else updateEventMeta(E, F, j, today);
    mergeBouts(E, F, isNew, nm);
    if (isNew) report.events.push(`${E.name} — ${E.date}, ${[E.venue, E.loc].filter(Boolean).join(', ')}: схваток ${E.bouts.length}`);
  }
  data.events = data.events.map((e, i) => [e, i])
    .sort(([x, i], [y, k]) => cmp(x.date || '9999', y.date || '9999') || i - k).map(([e]) => e);

  /* 5. Борцы: новые — по свежей сверке, без схваток — убираем; рекорды — по итогам в файле */
  const used = new Set();
  data.events.forEach((e) => e.bouts.forEach((b) => { used.add(b.a); used.add(b.b); }));
  const newIds = [...used].filter((id) => !data.wrestlers[id]).sort();
  const titles = [...new Set(newIds.map((id) => fresh.W[id] && fresh.W[id].title).filter(Boolean))];
  let ru = new Map();
  if (titles.length) {
    try { ru = await ruTitles(titles); } catch (e) {
      report.errors.push(`Википедия, русские статьи борцов: ${e.message} — файл не обновлялся, повтор при следующем запуске`);
      printReport(false);
      return;
    }
  }
  for (const id of newIds) {
    const f = fresh.W[id] || { name: id, cc: [] };
    const w = { name: f.name };
    if (f.nick) w.nick = f.nick;
    const r = f.title && ru.get(f.title);
    if (r) w.ru = ruName(r);
    const c = countryOf(f.cc);
    if (c.cc) w.cc = c.cc; else if (c.note) report.unverified.push(`${f.name}: страна не сверена — ${c.note}`);
    data.wrestlers[id] = w;
    report.wrestlers.push(`новый: ${f.name}${w.ru ? ` — ${w.ru} (русская Википедия)` : ' — русской статьи нет, имя латиницей'}${w.cc ? `, ${w.cc}` : ''}`);
  }
  for (const id of Object.keys(data.wrestlers)) {
    if (!used.has(id)) { report.wrestlers.push(`${data.wrestlers[id].name}: схваток не осталось — убран`); delete data.wrestlers[id]; }
  }
  const rec = {}, women = new Set();
  for (const e of data.events) for (const b of e.bouts) {
    if (isWomenDiv(b.div)) { women.add(b.a); women.add(b.b); }
    if (!b.res) continue;
    const [w, l] = b.res.w === 'a' ? [b.a, b.b] : [b.b, b.a];
    (rec[w] || (rec[w] = [0, 0]))[0]++;
    (rec[l] || (rec[l] = [0, 0]))[1]++;
  }
  for (const [id, w] of Object.entries(data.wrestlers)) { w.rec = rec[id] || [0, 0]; if (women.has(id)) w.w = 1; }

  /* 6. Чемпионы */
  if (!table.M.length && !table.W.length) report.errors.push('Википедия: таблица чемпионов не разобрана — чемпионы оставлены как были');
  else {
    const champs = computeChampions(data, table);
    const was = new Map(data.champions.map((c) => [c.title, c]));
    for (const c of champs) {
      const o = was.get(c.title);
      if (!o) report.champions.push(`${c.title}: ${nm(c.id)}${c.since ? ` с ${c.since}` : ''}`);
      else if (o.id !== c.id) report.champions.push(`${c.title}: ${nm(o.id)} → ${nm(c.id)}${c.since ? ` с ${c.since}` : ''}`);
      else if (!same(o, c)) report.champions.push(`${c.title}: ${nm(c.id)} — защит ${o.def ?? '—'} → ${c.def ?? '—'}, с ${o.since || '—'} → ${c.since || '—'}`);
    }
    for (const o of data.champions) if (!champs.some((c) => c.title === o.title)) report.champions.push(`${o.title}: ${nm(o.id)} — больше не показываем (по боям и по таблице Википедии не совпадает)`);
    data.champions = champs;
  }

  /* 7. Запись */
  const strip = (d) => { const c = clone(d); delete c.updatedAt; return JSON.stringify(sortKeys(c)); };
  const changed = strip(data) !== strip(base);
  if (changed) data.updatedAt = today;
  const nb = data.events.reduce((s, e) => s + e.bouts.length, 0), nr = data.events.reduce((s, e) => s + e.bouts.filter((b) => b.res).length, 0);
  totals = `Турниров: ${data.events.length} · схваток: ${nb} (с итогом ${nr}) · борцов: ${Object.keys(data.wrestlers).length} · чемпионов: ${data.champions.length} · проверено турниров: ${ok.length}`;
  if (changed && !DRY_RUN) fs.writeFileSync(RAF_FILE, JSON.stringify(sortKeys(data), null, 2) + '\n');
  printReport(changed);
}

if (require.main === module) {
  main().catch((e) => {
    console.error(e);
    report.errors.push(String((e && e.stack) || e));
    try { printReport(false); } catch (_) { /* ignore */ }
    process.exitCode = 1;
  });
} else {
  module.exports = { main, parseOff, parseWiki, parseEventList, parseChampionTable, offDate, ruName, divOf, normTitle };
}
