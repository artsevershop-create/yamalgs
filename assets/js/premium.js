/* Премиум-вариант главной: главы с «Далее», маршрут по Оби, счётчик, параллакс фото, вкладки плана навигации */
(function () {
  const $ = id => document.getElementById(id);
  const calm = () => (window.ygsCalm ? window.ygsCalm() : matchMedia('(prefers-reduced-motion: reduce)').matches);
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs, parent) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; };
  const once = (node, cb, threshold = .3) => { const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); cb(); } }, { threshold }); io.observe(node); };

  // ---------- главы: номер, прогресс, «Далее: …»
  const ch = [...document.querySelectorAll('[data-ch]')];
  ch.forEach((s, i) => { if (!s.id) s.id = 'pm-ch-' + (i + 1); });
  const rail = document.querySelector('.pm-rail'), num = $('pmRailN'), bar = $('pmRailBar'), next = $('pmRailNext');
  let cur = -1;
  const pad = n => String(n).padStart(2, '0');
  function setCh(i) {
    if (i === cur) return; cur = i;
    num.textContent = pad(i + 1) + ' / ' + pad(ch.length);
    const nx = ch[i + 1];
    next.hidden = !nx;
    if (nx) { next.href = '#' + nx.id; next.innerHTML = 'Далее: <b>' + nx.dataset.ch + '</b>'; }
  }
  function onScroll() {
    let i = 0; ch.forEach((s, k) => { if (s.getBoundingClientRect().top <= innerHeight * .5) i = k; });
    setCh(i);
    const h = document.documentElement.scrollHeight - innerHeight;
    bar.style.width = (h > 0 ? scrollY / h * 100 : 0) + '%';
    const ftr = document.querySelector('.ftr');
    rail.classList.toggle('is-hidden', !!ftr && ftr.getBoundingClientRect().top < innerHeight - 40);
  }
  if (rail && ch.length) { addEventListener('scroll', onScroll, { passive: true }); onScroll(); }

  // ---------- маршрут: Обь от Сургута до Салехарда, затем пункты завоза 2026 года
  const svg = $('pmMap');
  if (svg && window.YNAO) {
    const C0 = Math.cos(67 * Math.PI / 180), proj = (lon, lat) => [(lon - 74) * C0 * 11.1, (67 - lat) * 11.1];
    const pt = p => (Array.isArray(p) ? p.map(Number) : String(p).split(' ').map(Number)); // в файле встречаются оба вида точек
    const d = pts => 'M' + pts.map(p => pt(p).map(v => v.toFixed(2)).join(' ')).join('L');
    const near = (pts, q) => pts.reduce((b, p, i) => { const [x, y] = pt(p), dd = (x - q[0]) ** 2 + (y - q[1]) ** 2; return dd < b.d ? { i, d: dd } : b; }, { i: 0, d: Infinity }).i;
    const raw = JSON.parse(svg.dataset.pts || '[]'); // пункты завоза 2026: [lon, lat] из data/zavoz-2026.json при сборке
    YNAO.load().then(g => {
      svg.setAttribute('viewBox', '-52 -62 104 134');
      g.region.forEach(r => el('path', { d: d(r) + 'Z', class: 'pm-map__region' }, svg));
      (g.coast || []).forEach(c => el('path', { d: d(c), class: 'pm-map__coast' }, svg));
      g.rivers.forEach(r => r.parts.forEach(p => { if (p.length > 2) el('path', { d: d(p), class: 'pm-map__river' }, svg); }));
      const place = n => (g.places.find(p => p.n === n) || {}).p;
      const surgut = place('Сургут'), salekh = place('Салехард'), lab = place('Лабытнанги');
      const ob = g.rivers.filter(r => r.name === 'Ob').flatMap(r => r.parts);
      const upper = ob.find(p => pt(p[p.length - 1])[1] > 70), lower = ob.find(p => pt(p[0])[1] < 10 && p.length > 10);
      if (!upper || !lower || !surgut || !salekh) return;
      // от Сургута вверх по Оби и только до ближайшей к Салехарду точки русла, без устья
      const route = [...upper.slice(0, near(upper, surgut) + 1).reverse(), ...lower.slice(near(lower, salekh)).reverse(), salekh];
      const line = el('path', { d: d(route), class: 'pm-map__route' }, svg);
      const L = line.getTotalLength();
      line.style.strokeDasharray = L; line.style.strokeDashoffset = L;
      const pts = raw.map(([lon, lat]) => proj(lon, lat))
        .sort((a, b) => Math.hypot(a[0] - salekh[0], a[1] - salekh[1]) - Math.hypot(b[0] - salekh[0], b[1] - salekh[1]));
      const dots = pts.map(([x, y]) => el('circle', { cx: x.toFixed(2), cy: y.toFixed(2), r: .55, class: 'pm-map__pt' }, svg));
      [[surgut, 'Сургут', 2, .9], [salekh, 'Салехард', 1.8, -1.6], [lab, 'Лабытнанги', -15.4, 1]].forEach(([p, t, dx, dy]) => {
        if (!p) return;
        el('circle', { cx: p[0], cy: p[1], r: 1.1, class: 'pm-map__hub' }, svg);
        el('text', { x: p[0] + dx, y: p[1] + dy, class: 'pm-map__lbl pm-map__lbl--hub' }, svg).textContent = t;
      });
      const count = $('pmCount');
      const show = () => {
        if (calm() || !window.gsap) { line.style.strokeDashoffset = 0; dots.forEach(c => c.classList.add('is-on')); count.textContent = dots.length; return; }
        gsap.to(line, { strokeDashoffset: 0, duration: 3.4, ease: 'power2.inOut' });
        dots.forEach((c, i) => setTimeout(() => { c.classList.add('is-on'); count.textContent = i + 1; }, 3000 + i * 90));
      };
      once(svg, show, .25);
    }).catch(() => {});
  }

  // ---------- большая цифра: счёт при появлении; фото медленно смещается при прокрутке
  document.querySelectorAll('[data-pm-count]').forEach(n => {
    const to = +n.dataset.pmCount, fmt = v => Math.round(v).toLocaleString('ru-RU').replace(/\s/g, ' ');
    once(n, () => {
      if (calm() || !window.gsap) { n.textContent = fmt(to); return; }
      const o = { v: 0 }; gsap.to(o, { v: to, duration: 2.4, ease: 'power3.out', onUpdate: () => { n.textContent = fmt(o.v); } });
    }, .5);
  });
  if (window.gsap && window.ScrollTrigger && !calm()) {
    document.querySelectorAll('.pm-num__photo > img, .pm-cta__bg img').forEach(img => {
      gsap.fromTo(img, { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  }

  // ---------- план и факт навигации: вкладки по группам получателей
  const tabs = [...document.querySelectorAll('.pm-tab')];
  tabs.forEach(t => t.addEventListener('click', () => {
    tabs.forEach(x => x.setAttribute('aria-pressed', x === t));
    document.querySelectorAll('.pm-table tbody tr').forEach(r => { r.hidden = r.dataset.g !== t.dataset.g; });
  }));
})();
