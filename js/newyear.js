/* =====================================================================
   UFC Predictor — новогодний режим
   • снег: PixelSnow из React Bits (js/vendor/pixel-snow.js, WebGL2)
   • плавный скролл: Lenis (js/vendor/lenis.min.js)
   • анимации: GSAP + ScrollTrigger (js/vendor/gsap.min.js)
   Снег можно выключить кнопкой-снежинкой в шапке (выбор запоминается).
   Подключается в index.html до js/app.js. Если какой-то библиотеки нет,
   соответствующая часть просто пропускается — сайт работает как раньше.
   ===================================================================== */
window.UFC = window.UFC || {};

(function () {
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gsap = window.gsap;
  const tr = (ru, en) => (UFC.tr ? UFC.tr(ru, en) : ru);
  const SNOWFLAKE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 4l3 3 3-3M9 20l3-3 3 3M4.5 10.5L8.6 9 7.6 5.2M19.5 13.5L15.4 15l1 3.8M4.5 13.5L8.6 15l-1 3.8M19.5 10.5L15.4 9l1-3.8"/></svg>';

  /* ---------------- Lenis: плавный скролл ---------------- */
  let lenis = null;
  if (window.Lenis && !reduce) {
    lenis = new window.Lenis({
      duration: 1.1,
      smoothWheel: true,
      // внутри модалок и выпадашек — обычный скролл
      prevent: (node) => !!(node.closest && node.closest('.picker, .sync-panel, [data-lenis-prevent]'))
    });
    UFC.lenis = lenis;

    if (gsap) {
      if (window.ScrollTrigger) {
        gsap.registerPlugin(window.ScrollTrigger);
        lenis.on('scroll', window.ScrollTrigger.update);
      }
      gsap.ticker.add((time) => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }

    // выбор бойца открывает модалку и вешает body.no-scroll — на это время останавливаем Lenis
    new MutationObserver(() => {
      if (document.body.classList.contains('no-scroll')) lenis.stop(); else lenis.start();
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }

  /* Прокрутка наверх при смене страницы (вызывается из app.js) */
  UFC.scrollTop = () => {
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
    else window.scrollTo(0, 0);
  };

  /* ---------------- снег ---------------- */
  let snowOn = true;
  try { snowOn = localStorage.getItem('ufc-snow') !== 'off'; } catch (e) { /* ignore */ }
  let snow = null;
  const snowEl = document.createElement('div');
  snowEl.className = 'ny-snow';
  snowEl.setAttribute('aria-hidden', 'true');
  document.body.appendChild(snowEl);

  function startSnow() {
    if (reduce || !window.PixelSnow) return;
    if (!snow) {
      snow = window.PixelSnow.mount(snowEl, {
        color: '#eaf3ff',
        variant: 'snowflake',
        density: 0.22,
        speed: 0.9,
        wind: 0.18,
        sway: 0.6,
        flakeSize: 1,
        pixelSize: 2,
        depth: 0.65,
        brightness: 1,
        glow: 0.7,
        twinkle: 0.45,
        mouseInteraction: true,
        intro: true
      });
    } else {
      snow.set({ paused: false });
    }
    snowEl.classList.add('is-on');
  }
  function stopSnow() {
    snowEl.classList.remove('is-on');
    if (snow) snow.set({ paused: true });
  }

  /* ---------------- шапка: отсчёт, переключатель, гирлянда, колпак ---------------- */
  const top = document.querySelector('.top');
  const logoMark = document.querySelector('.logo-mark');

  // переключатель снега
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'ny-toggle';
  toggle.innerHTML = SNOWFLAKE;
  function paintToggle() {
    toggle.setAttribute('aria-pressed', String(snowOn));
    const label = snowOn ? tr('Выключить снег', 'Turn snow off') : tr('Включить снег', 'Turn snow on');
    toggle.setAttribute('aria-label', label);
    toggle.title = label;
  }
  toggle.addEventListener('click', () => {
    snowOn = !snowOn;
    try { localStorage.setItem('ufc-snow', snowOn ? 'on' : 'off'); } catch (e) { /* ignore */ }
    snowOn ? startSnow() : stopSnow();
    paintToggle();
    if (gsap && !reduce) gsap.fromTo(toggle.firstChild, { rotate: 0, scale: 0.7 }, { rotate: 180, scale: 1, duration: 0.6, ease: 'back.out(2)' });
  });

  // отсчёт до Нового года
  const count = document.createElement('div');
  count.className = 'ny-count';

  // док в левом нижнем углу: шапка сайта и так плотная, поэтому праздничные контролы живут здесь
  const dock = document.createElement('div');
  dock.className = 'ny-dock';
  dock.append(toggle, count);
  document.body.appendChild(dock);
  // когда открыт трей со сравнением — поднимаем док над ним
  const tray = document.getElementById('tray');
  function placeDock() {
    const h = tray && !tray.hidden ? tray.offsetHeight : 0;
    dock.style.bottom = `calc(${h + 14}px + env(safe-area-inset-bottom))`;
  }
  if (tray) {
    new MutationObserver(placeDock).observe(tray, { attributes: true, childList: true, subtree: true });
    window.addEventListener('resize', placeDock);
  }
  placeDock();
  const pad = (n) => String(n).padStart(2, '0');
  function paintCount() {
    const now = new Date();
    let year = now.getFullYear() + 1;
    // первые две недели января — поздравление вместо отсчёта
    if (now.getMonth() === 0 && now.getDate() <= 14) {
      count.innerHTML = `<span>${tr('С Новым', 'Happy New Year')} ${now.getFullYear()}!</span>`;
      return;
    }
    const ms = new Date(year, 0, 1) - now;
    const d = Math.floor(ms / 864e5);
    const h = Math.floor(ms / 36e5) % 24;
    const m = Math.floor(ms / 6e4) % 60;
    const s = Math.floor(ms / 1e3) % 60;
    count.innerHTML = `<span>${tr('До', 'To')} ${year}</span> <b>${d}${tr('д', 'd')} ${pad(h)}:${pad(m)}:${pad(s)}</b>`;
  }
  paintCount();
  setInterval(paintCount, 1000);

  // гирлянда под шапкой
  let bulbs = [];
  function buildGarland() {
    if (!top) return;
    let g = top.querySelector('.ny-garland');
    if (!g) { g = document.createElement('div'); g.className = 'ny-garland'; g.setAttribute('aria-hidden', 'true'); top.appendChild(g); }
    const w = Math.max(320, top.clientWidth);
    const step = 46;
    const n = Math.ceil(w / step) + 1;
    const colors = ['c-red', 'c-gold', 'c-blue', 'c-white'];
    let wire = 'M0 2';
    let lights = '';
    for (let i = 0; i < n; i++) {
      const x0 = i * step;
      wire += ` Q${x0 + step / 2} 12 ${x0 + step} 2`;
      const x = x0 + step / 2;
      const y = 7;
      lights += `<g class="ny-bulb ${colors[i % colors.length]}" transform="translate(${x} ${y})"><rect class="cap" x="-2" y="0" width="4" height="3" rx="1"/><ellipse class="glass" cx="0" cy="7.5" rx="3.2" ry="4.6"/></g>`;
    }
    g.innerHTML = `<svg viewBox="0 0 ${w} 22" preserveAspectRatio="none"><path class="ny-wire" d="${wire}"/>${lights}</svg>`;
    bulbs = Array.from(g.querySelectorAll('.ny-bulb .glass'));
    animateGarland();
  }
  let garlandTl = null;
  function animateGarland() {
    if (garlandTl) { garlandTl.kill(); garlandTl = null; }
    if (!gsap || reduce || !bulbs.length) return;
    garlandTl = gsap.timeline({ repeat: -1 });
    // волна огоньков слева направо + случайное мерцание
    garlandTl.to(bulbs, { opacity: 0.25, duration: 0.35, ease: 'sine.inOut', stagger: { each: 0.06, repeat: 1, yoyo: true } });
    garlandTl.to(bulbs, { opacity: () => 0.35 + Math.random() * 0.65, duration: 0.5, ease: 'sine.inOut', stagger: { each: 0.03, from: 'random', repeat: 3, yoyo: true } });
  }
  let resizeT = 0;
  window.addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(buildGarland, 200); });

  // колпак Санты на логотипе
  let hat = null;
  if (logoMark) {
    logoMark.insertAdjacentHTML('beforeend', '<svg class="ny-hat" viewBox="0 0 30 24" aria-hidden="true"><path class="hat-red" d="M3 19 C5 9 11 3 19 4 C23 4.5 26 7 27 11 C24 9.5 21 9.5 19 11 C18 14 18.5 17 19 19 Z"/><rect class="hat-fur" x="1" y="17" width="20" height="5" rx="2.5"/><circle class="hat-fur" cx="27" cy="12" r="3"/></svg>');
    hat = logoMark.querySelector('.ny-hat');
  }

  /* ---------------- GSAP: появление и смена страниц ---------------- */
  function intro() {
    if (!gsap || reduce) return;
    if (hat) {
      gsap.from(hat, { y: -40, rotate: -35, opacity: 0, duration: 1.1, ease: 'bounce.out', delay: 0.3 });
      // шапка покачивается при наведении на логотип
      const logo = document.querySelector('.logo');
      if (logo) logo.addEventListener('mouseenter', () => gsap.to(hat, { keyframes: [{ rotate: -14 }, { rotate: 10 }, { rotate: -5 }, { rotate: 0 }], duration: 0.8, ease: 'sine.inOut', overwrite: true }));
    }
    gsap.from('.ny-dock', { y: 24, opacity: 0, duration: 0.6, ease: 'power3.out', delay: 0.5 });
    gsap.from('.ny-garland .ny-bulb', { y: -14, opacity: 0, duration: 0.5, ease: 'back.out(3)', stagger: 0.025, delay: 0.2 });
  }

  // мягкое появление контента при переходе между страницами
  window.addEventListener('hashchange', () => {
    if (!gsap || reduce) return;
    requestAnimationFrame(() => gsap.fromTo('#app', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out', clearProps: 'transform,opacity' }));
  });

  // язык сменился — перерисовываем подписи
  if (UFC.onLang) UFC.onLang(() => { paintToggle(); paintCount(); });

  paintToggle();
  buildGarland();
  if (snowOn) startSnow();
  intro();
})();
