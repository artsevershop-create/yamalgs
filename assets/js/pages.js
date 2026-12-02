/* Поведение отдельных страниц: прогресс чтения, поиск по документам, таймлайн, оргструктура, схема базы, реквизиты */
(function () {
  const calm = () => window.ygsCalm ? window.ygsCalm() : false;

  // ---------- Статья: прогресс чтения ----------
  const prog = document.getElementById('readProgress');
  if (prog) {
    const upd = () => { const h = document.documentElement.scrollHeight - innerHeight; prog.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`; };
    addEventListener('scroll', upd, { passive: true }); upd();
  }

  // ---------- Документы: поиск ----------
  const ds = document.getElementById('docSearch');
  if (ds) {
    const items = [...document.querySelectorAll('.doc')];
    const sections = [...document.querySelectorAll('.doclist')];
    ds.addEventListener('input', () => {
      const q = ds.value.trim().toLowerCase();
      items.forEach(i => { i.hidden = q && !i.querySelector('.doc__t').textContent.toLowerCase().includes(q); });
      sections.forEach(s => { s.hidden = q && ![...s.querySelectorAll('.doc')].some(i => !i.hidden); });
    });
  }

  // ---------- Реквизиты: копирование ----------
  const copy = document.getElementById('copyReq');
  if (copy) copy.addEventListener('click', async () => {
    const text = [...document.querySelectorAll('#req div')].map(d => `${d.querySelector('dt').textContent}: ${d.querySelector('dd').textContent}`).join('\n');
    try { await navigator.clipboard.writeText(text); copy.textContent = 'Скопировано'; } catch (e) { copy.textContent = 'Не удалось скопировать'; }
    setTimeout(() => { copy.textContent = 'Скопировать реквизиты'; }, 2000);
  });

  // ---------- Мастер-план промпарка: точка на плане ↔ карточка зоны ----------
  const mplan = document.getElementById('mplan');
  if (mplan) {
    const items = [...document.querySelectorAll('.mplan__list li')], pts = [...mplan.querySelectorAll('.mplan__pt')];
    const on = i => { items.forEach(x => x.classList.toggle('is-on', x.dataset.i === i)); pts.forEach(x => x.classList.toggle('is-on', x.dataset.i === i)); };
    pts.forEach(p => {
      p.addEventListener('mouseenter', () => on(p.dataset.i));
      p.addEventListener('click', () => { on(p.dataset.i); const li = items[+p.dataset.i]; if (matchMedia('(max-width: 900px)').matches) li.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' }); });
    });
    items.forEach(li => li.addEventListener('mouseenter', () => on(li.dataset.i)));
    mplan.parentElement.addEventListener('mouseleave', () => on(null));
  }

  // ---------- Схема базы: подсказки ----------
  const scheme = document.getElementById('scheme');
  if (scheme) {
    const tip = document.getElementById('schemeTip');
    // список объектов под схемой — на телефоне точки мелкие, описания читаются списком
    if (scheme.dataset.legend !== 'off') { // на странице промпарка списки объектов уже есть под картой
      const legend = document.createElement('ol'); legend.className = 'scheme__legend';
      legend.innerHTML = [...scheme.querySelectorAll('.scheme__pt')].map(b => `<li><b>${b.textContent}</b><span>${b.dataset.tip}</span></li>`).join('');
      scheme.after(legend);
    }
    let active = null;
    scheme.addEventListener('click', e => {
      const b = e.target.closest('.scheme__pt');
      if (!b) { if (!e.target.closest('.scheme__tip')) { tip.hidden = true; active?.classList.remove('is-active'); active = null; } return; }
      if (active === b) { tip.hidden = true; b.classList.remove('is-active'); active = null; return; }
      active?.classList.remove('is-active'); active = b; b.classList.add('is-active');
      tip.textContent = b.dataset.tip; tip.hidden = false;
      const r = scheme.getBoundingClientRect(), br = b.getBoundingClientRect();
      const x = br.left - r.left + br.width / 2, y = br.top - r.top;
      const left = Math.min(Math.max(12, x - 160), r.width - tip.offsetWidth - 12);
      tip.style.left = left + 'px';
      tip.style.top = (y + br.height + 12 + tip.offsetHeight < r.height ? y + br.height + 12 : y - tip.offsetHeight - 12) + 'px';
      if (window.gsap && !calm()) gsap.fromTo(tip, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: .3 });
    });
  }

  if (calm() || !window.gsap) return;

  // ---------- История: линия таймлайна рисуется по мере прокрутки ----------
  const tl = document.getElementById('timeline');
  if (tl) {
    gsap.to(tl.querySelector('.timeline__line'), { scaleY: 1, ease: 'none', scrollTrigger: { trigger: tl, start: 'top 70%', end: 'bottom 70%', scrub: true } });
    gsap.utils.toArray('.tl__year').forEach(y => gsap.from(y, { x: -20, opacity: 0, duration: .8, ease: 'power3.out', scrollTrigger: { trigger: y, start: 'top 80%', once: true } }));
  }

  // ---------- Оргструктура: линии ----------
  const org = document.getElementById('org');
  if (org) {
    const svg = org.querySelector('.org__lines');
    // геометрия по offset*, чтобы не зависеть от transform анимаций появления
    const box = el => { let x = 0, y = 0, n = el; while (n && n !== org) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; } return { left: x, top: y, width: el.offsetWidth, height: el.offsetHeight, bottom: y + el.offsetHeight }; };
    const draw = () => {
      const r = { width: org.offsetWidth, height: org.offsetHeight };
      // общество → генеральный директор и дочернее общество; директор → три направления
      const fork = (from, to) => {
        const x = from.left + from.width / 2, y = from.bottom, mid = y + (to[0].top - y) / 2;
        return to.map(c => `M${x} ${y} V${mid} H${c.left + c.width / 2} V${c.top} `).join('');
      };
      const top = box(org.querySelector('.org__node--top'));
      const dir = box(org.querySelector('.org__node--dir'));
      const child = box(org.querySelector('.org__node--child'));
      const cols = [...org.querySelectorAll('.org__row--units .org__col > .org__node:first-child')].map(box);
      const d = fork(top, [dir, child]) + fork(dir, cols);
      svg.setAttribute('viewBox', `0 0 ${r.width} ${r.height}`);
      svg.innerHTML = `<path d="${d}"/>`;
      const p = svg.querySelector('path'); const len = p.getTotalLength();
      gsap.fromTo(p, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut', scrollTrigger: { trigger: org, start: 'top 75%', once: true } });
    };
    if (matchMedia('(min-width: 901px)').matches) { draw(); addEventListener('resize', () => { ScrollTrigger.getAll().forEach(s => { if (s.trigger === org) s.kill(); }); draw(); }); }
  }

  // ---------- Услуги базы: карточки выезжают по очереди, значки прорисовываются ----------
  if (document.querySelector('.svc') && window.gsap && !calm()) {
    gsap.utils.toArray('.svc__item').forEach(card => {
      const lines = card.querySelectorAll('.svc__ico svg :is(path, circle, rect)');
      lines.forEach(l => { const len = Math.ceil(l.getTotalLength()); gsap.set(l, { strokeDasharray: len, strokeDashoffset: len }); });
      gsap.timeline({ scrollTrigger: { trigger: card, start: 'top 88%', once: true } })
        .from(card, { x: 60, opacity: 0, duration: .9, ease: 'power3.out' })
        .from(card.querySelector('.svc__ico'), { scale: .4, opacity: 0, duration: .6, ease: 'back.out(2)' }, .15)
        .to(lines, { strokeDashoffset: 0, duration: 1.2, ease: 'power2.inOut', stagger: .08 }, .3);
    });
  }
})();

// ---------- Руководство: бейджи на лентах (качание, переворот по клику) ----------
(function () {
  const list = document.getElementById('lanyards');
  if (!list) return;
  const calm = () => window.ygsCalm ? window.ygsCalm() : matchMedia('(prefers-reduced-motion: reduce)').matches;
  const items = [...list.querySelectorAll('.lan')].map(el => ({ el, a: 0, v: 0, k: 26 + Math.random() * 6 }));
  let raf = 0, last = 0, open = -1;

  // маятник: затухающие колебания вокруг кольца на рейке
  const step = now => {
    const dt = Math.min(0.05, (now - (last || now)) / 1000) || 0.016; last = now;
    let busy = false;
    for (const it of items) {
      it.v += (-it.k * it.a - 2.1 * it.v) * dt;
      it.a = Math.max(-16, Math.min(16, it.a + it.v * dt));
      if (Math.abs(it.a) < 0.02 && Math.abs(it.v) < 0.05) { it.a = 0; it.v = 0; } else busy = true;
      it.el.style.setProperty('--sw', it.a.toFixed(3) + 'deg');
    }
    raf = busy ? requestAnimationFrame(step) : (last = 0);
  };
  const kick = () => { if (!raf || !last) { last = 0; raf = requestAnimationFrame(step); } };
  const push = (i, amount, spread) => {
    if (calm() || i < 0 || i >= items.length) return;
    items[i].v += amount;
    if (spread) { push(i - 1, amount * -0.3); push(i + 1, amount * -0.3); }
    kick();
  };

  // при первом показе бейджи слегка раскачиваются по очереди
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => {
    if (!es.some(e => e.isIntersecting)) return;
    io.disconnect();
    items.forEach((_, i) => setTimeout(() => push(i, (i % 2 ? -1 : 1) * (26 - (i % 4) * 3)), 80 + i * 90));
  }, { threshold: 0.25 }) : null;
  if (io) io.observe(list);

  // навели курсор — бейдж разворачивается к зрителю и качается по ходу движения мыши
  let lastX = 0, lastT = 0, hot = -1;
  list.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const li = e.target.closest('.lan');
    const idx = li ? items.findIndex(it => it.el === li) : -1;
    const now = performance.now(), vx = (e.clientX - lastX) / Math.max(1, now - lastT);
    lastX = e.clientX; lastT = now;
    if (idx === hot) return;
    if (hot >= 0) items[hot].el.classList.remove('is-hot');
    hot = idx;
    if (idx >= 0 && e.target.closest('.lan__badge')) { items[idx].el.classList.add('is-hot'); push(idx, Math.max(-24, Math.min(24, -vx * 24)), true); } else hot = -1;
  });
  list.addEventListener('pointerleave', () => { if (hot >= 0) items[hot].el.classList.remove('is-hot'); hot = -1; });

  const setFlip = (i, on, focusBack) => {
    const it = items[i]; if (!it) return;
    const li = it.el, front = li.querySelector('.lan__front'), back = li.querySelector('.lan__back');
    li.classList.toggle('is-flip', on);
    li.classList.remove('is-hot');
    front.toggleAttribute('inert', on);
    back.toggleAttribute('inert', !on);
    li.querySelector('.lan__turn').setAttribute('aria-expanded', on ? 'true' : 'false');
    if (on) { open = i; push(i, i % 2 ? 12 : -12, true); setTimeout(() => back.querySelector('a, button') && back.querySelector('a, button').focus({ preventScroll: true }), 420); }
    else { if (open === i) open = -1; push(i, i % 2 ? -8 : 8, true); if (focusBack) li.querySelector('.lan__turn').focus({ preventScroll: true }); }
  };
  list.addEventListener('click', e => {
    const li = e.target.closest('.lan'); if (!li) return;
    const i = items.findIndex(it => it.el === li);
    if (e.target.closest('.lan__turn')) { if (open >= 0 && open !== i) setFlip(open, false); setFlip(i, true); }
    else if (e.target.closest('.lan__back-btn')) setFlip(i, false, true);
  });
  // тап по свободному месту и Esc возвращают бейдж обратно
  document.addEventListener('pointerdown', e => { if (open >= 0 && !e.target.closest('.lan')) setFlip(open, false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && open >= 0) setFlip(open, false, true); });
  list.addEventListener('focusin', e => { const li = e.target.closest('.lan'); if (li && e.target.matches('.lan__turn:focus-visible')) push(items.findIndex(it => it.el === li), 10); });
})();

// ---------- Обской причал: кран ставит груз на баржу, вода, льдины, сбор запроса ----------
(function () {
  const dock = document.getElementById('dock');
  if (!dock) return;
  const $ = id => document.getElementById(id), f1 = n => n.toFixed(1);
  const calm = () => (window.ygsCalm ? window.ygsCalm() : matchMedia('(prefers-reduced-motion: reduce)').matches);
  const onView = (el, cb, threshold) => new IntersectionObserver(es => es.forEach(e => cb(e.isIntersecting)), { threshold }).observe(el);

  // льдины на стыке воды и берега (детерминированный генератор, чтобы картинка не прыгала)
  (function () {
    let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    let o = '<path d="M0 90V62';
    for (let x = 0; x < 2400;) { const w = 40 + r() * 130, y = 54 + r() * 18; o += 'L' + f1(x) + ' ' + f1(y) + 'L' + f1(x + w * .9) + ' ' + f1(y - 4 + r() * 10); x += w; }
    o += 'L2400 60V90Z" fill="#E7EEED"/>';
    for (let i = 0; i < 46; i++) {
      const cx = r() * 2400, cy = 6 + r() * 46, k = (10 + r() * 34) * (.45 + cy / 60), p = [];
      for (let j = 0; j < 6; j++) { const a = j / 6 * 6.283 + r() * .5; p.push(f1(cx + Math.cos(a) * k) + ',' + f1(cy + Math.sin(a) * k * .26)); }
      o += '<polygon points="' + p.join(' ') + '" fill="' + (r() > .5 ? '#E7EEED' : '#C6D8DC') + '" opacity="' + (.35 + cy / 80).toFixed(2) + '"/>';
    }
    $('floes').innerHTML = o;
  })();

  // ---- сцена
  const STEEL = '#C8261B', DARK = '#6E1710', WY = 470;
  const pipes = (x, y, n) => { let o = ''; for (let j = 0; j < 2; j++) for (let i = 0; i < n - j; i++) o += '<rect x="' + (x - 46) + '" y="' + (y - 9 - j * 9) + '" width="92" height="8" rx="4" fill="' + (i % 2 ? '#B9C7CC' : '#CBD6D9') + '" stroke="#667983" stroke-width="1"/>'; return o + '<path d="M' + (x - 26) + ' ' + y + 'v-18M' + (x + 26) + ' ' + y + 'v-18" stroke="#B98A4E" stroke-width="5"/>'; };
  const UNIT = { // груз на крюке: точка подвеса в (0,0), низ груза на y=62
    general: '<path d="M0 0-40 42M0 0 40 42" stroke="#22303c" stroke-width="1.6" fill="none"/><g transform="translate(0 62)">' + pipes(0, 0, 3) + '</g>',
    heavy: '<path d="M0-12-56 22M0-12 56 22M-56 22H56" stroke="#22303c" stroke-width="2.4" fill="none"/><path d="M-70 8h140q16 27 0 54h-140q-16-27 0-54Z" fill="#EDF2F2" stroke="#6d7f88" stroke-width="1.6"/><path d="M-44 8v54M44 8v54" stroke="#6d7f88" stroke-width="1.4"/><rect x="-14" y="-2" width="28" height="11" fill="#CBD6D9" stroke="#6d7f88"/>',
    bulk: '',
  };
  const grab = (open, full) => { const k = open ? 15 : 7; return '<path d="M0 0v12" stroke="#22303c" stroke-width="2"/><path d="M-12 12h24l4 12h-32Z" fill="#473b36"/><path d="M0 24-18 26-24 48-' + k + ' 62 0 40Z" fill="#5c4a42"/><path d="M0 24 18 26 24 48 ' + k + ' 62 0 40Z" fill="#6b574d"/>' + (full ? '<path d="M-20 30Q0 14 20 30Z" fill="#8C979A"/>' : ''); };
  let far = ''; for (let i = 0, x = -420; x < 1640; i++) { const w = 8 + (i * 37 % 13), h = 9 + (i * 53 % 17); far += 'L' + x + ' ' + (400 - h) + 'L' + (x + w / 2) + ' ' + (404 - h * .4); x += w; }
  const farCrane = (x, s, fl) => '<g transform="translate(' + x + ' 402) scale(' + (fl ? -s : s) + ' ' + s + ')" opacity=".55"><path d="M-22 0-14-40H14L22 0M-10-40V-96M10-40V-96M-30-58H12v18h-42ZM0-96 4-130 60-210 112-168M60-210 8-140" fill="none" stroke="#57808a" stroke-width="5"/></g>';
  dock.innerHTML =
    '<defs><linearGradient id="dkSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCE8E8"/><stop offset=".75" stop-color="#EFF4F2"/></linearGradient><linearGradient id="dkWat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2F6A9A"/><stop offset="1" stop-color="#0F1B2D"/></linearGradient><linearGradient id="dkFg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EFF4F2" stop-opacity="0"/><stop offset="1" stop-color="#EFF4F2"/></linearGradient></defs>' +
    '<path d="M-420 420V396' + far + 'V420Z" fill="#9DB9BA"/>' + farCrane(840, .62) + farCrane(930, .52, 1) + farCrane(1090, .6) + farCrane(300, .44, 1) + farCrane(180, .5) + farCrane(1240, .5, 1) + farCrane(20, .56, 1) +
    '<rect x="-400" y="330" width="2000" height="100" fill="url(#dkFg)"/><rect x="-400" y="418" width="2000" height="300" fill="#5C93B4"/><path id="w0" fill="#3F7BA8"/>' +
    '<g id="crane"></g>' +
    '<g id="v"><g id="barge"><path d="M560 446H904L886 512H592Z" fill="#18304F"/><path d="M560 446H904l-5 16H566Z" fill="#C8261B"/><path d="M566 440h330v7H566z" fill="#4b5a63"/><g stroke="#fff" stroke-width="2" opacity=".85"><path d="M588 470v8M588 484v8M594 477h-6"/></g><g id="deck"></g>' +
    '<g transform="translate(902 0)"><path d="M4 440H150L138 506H22Z" fill="#1F2B36"/><path d="M4 440h146l-3 12H7Z" fill="#10181f"/><path d="M2 452V396h16v56M22 452V404h10v48" fill="#2b3a46"/><path d="M44 440V402h92v38ZM54 402V372h54v30Z" fill="#F6F8F8" stroke="#7f919b" stroke-width="1.5"/><path d="M60 378h42v14H60z" fill="#254a5c"/><path d="M54 414h10v9H54zM74 414h10v9H74zM94 414h10v9H94z" fill="#254a5c"/><path d="M122 402V376h14v26" fill="#1F2B36"/><path d="M122 382h14v7h-14z" fill="#D22E1E"/><path d="M82 372V330M70 344h24" stroke="#5c6d77" stroke-width="3"/></g></g></g>' +
    '<path id="w1" fill="url(#dkWat)" opacity=".93"/><path id="w2" fill="none" stroke="#BFDADA" stroke-width="2" opacity=".5"/>' +
    '<g id="quay"><path d="M-400 430H520V720H-400Z" fill="#33414A"/><path d="M-400 430H528v14H-400z" fill="#7C8B90"/>' +
    Array.from({ length: 46 }, (_, i) => '<path d="M' + (516 - i * 20) + ' 444V720" stroke="#26323A" stroke-width="7"/>').join('') +
    '<path d="M-400 430H520" stroke="#E8EEEE" stroke-width="3"/><path d="M372 430h138" stroke="#1c2429" stroke-width="5"/><path d="M470 430v-9h12v9M300 430v-9h12v9" stroke="#1c2429" stroke-width="6"/><path d="M520 452v54" stroke="#D22E1E" stroke-width="8"/><path d="M520 466v12M520 490v10" stroke="#fff" stroke-width="8"/><g id="pile"></g></g>' +
    '<g id="buoy"><path d="M1096 480 1104 430h12l8 50Z" fill="#D22E1E"/><path d="M1100 456h21l2 11h-25z" fill="#fff"/><path d="M1110 430v-14" stroke="#8a1c10" stroke-width="4"/></g>';

  const S = { base: 440, c: -1, r: 190, h: 250, sway: 0, vx: 0, sink: 0 };
  let kind = 'general', hook = '', started = 0, deck = 0, busy = false, tok = 0, wt = 0;
  const cnt = $('dkCnt'), more = $('dkMore');
  const taper = (a, b, w1, w2) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l; return 'M' + f1(a[0] + nx * w1) + ' ' + f1(a[1] + ny * w1) + 'L' + f1(b[0] + nx * w2) + ' ' + f1(b[1] + ny * w2) + 'L' + f1(b[0] - nx * w2) + ' ' + f1(b[1] - ny * w2) + 'L' + f1(a[0] - nx * w1) + ' ' + f1(a[1] - ny * w1) + 'Z'; };
  function draw() { // портальный кран: стрела поворачивается вправо (над баржей) и влево (над грузом)
    const b = S.base, X = o => b + o * S.c, r = S.r;
    const pk = [X(.42 * r), 62 + (r - 190) * .12], tip = [X(r), 112 + (r - 190) * .2], heel = [X(18), 298], ma = [X(-18), 158], hw = 26 + Math.abs(S.c) * 30, hx = X(-26);
    let o = '<path d="M' + (b - 58) + ' 430 ' + (b - 36) + ' 332H' + (b + 36) + 'L' + (b + 58) + ' 430M' + (b - 50) + ' 396H' + (b + 50) + 'M' + (b - 46) + ' 396 ' + b + ' 336 ' + (b + 46) + ' 396" fill="none" stroke="' + DARK + '" stroke-width="9" stroke-linejoin="round"/><path d="M' + (b - 70) + ' 424h24v10h-24zM' + (b + 46) + ' 424h24v10h-24z" fill="#1c2429"/><path d="M' + (b - 42) + ' 324h84v10h-84z" fill="' + DARK + '"/>';
    o += '<path d="' + taper([X(-4), 300], [X(-16), 150], 11, 7) + '" fill="' + DARK + '"/><path d="' + taper([X(-16), 150], [X(-62), 168], 5, 11) + '" fill="' + DARK + '"/>';
    o += '<path d="M' + f1(hx - hw) + ' 284h' + f1(hw * 2) + 'v40h-' + f1(hw * 2) + 'z" fill="' + STEEL + '"/><path d="M' + f1(hx - hw) + ' 297h' + f1(hw * 2) + 'M' + f1(hx - hw) + ' 310h' + f1(hw * 2) + '" stroke="' + DARK + '" stroke-width="1.6"/>';
    o += '<path d="M' + f1(X(34) - 13) + ' 296h26v28h-26z" fill="#DCE8EA" stroke="' + DARK + '" stroke-width="4"/><path d="' + taper(pk, ma, 4, 5) + '" fill="' + DARK + '"/>';
    o += '<path d="' + taper(heel, [X(.45 * r), 70 + (r - 190) * .125], 10, 7) + '" fill="' + STEEL + '"/><path d="' + taper([X(.34 * r), 58 + (r - 190) * .1], tip, 10, 5) + '" fill="' + STEEL + '"/>';
    const hx0 = tip[0] + S.sway, hy = S.h;
    o += '<path d="M' + f1(tip[0] - 3) + ' ' + f1(tip[1]) + 'L' + f1(hx0 - 3) + ' ' + f1(hy) + 'M' + f1(tip[0] + 3) + ' ' + f1(tip[1]) + 'L' + f1(hx0 + 3) + ' ' + f1(hy) + '" stroke="#22303c" stroke-width="1.5"/><path d="M' + f1(hx0 - 7) + ' ' + f1(hy - 12) + 'h14v14h-14z" fill="#22303c"/><g transform="translate(' + f1(hx0) + ' ' + f1(hy) + ')">' + hook + '</g>';
    $('crane').innerHTML = o;
  }
  const ease = p => (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  function tween(ms, to, t) {
    return new Promise(res => {
      const from = {}; for (const k in to) from[k] = S[k];
      const ap = p => { for (const k in to) S[k] = from[k] + (to[k] - from[k]) * p; S.sway = ('c' in to || 'r' in to) ? -Math.sin(p * Math.PI) * 16 * (to.c > from.c || to.r > from.r ? 1 : -1) : S.sway * .9; draw(); vess(); };
      if (calm()) { ap(1); S.sway = 0; return res(); }
      const t0 = performance.now();
      (function step(n) { if (t !== tok) return; const p = Math.min(1, Math.max(0, (n - t0) / ms)); ap(ease(p)); p < 1 ? requestAnimationFrame(step) : res(); })(t0);
    });
  }
  function vess() { // баржа слегка покачивается, при смене груза уходит и возвращается
    const y = S.sink + (calm() ? 0 : Math.sin(wt / 900) * 1.2);
    $('v').setAttribute('transform', 'translate(' + f1(S.vx) + ' ' + f1(y) + ')');
  }
  function onDeck() {
    let o = '';
    for (let i = 0; i < deck; i++) {
      if (kind === 'general') o += '<g transform="translate(' + (620 + (i % 2) * 112) + ' ' + (440 - Math.floor(i / 2) * 18) + ')">' + pipes(0, 0, 3) + '</g>';
      if (kind === 'heavy') o += '<g transform="translate(690 378)">' + UNIT.heavy.replace(/<path d="M0-12[^>]*>/, '') + '</g>';
      if (kind === 'bulk') o += '<path d="M' + (590 + i * 56) + ' 441q52 -58 104 0Z" fill="' + (i % 2 ? '#8C979A' : '#7C878B') + '"/>';
    }
    $('deck').innerHTML = o; cnt.textContent = deck;
  }
  function pile() {
    let o = '';
    if (kind === 'general') o = '<g transform="translate(250 430)">' + pipes(0, 0, 3) + '</g><g transform="translate(150 430)">' + pipes(0, 0, 4) + '</g><g transform="translate(150 412)">' + pipes(0, 0, 3) + '</g>';
    if (kind === 'bulk') o = '<path d="M90 430q80-112 160-116 78 8 120 116Z" fill="#8C979A"/><path d="M150 430q60-70 120-76 56 10 82 76Z" fill="#7C878B"/>';
    if (kind === 'heavy') o = deck ? '' : '<g transform="translate(252 368)">' + UNIT.heavy.replace(/<path d="M0-12[^>]*>/, '') + '</g>';
    $('pile').innerHTML = o;
  }
  const SLOT = { general: [620, 732, 620, 732], bulk: [642, 698, 754, 810], heavy: [690] };
  function lift(t) { // взять груз слева, перенести к барже, опустить, вернуть пустой крюк
    busy = true; more.disabled = true;
    const k = kind, i = deck, x = SLOT[k][i], g = k === 'bulk', dy = k === 'general' && i > 1 ? 18 : 0, up = 230, low = g ? 318 : 368;
    const swing = (cR, ms) => tween(ms, { c: cR < 0 ? -1 : 1, r: Math.abs(cR) }, t);
    hook = g ? grab(true) : '';
    return swing(-190, 700).then(() => tween(800, { h: low }, t)).then(() => {
      hook = g ? grab(false, true) : UNIT[k]; if (k === 'heavy') $('pile').innerHTML = '';
      return tween(900, { h: up }, t);
    }).then(() => swing(x - S.base, 2000)).then(() => tween(950, { h: (g ? 340 : 378) - dy + S.sink }, t)).then(() => {
      deck++; onDeck(); hook = g ? grab(true) : '';
      return tween(900, { h: up, sink: S.sink + (k === 'heavy' ? 14 : 5) }, t);
    }).then(() => swing(-190, 1700)).then(() => { busy = false; more.disabled = deck >= SLOT[k].length; pile(); });
  }
  function start(k) {
    const t = ++tok, first = !started++;
    S.sway = 0; kind = k; busy = true; more.disabled = true; hook = k === 'bulk' ? grab(true) : '';
    const away = first || (deck === 0 && S.vx === 0) ? Promise.resolve() : tween(900, { vx: 760, h: 200 }, t);
    away.then(() => { deck = 0; S.sink = 0; onDeck(); pile(); vess(); return tween(1100, { vx: 0 }, t); }).then(() => lift(t));
  }
  const SAY = {
    general: 'Тарно-штучные грузы приходят железнодорожным, водным и автомобильным транспортом. Хранение: холодные склады, тёплый арочный склад и открытые площадки.',
    bulk: 'Уголь и щебень лежат на открытых площадках у причала: 8 003 и 7 560 м². Выгрузка водным транспортом — до 5 000 т в сутки.',
    heavy: 'Портальные краны берут до 16 т при вылете 30 м. Для 32, 50 и 100 т привлекаем колёсные краны специализированного предприятия по договору.',
  };
  const say = $('dkSay'); say.textContent = SAY.general;

  // ---- вода и буй: цикл идёт только пока сцена на экране
  const wave = (id, y, a, l, s, line) => { let d = 'M-400 ' + y; for (let x = -400; x <= 1600; x += 40) d += 'L' + x + ' ' + f1(y + Math.sin(x / l + wt / s) * a); $(id).setAttribute('d', line ? d : d + 'V720H-400Z'); };
  let seen = false, visible = false;
  function water(t) { wt = t; wave('w0', 440, 2.2, 70, 900); wave('w1', WY + 6, 3, 90, 700); wave('w2', WY + 26, 2.4, 60, -800, 1); $('buoy').setAttribute('transform', 'rotate(' + f1(Math.sin(t / 1100) * 3) + ' 1110 480)'); if (!busy) vess(); }
  const loop = t => { if (!visible) return; water(t); requestAnimationFrame(loop); };
  const vb = () => dock.setAttribute('viewBox', innerWidth < 900 ? '170 30 800 560' : '-130 44 1460 530');
  vb(); addEventListener('resize', vb);
  pile(); onDeck(); draw(); vess(); water(0);
  onView(dock, v => { visible = v; if (v && !calm()) requestAnimationFrame(loop); if (v && !seen) { seen = true; start('general'); } }, .35);

  document.querySelectorAll('input[name="cargo"]').forEach(r => r.addEventListener('change', () => { seen = true; say.textContent = SAY[r.dataset.k]; start(r.dataset.k); sum(); }));
  more.onclick = () => { if (!busy && deck < SLOT[kind].length) lift(tok); };

  // ---- запрос: сводка и перенос в форму ниже
  const picked = n => [...document.querySelectorAll('input[name="' + n + '"]:checked')].map(i => i.value);
  const vol = document.querySelector('input[name="vol"]');
  function sum() {
    const dl = $('dkSum'), cargo = picked('cargo')[0], svc = picked('svc'), way = picked('way'), v = vol.value.trim();
    dl.textContent = '';
    [['Груз', cargo], ['Услуга', svc.join(', ').toLowerCase()], ['Приходит', way.join(', ')], ['Объём', v && v + ' т']].forEach(([k, val]) => {
      if (!val) return; const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = k; b.textContent = val; dl.append(a, b);
    });
  }
  document.addEventListener('input', e => { if (e.target.closest('.dk')) sum(); });
  document.addEventListener('change', e => { if (e.target.closest('.dk')) sum(); });
  sum();
  $('dkGo').addEventListener('click', () => {
    const form = document.querySelector('#request form'); if (!form) return;
    const svc = picked('svc'), sel = form.querySelector('select[name="service"]'), msg = form.querySelector('textarea[name="message"]');
    if (sel && svc[0]) sel.value = svc[0];
    const way = picked('way'), v = vol.value.trim();
    if (msg) msg.value = 'Груз: ' + picked('cargo')[0] + '. Услуга: ' + (svc.join(', ').toLowerCase() || 'уточнить') + '.' + (way.length ? ' Приходит: ' + way.join(', ') + '.' : '') + (v ? ' Объём: ' + v + ' т.' : '') + ' Сроки: ';
  });
})();
