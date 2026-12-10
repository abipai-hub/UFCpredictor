/* =====================================================================
   UFC Predictor — языки (RU / EN)
   UFC.tr('русский', 'english')  — выбрать строку под текущий язык
   UFC.L({ ru, en })             — то же для объектов справочников
   UFC.setLang('en')             — переключить язык (сохраняется в браузере)
   Переводы данных (заметки, матчапы) лежат в js/data/i18n-en.js.
   ===================================================================== */
window.UFC = window.UFC || {};

(function () {
  let lang = 'ru';
  try { lang = localStorage.getItem('ufc-lang') || 'ru'; } catch (e) { /* storage недоступен — остаёмся на RU */ }
  if (lang !== 'ru' && lang !== 'en') lang = 'ru';

  const listeners = [];
  UFC.getLang = () => lang;
  UFC.tr = (ru, en) => (lang === 'en' ? en : ru);
  UFC.L = (obj) => (obj == null ? '' : typeof obj === 'string' ? obj : obj[lang] ?? obj.ru ?? obj.en ?? '');
  UFC.onLang = (fn) => listeners.push(fn);
  UFC.setLang = (next) => {
    if (next === lang || (next !== 'ru' && next !== 'en')) return;
    lang = next;
    try { localStorage.setItem('ufc-lang', lang); } catch (e) { /* ignore */ }
    document.documentElement.lang = lang;
    listeners.forEach((fn) => fn(lang));
  };
  document.documentElement.lang = lang;

  /* Заметка бойца на текущем языке: EN берётся из UFC.EN_NOTES, иначе — оригинал */
  UFC.noteText = (fighter, idx) => {
    const en = UFC.EN_NOTES && UFC.EN_NOTES[fighter.id];
    return lang === 'en' && en && en[idx] ? en[idx] : fighter.notes[idx][1];
  };
  UFC.matchupText = (m) => {
    const en = UFC.EN_MATCHUPS && UFC.EN_MATCHUPS[m.id];
    return lang === 'en' && en ? { label: en.label || m.label, angle: en.angle, keys: en.keys } : { label: m.label, angle: m.angle, keys: m.keys };
  };
})();
