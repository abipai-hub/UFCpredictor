/* =====================================================================
   UFC Predictor — карды (предстоящие и прошедшие)
   ---------------------------------------------------------------------
   Данные о боях лежат в src/data/fights.json:
     { version, updatedAt, upcoming: [EVENT], archive: [EVENT] }
   upcoming — предстоящие (по дате), archive — прошедшие (новые сверху).
   Этот файл только загружает JSON; интерфейс (js/app.js) стартует,
   когда данные пришли (UFC.dataReady). Обновляет JSON скрипт
   scripts/update-fights.js (GitHub Actions, .github/workflows/auto-update.yml).

   EVENT
     id, name, date ('YYYY-MM-DD' или null), venue
     status     'upcoming' | 'past'
     confirmed  false — демо-кард, не анонсирован официально (бейдж в UI)
     note       {ru,en} — пояснение к карду (например, деление не объявлено)
     cancelled  [{ a, b, ru, en, date }] — бои, снятые с карда (не удаляются молча)
     fights     порядок не важен: UI сортирует main → co → card → prelim;
                предстоящие карды UI сортирует по дате
   FIGHT
     slot       'main' | 'co' | 'card' (основной кард) | 'prelim' (прелимы)
     a / b      id бойцов (a — красный угол)
     rounds     3 | 5,   title — титульный бой, belt — 'BMF' | 'Interim'
     result     только у прошедших:
                winner (id | null при no contest/ничьей), nc, draw, method {ru,en},
                round, time,
                cards  записки судей ['50-45', ...] или null (не внесены),
                cardsFor  кому судья отдал бой (раздельные решения и ничьи),
                stats  официальная поударная статистика или null — тогда UI
                       честно пишет, что цифр нет (оценок «на глаз» не вносим),
                why    {ru,en} — почему победил (необязательно),
                verifiedBy  ['ESPN', 'ufc.com'] — итог внесён скриптом после
                       совпадения двух источников
     pre        прогноз, который сайт опубликовал ДО боя: { fav: id, pct, method: 'ko'|'sub'|'dec' }.
                Скрипт обновления фиксирует его до начала турнира (git хранит,
                когда он был опубликован); задним числом не пересчитывается.
                Только бои с pre входят в точность модели.
     quotes     [{ who: id, phase: 'pre'|'post', pick?: {ru,en}, ru, text }]
                text — оригинал (EN), ru — перевод для русской версии.
                Цитаты СМОДЕЛИРОВАНЫ для демо и помечаются SIM.

   Бойцы, которых добавил скрипт, лежат в src/data/fighters-auto.json
   (формат — в js/data/fighters-cards.js, UFC._addAutoFighters).
   ===================================================================== */
window.UFC = window.UFC || {};

(function () {
  const getJSON = (url) => fetch(url, { cache: 'no-cache' }).then((r) => {
    if (!r.ok) throw new Error(url + ': HTTP ' + r.status);
    return r.json();
  });
  UFC.EVENTS = [];
  UFC.AUTO_FIGHTERS = [];
  UFC.dataReady = Promise.all([
    getJSON('src/data/fights.json'),
    getJSON('src/data/fighters-auto.json').catch(() => ({ fighters: [] }))
  ]).then(([fights, auto]) => {
    UFC.EVENTS = [...(fights.upcoming || []), ...(fights.archive || [])];
    UFC.FIGHTS_UPDATED = fights.updatedAt || null;
    UFC.AUTO_FIGHTERS = (auto && auto.fighters) || [];
  });
})();
