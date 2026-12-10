/* =====================================================================
   UFC Predictor — AI Live Sync
   ---------------------------------------------------------------------
   syncLatestUFCData() подтягивает свежий JSON-фид и вливает его в базу:
     1) внешний API (если пользователь подключил URL и ключ) →
     2) локальный фид data/live-feed.json →
     3) встроенная база (последняя сверка — UFC.META.syncedAt).
   Формат фида (version 1):
   {
     "version": 1,
     "syncedAt": "2026-12-05",
     "note": { "ru": "...", "en": "..." },
     "results":  [ { "event": "ufc-335", "a": "id", "b": "id",
                     "result": { "winner": "id"|null, "draw"?: true, "nc"?: true,
                                 "method": { "ru": "...", "en": "..." },
                                 "round": 3, "time": "4:12",
                                 "why"?: { "ru": "...", "en": "..." } } } ],
     "rankings": { "fighter-id": 3 | "C" | "NR" }
   }
   Неизвестные бои и бойцы пропускаются — фид не может сломать базу.
   ===================================================================== */
window.UFC = window.UFC || {};

(function () {
  const S = (UFC.sync = {});
  let C = null;            // { esc, tr, L, onUpdate }
  let busy = false, flash = null, panelOpen = false;

  const CFG_KEY = 'ufc-sync-cfg-v1', STATE_KEY = 'ufc-sync-state-v1';
  const LOCAL_FEED = 'data/live-feed.json';
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } };

  S.config = () => read(CFG_KEY, { apiUrl: '', apiKey: '' });
  S.state = () => read(STATE_KEY, null);

  /* «В один клик»: сохранить URL внешнего API и ключ */
  S.connectApi = (apiUrl, apiKey) => { write(CFG_KEY, { apiUrl: (apiUrl || '').trim(), apiKey: (apiKey || '').trim() }); };
  S.disconnectApi = () => write(CFG_KEY, { apiUrl: '', apiKey: '' });

  const withTimeout = (ms) => { const c = new AbortController(); const t = setTimeout(() => c.abort(), ms); return { signal: c.signal, done: () => clearTimeout(t) }; };

  async function fetchJSON(url, headers) {
    const t = withTimeout(8000);
    try {
      const r = await fetch(url, { headers, cache: 'no-store', signal: t.signal });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } finally { t.done(); }
  }

  /* Вливает фид в UFC.EVENTS / UFC.FIGHTERS. Возвращает число изменений. */
  function applyFeed(feed) {
    if (!feed || feed.version !== 1) throw new Error('bad feed');
    let results = 0, ranks = 0;
    (feed.results || []).forEach((x) => {
      const ev = (UFC.EVENTS || []).find((e) => e.id === x.event);
      const f = ev && ev.fights.find((q) => (q.a === x.a && q.b === x.b) || (q.a === x.b && q.b === x.a));
      if (!f || !x.result || typeof x.result !== 'object') return;
      const r = x.result;
      if (r.winner && r.winner !== f.a && r.winner !== f.b) return;
      const old = f.result || {};
      const changed = Object.keys(r).some((k) => JSON.stringify(old[k]) !== JSON.stringify(r[k]));
      if (!changed) return;
      f.result = Object.assign({ cards: null, stats: null, why: { ru: '', en: '' } }, old, r);
      results++;
      if (ev.fights.every((q) => q.result)) ev.status = 'past';
    });
    const byId = Object.fromEntries((UFC.FIGHTERS || []).map((f) => [f.id, f]));
    Object.entries(feed.rankings || {}).forEach(([id, rank]) => {
      const f = byId[id];
      if (f && (rank === 'C' || rank === 'NR' || rank === 'P' || (Number.isInteger(rank) && rank >= 1 && rank <= 15)) && f.rank !== rank) { f.rank = rank; ranks++; }
    });
    return { results, ranks };
  }

  /**
   * Главная функция синхронизации.
   * @param {{apiUrl?: string, apiKey?: string}} [opts] — по умолчанию берётся сохранённая конфигурация
   * @returns {Promise<{ok:boolean, source:'api'|'local'|'builtin', syncedAt:string, changes:{results:number, ranks:number}, error?:string}>}
   */
  async function syncLatestUFCData(opts) {
    const cfg = Object.assign({}, S.config(), opts || {});
    const attempts = [];
    if (cfg.apiUrl) attempts.push(['api', cfg.apiUrl, cfg.apiKey ? { Authorization: 'Bearer ' + cfg.apiKey, 'X-API-Key': cfg.apiKey } : {}]);
    attempts.push(['local', LOCAL_FEED, {}]);
    let lastErr = null;
    for (const [source, url, headers] of attempts) {
      try {
        const feed = await fetchJSON(url, headers);
        const changes = applyFeed(feed);
        const out = { ok: true, source, syncedAt: feed.syncedAt || UFC.META.syncedAt, changes, note: feed.note || null, at: Date.now() };
        write(STATE_KEY, out);
        return out;
      } catch (e) { lastErr = (source === 'api' ? 'API: ' : '') + (e.name === 'AbortError' ? 'timeout' : e.message); }
    }
    // Фолбэк: встроенная база уже актуальна на дату последней сверки
    const out = { ok: false, source: 'builtin', syncedAt: UFC.META.syncedAt, changes: { results: 0, ranks: 0 }, error: lastErr, at: Date.now() };
    write(STATE_KEY, out);
    return out;
  }
  S.syncLatestUFCData = syncLatestUFCData;
  window.syncLatestUFCData = syncLatestUFCData; // доступна и из консоли

  /* ---------- UI: индикатор в шапке ---------- */
  const monthLabel = (iso) => {
    const d = new Date(iso + 'T12:00:00');
    const s = d.toLocaleDateString(C.tr('ru-RU', 'en-US'), { month: 'long', year: 'numeric' });
    return s.replace(' г.', '').replace(/^./, (c) => c.toUpperCase());
  };

  S.renderBadge = () => {
    const host = document.getElementById('sync');
    if (!host || !C) return;
    const { esc, tr, L } = C;
    const st = S.state();
    const at = (st && st.syncedAt) || UFC.META.syncedAt;
    const cfg = S.config();
    const srcLabel = { api: tr('внешний API', 'external API'), local: tr('локальный фид', 'local feed'), builtin: tr('встроенная база', 'built-in DB') };
    const title = `${tr('Последняя сверка базы', 'Last database check')}: ${at}${st ? ` · ${tr('источник', 'source')}: ${srcLabel[st.source]}` : ''}. ${L(UFC.META.syncNote)}`;
    host.innerHTML = `
      <span class="sync-pill ${busy ? 'scanning' : ''} ${st && !st.ok ? 'warn' : ''}" title="${esc(title)}">
        <i class="sync-dot"></i>
        <span class="sync-txt"><b>AI Live Feed</b><span class="sync-sep"> • </span><span class="sync-state">${busy ? tr('Сканирование…', 'Scanning…') : flash ? esc(flash) : `${tr('Синхронизировано', 'Synced')} (${esc(monthLabel(at))})`}</span></span>
        <span class="sync-scan" aria-hidden="true"></span>
      </span>
      <button type="button" class="sync-btn" data-sync-run ${busy ? 'disabled' : ''} aria-label="${tr('Обновить данные', 'Refresh data')}" title="${tr('Обновить данные', 'Refresh data')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="sync-btn-t">${tr('Обновить данные', 'Refresh data')}</span></button>
      <button type="button" class="sync-gear ${cfg.apiUrl ? 'on' : ''}" data-sync-cfg aria-expanded="${panelOpen}" title="${tr('Подключить внешний API', 'Connect an external API')}">API</button>
      ${panelOpen ? `<div class="sync-panel" role="dialog" aria-label="API">
        <p><b>${tr('Внешний фид данных', 'External data feed')}</b></p>
        <p class="muted small">${tr('JSON-фид в формате version 1 (см. js/sync.js). Ключ хранится только в этом браузере и отправляется в заголовках Authorization / X-API-Key.', 'A version-1 JSON feed (see js/sync.js). The key stays in this browser and is sent as Authorization / X-API-Key headers.')}</p>
        <label>URL<input type="url" data-sync-url placeholder="https://api.example.com/ufc/feed.json" value="${esc(cfg.apiUrl)}"></label>
        <label>${tr('API-ключ', 'API key')}<input type="password" data-sync-key autocomplete="off" value="${esc(cfg.apiKey)}"></label>
        <div class="sync-panel-actions">
          ${cfg.apiUrl ? `<button type="button" class="btn btn-sm btn-ghost" data-sync-off>${tr('Отключить', 'Disconnect')}</button>` : ''}
          <button type="button" class="btn btn-sm" data-sync-save>${tr('Подключить и обновить', 'Connect & refresh')}</button>
        </div>
      </div>` : ''}`;
  };

  async function run() {
    if (busy) return;
    busy = true; flash = null; S.renderBadge();
    const minScan = new Promise((r) => setTimeout(r, 1400)); // чтобы анимацию сканирования было видно
    const [res] = await Promise.all([syncLatestUFCData(), minScan]);
    busy = false;
    const n = res.changes.results + res.changes.ranks;
    flash = res.ok
      ? (n ? C.tr(`Обновлено: ${n}`, `Updated: ${n}`) : C.tr('Данные актуальны', 'Data is up to date'))
      : C.tr('Фид недоступен — локальная база', 'Feed unavailable — local DB');
    S.renderBadge();
    if (n && C.onUpdate) C.onUpdate();
    setTimeout(() => { flash = null; S.renderBadge(); }, 3500);
  }

  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-sync-run]')) { run(); return; }
    if (e.target.closest('[data-sync-cfg]')) { panelOpen = !panelOpen; S.renderBadge(); return; }
    if (e.target.closest('[data-sync-save]')) {
      const host = document.getElementById('sync');
      S.connectApi(host.querySelector('[data-sync-url]').value, host.querySelector('[data-sync-key]').value);
      panelOpen = false; run(); return;
    }
    if (e.target.closest('[data-sync-off]')) { S.disconnectApi(); panelOpen = false; S.renderBadge(); return; }
    if (panelOpen && !e.target.closest('#sync')) { panelOpen = false; S.renderBadge(); }
  });

  S.init = (ctx) => {
    C = ctx;
    S.renderBadge();
    // Тихая синхронизация при старте: локальный фид / API, если подключён
    syncLatestUFCData().then((res) => { if (res.changes.results + res.changes.ranks && C.onUpdate) C.onUpdate(); else S.renderBadge(); });
  };
})();
