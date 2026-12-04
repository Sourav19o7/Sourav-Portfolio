(() => {
  'use strict';

  window.__agents = true;

  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const SPEED = 2.2;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const raf = () => new Promise(r => requestAnimationFrame(r));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];

  /* ───────────── static behaviour (works without the build) ───────────── */

  const filterBtns = $$('[data-filter]');
  const filterItems = $$('.projects > li');
  filterBtns.forEach(btn => btn.addEventListener('click', () => {
    const f = btn.dataset.filter;
    filterBtns.forEach(b => b.classList.toggle('is-active', b === btn));
    filterItems.forEach(li => { li.hidden = f !== 'all' && li.dataset.cat !== f; });
  }));

  const form = $('[data-form]');
  const formBtn = $('[data-form-btn]');
  if (form) {
    const inputs = $$('[data-form-input]', form);
    inputs.forEach(input => input.addEventListener('input', () => {
      formBtn.disabled = !form.checkValidity();
    }));
    form.addEventListener('submit', () => {
      inputs.forEach(input => { input.value = input.value.trim(); });
      form.elements.email.value = form.elements.email.value.toLowerCase();
      formBtn.textContent = 'Sending…';
      formBtn.disabled = true;
    });
  }

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  $$('[data-carousel]').forEach(el => {
    const track = $('.car-track', el);
    const slides = $$('.car-slide', el);
    const dotsBox = $('.car-dots', el);
    const count = $('.car-count', el);
    const bar = $('.car-bar', el);
    const interval = +el.dataset.autoplay || 0;
    let idx = 0;
    let timer = null;
    let inView = false;
    let held = false;
    let drag = null;
    let suppressClick = false;

    const pad = n => String(n).padStart(2, '0');
    const offset = i => slides[i].offsetLeft - slides[0].offsetLeft;
    const maxScroll = () => track.scrollWidth - track.clientWidth;
    const atEnd = () => track.scrollLeft >= maxScroll() - 4;
    const stepSize = () => (slides.length > 1 ? offset(1) : track.clientWidth) || 1;

    const dots = slides.map((_, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'Go to slide ' + (i + 1));
      b.addEventListener('click', () => go(i, true));
      dotsBox.append(b);
      return b;
    });

    function paint(i) {
      idx = i;
      dots.forEach((d, n) => d.classList.toggle('is-on', n === i));
      slides.forEach((sl, n) => sl.classList.toggle('is-active', n === i));
      count.textContent = pad(i + 1) + ' / ' + pad(slides.length);
    }

    function restartBar() {
      if (!bar || !interval) return;
      bar.style.animation = 'none';
      void bar.offsetWidth;
      bar.style.animation = `car-bar ${interval}ms linear forwards`;
    }

    function go(i, user) {
      const n = clamp(i, 0, slides.length - 1);
      track.scrollTo({ left: Math.min(offset(n), maxScroll()), behavior: reduceMotion ? 'auto' : 'smooth' });
      paint(n);
      if (user) restart();
    }

    const next = user => go(atEnd() || idx >= slides.length - 1 ? 0 : idx + 1, user);
    const prev = user => go(idx <= 0 ? slides.length - 1 : idx - 1, user);

    function stop() {
      clearInterval(timer);
      timer = null;
      el.classList.add('is-paused');
    }

    function restart() {
      stop();
      if (!interval || reduceMotion || !inView || held || document.hidden) return;
      el.classList.remove('is-paused');
      restartBar();
      timer = setInterval(() => { next(false); restartBar(); }, interval);
    }

    $('[data-prev]', el).addEventListener('click', () => prev(true));
    $('[data-next]', el).addEventListener('click', () => next(true));

    let frameId = 0;
    track.addEventListener('scroll', () => {
      cancelAnimationFrame(frameId);
      frameId = requestAnimationFrame(() => {
        const i = clamp(Math.round(track.scrollLeft / stepSize()), 0, slides.length - 1);
        if (i !== idx) paint(i);
      });
    }, { passive: true });

    track.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); next(true); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); prev(true); }
    });

    track.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      drag = { x: e.clientX, left: track.scrollLeft, moved: false };
    });
    window.addEventListener('pointermove', e => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) < 6) return;
      drag.moved = true;
      track.classList.add('is-drag');
      track.scrollLeft = drag.left - dx;
    });
    window.addEventListener('pointerup', () => {
      if (!drag) return;
      const moved = drag.moved;
      drag = null;
      track.classList.remove('is-drag');
      suppressClick = moved;
      if (moved) go(Math.round(track.scrollLeft / stepSize()), true);
    });
    track.addEventListener('click', e => {
      if (!suppressClick) return;
      e.preventDefault();
      suppressClick = false;
    }, true);

    el.addEventListener('pointerenter', () => { held = true; stop(); });
    el.addEventListener('pointerleave', () => { held = false; restart(); });
    el.addEventListener('focusin', () => { held = true; stop(); });
    el.addEventListener('focusout', () => { held = false; restart(); });
    document.addEventListener('visibilitychange', restart);
    new IntersectionObserver(([e]) => { inView = e.isIntersecting; restart(); }, { threshold: 0.35 }).observe(el);

    el._car = { next, prev, go };
    paint(0);
  });

  $$('.card, .stat, .project, .stage, .gcard, .flag').forEach(card => {
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - r.left).toFixed(0) + 'px');
      card.style.setProperty('--my', (e.clientY - r.top).toFixed(0) + 'px');
    });
  });

  const portrait = $('.portrait');
  const heroEl = $('#hero');
  if (portrait && heroEl && !reduceMotion) {
    const target = { x: 0, y: 0 };
    const pos = { x: 0, y: 0 };
    const vel = { x: 0, y: 0 };
    let raf = 0;
    const settle = () => {
      let moving = false;
      ['x', 'y'].forEach(k => {
        vel[k] = (vel[k] + (target[k] - pos[k]) * 0.09) * 0.82;
        pos[k] += vel[k];
        if (Math.abs(vel[k]) > 0.0004 || Math.abs(target[k] - pos[k]) > 0.0004) moving = true;
      });
      portrait.style.setProperty('--px', pos.x.toFixed(4));
      portrait.style.setProperty('--py', pos.y.toFixed(4));
      raf = moving ? requestAnimationFrame(settle) : 0;
    };
    const aim = (x, y) => { target.x = x; target.y = y; if (!raf) raf = requestAnimationFrame(settle); };
    heroEl.addEventListener('pointermove', e => {
      const r = heroEl.getBoundingClientRect();
      aim((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5);
    });
    heroEl.addEventListener('pointerleave', () => aim(0, 0));
  }

  const progress = $('[data-progress]');
  const navLinks = $$('.topnav a');
  const spy = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      navLinks.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('main > section[id]').forEach(sec => spy.observe(sec));
  addEventListener('scroll', () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? clamp(scrollY / max, 0, 1) : 0})`;
  }, { passive: true });

  const logBox = $('[data-buildlog]');
  $('[data-buildlog-toggle]').addEventListener('click', () => logBox.classList.toggle('is-collapsed'));
  if (innerWidth >= 1900) logBox.classList.remove('is-collapsed');

  const sessionText = $('[data-session-text]');
  const sessionBtn = $('[data-session-btn]');

  if (!root.classList.contains('js-build')) {
    $$('.r-status').forEach(el => { el.textContent = 'done'; });
    return;
  }

  /* ───────────── build engine ───────────── */

  const CANCEL = Symbol('cancel');
  const state = { epoch: 0, started: new Set(), events: 0, t0: performance.now() };
  const zones = $$('[data-zone]');
  const layer = $('[data-agents-layer]');
  const logList = $('[data-buildlog-list]');
  const logCount = $('[data-buildlog-count]');

  const COMMENTS = {
    architect: ['grid holds', '8px rhythm', 'section order ok', 'anchors wired'],
    pixel: ['contrast ok', 'radius 16', 'tightened kerning', 'lazy-loading images'],
    scribe: ['tone: plain', 'trimmed a filler word', 'dates in order', 'reads clean'],
    forge: ['lint clean', 'no console errors', 'links resolve', 'zero dependencies'],
    sentinel: ['LGTM', 'approved', 'no nits', 'ship it']
  };

  const visible = el => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.bottom > 60 && r.top < innerHeight - 20;
  };

  const anchor = ({ el, fx = 0.5, fy = 0.5, ox = 0, oy = 0 }) => () => {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width * fx + ox, y: r.top + r.height * fy + oy };
  };

  function log(agent, msg) {
    state.events++;
    const li = document.createElement('li');
    const t = document.createElement('time');
    const who = document.createElement('b');
    const text = document.createElement('span');
    t.textContent = ((performance.now() - state.t0) / 1000).toFixed(1) + 's';
    who.textContent = agent.name;
    who.style.color = agent.color;
    text.textContent = msg;
    li.append(t, who, text);
    logList.append(li);
    while (logList.children.length > 6) logList.firstChild.remove();
    logCount.textContent = state.events + ' events';
  }

  class Agent {
    constructor(key, name) {
      this.key = key;
      this.name = name;
      this.color = getComputedStyle(root).getPropertyValue('--' + key).trim();
      this.row = $(`[data-agent-row="${key}"]`);
      this.x = rand(0.1, 0.9) * innerWidth;
      this.y = -60;
      this.vx = 0;
      this.vy = 0;
      this.targetFn = null;
      this.arrive = null;
      this.hook = null;
      this.tail = Promise.resolve();
      this.queued = 0;
      this.ep = 0;
      this.selEl = null;
      this.nextIdle = performance.now() + rand(7000, 11000);

      this.sel = document.createElement('div');
      this.sel.className = 'sel';
      this.sel.style.setProperty('--c', this.color);
      this.sel.innerHTML = '<span class="sel-tag"></span><i></i><i></i><i></i><i></i>';
      this.selTag = $('.sel-tag', this.sel);

      this.el = document.createElement('div');
      this.el.className = 'agent';
      this.el.style.setProperty('--c', this.color);
      this.el.innerHTML =
        '<svg class="agent-ptr" viewBox="0 0 20 24"><path d="M3 2.5v17l4.6-4.2 3.1 6.6 3-1.4-3.1-6.5 6.2-.3z" fill="var(--c)" stroke="#0a0c0b" stroke-width="1.5" stroke-linejoin="round"/></svg>' +
        '<span class="agent-ping"></span>' +
        `<span class="agent-tag"><b>${name}</b><em>idle</em></span>` +
        '<span class="agent-say"></span>';
      this.ptr = $('.agent-ptr', this.el);
      this.tagEm = $('.agent-tag em', this.el);
      this.bubble = $('.agent-say', this.el);
      layer.append(this.sel, this.el);
    }

    check() { if (this.ep !== state.epoch || (this.idling && this.abortIdle)) throw CANCEL; }

    async wait(ms) { await sleep(ms / SPEED); this.check(); }

    status(text) {
      this.tagEm.textContent = text;
      if (this.row) $('.r-status', this.row).textContent = text;
    }

    setBusy(b) { if (this.row) this.row.dataset.busy = b ? '1' : '0'; }

    moveTo(spec, { timeout = 1300 } = {}) {
      this.el.classList.add('is-live');
      this.targetFn = typeof spec === 'function' ? spec : anchor(spec);
      return new Promise(res => {
        const to = setTimeout(() => { this.arrive = null; res(); }, timeout);
        this.arrive = () => { clearTimeout(to); res(); };
      }).then(() => this.check());
    }

    select(el, label) {
      this.selEl = el;
      this.selTag.textContent = label || el.dataset.name || el.tagName.toLowerCase();
      this.sel.classList.add('is-on');
    }

    deselect() { this.selEl = null; this.sel.classList.remove('is-on'); }

    say(text, ms = 1500) {
      this.bubble.textContent = text;
      this.bubble.classList.add('is-on');
      clearTimeout(this._say);
      this._say = setTimeout(() => this.bubble.classList.remove('is-on'), ms);
    }

    ripple() {
      this.el.classList.remove('is-click');
      void this.el.offsetWidth;
      this.el.classList.add('is-click');
    }

    update(dt) {
      const t = this.targetFn && this.targetFn();
      if (t) {
        const tx = clamp(t.x, 14, innerWidth - 14);
        const ty = clamp(t.y, 66, innerHeight - 52);
        const k = 560, c = 42;
        this.vx += ((tx - this.x) * k - this.vx * c) * dt;
        this.vy += ((ty - this.y) * k - this.vy * c) * dt;
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        if (this.arrive && Math.hypot(tx - this.x, ty - this.y) < 10 && Math.hypot(this.vx, this.vy) < 140) {
          const done = this.arrive;
          this.arrive = null;
          done();
        }
      }
      this.el.style.transform = `translate3d(${this.x.toFixed(1)}px,${this.y.toFixed(1)}px,0)`;
      this.el.classList.toggle('is-flip', this.x > innerWidth - 260);
      this.ptr.style.transform = `rotate(${clamp(this.vx * 0.008, -14, 14).toFixed(1)}deg)`;
      if (this.hook) this.hook(this);
      if (this.selEl) {
        const r = this.selEl.getBoundingClientRect();
        this.sel.style.transform = `translate3d(${(r.left - 5).toFixed(1)}px,${(r.top - 5).toFixed(1)}px,0)`;
        this.sel.style.width = (r.width + 10).toFixed(1) + 'px';
        this.sel.style.height = (r.height + 10).toFixed(1) + 'px';
      }
    }

    run(task, ep = state.epoch) {
      this.queued++;
      if (this.idling) this.abortIdle = true;
      this.tail = this.tail.then(async () => {
        try {
          if (ep !== state.epoch) return;
          this.ep = ep;
          this.deselect();
          this.setBusy(true);
          await task(this);
        } catch (e) {
          if (e !== CANCEL) console.error(e);
        } finally {
          this.queued--;
          this.hook = null;
          if (!this.queued) {
            this.setBusy(false);
            this.status('idle');
            this.deselect();
          }
        }
      });
      return this.tail;
    }
  }

  const A = {
    architect: new Agent('architect', 'Architect'),
    pixel: new Agent('pixel', 'Pixel'),
    scribe: new Agent('scribe', 'Scribe'),
    forge: new Agent('forge', 'Forge'),
    sentinel: new Agent('sentinel', 'Sentinel')
  };
  const agents = Object.values(A);

  /* ───────────── text typing ───────────── */

  function textNodes(el) {
    const out = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) if (walker.currentNode.nodeValue.trim()) out.push(walker.currentNode);
    return out;
  }

  function prime(el) {
    if (!el._nodes) {
      el._nodes = textNodes(el);
      el._full = el._nodes.map(n => n.nodeValue.replace(/\s+/g, ' '));
    }
    el._nodes.forEach((n, i) => { n.nodeValue = el._full[i]; });
    el.style.minHeight = '';
    el.style.minHeight = el.getBoundingClientRect().height + 'px';
    el._nodes.forEach(n => { n.nodeValue = ''; });
    el.classList.remove('is-typed', 'is-typing');
  }

  function finishType(el) {
    if (!el._nodes) return;
    el._nodes.forEach((n, i) => { n.nodeValue = el._full[i]; });
    el.style.minHeight = '';
    el.classList.remove('is-typing');
    el.classList.add('is-typed');
  }

  function paint(el, shown) {
    let rem = shown;
    el._nodes.forEach((n, i) => {
      const t = el._full[i];
      n.nodeValue = t.slice(0, clamp(rem, 0, t.length));
      rem -= t.length;
    });
  }

  function caretPoint(el, shown) {
    let rem = shown;
    for (let i = 0; i < el._nodes.length; i++) {
      const len = el._full[i].length;
      if (rem <= len) {
        if (rem === 0) break;
        const range = document.createRange();
        range.setStart(el._nodes[i], rem - 1);
        range.setEnd(el._nodes[i], rem);
        const rects = range.getClientRects();
        const rc = rects[rects.length - 1] || range.getBoundingClientRect();
        return { x: rc.right + 2, y: rc.top + rc.height * 0.7 };
      }
      rem -= len;
    }
    const r = el.getBoundingClientRect();
    return { x: r.left, y: r.top + 12 };
  }

  async function typeEl(a, el) {
    if (el.classList.contains('is-typed')) return;
    if (!visible(el)) { finishType(el); return; }
    const total = el._full.reduce((s, t) => s + t.length, 0);
    const cps = +el.dataset.cps || Math.max(140, total / 0.4);
    a.status('typing ' + (el.dataset.name || 'text'));
    await a.moveTo({ el, fx: 0, fy: 0.5, ox: -8 });
    a.select(el, el.dataset.name);
    el.classList.add('is-typing');
    let shown = 0;
    a.targetFn = () => caretPoint(el, shown);
    const t0 = performance.now();
    while (shown < total) {
      await raf();
      a.check();
      const n = Math.min(total, Math.floor(((performance.now() - t0) / 1000) * cps) + 1);
      if (n !== shown) { shown = n; paint(el, shown); }
    }
    finishType(el);
    log(a, `write ${el.dataset.name} (${total} chars)`);
    await a.wait(160);
    a.deselect();
  }

  /* ───────────── blocks & counters ───────────── */

  const setCount = (el, n) => { el.textContent = (el.dataset.prefix || '') + n + (el.dataset.suffix || ''); };

  function countSet(el, n) { el._tok = (el._tok || 0) + 1; setCount(el, n); }

  function countUp(el, ms = 700) {
    const to = +el.dataset.count;
    const tok = el._tok = (el._tok || 0) + 1;
    const t0 = performance.now();
    const step = now => {
      if (el._tok !== tok) return;
      const p = clamp((now - t0) / ms, 0, 1);
      setCount(el, Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function finishBlock(el, agent) {
    if (agent) el.style.setProperty('--agent', agent.color);
    Array.from(el.children).forEach((c, i) => c.style.setProperty('--i', i));
    el.classList.add('is-built');
    $$('[data-count]', el).forEach(c => (agent ? countUp(c) : countSet(c, +c.dataset.count)));
  }

  async function placeBlock(a, el) {
    if (el.classList.contains('is-built')) return;
    const name = el.dataset.name || 'block';
    if (!visible(el)) { finishBlock(el, a); return; }
    if (el.hasAttribute('data-fast')) {
      a.status('painting ' + name);
      a.targetFn = anchor({ el, fx: 0.5, fy: 0.4 });
      await a.wait(120);
      finishBlock(el, a);
      log(a, '+ ' + name);
      await a.wait(110);
      return;
    }
    a.status('placing ' + name);
    await a.moveTo({ el, fx: rand(0.35, 0.65), fy: 0.35 });
    a.select(el, name);
    await a.wait(240);
    a.ripple();
    finishBlock(el, a);
    log(a, '+ ' + name);
    await a.wait(420);
    a.deselect();
    const car = $('[data-carousel]', el);
    const nextBtn = car && $('[data-next]', car);
    if (nextBtn && visible(nextBtn)) {
      a.status('testing carousel');
      await a.moveTo({ el: nextBtn });
      a.ripple();
      car._car.next(true);
      log(a, 'click next in ' + name);
      await a.wait(260);
    }
  }

  /* ───────────── avatar drag (Pixel) ───────────── */

  const fig = $('[data-drag]');
  const slot = $('[data-slot]');

  function dropAvatar() {
    ['--dx', '--dy', '--rot', '--sc'].forEach(p => fig.style.removeProperty(p));
    fig.classList.remove('is-held');
    fig.classList.add('is-dropped');
    slot.classList.add('is-filled');
  }

  async function dragAvatar(a) {
    if (fig.classList.contains('is-dropped')) return;
    const center = () => { const r = fig.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
    const home = () => { const r = slot.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
    a.status('grabbing img.portrait');
    await a.moveTo(center);
    a.select(fig, 'img.portrait');
    a.ripple();
    fig.classList.add('is-held');
    const grab = { x: a.x - center().x, y: a.y - center().y };
    const d0 = Math.hypot(center().x - home().x, center().y - home().y) || 1;
    a.status('dragging img.portrait');
    a.hook = () => {
      const h = home();
      const dx = a.x - grab.x - h.x;
      const dy = a.y - grab.y - h.y;
      const p = clamp(Math.hypot(dx, dy) / d0, 0, 1);
      fig.style.setProperty('--dx', dx.toFixed(1) + 'px');
      fig.style.setProperty('--dy', dy.toFixed(1) + 'px');
      fig.style.setProperty('--rot', (p * 7).toFixed(2) + 'deg');
      fig.style.setProperty('--sc', (1 - p * 0.12).toFixed(3));
    };
    await a.moveTo(() => { const h = home(); return { x: h.x + grab.x, y: h.y + grab.y }; }, { timeout: 1800 });
    a.hook = null;
    dropAvatar();
    a.ripple();
    log(a, '+ img.portrait (800 × 1000)');
    await a.wait(700);
    a.deselect();
  }

  /* ───────────── zone orchestration ───────────── */

  function initZone(z) {
    const s = { typedDone: false, extra: 0, shipping: false, ep: state.epoch };
    s.ready = new Promise(r => { s.resolve = r; });
    z._s = s;
  }

  function sessionUi() {
    const open = [...state.started].filter(z => !z.classList.contains('is-shipped')).length;
    const building = open > 0;
    sessionText.textContent = building ? '5 agents building' : '5 agents live · idle';
    sessionBtn.hidden = false;
    sessionBtn.dataset.mode = building ? 'skip' : 'rebuild';
    sessionBtn.textContent = building ? 'skip build' : '↻ rebuild';
  }

  async function scaffold(a, z) {
    const id = z.id;
    if (visible(z)) {
      a.status('scaffolding #' + id);
      const head = $('.sec-head', z) || $('.hero-copy', z);
      await a.moveTo({ el: head, fx: 0.02, fy: 0.1 });
      a.select(z, 'section#' + id);
      await a.wait(380);
    }
    z.classList.add('is-scaffolded');
    log(a, 'scaffold #' + id);
    await a.wait(260);
    a.deselect();
    z._s.resolve();
  }

  async function review(a, z) {
    const marks = $$('mark[data-pick]', z);
    if (visible(z)) {
      for (const m of marks) {
        a.status('highlighting');
        await a.moveTo({ el: m, fx: 0.5, fy: 0.8 });
        a.select(m, 'selection');
        await a.wait(260);
        m.classList.add('is-picked');
        await a.wait(240);
      }
      a.deselect();
      a.status('reviewing #' + z.id);
      await a.moveTo({ el: z, fx: 0.92, fy: 1, oy: -56 });
      a.select(z, 'review #' + z.id);
      await a.wait(520);
      a.say(pick(COMMENTS.sentinel), 1400);
      await a.wait(700);
      a.deselect();
    } else {
      marks.forEach(m => m.classList.add('is-picked'));
    }
    z.classList.add('is-shipped');
    log(a, '✓ shipped #' + z.id);
    sessionUi();
  }

  function maybeShip(z) {
    const s = z._s;
    if (s.shipping || !s.typedDone || s.extra > 0) return;
    const pending = $$('[data-block]', z).some(b => !b.classList.contains('is-built') && !b.closest('[hidden]'));
    if (pending) return;
    s.shipping = true;
    A.sentinel.run(a => review(a, z), s.ep);
  }

  async function startZone(z) {
    if (state.started.has(z)) return;
    state.started.add(z);
    const s = z._s;
    s.ep = state.epoch;
    sessionUi();
    if (z.dataset.zone === 'hero') await sleep(180);
    if (s.ep !== state.epoch) return;

    A.architect.run(a => scaffold(a, z), s.ep);

    s.ready.then(() => A.scribe.run(async a => {
      for (const el of $$('[data-type]', z)) {
        await typeEl(a, el);
        await a.wait(110);
      }
      s.typedDone = true;
      maybeShip(z);
    }, s.ep));

    if (z.dataset.zone === 'hero') {
      s.extra++;
      s.ready.then(() => A.pixel.run(async a => {
        await dragAvatar(a);
        s.extra--;
        maybeShip(z);
      }, s.ep));
    }
  }

  function startBlock(b) {
    const z = b.closest('[data-zone]');
    const s = z._s;
    const ep = state.epoch;
    const owner = A[b.dataset.block] || A.forge;
    s.ready.then(() => owner.run(async a => {
      await placeBlock(a, b);
      maybeShip(z);
    }, ep));
  }

  const zoneIO = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) startZone(e.target); });
  }, { threshold: 0, rootMargin: '0px 0px -12% 0px' });

  const blockIO = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting || e.target.classList.contains('is-built') || e.target._queued === state.epoch) return;
      e.target._queued = state.epoch;
      startBlock(e.target);
    });
  }, { threshold: 0, rootMargin: '0px 0px -8% 0px' });

  /* ───────────── idle behaviour ───────────── */

  async function wander(a) {
    const els = $$('[data-name]').filter(el =>
      visible(el) &&
      (el.classList.contains('is-built') || el.classList.contains('is-typed')) &&
      el.getBoundingClientRect().height < innerHeight * 0.8 &&
      !agents.some(o => o !== a && o.selEl === el));
    if (!els.length) return;
    const el = pick(els);
    a.status('inspecting');
    await a.moveTo({ el, fx: rand(0.2, 0.8), fy: rand(0.25, 0.7) });
    a.select(el, el.dataset.name);
    await a.wait(rand(900, 1500));
    if (Math.random() < 0.7) {
      const m = pick(COMMENTS[a.key]);
      a.say(m, 1700);
      a.status(m);
    }
    await a.wait(rand(1500, 2600));
    a.deselect();
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    agents.forEach(a => {
      a.update(dt);
      if (!a.queued && now > a.nextIdle) {
        a.nextIdle = now + 60000;
        a.run(async ag => {
          ag.idling = true;
          ag.abortIdle = false;
          try { await wander(ag); } finally {
            ag.idling = false;
            ag.nextIdle = performance.now() + rand(2500, 6500);
          }
        });
      }
    });
    requestAnimationFrame(frame);
  }

  /* ───────────── skip / rebuild ───────────── */

  function instantZone(z) {
    $$('[data-type]', z).forEach(finishType);
    $$('[data-block]', z).forEach(b => finishBlock(b, null));
    $$('mark[data-pick]', z).forEach(m => m.classList.add('is-picked'));
    z.classList.add('is-scaffolded', 'is-shipped');
    z._s.resolve();
    z._s.typedDone = true;
    z._s.shipping = true;
  }

  function finishAll() {
    state.epoch++;
    root.classList.add('is-instant');
    zones.forEach(instantZone);
    dropAvatar();
    state.started = new Set(zones);
    agents.forEach(a => { a.deselect(); a.hook = null; a.status('idle'); a.nextIdle = performance.now() + rand(2500, 5000); });
    log(A.sentinel, '✓ build skipped, all sections shipped');
    sessionUi();
    setTimeout(() => root.classList.remove('is-instant'), 120);
  }

  function resetZone(z) {
    $$('[data-type]', z).forEach(prime);
    $$('[data-block]', z).forEach(b => { b.classList.remove('is-built'); b._queued = -1; });
    $$('[data-count]', z).forEach(c => countSet(c, 0));
    $$('mark[data-pick]', z).forEach(m => m.classList.remove('is-picked'));
    z.classList.remove('is-scaffolded', 'is-shipped');
    initZone(z);
  }

  function rebuild() {
    state.epoch++;
    zones.forEach(resetZone);
    fig.classList.remove('is-dropped', 'is-held');
    slot.classList.remove('is-filled');
    ['--dx', '--dy', '--rot', '--sc'].forEach(p => fig.style.removeProperty(p));
    state.started = new Set();
    state.events = 0;
    state.t0 = performance.now();
    logList.textContent = '';
    logCount.textContent = '0 events';
    agents.forEach(a => {
      a.deselect();
      a.hook = null;
      a.status('waiting');
      a.nextIdle = performance.now() + rand(9000, 13000);
    });
    window.scrollTo({ top: 0, behavior: 'instant' });
    zones.forEach(z => zoneIO.unobserve(z));
    $$('[data-block]').forEach(b => blockIO.unobserve(b));
    requestAnimationFrame(() => {
      zones.forEach(z => zoneIO.observe(z));
      $$('[data-block]').forEach(b => blockIO.observe(b));
    });
    sessionUi();
  }

  let lastSessionClick = 0;
  sessionBtn.addEventListener('click', () => {
    const now = performance.now();
    if (now - lastSessionClick < 600) return;
    lastSessionClick = now;
    if (sessionBtn.dataset.mode === 'skip') finishAll(); else rebuild();
  });

  /* ───────────── boot ───────────── */

  async function boot() {
    await Promise.race([document.fonts.ready, sleep(1500)]);
    zones.forEach(initZone);
    $$('[data-type]').forEach(prime);
    $$('[data-count]').forEach(c => countSet(c, 0));
    $$('.r-status').forEach(el => { el.textContent = 'waiting'; });
    requestAnimationFrame(frame);
    zones.forEach(z => zoneIO.observe(z));
    $$('[data-block]').forEach(b => blockIO.observe(b));
    state.t0 = performance.now();
    let recent = false;
    try { recent = Date.now() - Number(localStorage.getItem('sd-built') || 0) < 30 * 60 * 1000; } catch (e) { /* storage unavailable */ }
    if (recent) finishAll();
    try { localStorage.setItem('sd-built', String(Date.now())); } catch (e) { /* storage unavailable */ }
  }

  boot().catch(err => {
    console.error(err);
    zones.forEach(z => { if (!z._s) initZone(z); instantZone(z); });
    $$('[data-block]').forEach(b => b.classList.add('is-built'));
    root.classList.remove('js-build');
  });
})();
