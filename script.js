(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------- decoding text ---------- */
  const GLYPHS = 'アカサタナハマヤラワ01<>/#%';
  function decode(el) {
    const text = el.dataset.text || (el.dataset.text = el.textContent);
    el.setAttribute('aria-label', text);
    const start = performance.now(), len = 650;
    clearInterval(el.timer);
    el.timer = setInterval(() => {
      const p = (performance.now() - start) / len;
      if (p >= 1) { clearInterval(el.timer); el.textContent = text; return; }
      el.textContent = [...text].map((c, i) =>
        c === ' ' || i < p * text.length ? c : GLYPHS[Math.random() * GLYPHS.length | 0]).join('');
    }, 45);
  }
  const seen = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { decode(e.target); seen.unobserve(e.target); }
  }), { threshold: .6 });
  $$('[data-decode]').forEach(el => seen.observe(el));

  /* ---------- current section in the menu ---------- */
  const links = $$('.bar nav a');
  const spy = new IntersectionObserver(es => es.forEach(e => {
    const a = links.find(l => l.hash === '#' + e.target.id);
    if (a) a.classList.toggle('on', e.isIntersecting);
  }), { rootMargin: '-50% 0px -50% 0px' });
  $$('main section').forEach(s => spy.observe(s));

  /* ---------- experience tabs ---------- */
  const tabs = $$('[role=tab]');
  function select(tab, animate, focus) {
    tabs.forEach(t => {
      const on = t === tab, panel = document.getElementById(t.getAttribute('aria-controls'));
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      panel.hidden = !on;
      panel.classList.toggle('swap', on && !!animate);
    });
    if (focus) tab.focus();
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t, true));
    t.addEventListener('keydown', e => {
      const to = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      select(tabs[(to + tabs.length) % tabs.length], true, true);
    });
  });
  select(tabs[0]);

  /* ---------- copy email ---------- */
  const copy = $('#copy');
  copy.addEventListener('click', async () => {
    let msg = 'Email copied';
    try { await navigator.clipboard.writeText('uncianomarkjoseph@gmail.com'); }
    catch { msg = 'Copy failed, select it above'; }
    copy.textContent = msg;
    $('#status').textContent = msg;
    setTimeout(() => { copy.textContent = 'Copy email'; }, 2200);
  });

  /* ---------- night city ---------- */
  const cv = $('#city'), ctx = cv.getContext('2d');
  let W, H, layers = [], rain = [], cars = [], raf = 0, visible = true, mx = 0, px = 0, last = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.random() * a.length | 0];

  function makeLayer(depth) {               // 0 = far, 2 = near
    const c = document.createElement('canvas'), pad = 80;
    c.width = W + pad * 2; c.height = H;
    const g = c.getContext('2d');
    const body = ['#3a1230', '#1f0f24', '#0d0a13'][depth];
    let x = -20;
    while (x < c.width) {
      const w = rnd(45, 95) * (1 + depth * .45);
      const h = H * rnd([.5, .34, .16][depth], [.86, .68, .42][depth]);
      const y = H - h;
      g.fillStyle = body;
      g.fillRect(x, y, w, h);
      if (Math.random() < .5) g.fillRect(x + w * .2, y - 18, w * .45, 18);
      if (Math.random() < .5) g.fillRect(x + w * .5, y - rnd(30, 80), 2, 80);
      const s = 3 + depth, step = 9 + depth * 4, tint = pick(['#fcee0a', '#19dff5', '#ff6a3d']);
      for (let wy = y + 10; wy < H; wy += step)
        for (let wx = x + 7; wx < x + w - 7; wx += step)
          if (Math.random() < .2) {
            g.globalAlpha = rnd(.15, .4 + depth * .2);
            g.fillStyle = tint;
            g.fillRect(wx, wy, s, s * .7);
          }
      g.globalAlpha = 1;
      if (depth && Math.random() < .5) {    // vertical neon sign
        const col = pick(['#ff2350', '#19dff5', '#fcee0a']), size = 13 + depth * 5;
        g.save();
        g.shadowColor = col; g.shadowBlur = 20; g.fillStyle = col;
        g.font = `700 ${size}px "Yu Gothic","Meiryo","Noto Sans JP",sans-serif`;
        [...pick(['ネオン', '人材', '研修', '電脳都市', '未来'])].forEach((ch, i) =>
          g.fillText(ch, x + 8, y + 34 + i * (size + 5)));
        g.restore();
      }
      x += w + rnd(-6, 16);
    }
    return { c, pad, shift: [8, 22, 48][depth] };
  }

  function build() {
    const r = cv.getBoundingClientRect();
    if (!r.width) return;
    W = Math.round(r.width); H = Math.round(r.height);
    const d = Math.min(devicePixelRatio || 1, 2);
    cv.width = W * d; cv.height = H * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    layers = [0, 1, 2].map(makeLayer);
    rain = Array.from({ length: Math.min(260, W / 5 | 0) }, () =>
      ({ x: rnd(0, W * 1.2), y: rnd(0, H), l: rnd(12, 34), v: rnd(700, 1300) }));
    cars = Array.from({ length: 7 }, () => {
      const dir = pick([-1, 1]);
      return { x: rnd(0, W), y: H * rnd(.16, .52), dir, v: rnd(60, 190), col: dir > 0 ? '#ff2350' : '#e8fbff' };
    });
    draw(0);
  }

  function draw(dt) {
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#0a090d'); sky.addColorStop(.45, '#3b0f2f'); sky.addColorStop(.8, '#c22a45');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    px += (mx - px) * Math.min(1, dt * 4);
    layers.forEach((l, i) => {
      ctx.drawImage(l.c, -l.pad + px * l.shift, 0);
      if (i === 0) cars.forEach(c => {
        c.x += c.dir * c.v * dt;
        if (c.x < -90) c.x = W + 80; else if (c.x > W + 90) c.x = -80;
        const t = ctx.createLinearGradient(c.x, 0, c.x - c.dir * 70, 0);
        t.addColorStop(0, c.col); t.addColorStop(1, 'transparent');
        ctx.fillStyle = t;
        ctx.fillRect(Math.min(c.x, c.x - c.dir * 70), c.y, 70, 2);
      });
    });
    ctx.strokeStyle = 'rgba(190,225,240,.28)'; ctx.lineWidth = 1; ctx.beginPath();
    rain.forEach(d => {
      d.y += d.v * dt; d.x -= d.v * .16 * dt;
      if (d.y > H) { d.y = -d.l; d.x = rnd(0, W * 1.2); }
      ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - d.l * .16, d.y + d.l);
    });
    ctx.stroke();
  }

  function loop(t) {
    const dt = Math.min(.05, (t - last) / 1000 || 0);
    last = t;
    draw(dt);
    raf = requestAnimationFrame(loop);
  }
  function startCity() {
    cancelAnimationFrame(raf);
    if (visible && layers.length) { last = performance.now(); raf = requestAnimationFrame(loop); }
  }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; startCity(); }).observe(cv);
  addEventListener('pointermove', e => { mx = .5 - e.clientX / innerWidth; }, { passive: true });
  let rs, lastW = 0;
  new ResizeObserver(() => {
    clearTimeout(rs);
    rs = setTimeout(() => {                 // ignore mobile address-bar height jitter
      if (cv.clientWidth === lastW && Math.abs(cv.clientHeight - H) < 120) return;
      lastW = cv.clientWidth; build();
    }, 150);
  }).observe(cv);

  build();
  lastW = W;
  startCity();
})();
