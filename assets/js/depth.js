(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const bot = /bot|crawl|spider|slurp|lighthouse|headless|preview/i.test(navigator.userAgent) || navigator.webdriver;
  const lite = bot || new URLSearchParams(location.search).has('lite') || (navigator.connection && navigator.connection.saveData);

  function bootGem() {
    if (lite || innerWidth < 520) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mini-gem';
    btn.setAttribute('aria-label', 'Open command palette');
    btn.innerHTML = '<canvas width="84" height="84" aria-hidden="true"></canvas><span class="mini-gem-tip">⌘K</span>';
    document.body.append(btn);
    btn.addEventListener('click', () => document.dispatchEvent(new CustomEvent('sd:palette')));
    import('./world.js?v=6').then(m => m.startGem($('canvas', btn), btn, { reduce })).catch(() => btn.remove());
  }
  const idle = window.requestIdleCallback || (f => setTimeout(f, 1200));
  const go = () => setTimeout(() => idle(bootGem, { timeout: 3000 }), 1500);
  document.readyState === 'complete' ? go() : addEventListener('load', go, { once: true });

  if (fine && !reduce) {
    const MAX = 9;
    $$('.flag, .project, .gcard, .signal, .phone').forEach(el => {
      if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
      const glare = document.createElement('i');
      glare.className = 'glare';
      glare.setAttribute('aria-hidden', 'true');
      el.append(glare);
      const lift = el.matches('.gcard, .project') ? ' translateY(-4px)' : '';
      let raf = 0;
      el.addEventListener('pointermove', e => {
        if (raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0;
          const r = el.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width;
          const y = (e.clientY - r.top) / r.height;
          el.style.transition = 'transform 0.08s linear';
          el.style.transform = `perspective(1000px) rotateX(${((0.5 - y) * MAX).toFixed(2)}deg) rotateY(${((x - 0.5) * MAX).toFixed(2)}deg)${lift}`;
          el.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
          el.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
        });
      });
      el.addEventListener('pointerleave', () => {
        el.style.transition = 'transform 0.55s cubic-bezier(.2,.9,.2,1.2)';
        el.style.transform = '';
      });
    });
  }

  const frame = $('.hero-side .frame');
  if (frame) {
    const chips = ['Kotlin', 'Compose', 'SwiftUI', 'Node.js', 'TypeScript', 'Python', 'AWS', 'Firebase'];
    const orbit = document.createElement('div');
    orbit.className = 'orbit';
    orbit.setAttribute('aria-hidden', 'true');
    const els = chips.map(t => {
      const c = document.createElement('span');
      c.className = 'orbit-chip';
      c.textContent = t;
      orbit.append(c);
      return c;
    });
    frame.append(orbit);

    let on = true;
    new IntersectionObserver(es => { on = es[0].isIntersecting; }, { threshold: 0 }).observe(frame);
    const tilt = { x: 0, y: 0 };
    addEventListener('pointermove', e => { tilt.x = (e.clientX / innerWidth - 0.5) * 2; tilt.y = (e.clientY / innerHeight - 0.5) * 2; }, { passive: true });
    let sx = 0, sy = 0;

    function draw(t) {
      const w = frame.clientWidth, h = frame.clientHeight;
      sx += (tilt.x - sx) * 0.06;
      sy += (tilt.y - sy) * 0.06;
      const rx = w * 0.62, ry = h * (0.1 + sy * 0.03), cy = h * (0.5 + sy * 0.02);
      els.forEach((c, i) => {
        const a = t * 0.00022 + (i / els.length) * Math.PI * 2;
        const s = Math.sin(a);
        const depth = (s + 1) / 2;
        const x = Math.cos(a) * rx + sx * 12;
        const y = s * ry;
        c.style.transform = `translate3d(calc(${(w / 2 + x).toFixed(1)}px - 50%), calc(${(cy + y).toFixed(1)}px - 50%), 0) scale(${(0.72 + depth * 0.5).toFixed(3)})`;
        c.style.opacity = (0.35 + depth * 0.65).toFixed(2);
        c.style.zIndex = s > 0 ? 8 : 1;
        c.style.filter = s > 0 ? 'none' : 'blur(0.6px)';
      });
    }
    if (reduce) draw(0);
    else {
      const loop = t => { if (on && !document.hidden) draw(t); requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    }
  }
})();
