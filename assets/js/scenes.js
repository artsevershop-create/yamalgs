/* Живые сцены разделов (по мотивам концепции Салехардского речного порта):
   льдины под первым экраном внутренних страниц, налив топлива, отвал щебня и песка, лента реки.
   Каждая сцена включается, только если её разметка есть на странице; анимация идёт, пока сцена на экране. */
(function () {
  const $ = id => document.getElementById(id), f1 = n => n.toFixed(1);
  const calm = () => (window.ygsCalm ? window.ygsCalm() : matchMedia('(prefers-reduced-motion: reduce)').matches);
  const NS = 'http://www.w3.org/2000/svg';
  const onView = (el, cb, threshold = .01) => new IntersectionObserver(es => es.forEach(e => cb(e.isIntersecting)), { threshold }).observe(el);
  const once = (el, cb, threshold = .3) => { let done = false; onView(el, v => { if (v && !done) { done = true; cb(); } }, threshold); };
  // цикл кадров только пока элемент виден
  const live = (el, frame) => { let on = false; const loop = t => { if (!on) return; frame(t); requestAnimationFrame(loop); }; onView(el, v => { on = v && !calm(); if (on) requestAnimationFrame(loop); }); frame(0); };
  const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const ease = p => (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const tween = (ms, fn) => new Promise(res => { if (calm()) { fn(1); return res(); } const t0 = performance.now(); (function s(n) { const p = Math.min(1, (n - t0) / ms); fn(ease(p)); p < 1 ? requestAnimationFrame(s) : res(); })(t0); });

  // ---------- льдины: полоса под первым экраном внутренних страниц
  function floes(svg, seed) {
    const r = rnd(seed); let o = '<path d="M0 90V62';
    for (let x = 0; x < 2400;) { const w = 40 + r() * 130, y = 54 + r() * 18; o += 'L' + f1(x) + ' ' + f1(y) + 'L' + f1(x + w * .9) + ' ' + f1(y - 4 + r() * 10); x += w; }
    o += 'L2400 60V90Z" fill="#E7EEED"/>';
    for (let i = 0; i < 46; i++) {
      const cx = r() * 2400, cy = 6 + r() * 46, k = (10 + r() * 34) * (.45 + cy / 60), p = [];
      for (let j = 0; j < 6; j++) { const a = j / 6 * 6.283 + r() * .5; p.push(f1(cx + Math.cos(a) * k) + ',' + f1(cy + Math.sin(a) * k * .26)); }
      o += '<polygon points="' + p.join(' ') + '" fill="' + (r() > .5 ? '#E7EEED' : '#C6D8DC') + '" opacity="' + (.35 + cy / 80).toFixed(2) + '"/>';
    }
    svg.innerHTML = o;
  }
  const body = document.body.classList;
  const hero = document.querySelector('.page-hero');
  if (hero && !body.contains('page-home') && !body.contains('page-zavoz') && !document.querySelector('.floes')) {
    const band = document.createElement('div');
    band.className = 'floes'; band.setAttribute('aria-hidden', 'true');
    band.innerHTML = '<svg viewBox="0 0 2400 90" preserveAspectRatio="none"></svg>';
    hero.after(band);
    floes(band.firstChild, 3 + location.pathname.length); // у каждой страницы свой рисунок льда
    // кромка льда в цвет следующего блока: на тёмных секциях без белой полосы
    const next = band.nextElementSibling, bg = next && getComputedStyle(next).backgroundColor;
    if (bg && bg !== 'transparent' && bg !== 'rgba(0, 0, 0, 0)') band.querySelector('path').setAttribute('fill', bg);
  }

  // ---------- налив: резервуары → шланг → танкер, цистерны или бензовоз
  const pour = $('pourSvg');
  if (pour) {
    const W = 330; // уровень земли
    const tank = x => '<g transform="translate(' + x + ' 0)"><path d="M0 ' + W + 'V196q0-16 70-16t70 16V' + W + 'Z" fill="#F4F7F8" stroke="#7f919b" stroke-width="2"/><path d="M0 214h140v12H0z" fill="#C8261B"/><path d="M0 196q0-16 70-16t70 16" fill="none" stroke="#7f919b" stroke-width="2"/><path d="M16 196v-26h10v26" fill="#7f919b"/></g>';
    const VEH = { // форма ёмкости (для заливки), сам транспорт и точка налива
      ship: { body: '<path d="M560 318H1150L1120 396H600Z" fill="#18304F"/><path d="M560 312h590v6H560z" fill="#C8261B"/><path d="M1040 318V262h80v56ZM1052 262v-26h46v26Z" fill="#F6F8F8" stroke="#7f919b" stroke-width="1.5"/><path d="M1058 242h34v12h-34z" fill="#254a5c"/>', tank: 'M574 324H1034L1016 388H600Z', fill: [700, 322], y: [324, 388] }, // трюм в разрезе
      rail: { body: [600, 790, 980].map(x => '<g transform="translate(' + x + ' 0)"><rect x="-8" y="316" width="176" height="10" fill="#33414A"/>' + [18, 46, 112, 140].map(c => '<circle cx="' + c + '" cy="332" r="9" fill="#1c2227"/><circle cx="' + c + '" cy="332" r="3" fill="#97a3a8"/>').join('') + '<path d="M70 248v-10h20v10" fill="#7f919b"/></g>').join('') + '<path d="M560 344H1200" stroke="#5c6d77" stroke-width="4"/><path d="M560 352H1200" stroke="#8a97a6" stroke-width="2" stroke-dasharray="6 10"/>', tank: [600, 790, 980].map(x => 'M' + x + ' 282q0-34 34-34h92q34 0 34 34t-34 34h-92q-34 0-34-34Z').join(''), fill: [680, 248], y: [248, 316] },
      truck: { body: '<path d="M560 342H1200" stroke="#5c6d77" stroke-width="3"/><path d="M948 262h70l26 34v30h-96Z" fill="#C8261B"/><path d="M962 270h40l16 24h-56Z" fill="#CFE3EA"/><path d="M700 318h338v10H700z" fill="#33414A"/>' + [736, 770, 900, 990].map(c => '<circle cx="' + c + '" cy="332" r="12" fill="#1c2227"/><circle cx="' + c + '" cy="332" r="4" fill="#97a3a8"/>').join('') + '<path d="M820 244v-10h20v10" fill="#7f919b"/>', tank: 'M700 280q0-36 36-36h170q36 0 36 36t-36 36H736q-36 0-36-36Z', fill: [830, 244], y: [244, 316] },
    };
    const COLOR = { 'ДТ «А»': '#E2B65A', 'ДТ «З»': '#D9A441', 'ДТ «Л»': '#E8C46E', 'ТС-1': '#EEDFA8', 'СГК': '#F1E6C2', 'Регуляр-92': '#C9D46A' };
    const SAY = {
      ship: 'Водным транспортом — нефтеналивным флотом до 30 000 т нефтепродуктов ежемесячно в навигационный период, в любые населённые пункты с действующей навигационной обстановкой.',
      rail: 'Железнодорожным транспортом — по Ямало-Ненецкому и Ханты-Мансийскому автономным округам.',
      truck: 'Автомобильным транспортом, в том числе самовывоз с нефтебаз в Салехарде и Лабытнанги.',
    };
    pour.innerHTML =
      '<defs><linearGradient id="pSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCE8E8"/><stop offset="1" stop-color="#EFF4F2"/></linearGradient><linearGradient id="pWat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2F6A9A"/><stop offset="1" stop-color="#0F1B2D"/></linearGradient><clipPath id="pClip"><path id="pClipPath"/></clipPath></defs>' +
      '<rect width="1200" height="440" fill="url(#pSky)"/><path d="M0 300Q160 268 320 292T700 284T1200 290V330H0Z" fill="#C9D9DC"/>' +
      '<g id="pWater"><rect x="540" y="' + W + '" width="700" height="120" fill="url(#pWat)"/><path id="pWave" fill="none" stroke="#BFDADA" stroke-width="2" opacity=".5"/></g>' +
      '<path d="M0 ' + W + 'H560V440H0Z" fill="#33414A"/><path d="M0 ' + W + 'h560" stroke="#E8EEEE" stroke-width="3"/>' +
      tank(40) + tank(200) + tank(360) +
      '<path d="M110 300H520V214" fill="none" stroke="#5c6d77" stroke-width="10" stroke-linejoin="round"/><path d="M500 214h44v14h-44z" fill="#5c6d77"/>' +
      '<g id="pVeh"><g id="pBody"></g><path id="pTank" fill="#F4F7F8" stroke="#7f919b" stroke-width="2"/><rect id="pLiq" x="560" width="640" clip-path="url(#pClip)"/><path id="pTankLine" fill="none" stroke="#7f919b" stroke-width="2"/></g>' +
      '<path id="pHose" fill="none" stroke="#1d2328" stroke-width="9" stroke-linecap="round"/><path id="pFlow" fill="none" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="4 20"/>';
    const say = $('pourSay'), pct = $('pourPct');
    let way = 'ship', fuel = 'ДТ «А»', fill = 0, dx = 640, flowOn = false, tok = 0, wt = 0;
    const draw = () => {
      const v = VEH[way], [top, bot] = v.y;
      $('pVeh').setAttribute('transform', 'translate(' + f1(dx) + ' ' + (way === 'ship' ? f1(fill * 8 + Math.sin(wt / 900) * 1.2) : 0) + ')');
      const liqH = (bot - top) * fill;
      $('pLiq').setAttribute('y', f1(bot - liqH)); $('pLiq').setAttribute('height', f1(liqH)); $('pLiq').setAttribute('fill', COLOR[fuel] || '#E2B65A');
      const [fx, fy] = v.fill, hx = fx + dx, hy = fy + (way === 'ship' ? fill * 8 : 0);
      const hose = 'M544 221C600 140 ' + f1(hx - 40) + ' 150 ' + f1(hx) + ' ' + f1(hy);
      const show = dx < 20 ? '' : 'none';
      $('pHose').setAttribute('d', hose); $('pFlow').setAttribute('d', hose); $('pHose').style.display = show;
      $('pFlow').style.display = flowOn ? '' : 'none'; $('pFlow').setAttribute('stroke', COLOR[fuel] || '#E2B65A'); $('pFlow').setAttribute('stroke-dashoffset', f1(-wt / 18 % 24));
      $('pWater').style.display = way === 'ship' ? '' : 'none';
      let d = 'M540 ' + (W + 8); for (let x = 540; x <= 1240; x += 30) d += 'L' + x + ' ' + f1(W + 8 + Math.sin(x / 60 + wt / 700) * 2.4);
      $('pWave').setAttribute('d', d);
    };
    const setVeh = () => { const v = VEH[way]; $('pBody').innerHTML = v.body; $('pTank').setAttribute('d', v.tank); $('pTankLine').setAttribute('d', v.tank); $('pClipPath').setAttribute('d', v.tank); };
    async function run() {
      const t = ++tok; flowOn = false;
      if (dx < 600) await tween(900, p => { dx = p * 700; draw(); });
      if (t !== tok) return;
      setVeh(); fill = 0; pct.textContent = 0; say.textContent = SAY[way];
      await tween(1400, p => { dx = 700 - p * 700; draw(); });
      if (t !== tok) return;
      flowOn = true;
      await tween(4800, p => { if (t !== tok) return; fill = p; pct.textContent = Math.round(p * 100); draw(); });
      if (t === tok) { flowOn = false; draw(); }
    }
    setVeh(); say.textContent = SAY.ship; draw();
    // на телефоне кадр ближе: один резервуар, шланг и транспорт
    const vb = () => pour.setAttribute('viewBox', innerWidth < 700 ? '300 150 900 290' : '0 0 1200 440');
    vb(); addEventListener('resize', vb);
    live(pour, t => { wt = t; if (!calm()) draw(); });
    once(pour, run, .35);
    document.querySelectorAll('input[name="fuelPick"]').forEach(i => i.addEventListener('change', () => { fuel = i.value; run(); }));
    document.querySelectorAll('input[name="wayPick"]').forEach(i => i.addEventListener('change', () => { way = i.dataset.v; run(); }));
    $('pourGo').addEventListener('click', () => { const s = document.querySelector('#request select[name="product"]'); if (s) s.value = fuel; });
  }

  // ---------- отвал: щебень или песок ссыпается в кучу
  const cv = $('heapCv');
  if (cv) {
    const cx = cv.getContext('2d');
    const MAT = {
      'Щебень': { n: 900, d: [6, 18], col: ['#8A9699', '#77848A', '#9AA5A6', '#6A767C', '#A3A69F'], poly: true, say: 'Более 1 000 000 т инертных материалов поставлено в 2020–2021 годах — для участков трассы «Надым — Салехард» и строительства аэропорта в Новом Уренгое.' },
      'Песок': { n: 6500, d: [2.2, 4.8], col: ['#D9C18F', '#CDB27A', '#E3CFA2', '#BFA06A'], poly: false, say: 'Компания работает с крупными производителями нерудных материалов Уральского федерального округа.' },
    };
    let mat = 'Щебень', stones = [], t0 = 0;
    function lay() {
      const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
      const dpr = Math.min(2, devicePixelRatio || 1); cv.width = w * dpr; cv.height = h * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const m = MAT[mat], r = rnd(mat.length * 7 + 1), top = new Float32Array(Math.ceil(w) + 1), list = [], ground = h * .1;
      for (let i = 0; i < m.n; i++) {
        const D = m.d[0] + (m.d[1] - m.d[0]) * Math.pow(r(), 1.4), rad = D / 2;
        let best = -1, bh = 1e9, bm = 0;
        for (let k = 0; k < 12; k++) {
          const u = (r() + r() + r()) / 3, px = w * .5 + (u - .5) * w * .9; if (px < rad || px > w - rad) continue;
          let mm = 0; for (let q = Math.max(0, px - rad * .7 | 0); q <= Math.min(w, px + rad * .7); q += 2) if (top[q] > mm) mm = top[q];
          const cost = mm + Math.abs(px - w / 2) * .6; if (cost < bh) { bh = cost; best = px; bm = mm; }
        }
        if (best < 0 || bm + D > h * .8 || bm > h * .8 * (1 - Math.abs(best - w / 2) / (w * .45))) continue;
        for (let q = Math.max(0, best - rad | 0); q <= Math.min(w, best + rad); q++) { const e = (q - best) / rad, hh = bm + rad * .62 + rad * .8 * Math.sqrt(Math.max(0, 1 - e * e)); if (hh > top[q]) top[q] = hh; }
        const pts = []; if (m.poly) { const n = 6 + (r() * 4 | 0); for (let k = 0; k < n; k++) { const an = k / n * 6.283 + r() * .4, rr = rad * (.8 + r() * .24); pts.push([Math.cos(an) * rr, Math.sin(an) * rr * .9]); } }
        list.push({ x: best, y: h - ground - bm - rad * .66, r: rad, p: pts, c: m.col[r() * m.col.length | 0], d: i / m.n * 1100 });
      }
      stones = list;
    }
    function paint(el) {
      const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
      cx.clearRect(0, 0, w, h);
      cx.fillStyle = '#C9D9DC'; cx.fillRect(0, h - h * .1, w, h * .1);
      const poly = MAT[mat].poly;
      for (const s of stones) {
        const p = Math.min(1, Math.max(0, (el - s.d) / 420)); if (p <= 0) continue;
        const y = s.y - (1 - p * p) * h; cx.fillStyle = s.c; cx.beginPath();
        if (poly) { s.p.forEach((q, k) => cx[k ? 'lineTo' : 'moveTo'](s.x + q[0], y + q[1])); cx.closePath(); cx.fill(); cx.lineWidth = .8; cx.strokeStyle = 'rgba(20,36,48,.45)'; cx.stroke(); }
        else { cx.arc(s.x, y, s.r, 0, 6.283); cx.fill(); }
      }
    }
    function pourHeap() { lay(); const t = ++t0; if (calm()) return paint(1e9); const s = performance.now(); (function f(n) { if (t !== t0) return; paint(n - s); if (n - s < 1700) requestAnimationFrame(f); })(s); }
    const say = $('heapSay'), lbl = $('heapMat');
    const pick = v => { mat = v; say.textContent = MAT[v].say; lbl.textContent = v; pourHeap(); };
    say.textContent = MAT[mat].say;
    once(cv, pourHeap, .25);
    document.querySelectorAll('input[name="matPick"]').forEach(i => i.addEventListener('change', () => pick(i.value)));
    let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { lay(); paint(1e9); }, 200); });
    $('heapGo').addEventListener('click', () => { const s = document.querySelector('#request select[name="product"]'); if (s) s.value = mat; });
  }

  // ---------- лента реки: танкер и состав «Омтранснефтепродукта» идут по Оби, течение и льдины
  const rv = $('riverSvg');
  if (rv) {
    const r = rnd(11);
    let ice = '';
    for (let i = 0; i < 52; i++) { const x = (i % 26) * 61.5 + r() * 40 + (i >= 26 ? 1600 : 0), y = 92 + r() * 80, k = 6 + r() * 16, p = []; for (let j = 0; j < 6; j++) { const a = j / 6 * 6.283 + r() * .5; p.push(f1(x + Math.cos(a) * k) + ',' + f1(y + Math.sin(a) * k * .3)); } ice += '<polygon points="' + p.join(' ') + '" fill="#DCE8EA" opacity="' + (.35 + r() * .4).toFixed(2) + '"/>'; }
    let rip = ''; for (let i = 0; i < 60; i++) { const x = r() * 3200, y = 90 + r() * 90; rip += '<path d="M' + f1(x) + ' ' + f1(y) + 'q8-5 16 0t16 0"/>'; }
    const bank = (y0, dir) => { let d = 'M0 ' + y0; for (let x = 0; x <= 1600; x += 40) d += 'L' + x + ' ' + f1(y0 + dir * (6 + Math.sin(x / 90) * 6 + r() * 5)); return d + 'L1600 ' + (dir < 0 ? 0 : 260) + 'L0 ' + (dir < 0 ? 0 : 260) + 'Z'; };
    // суда АО «Омтранснефтепродукт» по данным флота с omtnp.ru (длина, высота борта, осадка в метрах), силуэты как на их чертежах;
    // цвета фирменные: корпус #243855, красный #c8372d. По высоте корпус растянут, иначе судно читается как линия.
    const S = 4.2, VZ = 2.2, k = S / 10, HULL = '#243855', RED = '#c8372d', WHITE = '#F6F8F8', GREY = '#9AA8B6', LINE = '#7f919b';
    const sz = (L, board, draft) => { const T = draft * S * VZ; return { W: L * S, y0: -(board * S * VZ - T), yk: T }; };
    const box = (x, y, w, h, fill, line) => '<rect x="' + f1(x) + '" y="' + f1(y) + '" width="' + f1(w) + '" height="' + f1(h) + '" fill="' + fill + '"' + (line ? ' stroke="' + LINE + '" stroke-width=".8"' : '') + '/>';
    const ln = (d, c = GREY, w = 1.2) => '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round"/>';
    function tanker375() { // самоходное нефтеналивное, проект 375: 85,13 м, борт 2,8 м, осадка 2,1 м
      const { W, y0, yk } = sz(85.13, 2.8, 2.1), sx = W * .02, sw = W * .15;
      let o = '<path d="M0 ' + f1(y0 + 4 * k) + 'L' + f1(W * .9) + ' ' + f1(y0) + 'L' + f1(W) + ' ' + f1(y0 - 10 * k) + 'L' + f1(W - 3.2 * S) + ' ' + f1(yk) + 'H' + f1(1.8 * S) + 'L0 ' + f1(y0 + 12 * k) + 'Z" fill="' + HULL + '"/>';
      o += box(W * .01, -2.4, W * .93, 2.4, RED);
      o += ln('M' + f1(W * .2) + ' ' + f1(y0 - 8 * k) + 'H' + f1(W * .94));
      for (let i = 0; i < 7; i++) o += box(W * (.22 + i * .1), y0 - 6 * k, W * .04, 6 * k, GREY);
      o += box(sx, y0 - 26 * k, sw, 26 * k, WHITE, 1) + box(sx + sw * .1, y0 - 50 * k, sw * .8, 24 * k, WHITE, 1) + box(sx + sw * .05, y0 - 72 * k, sw * .95, 22 * k, WHITE, 1);
      o += box(sx + sw * .14, y0 - 66 * k, sw * .78, 7 * k, '#254a5c') + box(sx + sw * .62, y0 - 44 * k, sw * .2, 16 * k, RED);
      o += ln('M' + f1(sx + sw * .5) + ' ' + f1(y0 - 72 * k) + 'V' + f1(y0 - 110 * k) + 'M' + f1(sx + sw * .3) + ' ' + f1(y0 - 96 * k) + 'H' + f1(sx + sw * .7), LINE);
      o += ln('M' + f1(W * .97) + ' ' + f1(y0 - 10 * k) + 'V' + f1(y0 - 46 * k), LINE);
      return o;
    }
    function convoy() { // толкач проекта 1741 А (33,9 м) и нефтеналивная баржа проекта 81371 (71,8 м, 1 599 т)
      const p = sz(33.9, 2.7, 1.5), b = sz(71.8, 2.0, 1.7), a = p.W * .28, e = p.W * .72, D = p.yk - p.y0;
      let o = '<path d="M0 ' + f1(p.y0 + 6 * k) + 'L' + f1(p.W * .2) + ' ' + f1(p.y0) + 'H' + f1(p.W) + 'V' + f1(p.yk - 4 * k) + 'L' + f1(p.W - S) + ' ' + f1(p.yk) + 'H' + f1(2 * S) + 'L0 ' + f1(p.y0 + D * .55) + 'Z" fill="' + HULL + '"/>';
      o += box(p.W * .02, -2.4, p.W * .96, 2.4, RED);
      o += box(a, p.y0 - 24 * k, e - a, 24 * k, WHITE, 1) + box(a + (e - a) * .3, p.y0 - 50 * k, (e - a) * .65, 26 * k, WHITE, 1);
      o += box(a + (e - a) * .34, p.y0 - 46 * k, (e - a) * .55, 7 * k, '#254a5c') + box(a + (e - a) * .12, p.y0 - 44 * k, (e - a) * .12, 20 * k, RED);
      o += ln('M' + f1(a + (e - a) * .6) + ' ' + f1(p.y0 - 50 * k) + 'V' + f1(p.y0 - 100 * k) + 'M' + f1(a + (e - a) * .45) + ' ' + f1(p.y0 - 84 * k) + 'H' + f1(a + (e - a) * .75), LINE);
      const x = p.W + .6;
      o += '<path d="M' + f1(x) + ' ' + f1(b.y0) + 'H' + f1(x + b.W) + 'L' + f1(x + b.W - 2.6 * S) + ' ' + f1(b.yk) + 'H' + f1(x + 2.6 * S) + 'Z" fill="' + HULL + '"/>';
      o += box(x + b.W * .02, -2.4, b.W * .95, 2.4, RED) + box(x + b.W * .06, b.y0 - 7 * k, b.W * .88, 7 * k, '#3A4E6B');
      for (let i = 0; i < 6; i++) o += box(x + b.W * (.12 + i * .14), b.y0 - 15 * k, b.W * .05, 8 * k, GREY);
      o += ln('M' + f1(x + b.W * .04) + ' ' + f1(b.y0 - 18 * k) + 'H' + f1(x + b.W * .96));
      return o;
    }
    rv.innerHTML =
      '<defs><linearGradient id="rvW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2F6A9A"/><stop offset="1" stop-color="#18304F"/></linearGradient></defs>' +
      '<rect width="1600" height="260" fill="url(#rvW)"/>' +
      '<g id="rvRip" fill="none" stroke="#BFDADA" stroke-width="1.6" stroke-linecap="round" opacity=".45">' + rip + '</g>' +
      '<g id="rvIce">' + ice + '</g>' +
      '<g id="rvTanker">' + tanker375() + '</g><g id="rvConvoy">' + convoy() + '</g>' +
      '<path d="' + bank(62, -1) + '" fill="#22344F"/><path d="' + bank(200, 1) + '" fill="#22344F"/>' +
      '<path d="M0 64Q400 54 800 66T1600 62" fill="none" stroke="#E7EEED" stroke-width="3" opacity=".6"/><path d="M0 198Q400 208 800 196T1600 200" fill="none" stroke="#E7EEED" stroke-width="3" opacity=".6"/>';
    live(rv, t => {
      $('rvRip').setAttribute('transform', 'translate(' + f1((t / 40) % 1600 - 1600) + ' 0)'); // течение вправо, набор вдвое шире ленты
      $('rvIce').setAttribute('transform', 'translate(' + f1((t / 90) % 1600 - 1600) + ' 0)');
      // танкер идёт дальним ходом, состав с толкачом — ближе к берегу и медленнее
      $('rvTanker').setAttribute('transform', 'translate(' + f1(-380 + (t / 26 + 710) % 2400) + ' ' + f1(122 + Math.sin(t / 900) * 1.2) + ')');
      $('rvConvoy').setAttribute('transform', 'translate(' + f1(-480 + (t / 38 + 1300) % 2560) + ' ' + f1(176 + Math.sin(t / 1100 + 1) * 1.2) + ')');
    });
  }
})();
